'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Box, Calendar, Check, Clock, LayoutGrid, Plus, Wrench } from 'lucide-react';
import type { StationCategory } from '@/lib/types';
import {
  CATEGORY_LABELS,
  formatHourLabel,
  formatToman,
  generateUpcomingDates,
  toPersianDigits,
} from '@/lib/jalali';
import { useBfitSite } from '../BfitSiteProvider';
import ClubFloor3D from '../ClubFloor3D';
import TiltCard3D from '../TiltCard3D';

function parseZoneParam(raw: string | null): 'all' | StationCategory {
  if (raw === 'pc' || raw === 'ps5' || raw === 'vip') return raw;
  return 'all';
}

export default function BookingPageView() {
  const searchParams = useSearchParams();
  const initialZone = parseZoneParam(searchParams.get('zone'));

  const {
    state,
    activeTheme,
    activeEffects3D,
    accent,
    sectionBg,
    selectedDate,
    setSelectedDate,
    selectedHour,
    setSelectedHour,
    isReservedAt,
    selectedStationIds,
    toggleStationSelection,
    clearSelectedStations,
    openBookingWithStations,
  } = useBfitSite();

  const [categoryFilter, setCategoryFilter] = useState<'all' | StationCategory>(initialZone);
  const [viewMode, setViewMode] = useState<'3d' | 'cards'>('3d');

  const upcomingDates = useMemo(
    () => generateUpcomingDates(7, state.serverDate),
    [state.serverDate]
  );

  const hoursList = useMemo(() => {
    const arr: number[] = [];
    for (let h = state.schedule.openHour; h < state.schedule.closeHour; h++) {
      arr.push(h);
    }
    return arr;
  }, [state.schedule.openHour, state.schedule.closeHour]);

  const filteredStations = useMemo(
    () =>
      categoryFilter === 'all'
        ? state.stations
        : state.stations.filter((s) => s.category === categoryFilter),
    [state.stations, categoryFilter]
  );

  return (
    <>
      <section
        className="bfit-led-divider border-b border-slate-800/60 py-10 sm:py-14"
        style={{ backgroundColor: sectionBg(activeTheme.availabilityBg, 0.76) }}
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                وضعیت زنده سالن و رزرو دستگاه‌ها
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                تاریخ شمسی و ساعت مورد نظر را انتخاب کنید تا دقیقاً ببینید کدام سیستم‌ها آزاد یا
                رزروشده هستند. می‌توانید چند دستگاه را هم‌زمان در یک رزرو ثبت کنید.
              </p>
            </div>

            <div className="inline-flex self-start rounded-lg border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === '3d' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                {activeEffects3D.floorMap3D ? 'نمای ۳بعدی سالن' : 'نقشه سالن'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'cards' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                کارت‌های دستگاه
              </button>
            </div>
          </div>

          {/* Date & Hour Selectors */}
          <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-800/80 bg-slate-950/50 p-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-400">
                <Calendar className="h-3.5 w-3.5" style={{ color: accent }} />
                تاریخ شمسی
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {upcomingDates.map((d) => {
                  const active = selectedDate === d.iso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={`flex min-w-[76px] flex-col items-center rounded-lg border px-2.5 py-2 text-xs transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-sky-400 bg-sky-500/15 font-semibold text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{d.weekday}</span>
                      <span className="mt-0.5 text-[11px] opacity-80 tabular-nums">
                        {d.jalaliShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" style={{ color: accent }} />
                ساعت بررسی ظرفیت
              </div>
              <select
                value={selectedHour}
                onChange={(e) => setSelectedHour(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white tabular-nums focus:border-sky-400 focus:outline-none"
              >
                {hoursList.map((h) => (
                  <option key={h} value={h}>
                    ساعت {formatHourLabel(h)}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <div className="mb-2 text-xs text-slate-400">فیلتر بخش</div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | StationCategory)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="all">همه بخش‌ها</option>
                <option value="pc">فقط PC</option>
                <option value="ps5">فقط PS5</option>
                <option value="vip">فقط VIP</option>
              </select>
            </div>
          </div>

          {viewMode === '3d' && (
            <div className="mt-6">
              <ClubFloor3D
                stations={filteredStations}
                bookedSlots={state.bookedSlots}
                selectedDate={selectedDate}
                selectedHour={selectedHour}
                accentColor={accent}
                is3DEnabled={activeEffects3D.floorMap3D}
                selectedStationIds={selectedStationIds}
                onToggleStation={toggleStationSelection}
                onProceedBooking={() => openBookingWithStations()}
                onClearSelection={clearSelectedStations}
              />
            </div>
          )}
        </div>
      </section>

      {/* Station Cards Section */}
      <section
        className="py-12 sm:py-16"
        style={{ backgroundColor: sectionBg(activeTheme.bookingBg, 0.65) }}
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">انتخاب مستقیم دستگاه</h2>
              <p className="mt-1.5 text-sm text-slate-400">
                برای رزرو سریع، روی کارت هر سیستم <bdi dir="ltr">PC</bdi>، کنسول{' '}
                <bdi dir="ltr">PS5</bdi> یا اتاق <bdi dir="ltr">VIP</bdi> کلیک کنید.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1">
              {(['all', 'pc', 'ps5', 'vip'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'all' ? 'همه' : CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredStations.map((station) => {
              const maintenance = station.status !== 'active';
              const reserved = !maintenance && isReservedAt(station.id);
              const isVip = station.category === 'vip';
              const isSelected = selectedStationIds.includes(station.id);
              return (
                <TiltCard3D
                  key={station.id}
                  enabled={activeEffects3D.stationCards3D}
                  maxTilt={7}
                  glowColor={`${accent}28`}
                  className={`flex h-full flex-col rounded-2xl border bg-slate-950/65 ${
                    isSelected
                      ? 'ring-2 ring-sky-400/60'
                      : isVip
                      ? 'border-sky-400/50 sm:col-span-2'
                      : 'border-slate-800/90'
                  } ${isVip ? 'sm:col-span-2' : ''}`}
                >
                  <div className={`relative w-full overflow-hidden bg-slate-900 ${isVip ? 'h-48' : 'h-36'}`}>
                    <img
                      src={station.image}
                      alt={station.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                    {!maintenance && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStationSelection(station);
                        }}
                        aria-pressed={isSelected}
                        className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                          isSelected
                            ? 'border-sky-300 text-slate-950'
                            : 'border-slate-600/80 bg-slate-950/80 text-slate-200 hover:border-sky-400'
                        }`}
                        style={isSelected ? { backgroundColor: accent } : undefined}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3 w-3 stroke-[3]" /> انتخاب‌شده
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" /> انتخاب
                          </>
                        )}
                      </button>
                    )}
                    <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-xs">
                      <span className="font-[family-name:var(--font-outfit)] font-semibold text-white">
                        {station.code}
                      </span>
                      <span
                        className={
                          maintenance
                            ? 'text-rose-300'
                            : reserved
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }
                      >
                        {maintenance ? 'در حال تعمیر' : reserved ? 'رزروشده در این ساعت' : 'آزاد'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="text-xs text-slate-400">
                        {CATEGORY_LABELS[station.category]} · {station.zoneLabel}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-white">{station.name}</h3>
                      <p className="mt-1.5 text-xs leading-6 text-slate-400">{station.specs}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                      <div className="text-xs font-semibold text-slate-200 tabular-nums">
                        {formatToman(station.hourlyPrice)}
                        <span className="font-normal text-slate-500"> / ساعت</span>
                      </div>
                      <button
                        type="button"
                        disabled={maintenance}
                        onClick={() => openBookingWithStations(station)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-opacity whitespace-nowrap shrink-0 ${
                          maintenance
                            ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                            : reserved
                            ? 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                            : 'text-slate-950 hover:opacity-90'
                        }`}
                        style={!maintenance && !reserved ? { backgroundColor: accent } : undefined}
                      >
                        {maintenance ? (
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="h-3.5 w-3.5" /> تعمیر
                          </span>
                        ) : reserved ? (
                          'سانس دیگر'
                        ) : selectedStationIds.length > 0 && !isSelected ? (
                          'رزرو با منتخب‌ها'
                        ) : selectedStationIds.length > 1 && isSelected ? (
                          `تکمیل (${toPersianDigits(selectedStationIds.length)})`
                        ) : (
                          'رزرو کنید'
                        )}
                      </button>
                    </div>
                  </div>
                </TiltCard3D>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
