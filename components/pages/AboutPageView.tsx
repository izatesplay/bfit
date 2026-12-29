'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Monitor, Gamepad2, Crown } from 'lucide-react';
import { formatToman, toPersianDigits } from '@/lib/jalali';
import { useBfitSite } from '../BfitSiteProvider';

export default function AboutPageView() {
  const { state, activeTheme, accent, sectionBg, availability } = useBfitSite();

  return (
    <section
      className="min-h-[65vh] py-12 sm:py-16"
      style={{ backgroundColor: sectionBg(activeTheme.aboutBg, 0.72) }}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              درباره <span className="font-[family-name:var(--font-outfit)]">bfit club</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">
              {state.clubInfo.aboutText}
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/65 p-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-[2px]"
                  style={{ backgroundColor: accent }}
                />
                <Monitor className="h-5 w-5 text-slate-400" />
                <div className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {toPersianDigits(availability.pc.total)}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  سیستم <bdi dir="ltr">PC</bdi> حرفه‌ای
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  ساعتی {formatToman(state.paymentSummary.baseHourlyPrices.pc)}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/65 p-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-l from-cyan-400 to-blue-500"
                />
                <Gamepad2 className="h-5 w-5 text-slate-400" />
                <div className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {toPersianDigits(availability.ps5.total)}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  کنسول <bdi dir="ltr">PS5</bdi> مستقل
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  ساعتی {formatToman(state.paymentSummary.baseHourlyPrices.ps5)}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950/65 p-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-l from-rose-500 via-purple-500 to-sky-400"
                />
                <Crown className="h-5 w-5 text-slate-400" />
                <div className="mt-3 text-3xl font-bold text-white tabular-nums">
                  {toPersianDigits(availability.vip.total)}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  اتاق <bdi dir="ltr">VIP</bdi> اختصاصی
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  ساعتی {formatToman(state.paymentSummary.baseHourlyPrices.vip)}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/booking"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90"
                style={{ backgroundColor: accent }}
              >
                مشاهده ظرفیت و رزرو
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white"
              >
                راه‌های تماس با ما
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/70">
              <img
                src="/images/zone_vip_room.jpg"
                alt="اتاق VIP اختصاصی گیم‌نت bfit club"
                referrerPolicy="no-referrer"
                className="h-72 w-full object-cover"
              />
              <div className="p-5">
                <h2 className="text-base font-semibold text-white">استاندارد محیط و تجهیزات</h2>
                <ul className="mt-3 space-y-2 text-xs leading-6 text-slate-300">
                  <li>· نورپردازی مدرن با سقف لوزی‌شکل LED و ستون‌های نوری</li>
                  <li>· سیستم‌های مجهز به کارت گرافیک سری RTX 40 و مانیتورهای با نرخ نوسازی بالا</li>
                  <li>· جایگاه‌های مستقل PS5 با نمایشگر 4K OLED و دسته‌های DualSense</li>
                  <li>· اتاق VIP عایق صوتی مناسب دورهمی‌های دوستانه تا ۶ نفر</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
