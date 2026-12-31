export type StationCategory = 'pc' | 'ps5' | 'vip';

export type StationStatus = 'active' | 'maintenance';

export interface Station {
  id: string;
  code: string;
  name: string;
  category: StationCategory;
  specs: string;
  capacity: number;
  hourlyPrice: number; // Toman
  status: StationStatus;
  image: string;
  order: number;
  zoneLabel: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled';

export type PaymentStatus = 'in_person' | 'unpaid' | 'paid' | 'refunded';

export interface Booking {
  id: string;
  trackingCode: string;
  stationId: string;
  stationCode: string;
  stationName: string;
  category: StationCategory;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  userId?: string;
  date: string; // YYYY-MM-DD
  jalaliDate: string;
  startHour: number; // e.g., 14 for 14:00
  durationHours: number; // 1..4
  totalPrice: number; // Toman
  notes?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentAuthority?: string;
  createdAt: string;
}

export interface ScheduleSettings {
  openHour: number; // 0..23
  closeHour: number; // 1..24 (can exceed openHour; e.g. 24 = midnight)
  slotStepHours: number; // usually 1
  maxDurationHours: number; // e.g. 4
  blockedDates: string[]; // YYYY-MM-DD
  blockedHours: number[]; // hours closed daily
  announcement: string;
}

export interface ThemeSettings {
  accentColor: string;
  heroBg: string;
  availabilityBg: string;
  bookingBg: string;
  magazineBg: string;
  aboutBg: string;
  feedbackBg: string;
  footerBg: string;
}

export interface Effects3DSettings {
  background3D: boolean;
  heroTilt3D: boolean;
  floorMap3D: boolean;
  stationCards3D: boolean;
  magazineCards3D: boolean;
}

export type SmsProviderId = 'kavenegar' | 'melipayamak' | 'smsir' | 'farazsms' | 'custom';

export interface SmsProvidersConfig {
  kavenegar?: {
    apiKey?: string;
    sender?: string;
  };
  melipayamak?: {
    username?: string;
    password?: string;
    sender?: string;
  };
  smsir?: {
    apiKey?: string;
    lineNumber?: string;
  };
  farazsms?: {
    apiKey?: string;
    sender?: string;
  };
  custom?: {
    endpoint?: string;
    apiKey?: string;
    sender?: string;
  };
}

export interface GameMasterSettings {
  name: string;
  phone: string;
  email: string;
  smsEnabled: boolean;
  emailEnabled: boolean;
  smsSender: string;
  smsProvider?: SmsProviderId;
  smsFallbackProvider?: SmsProviderId | '';
  // Server-side multi-panel SMS & Email (SMTP) connection settings.
  // All secrets (API keys and passwords) are write-only and never exposed in GET responses.
  kavenegarApiKey?: string;
  smsProviders?: SmsProvidersConfig;
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
  smtpSecure?: boolean;
}

export interface PaymentGatewaySettings {
  enabled: boolean;
  provider: 'zarinpal';
  sandbox: boolean;
  merchantIdConfigured: boolean;
  merchantIdPreview: string;
  callbackUrl: string;
  depositPercent: number; // 1..100
  baseHourlyPrices: {
    pc: number;
    ps5: number;
    vip: number;
  };
}

export interface ClubInfo {
  name: string;
  tagline: string;
  aboutText: string;
  address: string;
  phone: string;
  instagram: string;
  telegram: string;
  email: string;
  workingHoursText: string;
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: 'اخبار' | 'بررسی بازی' | 'تورنمنت' | 'آموزش';
  image: string;
  author: string;
  publishedAt: string; // YYYY-MM-DD
  jalaliDate: string;
  readTimeMinutes: number;
}

export type FeedbackType = 'suggestion' | 'criticism' | 'hardware';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface FeedbackItem {
  id: string;
  name: string;
  contact: string;
  type: FeedbackType;
  rating: number;
  message: string;
  status: FeedbackStatus;
  adminNote?: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: 'customer' | 'admin';
  active: boolean;
  createdAt: string;
  passwordHash?: string;
  salt?: string;
}

export type PublicUser = Omit<UserAccount, 'passwordHash' | 'salt'>;

export interface NotificationLog {
  id: string;
  bookingId?: string;
  trackingCode?: string;
  channel: 'sms' | 'email';
  recipient: string;
  subject: string;
  body: string;
  status: 'sent' | 'simulated' | 'failed';
  provider: SmsProviderId | 'smtp';
  detail: string;
  createdAt: string;
}

export interface AdminAuthRecord {
  username: string;
  passwordHash: string;
  salt: string;
  updatedAt: string;
}

export interface ServerDatabase {
  stations: Station[];
  bookings: Booking[];
  schedule: ScheduleSettings;
  theme: ThemeSettings;
  effects3D: Effects3DSettings;
  gameMaster: GameMasterSettings;
  paymentGateway: Omit<PaymentGatewaySettings, 'merchantIdConfigured' | 'merchantIdPreview'> & {
    merchantId: string;
  };
  clubInfo: ClubInfo;
  articles: Article[];
  feedback: FeedbackItem[];
  users: UserAccount[];
  notificationLogs: NotificationLog[];
  adminAuth: AdminAuthRecord | null;
}

export interface PublicSlotBookingSummary {
  stationId: string;
  date: string;
  startHour: number;
  durationHours: number;
  status: BookingStatus;
}

export interface PublicStatePayload {
  stations: Station[];
  bookedSlots: PublicSlotBookingSummary[];
  schedule: ScheduleSettings;
  theme: ThemeSettings;
  effects3D: Effects3DSettings;
  clubInfo: ClubInfo;
  articles: Article[];
  paymentSummary: {
    enabled: boolean;
    provider: 'zarinpal';
    sandbox: boolean;
    depositPercent: number;
    baseHourlyPrices: {
      pc: number;
      ps5: number;
      vip: number;
    };
  };
  serverDate: string;
  serverHour: number;
}
