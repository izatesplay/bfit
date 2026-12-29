import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';
import type {
  AdminAuthRecord,
  Article,
  Booking,
  ClubInfo,
  Effects3DSettings,
  FeedbackItem,
  GameMasterSettings,
  NotificationLog,
  ScheduleSettings,
  ServerDatabase,
  Station,
  ThemeSettings,
  UserAccount,
} from './types';

const globalForMysql = globalThis as unknown as {
  __bfitMysqlPool?: Pool;
  __bfitMysqlPoolSig?: string;
  __bfitMysqlSchemaReady?: boolean;
};

export interface MysqlConfigSummary {
  configured: boolean;
  host: string;
  port: number;
  database: string;
  userSet: boolean;
  passwordSet: boolean;
}

function getMysqlEnv() {
  const host = process.env.MYSQL_HOST?.trim() || '';
  const portRaw = Number(process.env.MYSQL_PORT || '3306');
  const port = Number.isFinite(portRaw) && portRaw > 0 ? Math.round(portRaw) : 3306;
  const user = process.env.MYSQL_USER?.trim() || '';
  const password = process.env.MYSQL_PASSWORD ?? '';
  const database = process.env.MYSQL_DATABASE?.trim() || '';
  return { host, port, user, password, database };
}

export function isMysqlConfigured(): boolean {
  const { host, user, database } = getMysqlEnv();
  return Boolean(host && user && database);
}

export function getMysqlConfigSummary(): MysqlConfigSummary {
  const { host, port, user, password, database } = getMysqlEnv();
  return {
    configured: Boolean(host && user && database),
    host,
    port,
    database,
    userSet: Boolean(user),
    passwordSet: Boolean(password),
  };
}

function getPool(): Pool {
  const { host, port, user, password, database } = getMysqlEnv();
  const sig = `${host}:${port}:${user}:${database}`;
  if (!globalForMysql.__bfitMysqlPool || globalForMysql.__bfitMysqlPoolSig !== sig) {
    globalForMysql.__bfitMysqlPool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      charset: 'utf8mb4',
      waitForConnections: true,
      connectionLimit: 6,
      connectTimeout: 6000,
    });
    globalForMysql.__bfitMysqlPoolSig = sig;
    globalForMysql.__bfitMysqlSchemaReady = false;
  }
  return globalForMysql.__bfitMysqlPool;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS bfit_stations (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(32) NOT NULL,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(16) NOT NULL,
    specs TEXT NOT NULL,
    capacity INT NOT NULL DEFAULT 1,
    hourly_price INT NOT NULL DEFAULT 120000,
    status VARCHAR(24) NOT NULL DEFAULT 'active',
    image VARCHAR(255) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    zone_label VARCHAR(80) NOT NULL DEFAULT 'سالن اصلی'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(32) NOT NULL DEFAULT '',
    email VARCHAR(160) NOT NULL DEFAULT '',
    role VARCHAR(24) NOT NULL DEFAULT 'customer',
    active TINYINT(1) NOT NULL DEFAULT 1,
    password_hash VARCHAR(255) NULL,
    salt VARCHAR(128) NULL,
    created_at VARCHAR(48) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_bookings (
    id VARCHAR(64) PRIMARY KEY,
    tracking_code VARCHAR(32) NOT NULL,
    station_id VARCHAR(64) NOT NULL,
    station_code VARCHAR(32) NOT NULL,
    station_name VARCHAR(120) NOT NULL,
    category VARCHAR(16) NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(32) NOT NULL,
    customer_email VARCHAR(160) NULL,
    user_id VARCHAR(64) NULL,
    booking_date VARCHAR(16) NOT NULL,
    jalali_date VARCHAR(64) NOT NULL,
    start_hour INT NOT NULL,
    duration_hours INT NOT NULL,
    total_price INT NOT NULL,
    notes TEXT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending',
    payment_status VARCHAR(24) NOT NULL DEFAULT 'in_person',
    payment_authority VARCHAR(128) NULL,
    created_at VARCHAR(48) NOT NULL,
    INDEX idx_bookings_date (booking_date),
    INDEX idx_bookings_station (station_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_articles (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    summary TEXT NOT NULL,
    content LONGTEXT NOT NULL,
    category VARCHAR(48) NOT NULL,
    image VARCHAR(255) NOT NULL,
    author VARCHAR(100) NOT NULL,
    published_at VARCHAR(16) NOT NULL,
    jalali_date VARCHAR(64) NOT NULL,
    read_time_minutes INT NOT NULL DEFAULT 3
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_feedback (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    contact VARCHAR(160) NOT NULL DEFAULT '',
    type VARCHAR(32) NOT NULL,
    rating INT NOT NULL DEFAULT 5,
    message TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'new',
    admin_note TEXT NULL,
    created_at VARCHAR(48) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_notification_logs (
    id VARCHAR(64) PRIMARY KEY,
    booking_id VARCHAR(64) NULL,
    tracking_code VARCHAR(32) NULL,
    channel VARCHAR(16) NOT NULL,
    recipient VARCHAR(160) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(24) NOT NULL,
    provider VARCHAR(24) NOT NULL,
    detail TEXT NOT NULL,
    created_at VARCHAR(48) NOT NULL,
    INDEX idx_logs_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_app_settings (
    setting_key VARCHAR(64) PRIMARY KEY,
    setting_value LONGTEXT NOT NULL,
    updated_at VARCHAR(48) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS bfit_admin_auth (
    id VARCHAR(32) PRIMARY KEY,
    username VARCHAR(80) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    salt VARCHAR(128) NOT NULL,
    updated_at VARCHAR(48) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

export async function ensureMysqlTables(): Promise<void> {
  if (!isMysqlConfigured()) return;
  if (globalForMysql.__bfitMysqlSchemaReady) return;
  const pool = getPool();
  for (const sql of SCHEMA_STATEMENTS) {
    await pool.query(sql);
  }
  globalForMysql.__bfitMysqlSchemaReady = true;
}

export async function testMysqlConnection(): Promise<{ ok: boolean; message: string }> {
  if (!isMysqlConfigured()) {
    return {
      ok: false,
      message:
        'متغیرهای MYSQL_HOST، MYSQL_USER و MYSQL_DATABASE هنوز تنظیم نشده‌اند. سایت موقتاً روی ذخیره‌سازی داخلی فعال است.',
    };
  }
  try {
    const pool = getPool();
    await pool.query('SELECT 1 AS ok');
    globalForMysql.__bfitMysqlSchemaReady = false;
    await ensureMysqlTables();
    return {
      ok: true,
      message: 'اتصال به دیتابیس MySQL برقرار است و جداول bfit club آماده هستند.',
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const detail = code ? ` (کد خطا: ${code})` : '';
    return {
      ok: false,
      message: `اتصال به سرور MySQL ناموفق بود${detail}. لطفاً آدرس سرور، نام کاربری و دسترسی‌ها را بررسی کنید.`,
    };
  }
}

function parseJsonSafe<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function loadDatabaseFromMysql(fallbackSeed: ServerDatabase): Promise<ServerDatabase> {
  await ensureMysqlTables();
  const pool = getPool();

  const [settingsRows] = await pool.query<RowDataPacket[]>(
    'SELECT setting_key, setting_value FROM bfit_app_settings'
  );

  if (settingsRows.length === 0) {
    await saveDatabaseToMysql(fallbackSeed);
    return fallbackSeed;
  }

  const settingsMap = new Map<string, string>();
  for (const row of settingsRows) {
    settingsMap.set(String(row.setting_key), String(row.setting_value));
  }

  const [stationRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, code, name, category, specs, capacity, hourly_price, status, image, sort_order, zone_label FROM bfit_stations ORDER BY sort_order ASC'
  );
  const [userRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, phone, email, role, active, password_hash, salt, created_at FROM bfit_users ORDER BY created_at DESC'
  );
  const [bookingRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, tracking_code, station_id, station_code, station_name, category, customer_name, customer_phone, customer_email, user_id, booking_date, jalali_date, start_hour, duration_hours, total_price, notes, status, payment_status, payment_authority, created_at FROM bfit_bookings ORDER BY created_at DESC'
  );
  const [articleRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, title, summary, content, category, image, author, published_at, jalali_date, read_time_minutes FROM bfit_articles ORDER BY published_at DESC'
  );
  const [feedbackRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, contact, type, rating, message, status, admin_note, created_at FROM bfit_feedback ORDER BY created_at DESC'
  );
  const [logRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, booking_id, tracking_code, channel, recipient, subject, body, status, provider, detail, created_at FROM bfit_notification_logs ORDER BY created_at DESC LIMIT 200'
  );
  const [adminRows] = await pool.query<RowDataPacket[]>(
    'SELECT username, password_hash, salt, updated_at FROM bfit_admin_auth WHERE id = ? LIMIT 1',
    ['primary']
  );

  const stations: Station[] = stationRows.map((r) => ({
    id: String(r.id),
    code: String(r.code),
    name: String(r.name),
    category: r.category as Station['category'],
    specs: String(r.specs),
    capacity: Number(r.capacity),
    hourlyPrice: Number(r.hourly_price),
    status: r.status as Station['status'],
    image: String(r.image),
    order: Number(r.sort_order),
    zoneLabel: String(r.zone_label),
  }));

  const users: UserAccount[] = userRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    email: String(r.email),
    role: r.role as UserAccount['role'],
    active: Boolean(r.active),
    passwordHash: r.password_hash ? String(r.password_hash) : undefined,
    salt: r.salt ? String(r.salt) : undefined,
    createdAt: String(r.created_at),
  }));

  const bookings: Booking[] = bookingRows.map((r) => ({
    id: String(r.id),
    trackingCode: String(r.tracking_code),
    stationId: String(r.station_id),
    stationCode: String(r.station_code),
    stationName: String(r.station_name),
    category: r.category as Booking['category'],
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    userId: r.user_id ? String(r.user_id) : undefined,
    date: String(r.booking_date),
    jalaliDate: String(r.jalali_date),
    startHour: Number(r.start_hour),
    durationHours: Number(r.duration_hours),
    totalPrice: Number(r.total_price),
    notes: r.notes ? String(r.notes) : undefined,
    status: r.status as Booking['status'],
    paymentStatus: r.payment_status as Booking['paymentStatus'],
    paymentAuthority: r.payment_authority ? String(r.payment_authority) : undefined,
    createdAt: String(r.created_at),
  }));

  const articles: Article[] = articleRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    summary: String(r.summary),
    content: String(r.content),
    category: r.category as Article['category'],
    image: String(r.image),
    author: String(r.author),
    publishedAt: String(r.published_at),
    jalaliDate: String(r.jalali_date),
    readTimeMinutes: Number(r.read_time_minutes),
  }));

  const feedback: FeedbackItem[] = feedbackRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    contact: String(r.contact),
    type: r.type as FeedbackItem['type'],
    rating: Number(r.rating),
    message: String(r.message),
    status: r.status as FeedbackItem['status'],
    adminNote: r.admin_note ? String(r.admin_note) : undefined,
    createdAt: String(r.created_at),
  }));

  const notificationLogs: NotificationLog[] = logRows.map((r) => ({
    id: String(r.id),
    bookingId: r.booking_id ? String(r.booking_id) : undefined,
    trackingCode: r.tracking_code ? String(r.tracking_code) : undefined,
    channel: r.channel as NotificationLog['channel'],
    recipient: String(r.recipient),
    subject: String(r.subject),
    body: String(r.body),
    status: r.status as NotificationLog['status'],
    provider: r.provider as NotificationLog['provider'],
    detail: String(r.detail),
    createdAt: String(r.created_at),
  }));

  const adminAuth: AdminAuthRecord | null = adminRows[0]
    ? {
        username: String(adminRows[0].username),
        passwordHash: String(adminRows[0].password_hash),
        salt: String(adminRows[0].salt),
        updatedAt: String(adminRows[0].updated_at),
      }
    : null;

  return {
    stations: stations.length > 0 ? stations : fallbackSeed.stations,
    bookings,
    schedule: parseJsonSafe<ScheduleSettings>(settingsMap.get('schedule'), fallbackSeed.schedule),
    theme: parseJsonSafe<ThemeSettings>(settingsMap.get('theme'), fallbackSeed.theme),
    effects3D: {
      ...fallbackSeed.effects3D,
      ...parseJsonSafe<Partial<Effects3DSettings>>(settingsMap.get('effects3D'), {}),
    },
    gameMaster: parseJsonSafe<GameMasterSettings>(
      settingsMap.get('gameMaster'),
      fallbackSeed.gameMaster
    ),
    paymentGateway: parseJsonSafe<ServerDatabase['paymentGateway']>(
      settingsMap.get('paymentGateway'),
      fallbackSeed.paymentGateway
    ),
    clubInfo: parseJsonSafe<ClubInfo>(settingsMap.get('clubInfo'), fallbackSeed.clubInfo),
    articles,
    feedback,
    users,
    notificationLogs,
    adminAuth,
  };
}

export async function saveDatabaseToMysql(db: ServerDatabase): Promise<void> {
  await ensureMysqlTables();
  const pool = getPool();
  const conn = await pool.getConnection();
  const now = new Date().toISOString();

  try {
    await conn.beginTransaction();

    await conn.query('DELETE FROM bfit_stations');
    for (const s of db.stations) {
      await conn.query(
        `INSERT INTO bfit_stations (id, code, name, category, specs, capacity, hourly_price, status, image, sort_order, zone_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id,
          s.code,
          s.name,
          s.category,
          s.specs,
          s.capacity,
          s.hourlyPrice,
          s.status,
          s.image,
          s.order,
          s.zoneLabel,
        ]
      );
    }

    await conn.query('DELETE FROM bfit_users');
    for (const u of db.users) {
      await conn.query(
        `INSERT INTO bfit_users (id, name, phone, email, role, active, password_hash, salt, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          u.id,
          u.name,
          u.phone,
          u.email,
          u.role,
          u.active ? 1 : 0,
          u.passwordHash ?? null,
          u.salt ?? null,
          u.createdAt,
        ]
      );
    }

    await conn.query('DELETE FROM bfit_bookings');
    for (const b of db.bookings) {
      await conn.query(
        `INSERT INTO bfit_bookings (id, tracking_code, station_id, station_code, station_name, category, customer_name, customer_phone, customer_email, user_id, booking_date, jalali_date, start_hour, duration_hours, total_price, notes, status, payment_status, payment_authority, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          b.id,
          b.trackingCode,
          b.stationId,
          b.stationCode,
          b.stationName,
          b.category,
          b.customerName,
          b.customerPhone,
          b.customerEmail ?? null,
          b.userId ?? null,
          b.date,
          b.jalaliDate,
          b.startHour,
          b.durationHours,
          b.totalPrice,
          b.notes ?? null,
          b.status,
          b.paymentStatus,
          b.paymentAuthority ?? null,
          b.createdAt,
        ]
      );
    }

    await conn.query('DELETE FROM bfit_articles');
    for (const a of db.articles) {
      await conn.query(
        `INSERT INTO bfit_articles (id, title, summary, content, category, image, author, published_at, jalali_date, read_time_minutes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id,
          a.title,
          a.summary,
          a.content,
          a.category,
          a.image,
          a.author,
          a.publishedAt,
          a.jalaliDate,
          a.readTimeMinutes,
        ]
      );
    }

    await conn.query('DELETE FROM bfit_feedback');
    for (const f of db.feedback) {
      await conn.query(
        `INSERT INTO bfit_feedback (id, name, contact, type, rating, message, status, admin_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [f.id, f.name, f.contact, f.type, f.rating, f.message, f.status, f.adminNote ?? null, f.createdAt]
      );
    }

    await conn.query('DELETE FROM bfit_notification_logs');
    for (const l of db.notificationLogs.slice(0, 200)) {
      await conn.query(
        `INSERT INTO bfit_notification_logs (id, booking_id, tracking_code, channel, recipient, subject, body, status, provider, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          l.id,
          l.bookingId ?? null,
          l.trackingCode ?? null,
          l.channel,
          l.recipient,
          l.subject,
          l.body,
          l.status,
          l.provider,
          l.detail,
          l.createdAt,
        ]
      );
    }

    const kvEntries: [string, unknown][] = [
      ['schedule', db.schedule],
      ['theme', db.theme],
      ['effects3D', db.effects3D],
      ['gameMaster', db.gameMaster],
      ['paymentGateway', db.paymentGateway],
      ['clubInfo', db.clubInfo],
    ];
    for (const [k, v] of kvEntries) {
      await conn.query(
        `INSERT INTO bfit_app_settings (setting_key, setting_value, updated_at)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at)`,
        [k, JSON.stringify(v), now]
      );
    }

    if (db.adminAuth) {
      await conn.query(
        `INSERT INTO bfit_admin_auth (id, username, password_hash, salt, updated_at)
         VALUES ('primary', ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE username = VALUES(username), password_hash = VALUES(password_hash), salt = VALUES(salt), updated_at = VALUES(updated_at)`,
        [db.adminAuth.username, db.adminAuth.passwordHash, db.adminAuth.salt, db.adminAuth.updatedAt]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
