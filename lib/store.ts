import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import type {
  Effects3DSettings,
  PublicStatePayload,
  ServerDatabase,
  Station,
} from './types';
import { addDaysIso, formatJalaliDate, getTodayIsoDate } from './jalali';
import {
  isMysqlConfigured,
  loadDatabaseFromMysql,
  saveDatabaseToMysql,
} from './mysql';

export const DEFAULT_EFFECTS_3D: Effects3DSettings = {
  background3D: true,
  heroTilt3D: true,
  floorMap3D: true,
  stationCards3D: true,
  magazineCards3D: true,
};

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'bfit-db.json');

const globalForDb = globalThis as unknown as {
  __bfitDbWriteLock?: Promise<void>;
};

function createInitialStations(): Station[] {
  const pcStations: Station[] = Array.from({ length: 10 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `pc-${num}`,
      code: `PC-${num}`,
      name: `سیستم گیمینگ ${idx + 1}`,
      category: 'pc',
      specs:
        idx < 4
          ? 'RTX 4070 Ti · i7-14700K · 32GB DDR5 · مانیتور ۲۴۰ هرتز'
          : 'RTX 4060 Ti · i5-13600K · 32GB DDR4 · مانیتور ۱۸۰ هرتز',
      capacity: 1,
      hourlyPrice: idx < 4 ? 140000 : 110000,
      status: 'active',
      image: '/images/zone_pc_pro.jpg',
      order: idx + 1,
      zoneLabel: idx < 4 ? 'ردیف پرو' : 'ردیف اصلی',
    };
  });

  const ps5Stations: Station[] = Array.from({ length: 9 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return {
      id: `ps5-${num}`,
      code: `PS5-${num}`,
      name: `جایگاه پلی‌استیشن ${idx + 1}`,
      category: 'ps5',
      specs: 'PlayStation 5 · نمایشگر 4K OLED 55 اینچ · ۲ دسته DualSense',
      capacity: 4,
      hourlyPrice: 180000,
      status: 'active',
      image: '/images/zone_ps5_lounge.jpg',
      order: 11 + idx,
      zoneLabel: idx < 5 ? 'لانج شرقی' : 'لانج غربی',
    };
  });

  const vipStation: Station = {
    id: 'vip-01',
    code: 'VIP-01',
    name: 'اتاق VIP اختصاصی PS5',
    category: 'vip',
    specs: 'PlayStation 5 Pro · تلویزیون ۷۵ اینچ سینمایی · ۴ دسته · فضای عایق صوتی و مبل چرمی ۶ نفره',
    capacity: 6,
    hourlyPrice: 450000,
    status: 'active',
    image: '/images/zone_vip_room.jpg',
    order: 20,
    zoneLabel: 'اتاق اختصاصی',
  };

  return [...pcStations, ...ps5Stations, vipStation];
}

function createSeedDatabase(): ServerDatabase {
  const today = getTodayIsoDate();
  const yesterday = addDaysIso(today, -1);
  const twoDaysAgo = addDaysIso(today, -2);
  const tomorrow = addDaysIso(today, 1);
  const nowHour = Math.min(Math.max(new Date().getHours(), 14), 21);

  return {
    stations: createInitialStations(),
    bookings: [
      {
        id: 'bk-seed-1',
        trackingCode: 'BFIT-48K2P',
        stationId: 'pc-01',
        stationCode: 'PC-01',
        stationName: 'سیستم گیمینگ 1',
        category: 'pc',
        customerName: 'امیرحسین رضایی',
        customerPhone: '09123456781',
        customerEmail: 'amir@example.com',
        date: today,
        jalaliDate: formatJalaliDate(today),
        startHour: nowHour,
        durationHours: 2,
        totalPrice: 280000,
        status: 'confirmed',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
      },
      {
        id: 'bk-seed-2',
        trackingCode: 'BFIT-72M9Q',
        stationId: 'pc-05',
        stationCode: 'PC-05',
        stationName: 'سیستم گیمینگ 5',
        category: 'pc',
        customerName: 'سارا محمدی',
        customerPhone: '09351122334',
        date: today,
        jalaliDate: formatJalaliDate(today),
        startHour: nowHour,
        durationHours: 3,
        totalPrice: 330000,
        status: 'active',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
      },
      {
        id: 'bk-seed-3',
        trackingCode: 'BFIT-91C4X',
        stationId: 'ps5-02',
        stationCode: 'PS5-02',
        stationName: 'جایگاه پلی‌استیشن 2',
        category: 'ps5',
        customerName: 'دانیال کریمی',
        customerPhone: '09198765432',
        date: today,
        jalaliDate: formatJalaliDate(today),
        startHour: nowHour,
        durationHours: 2,
        totalPrice: 360000,
        status: 'confirmed',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      },
      {
        id: 'bk-seed-4',
        trackingCode: 'BFIT-23L7R',
        stationId: 'ps5-06',
        stationCode: 'PS5-06',
        stationName: 'جایگاه پلی‌استیشن 6',
        category: 'ps5',
        customerName: 'پارسا نوری',
        customerPhone: '09382211445',
        date: today,
        jalaliDate: formatJalaliDate(today),
        startHour: Math.min(nowHour + 1, 22),
        durationHours: 2,
        totalPrice: 360000,
        status: 'pending',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 1800 * 1000).toISOString(),
      },
      {
        id: 'bk-seed-5',
        trackingCode: 'BFIT-55V8T',
        stationId: 'vip-01',
        stationCode: 'VIP-01',
        stationName: 'اتاق VIP اختصاصی PS5',
        category: 'vip',
        customerName: 'ماهان جلالی',
        customerPhone: '09120099887',
        customerEmail: 'mahan@example.com',
        date: tomorrow,
        jalaliDate: formatJalaliDate(tomorrow),
        startHour: 19,
        durationHours: 3,
        totalPrice: 1350000,
        notes: 'تورنمنت دوستانه ۴ نفره EA FC',
        status: 'confirmed',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
      },
      {
        id: 'bk-seed-6',
        trackingCode: 'BFIT-19H3N',
        stationId: 'vip-01',
        stationCode: 'VIP-01',
        stationName: 'اتاق VIP اختصاصی PS5',
        category: 'vip',
        customerName: 'نیما صادقی',
        customerPhone: '09365544332',
        date: yesterday,
        jalaliDate: formatJalaliDate(yesterday),
        startHour: 20,
        durationHours: 2,
        totalPrice: 900000,
        status: 'completed',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 28).toISOString(),
      },
      {
        id: 'bk-seed-7',
        trackingCode: 'BFIT-64P2D',
        stationId: 'pc-02',
        stationCode: 'PC-02',
        stationName: 'سیستم گیمینگ 2',
        category: 'pc',
        customerName: 'آرش کاظمی',
        customerPhone: '09127766554',
        date: twoDaysAgo,
        jalaliDate: formatJalaliDate(twoDaysAgo),
        startHour: 17,
        durationHours: 3,
        totalPrice: 420000,
        status: 'completed',
        paymentStatus: 'in_person',
        createdAt: new Date(Date.now() - 3600 * 1000 * 52).toISOString(),
      },
    ],
    schedule: {
      openHour: 10,
      closeHour: 24,
      slotStepHours: 1,
      maxDurationHours: 4,
      blockedDates: [],
      blockedHours: [],
      announcement: 'تورنمنت هفتگی EA FC و Valorant جمعه‌ها ساعت ۱۹ در bfit club برگزار می‌شود.',
    },
    theme: {
      accentColor: '#38bdf8',
      heroBg: '#070b14',
      availabilityBg: '#09101d',
      bookingBg: '#0b1322',
      magazineBg: '#070b14',
      aboutBg: '#0a111f',
      feedbackBg: '#080e1a',
      footerBg: '#05080f',
    },
    effects3D: { ...DEFAULT_EFFECTS_3D },
    gameMaster: {
      name: 'گیم مستر bfit club',
      phone: '09386561626',
      email: 'izatesplay@gmail.com',
      smsEnabled: true,
      emailEnabled: true,
      smsSender: '',
    },
    paymentGateway: {
      enabled: false,
      provider: 'zarinpal',
      sandbox: true,
      merchantId: '',
      callbackUrl: '',
      depositPercent: 100,
      baseHourlyPrices: {
        pc: 120000,
        ps5: 180000,
        vip: 450000,
      },
    },
    clubInfo: {
      name: 'bfit club',
      tagline: 'فضای حرفه‌ای بازی‌های PC، کنسول‌های PS5 و اتاق VIP اختصاصی',
      aboutText:
        'گیم‌نت bfit club با هدف ایجاد یک فضای آرام، تاریک، مدرن و بدون شلوغی برای گیمرهای جدی و دورهمی‌های دوستانه طراحی شده است. تمام ۱۰ سیستم کامپیوتر ما به کارت گرافیک سری RTX 40 و مانیتورهای با نرخ نوسازی بالا مجهز هستند و در بخش کنسول، ۹ جایگاه مستقل PS5 با نمایشگرهای OLED و یک اتاق VIP اختصاصی عایق صوتی برای جمع‌های ۶ نفره آماده رزرو آنلاین است.',
      address: 'تهران، بلوار اصلی، مجتمع مدرن، طبقه دوم، واحد bfit club',
      phone: '021-88990011 / 09386561626',
      instagram: '@bfit.club',
      telegram: '@bfitclub_ir',
      email: 'izatesplay@gmail.com',
      workingHoursText: 'همه‌روزه از ساعت ۱۰:۰۰ صبح تا ۲۴:۰۰ بامداد',
    },
    articles: [
      {
        id: 'art-1',
        title: 'آغاز ثبت‌نام جام پاییزی EA FC روی نمایشگرهای OLED در bfit club',
        summary: 'مسابقات حذفی تک‌به‌تک و دو‌به‌دو در اتاق VIP و لانج PS5 با جوایز نقدی و اعتبار سانس رایگان.',
        content:
          'جام هفتگی EA FC این هفته با حضور ۳۲ بازیکن در دو بخش تک‌نفره و دونفره برگزار می‌شود. تمامی مسابقات مرحله یک‌چهارم نهایی به بعد روی نمایشگر ۷۵ اینچ اتاق VIP با نرخ فریم پایدار و دسته‌های جدید DualSense انجام خواهد شد. برای ثبت‌نام سریع می‌توانید از طریق فرم رزرو یا ارتباط مستقیم با گیم‌مستر در باشگاه هماهنگ کنید.',
        category: 'تورنمنت',
        image: '/images/news_tournament_arena.jpg',
        author: 'تیم تحریریه bfit club',
        publishedAt: today,
        jalaliDate: formatJalaliDate(today),
        readTimeMinutes: 3,
      },
      {
        id: 'art-2',
        title: 'بهینه‌سازی تنظیمات مانیتور ۲۴۰ هرتز برای بازی‌های رقابتی FPS',
        summary: 'راهنمای عملی برای کاهش تاخیر ورودی و شفافیت بیشتر تصویر در سیستم‌های ردیف پرو باشگاه.',
        content:
          'در بازی‌های شوتر تاکتیکی مانند Valorant و CS2، سرعت واکنش و وضوح حرکت تفاوت اصلی را می‌سازد. در سیستم‌های PC ردیف پرو bfit club تمام مانیتورها روی ۲۴۰ هرتز و زمان پاسخ‌دهی ۱ میلی‌ثانیه کالیبره شده‌اند تا بدون نیاز به تغییر تنظیمات پیچیده، بیشترین روانی تصویر را تجربه کنید.',
        category: 'آموزش',
        image: '/images/zone_pc_pro.jpg',
        author: 'گیم مستر',
        publishedAt: yesterday,
        jalaliDate: formatJalaliDate(yesterday),
        readTimeMinutes: 4,
      },
      {
        id: 'art-3',
        title: 'اتاق VIP اختصاصی: تجربه سینمایی PS5 برای جمع‌های دوستانه',
        summary: 'چرا اتاق عایق صوتی با نمایشگر ۷۵ اینچ و سیستم صدای فراگیر بهترین گزینه برای شب‌های بازی گروهی است.',
        content:
          'اگر به دنبال فضایی کاملاً خصوصی برای دورهمی‌های ۴ تا ۶ نفره هستید، اتاق VIP باشگاه bfit club با نورپردازی آبی ملایم قابل تنظیم، مبل چرمی راحت، ۴ دسته هم‌زمان و پذیرایی اختصاصی آماده میزبانی از مسابقات دوستانه و جشن‌های گیمینگ شماست.',
        category: 'بررسی بازی',
        image: '/images/zone_vip_room.jpg',
        author: 'تحریریه کلاب',
        publishedAt: twoDaysAgo,
        jalaliDate: formatJalaliDate(twoDaysAgo),
        readTimeMinutes: 3,
      },
      {
        id: 'art-4',
        title: 'به‌روزرسانی آرشیو بازی‌های جدید PS5 روی تمام ۹ جایگاه لانج',
        summary: 'عناوین داستانی و ورزشی روز با جدیدترین آپدیت‌ها و بدون نیاز به انتظار روی تمام کنسول‌ها نصب شد.',
        content:
          'آرشیو بازی‌های کنسولی لانج شرقی و غربی bfit club با آخرین نسخه‌های ورزشی، مسابقه‌ای و اکشن به‌روزرسانی شد. تمام کنسول‌ها به صورت روزانه از نظر شارژ دسته‌ها و آخرین آپدیت‌ها توسط گیم‌مستر بررسی می‌شوند.',
        category: 'اخبار',
        image: '/images/zone_ps5_lounge.jpg',
        author: 'تیم فنی باشگاه',
        publishedAt: twoDaysAgo,
        jalaliDate: formatJalaliDate(twoDaysAgo),
        readTimeMinutes: 2,
      },
    ],
    feedback: [
      {
        id: 'fb-1',
        name: 'علی مرادی',
        contact: '09123334455',
        type: 'suggestion',
        rating: 5,
        message: 'فضای سالن فوق‌العاده تمیز و آرامه. پیشنهاد می‌کنم مسابقات هفتگی Tekken هم به برنامه اضافه بشه.',
        status: 'new',
        createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      },
      {
        id: 'fb-2',
        name: 'فرهاد شریفی',
        contact: 'farhad@example.com',
        type: 'hardware',
        rating: 4,
        message: 'دسته دوم جایگاه PS5-04 کمی سفت شده بود، ممنون می‌شم گیم‌مستر بررسی کنه.',
        status: 'reviewed',
        adminNote: 'به گیم‌مستر ارجاع شد و بررسی شد.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 20).toISOString(),
      },
    ],
    users: [
      {
        id: 'usr-admin-1',
        name: 'مدیر bfit club',
        phone: '09386561626',
        email: 'izatesplay@gmail.com',
        role: 'admin',
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 30).toISOString(),
      },
      {
        id: 'usr-cust-1',
        name: 'امیرحسین رضایی',
        phone: '09123456781',
        email: 'amir@example.com',
        role: 'customer',
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 12).toISOString(),
      },
      {
        id: 'usr-cust-2',
        name: 'ماهان جلالی',
        phone: '09120099887',
        email: 'mahan@example.com',
        role: 'customer',
        active: true,
        createdAt: new Date(Date.now() - 86400 * 1000 * 5).toISOString(),
      },
    ],
    notificationLogs: [
      {
        id: 'nl-1',
        bookingId: 'bk-seed-5',
        trackingCode: 'BFIT-55V8T',
        channel: 'sms',
        recipient: '09386561626',
        subject: 'رزرو جدید VIP-01',
        body: 'رزرو اتاق VIP برای ماهان جلالی ثبت شد. کد پیگیری: BFIT-55V8T',
        status: 'simulated',
        provider: 'kavenegar',
        detail: 'در انتظار تنظیم کلید KAVENEGAR_API_KEY در تنظیمات سرور.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
      },
      {
        id: 'nl-2',
        bookingId: 'bk-seed-5',
        trackingCode: 'BFIT-55V8T',
        channel: 'email',
        recipient: 'izatesplay@gmail.com',
        subject: 'رزرو جدید bfit club — BFIT-55V8T',
        body: 'جزئیات رزرو VIP-01 برای ماهان جلالی ثبت و در پنل قرار گرفت.',
        status: 'simulated',
        provider: 'smtp',
        detail: 'در انتظار تنظیم اطلاعات SMTP در متغیرهای محیطی سرور.',
        createdAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
      },
    ],
    adminAuth: null,
  };
}

function normalizeDb(raw: ServerDatabase): ServerDatabase {
  return {
    ...raw,
    effects3D: {
      ...DEFAULT_EFFECTS_3D,
      ...(raw.effects3D || {}),
    },
  };
}

async function ensureDbFile(): Promise<ServerDatabase> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    return normalizeDb(JSON.parse(raw) as ServerDatabase);
  } catch {
    const seed = createSeedDatabase();
    await fs.mkdir(DB_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(seed, null, 2), 'utf8');
    await fs.rename(tmpFile, DB_FILE);
    return seed;
  }
}

async function readActiveDb(): Promise<ServerDatabase> {
  if (isMysqlConfigured()) {
    try {
      const db = await loadDatabaseFromMysql(createSeedDatabase());
      return normalizeDb(db);
    } catch (err) {
      console.error('MySQL read failed, falling back to local JSON store:', err);
    }
  }
  return ensureDbFile();
}

async function writeLocalDbFile(db: ServerDatabase): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmpFile, DB_FILE);
}

export async function readDb(): Promise<ServerDatabase> {
  return readActiveDb();
}

export async function mutateDb<T>(mutator: (db: ServerDatabase) => T | Promise<T>): Promise<T> {
  const prev = globalForDb.__bfitDbWriteLock ?? Promise.resolve();
  let release!: () => void;
  globalForDb.__bfitDbWriteLock = new Promise<void>((resolve) => {
    release = resolve;
  });

  await prev;
  try {
    const db = await readActiveDb();
    const result = await mutator(db);
    const normalized = normalizeDb(db);

    if (isMysqlConfigured()) {
      await saveDatabaseToMysql(normalized);
      await writeLocalDbFile(normalized).catch(() => undefined);
    } else {
      await writeLocalDbFile(normalized);
    }

    return result;
  } finally {
    release();
  }
}

export function buildPublicState(db: ServerDatabase): PublicStatePayload {
  const activeBookings = db.bookings.filter((b) => b.status !== 'cancelled');
  return {
    stations: [...db.stations].sort((a, b) => a.order - b.order),
    bookedSlots: activeBookings.map((b) => ({
      stationId: b.stationId,
      date: b.date,
      startHour: b.startHour,
      durationHours: b.durationHours,
      status: b.status,
    })),
    schedule: db.schedule,
    theme: db.theme,
    effects3D: {
      ...DEFAULT_EFFECTS_3D,
      ...(db.effects3D || {}),
    },
    clubInfo: db.clubInfo,
    articles: [...db.articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    paymentSummary: {
      enabled: db.paymentGateway.enabled,
      provider: 'zarinpal',
      sandbox: db.paymentGateway.sandbox,
      depositPercent: db.paymentGateway.depositPercent,
      baseHourlyPrices: db.paymentGateway.baseHourlyPrices,
    },
    serverDate: getTodayIsoDate(),
    serverHour: new Date().getHours(),
  };
}

