import nodemailer from 'nodemailer';
import crypto from 'crypto';
import dns from 'dns/promises';
import type { Booking, GameMasterSettings, NotificationLog } from './types';
import { formatHourRange, formatToman } from './jalali';
import { isBlockedHostname, isPrivateOrReservedIp, sanitizeSingleLine } from './security';

export function resolveKavenegarConfig(gm?: Partial<GameMasterSettings>) {
  const apiKey = gm?.kavenegarApiKey?.trim() || process.env.KAVENEGAR_API_KEY?.trim() || '';
  const sender = gm?.smsSender?.trim() || process.env.KAVENEGAR_SENDER?.trim() || '';
  return {
    apiKey,
    sender,
    source: gm?.kavenegarApiKey?.trim()
      ? ('panel' as const)
      : process.env.KAVENEGAR_API_KEY?.trim()
      ? ('env' as const)
      : ('none' as const),
  };
}

export function resolveSmtpConfig(gm?: Partial<GameMasterSettings>) {
  const host = gm?.smtpHost?.trim() || process.env.SMTP_HOST?.trim() || '';
  const rawPort = gm?.smtpPort ?? Number(process.env.SMTP_PORT || '587');
  const port = Number.isFinite(rawPort) && rawPort >= 1 && rawPort <= 65535 ? Math.round(rawPort) : 587;
  const user = gm?.smtpUser?.trim() || process.env.SMTP_USER?.trim() || '';
  const pass = gm?.smtpPass || process.env.SMTP_PASS || '';
  const from = gm?.smtpFrom?.trim() || process.env.SMTP_FROM?.trim() || user || 'noreply@bfitclub.local';
  const secure = typeof gm?.smtpSecure === 'boolean' ? gm.smtpSecure : port === 465;

  const hasPanelHost = Boolean(gm?.smtpHost?.trim() && gm?.smtpUser?.trim() && gm?.smtpPass);
  const hasEnvHost = Boolean(
    process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS
  );

  return {
    host,
    port,
    user,
    pass,
    from,
    secure,
    configured: Boolean(host && user && pass),
    source: hasPanelHost ? ('panel' as const) : hasEnvHost ? ('env' as const) : ('none' as const),
  };
}

export async function dispatchKavenegarSms(params: {
  recipient: string;
  message: string;
  sender?: string;
  apiKey?: string;
  bookingId?: string;
  trackingCode?: string;
  subject: string;
}): Promise<NotificationLog> {
  const apiKey = params.apiKey?.trim() || process.env.KAVENEGAR_API_KEY?.trim() || '';
  const sender = params.sender?.trim() || process.env.KAVENEGAR_SENDER?.trim() || '';
  const baseLog: Omit<NotificationLog, 'status' | 'detail'> = {
    id: `nl-${crypto.randomBytes(6).toString('hex')}`,
    bookingId: params.bookingId,
    trackingCode: params.trackingCode,
    channel: 'sms',
    recipient: params.recipient,
    subject: params.subject,
    body: params.message.slice(0, 500),
    provider: 'kavenegar',
    createdAt: new Date().toISOString(),
  };

  if (!apiKey) {
    return {
      ...baseLog,
      status: 'simulated',
      detail: 'کلید API کاوه‌نگار هنوز در پنل مدیریت یا متغیرهای سرور تنظیم نشده است.',
    };
  }

  try {
    const endpoint = `https://api.kavenegar.com/v1/${encodeURIComponent(apiKey)}/sms/send.json`;
    const form = new URLSearchParams({
      receptor: params.recipient,
      message: params.message,
    });
    if (sender) {
      form.set('sender', sender);
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return {
        ...baseLog,
        status: 'failed',
        detail: `خطای سرویس کاوه‌نگار (کد وضعیت ${res.status}). کلید API، اعتبار پنل یا شماره فرستنده را بررسی کنید.`,
      };
    }

    return {
      ...baseLog,
      status: 'sent',
      detail: 'پیامک با موفقیت از طریق وب‌سرویس کاوه‌نگار به گیم‌مستر ارسال شد.',
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'خطا در اتصال به کاوه‌نگار';
    const safeMsg = apiKey ? rawMsg.split(apiKey).join('***') : rawMsg;
    return {
      ...baseLog,
      status: 'failed',
      detail: safeMsg.slice(0, 160),
    };
  }
}

export async function dispatchSmtpEmail(params: {
  recipient: string;
  subject: string;
  text: string;
  bookingId?: string;
  trackingCode?: string;
  smtp?: {
    host?: string;
    port?: number;
    user?: string;
    pass?: string;
    from?: string;
    secure?: boolean;
  };
}): Promise<NotificationLog> {
  const cfg = resolveSmtpConfig({
    smtpHost: params.smtp?.host,
    smtpPort: params.smtp?.port,
    smtpUser: params.smtp?.user,
    smtpPass: params.smtp?.pass,
    smtpFrom: params.smtp?.from,
    smtpSecure: params.smtp?.secure,
  });

  const baseLog: Omit<NotificationLog, 'status' | 'detail'> = {
    id: `nl-${crypto.randomBytes(6).toString('hex')}`,
    bookingId: params.bookingId,
    trackingCode: params.trackingCode,
    channel: 'email',
    recipient: params.recipient,
    subject: params.subject,
    body: params.text.slice(0, 500),
    provider: 'smtp',
    createdAt: new Date().toISOString(),
  };

  if (!cfg.configured) {
    return {
      ...baseLog,
      status: 'simulated',
      detail: 'تنظیمات اتصال SMTP هنوز در پنل مدیریت یا متغیرهای سرور کامل نیست.',
    };
  }

  try {
    if (isBlockedHostname(cfg.host)) {
      return {
        ...baseLog,
        status: 'failed',
        detail: 'آدرس سرور SMTP مجاز نیست (آدرس‌های داخلی یا لوکال مسدود هستند).',
      };
    }

    // Verify resolved DNS addresses are not private, loopback, or metadata IPs
    const resolved = await dns.lookup(cfg.host, { all: true });
    if (resolved.length === 0 || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
      return {
        ...baseLog,
        status: 'failed',
        detail: 'آدرس سرور SMTP به شبکه داخلی اشاره می‌کند و مسدود شد.',
      };
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 10000,
      socketTimeout: 12000,
    });

    await transporter.sendMail({
      from: sanitizeSingleLine(cfg.from, 160),
      to: sanitizeSingleLine(params.recipient, 160),
      subject: sanitizeSingleLine(params.subject, 200),
      text: params.text,
    });

    return {
      ...baseLog,
      status: 'sent',
      detail: 'ایمیل با موفقیت از طریق سرور SMTP برای گیم‌مستر ارسال شد.',
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'خطا در ارسال ایمیل SMTP';
    const safeMsg = cfg.pass ? rawMsg.split(cfg.pass).join('***') : rawMsg;
    return {
      ...baseLog,
      status: 'failed',
      detail: safeMsg.slice(0, 160),
    };
  }
}

export async function notifyGameMasterForBookingsGroup(
  bookings: Booking[],
  gm: GameMasterSettings
): Promise<NotificationLog[]> {
  if (bookings.length === 0) return [];
  const primary = bookings[0];
  const logs: NotificationLog[] = [];
  const timeRange = formatHourRange(primary.startHour, primary.durationHours);
  const grandTotal = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const priceText = formatToman(grandTotal);
  const codesList = bookings.map((b) => b.stationCode).join('، ');
  const isMulti = bookings.length > 1;
  const stationSummaryLine = isMulti
    ? `دستگاه‌ها (${bookings.length}): ${codesList}`
    : `دستگاه: ${primary.stationCode}`;
  const stationsDetailEmail = isMulti
    ? bookings.map((b) => `  • ${b.stationName} (${b.stationCode}) — ${formatToman(b.totalPrice)}`).join('\n')
    : `- دستگاه: ${primary.stationName} (${primary.stationCode})`;

  const smsText = [
    isMulti ? `رزرو گروهی جدید bfit club` : `رزرو جدید bfit club`,
    `کد: ${primary.trackingCode}`,
    stationSummaryLine,
    `مشتری: ${primary.customerName} (${primary.customerPhone})`,
    `تاریخ: ${primary.jalaliDate}`,
    `ساعت: ${timeRange}`,
    `مبلغ کل: ${priceText}`,
  ].join('\n');

  const emailText = [
    `سلام ${gm.name || 'گیم مستر'}،`,
    ``,
    isMulti
      ? `یک رزرو گروهی (${bookings.length} دستگاه) در وب‌سایت bfit club ثبت شد:`
      : `یک رزرو جدید در وب‌سایت bfit club ثبت شد:`,
    `- کد پیگیری: ${primary.trackingCode}`,
    isMulti ? `- دستگاه‌های انتخاب‌شده:\n${stationsDetailEmail}` : stationsDetailEmail,
    `- نام مشتری: ${primary.customerName}`,
    `- شماره تماس: ${primary.customerPhone}`,
    primary.customerEmail ? `- ایمیل مشتری: ${primary.customerEmail}` : '',
    `- تاریخ شمسی: ${primary.jalaliDate}`,
    `- بازه سانس: ${timeRange}`,
    `- مبلغ کل: ${priceText}`,
    `- وضعیت پرداخت: ${primary.paymentStatus === 'paid' ? 'پرداخت‌شده آنلاین' : 'پرداخت حضوری در باشگاه'}`,
    primary.notes ? `- توضیحات: ${primary.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const subjectShort = isMulti
    ? `رزرو گروهی (${codesList})`
    : `رزرو جدید ${primary.stationCode}`;

  const kavenegar = resolveKavenegarConfig(gm);
  const smtp = resolveSmtpConfig(gm);

  if (gm.smsEnabled && gm.phone) {
    const smsLog = await dispatchKavenegarSms({
      recipient: gm.phone,
      message: smsText,
      sender: kavenegar.sender,
      apiKey: kavenegar.apiKey,
      bookingId: primary.id,
      trackingCode: primary.trackingCode,
      subject: subjectShort,
    });
    logs.push(smsLog);
  }

  if (gm.emailEnabled && gm.email) {
    const emailLog = await dispatchSmtpEmail({
      recipient: gm.email,
      subject: `رزرو جدید bfit club — ${primary.trackingCode} (${codesList})`,
      text: emailText,
      bookingId: primary.id,
      trackingCode: primary.trackingCode,
      smtp: {
        host: smtp.host,
        port: smtp.port,
        user: smtp.user,
        pass: smtp.pass,
        from: smtp.from,
        secure: smtp.secure,
      },
    });
    logs.push(emailLog);
  }

  return logs;
}

export async function notifyGameMasterForBooking(
  booking: Booking,
  gm: GameMasterSettings
): Promise<NotificationLog[]> {
  return notifyGameMasterForBookingsGroup([booking], gm);
}
