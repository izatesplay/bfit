'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Shield, Layers, Menu, X, User } from 'lucide-react';
import type {
  Effects3DSettings,
  PublicStatePayload,
  PublicUser,
  Station,
  ThemeSettings,
} from '@/lib/types';
import { formatToman, hasTimeOverlap, toPersianDigits } from '@/lib/jalali';
import AmbientScene3D from './AmbientScene3D';
import BookingDrawer from './BookingDrawer';
import CustomerAuthModal from './CustomerAuthModal';
import AdminLoginModal from './AdminLoginModal';

export const FALLBACK_EFFECTS_3D: Effects3DSettings = {
  background3D: true,
  heroTilt3D: true,
  floorMap3D: true,
  stationCards3D: true,
  magazineCards3D: true,
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const NAV_LINKS = [
  { href: '/booking', label: 'ظرفیت و رزرو' },
  { href: '/magazine', label: 'مجله گیمینگ' },
  { href: '/about', label: 'درباره ما' },
  { href: '/feedback', label: 'پیشنهادات' },
  { href: '/contact', label: 'تماس با ما' },
];

export interface ZoneAvailability {
  total: number;
  free: number;
  reserved: number;
  maintenance: number;
}

interface BfitSiteContextValue {
  state: PublicStatePayload;
  activeTheme: ThemeSettings;
  activeEffects3D: Effects3DSettings;
  accent: string;
  bg3DOn: boolean;
  sectionBg: (hex: string, alpha: number) => string;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  selectedHour: number;
  setSelectedHour: (hour: number) => void;
  isReservedAt: (stationId: string) => boolean;
  availability: {
    all: ZoneAvailability;
    pc: ZoneAvailability;
    ps5: ZoneAvailability;
    vip: ZoneAvailability;
  };
  selectedStationIds: string[];
  toggleStationSelection: (station: Station) => void;
  clearSelectedStations: () => void;
  openBookingWithStations: (station?: Station) => void;
  openCustomerModal: () => void;
  openAdminEntry: () => void;
  customerUser: PublicUser | null;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  setThemeOverride: (theme: ThemeSettings | null) => void;
  setEffects3DOverride: (fx: Effects3DSettings | null) => void;
  refreshState: () => Promise<void>;
}

const BfitSiteContext = createContext<BfitSiteContextValue | null>(null);

export function useBfitSite(): BfitSiteContextValue {
  const ctx = useContext(BfitSiteContext);
  if (!ctx) {
    throw new Error('useBfitSite must be used inside BfitSiteProvider');
  }
  return ctx;
}

interface BfitSiteProviderProps {
  initialState: PublicStatePayload;
  children: React.ReactNode;
}

export default function BfitSiteProvider({ initialState, children }: BfitSiteProviderProps) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  const [state, setState] = useState<PublicStatePayload>(initialState);
  const [themeOverride, setThemeOverride] = useState<ThemeSettings | null>(null);
  const [effects3DOverride, setEffects3DOverride] = useState<Effects3DSettings | null>(null);
  const activeTheme = themeOverride ?? state.theme;
  const activeEffects3D: Effects3DSettings =
    effects3DOverride ?? state.effects3D ?? FALLBACK_EFFECTS_3D;

  const defaultHour = Math.min(
    Math.max(state.serverHour, state.schedule.openHour),
    Math.max(state.schedule.openHour, state.schedule.closeHour - 1)
  );

  const [selectedDate, setSelectedDate] = useState(state.serverDate);
  const [selectedHour, setSelectedHour] = useState(defaultHour);

  // Shared multi-station selection & modals
  const [selectedStationIds, setSelectedStationIds] = useState<string[]>([]);
  const [bookingDrawerOpen, setBookingDrawerOpen] = useState(false);
  const [bookingSessionId, setBookingSessionId] = useState(0);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth held strictly in React memory (never persisted in localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerUser, setCustomerUser] = useState<PublicUser | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as PublicStatePayload;
      setState(data);
    } catch {
      // Keep last known good state
    }
  }, []);

  useEffect(() => {
    if (isAdminRoute && adminToken) return;
    const timer = setInterval(refreshState, 45000);
    return () => clearInterval(timer);
  }, [isAdminRoute, adminToken, refreshState]);

  const toggleStationSelection = useCallback((station: Station) => {
    if (station.status !== 'active') return;
    setSelectedStationIds((prev) =>
      prev.includes(station.id) ? prev.filter((id) => id !== station.id) : [...prev, station.id]
    );
  }, []);

  const clearSelectedStations = useCallback(() => {
    setSelectedStationIds([]);
  }, []);

  const openBookingWithStations = useCallback((station?: Station) => {
    if (station && station.status === 'active') {
      setSelectedStationIds((prev) =>
        prev.includes(station.id) ? prev : [...prev, station.id]
      );
    }
    setBookingSessionId((n) => n + 1);
    setBookingDrawerOpen(true);
  }, []);

  const openCustomerModal = useCallback(() => {
    setMobileMenuOpen(false);
    setCustomerModalOpen(true);
  }, []);

  const openAdminEntry = useCallback(() => {
    setMobileMenuOpen(false);
    if (adminToken) {
      router.push('/admin');
    } else {
      setAdminLoginOpen(true);
    }
  }, [adminToken, router]);

  const isReservedAt = useCallback(
    (stationId: string) =>
      state.bookedSlots.some(
        (b) =>
          b.stationId === stationId &&
          b.date === selectedDate &&
          b.status !== 'cancelled' &&
          hasTimeOverlap(b.startHour, b.durationHours, selectedHour, 1)
      ),
    [state.bookedSlots, selectedDate, selectedHour]
  );

  const availability = useMemo(() => {
    const calc = (list: Station[]): ZoneAvailability => {
      const total = list.length;
      const maintenance = list.filter((s) => s.status !== 'active').length;
      const reserved = list.filter((s) => s.status === 'active' && isReservedAt(s.id)).length;
      const free = Math.max(0, total - maintenance - reserved);
      return { total, free, reserved, maintenance };
    };
    return {
      all: calc(state.stations),
      pc: calc(state.stations.filter((s) => s.category === 'pc')),
      ps5: calc(state.stations.filter((s) => s.category === 'ps5')),
      vip: calc(state.stations.filter((s) => s.category === 'vip')),
    };
  }, [state.stations, isReservedAt]);

  const selectedStations = useMemo(
    () =>
      selectedStationIds
        .map((id) => state.stations.find((s) => s.id === id))
        .filter((s): s is Station => Boolean(s && s.status === 'active')),
    [selectedStationIds, state.stations]
  );

  const selectedHourlySum = useMemo(
    () => selectedStations.reduce((sum, s) => sum + s.hourlyPrice, 0),
    [selectedStations]
  );

  const accent = activeTheme.accentColor;
  const bg3DOn = activeEffects3D.background3D;
  const sectionBg = useCallback(
    (hex: string, alpha: number) => (bg3DOn ? hexToRgba(hex, alpha) : hex),
    [bg3DOn]
  );

  const contextValue = useMemo<BfitSiteContextValue>(
    () => ({
      state,
      activeTheme,
      activeEffects3D,
      accent,
      bg3DOn,
      sectionBg,
      selectedDate,
      setSelectedDate,
      selectedHour,
      setSelectedHour,
      isReservedAt,
      availability,
      selectedStationIds,
      toggleStationSelection,
      clearSelectedStations,
      openBookingWithStations,
      openCustomerModal,
      openAdminEntry,
      customerUser,
      adminToken,
      setAdminToken,
      setThemeOverride,
      setEffects3DOverride,
      refreshState,
    }),
    [
      state,
      activeTheme,
      activeEffects3D,
      accent,
      bg3DOn,
      sectionBg,
      selectedDate,
      selectedHour,
      isReservedAt,
      availability,
      selectedStationIds,
      toggleStationSelection,
      clearSelectedStations,
      openBookingWithStations,
      openCustomerModal,
      openAdminEntry,
      customerUser,
      adminToken,
      refreshState,
    ]
  );

  // When authenticated inside /admin, render the full-screen dashboard directly
  if (isAdminRoute && adminToken) {
    return (
      <BfitSiteContext.Provider value={contextValue}>
        {children}
      </BfitSiteContext.Provider>
    );
  }

  return (
    <BfitSiteContext.Provider value={contextValue}>
      <div
        className="relative flex min-h-screen flex-col text-slate-100"
        style={{
          backgroundColor: activeTheme.heroBg,
          ['--bfit-accent' as string]: accent,
        }}
      >
        {/* Persistent 3D WebGL Background (stays smooth across page navigations) */}
        <AmbientScene3D enabled={bg3DOn} accentColor={accent} baseColor={activeTheme.heroBg} />

        <div className="relative z-10 flex min-h-screen flex-col">
          {/* Top Navigation — Strict 3-Zone Contract */}
          <header
            className={`bfit-led-divider sticky top-0 z-40 border-b border-slate-800/70 ${
              bg3DOn ? '' : 'backdrop-blur-md'
            }`}
            style={{ backgroundColor: sectionBg(activeTheme.heroBg, 0.9) }}
          >
            <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
              {/* Zone 1: Brand Wordmark */}
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="font-[family-name:var(--font-outfit)] text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
              >
                bfit <span style={{ color: accent }}>club</span>
              </Link>

              {/* Zone 2: Multi-page Route Links */}
              <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
                {NAV_LINKS.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`whitespace-nowrap shrink-0 transition-colors ${
                        active ? 'text-white font-semibold' : 'text-slate-300 hover:text-white'
                      }`}
                      style={active ? { color: accent } : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Zone 3: Admin Action + Mobile Menu Button */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openAdminEntry}
                  className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  {adminToken ? 'پنل مدیریت' : 'ورود مدیریت'}
                </button>
                <button
                  type="button"
                  aria-label="منوی صفحات"
                  aria-expanded={mobileMenuOpen}
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-200 hover:bg-slate-800 md:hidden"
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Mobile Dropdown Navigation */}
            {mobileMenuOpen && (
              <div
                className="border-t border-slate-800/80 px-5 py-3 md:hidden"
                style={{ backgroundColor: sectionBg(activeTheme.heroBg, 0.96) }}
              >
                <nav className="flex flex-col gap-1">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                      pathname === '/' ? 'bg-slate-800/80 text-white' : 'text-slate-300 hover:bg-slate-900'
                    }`}
                    style={pathname === '/' ? { color: accent } : undefined}
                  >
                    صفحه اصلی
                  </Link>
                  {NAV_LINKS.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                          active ? 'bg-slate-800/80 text-white' : 'text-slate-300 hover:bg-slate-900'
                        }`}
                        style={active ? { color: accent } : undefined}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <button
                    type="button"
                    onClick={openCustomerModal}
                    className="mt-1 inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-right text-sm text-slate-200"
                  >
                    <User className="h-4 w-4" style={{ color: accent }} />
                    {customerUser ? customerUser.name : 'حساب مشتری (اختیاری)'}
                  </button>
                </nav>
              </div>
            )}
          </header>

          {/* Active Route Page */}
          <main className="flex-1">{children}</main>

          {/* Persistent Footer with Developer Attribution */}
          <footer
            className="bfit-led-divider border-t border-slate-800/70 py-10 text-xs text-slate-400"
            style={{ backgroundColor: sectionBg(activeTheme.footerBg, 0.88) }}
          >
            <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
              <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
                <Link
                  href="/"
                  className="font-[family-name:var(--font-outfit)] text-sm font-semibold text-white"
                >
                  bfit <span style={{ color: accent }}>club</span>
                </Link>

                <div className="flex flex-wrap items-center justify-center gap-5">
                  <Link href="/" className="hover:text-white">
                    صفحه اصلی
                  </Link>
                  <Link href="/booking" className="hover:text-white">
                    ظرفیت و رزرو
                  </Link>
                  <Link href="/magazine" className="hover:text-white">
                    مجله گیمینگ
                  </Link>
                  <Link href="/about" className="hover:text-white">
                    درباره ما
                  </Link>
                  <Link href="/feedback" className="hover:text-white">
                    پیشنهادات
                  </Link>
                  <Link href="/contact" className="hover:text-white">
                    تماس با ما
                  </Link>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    پنل مدیریت
                  </Link>
                </div>

                <div className="text-slate-500">تمامی حقوق برای گیم‌نت bfit club محفوظ است.</div>
              </div>

              <div className="mt-6 border-t border-slate-800/70 pt-4 text-center text-xs text-slate-300">
                توسعه یافته توسط{' '}
                <span className="font-semibold" style={{ color: accent }}>
                  محمد رضا فتح آبادی
                </span>
              </div>
            </div>
          </footer>

          {/* Floating Multi-Station Reservation Dock */}
          {selectedStations.length > 0 && !bookingDrawerOpen && !isAdminRoute && (
            <div className="fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-2xl rounded-2xl border border-slate-700/80 bg-[#0b1322]/95 p-3 shadow-2xl sm:right-5 sm:bottom-5 sm:left-5 sm:p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950"
                    style={{ backgroundColor: accent }}
                  >
                    <Layers className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white sm:text-sm">
                      {toPersianDigits(selectedStations.length)} دستگاه انتخاب‌شده
                      <span className="mx-1.5 text-slate-500">·</span>
                      <span className="tabular-nums" style={{ color: accent }}>
                        {formatToman(selectedHourlySum)} / ساعت
                      </span>
                    </div>
                    <div className="truncate font-[family-name:var(--font-outfit)] text-[11px] text-slate-400">
                      {selectedStations.map((s) => s.code).join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={clearSelectedStations}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 whitespace-nowrap"
                  >
                    پاک کردن
                  </button>
                  <button
                    type="button"
                    onClick={() => openBookingWithStations()}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90 whitespace-nowrap"
                    style={{ backgroundColor: accent }}
                  >
                    ادامه و ثبت رزرو
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Shared Modals & Drawers */}
          <BookingDrawer
            key={`drawer-${bookingSessionId}-${selectedDate}-${selectedHour}`}
            open={bookingDrawerOpen}
            stations={selectedStations}
            allStations={state.stations}
            bookedSlots={state.bookedSlots}
            schedule={state.schedule}
            paymentSummary={state.paymentSummary}
            initialDate={selectedDate}
            initialHour={selectedHour}
            customerToken={customerToken}
            customerUser={customerUser}
            accentColor={accent}
            onToggleStation={toggleStationSelection}
            onClose={() => setBookingDrawerOpen(false)}
            onBooked={() => {
              setSelectedStationIds([]);
              refreshState();
            }}
          />

          <CustomerAuthModal
            key={customerModalOpen ? `cust-${customerUser?.id || 'guest'}` : 'cust-closed'}
            open={customerModalOpen}
            token={customerToken}
            user={customerUser}
            accentColor={accent}
            onClose={() => setCustomerModalOpen(false)}
            onAuthenticated={(token, user) => {
              setCustomerToken(token);
              setCustomerUser(user);
            }}
            onLogout={() => {
              setCustomerToken(null);
              setCustomerUser(null);
            }}
          />

          <AdminLoginModal
            key={adminLoginOpen ? 'admin-login-open' : 'admin-login-closed'}
            open={adminLoginOpen}
            accentColor={accent}
            onClose={() => setAdminLoginOpen(false)}
            onSuccess={(token) => {
              setAdminToken(token);
              setAdminLoginOpen(false);
              router.push('/admin');
            }}
          />
        </div>
      </div>
    </BfitSiteContext.Provider>
  );
}
