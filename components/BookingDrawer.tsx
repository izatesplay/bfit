'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CheckCircle2,
  Calendar,
  Clock,
  CreditCard,
  AlertCircle,
  Loader2,
  Plus,
  Layers,
} from 'lucide-react';
import type {
  Booking,
  PublicSlotBookingSummary,
  PublicUser,
  ScheduleSettings,
  Station,
} from '@/lib/types';
import {
  CATEGORY_LABELS,
  formatHourLabel,
  formatHourRange,
  formatToman,
  generateUpcomingDates,
  hasTimeOverlap,
  toPersianDigits,
} from '@/lib/jalali';

interface BookingDrawerProps {
  open: boolean;
  stations: Station[];
  allStations: Station[];
  bookedSlots: PublicSlotBookingSummary[];
  schedule: ScheduleSettings;
  paymentSummary: {
    enabled: boolean;
    depositPercent: number;
    sandbox: boolean;
  };
  initialDate: string;
  initialHour: number;
  customerToken: string | null;
  customerUser: PublicUser | null;
  accentColor: string;
  onToggleStation: (station: Station) => void;
  onClose: () => void;
  onBooked: () => void;
}

export default function BookingDrawer({
  open,
  stations,
  allStations,
  bookedSlots,
  schedule,
  paymentSummary,
  initialDate,
  initialHour,
  customerToken,
  customerUser,
  accentColor,
  onToggleStation,
  onClose,
  onBooked,
}: BookingDrawerProps) {
  const upcomingDates = useMemo(() => generateUpcomingDates(7), []);
  const [date, setDate] = useState(initialDate);
  const [startHour, setStartHour] = useState(initialHour);
  const [durationHours, setDurationHours] = useState(1);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(customerUser?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(customerUser?.email || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<{
    booking: Booking;
    bookings: Booking[];
    trackingCode: string;
    totalPrice: number;
    paymentRequired: boolean;
    depositAmount: number;
  } | null>(null);
  const [payingOnline, setPayingOnline] = useState(false);

  const availableHours = useMemo(() => {
    const arr: number[] = [];
    for (let h = schedule.openHour; h < schedule.closeHour; h++) {
      arr.push(h);
    }
    return arr;
  }, [schedule.openHour, schedule.closeHour]);

  const isDateBlocked = schedule.blockedDates.includes(date);

  const isStationConflicting = (stationId: string, hour: number, dur: number) =>
    bookedSlots.some(
      (b) =>
        b.stationId === stationId &&
        b.date === date &&
        b.status !== 'cancelled' &&
        hasTimeOverlap(b.startHour, b.durationHours, hour, dur)
    );

  const getConflictingStations = (hour: number, dur: number): Station[] => {
    if (isDateBlocked || hour + dur > schedule.closeHour) return stations;
    for (let h = hour; h < hour + dur; h++) {
      if (schedule.blockedHours.includes(h)) return stations;
    }
    return stations.filter((s) => isStationConflicting(s.id, hour, dur));
  };

  const isSlotBlocked = (hour: number, dur = 1) => {
    if (stations.length === 0) return true;
    if (isDateBlocked) return true;
    if (hour + dur > schedule.closeHour) return true;
    for (let h = hour; h < hour + dur; h++) {
      if (schedule.blockedHours.includes(h)) return true;
    }
    return stations.some((s) => isStationConflicting(s.id, hour, dur));
  };

  const conflictingNow = useMemo(
    () =>
      isDateBlocked ||
      startHour + durationHours > schedule.closeHour ||
      Array.from({ length: durationHours }, (_, i) => startHour + i).some((h) =>
        schedule.blockedHours.includes(h)
      )
        ? []
        : stations.filter((s) => isStationConflicting(s.id, startHour, durationHours)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookedSlots, stations, date, startHour, durationHours, isDateBlocked, schedule]
  );

  const otherActiveStations = allStations.filter(
    (s) => s.status === 'active' && !stations.some((sel) => sel.id === s.id)
  );

  const hourlySum = stations.reduce((sum, s) => sum + s.hourlyPrice, 0);
  const totalPrice = hourlySum * durationHours;
  const depositAmount = Math.round(totalPrice * (paymentSummary.depositPercent / 100));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stations.length === 0) {
      setError('لطفاً حداقل یک دستگاه انتخاب کنید.');
      return;
    }
    setError('');

    if (isSlotBlocked(startHour, durationHours)) {
      const conflicts = getConflictingStations(startHour, durationHours);
      if (conflicts.length > 0 && conflicts.length < stations.length) {
        setError(
          `دستگاه ${conflicts.map((c) => c.code).join('، ')} در این بازه رزرو شده است؛ می‌توانید آن را حذف کنید یا سانس دیگری انتخاب نمایید.`
        );
      } else {
        setError('بازه زمانی انتخابی پر یا مسدود است؛ لطفاً ساعت یا مدت زمان دیگری انتخاب کنید.');
      }
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          stationIds: stations.map((s) => s.id),
          date,
          startHour,
          durationHours,
          customerName,
          customerPhone,
          customerEmail,
          notes,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        booking?: Booking;
        bookings?: Booking[];
        trackingCode?: string;
        totalPrice?: number;
        paymentRequired?: boolean;
        depositAmount?: number;
      };
      if (!res.ok || !data.booking) {
        setError(data.error || 'خطا در ثبت رزرو.');
        return;
      }
      const list = data.bookings && data.bookings.length > 0 ? data.bookings : [data.booking];
      setReceipt({
        booking: data.booking,
        bookings: list,
        trackingCode: data.trackingCode || data.booking.trackingCode,
        totalPrice: data.totalPrice ?? list.reduce((s, b) => s + b.totalPrice, 0),
        paymentRequired: Boolean(data.paymentRequired),
        depositAmount: data.depositAmount || totalPrice,
      });
      onBooked();
    } catch {
      setError('ارتباط با سرور برقرار نشد.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartZarinpal = async () => {
    if (!receipt) return;
    setPayingOnline(true);
    setError('');
    try {
      const res = await fetch('/api/payments/zarinpal/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: receipt.booking.id,
          trackingCode: receipt.trackingCode,
        }),
      });
      const data = (await res.json()) as { paymentUrl?: string; error?: string };
      if (!res.ok || !data.paymentUrl) {
        setError(data.error || 'درگاه پرداخت در دسترس نیست.');
        return;
      }
      const allowedOrigins = ['https://payment.zarinpal.com/', 'https://sandbox.zarinpal.com/'];
      if (!allowedOrigins.some((origin) => data.paymentUrl!.startsWith(origin))) {
        setError('آدرس بازگشتی درگاه پرداخت نامعتبر است.');
        return;
      }
      window.location.assign(data.paymentUrl);
    } catch {
      setError('خطا در اتصال به زرین‌پال.');
    } finally {
      setPayingOnline(false);
    }
  };

  const isMulti = stations.length > 1;
  const headerTitle =
    stations.length === 0
      ? 'انتخاب دستگاه برای رزرو'
      : isMulti
      ? `رزرو هم‌زمان ${toPersianDigits(stations.length)} دستگاه`
      : `رزرو ${stations[0].name}`;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-start" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-slate-800 bg-[#0b1322] shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800/80 bg-[#0b1322]/95 px-5 py-4 backdrop-blur">
              <div className="min-w-0">
                <div className="text-xs text-slate-400">
                  {stations.length === 1
                    ? `${CATEGORY_LABELS[stations[0].category]} · ${stations[0].zoneLabel}`
                    : 'رزرو گروهی چند دستگاه در یک سانس'}
                </div>
                <h2 className="mt-0.5 truncate text-lg font-semibold text-white">
                  {headerTitle}{' '}
                  {stations.length === 1 && (
                    <span className="font-[family-name:var(--font-outfit)] text-sm text-sky-400">
                      ({stations[0].code})
                    </span>
                  )}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن فرم رزرو"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 p-5">
              {receipt ? (
                <div className="space-y-5">
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-5 text-center">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                    <h3 className="mt-3 text-lg font-semibold text-white">
                      {receipt.bookings.length > 1
                        ? `رزرو گروهی (${toPersianDigits(receipt.bookings.length)} دستگاه) ثبت شد`
                        : 'رزرو شما با موفقیت ثبت شد'}
                    </h3>
                    <p className="mt-1 text-sm text-slate-300">
                      کد پیگیری رزرو:{' '}
                      <span className="font-[family-name:var(--font-outfit)] font-semibold tracking-wider text-sky-300">
                        {receipt.trackingCode}
                      </span>
                    </p>
                  </div>

                  <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950/50 text-sm">
                    <div className="px-4 py-3">
                      <div className="mb-2 text-xs text-slate-400">
                        دستگاه‌های رزروشده ({toPersianDigits(receipt.bookings.length)})
                      </div>
                      <div className="space-y-1.5">
                        {receipt.bookings.map((bk) => (
                          <div
                            key={bk.id}
                            className="flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="font-medium text-white">
                              {bk.stationName}{' '}
                              <span className="font-[family-name:var(--font-outfit)] text-sky-300">
                                ({bk.stationCode})
                              </span>
                            </span>
                            <span className="text-slate-300 tabular-nums">
                              {formatToman(bk.totalPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-slate-400">تاریخ شمسی</span>
                      <span className="text-white">{receipt.booking.jalaliDate}</span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-slate-400">زمان سانس</span>
                      <span className="text-white tabular-nums">
                        {formatHourRange(receipt.booking.startHour, receipt.booking.durationHours)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-slate-400">مبلغ کل</span>
                      <span className="font-semibold text-sky-300 tabular-nums">
                        {formatToman(receipt.totalPrice)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-slate-400">نحوه پرداخت</span>
                      <span className="text-slate-200">
                        {receipt.paymentRequired
                          ? `در انتظار پرداخت آنلاین (${formatToman(receipt.depositAmount)})`
                          : 'پرداخت حضوری در باشگاه'}
                      </span>
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    {receipt.paymentRequired && (
                      <button
                        type="button"
                        onClick={handleStartZarinpal}
                        disabled={payingOnline}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-60"
                        style={{ backgroundColor: accentColor }}
                      >
                        <CreditCard className="h-4 w-4" />
                        {payingOnline ? 'در حال انتقال...' : 'پرداخت آنلاین زرین‌پال'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
                    >
                      بازگشت به سالن
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Selected Stations List + Add More */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                        <Layers className="h-3.5 w-3.5" style={{ color: accentColor }} />
                        دستگاه‌های انتخاب‌شده ({toPersianDigits(stations.length)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddPicker((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:border-sky-400/60"
                      >
                        <Plus className="h-3 w-3" />
                        {showAddPicker ? 'بستن لیست' : 'افزودن دستگاه دیگر'}
                      </button>
                    </div>

                    {stations.length === 0 ? (
                      <p className="mt-2.5 text-xs text-slate-400">
                        هنوز دستگاهی انتخاب نشده است. از دکمه «افزودن دستگاه دیگر» استفاده کنید.
                      </p>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {stations.map((st) => {
                          const conflicts = conflictingNow.some((c) => c.id === st.id);
                          return (
                            <div
                              key={st.id}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                conflicts
                                  ? 'border-amber-500/45 bg-amber-950/25'
                                  : 'border-slate-800 bg-slate-900/70'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 font-medium text-white">
                                  <span
                                    className="font-[family-name:var(--font-outfit)]"
                                    style={{ color: conflicts ? '#fcd34d' : accentColor }}
                                  >
                                    {st.code}
                                  </span>
                                  <span className="truncate">{st.name}</span>
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                                  {formatToman(st.hourlyPrice)} / ساعت
                                  {conflicts ? ' · در این ساعت رزروشده' : ''}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onToggleStation(st)}
                                aria-label={`حذف ${st.code}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-700 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Collapsible quick add stations picker */}
                    {showAddPicker && (
                      <div className="mt-3 max-h-44 overflow-y-auto border-t border-slate-800/80 pt-3">
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                          {otherActiveStations.map((st) => {
                            const occupied = isStationConflicting(st.id, startHour, durationHours);
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => onToggleStation(st)}
                                className={`flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-right text-[11px] transition-colors ${
                                  occupied
                                    ? 'border-amber-500/30 bg-amber-950/20 text-amber-200/80 hover:border-amber-400'
                                    : 'border-slate-700/80 bg-slate-900 text-slate-200 hover:border-sky-400'
                                }`}
                              >
                                <span className="font-[family-name:var(--font-outfit)] font-semibold">
                                  + {st.code}
                                </span>
                                <span className="text-[10px] opacity-75 tabular-nums">
                                  {occupied ? 'رزرو در این ساعت' : formatToman(st.hourlyPrice).replace(' تومان', '')}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Date Picker (Jalali) */}
                  <div>
                    <label className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-300">
                      <Calendar className="h-3.5 w-3.5 text-sky-400" />
                      انتخاب تاریخ شمسی
                    </label>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {upcomingDates.map((d) => {
                        const active = date === d.iso;
                        const blocked = schedule.blockedDates.includes(d.iso);
                        return (
                          <button
                            key={d.iso}
                            type="button"
                            disabled={blocked}
                            onClick={() => setDate(d.iso)}
                            className={`flex flex-col items-center rounded-lg border px-1.5 py-2 text-center text-[11px] transition-colors ${
                              blocked
                                ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600'
                                : active
                                ? 'border-sky-400 bg-sky-500/15 font-semibold text-white'
                                : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <span>{d.weekday}</span>
                            <span className="mt-0.5 tabular-nums opacity-85">{d.jalaliShort}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Start Hour Grid */}
                  <div>
                    <label className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-300">
                      <Clock className="h-3.5 w-3.5 text-sky-400" />
                      انتخاب ساعت شروع (مشترک برای همه دستگاه‌ها)
                    </label>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                      {availableHours.map((h) => {
                        const occupied = isSlotBlocked(h, 1);
                        const active = startHour === h;
                        return (
                          <button
                            key={h}
                            type="button"
                            disabled={occupied}
                            onClick={() => setStartHour(h)}
                            className={`rounded-lg border py-2 text-xs tabular-nums transition-colors ${
                              occupied
                                ? 'cursor-not-allowed border-amber-500/20 bg-amber-950/20 text-amber-300/45 line-through'
                                : active
                                ? 'border-sky-400 bg-sky-500/20 font-semibold text-white'
                                : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {formatHourLabel(h)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-slate-300">
                      مدت زمان سانس
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: schedule.maxDurationHours }, (_, idx) => idx + 1).map(
                        (dur) => {
                          const unavailable = isSlotBlocked(startHour, dur);
                          const active = durationHours === dur;
                          return (
                            <button
                              key={dur}
                              type="button"
                              disabled={unavailable}
                              onClick={() => setDurationHours(dur)}
                              className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                                unavailable
                                  ? 'cursor-not-allowed border-slate-800 bg-slate-900/30 text-slate-600'
                                  : active
                                  ? 'border-sky-400 bg-sky-500/20 text-white'
                                  : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              {toPersianDigits(dur)} ساعت
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">نام و نام خانوادگی *</label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="مثلاً علی رضایی"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">شماره موبایل *</label>
                      <input
                        type="tel"
                        required
                        dir="ltr"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="09123456789"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 tabular-nums focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">ایمیل (اختیاری)</label>
                    <input
                      type="email"
                      dir="ltr"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-slate-300">توضیحات برای گیم‌مستر (اختیاری)</label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="مثلاً بازی مدنظر، کنار هم بودن سیستم‌ها یا تعداد دسته اضافی"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  {/* Summary */}
                  <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>تعداد دستگاه × مدت</span>
                      <span className="tabular-nums text-slate-200">
                        {toPersianDigits(stations.length)} دستگاه · {toPersianDigits(durationHours)} ساعت
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">بازه انتخابی</span>
                      <span className="text-slate-200 tabular-nums">
                        {formatHourRange(startHour, durationHours)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">هزینه کل</span>
                      <span className="text-base font-bold text-sky-300 tabular-nums">
                        {formatToman(totalPrice)}
                      </span>
                    </div>
                    <div className="pt-1 text-xs text-slate-400">
                      {paymentSummary.enabled
                        ? `درگاه زرین‌پال فعال است (پرداخت ${toPersianDigits(paymentSummary.depositPercent)}٪: ${formatToman(depositAmount)})`
                        : 'پرداخت آنلاین فعلاً غیرفعال است؛ هزینه هنگام حضور در باشگاه تسویه می‌شود.'}
                    </div>
                  </div>

                  {error && (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      stations.length === 0 ||
                      isDateBlocked ||
                      isSlotBlocked(startHour, durationHours)
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                    style={{ backgroundColor: accentColor }}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        در حال ثبت رزرو و اطلاع‌رسانی...
                      </>
                    ) : stations.length > 1 ? (
                      `ثبت نهایی رزرو ${toPersianDigits(stations.length)} دستگاه`
                    ) : (
                      'ثبت نهایی رزرو و ارسال به گیم‌مستر'
                    )}
                  </button>
                </form>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
