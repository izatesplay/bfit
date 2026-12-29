'use client';

import React, { useState } from 'react';
import { Monitor, Gamepad2, Crown, Wrench, Users, Check, Layers } from 'lucide-react';
import type { PublicSlotBookingSummary, Station } from '@/lib/types';
import { formatToman, hasTimeOverlap, toPersianDigits } from '@/lib/jalali';

interface ClubFloor3DProps {
  stations: Station[];
  bookedSlots: PublicSlotBookingSummary[];
  selectedDate: string;
  selectedHour: number;
  accentColor: string;
  is3DEnabled?: boolean;
  selectedStationIds: string[];
  onToggleStation: (station: Station) => void;
  onProceedBooking: () => void;
  onClearSelection: () => void;
}

export default function ClubFloor3D({
  stations,
  bookedSlots,
  selectedDate,
  selectedHour,
  accentColor,
  is3DEnabled = true,
  selectedStationIds,
  onToggleStation,
  onProceedBooking,
  onClearSelection,
}: ClubFloor3DProps) {
  const [hoveredStation, setHoveredStation] = useState<Station | null>(null);
  const [tiltAngle, setTiltAngle] = useState({ x: 15, z: -2.5 });

  const isReservedAtSlot = (stationId: string) =>
    bookedSlots.some(
      (b) =>
        b.stationId === stationId &&
        b.date === selectedDate &&
        b.status !== 'cancelled' &&
        hasTimeOverlap(b.startHour, b.durationHours, selectedHour, 1)
    );

  const pcStations = stations.filter((s) => s.category === 'pc');
  const ps5Stations = stations.filter((s) => s.category === 'ps5');
  const vipStations = stations.filter((s) => s.category === 'vip');

  const selectedStations = stations.filter((s) => selectedStationIds.includes(s.id));
  const selectedHourlyTotal = selectedStations.reduce((sum, s) => sum + s.hourlyPrice, 0);

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!is3DEnabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTiltAngle({
      x: 15 - ny * 8,
      z: -2 + nx * 6,
    });
  };

  const resetStage = () => setTiltAngle({ x: 15, z: -2.5 });

  const renderNode = (station: Station) => {
    const maintenance = station.status !== 'active';
    const reserved = !maintenance && isReservedAtSlot(station.id);
    const isVip = station.category === 'vip';
    const isSelected = selectedStationIds.includes(station.id);

    const bgStyle = isSelected
      ? 'bg-sky-500/25 border-sky-300 text-white ring-2 ring-sky-400/70'
      : maintenance
      ? 'bg-rose-950/65 border-rose-500/35 text-rose-200'
      : reserved
      ? 'bg-amber-950/55 border-amber-400/40 text-amber-100 hover:border-amber-300/75'
      : isVip
      ? 'bg-sky-950/75 border-sky-400/55 text-sky-50 hover:border-sky-300'
      : 'bg-slate-900/90 border-slate-700/80 text-slate-100 hover:border-sky-400/80';

    const statusLabel = isSelected
      ? 'انتخاب‌شده'
      : maintenance
      ? 'در تعمیر'
      : reserved
      ? 'رزروشده'
      : 'آزاد';

    return (
      <button
        key={station.id}
        type="button"
        onMouseEnter={() => setHoveredStation(station)}
        onMouseLeave={() => setHoveredStation(null)}
        onFocus={() => setHoveredStation(station)}
        onClick={() => onToggleStation(station)}
        disabled={maintenance}
        aria-pressed={isSelected}
        className={`group relative flex min-w-0 flex-col items-center justify-between rounded-xl border p-2.5 sm:p-3 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
          is3DEnabled ? 'club-iso-node-3d' : 'club-iso-node'
        } ${bgStyle} ${
          isVip ? 'min-h-[108px] w-full lg:h-full lg:min-h-[168px]' : 'min-h-[78px] sm:min-h-[84px]'
        } ${maintenance ? 'cursor-not-allowed opacity-65' : 'cursor-pointer active:scale-[0.98]'}`}
        style={{
          borderColor: isSelected ? accentColor : undefined,
          boxShadow: isSelected
            ? `0 0 0 1px ${accentColor}88, 0 12px 28px -8px ${accentColor}66`
            : reserved
            ? '0 8px 20px -10px rgba(245, 158, 11, 0.35)'
            : maintenance
            ? 'none'
            : `0 10px 22px -12px ${accentColor}38`,
        }}
      >
        <div className="flex w-full items-center justify-between gap-1">
          <span className="truncate font-[family-name:var(--font-outfit)] text-[11px] font-semibold tracking-wide tabular-nums">
            {station.code}
          </span>
          {isSelected ? (
            <span
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-slate-950"
              style={{ backgroundColor: accentColor }}
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
          ) : maintenance ? (
            <Wrench className="h-3.5 w-3.5 shrink-0 text-rose-300" />
          ) : isVip ? (
            <Crown className="h-4 w-4 shrink-0 text-sky-300" />
          ) : station.category === 'ps5' ? (
            <Gamepad2 className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          ) : (
            <Monitor className="h-3.5 w-3.5 shrink-0 text-sky-300" />
          )}
        </div>

        <div className="my-1 truncate max-w-full text-[11px] sm:text-xs font-medium leading-tight">
          {isVip ? station.name : statusLabel}
        </div>

        <div className="text-[10px] sm:text-[11px] opacity-80 tabular-nums">
          {isVip ? (
            <span className="flex items-center justify-center gap-1">
              <Users className="h-3 w-3 shrink-0" />
              تا {toPersianDigits(station.capacity)} نفر · {statusLabel}
            </span>
          ) : (
            formatToman(station.hourlyPrice).replace(' تومان', '')
          )}
        </div>
      </button>
    );
  };

  const zoneColCount =
    (pcStations.length > 0 ? 1 : 0) +
    (ps5Stations.length > 0 ? 1 : 0) +
    (vipStations.length > 0 ? 1 : 0);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-[#080f1d]/90 p-3.5 sm:p-5 lg:p-6">
      {/* Legend & Multi-select Hint */}
      <div className="mb-4 flex flex-col gap-2.5 text-[11px] sm:text-xs text-slate-400 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex items-center gap-1.5 text-sky-200">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-sky-400/70 bg-sky-500/20" />
            آزاد
          </span>
          <span className="flex items-center gap-1.5 text-white">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: accentColor }}
            />
            انتخاب‌شده برای رزرو
          </span>
          <span className="flex items-center gap-1.5 text-amber-200">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-amber-400/70 bg-amber-500/25" />
            رزروشده در این ساعت
          </span>
          <span className="flex items-center gap-1.5 text-rose-200">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-rose-500/70 bg-rose-500/25" />
            در تعمیر
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
          می‌توانید چند دستگاه را هم‌زمان انتخاب و یکجا رزرو کنید
        </span>
      </div>

      {/* Responsive Floor Stage: Crisp 2D on mobile/tablet, subtle non-clipping 3D on desktop */}
      <div
        className={`${
          is3DEnabled ? 'lg:perspective-stage lg:py-8' : 'py-2'
        } relative w-full py-2`}
        onMouseMove={handleStageMove}
        onMouseLeave={resetStage}
      >
        <div
          className={`${
            is3DEnabled ? 'club-iso-stage-3d' : 'club-iso-stage'
          } relative mx-auto grid w-full grid-cols-1 gap-4 rounded-2xl border border-slate-700/50 bg-slate-950/75 p-3.5 transition-transform duration-300 ease-out sm:gap-5 sm:p-5 ${
            zoneColCount === 1 ? 'lg:grid-cols-1 max-w-2xl' : 'lg:grid-cols-12'
          }`}
          style={
            {
              '--iso-rx': `${tiltAngle.x.toFixed(1)}deg`,
              '--iso-rz': `${tiltAngle.z.toFixed(1)}deg`,
              boxShadow: is3DEnabled
                ? `0 28px 60px -24px rgba(0,0,0,0.8), 0 0 48px -28px ${accentColor}55`
                : '0 16px 36px -20px rgba(0,0,0,0.65)',
            } as React.CSSProperties
          }
        >
          {/* Signature bfit club diagonal diamond LED lattice backdrop */}
          <div
            aria-hidden="true"
            className="bfit-diamond-pattern pointer-events-none absolute inset-0 rounded-2xl opacity-55"
          />
          <div
            aria-hidden="true"
            className="bfit-pillar-strip pointer-events-none absolute top-5 right-0 bottom-5 hidden w-[2px] rounded-full opacity-75 lg:block"
          />
          <div
            aria-hidden="true"
            className="bfit-pillar-strip pointer-events-none absolute top-5 bottom-5 left-0 hidden w-[2px] rounded-full opacity-75 lg:block"
          />

          {/* PC Zone */}
          {pcStations.length > 0 && (
            <div className={`relative min-w-0 ${zoneColCount === 1 ? '' : 'lg:col-span-5'}`}>
              <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-semibold">زون سیستم‌های کامپیوتر</span>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {toPersianDigits(pcStations.length)} دستگاه
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-2 sm:gap-2.5">
                {pcStations.map(renderNode)}
              </div>
            </div>
          )}

          {/* PS5 Zone */}
          {ps5Stations.length > 0 && (
            <div className={`relative min-w-0 ${zoneColCount === 1 ? '' : 'lg:col-span-4'}`}>
              <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-semibold">
                  لانج کنسول‌های <bdi dir="ltr">PS5</bdi>
                </span>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {toPersianDigits(ps5Stations.length)} کنسول
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                {ps5Stations.map(renderNode)}
              </div>
            </div>
          )}

          {/* VIP Suite */}
          {vipStations.length > 0 && (
            <div
              className={`relative flex min-w-0 flex-col ${
                zoneColCount === 1 ? '' : 'lg:col-span-3'
              }`}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-slate-300">
                <span className="font-semibold">
                  سوئیت اختصاصی <bdi dir="ltr">VIP</bdi>
                </span>
                <span className="text-slate-400 tabular-nums shrink-0">
                  {toPersianDigits(vipStations.length)} اتاق
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2.5">
                {vipStations.map(renderNode)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inline Selection Action Strip inside the floor card */}
      {selectedStations.length > 0 && (
        <div
          className="mt-3 flex flex-col gap-3 rounded-xl border bg-slate-950/90 p-3.5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: `${accentColor}66` }}
        >
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white">
              {toPersianDigits(selectedStations.length)} دستگاه انتخاب‌شده ·{' '}
              <span className="tabular-nums" style={{ color: accentColor }}>
                {formatToman(selectedHourlyTotal)} / ساعت
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {selectedStations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onToggleStation(st)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-[family-name:var(--font-outfit)] text-[11px] text-slate-200 hover:border-rose-400/60 hover:text-rose-200"
                >
                  {st.code}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 whitespace-nowrap"
            >
              پاک کردن
            </button>
            <button
              type="button"
              onClick={onProceedBooking}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-90 whitespace-nowrap"
              style={{ backgroundColor: accentColor }}
            >
              {selectedStations.length > 1
                ? `رزرو هم‌زمان ${toPersianDigits(selectedStations.length)} دستگاه`
                : 'ادامه و ثبت رزرو'}
            </button>
          </div>
        </div>
      )}

      {/* Clean hovered station readout bar */}
      <div className="mt-3 flex min-h-[42px] flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs sm:text-sm">
        {hoveredStation ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-slate-200">
              <span
                className="font-[family-name:var(--font-outfit)] font-semibold"
                style={{ color: accentColor }}
              >
                {hoveredStation.code}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium">{hoveredStation.name}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="text-xs text-slate-400">{hoveredStation.specs}</span>
            </div>
            <div className="text-xs font-semibold tabular-nums" style={{ color: accentColor }}>
              {formatToman(hoveredStation.hourlyPrice)} / ساعت
            </div>
          </>
        ) : (
          <div className="text-xs text-slate-400">
            روی هر دستگاه کلیک کنید تا به لیست رزرو اضافه شود؛ امکان انتخاب هم‌زمان{' '}
            <bdi dir="ltr">PC</bdi>، <bdi dir="ltr">PS5</bdi> و اتاق{' '}
            <bdi dir="ltr">VIP</bdi> وجود دارد.
          </div>
        )}
      </div>
    </div>
  );
}
