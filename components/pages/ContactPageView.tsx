'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, MessageSquare, ArrowLeft } from 'lucide-react';
import { useBfitSite } from '../BfitSiteProvider';

export default function ContactPageView() {
  const { state, activeTheme, accent, sectionBg } = useBfitSite();

  return (
    <section
      className="min-h-[65vh] py-12 sm:py-16"
      style={{ backgroundColor: sectionBg(activeTheme.aboutBg, 0.72) }}
    >
      <div className="mx-auto max-w-[1000px] px-5 sm:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">تماس با ما</h1>
          <p className="mt-2 text-sm text-slate-400">
            برای هماهنگی تورنمنت، رزرو گروهی یا سوالات خود از طریق راه‌های زیر با باشگاه{' '}
            <bdi dir="ltr">bfit club</bdi> در ارتباط باشید.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/65 p-6 md:col-span-7">
            <h2 className="text-lg font-semibold text-white">اطلاعات ارتباطی باشگاه</h2>
            <div className="mt-5 space-y-5 text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                <div>
                  <div className="text-xs text-slate-500">آدرس</div>
                  <div className="mt-0.5 leading-7">{state.clubInfo.address}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                <div>
                  <div className="text-xs text-slate-500">شماره تماس</div>
                  <div dir="ltr" className="mt-0.5 text-right tabular-nums">
                    {state.clubInfo.phone}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                <div>
                  <div className="text-xs text-slate-500">ایمیل</div>
                  <div dir="ltr" className="mt-0.5 text-right">
                    {state.clubInfo.email}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                <div>
                  <div className="text-xs text-slate-500">ساعات کاری</div>
                  <div className="mt-0.5">{state.clubInfo.workingHoursText}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                <span>
                  اینستاگرام: <bdi dir="ltr">{state.clubInfo.instagram}</bdi>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  تلگرام: <bdi dir="ltr">{state.clubInfo.telegram}</bdi>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 md:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/65 p-6">
              <MessageSquare className="h-6 w-6" style={{ color: accent }} />
              <h2 className="mt-3 text-base font-semibold text-white">انتقادات و پیشنهادات</h2>
              <p className="mt-1.5 text-xs leading-6 text-slate-400">
                اگر پیشنهادی برای بهبود سالن یا گزارش فنی درباره سیستم‌ها دارید، پیامتان مستقیماً
                در پنل مدیریت ثبت می‌شود.
              </p>
              <Link
                href="/feedback"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-80"
                style={{ color: accent }}
              >
                رفتن به صفحه پیشنهادات
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950/65 p-6">
              <h2 className="text-base font-semibold text-white">رزرو آنلاین سانس</h2>
              <p className="mt-1.5 text-xs leading-6 text-slate-400">
                قبل از مراجعه حضوری می‌توانید ظرفیت لحظه‌ای سیستم‌ها و اتاق VIP را بررسی و رزرو
                کنید.
              </p>
              <Link
                href="/booking"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90"
                style={{ backgroundColor: accent }}
              >
                مشاهده ظرفیت و رزرو
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
