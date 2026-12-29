'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  User,
  LayoutGrid,
  Monitor,
  Gamepad2,
  Crown,
  CalendarClock,
  Newspaper,
  Info,
  MessageSquare,
  Phone,
} from 'lucide-react';
import { formatToman, toPersianDigits } from '@/lib/jalali';
import { useBfitSite } from '../BfitSiteProvider';
import TiltCard3D from '../TiltCard3D';

export default function HomePageView() {
  const {
    state,
    activeTheme,
    activeEffects3D,
    accent,
    bg3DOn,
    sectionBg,
    availability,
    customerUser,
    openCustomerModal,
  } = useBfitSite();

  const sections = [
    {
      href: '/booking',
      title: 'ظرفیت زنده و رزرو سانس',
      desc: 'نقشه سالن، انتخاب هم‌زمان چند سیستم و رزرو سریع با تاریخ شمسی.',
      icon: CalendarClock,
      meta: `${toPersianDigits(availability.all.free)} دستگاه اکنون آزاد`,
    },
    {
      href: '/magazine',
      title: 'مجله و اخبار گیمینگ',
      desc: 'تورنمنت‌های هفتگی، آموزش‌های حرفه‌ای و تازه‌ترین خبرهای باشگاه.',
      icon: Newspaper,
      meta: `${toPersianDigits(state.articles.length)} مطلب منتشرشده`,
    },
    {
      href: '/about',
      title: 'درباره bfit club',
      desc: 'آشنایی با سخت‌افزار سیستم‌ها، فضای سالن و اتاق اختصاصی VIP.',
      icon: Info,
      meta: `${toPersianDigits(availability.all.total)} دستگاه فعال`,
    },
    {
      href: '/feedback',
      title: 'انتقادات و پیشنهادات',
      desc: 'ارسال نظر، گزارش وضعیت دسته‌ها و پیشنهاد برگزاری تورنمنت.',
      icon: MessageSquare,
      meta: 'ارتباط مستقیم با مدیریت',
    },
    {
      href: '/contact',
      title: 'تماس با ما و آدرس',
      desc: 'شماره تماس، ایمیل، شبکه‌های اجتماعی و ساعات کاری باشگاه.',
      icon: Phone,
      meta: 'پاسخ‌گویی همه‌روزه',
    },
  ];

  const featuredArticles = state.articles.slice(0, 3);

  return (
    <>
      {/* Hero Section */}
      <section
        className="bfit-led-divider relative overflow-hidden border-b border-slate-800/60"
        style={{ backgroundColor: bg3DOn ? 'transparent' : activeTheme.heroBg }}
      >
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center lg:col-span-6"
          >
            {state.schedule.announcement && (
              <p className="mb-4 text-xs text-slate-300">{state.schedule.announcement}</p>
            )}
            <h1 className="max-w-xl text-balance text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              کلاب مدرن گیمینگ{' '}
              <span className="font-[family-name:var(--font-outfit)]" style={{ color: accent }}>
                bfit club
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-8 text-slate-300">
              {state.clubInfo.tagline}. ظرفیت لحظه‌ای{' '}
              <bdi className="tabular-nums">{toPersianDigits(availability.pc.total)}</bdi>{' '}
              سیستم <bdi dir="ltr">PC</bdi>،{' '}
              <bdi className="tabular-nums">{toPersianDigits(availability.ps5.total)}</bdi>{' '}
              کنسول <bdi dir="ltr">PS5</bdi> و{' '}
              <bdi className="tabular-nums">{toPersianDigits(availability.vip.total)}</bdi>{' '}
              اتاق اختصاصی <bdi dir="ltr">VIP</bdi> را ببینید و سانس دلخواهتان را با تاریخ شمسی
              آنلاین رزرو کنید.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/booking"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-slate-950 transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                style={{ backgroundColor: accent }}
              >
                رزرو سریع سانس
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={openCustomerModal}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
              >
                <User className="h-4 w-4" />
                {customerUser ? customerUser.name : 'حساب مشتری (اختیاری)'}
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span>{state.clubInfo.workingHoursText}</span>
              <span aria-hidden="true">·</span>
              <span>پرداخت حضوری در باشگاه</span>
            </div>
          </motion.div>

          {/* 3D Tilt Hero Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <TiltCard3D
              enabled={activeEffects3D.heroTilt3D}
              maxTilt={6}
              glowColor={`${accent}33`}
              className="h-full min-h-[280px] rounded-2xl border border-slate-800/80 bg-slate-950 lg:min-h-[390px]"
            >
              <img
                src="/images/hero_bfit_arena.jpg"
                alt="فضای داخلی مدرن و تاریک گیم‌نت bfit club با نورپردازی آبی ملایم"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 right-5 left-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-300">ظرفیت کل مجموعه</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold text-white sm:text-lg tabular-nums">
                    <span>
                      {toPersianDigits(availability.pc.total)} سیستم <bdi dir="ltr">PC</bdi>
                    </span>
                    <span aria-hidden="true" className="text-slate-500">
                      ·
                    </span>
                    <span>
                      {toPersianDigits(availability.ps5.total)} کنسول <bdi dir="ltr">PS5</bdi>
                    </span>
                    <span aria-hidden="true" className="text-slate-500">
                      ·
                    </span>
                    <span>
                      {toPersianDigits(availability.vip.total)} اتاق <bdi dir="ltr">VIP</bdi>
                    </span>
                  </div>
                </div>
                <div className="text-xs font-medium text-sky-200 tabular-nums">
                  {toPersianDigits(availability.all.free)} دستگاه اکنون آزاد است
                </div>
              </div>
            </TiltCard3D>
          </motion.div>
        </div>

        {/* Full-width 4-Column Live Availability KPI Strip */}
        <div className="bfit-diamond-pattern border-t border-slate-800/70 bg-slate-950/65">
          <div className="mx-auto grid max-w-[1280px] grid-cols-2 divide-y divide-slate-800/70 sm:grid-cols-4 sm:divide-y-0 sm:divide-x sm:divide-x-reverse">
            {[
              {
                key: 'all',
                label: 'کل دستگاه‌ها',
                icon: LayoutGrid,
                stats: availability.all,
                totalText: `مجموع ${toPersianDigits(availability.all.total)} دستگاه`,
                note: 'سالن اصلی و VIP',
              },
              {
                key: 'pc',
                label: (
                  <>
                    سیستم‌های <bdi dir="ltr">PC</bdi>
                  </>
                ),
                icon: Monitor,
                stats: availability.pc,
                totalText: `از ${toPersianDigits(availability.pc.total)} سیستم`,
                note: `ساعتی ${formatToman(state.paymentSummary.baseHourlyPrices.pc)}`,
              },
              {
                key: 'ps5',
                label: (
                  <>
                    کنسول‌های <bdi dir="ltr">PS5</bdi>
                  </>
                ),
                icon: Gamepad2,
                stats: availability.ps5,
                totalText: `از ${toPersianDigits(availability.ps5.total)} کنسول`,
                note: `ساعتی ${formatToman(state.paymentSummary.baseHourlyPrices.ps5)}`,
              },
              {
                key: 'vip',
                label: (
                  <>
                    اتاق <bdi dir="ltr">VIP</bdi> اختصاصی
                  </>
                ),
                icon: Crown,
                stats: availability.vip,
                totalText:
                  availability.vip.total === 1
                    ? '۱ اتاق اختصاصی'
                    : `از ${toPersianDigits(availability.vip.total)} اتاق`,
                note: `ساعتی ${formatToman(state.paymentSummary.baseHourlyPrices.vip)}`,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  href={`/booking${item.key !== 'all' ? `?zone=${item.key}` : ''}`}
                  className="p-5 transition-colors hover:bg-slate-900/50 sm:px-6"
                >
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{item.label}</span>
                    <Icon className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span
                      className="text-2xl font-bold tabular-nums"
                      style={{ color: item.stats.free > 0 ? accent : '#f59e0b' }}
                    >
                      {toPersianDigits(item.stats.free)}
                    </span>
                    <span className="text-xs text-slate-300">آزاد</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-sm font-medium text-amber-300 tabular-nums">
                      {toPersianDigits(item.stats.reserved)} رزروشده
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    {item.totalText} · {item.note}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dedicated Pages Directory */}
      <section
        className="bfit-led-divider border-b border-slate-800/60 py-14 sm:py-20"
        style={{ backgroundColor: sectionBg(activeTheme.availabilityBg, 0.72) }}
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white sm:text-3xl">بخش‌های مجموعه</h2>
              <p className="mt-2 text-sm text-slate-400">
                هر بخش دارای صفحه مستقل است؛ بخش مورد نظرتان را انتخاب کنید.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((sec) => {
              const Icon = sec.icon;
              return (
                <Link
                  key={sec.href}
                  href={sec.href}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-950/65 p-5 transition-colors hover:border-slate-600"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] opacity-60 transition-opacity group-hover:opacity-100"
                    style={{ backgroundColor: accent }}
                  />
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90"
                        style={{ color: accent }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowLeft className="h-4 w-4 text-slate-500 transition-transform group-hover:-translate-x-1 group-hover:text-white" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-white">{sec.title}</h3>
                    <p className="mt-1.5 text-xs leading-6 text-slate-400">{sec.desc}</p>
                  </div>
                  <div className="mt-4 text-[11px] font-medium" style={{ color: accent }}>
                    {sec.meta}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Latest Magazine Preview */}
      {featuredArticles.length > 0 && (
        <section
          className="py-14 sm:py-16"
          style={{ backgroundColor: sectionBg(activeTheme.magazineBg, 0.72) }}
        >
          <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">تازه‌ترین مطالب مجله گیمینگ</h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  مروری کوتاه بر آخرین اخبار، تورنمنت‌ها و آموزش‌های <bdi dir="ltr">bfit club</bdi>
                </p>
              </div>
              <Link
                href="/magazine"
                className="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
                style={{ color: accent }}
              >
                مشاهده همه مطالب
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {featuredArticles.map((art) => (
                <Link
                  key={art.id}
                  href="/magazine"
                  className="group overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-950/65 transition-colors hover:border-slate-600"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                    <img
                      src={art.image}
                      alt={art.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span style={{ color: accent }}>{art.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{art.jalaliDate}</span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-sm font-semibold leading-6 text-white">
                      {art.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
