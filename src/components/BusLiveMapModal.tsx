import React, { useEffect, useMemo, useState } from 'react';
import {
  BUS_ROUTE_TYPE_META,
  computeLiveBusTelemetry,
  getNextDepartureInfo,
  type RahatBusLine,
} from '../data/rahatBusesData';

export interface BusLiveMapViewProps {
  bus: RahatBusLine;
  onClose?: () => void;
  embedded?: boolean;
}

export const BusLiveMapView: React.FC<BusLiveMapViewProps> = ({
  bus,
  onClose,
  embedded = false,
}) => {
  const [tick, setTick] = useState<number>(0);
  const [selectedStopIdx, setSelectedStopIdx] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((prev) => (prev + 1) % 60);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const now = useMemo(() => new Date(), [tick]);
  const meta = BUS_ROUTE_TYPE_META[bus.routeType];
  const dep = useMemo(() => getNextDepartureInfo(bus, now), [bus, now]);
  const telemetry = useMemo(
    () => computeLiveBusTelemetry(bus, now, tick * 0.25),
    [bus, now, tick]
  );

  // Project GPS lat/lng onto a clean 640x300 SVG route map canvas
  const mapGeometry = useMemo(() => {
    const pts = telemetry.stationArrivalTimes;
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(0.004, maxLat - minLat);
    const lngSpan = Math.max(0.004, maxLng - minLng);

    const padX = 68;
    const padY = 54;
    const width = 640;
    const height = 290;

    const project = (lat: number, lng: number) => {
      const nx = (lng - minLng) / lngSpan;
      const ny = 1 - (lat - minLat) / latSpan;
      return {
        x: Math.round(padX + nx * (width - padX * 2)),
        y: Math.round(padY + ny * (height - padY * 2)),
      };
    };

    const projectedStops = pts.map((st, idx) => ({
      ...st,
      index: idx,
      ...project(st.lat, st.lng),
    }));

    const busPos = project(telemetry.currentLat, telemetry.currentLng);

    // Build smooth SVG polyline path
    const polylinePoints = projectedStops.map((p) => `${p.x},${p.y}`).join(' ');

    return {
      width,
      height,
      projectedStops,
      busPos,
      polylinePoints,
    };
  }, [telemetry]);

  const focusedStop =
    selectedStopIdx !== null
      ? mapGeometry.projectedStops[selectedStopIdx]
      : mapGeometry.projectedStops.find((s) => s.isNext) ||
        mapGeometry.projectedStops[0];

  const googleMapsRouteUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    bus.fromStation + ' رهط'
  )}&destination=${encodeURIComponent(bus.toStation)}&travelmode=transit`;

  return (
    <div
      dir="rtl"
      className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-[#ECC94B] shadow-lg overflow-hidden"
    >
      {/* Top Yellow & Dark Slate Live Bus Header */}
      <div className="bg-gradient-to-l from-[#1E293B] via-slate-900 to-[#1E293B] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#ECC94B]">
        <div className="flex items-center gap-3.5">
          {/* Oversized Yellow Bus Number Badge */}
          <div
            style={{ background: meta.shieldBg, color: meta.shieldText }}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex flex-col items-center justify-center shadow-md border-2 border-white/30 shrink-0"
          >
            <span className="text-[10px] font-black leading-none">
              رقم الحافلة
            </span>
            <span className="text-3xl sm:text-4xl font-black tabular-nums leading-none mt-1">
              {bus.lineNumber}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-[#ECC94B] text-slate-950 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping" />
                <span>تتبع مباشر على الخريطة</span>
              </span>
              <span className="text-[11px] font-bold text-slate-300 bg-white/10 px-2.5 py-0.5 rounded-full">
                {bus.operator} • {telemetry.vehicleCode}
              </span>
            </div>

            <h3 className="text-base sm:text-xl font-black text-white">
              {bus.title}
            </h3>

            <p className="text-xs text-[#ECC94B] font-extrabold">
              {bus.fromStation} ⬅ {bus.toStation}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={googleMapsRouteUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#ECC94B] hover:bg-[#FACC15] text-slate-950 text-xs font-black transition shadow-xs"
          >
            فتح في خرائط جوجل ↗
          </a>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black transition"
            >
              {embedded ? 'إغلاق الخريطة ✕' : 'رجوع ✕'}
            </button>
          )}
        </div>
      </div>

      {/* Live Telemetry Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 bg-[#FEF9C3]/60 dark:bg-slate-800/80 border-b border-[#FDE68A] dark:border-slate-700">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-[#ECC94B]/60">
          <div className="text-[11px] font-bold text-slate-500">
            المحطة القادمة للباص
          </div>
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5 truncate">
            📍 {telemetry.nextStopName}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-[#ECC94B]/60">
          <div className="text-[11px] font-bold text-slate-500">
            موعد الوصول المتوقع
          </div>
          <div className="text-xs sm:text-sm font-black text-amber-700 dark:text-[#ECC94B] mt-0.5 tabular-nums">
            ⏱️ خلال {telemetry.etaMinutesToNextStop} دقيقة ({focusedStop?.arrivalTime})
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-[#ECC94B]/60">
          <div className="text-[11px] font-bold text-slate-500">
            ساعات العمل والتردد
          </div>
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
            🕒 {bus.firstBus} - {bus.lastBus} (كل {bus.frequencyMinutes} د)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-[#ECC94B]/60">
          <div className="text-[11px] font-bold text-slate-500">
            التعرفة والمدة الكاملة
          </div>
          <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5">
            💳 {bus.priceILS} • ~{bus.durationMinutes} دقيقة
          </div>
        </div>
      </div>

      {/* Interactive Live Radar Map Canvas */}
      <div className="relative bg-[#F8FAFC] dark:bg-slate-950 p-3 sm:p-5">
        <div className="relative rounded-2xl overflow-hidden border-2 border-[#ECC94B]/70 bg-white dark:bg-slate-900 shadow-inner">
          <svg
            viewBox={`0 0 ${mapGeometry.width} ${mapGeometry.height}`}
            className="w-full h-[250px] sm:h-[310px] block select-none"
          >
            <defs>
              <pattern
                id="rahatMapGrid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 32 0 L 0 0 0 32"
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="1"
                />
              </pattern>
              <linearGradient id="rahatBusRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="50%" stopColor="#ECC94B" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>

            {/* Map Grid Background */}
            <rect
              width={mapGeometry.width}
              height={mapGeometry.height}
              fill="url(#rahatMapGrid)"
            />

            {/* Decorative Rahat City Roads */}
            <path
              d="M 20 150 Q 220 110, 420 165 T 620 130"
              fill="none"
              stroke="rgba(203, 213, 225, 0.45)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M 140 20 L 260 270"
              fill="none"
              stroke="rgba(203, 213, 225, 0.35)"
              strokeWidth="8"
              strokeLinecap="round"
            />

            {/* Route Base Shadow Line */}
            <polyline
              points={mapGeometry.polylinePoints}
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Active Yellow/Dark Route Line */}
            <polyline
              points={mapGeometry.polylinePoints}
              fill="none"
              stroke="url(#rahatBusRouteGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Station Nodes */}
            {mapGeometry.projectedStops.map((st) => {
              const isSelected = focusedStop?.index === st.index;
              return (
                <g
                  key={st.name + st.index}
                  className="cursor-pointer"
                  onClick={() => setSelectedStopIdx(st.index)}
                >
                  {st.isNext && (
                    <circle
                      cx={st.x}
                      cy={st.y}
                      r="16"
                      fill="rgba(236, 201, 75, 0.35)"
                    >
                      <animate
                        attributeName="r"
                        from="10"
                        to="22"
                        dur="1.6s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        from="0.85"
                        to="0"
                        dur="1.6s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}

                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={isSelected ? 11 : 8.5}
                    fill={
                      st.passed
                        ? '#94A3B8'
                        : st.isNext
                        ? '#ECC94B'
                        : '#1E293B'
                    }
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />

                  <text
                    x={st.x}
                    y={st.y + 3.5}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="900"
                    fill={st.isNext ? '#0F172A' : '#FFFFFF'}
                  >
                    {st.index + 1}
                  </text>

                  {/* Station Label Pill */}
                  <g
                    transform={`translate(${st.x}, ${
                      st.index % 2 === 0 ? st.y - 24 : st.y + 22
                    })`}
                  >
                    <rect
                      x="-54"
                      y="-11"
                      width="108"
                      height="18"
                      rx="6"
                      fill={isSelected ? '#1E293B' : 'rgba(255,255,255,0.94)'}
                      stroke={isSelected ? '#ECC94B' : '#CBD5E1'}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="1"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="800"
                      fill={isSelected ? '#ECC94B' : '#0F172A'}
                    >
                      {st.name.length > 18 ? st.name.slice(0, 17) + '…' : st.name}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* LIVE MOVING BUS MARKER WITH PULSE RADAR */}
            <g
              transform={`translate(${mapGeometry.busPos.x}, ${mapGeometry.busPos.y})`}
              style={{ transition: 'transform 0.9s linear' }}
            >
              <circle r="22" fill="rgba(236, 201, 75, 0.40)">
                <animate
                  attributeName="r"
                  from="12"
                  to="28"
                  dur="1.4s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  from="0.9"
                  to="0"
                  dur="1.4s"
                  repeatCount="indefinite"
                />
              </circle>

              <rect
                x="-22"
                y="-15"
                width="44"
                height="30"
                rx="10"
                fill="#ECC94B"
                stroke="#1E293B"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="4"
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill="#0F172A"
              >
                🚌 {bus.lineNumber}
              </text>
            </g>
          </svg>

          {/* Bottom Map Legend Bar */}
          <div className="px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#ECC94B]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ECC94B]" />
                موقع الحافلة {bus.lineNumber} المباشر ({telemetry.speedKmh} كم/س)
              </span>
              <span className="text-slate-300">
                اضغط على أي محطة في الخريطة لعرض موعد الوصول
              </span>
            </div>
            <span className="text-[#ECC94B] tabular-nums">
              {dep.statusLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Stations & Exact Arrival Times Timeline */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
            🚏 جدول محطات خط {bus.lineNumber} ومواعيد الوصول المتوقعة لكل محطة:
          </h4>
          {dep.upcomingTimes.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-500">
                انطلاقات قادمة:
              </span>
              {dep.upcomingTimes.map((t, i) => (
                <span
                  key={t + i}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-black tabular-nums ${
                    i === 0
                      ? 'bg-[#ECC94B] text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {mapGeometry.projectedStops.map((st) => (
            <button
              key={st.name + st.index}
              type="button"
              onClick={() => setSelectedStopIdx(st.index)}
              className={`text-right p-3 rounded-2xl border transition flex items-center justify-between gap-2 ${
                st.isNext
                  ? 'bg-[#FEF3C7] dark:bg-amber-950/50 border-[#ECC94B] ring-2 ring-[#ECC94B]/40'
                  : focusedStop?.index === st.index
                  ? 'bg-slate-100 dark:bg-slate-800 border-slate-400'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-[#ECC94B]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full font-black text-xs tabular-nums flex items-center justify-center shrink-0 ${
                    st.isNext
                      ? 'bg-[#1E293B] text-[#ECC94B]'
                      : 'bg-[#ECC94B] text-slate-950'
                  }`}
                >
                  {st.index + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                    {st.name}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500">
                    {st.isNext
                      ? `المحطة القادمة • بعد ${st.minutesFromNow} د`
                      : st.passed
                      ? 'تم المرور بها'
                      : `بعد ${st.minutesFromNow} دقيقة`}
                  </div>
                </div>
              </div>

              <span className="text-xs font-black tabular-nums px-2 py-1 rounded-lg bg-slate-900 text-[#ECC94B] shrink-0">
                {st.arrivalTime}
              </span>
            </button>
          ))}
        </div>

        {(bus.platformOrStop || bus.alertNote) && (
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              🚏 <strong>الرصيف:</strong> {bus.platformOrStop} •{' '}
              <strong>نهاية الأسبوع:</strong> {bus.weekendNote}
            </span>
            {bus.alertNote && (
              <span className="text-amber-800 dark:text-[#ECC94B]">
                💡 {bus.alertNote}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export interface BusLiveMapModalProps {
  bus: RahatBusLine | null;
  onClose: () => void;
}

export const BusLiveMapModal: React.FC<BusLiveMapModalProps> = ({
  bus,
  onClose,
}) => {
  if (!bus) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <BusLiveMapView bus={bus} onClose={onClose} />
      </div>
    </div>
  );
};

export default BusLiveMapModal;
