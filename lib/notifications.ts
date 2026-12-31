import nodemailer from 'nodemailer';
import crypto from 'crypto';
import dns from 'dns/promises';
import type {
  Booking,
  GameMasterSettings,
  NotificationLog,
  SmsProviderId,
} from './types';
import { SMS_PROVIDER_LABELS, formatHourRange, formatToman } from './jalali';
import {
  isBlockedHostname,
  isPrivateOrReservedIp,
  isSafeExternalUrl,
  sanitizeSingleLine,
} from './security';

export const SMS_PROVIDER_IDS: SmsProviderId[] = [
  'kavenegar',
  'melipayamak',
  'smsir',
  'farazsms',
  'custom',
];

export type ConfigSource = 'panel' | 'env' | 'none';

export interface ResolvedSmsProviderConfig {
  provider: SmsProviderId;
  configured: boolean;
  source: ConfigSource;
  apiKey: string;
  username: string;
  password: string;
  sender: string;
  endpoint: string;
  secretPreview: string;
}

export function maskSecretValue(raw: string): string {
  const val = raw.trim();
  if (!val) return '';
  if (val.length > 8) {
    return `${val.slice(0, 4)}••••${val.slice(-4)}`;
  }
  return '••••••';
}

function scrubSecret(message: string, secrets: string[]): string {
  let result = message;
  for (const secret of secrets) {
    if (secret && secret.length >= 3) {
      result = result.split(secret).join('***');
    }
  }
  return result.slice(0, 180);
}

export function resolveKavenegarConfig(gm?: Partial<GameMasterSettings>) {
  const panelKey =
    gm?.smsProviders?.kavenegar?.apiKey?.trim() || gm?.kavenegarApiKey?.trim() || '';
  const envKey = process.env.KAVENEGAR_API_KEY?.trim() || '';
  const apiKey = panelKey || envKey;
  const sender =
    gm?.smsProviders?.kavenegar?.sender?.trim() ||
    gm?.smsSender?.trim() ||
    process.env.KAVENEGAR_SENDER?.trim() ||
    '';

  return {
    apiKey,
    sender,
    source: panelKey ? ('panel' as const) : envKey ? ('env' as const) : ('none' as const),
  };
}

export function resolveSmsProviderConfig(
  provider: SmsProviderId,
  gm?: Partial<GameMasterSettings>
): ResolvedSmsProviderConfig {
  switch (provider) {
    case 'kavenegar': {
      const cfg = resolveKavenegarConfig(gm);
      return {
        provider,
        configured: Boolean(cfg.apiKey),
        source: cfg.source,
        apiKey: cfg.apiKey,
        username: '',
        password: '',
        sender: cfg.sender,
        endpoint: '',
        secretPreview: maskSecretValue(cfg.apiKey),
      };
    }

    case 'melipayamak': {
      const panelUser = gm?.smsProviders?.melipayamak?.username?.trim() || '';
      const panelPass = gm?.smsProviders?.melipayamak?.password || '';
      const panelSender = gm?.smsProviders?.melipayamak?.sender?.trim() || '';
      const envUser = process.env.MELIPAYAMAK_USERNAME?.trim() || '';
      const envPass = process.env.MELIPAYAMAK_PASSWORD || '';
      const envSender = process.env.MELIPAYAMAK_SENDER?.trim() || '';

      const username = panelUser || envUser;
      const password = panelPass || envPass;
      const sender = panelSender || envSender;
      const hasPanel = Boolean(panelUser && panelPass);
      const hasEnv = Boolean(envUser && envPass);

      return {
        provider,
        configured: Boolean(username && password),
        source: hasPanel ? 'panel' : hasEnv ? 'env' : 'none',
        apiKey: '',
        username,
        password,
        sender,
        endpoint: '',
        secretPreview: maskSecretValue(password),
      };
    }

    case 'smsir': {
      const panelKey = gm?.smsProviders?.smsir?.apiKey?.trim() || '';
      const panelLine = gm?.smsProviders?.smsir?.lineNumber?.trim() || '';
      const envKey = process.env.SMSIR_API_KEY?.trim() || '';
      const envLine = process.env.SMSIR_LINE_NUMBER?.trim() || '';

      const apiKey = panelKey || envKey;
      const sender = panelLine || envLine;

      return {
        provider,
        configured: Boolean(apiKey && sender),
        source: panelKey ? 'panel' : envKey ? 'env' : 'none',
        apiKey,
        username: '',
        password: '',
        sender,
        endpoint: '',
        secretPreview: maskSecretValue(apiKey),
      };
    }

    case 'farazsms': {
      const panelKey = gm?.smsProviders?.farazsms?.apiKey?.trim() || '';
      const panelSender = gm?.smsProviders?.farazsms?.sender?.trim() || '';
      const envKey = process.env.FARAZSMS_API_KEY?.trim() || '';
      const envSender = process.env.FARAZSMS_SENDER?.trim() || '';

      const apiKey = panelKey || envKey;
      const sender = panelSender || envSender;

      return {
        provider,
        configured: Boolean(apiKey && sender),
        source: panelKey ? 'panel' : envKey ? 'env' : 'none',
        apiKey,
        username: '',
        password: '',
        sender,
        endpoint: '',
        secretPreview: maskSecretValue(apiKey),
      };
    }

    case 'custom': {
      const panelEndpoint = gm?.smsProviders?.custom?.endpoint?.trim() || '';
      const panelKey = gm?.smsProviders?.custom?.apiKey?.trim() || '';
      const panelSender = gm?.smsProviders?.custom?.sender?.trim() || '';
      const envEndpoint = process.env.CUSTOM_SMS_ENDPOINT?.trim() || '';
      const envKey = process.env.CUSTOM_SMS_API_KEY?.trim() || '';
      const envSender = process.env.CUSTOM_SMS_SENDER?.trim() || '';

      const endpoint = panelEndpoint || envEndpoint;
      const apiKey = panelKey || envKey;
      const sender = panelSender || envSender;

      return {
        provider,
        configured: Boolean(endpoint),
        source: panelEndpoint ? 'panel' : envEndpoint ? 'env' : 'none',
        apiKey,
        username: '',
        password: '',
        sender,
        endpoint,
        secretPreview: maskSecretValue(apiKey),
      };
    }
  }
}

export function getActiveSmsProvider(gm?: Partial<GameMasterSettings>): SmsProviderId {
  const candidate = gm?.smsProvider;
  if (candidate && SMS_PROVIDER_IDS.includes(candidate)) {
    return candidate;
  }
  return 'kavenegar';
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

export async function dispatchSmsByProvider(params: {
  provider: SmsProviderId;
  gm: Partial<GameMasterSettings>;
  recipient: string;
  message: string;
  bookingId?: string;
  trackingCode?: string;
  subject: string;
}): Promise<NotificationLog> {
  const cfg = resolveSmsProviderConfig(params.provider, params.gm);
  const providerLabel = SMS_PROVIDER_LABELS[params.provider];
  const baseLog: Omit<NotificationLog, 'status' | 'detail'> = {
    id: `nl-${crypto.randomBytes(6).toString('hex')}`,
    bookingId: params.bookingId,
    trackingCode: params.trackingCode,
    channel: 'sms',
    recipient: params.recipient,
    subject: params.subject,
    body: params.message.slice(0, 500),
    provider: params.provider,
    createdAt: new Date().toISOString(),
  };

  if (!cfg.configured) {
    return {
      ...baseLog,
      status: 'simulated',
      detail: `اطلاعات اتصال پنل ${providerLabel} هنوز کامل نشده است.`,
    };
  }

  const secretsToScrub = [cfg.apiKey, cfg.password, cfg.username].filter(Boolean);

  try {
    if (params.provider === 'kavenegar') {
      const endpoint = `https://api.kavenegar.com/v1/${encodeURIComponent(cfg.apiKey)}/sms/send.json`;
      const form = new URLSearchParams({
        receptor: params.recipient,
        message: params.message,
      });
      if (cfg.sender) {
        form.set('sender', cfg.sender);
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
          detail: `خطای سرویس کاوه‌نگار (کد وضعیت ${res.status}). کلید API، اعتبار یا سرشماره را بررسی کنید.`,
        };
      }

      return {
        ...baseLog,
        status: 'sent',
        detail: 'پیامک با موفقیت از طریق کاوه‌نگار ارسال شد.',
      };
    }

    if (params.provider === 'melipayamak') {
      const res = await fetch('https://rest.payamak-panel.com/api/SendSMS/SendSMS', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cfg.username,
          password: cfg.password,
          to: params.recipient,
          from: cfg.sender,
          text: params.message,
          isFlash: false,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        return {
          ...baseLog,
          status: 'failed',
          detail: `خطای سرویس ملی‌پیامک (کد وضعیت ${res.status}). نام کاربری، رمز عبور یا سرشماره را بررسی کنید.`,
        };
      }

      const json = (await res.json().catch(() => null)) as { RetStatus?: number; StrRetStatus?: string } | null;
      if (json && typeof json.RetStatus === 'number' && json.RetStatus !== 1) {
        const statusDesc = json.StrRetStatus ? ` (${sanitizeSingleLine(json.StrRetStatus, 80)})` : '';
        return {
          ...baseLog,
          status: 'failed',
          detail: `ملی‌پیامک درخواست را رد کرد${statusDesc}.`,
        };
      }

      return {
        ...baseLog,
        status: 'sent',
        detail: 'پیامک با موفقیت از طریق ملی‌پیامک ارسال شد.',
      };
    }

    if (params.provider === 'smsir') {
      const res = await fetch('https://api.sms.ir/v1/send/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey,
        },
        body: JSON.stringify({
          lineNumber: Number(cfg.sender) || cfg.sender,
          messageText: params.message,
          mobiles: [params.recipient],
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        return {
          ...baseLog,
          status: 'failed',
          detail: `خطای سرویس SMS.ir (کد وضعیت ${res.status}). کلید API و شماره خط را بررسی کنید.`,
        };
      }

      const json = (await res.json().catch(() => null)) as { status?: number; message?: string } | null;
      if (json && typeof json.status === 'number' && json.status !== 1) {
        const msg = json.message ? ` (${sanitizeSingleLine(json.message, 80)})` : '';
        return {
          ...baseLog,
          status: 'failed',
          detail: `SMS.ir درخواست را رد کرد${msg}.`,
        };
      }

      return {
        ...baseLog,
        status: 'sent',
        detail: 'پیامک با موفقیت از طریق SMS.ir ارسال شد.',
      };
    }

    if (params.provider === 'farazsms') {
      const res = await fetch('https://api2.ippanel.com/api/v1/sms/send/webservice/single', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.apiKey,
        },
        body: JSON.stringify({
          sender: cfg.sender,
          recipient: [params.recipient],
          message: params.message,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) {
        return {
          ...baseLog,
          status: 'failed',
          detail: `خطای سرویس فراز اس‌ام‌اس / IPPanel (کد وضعیت ${res.status}). کلید API و سرشماره را بررسی کنید.`,
        };
      }

      return {
        ...baseLog,
        status: 'sent',
        detail: 'پیامک با موفقیت از طریق فراز اس‌ام‌اس / IPPanel ارسال شد.',
      };
    }

    // Custom HTTPS SMS webhook (strict SSRF protection + HTTPS-only + no redirects)
    if (!isSafeExternalUrl(cfg.endpoint) || !cfg.endpoint.startsWith('https://')) {
      return {
        ...baseLog,
        status: 'failed',
        detail: 'آدرس وب‌سرویس سفارشی باید یک نشانی عمومی معتبر با پروتکل HTTPS باشد.',
      };
    }

    const parsedUrl = new URL(cfg.endpoint);
    if (isBlockedHostname(parsedUrl.hostname)) {
      return {
        ...baseLog,
        status: 'failed',
        detail: 'آدرس وب‌سرویس سفارشی مجاز نیست (شبکه داخلی مسدود است).',
      };
    }

    const resolved = await dns.lookup(parsedUrl.hostname, { all: true });
    if (resolved.length === 0 || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
      return {
        ...baseLog,
        status: 'failed',
        detail: 'آدرس وب‌سرویس سفارشی به شبکه داخلی اشاره می‌کند و مسدود شد.',
      };
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) {
      headers.Authorization = `Bearer ${cfg.apiKey}`;
    }

    const res = await fetch(parsedUrl.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: params.recipient,
        message: params.message,
        sender: cfg.sender,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return {
        ...baseLog,
        status: 'failed',
        detail: `پاسخ ناموفق از وب‌سرویس سفارشی (کد وضعیت ${res.status}).`,
      };
    }

    return {
      ...baseLog,
      status: 'sent',
      detail: 'پیامک با موفقیت از طریق وب‌سرویس سفارشی ارسال شد.',
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : `خطا در اتصال به ${providerLabel}`;
    return {
      ...baseLog,
      status: 'failed',
      detail: scrubSecret(rawMsg, secretsToScrub),
    };
  }
}

export async function dispatchSmsWithFallback(params: {
  gm: Partial<GameMasterSettings>;
  recipient: string;
  message: string;
  bookingId?: string;
  trackingCode?: string;
  subject: string;
}): Promise<NotificationLog[]> {
  const primary = getActiveSmsProvider(params.gm);
  const logs: NotificationLog[] = [];

  const primaryLog = await dispatchSmsByProvider({
    provider: primary,
    gm: params.gm,
    recipient: params.recipient,
    message: params.message,
    bookingId: params.bookingId,
    trackingCode: params.trackingCode,
    subject: params.subject,
  });
  logs.push(primaryLog);

  const fallback = params.gm.smsFallbackProvider;
  if (
    primaryLog.status !== 'sent' &&
    fallback &&
    SMS_PROVIDER_IDS.includes(fallback) &&
    fallback !== primary
  ) {
    const fallbackLog = await dispatchSmsByProvider({
      provider: fallback,
      gm: params.gm,
      recipient: params.recipient,
      message: params.message,
      bookingId: params.bookingId,
      trackingCode: params.trackingCode,
      subject: `${params.subject} (پنل پشتیبان)`,
    });
    logs.push(fallbackLog);
  }

  return logs;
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
    return {
      ...baseLog,
      status: 'failed',
      detail: scrubSecret(rawMsg, [cfg.pass]),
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

  const smtp = resolveSmtpConfig(gm);

  if (gm.smsEnabled && gm.phone) {
    const smsLogs = await dispatchSmsWithFallback({
      gm,
      recipient: gm.phone,
      message: smsText,
      bookingId: primary.id,
      trackingCode: primary.trackingCode,
      subject: subjectShort,
    });
    logs.push(...smsLogs);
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
