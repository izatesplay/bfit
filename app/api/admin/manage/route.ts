import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_EFFECTS_3D, mutateDb } from '@/lib/store';
import { testMysqlConnection } from '@/lib/mysql';
import {
  isBlockedHostname,
  isSafeExternalUrl,
  isValidEmail,
  isValidHexColor,
  isValidIranPhone,
  normalizeIranPhone,
  requireAdmin,
  sanitizeSingleLine,
  sanitizeText,
} from '@/lib/security';
import { formatJalaliDate, getTodayIsoDate } from '@/lib/jalali';
import {
  dispatchKavenegarSms,
  dispatchSmtpEmail,
  notifyGameMasterForBooking,
  resolveKavenegarConfig,
  resolveSmtpConfig,
} from '@/lib/notifications';
import type {
  Article,
  BookingStatus,
  FeedbackStatus,
  PaymentStatus,
  Station,
  StationCategory,
  StationStatus,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'confirmed',
  'active',
  'completed',
  'cancelled',
];
const VALID_PAYMENT_STATUSES: PaymentStatus[] = ['in_person', 'unpaid', 'paid', 'refunded'];
const VALID_CATEGORIES: StationCategory[] = ['pc', 'ps5', 'vip'];
const VALID_ARTICLE_CATEGORIES: Article['category'][] = [
  'اخبار',
  'بررسی بازی',
  'تورنمنت',
  'آموزش',
];
const VALID_FEEDBACK_STATUSES: FeedbackStatus[] = ['new', 'reviewed', 'resolved'];

export async function POST(req: NextRequest) {
  const admin = requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'دسترسی غیرمجاز.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = sanitizeText(body.action, 48);

    const res = await mutateDb(async (db) => {
      switch (action) {
        case 'update_booking_status': {
          const bookingId = sanitizeText(body.bookingId, 64);
          const status = sanitizeText(body.status, 24) as BookingStatus;
          const paymentStatus = sanitizeText(body.paymentStatus, 24) as PaymentStatus;
          const booking = db.bookings.find((b) => b.id === bookingId);
          if (!booking) return { error: 'رزرو یافت نشد.', status: 404 as const };
          if (status && VALID_BOOKING_STATUSES.includes(status)) {
            booking.status = status;
          }
          if (paymentStatus && VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
            booking.paymentStatus = paymentStatus;
          }
          return { ok: true, booking };
        }

        case 'delete_booking': {
          const bookingId = sanitizeText(body.bookingId, 64);
          db.bookings = db.bookings.filter((b) => b.id !== bookingId);
          return { ok: true };
        }

        case 'resend_booking_notification': {
          const bookingId = sanitizeText(body.bookingId, 64);
          const booking = db.bookings.find((b) => b.id === bookingId);
          if (!booking) return { error: 'رزرو یافت نشد.', status: 404 as const };
          const logs = await notifyGameMasterForBooking(booking, db.gameMaster);
          db.notificationLogs.unshift(...logs);
          if (db.notificationLogs.length > 200) {
            db.notificationLogs = db.notificationLogs.slice(0, 200);
          }
          return { ok: true, logs };
        }

        case 'create_station': {
          const category = sanitizeText(body.category, 16) as StationCategory;
          if (!VALID_CATEGORIES.includes(category)) {
            return { error: 'نوع دستگاه نامعتبر است.', status: 400 as const };
          }
          const code = sanitizeText(body.code, 24).toUpperCase();
          const name = sanitizeText(body.name, 100);
          const specs = sanitizeText(body.specs, 260);
          const zoneLabel = sanitizeText(body.zoneLabel, 60) || 'سالن اصلی';
          const capacity = Math.min(12, Math.max(1, Math.round(Number(body.capacity) || 1)));
          const hourlyPrice = Math.min(
            50_000_000,
            Math.max(10000, Math.round(Number(body.hourlyPrice) || 120000))
          );
          if (!code || !name) {
            return { error: 'کد و نام دستگاه الزامی است.', status: 400 as const };
          }
          const defaultImage =
            category === 'pc'
              ? '/images/zone_pc_pro.jpg'
              : category === 'vip'
              ? '/images/zone_vip_room.jpg'
              : '/images/zone_ps5_lounge.jpg';
          const station: Station = {
            id: `${category}-${crypto.randomBytes(4).toString('hex')}`,
            code,
            name,
            category,
            specs: specs || 'تجهیزات حرفه‌ای bfit club',
            capacity,
            hourlyPrice,
            status: 'active',
            image: defaultImage,
            order: db.stations.length + 1,
            zoneLabel,
          };
          db.stations.push(station);
          return { ok: true, station };
        }

        case 'update_station': {
          const id = sanitizeText(body.id, 64);
          const station = db.stations.find((s) => s.id === id);
          if (!station) return { error: 'دستگاه یافت نشد.', status: 404 as const };
          if (body.name !== undefined) station.name = sanitizeText(body.name, 100) || station.name;
          if (body.code !== undefined) station.code = sanitizeText(body.code, 24).toUpperCase() || station.code;
          if (body.specs !== undefined) station.specs = sanitizeText(body.specs, 260);
          if (body.zoneLabel !== undefined) station.zoneLabel = sanitizeText(body.zoneLabel, 60);
          if (body.capacity !== undefined) {
            station.capacity = Math.min(12, Math.max(1, Math.round(Number(body.capacity) || station.capacity)));
          }
          if (body.hourlyPrice !== undefined) {
            station.hourlyPrice = Math.min(
              50_000_000,
              Math.max(10000, Math.round(Number(body.hourlyPrice) || station.hourlyPrice))
            );
          }
          if (body.status === 'active' || body.status === 'maintenance') {
            station.status = body.status as StationStatus;
          }
          return { ok: true, station };
        }

        case 'delete_station': {
          const id = sanitizeText(body.id, 64);
          db.stations = db.stations.filter((s) => s.id !== id);
          return { ok: true };
        }

        case 'update_schedule': {
          const openHour = Math.min(22, Math.max(0, Math.round(Number(body.openHour ?? db.schedule.openHour))));
          const closeHour = Math.min(24, Math.max(openHour + 1, Math.round(Number(body.closeHour ?? db.schedule.closeHour))));
          const maxDurationHours = Math.min(12, Math.max(1, Math.round(Number(body.maxDurationHours ?? db.schedule.maxDurationHours))));
          const blockedDates = Array.isArray(body.blockedDates)
            ? body.blockedDates.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 60)
            : db.schedule.blockedDates;
          const blockedHours = Array.isArray(body.blockedHours)
            ? body.blockedHours
                .map((h) => Number(h))
                .filter((h) => Number.isInteger(h) && h >= 0 && h <= 23)
            : db.schedule.blockedHours;
          const announcement = sanitizeText(body.announcement ?? db.schedule.announcement, 240);

          db.schedule = {
            openHour,
            closeHour,
            slotStepHours: 1,
            maxDurationHours,
            blockedDates,
            blockedHours,
            announcement,
          };
          return { ok: true, schedule: db.schedule };
        }

        case 'update_theme': {
          const keys = [
            'accentColor',
            'heroBg',
            'availabilityBg',
            'bookingBg',
            'magazineBg',
            'aboutBg',
            'feedbackBg',
            'footerBg',
          ] as const;
          for (const key of keys) {
            if (isValidHexColor(body[key])) {
              db.theme[key] = body[key];
            }
          }
          return { ok: true, theme: db.theme };
        }

        case 'update_effects_3d': {
          const current = { ...DEFAULT_EFFECTS_3D, ...(db.effects3D || {}) };
          const keys = [
            'background3D',
            'heroTilt3D',
            'floorMap3D',
            'stationCards3D',
            'magazineCards3D',
          ] as const;
          for (const key of keys) {
            if (typeof body[key] === 'boolean') {
              current[key] = body[key];
            }
          }
          db.effects3D = current;
          return { ok: true, effects3D: db.effects3D };
        }

        case 'test_mysql': {
          const status = await testMysqlConnection();
          return { ok: status.ok, message: status.message };
        }

        case 'update_gamemaster': {
          const name = sanitizeText(body.name, 100);
          const rawPhone = sanitizeText(body.phone, 32);
          const email = sanitizeText(body.email, 160);
          const smsSender = sanitizeText(body.smsSender, 32);
          const kavenegarApiKeyInput = typeof body.kavenegarApiKey === 'string' ? body.kavenegarApiKey.trim() : '';
          const clearKavenegarKey = Boolean(body.clearKavenegarKey);

          const smtpHostRaw = typeof body.smtpHost === 'string' ? body.smtpHost.trim() : undefined;
          const smtpPortRaw = body.smtpPort !== undefined ? Math.round(Number(body.smtpPort)) : undefined;
          const smtpUserRaw = typeof body.smtpUser === 'string' ? body.smtpUser.trim() : undefined;
          const smtpFromRaw = typeof body.smtpFrom === 'string' ? body.smtpFrom.trim() : undefined;
          const smtpPassInput = typeof body.smtpPass === 'string' ? body.smtpPass : '';
          const clearSmtpPass = Boolean(body.clearSmtpPass);
          const smtpSecureVal = typeof body.smtpSecure === 'boolean' ? body.smtpSecure : undefined;

          if (rawPhone && !isValidIranPhone(rawPhone)) {
            return { error: 'شماره موبایل گیم‌مستر معتبر نیست.', status: 400 as const };
          }
          if (email && !isValidEmail(email)) {
            return { error: 'ایمیل گیم‌مستر معتبر نیست.', status: 400 as const };
          }
          if (smtpHostRaw && (!/^[a-zA-Z0-9.-]+$/.test(smtpHostRaw) || isBlockedHostname(smtpHostRaw))) {
            return { error: 'آدرس سرور SMTP معتبر نیست یا به شبکه داخلی اشاره می‌کند.', status: 400 as const };
          }
          if (smtpPortRaw !== undefined && (!Number.isFinite(smtpPortRaw) || smtpPortRaw < 1 || smtpPortRaw > 65535)) {
            return { error: 'پورت SMTP باید عددی بین ۱ تا ۶۵۵۳۵ باشد.', status: 400 as const };
          }
          if (smtpFromRaw && !isValidEmail(smtpFromRaw)) {
            return { error: 'آدرس ایمیل فرستنده (From) معتبر نیست.', status: 400 as const };
          }

          db.gameMaster = {
            ...db.gameMaster,
            name: name || db.gameMaster.name,
            phone: rawPhone ? normalizeIranPhone(rawPhone) : db.gameMaster.phone,
            email: email || db.gameMaster.email,
            smsEnabled: typeof body.smsEnabled === 'boolean' ? body.smsEnabled : db.gameMaster.smsEnabled,
            emailEnabled: typeof body.emailEnabled === 'boolean' ? body.emailEnabled : db.gameMaster.emailEnabled,
            smsSender,
            kavenegarApiKey: clearKavenegarKey
              ? ''
              : kavenegarApiKeyInput
              ? kavenegarApiKeyInput.slice(0, 200)
              : db.gameMaster.kavenegarApiKey,
            smtpHost: smtpHostRaw !== undefined ? smtpHostRaw.slice(0, 160) : db.gameMaster.smtpHost,
            smtpPort: smtpPortRaw !== undefined ? smtpPortRaw : db.gameMaster.smtpPort,
            smtpUser: smtpUserRaw !== undefined ? smtpUserRaw.slice(0, 160) : db.gameMaster.smtpUser,
            smtpFrom: smtpFromRaw !== undefined ? smtpFromRaw.slice(0, 160) : db.gameMaster.smtpFrom,
            smtpSecure: smtpSecureVal !== undefined ? smtpSecureVal : db.gameMaster.smtpSecure,
            smtpPass: clearSmtpPass
              ? ''
              : smtpPassInput
              ? smtpPassInput.slice(0, 240)
              : db.gameMaster.smtpPass,
          };
          return { ok: true, message: 'تنظیمات گیم‌مستر و اتصال پیامک/ایمیل با موفقیت ذخیره شد.' };
        }

        case 'test_notification': {
          const logs = [];
          const kavenegar = resolveKavenegarConfig(db.gameMaster);
          const smtp = resolveSmtpConfig(db.gameMaster);

          if (db.gameMaster.smsEnabled && db.gameMaster.phone) {
            logs.push(
              await dispatchKavenegarSms({
                recipient: db.gameMaster.phone,
                sender: kavenegar.sender,
                apiKey: kavenegar.apiKey,
                subject: 'تست اتصال پیامک گیم‌مستر',
                message: 'پیام آزمایشی از پنل مدیریت bfit club: اتصال وب‌سرویس پیامک فعال است.',
              })
            );
          }
          if (db.gameMaster.emailEnabled && db.gameMaster.email) {
            logs.push(
              await dispatchSmtpEmail({
                recipient: db.gameMaster.email,
                subject: 'تست اتصال ایمیل — bfit club',
                text: 'این یک ایمیل آزمایشی از پنل مدیریت bfit club برای تایید اتصال اطلاع‌رسانی خودکار گیم‌مستر است.',
                smtp: {
                  host: smtp.host,
                  port: smtp.port,
                  user: smtp.user,
                  pass: smtp.pass,
                  from: smtp.from,
                  secure: smtp.secure,
                },
              })
            );
          }
          db.notificationLogs.unshift(...logs);
          if (db.notificationLogs.length > 200) {
            db.notificationLogs = db.notificationLogs.slice(0, 200);
          }
          const anyFailed = logs.some((l) => l.status === 'failed');
          const summaryParts = logs.map((l) => {
            const name = l.channel === 'sms' ? 'پیامک' : 'ایمیل';
            if (l.status === 'sent') return `${name}: ارسال شد`;
            if (l.status === 'simulated') return `${name}: تنظیم نشده (ثبت در لاگ)`;
            return `${name}: ناموفق (${l.detail})`;
          });
          return {
            ok: !anyFailed,
            message:
              summaryParts.length > 0
                ? summaryParts.join(' · ')
                : 'هیچ کانال ارسالی فعال نیست.',
            logs,
          };
        }

        case 'update_payment_gateway': {
          const enabled = Boolean(body.enabled);
          const sandbox = body.sandbox !== undefined ? Boolean(body.sandbox) : db.paymentGateway.sandbox;
          const callbackUrl = sanitizeText(body.callbackUrl ?? db.paymentGateway.callbackUrl, 240);
          if (callbackUrl && !isSafeExternalUrl(callbackUrl)) {
            return { error: 'آدرس بازگشت باید یک نشانی عمومی معتبر با http:// یا https:// باشد.', status: 400 as const };
          }
          const depositPercent = Math.min(
            100,
            Math.max(10, Math.round(Number(body.depositPercent ?? db.paymentGateway.depositPercent)))
          );
          const merchantIdInput = sanitizeSingleLine(body.merchantId, 100);
          if (merchantIdInput) {
            db.paymentGateway.merchantId = merchantIdInput;
          }
          db.paymentGateway.enabled = enabled;
          db.paymentGateway.sandbox = sandbox;
          db.paymentGateway.callbackUrl = callbackUrl;
          db.paymentGateway.depositPercent = depositPercent;

          const basePrices = body.baseHourlyPrices as Record<string, unknown> | undefined;
          if (basePrices && typeof basePrices === 'object') {
            (['pc', 'ps5', 'vip'] as const).forEach((cat) => {
              const val = Math.round(Number(basePrices[cat]));
              if (Number.isFinite(val) && val >= 10000 && val <= 50_000_000) {
                db.paymentGateway.baseHourlyPrices[cat] = val;
              }
            });
            if (body.applyPricesToAllStations) {
              db.stations.forEach((s) => {
                s.hourlyPrice = db.paymentGateway.baseHourlyPrices[s.category];
              });
            }
          }
          return { ok: true };
        }

        case 'update_club_info': {
          const emailVal = sanitizeSingleLine(body.email ?? db.clubInfo.email, 160);
          if (emailVal && !isValidEmail(emailVal)) {
            return { error: 'آدرس ایمیل باشگاه معتبر نیست.', status: 400 as const };
          }
          db.clubInfo = {
            name: sanitizeSingleLine(body.name ?? db.clubInfo.name, 80) || db.clubInfo.name,
            tagline: sanitizeText(body.tagline ?? db.clubInfo.tagline, 200),
            aboutText: sanitizeText(body.aboutText ?? db.clubInfo.aboutText, 1200),
            address: sanitizeText(body.address ?? db.clubInfo.address, 260),
            phone: sanitizeSingleLine(body.phone ?? db.clubInfo.phone, 80),
            instagram: sanitizeSingleLine(body.instagram ?? db.clubInfo.instagram, 80),
            telegram: sanitizeSingleLine(body.telegram ?? db.clubInfo.telegram, 80),
            email: emailVal,
            workingHoursText: sanitizeText(body.workingHoursText ?? db.clubInfo.workingHoursText, 160),
          };
          return { ok: true, clubInfo: db.clubInfo };
        }

        case 'create_article': {
          const title = sanitizeText(body.title, 180);
          const summary = sanitizeText(body.summary, 320);
          const content = sanitizeText(body.content, 5000);
          const categoryRaw = sanitizeText(body.category, 32) as Article['category'];
          const author = sanitizeText(body.author, 80) || 'تحریریه bfit club';
          const imageRaw = sanitizeText(body.image, 200);
          const safeImage = imageRaw.startsWith('/images/') ? imageRaw : '/images/news_tournament_arena.jpg';
          if (!title || !summary || !content) {
            return { error: 'عنوان، خلاصه و متن مقاله الزامی است.', status: 400 as const };
          }
          const publishedAt = getTodayIsoDate();
          const article: Article = {
            id: `art-${crypto.randomBytes(5).toString('hex')}`,
            title,
            summary,
            content,
            category: VALID_ARTICLE_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'اخبار',
            image: safeImage,
            author,
            publishedAt,
            jalaliDate: formatJalaliDate(publishedAt),
            readTimeMinutes: Math.max(1, Math.round(content.length / 450)),
          };
          db.articles.unshift(article);
          return { ok: true, article };
        }

        case 'update_article': {
          const id = sanitizeText(body.id, 64);
          const article = db.articles.find((a) => a.id === id);
          if (!article) return { error: 'مقاله یافت نشد.', status: 404 as const };
          if (body.title !== undefined) article.title = sanitizeText(body.title, 180) || article.title;
          if (body.summary !== undefined) article.summary = sanitizeText(body.summary, 320);
          if (body.content !== undefined) article.content = sanitizeText(body.content, 5000);
          if (body.category !== undefined) {
            const cat = sanitizeText(body.category, 32) as Article['category'];
            if (VALID_ARTICLE_CATEGORIES.includes(cat)) article.category = cat;
          }
          return { ok: true, article };
        }

        case 'delete_article': {
          const id = sanitizeText(body.id, 64);
          db.articles = db.articles.filter((a) => a.id !== id);
          return { ok: true };
        }

        case 'update_feedback': {
          const id = sanitizeText(body.id, 64);
          const item = db.feedback.find((f) => f.id === id);
          if (!item) return { error: 'پیام یافت نشد.', status: 404 as const };
          const status = sanitizeText(body.status, 24) as FeedbackStatus;
          if (VALID_FEEDBACK_STATUSES.includes(status)) item.status = status;
          if (body.adminNote !== undefined) item.adminNote = sanitizeText(body.adminNote, 500);
          return { ok: true, item };
        }

        case 'delete_feedback': {
          const id = sanitizeText(body.id, 64);
          db.feedback = db.feedback.filter((f) => f.id !== id);
          return { ok: true };
        }

        case 'update_user': {
          const id = sanitizeText(body.id, 64);
          const user = db.users.find((u) => u.id === id);
          if (!user) return { error: 'کاربر یافت نشد.', status: 404 as const };
          if (typeof body.active === 'boolean') user.active = body.active;
          if (body.role === 'customer' || body.role === 'admin') user.role = body.role;
          if (body.name !== undefined) user.name = sanitizeText(body.name, 100) || user.name;
          return { ok: true };
        }

        case 'delete_user': {
          const id = sanitizeText(body.id, 64);
          const target = db.users.find((u) => u.id === id);
          if (target?.role === 'admin') {
            return { error: 'حساب مدیر قابل حذف از این لیست نیست.', status: 400 as const };
          }
          db.users = db.users.filter((u) => u.id !== id);
          return { ok: true };
        }

        default:
          return { error: 'عملیات ناشناخته است.', status: 400 as const };
      }
    });

    if ('error' in res) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }
    return NextResponse.json(res);
  } catch (err) {
    console.error('POST /api/admin/manage error:', err);
    return NextResponse.json({ error: 'خطا در اجرای عملیات مدیریت.' }, { status: 500 });
  }
}
