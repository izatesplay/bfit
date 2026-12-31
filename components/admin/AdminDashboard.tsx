'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Monitor,
  Clock,
  Palette,
  Send,
  CreditCard,
  Users,
  Newspaper,
  MessageSquare,
  Building2,
  Download,
  LogOut,
  Plus,
  Trash2,
  RefreshCw,
  ArrowRight,
  Wrench,
  CheckCircle2,
  Loader2,
  Box,
  Database,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  Article,
  Booking,
  BookingStatus,
  ClubInfo,
  Effects3DSettings,
  FeedbackItem,
  NotificationLog,
  PaymentGatewaySettings,
  PaymentStatus,
  PublicUser,
  ScheduleSettings,
  Station,
  StationCategory,
  ThemeSettings,
} from '@/lib/types';
import {
  BOOKING_STATUS_LABELS,
  CATEGORY_LABELS,
  PAYMENT_STATUS_LABELS,
  formatHourLabel,
  formatHourRange,
  formatToman,
  getTodayIsoDate,
  toPersianDigits,
} from '@/lib/jalali';
import {
  ArticlesManagementTab,
  ClubInfoTab,
  Effects3DTab,
  FeedbackInboxTab,
  GameMasterTab,
  MysqlDatabaseTab,
  PaymentGatewayTab,
  ThemeEditorTab,
  UsersManagementTab,
  type AdminGameMasterInfo,
  type AdminTabKey,
  type MysqlStatusSummary,
} from './AdminSettingsTabs';

interface AdminOverviewData {
  adminUsername: string;
  stations: Station[];
  bookings: Booking[];
  schedule: ScheduleSettings;
  theme: ThemeSettings;
  effects3D: Effects3DSettings;
  gameMaster: AdminGameMasterInfo;
  paymentGateway: PaymentGatewaySettings;
  clubInfo: ClubInfo;
  articles: Article[];
  feedback: FeedbackItem[];
  users: PublicUser[];
  notificationLogs: NotificationLog[];
  mysqlStatus: MysqlStatusSummary;
  envStatus: {
    sms?: boolean;
    smsFallback?: boolean;
    kavenegar: boolean;
    smtp: boolean;
    zarinpal: boolean;
    adminEnvOverride: boolean;
  };
}

interface AdminDashboardProps {
  token: string;
  onExit: () => void;
  onLogout: () => void;
  onThemePreview: (theme: ThemeSettings) => void;
  onEffects3DPreview: (effects: Effects3DSettings) => void;
  onDataChanged: () => void;
}

const NAV_ITEMS: { key: AdminTabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'گزارش‌گیری و نمای کلی', icon: LayoutDashboard },
  { key: 'bookings', label: 'مدیریت رزروها', icon: CalendarCheck },
  { key: 'stations', label: 'دستگاه‌ها (PC / PS5 / VIP)', icon: Monitor },
  { key: 'schedule', label: 'زمان‌بندی سانس‌ها', icon: Clock },
  { key: 'theme', label: 'رنگ‌بندی بخش‌های سایت', icon: Palette },
  { key: 'effects3d', label: 'افکت‌های سه‌بعدی', icon: Box },
  { key: 'gamemaster', label: 'پیامک و ایمیل گیم‌مستر', icon: Send },
  { key: 'payment', label: 'زرین‌پال و نرخ ساعتی', icon: CreditCard },
  { key: 'users', label: 'مدیریت کاربران', icon: Users },
  { key: 'articles', label: 'مجله و اخبار', icon: Newspaper },
  { key: 'feedback', label: 'انتقادات و پیشنهادات', icon: MessageSquare },
  { key: 'clubinfo', label: 'درباره ما و تماس', icon: Building2 },
  { key: 'mysql', label: 'دیتابیس MySQL', icon: Database },
];

export default function AdminDashboard({
  token,
  onExit,
  onLogout,
  onThemePreview,
  onEffects3DPreview,
  onDataChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');

  // Add station form state
  const [newStation, setNewStation] = useState({
    category: 'pc' as StationCategory,
    code: '',
    name: '',
    specs: '',
    zoneLabel: 'ردیف اصلی',
    capacity: 1,
    hourlyPrice: 120000,
  });

  // Schedule draft
  const [scheduleDraft, setScheduleDraft] = useState<ScheduleSettings | null>(null);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
      setScheduleDraft(json.schedule);
    } catch {
      showToast('err', 'خطا در دریافت اطلاعات پنل مدیریت.');
    } finally {
      setLoading(false);
    }
  }, [token, onLogout]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          onLogout();
          return;
        }
        const json = (await res.json()) as AdminOverviewData;
        setData(json);
        setScheduleDraft(json.schedule);
      })
      .catch(() => {
        if (!cancelled) showToast('err', 'خطا در دریافت اطلاعات پنل مدیریت.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, onLogout]);

  const handleAction = async (
    payload: Record<string, unknown>,
    successMsg?: string
  ): Promise<boolean> => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/manage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok) {
        showToast('err', json.error || json.message || 'عملیات ناموفق بود.');
        return false;
      }
      if (json.ok === false) {
        showToast('err', json.message || json.error || 'عملیات ناموفق بود.');
        return false;
      }
      if (json.message) {
        showToast('ok', json.message);
      } else if (successMsg) {
        showToast('ok', successMsg);
      }
      await fetchOverview();
      onDataChanged();
      return true;
    } catch {
      showToast('err', 'ارتباط با سرور برقرار نشد.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const analytics = useMemo(() => {
    if (!data) return null;
    const today = getTodayIsoDate();
    const validBookings = data.bookings.filter((b) => b.status !== 'cancelled');
    const todayBookings = validBookings.filter((b) => b.date === today);
    const totalRevenue = validBookings.reduce((s, b) => s + b.totalPrice, 0);
    const totalHours = validBookings.reduce((s, b) => s + b.durationHours, 0);
    const newFeedbackCount = data.feedback.filter((f) => f.status === 'new').length;

    const revenueByCategory = (['pc', 'ps5', 'vip'] as const).map((cat) => {
      const list = validBookings.filter((b) => b.category === cat);
      return {
        name: CATEGORY_LABELS[cat],
        revenue: list.reduce((s, b) => s + b.totalPrice, 0),
        count: list.length,
      };
    });

    const peakHourMap = new Map<number, number>();
    for (let h = data.schedule.openHour; h < data.schedule.closeHour; h++) {
      peakHourMap.set(h, 0);
    }
    validBookings.forEach((b) => {
      for (let h = b.startHour; h < b.startHour + b.durationHours; h++) {
        peakHourMap.set(h, (peakHourMap.get(h) || 0) + 1);
      }
    });
    const peakHours = Array.from(peakHourMap.entries()).map(([hour, count]) => ({
      hour: formatHourLabel(hour),
      bookings: count,
    }));

    return {
      todayBookingsCount: todayBookings.length,
      totalBookingsCount: validBookings.length,
      totalRevenue,
      totalHours,
      newFeedbackCount,
      revenueByCategory,
      peakHours,
    };
  }, [data]);

  const exportCsv = () => {
    if (!data) return;
    const header = [
      'کد پیگیری',
      'دستگاه',
      'بخش',
      'مشتری',
      'موبایل',
      'تاریخ شمسی',
      'ساعت شروع',
      'مدت',
      'مبلغ (تومان)',
      'وضعیت رزرو',
      'وضعیت پرداخت',
    ];
    const rows = data.bookings.map((b) => [
      b.trackingCode,
      b.stationCode,
      CATEGORY_LABELS[b.category],
      b.customerName,
      b.customerPhone,
      b.jalaliDate,
      String(b.startHour),
      String(b.durationHours),
      String(b.totalPrice),
      BOOKING_STATUS_LABELS[b.status],
      PAYMENT_STATUS_LABELS[b.paymentStatus],
    ]);
    const escapeCsvCell = (cell: unknown) => {
      const str = String(cell ?? '');
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bfit-club-report-${getTodayIsoDate()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] text-slate-300">
        <Loader2 className="ml-2 h-5 w-5 animate-spin text-sky-400" />
        در حال بارگذاری پنل مدیریت bfit club...
      </div>
    );
  }

  if (!data || !analytics) return null;

  const filteredBookings = data.bookings.filter((b) => {
    if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
    if (!bookingSearch.trim()) return true;
    const q = bookingSearch.trim().toLowerCase();
    return (
      b.trackingCode.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerPhone.includes(q) ||
      b.stationCode.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#080d18]/95 px-4 backdrop-blur sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            مشاهده سایت
          </button>
          <span className="hidden text-sm font-semibold text-white sm:inline whitespace-nowrap shrink-0">
            پنل مدیریت bfit club
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={fetchOverview}
            title="به‌روزرسانی"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <span className="hidden font-[family-name:var(--font-outfit)] text-xs text-slate-400 sm:inline">
            {data.adminUsername}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/20 px-3 py-1.5 text-xs text-rose-200 hover:bg-rose-950/40 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            خروج
          </button>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs shadow-xl">
          <span className={toast.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'}>
            {toast.text}
          </span>
        </div>
      )}

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[260px_1fr]">
        {/* Sidebar */}
        <aside className="border-b border-slate-800/80 bg-[#080d18] p-3 lg:min-h-[calc(100vh-4rem)] lg:border-b-0 lg:border-l">
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel Content */}
        <main className="p-4 sm:p-6 lg:p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">گزارش‌گیری و نمای کلی باشگاه</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    خلاصه فروش، ساعات اوج شلوغی و وضعیت رزروهای bfit club
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-sky-400" />
                  خروجی اکسل (CSV)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="text-xs text-slate-400">مجموع درآمد رزروها</div>
                  <div className="mt-2 text-lg font-bold text-sky-300 tabular-nums">
                    {formatToman(analytics.totalRevenue)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="text-xs text-slate-400">رزروهای فعال امروز</div>
                  <div className="mt-2 text-lg font-bold text-white tabular-nums">
                    {toPersianDigits(analytics.todayBookingsCount)} رزرو
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="text-xs text-slate-400">مجموع ساعات بازی رزروشده</div>
                  <div className="mt-2 text-lg font-bold text-white tabular-nums">
                    {toPersianDigits(analytics.totalHours)} ساعت
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="text-xs text-slate-400">انتقادات و پیشنهادات جدید</div>
                  <div className="mt-2 text-lg font-bold text-amber-300 tabular-nums">
                    {toPersianDigits(analytics.newFeedbackCount)} پیام
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5">
                  <h3 className="mb-4 text-sm font-semibold text-white">
                    درآمد به تفکیک بخش (تومان)
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.revenueByCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                          formatter={(value) => [formatToman(Number(value)), 'درآمد']}
                        />
                        <Bar dataKey="revenue" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-5">
                  <h3 className="mb-4 text-sm font-semibold text-white">
                    توزیع ساعات اوج شلوغی
                  </h3>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.peakHours}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="hour" stroke="#94a3b8" fontSize={10} />
                        <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                          formatter={(value) => [`${toPersianDigits(Number(value))} رزرو`, 'تعداد']}
                        />
                        <Bar dataKey="bookings" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-white">
                  مدیریت رزروها ({toPersianDigits(filteredBookings.length)})
                </h2>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="جستجوی کد، نام، موبایل..."
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                  <select
                    value={bookingStatusFilter}
                    onChange={(e) =>
                      setBookingStatusFilter(e.target.value as 'all' | BookingStatus)
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    {Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
                    <tr>
                      <th className="px-3 py-3 font-medium">کد / دستگاه</th>
                      <th className="px-3 py-3 font-medium">مشتری</th>
                      <th className="px-3 py-3 font-medium">تاریخ و سانس</th>
                      <th className="px-3 py-3 font-medium">مبلغ</th>
                      <th className="px-3 py-3 font-medium">وضعیت رزرو</th>
                      <th className="px-3 py-3 font-medium">پرداخت</th>
                      <th className="px-3 py-3 font-medium">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-900/40">
                        <td className="px-3 py-3">
                          <div className="font-[family-name:var(--font-outfit)] font-semibold text-sky-300">
                            {b.trackingCode}
                          </div>
                          <div className="text-[11px] text-slate-400">{b.stationCode}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-medium text-white">{b.customerName}</div>
                          <div className="text-[11px] text-slate-400 tabular-nums" dir="ltr">
                            {b.customerPhone}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-300">
                          <div>{b.jalaliDate}</div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {formatHourRange(b.startHour, b.durationHours)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-200 tabular-nums">
                          {formatToman(b.totalPrice)}
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={b.status}
                            disabled={busy}
                            onChange={(e) =>
                              handleAction(
                                {
                                  action: 'update_booking_status',
                                  bookingId: b.id,
                                  status: e.target.value as BookingStatus,
                                },
                                'وضعیت رزرو تغییر کرد.'
                              )
                            }
                            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
                          >
                            {Object.entries(BOOKING_STATUS_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <select
                            value={b.paymentStatus}
                            disabled={busy}
                            onChange={(e) =>
                              handleAction(
                                {
                                  action: 'update_booking_status',
                                  bookingId: b.id,
                                  paymentStatus: e.target.value as PaymentStatus,
                                },
                                'وضعیت پرداخت به‌روزرسانی شد.'
                              )
                            }
                            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100"
                          >
                            {Object.entries(PAYMENT_STATUS_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              title="ارسال مجدد اعلان به گیم‌مستر"
                              onClick={() =>
                                handleAction(
                                  { action: 'resend_booking_notification', bookingId: b.id },
                                  'اعلان برای گیم‌مستر ارسال/ثبت شد.'
                                )
                              }
                              className="rounded border border-slate-700 p-1.5 text-sky-300 hover:bg-slate-800"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              title="حذف رزرو"
                              onClick={() =>
                                handleAction(
                                  { action: 'delete_booking', bookingId: b.id },
                                  'رزرو حذف شد.'
                                )
                              }
                              className="rounded border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'stations' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">
                  مدیریت دستگاه‌ها ({toPersianDigits(data.stations.length)} دستگاه فعال و ثبت‌شده)
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  می‌توانید سیستم جدید اضافه کنید، دستگاهی را حذف یا موقتاً در حالت تعمیر قرار دهید و قیمت هر ساعت را جداگانه تنظیم کنید.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await handleAction(
                    { action: 'create_station', ...newStation },
                    'دستگاه جدید با موفقیت اضافه شد.'
                  );
                  if (ok) {
                    setNewStation({ ...newStation, code: '', name: '', specs: '' });
                  }
                }}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-5 md:grid-cols-6"
              >
                <div className="text-sm font-semibold text-white md:col-span-6">
                  افزودن دستگاه یا اتاق جدید
                </div>
                <select
                  value={newStation.category}
                  onChange={(e) => {
                    const cat = e.target.value as StationCategory;
                    setNewStation({
                      ...newStation,
                      category: cat,
                      capacity: cat === 'vip' ? 6 : cat === 'ps5' ? 4 : 1,
                      hourlyPrice: data.paymentGateway.baseHourlyPrices[cat],
                    });
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                >
                  <option value="pc">سیستم PC</option>
                  <option value="ps5">کنسول PS5</option>
                  <option value="vip">اتاق VIP</option>
                </select>
                <input
                  required
                  dir="ltr"
                  type="text"
                  value={newStation.code}
                  onChange={(e) => setNewStation({ ...newStation, code: e.target.value })}
                  placeholder="کد (مثلاً PC-11)"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs text-white"
                />
                <input
                  required
                  type="text"
                  value={newStation.name}
                  onChange={(e) => setNewStation({ ...newStation, name: e.target.value })}
                  placeholder="نام نمایشی"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  min={10000}
                  step={10000}
                  value={newStation.hourlyPrice}
                  onChange={(e) =>
                    setNewStation({ ...newStation, hourlyPrice: Number(e.target.value) })
                  }
                  placeholder="قیمت هر ساعت"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white tabular-nums"
                />
                <input
                  type="text"
                  value={newStation.zoneLabel}
                  onChange={(e) => setNewStation({ ...newStation, zoneLabel: e.target.value })}
                  placeholder="نام ردیف / بخش"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  افزودن
                </button>
                <input
                  type="text"
                  value={newStation.specs}
                  onChange={(e) => setNewStation({ ...newStation, specs: e.target.value })}
                  placeholder="مشخصات سخت‌افزاری (اختیاری)"
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white md:col-span-6"
                />
              </form>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data.stations.map((st) => (
                  <div
                    key={st.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-[family-name:var(--font-outfit)] text-sm font-semibold text-sky-300">
                          {st.code}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {CATEGORY_LABELS[st.category]} · {st.zoneLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">{st.name}</div>
                      <div className="mt-1 text-[11px] text-slate-400">{st.specs}</div>
                      <div className="mt-2 text-xs font-semibold text-slate-200 tabular-nums">
                        {formatToman(st.hourlyPrice)} / ساعت
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction(
                            {
                              action: 'update_station',
                              id: st.id,
                              status: st.status === 'active' ? 'maintenance' : 'active',
                            },
                            'وضعیت دستگاه تغییر کرد.'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] ${
                          st.status === 'active'
                            ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                            : 'border-amber-500/30 bg-amber-950/20 text-amber-200'
                        }`}
                      >
                        {st.status === 'active' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> فعال
                          </>
                        ) : (
                          <>
                            <Wrench className="h-3.5 w-3.5" /> در تعمیر
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleAction({ action: 'delete_station', id: st.id }, 'دستگاه حذف شد.')
                        }
                        aria-label="حذف دستگاه"
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'schedule' && scheduleDraft && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">مدیریت زمان‌بندی سانس‌ها</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    ساعات کاری باشگاه، سقف مدت رزرو، ساعات غیرفعال روزانه و روزهای تعطیل را تنظیم کنید.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleAction(
                      { action: 'update_schedule', ...scheduleDraft },
                      'زمان‌بندی سانس‌ها ذخیره شد.'
                    )
                  }
                  className="rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
                >
                  ذخیره زمان‌بندی
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">ساعت بازگشایی</label>
                  <input
                    type="number"
                    min={0}
                    max={22}
                    value={scheduleDraft.openHour}
                    onChange={(e) =>
                      setScheduleDraft({ ...scheduleDraft, openHour: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">ساعت پایان کار (تا ۲۴)</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={scheduleDraft.closeHour}
                    onChange={(e) =>
                      setScheduleDraft({ ...scheduleDraft, closeHour: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">حداکثر مدت هر رزرو (ساعت)</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={scheduleDraft.maxDurationHours}
                    onChange={(e) =>
                      setScheduleDraft({
                        ...scheduleDraft,
                        maxDurationHours: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs text-slate-300">پیام اطلاعیه بالای صفحه</label>
                  <input
                    type="text"
                    value={scheduleDraft.announcement}
                    onChange={(e) =>
                      setScheduleDraft({ ...scheduleDraft, announcement: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
                <div className="mb-3 text-sm font-semibold text-white">
                  ساعات مسدود روزانه (برای نظافت یا تورنمنت ثابت)
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {Array.from(
                    { length: Math.max(0, scheduleDraft.closeHour - scheduleDraft.openHour) },
                    (_, i) => scheduleDraft.openHour + i
                  ).map((h) => {
                    const blocked = scheduleDraft.blockedHours.includes(h);
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => {
                          const next = blocked
                            ? scheduleDraft.blockedHours.filter((x) => x !== h)
                            : [...scheduleDraft.blockedHours, h];
                          setScheduleDraft({ ...scheduleDraft, blockedHours: next });
                        }}
                        className={`rounded-lg border py-2 text-xs tabular-nums ${
                          blocked
                            ? 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                            : 'border-slate-800 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {formatHourLabel(h)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
                <div className="mb-3 text-sm font-semibold text-white">تاریخ‌های تعطیل / بسته</div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    dir="ltr"
                    value={newBlockedDate}
                    onChange={(e) => setNewBlockedDate(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newBlockedDate) return;
                      if (!scheduleDraft.blockedDates.includes(newBlockedDate)) {
                        setScheduleDraft({
                          ...scheduleDraft,
                          blockedDates: [...scheduleDraft.blockedDates, newBlockedDate],
                        });
                      }
                      setNewBlockedDate('');
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs text-white hover:bg-slate-700"
                  >
                    افزودن تاریخ تعطیل
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {scheduleDraft.blockedDates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() =>
                        setScheduleDraft({
                          ...scheduleDraft,
                          blockedDates: scheduleDraft.blockedDates.filter((x) => x !== d),
                        })
                      }
                      className="rounded-lg border border-rose-500/30 bg-rose-950/25 px-3 py-1 text-xs text-rose-200"
                    >
                      {d} ×
                    </button>
                  ))}
                  {scheduleDraft.blockedDates.length === 0 && (
                    <span className="text-xs text-slate-500">هیچ تاریخ تعطیلی ثبت نشده است.</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'theme' && (
            <ThemeEditorTab
              theme={data.theme}
              onPreviewTheme={onThemePreview}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'effects3d' && (
            <Effects3DTab
              effects3D={data.effects3D}
              onPreviewEffects3D={onEffects3DPreview}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'gamemaster' && (
            <GameMasterTab
              gameMaster={data.gameMaster}
              logs={data.notificationLogs}
              envStatus={data.envStatus}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'payment' && (
            <PaymentGatewayTab
              paymentGateway={data.paymentGateway}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'users' && (
            <UsersManagementTab
              users={data.users}
              bookings={data.bookings}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'articles' && (
            <ArticlesManagementTab
              articles={data.articles}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'feedback' && (
            <FeedbackInboxTab
              feedback={data.feedback}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'clubinfo' && (
            <ClubInfoTab
              clubInfo={data.clubInfo}
              onAction={handleAction}
              busy={busy}
            />
          )}

          {activeTab === 'mysql' && (
            <MysqlDatabaseTab
              mysqlStatus={data.mysqlStatus}
              token={token}
              onAction={handleAction}
              busy={busy}
            />
          )}
        </main>
      </div>
    </div>
  );
}
