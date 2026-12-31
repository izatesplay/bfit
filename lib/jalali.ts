export function toPersianDigits(value: string | number): string {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatToman(amount: number): string {
  const formatted = Math.max(0, Math.round(amount)).toLocaleString('en-US');
  return `${toPersianDigits(formatted)} تومان`;
}

export function formatHourRange(startHour: number, durationHours: number): string {
  const pad = (h: number) => `${String(h % 24).padStart(2, '0')}:۰۰`;
  const start = `${toPersianDigits(String(startHour % 24).padStart(2, '0'))}:۰۰`;
  const endHour = startHour + durationHours;
  const end =
    endHour === 24
      ? '۲۴:۰۰'
      : `${toPersianDigits(String(endHour % 24).padStart(2, '0'))}:۰۰`;
  void pad;
  return `${start} تا ${end}`;
}

export function formatHourLabel(hour: number): string {
  if (hour === 24) return '۲۴:۰۰';
  return `${toPersianDigits(String(hour % 24).padStart(2, '0'))}:۰۰`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const ry = dt.getUTCFullYear();
  const rm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const rd = String(dt.getUTCDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

export function formatJalaliDate(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return isoDate;
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function formatJalaliWeekday(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    if (!y || !m || !d) return '';
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      weekday: 'long',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return '';
  }
}

export function formatJalaliDateTime(isoTimestamp: string): string {
  try {
    const dt = new Date(isoTimestamp);
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(dt);
  } catch {
    return isoTimestamp;
  }
}

export function formatJalaliDayShort(isoDate: string): string {
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function hasTimeOverlap(
  aStart: number,
  aDuration: number,
  bStart: number,
  bDuration: number
): boolean {
  const aEnd = aStart + aDuration;
  const bEnd = bStart + bDuration;
  return aStart < bEnd && bStart < aEnd;
}

export function generateUpcomingDates(count = 7, baseIso?: string): {
  iso: string;
  jalaliShort: string;
  jalaliFull: string;
  weekday: string;
}[] {
  const start = baseIso ?? getTodayIsoDate();
  return Array.from({ length: count }, (_, i) => {
    const iso = addDaysIso(start, i);
    return {
      iso,
      jalaliShort: formatJalaliDayShort(iso),
      jalaliFull: formatJalaliDate(iso),
      weekday: i === 0 ? 'امروز' : i === 1 ? 'فردا' : formatJalaliWeekday(iso),
    };
  });
}

export const CATEGORY_LABELS: Record<'pc' | 'ps5' | 'vip', string> = {
  pc: 'سیستم PC',
  ps5: 'کنسول PS5',
  vip: 'اتاق VIP',
};

export const BOOKING_STATUS_LABELS: Record<
  'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled',
  string
> = {
  pending: 'در انتظار تایید',
  confirmed: 'تایید شده',
  active: 'در حال بازی',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
};

export const PAYMENT_STATUS_LABELS: Record<
  'in_person' | 'unpaid' | 'paid' | 'refunded',
  string
> = {
  in_person: 'پرداخت حضوری',
  unpaid: 'در انتظار پرداخت آنلاین',
  paid: 'پرداخت شده',
  refunded: 'مرجوع شده',
};

export const FEEDBACK_TYPE_LABELS: Record<'suggestion' | 'criticism' | 'hardware', string> = {
  suggestion: 'پیشنهاد',
  criticism: 'انتقاد',
  hardware: 'گزارش سیستم / دسته',
};

export const FEEDBACK_STATUS_LABELS: Record<'new' | 'reviewed' | 'resolved', string> = {
  new: 'جدید',
  reviewed: 'بررسی‌شده',
  resolved: 'رسیدگی شده',
};

export const SMS_PROVIDER_LABELS: Record<
  'kavenegar' | 'melipayamak' | 'smsir' | 'farazsms' | 'custom',
  string
> = {
  kavenegar: 'کاوه‌نگار',
  melipayamak: 'ملی‌پیامک',
  smsir: 'SMS.ir',
  farazsms: 'فراز اس‌ام‌اس / IPPanel',
  custom: 'وب‌سرویس سفارشی',
};
