'use client';

import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';

interface AdminLoginModalProps {
  open: boolean;
  accentColor: string;
  onClose: () => void;
  onSuccess: (token: string, username: string) => void;
}

export default function AdminLoginModal({
  open,
  accentColor,
  onClose,
  onSuccess,
}: AdminLoginModalProps) {
  const [username, setUsername] = useState('izatesplay');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checking, setChecking] = useState(open);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((d: { needsSetup?: boolean; defaultUsername?: string }) => {
        if (cancelled) return;
        setNeedsSetup(Boolean(d.needsSetup));
        if (d.defaultUsername) setUsername(d.defaultUsername);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (needsSetup && password !== confirmPassword) {
      setError('رمز عبور و تکرار آن یکسان نیست.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          username,
          password,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        username?: string;
        error?: string;
        needsSetup?: boolean;
      };
      if (!res.ok || !data.token) {
        if (data.needsSetup) setNeedsSetup(true);
        setError(data.error || 'ورود ناموفق بود.');
        return;
      }
      onSuccess(data.token, data.username || username);
    } catch {
      setError('خطا در ارتباط با سرور.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-[#0d1526] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-semibold text-white">
              {needsSetup ? 'راه‌اندازی اولیه پنل مدیریت' : 'ورود به پنل مدیریت'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {checking ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            در حال بررسی وضعیت امنیتی سرور...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {needsSetup && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-3 text-xs leading-6 text-sky-100">
                چون رمز عبور مدیریت هنوز در متغیرهای محیطی سرور (<code className="font-mono">ADMIN_PASSCODE</code>) تنظیم نشده است، یک‌بار رمز دلخواه خود را ثبت کنید تا به صورت هش‌شده روی سرور ذخیره شود.
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-slate-300">نام کاربری مدیر</label>
              <input
                type="text"
                required
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left font-[family-name:var(--font-outfit)] text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                {needsSetup ? 'انتخاب رمز عبور مدیریت (حداقل ۸ کاراکتر)' : 'رمز عبور'}
              </label>
              <input
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>

            {needsSetup && (
              <div>
                <label className="mb-1 block text-xs text-slate-300">تکرار رمز عبور</label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-left text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: accentColor }}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  در حال احراز هویت...
                </>
              ) : needsSetup ? (
                'ثبت رمز امن و ورود به پنل'
              ) : (
                'ورود به پنل مدیریت'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
