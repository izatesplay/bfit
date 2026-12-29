import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { mutateDb } from '@/lib/store';
import {
  checkRateLimit,
  generateTrackingCode,
  getBearerPayload,
  getClientIp,
  isValidEmail,
  isValidIranPhone,
  isValidIsoCalendarDate,
  normalizeIranPhone,
  sanitizeSingleLine,
  sanitizeText,
} from '@/lib/security';
import { addDaysIso, formatJalaliDate, getTodayIsoDate, hasTimeOverlap } from '@/lib/jalali';
import { notifyGameMasterForBookingsGroup } from '@/lib/notifications';
import type { Booking, Station } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`booking_create:${ip}`, 12, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'تعداد درخواست‌های رزرو شما بیش از حد مجاز است. لطفاً چند دقیقه دیگر تلاش کنید.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const rawIds: string[] = Array.isArray(body.stationIds)
      ? body.stationIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => sanitizeSingleLine(id, 64))
          .filter(Boolean)
      : [];
    const singleId = sanitizeSingleLine(body.stationId, 64);
    const stationIds = Array.from(new Set(rawIds.length > 0 ? rawIds : singleId ? [singleId] : [])).slice(
      0,
      25
    );

    const customerName = sanitizeSingleLine(body.customerName, 120);
    const rawPhone = sanitizeSingleLine(body.customerPhone, 32);
    const customerEmail = sanitizeSingleLine(body.customerEmail, 160).toLowerCase();
    const date = sanitizeSingleLine(body.date, 16);
    const startHour = Number(body.startHour);
    const durationHours = Number(body.durationHours);
    const notes = sanitizeText(body.notes, 400);

    if (stationIds.length === 0 || !customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: 'لطفاً حداقل یک دستگاه و نام کامل خود را وارد کنید.' },
        { status: 400 }
      );
    }

    if (!isValidIranPhone(rawPhone)) {
      return NextResponse.json(
        { error: 'شماره موبایل معتبر وارد کنید (مثال: 09123456789).' },
        { status: 400 }
      );
    }
    const customerPhone = normalizeIranPhone(rawPhone);

    if (customerEmail && !isValidEmail(customerEmail)) {
      return NextResponse.json(
        { error: 'فرمت ایمیل وارد شده صحیح نیست.' },
        { status: 400 }
      );
    }

    const today = getTodayIsoDate();
    const minDate = addDaysIso(today, -1);
    const maxDate = addDaysIso(today, 120);
    if (!isValidIsoCalendarDate(date) || date < minDate || date > maxDate) {
      return NextResponse.json(
        { error: 'تاریخ انتخاب‌شده معتبر نیست.' },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(startHour) ||
      !Number.isInteger(durationHours) ||
      durationHours < 1
    ) {
      return NextResponse.json(
        { error: 'ساعت شروع و مدت زمان سانس نامعتبر است.' },
        { status: 400 }
      );
    }

    const session = getBearerPayload(req);

    const outcome = await mutateDb(async (db) => {
      if (db.schedule.blockedDates.includes(date)) {
        return { error: 'این تاریخ توسط مدیریت باشگاه تعطیل یا بسته شده است.', status: 409 as const };
      }
      if (
        durationHours > db.schedule.maxDurationHours ||
        startHour < db.schedule.openHour ||
        startHour + durationHours > db.schedule.closeHour
      ) {
        return {
          error: `ساعت انتخابی خارج از ساعات کاری باشگاه (${db.schedule.openHour}:00 تا ${db.schedule.closeHour}:00) است.`,
          status: 400 as const,
        };
      }

      for (let h = startHour; h < startHour + durationHours; h++) {
        if (db.schedule.blockedHours.includes(h)) {
          return {
            error: `ساعت ${h}:00 در برنامه زمانی باشگاه غیرفعال است.`,
            status: 409 as const,
          };
        }
      }

      const targetStations: Station[] = [];
      for (const id of stationIds) {
        const st = db.stations.find((s) => s.id === id);
        if (!st) {
          return { error: 'یکی از دستگاه‌های انتخاب‌شده یافت نشد.', status: 404 as const };
        }
        if (st.status !== 'active') {
          return {
            error: `دستگاه ${st.code} در حال حاضر در حال تعمیر یا غیرفعال است.`,
            status: 409 as const,
          };
        }
        const conflicting = db.bookings.find(
          (b) =>
            b.stationId === st.id &&
            b.date === date &&
            b.status !== 'cancelled' &&
            hasTimeOverlap(b.startHour, b.durationHours, startHour, durationHours)
        );
        if (conflicting) {
          return {
            error: `دستگاه ${st.code} در بازه زمانی انتخابی قبلاً رزرو شده است. لطفاً آن را از لیست حذف یا سانس دیگری انتخاب کنید.`,
            status: 409 as const,
          };
        }
        targetStations.push(st);
      }

      const trackingCode = generateTrackingCode();
      const paymentEnabled = db.paymentGateway.enabled;
      const createdAt = new Date().toISOString();
      const jalaliDate = formatJalaliDate(date);

      const bookings: Booking[] = targetStations.map((station) => ({
        id: `bk-${crypto.randomBytes(6).toString('hex')}`,
        trackingCode,
        stationId: station.id,
        stationCode: station.code,
        stationName: station.name,
        category: station.category,
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        userId: session?.role === 'customer' ? session.sub : undefined,
        date,
        jalaliDate,
        startHour,
        durationHours,
        totalPrice: Math.round(station.hourlyPrice * durationHours),
        notes: notes || undefined,
        status: paymentEnabled ? 'pending' : 'confirmed',
        paymentStatus: paymentEnabled ? 'unpaid' : 'in_person',
        createdAt,
      }));

      db.bookings.unshift(...bookings);

      // Keep lightweight CRM record for returning customers
      const existingUser = db.users.find(
        (u) =>
          u.phone === customerPhone ||
          (customerEmail && u.email && u.email.toLowerCase() === customerEmail.toLowerCase())
      );
      if (!existingUser) {
        db.users.unshift({
          id: `usr-${crypto.randomBytes(5).toString('hex')}`,
          name: customerName,
          phone: customerPhone,
          email: customerEmail || '',
          role: 'customer',
          active: true,
          createdAt,
        });
      }

      const totalPrice = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
      const notifLogs = await notifyGameMasterForBookingsGroup(bookings, db.gameMaster);
      db.notificationLogs.unshift(...notifLogs);
      if (db.notificationLogs.length > 200) {
        db.notificationLogs = db.notificationLogs.slice(0, 200);
      }

      return {
        booking: bookings[0],
        bookings,
        trackingCode,
        totalPrice,
        paymentRequired: paymentEnabled,
        depositAmount: Math.round(totalPrice * (db.paymentGateway.depositPercent / 100)),
        status: 201 as const,
      };
    });

    if ('error' in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    return NextResponse.json(
      {
        booking: outcome.booking,
        bookings: outcome.bookings,
        trackingCode: outcome.trackingCode,
        totalPrice: outcome.totalPrice,
        paymentRequired: outcome.paymentRequired,
        depositAmount: outcome.depositAmount,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/bookings error:', err);
    return NextResponse.json(
      { error: 'خطا در ثبت رزرو. لطفاً دوباره تلاش کنید.' },
      { status: 500 }
    );
  }
}
