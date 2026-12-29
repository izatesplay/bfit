'use client';

import React, { useState } from 'react';
import {
  Palette,
  Send,
  CreditCard,
  Users,
  Newspaper,
  MessageSquare,
  Building2,
  Trash2,
  Plus,
  Check,
  Loader2,
  Box,
  Database,
  Download,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  Article,
  Booking,
  ClubInfo,
  Effects3DSettings,
  FeedbackItem,
  FeedbackStatus,
  NotificationLog,
  PaymentGatewaySettings,
  PublicUser,
  ThemeSettings,
} from '@/lib/types';
import {
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_TYPE_LABELS,
  formatJalaliDateTime,
  formatToman,
  toPersianDigits,
} from '@/lib/jalali';

export type AdminTabKey =
  | 'overview'
  | 'bookings'
  | 'stations'
  | 'schedule'
  | 'theme'
  | 'effects3d'
  | 'gamemaster'
  | 'payment'
  | 'users'
  | 'articles'
  | 'feedback'
  | 'clubinfo'
  | 'mysql';

export interface AdminGameMasterInfo {
  name: string;
  phone: string;
  email: string;
  smsEnabled: boolean;
  emailEnabled: boolean;
  smsSender: string;
  kavenegarKeyConfigured: boolean;
  kavenegarKeyPreview: string;
  kavenegarSource: 'panel' | 'env' | 'none';
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpFrom: string;
  smtpSecure: boolean;
  smtpPassConfigured: boolean;
  smtpSource: 'panel' | 'env' | 'none';
}

export interface MysqlStatusSummary {
  configured: boolean;
  host: string;
  port: number;
  database: string;
  userSet: boolean;
  passwordSet: boolean;
}

interface CommonProps {
  onAction: (payload: Record<string, unknown>, successMsg?: string) => Promise<boolean>;
  busy: boolean;
}

const THEME_PRESETS: { name: string; theme: ThemeSettings }[] = [
  {
    name: 'آبی سینمایی (پیش‌فرض)',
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
  },
  {
    name: 'مشکی و طلایی VIP',
    theme: {
      accentColor: '#f59e0b',
      heroBg: '#09090b',
      availabilityBg: '#0f0f12',
      bookingBg: '#121216',
      magazineBg: '#09090b',
      aboutBg: '#101014',
      feedbackBg: '#0c0c0f',
      footerBg: '#050506',
    },
  },
  {
    name: 'فیروزه‌ای رقابتی',
    theme: {
      accentColor: '#2dd4bf',
      heroBg: '#060f12',
      availabilityBg: '#081418',
      bookingBg: '#0b1b20',
      magazineBg: '#060f12',
      aboutBg: '#09171c',
      feedbackBg: '#071216',
      footerBg: '#040a0c',
    },
  },
  {
    name: 'مینیمال ذغالی',
    theme: {
      accentColor: '#e2e8f0',
      heroBg: '#0b0d10',
      availabilityBg: '#111419',
      bookingBg: '#14181f',
      magazineBg: '#0b0d10',
      aboutBg: '#101318',
      feedbackBg: '#0e1116',
      footerBg: '#07080a',
    },
  },
];

const THEME_FIELDS: { key: keyof ThemeSettings; label: string; desc: string }[] = [
  { key: 'accentColor', label: 'رنگ تاکیدی اصلی', desc: 'دکمه‌ها، تب‌های فعال و نورپردازی سه‌بعدی' },
  { key: 'heroBg', label: 'پس‌زمینه بخش اول (Hero)', desc: 'نمای اصلی ورودی سایت' },
  { key: 'availabilityBg', label: 'پس‌زمینه ظرفیت و سالن ۳بعدی', desc: 'نوار تعداد آزاد/رزروشده و نقشه سالن' },
  { key: 'bookingBg', label: 'پس‌زمینه لیست دستگاه‌ها', desc: 'کارت‌های PC، PS5 و اتاق VIP' },
  { key: 'magazineBg', label: 'پس‌زمینه مجله و اخبار', desc: 'مقالات و اخبار گیمینگ' },
  { key: 'aboutBg', label: 'پس‌زمینه درباره ما و تماس', desc: 'اطلاعات باشگاه و راه‌های ارتباطی' },
  { key: 'feedbackBg', label: 'پس‌زمینه انتقادات و پیشنهادات', desc: 'فرم ثبت نظرات مشتریان' },
  { key: 'footerBg', label: 'پس‌زمینه فوتر', desc: 'نوار پایانی سایت' },
];

export function ThemeEditorTab({
  theme,
  onPreviewTheme,
  onAction,
  busy,
}: CommonProps & {
  theme: ThemeSettings;
  onPreviewTheme: (t: ThemeSettings) => void;
}) {
  const [draft, setDraft] = useState<ThemeSettings>(theme);

  const updateKey = (key: keyof ThemeSettings, val: string) => {
    const next = { ...draft, [key]: val };
    setDraft(next);
    onPreviewTheme(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Palette className="h-5 w-5 text-sky-400" />
            تغییر رنگ جداگانه بخش‌های سایت
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            تغییرات بلافاصله روی صفحه اصلی پیش‌نمایش داده می‌شوند و پس از ذخیره برای تمام کاربران اعمال خواهند شد.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: 'update_theme', ...draft }, 'رنگ‌بندی تمام بخش‌ها ذخیره شد.')}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          ذخیره رنگ‌بندی
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {THEME_PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => {
              setDraft(preset.theme);
              onPreviewTheme(preset.theme);
            }}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:border-sky-400"
          >
            <span
              className="inline-block h-3 w-3 rounded-full border border-white/20"
              style={{ backgroundColor: preset.theme.accentColor }}
            />
            {preset.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {THEME_FIELDS.map((field) => (
          <div
            key={field.key}
            className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4"
          >
            <div>
              <div className="text-sm font-medium text-white">{field.label}</div>
              <div className="mt-0.5 text-xs text-slate-400">{field.desc}</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                dir="ltr"
                value={draft[field.key]}
                onChange={(e) => updateKey(field.key, e.target.value)}
                className="w-24 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-center font-mono text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              />
              <input
                type="color"
                aria-label={field.label}
                value={/^#([0-9a-fA-F]{6})$/.test(draft[field.key]) ? draft[field.key] : '#070b14'}
                onChange={(e) => updateKey(field.key, e.target.value)}
                className="h-9 w-10 cursor-pointer rounded border border-slate-700 bg-transparent p-0.5"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GameMasterTab({
  gameMaster,
  logs,
  envStatus,
  onAction,
  busy,
}: CommonProps & {
  gameMaster: AdminGameMasterInfo;
  logs: NotificationLog[];
  envStatus: { kavenegar: boolean; smtp: boolean };
}) {
  const [name, setName] = useState(gameMaster.name);
  const [phone, setPhone] = useState(gameMaster.phone);
  const [email, setEmail] = useState(gameMaster.email);
  const [smsSender, setSmsSender] = useState(gameMaster.smsSender);
  const [smsEnabled, setSmsEnabled] = useState(gameMaster.smsEnabled);
  const [emailEnabled, setEmailEnabled] = useState(gameMaster.emailEnabled);

  // Write-only secret inputs (blank keeps currently stored server value)
  const [kavenegarApiKey, setKavenegarApiKey] = useState('');
  const [smtpHost, setSmtpHost] = useState(gameMaster.smtpHost || '');
  const [smtpPort, setSmtpPort] = useState(gameMaster.smtpPort || 587);
  const [smtpUser, setSmtpUser] = useState(gameMaster.smtpUser || '');
  const [smtpFrom, setSmtpFrom] = useState(gameMaster.smtpFrom || '');
  const [smtpSecure, setSmtpSecure] = useState(Boolean(gameMaster.smtpSecure));
  const [smtpPass, setSmtpPass] = useState('');

  const handleSave = async () => {
    const ok = await onAction(
      {
        action: 'update_gamemaster',
        name,
        phone,
        email,
        smsSender,
        smsEnabled,
        emailEnabled,
        kavenegarApiKey,
        smtpHost,
        smtpPort: Number(smtpPort),
        smtpUser,
        smtpFrom,
        smtpSecure,
        smtpPass,
      },
      'تنظیمات گیم‌مستر و اتصال پیامک/ایمیل ذخیره شد.'
    );
    if (ok) {
      setKavenegarApiKey('');
      setSmtpPass('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Send className="h-5 w-5 text-sky-400" />
            اتصال و تنظیمات پیامک و ایمیل گیم‌مستر
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            با ثبت هر رزرو، پیامک (کاوه‌نگار) و ایمیل (SMTP) به‌صورت کاملاً خودکار و در پس‌زمینه برای گیم‌مستر ارسال می‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'test_notification' })}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            تست اتصال و ارسال پیام آزمایشی
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            ذخیره تنظیمات اتصال
          </button>
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-xs ${
            envStatus.kavenegar
              ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-100'
              : 'border-amber-500/35 bg-amber-950/20 text-amber-100'
          }`}
        >
          {envStatus.kavenegar ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          )}
          <div>
            <div className="font-semibold">
              {envStatus.kavenegar
                ? 'پیامک کاوه‌نگار متصل و آماده ارسال خودکار است'
                : 'پیامک کاوه‌نگار هنوز متصل نشده است'}
            </div>
            <div className="mt-1 opacity-85">
              {envStatus.kavenegar
                ? `منبع اتصال: ${
                    gameMaster.kavenegarSource === 'panel' ? 'تنظیمات پنل مدیریت' : 'متغیرهای سرور'
                  } (${gameMaster.kavenegarKeyPreview})`
                : 'برای فعال‌سازی ارسال واقعی، کلید API کاوه‌نگار را در بخش پایین وارد و ذخیره کنید.'}
            </div>
          </div>
        </div>

        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-xs ${
            envStatus.smtp
              ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-100'
              : 'border-amber-500/35 bg-amber-950/20 text-amber-100'
          }`}
        >
          {envStatus.smtp ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          )}
          <div>
            <div className="font-semibold">
              {envStatus.smtp
                ? 'سرور ایمیل SMTP متصل و آماده ارسال خودکار است'
                : 'ایمیل SMTP هنوز متصل نشده است'}
            </div>
            <div className="mt-1 opacity-85">
              {envStatus.smtp
                ? `سرور: ${gameMaster.smtpHost}:${toPersianDigits(gameMaster.smtpPort)} · منبع: ${
                    gameMaster.smtpSource === 'panel' ? 'پنل مدیریت' : 'متغیرهای سرور'
                  }`
                : 'مشخصات سرور SMTP (مانند Gmail یا ایمیل هاست) را در بخش پایین وارد و ذخیره کنید.'}
            </div>
          </div>
        </div>
      </div>

      {/* Recipient (Game Master) Info */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="text-sm font-semibold text-white">گیرنده اعلان‌های رزرو (گیم‌مستر)</div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">نام گیم‌مستر</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">شماره موبایل دریافت پیامک</label>
            <input
              type="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">ایمیل دریافت اعلان رزرو</label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={smsEnabled}
              onChange={(e) => setSmsEnabled(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            ارسال خودکار پیامک هنگام رزرو
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            ارسال خودکار ایمیل هنگام رزرو
          </label>
        </div>
      </div>

      {/* Kavenegar SMS Connection Settings */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">تنظیمات اتصال پیامک (کاوه‌نگار)</div>
            <p className="mt-0.5 text-xs text-slate-400">
              کلید API را از پنل کاوه‌نگار کپی کنید. برای امنیت بیشتر، کلید ذخیره‌شده دوباره نمایش داده نمی‌شود.
            </p>
          </div>
          {gameMaster.kavenegarKeyConfigured && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onAction(
                  { action: 'update_gamemaster', clearKavenegarKey: true },
                  'کلید API کاوه‌نگار پاک شد.'
                )
              }
              className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] text-rose-300 hover:bg-rose-950/30"
            >
              حذف کلید ذخیره‌شده
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              کلید API کاوه‌نگار{' '}
              {gameMaster.kavenegarKeyConfigured && (
                <span className="text-emerald-300">({gameMaster.kavenegarKeyPreview})</span>
              )}
            </label>
            <input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={kavenegarApiKey}
              onChange={(e) => setKavenegarApiKey(e.target.value)}
              placeholder={
                gameMaster.kavenegarKeyConfigured
                  ? 'برای تغییر، کلید جدید را وارد کنید'
                  : 'کلید API دریافت‌شده از کاوه‌نگار'
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">سرشماره ارسال پیامک (اختیاری)</label>
            <input
              type="text"
              dir="ltr"
              value={smsSender}
              onChange={(e) => setSmsSender(e.target.value)}
              placeholder="مثلاً 10008663 یا 2000500666"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* SMTP Email Connection Settings */}
      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">تنظیمات اتصال ایمیل (SMTP)</div>
            <p className="mt-0.5 text-xs text-slate-400">
              برای اتصال به Gmail از رمز عبور برنامه گوگل (App Password) استفاده کنید.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSmtpHost('smtp.gmail.com');
                setSmtpPort(465);
                setSmtpSecure(true);
                if (!smtpUser) setSmtpUser(email);
                if (!smtpFrom) setSmtpFrom(email);
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-200 hover:border-sky-400"
            >
              تنظیم سریع Gmail
            </button>
            <button
              type="button"
              onClick={() => {
                setSmtpPort(587);
                setSmtpSecure(false);
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-200 hover:border-sky-400"
            >
              پورت استاندارد هاست (587)
            </button>
            {gameMaster.smtpPassConfigured && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onAction(
                    { action: 'update_gamemaster', clearSmtpPass: true },
                    'رمز عبور SMTP ذخیره‌شده پاک شد.'
                  )
                }
                className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-[11px] text-rose-300 hover:bg-rose-950/30"
              >
                حذف رمز ذخیره‌شده
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">سرور SMTP (Host)</label>
            <input
              type="text"
              dir="ltr"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              placeholder="smtp.gmail.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">پورت (Port)</label>
            <input
              type="number"
              dir="ltr"
              min={1}
              max={65535}
              value={smtpPort}
              onChange={(e) => {
                const p = Number(e.target.value);
                setSmtpPort(p);
                if (p === 465) setSmtpSecure(true);
                if (p === 587) setSmtpSecure(false);
              }}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white tabular-nums focus:border-sky-400 focus:outline-none"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={smtpSecure}
              onChange={(e) => setSmtpSecure(e.target.checked)}
              className="h-4 w-4 accent-sky-400"
            />
            اتصال امن مستقیم (SSL/TLS — پورت ۴۶۵)
          </label>
          <div>
            <label className="mb-1 block text-xs text-slate-300">نام کاربری ایمیل (User)</label>
            <input
              type="text"
              dir="ltr"
              value={smtpUser}
              onChange={(e) => setSmtpUser(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              رمز عبور / App Password{' '}
              {gameMaster.smtpPassConfigured && <span className="text-emerald-300">(ذخیره شده)</span>}
            </label>
            <input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
              placeholder={
                gameMaster.smtpPassConfigured ? 'برای تغییر، رمز جدید را وارد کنید' : 'رمز عبور ایمیل یا App Password'
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">ایمیل فرستنده (From)</label>
            <input
              type="email"
              dir="ltr"
              value={smtpFrom}
              onChange={(e) => setSmtpFrom(e.target.value)}
              placeholder="noreply@bfitclub.ir"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-white">
          تاریخچه لاگ پیامک‌ها و ایمیل‌ها ({toPersianDigits(logs.length)})
        </h4>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">کانال</th>
                <th className="px-4 py-3 font-medium">گیرنده</th>
                <th className="px-4 py-3 font-medium">موضوع / کد</th>
                <th className="px-4 py-3 font-medium">وضعیت</th>
                <th className="px-4 py-3 font-medium">زمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    هنوز پیامی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                logs.slice(0, 40).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/50">
                    <td className="px-4 py-3 text-slate-200">
                      {log.channel === 'sms' ? 'پیامک · کاوه‌نگار' : 'ایمیل · SMTP'}
                    </td>
                    <td className="px-4 py-3 text-slate-300 tabular-nums" dir="ltr">
                      {log.recipient}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{log.subject}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">{log.detail}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          log.status === 'sent'
                            ? 'text-emerald-300'
                            : log.status === 'simulated'
                            ? 'text-sky-300'
                            : 'text-rose-300'
                        }
                      >
                        {log.status === 'sent'
                          ? 'ارسال شد'
                          : log.status === 'simulated'
                          ? 'ثبت در لاگ'
                          : 'ناموفق'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">
                      {formatJalaliDateTime(log.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PaymentGatewayTab({
  paymentGateway,
  onAction,
  busy,
}: CommonProps & {
  paymentGateway: PaymentGatewaySettings;
}) {
  const [enabled, setEnabled] = useState(paymentGateway.enabled);
  const [sandbox, setSandbox] = useState(paymentGateway.sandbox);
  const [merchantId, setMerchantId] = useState('');
  const [callbackUrl, setCallbackUrl] = useState(paymentGateway.callbackUrl);
  const [depositPercent, setDepositPercent] = useState(paymentGateway.depositPercent);
  const [pcPrice, setPcPrice] = useState(paymentGateway.baseHourlyPrices.pc);
  const [ps5Price, setPs5Price] = useState(paymentGateway.baseHourlyPrices.ps5);
  const [vipPrice, setVipPrice] = useState(paymentGateway.baseHourlyPrices.vip);
  const [applyToAll, setApplyToAll] = useState(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <CreditCard className="h-5 w-5 text-sky-400" />
            درگاه پرداخت آینده (زرین‌پال) و نرخ ساعتی
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            در حال حاضر پرداخت آنلاین غیرفعال است و مشتریان هزینه را حضوری می‌پردازند. هر زمان بخواهید می‌توانید درگاه را از همین‌جا فعال کنید.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            onAction(
              {
                action: 'update_payment_gateway',
                enabled,
                sandbox,
                merchantId,
                callbackUrl,
                depositPercent,
                baseHourlyPrices: {
                  pc: Number(pcPrice),
                  ps5: Number(ps5Price),
                  vip: Number(vipPrice),
                },
                applyPricesToAllStations: applyToAll,
              },
              'تنظیمات پرداخت و نرخ ساعتی ذخیره شد.'
            )
          }
          className="rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
        >
          ذخیره تنظیمات مالی
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5 md:grid-cols-2">
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:col-span-2">
          <div>
            <div className="text-sm font-semibold text-white">فعال‌سازی پرداخت آنلاین زرین‌پال</div>
            <div className="mt-0.5 text-xs text-slate-400">
              {enabled
                ? 'مشتریان پس از ثبت رزرو به درگاه زرین‌پال هدایت می‌شوند.'
                : 'غیرفعال — پرداخت به صورت حضوری در باشگاه انجام می‌شود.'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-5 w-5 accent-sky-400"
          />
        </label>

        <div>
          <label className="mb-1 block text-xs text-slate-300">
            Merchant ID زرین‌پال{' '}
            {paymentGateway.merchantIdConfigured && (
              <span className="text-emerald-300">({paymentGateway.merchantIdPreview})</span>
            )}
          </label>
          <input
            type="text"
            dir="ltr"
            value={merchantId}
            onChange={(e) => setMerchantId(e.target.value)}
            placeholder="برای تغییر، کد جدید را وارد کنید"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">آدرس بازگشت (Callback URL)</label>
          <input
            type="url"
            dir="ltr"
            value={callbackUrl}
            onChange={(e) => setCallbackUrl(e.target.value)}
            placeholder="https://yourdomain.com/api/payments/zarinpal/verify"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-300">
            درصد پرداخت آنلاین (بیعانه یا کامل)
          </label>
          <input
            type="number"
            min={10}
            max={100}
            value={depositPercent}
            onChange={(e) => setDepositPercent(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={sandbox}
            onChange={(e) => setSandbox(e.target.checked)}
            className="h-4 w-4 accent-sky-400"
          />
          حالت آزمایشی زرین‌پال (Sandbox)
        </label>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <h4 className="text-sm font-semibold text-white">تعرفه پایه هر ساعت بازی (تومان)</h4>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">نرخ پایه PC (تومان/ساعت)</label>
            <input
              type="number"
              min={10000}
              step={10000}
              value={pcPrice}
              onChange={(e) => setPcPrice(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">نرخ پایه PS5 (تومان/ساعت)</label>
            <input
              type="number"
              min={10000}
              step={10000}
              value={ps5Price}
              onChange={(e) => setPs5Price(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">نرخ اتاق VIP (تومان/ساعت)</label>
            <input
              type="number"
              min={10000}
              step={10000}
              value={vipPrice}
              onChange={(e) => setVipPrice(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={applyToAll}
            onChange={(e) => setApplyToAll(e.target.checked)}
            className="h-4 w-4 accent-sky-400"
          />
          اعمال هم‌زمان این تعرفه‌ها روی تمام دستگاه‌های موجود در هر بخش
        </label>
      </div>
    </div>
  );
}

export function UsersManagementTab({
  users,
  bookings,
  onAction,
  busy,
}: CommonProps & {
  users: PublicUser[];
  bookings: Booking[];
}) {
  const [query, setQuery] = useState('');
  const filtered = users.filter(
    (u) =>
      u.name.includes(query) ||
      u.phone.includes(query) ||
      u.email.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
          <Users className="h-5 w-5 text-sky-400" />
          مدیریت کاربران و مشتریان ({toPersianDigits(users.length)})
        </h3>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجو بر اساس نام، موبایل یا ایمیل..."
          className="w-full max-w-xs rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-right text-xs">
          <thead className="border-b border-slate-800 bg-slate-950/70 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">نام</th>
              <th className="px-4 py-3 font-medium">موبایل / ایمیل</th>
              <th className="px-4 py-3 font-medium">تعداد رزرو</th>
              <th className="px-4 py-3 font-medium">جمع هزینه</th>
              <th className="px-4 py-3 font-medium">نقش</th>
              <th className="px-4 py-3 font-medium">وضعیت</th>
              <th className="px-4 py-3 font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((u) => {
              const userBookings = bookings.filter(
                (b) =>
                  b.status !== 'cancelled' &&
                  (b.userId === u.id ||
                    (u.phone && b.customerPhone === u.phone) ||
                    (u.email && b.customerEmail && b.customerEmail.toLowerCase() === u.email.toLowerCase()))
              );
              const totalSpent = userBookings.reduce((sum, b) => sum + b.totalPrice, 0);
              return (
                <tr key={u.id} className="hover:bg-slate-900/40">
                  <td className="px-4 py-3 font-medium text-white">{u.name}</td>
                  <td className="px-4 py-3 text-slate-300 tabular-nums">
                    <div>{u.phone || '—'}</div>
                    <div className="text-[11px] text-slate-500">{u.email || ''}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-200 tabular-nums">
                    {toPersianDigits(userBookings.length)}
                  </td>
                  <td className="px-4 py-3 text-sky-300 tabular-nums">{formatToman(totalSpent)}</td>
                  <td className="px-4 py-3 text-slate-300">
                    {u.role === 'admin' ? 'مدیر' : 'مشتری'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={u.active ? 'text-emerald-300' : 'text-rose-300'}>
                      {u.active ? 'فعال' : 'مسدود'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          onAction(
                            { action: 'update_user', id: u.id, active: !u.active },
                            'وضعیت کاربر به‌روزرسانی شد.'
                          )
                        }
                        className="rounded-md border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                      >
                        {u.active ? 'مسدودسازی' : 'فعال‌سازی'}
                      </button>
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onAction({ action: 'delete_user', id: u.id }, 'کاربر حذف شد.')}
                          aria-label="حذف کاربر"
                          className="rounded-md border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ArticlesManagementTab({
  articles,
  onAction,
  busy,
}: CommonProps & { articles: Article[] }) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<Article['category']>('اخبار');
  const [image, setImage] = useState('/images/news_tournament_arena.jpg');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      { action: 'create_article', title, summary, content, category, image },
      'مقاله جدید در مجله منتشر شد.'
    );
    if (ok) {
      setTitle('');
      setSummary('');
      setContent('');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
        <Newspaper className="h-5 w-5 text-sky-400" />
        مدیریت مجله و اخبار گیمینگ
      </h3>

      <form onSubmit={handleAdd} className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="text-sm font-medium text-white">افزودن مقاله جدید</div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="عنوان مقاله"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white md:col-span-2 focus:border-sky-400 focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Article['category'])}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="اخبار">اخبار</option>
            <option value="بررسی بازی">بررسی بازی</option>
            <option value="تورنمنت">تورنمنت</option>
            <option value="آموزش">آموزش</option>
          </select>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            required
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="خلاصه کوتاه مقاله"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white md:col-span-2 focus:border-sky-400 focus:outline-none"
          />
          <select
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
          >
            <option value="/images/news_tournament_arena.jpg">تصویر تورنمنت</option>
            <option value="/images/zone_pc_pro.jpg">تصویر سالن PC</option>
            <option value="/images/zone_ps5_lounge.jpg">تصویر لانج PS5</option>
            <option value="/images/zone_vip_room.jpg">تصویر اتاق VIP</option>
            <option value="/images/hero_bfit_arena.jpg">تصویر نمای کلاب</option>
          </select>
        </div>
        <textarea
          required
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="متن کامل مقاله..."
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          انتشار مقاله
        </button>
      </form>

      <div className="space-y-2.5">
        {articles.map((art) => (
          <div
            key={art.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4"
          >
            <div className="flex items-center gap-3">
              <img
                src={art.image}
                alt={art.title}
                referrerPolicy="no-referrer"
                className="h-14 w-20 rounded-lg object-cover"
              />
              <div>
                <div className="text-sm font-semibold text-white">{art.title}</div>
                <div className="mt-1 text-xs text-slate-400">
                  {art.category} · {art.jalaliDate}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ action: 'delete_article', id: art.id }, 'مقاله حذف شد.')}
              className="rounded-lg border border-rose-500/30 p-2 text-rose-300 hover:bg-rose-950/40"
              aria-label="حذف مقاله"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FeedbackInboxTab({
  feedback,
  onAction,
  busy,
}: CommonProps & { feedback: FeedbackItem[] }) {
  return (
    <div className="space-y-5">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
        <MessageSquare className="h-5 w-5 text-sky-400" />
        صندوق انتقادات و پیشنهادات ({toPersianDigits(feedback.length)})
      </h3>

      {feedback.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-8 text-center text-sm text-slate-400">
          هنوز پیامی ثبت نشده است.
        </div>
      ) : (
        <div className="space-y-3">
          {feedback.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-white">
                  {item.name}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    · {FEEDBACK_TYPE_LABELS[item.type]} · امتیاز {toPersianDigits(item.rating)} از ۵
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={item.status}
                    disabled={busy}
                    onChange={(e) =>
                      onAction(
                        {
                          action: 'update_feedback',
                          id: item.id,
                          status: e.target.value as FeedbackStatus,
                        },
                        'وضعیت پیام تغییر کرد.'
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                  >
                    {Object.entries(FEEDBACK_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAction({ action: 'delete_feedback', id: item.id }, 'پیام حذف شد.')}
                    className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/40"
                    aria-label="حذف پیام"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{item.message}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                <span>راه ارتباطی: {item.contact}</span>
                <span>·</span>
                <span className="tabular-nums">{formatJalaliDateTime(item.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClubInfoTab({
  clubInfo,
  onAction,
  busy,
}: CommonProps & { clubInfo: ClubInfo }) {
  const [draft, setDraft] = useState<ClubInfo>(clubInfo);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
          <Building2 className="h-5 w-5 text-sky-400" />
          اطلاعات درباره ما و تماس با ما
        </h3>
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction({ action: 'update_club_info', ...draft }, 'اطلاعات باشگاه ذخیره شد.')}
          className="rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
        >
          ذخیره تغییرات
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-5 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-300">نام مجموعه</label>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">ساعت کاری نمایشی</label>
          <input
            type="text"
            value={draft.workingHoursText}
            onChange={(e) => setDraft({ ...draft, workingHoursText: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs text-slate-300">معرفی کوتاه (Hero)</label>
          <input
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs text-slate-300">متن کامل درباره ما</label>
          <textarea
            rows={4}
            value={draft.aboutText}
            onChange={(e) => setDraft({ ...draft, aboutText: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs text-slate-300">آدرس</label>
          <input
            type="text"
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">تلفن تماس</label>
          <input
            type="text"
            dir="ltr"
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">ایمیل باشگاه</label>
          <input
            type="email"
            dir="ltr"
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">اینستاگرام</label>
          <input
            type="text"
            dir="ltr"
            value={draft.instagram}
            onChange={(e) => setDraft({ ...draft, instagram: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">تلگرام</label>
          <input
            type="text"
            dir="ltr"
            value={draft.telegram}
            onChange={(e) => setDraft({ ...draft, telegram: e.target.value })}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-left text-sm text-white"
          />
        </div>
      </div>
    </div>
  );
}

const EFFECTS_3D_ITEMS: {
  key: keyof Effects3DSettings;
  title: string;
  desc: string;
}[] = [
  {
    key: 'background3D',
    title: 'پس‌زمینه تعاملی سه‌بعدی (WebGL)',
    desc: 'شبکه امواج نورانی، حلقه‌های معلق فلزی و ذرات سه‌بعدی با حرکت ماوس و اسکرول در پس‌زمینه کل سایت.',
  },
  {
    key: 'heroTilt3D',
    title: 'افکت سه‌بعدی تصویر بخش اول (Hero)',
    desc: 'چرخش پرسپکتیو و انعکاس نور هنگام حرکت ماوس روی تصویر اصلی کلاب.',
  },
  {
    key: 'floorMap3D',
    title: 'نقشه ایزومتریک سه‌بعدی سالن',
    desc: 'نمایش زاویه‌دار و سه‌بعدی جایگاه‌های PC، PS5 و اتاق VIP (در صورت خاموش بودن به نمای تخت ۲بعدی تبدیل می‌شود).',
  },
  {
    key: 'stationCards3D',
    title: 'حرکت سه‌بعدی کارت‌های دستگاه',
    desc: 'زاویه‌گیری و درخشش نوری هنگام حرکت نشانگر روی کارت هر سیستم PC، کنسول PS5 یا VIP.',
  },
  {
    key: 'magazineCards3D',
    title: 'حرکت سه‌بعدی کارت‌های مجله و اخبار',
    desc: 'افکت چرخش و نور ملایم روی مقالات و اخبار گیمینگ.',
  },
];

export function Effects3DTab({
  effects3D,
  onPreviewEffects3D,
  onAction,
  busy,
}: CommonProps & {
  effects3D: Effects3DSettings;
  onPreviewEffects3D: (next: Effects3DSettings) => void;
}) {
  const [draft, setDraft] = useState<Effects3DSettings>(effects3D);

  const toggleItem = (key: keyof Effects3DSettings) => {
    const next = { ...draft, [key]: !draft[key] };
    setDraft(next);
    onPreviewEffects3D(next);
  };

  const setAll = (value: boolean) => {
    const next: Effects3DSettings = {
      background3D: value,
      heroTilt3D: value,
      floorMap3D: value,
      stationCards3D: value,
      magazineCards3D: value,
    };
    setDraft(next);
    onPreviewEffects3D(next);
  };

  const enabledCount = Object.values(draft).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Box className="h-5 w-5 text-sky-400" />
            مدیریت افکت‌ها و بخش‌های سه‌بعدی
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            می‌توانید هر قابلیت سه‌بعدی سایت را به‌صورت جداگانه روشن یا خاموش کنید ({toPersianDigits(enabledCount)} از {toPersianDigits(EFFECTS_3D_ITEMS.length)} بخش فعال است).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setAll(true)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
          >
            روشن کردن همه
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setAll(false)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
          >
            خاموش کردن همه
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onAction(
                { action: 'update_effects_3d', ...draft },
                'تنظیمات افکت‌های سه‌بعدی ذخیره شد.'
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            ذخیره تنظیمات سه‌بعدی
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {EFFECTS_3D_ITEMS.map((item) => {
          const isOn = draft[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={isOn}
              onClick={() => toggleItem(item.key)}
              className={`flex items-start justify-between gap-4 rounded-xl border p-4 text-right transition-colors ${
                isOn
                  ? 'border-sky-400/45 bg-sky-950/20'
                  : 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-white">{item.title}</div>
                <p className="mt-1 text-xs leading-6 text-slate-400">{item.desc}</p>
              </div>
              <span
                className={`mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  isOn ? 'bg-sky-400 justify-start' : 'bg-slate-700 justify-end'
                }`}
              >
                <span className="h-5 w-5 rounded-full bg-slate-950 shadow-sm transition-transform" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs leading-6 text-slate-400">
        پس از ذخیره، تغییرات بلافاصله برای تمام بازدیدکنندگان اعمال می‌شود. برای مشاهده سریع نتیجه، از دکمه «مشاهده سایت» در بالای پنل استفاده کنید.
      </div>
    </div>
  );
}

export function MysqlDatabaseTab({
  mysqlStatus,
  token,
  onAction,
  busy,
}: CommonProps & {
  mysqlStatus: MysqlStatusSummary;
  token: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [downloadErr, setDownloadErr] = useState<string | null>(null);

  const handleDownloadSchema = async () => {
    setDownloading(true);
    setDownloadErr(null);
    try {
      const res = await fetch('/api/admin/mysql-schema', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setDownloadErr('امکان دانلود فایل SQL وجود ندارد.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bfit-club-mysql-schema.sql';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadErr('خطا در ارتباط با سرور برای دریافت فایل SQL.');
    } finally {
      setDownloading(false);
    }
  };

  const envVars = [
    { name: 'MYSQL_HOST', desc: 'آدرس سرور یا هاست MySQL (مثلاً 127.0.0.1)', set: Boolean(mysqlStatus.host) },
    { name: 'MYSQL_PORT', desc: 'پورت اتصال (پیش‌فرض: 3306)', set: Boolean(mysqlStatus.port) },
    { name: 'MYSQL_USER', desc: 'نام کاربری دیتابیس', set: mysqlStatus.userSet },
    { name: 'MYSQL_PASSWORD', desc: 'رمز عبور دیتابیس', set: mysqlStatus.passwordSet },
    { name: 'MYSQL_DATABASE', desc: 'نام دیتابیس ساخته‌شده برای bfit club', set: Boolean(mysqlStatus.database) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Database className="h-5 w-5 text-sky-400" />
            اتصال به دیتابیس MySQL
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            اطلاعات اتصال تنها از طریق متغیرهای محیطی سمت سرور خوانده می‌شوند و هرگز در مرورگر نمایش داده نمی‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadSchema}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4 text-sky-400" />}
            دانلود فایل SQL ساخت جداول
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction({ action: 'test_mysql' })}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:opacity-90 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
            تست اتصال به MySQL
          </button>
        </div>
      </div>

      {downloadErr && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          {downloadErr}
        </div>
      )}

      <div
        className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
          mysqlStatus.configured
            ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-100'
            : 'border-amber-500/35 bg-amber-950/20 text-amber-100'
        }`}
      >
        {mysqlStatus.configured ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
        ) : (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
        )}
        <div>
          <div className="font-semibold">
            {mysqlStatus.configured
              ? 'پیکربندی MySQL در سرور شناسایی شد'
              : 'حالت فعلی: ذخیره‌سازی محلی (منتظر تنظیم MySQL)'}
          </div>
          <p className="mt-1 text-xs leading-6 opacity-90">
            {mysqlStatus.configured
              ? `هاست: ${mysqlStatus.host}:${toPersianDigits(mysqlStatus.port)} · دیتابیس: ${mysqlStatus.database}. برای اطمینان از سلامت اتصال، دکمه «تست اتصال به MySQL» را بزنید.`
              : 'پس از افزودن متغیرهای محیطی زیر روی سرور یا هاست، سایت به‌صورت خودکار تمام رزروها، دستگاه‌ها، کاربران، مقالات و تنظیمات را روی MySQL ذخیره می‌کند و جداول را می‌سازد.'}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="mb-3 text-sm font-semibold text-white">
          متغیرهای محیطی مورد نیاز در سرور
        </div>
        <div className="divide-y divide-slate-800/70">
          {envVars.map((v) => (
            <div key={v.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <div className="font-mono font-semibold text-sky-300" dir="ltr">
                  {v.name}
                </div>
                <div className="mt-0.5 text-slate-400">{v.desc}</div>
              </div>
              <span className={v.set ? 'text-emerald-300' : 'text-slate-500'}>
                {v.set ? 'تنظیم شده' : 'تنظیم نشده'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4 text-xs leading-6 text-slate-400">
        فایل SQL قابل دانلود شامل ۸ جدول استاندارد با رمزگذاری UTF8MB4 برای پشتیبانی کامل از زبان فارسی است (دستگاه‌ها، کاربران، رزروها، مقالات، انتقادات و پیشنهادات، لاگ پیامک/ایمیل، تنظیمات سایت و احراز هویت مدیریت).
      </div>
    </div>
  );
}
