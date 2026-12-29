'use client';

import React, { useEffect, useState } from 'react';
import { X, LogOut, UserCheck, CalendarClock } from 'lucide-react';
import type { Booking, PublicUser } from '@/lib/types';
import {
  BOOKING_STATUS_LABELS,
  formatHourRange,
  formatToman,
} from '@/lib/jalali';

interface CustomerAuthModalProps {
  open: boolean;
  token: string | null;
  user: PublicUser | null;
  accentColor: string;
  onClose: () => void;
  onAuthenticated: (token: string, user: PublicUser) => void;
  onLogout: () => void;
}

export default function CustomerAuthModal({
  open,
  token,
  user,
  accentColor,
  onClose,
  onAuthenticated,
  onLogout,
}: CustomerAuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Booking[] | null>(null);

  useEffect(() => {
    if (!open || !token || !user) return;
    let cancelled = false;
    fetch('/api/auth/customer', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d: { bookings?: Booking[] }) => {
        if (!cancelled) setHistory(d.bookings || []);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, token, user]);

  const loadingHistory = Boolean(open && token && user && history === null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload =
        mode === 'register'
          ? { action: 'register', name, phone, email, password }
          : { action: 'login', identifier, password };
      const res = await fetch('/api/auth/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: PublicUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'خطا در ورود به حساب.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setError('خطا در ارتباط با سرور.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1526] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">
            {user ? 'حساب کاربری شما' : 'حساب مشتری bfit club'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500/15 text-sky-300">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{user.name}</div>
                  <div className="text-xs text-slate-400 tabular-nums">{user.phone || user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                خروج
              </button>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-300">
                <CalendarClock className="h-4 w-4 text-sky-400" />
                تاریخچه رزروهای شما
              </div>
              {loadingHistory ? (
                <div className="py-6 text-center text-xs text-slate-400">در حال بارگذاری...</div>
              ) : !history || history.length === 0 ? (
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-4 text-center text-xs text-slate-400">
                  هنوز رزروی با این حساب ثبت نشده است.
                </div>
              ) : (
                <div className="max-h-60 space-y-2 overflow-y-auto pl-1">
                  {history.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-slate-200">
                        <span>
                          {b.stationName} ({b.stationCode})
                        </span>
                        <span className="text-sky-300">{BOOKING_STATUS_LABELS[b.status]}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-slate-400 tabular-nums">
                        <span>
                          {b.jalaliDate} · {formatHourRange(b.startHour, b.durationHours)}
                        </span>
                        <span>{formatToman(b.totalPrice)}</span>
                      </div>
                      <div className="mt-1 font-[family-name:var(--font-outfit)] text-[11px] text-slate-500">
                        کد پیگیری: {b.trackingCode}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-slate-400">
              رزرو مهمان بدون ورود هم فعال است. با ساخت حساب اختیاری می‌توانید سابقه رزروهای خود را پیگیری کنید.
            </p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400'
                }`}
              >
                ورود به حساب
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-md py-2 text-xs font-medium transition-colors ${
                  mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400'
                }`}
              >
                عضویت جدید
              </button>
            </div>

            {mode === 'register' ? (
              <>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ایمیل (اختیاری)"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </>
            ) : (
              <input
                type="text"
                required
                dir="ltr"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="شماره موبایل یا ایمیل"
                className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            )}

            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور (حداقل ۶ کاراکتر)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />

            {error && <div className="text-xs text-rose-300">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-2.5 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: accentColor }}
            >
              {loading ? 'در حال بررسی...' : mode === 'register' ? 'ایجاد حساب' : 'ورود'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
