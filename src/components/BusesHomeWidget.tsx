import React from 'react';
import {
  BUS_ROUTE_TYPE_META,
  resolveLiveBusesPath,
  getNextDepartureInfo,
  loadRahatBuses,
  sortRahatBuses,
  subscribeRahatBuses,
  type BusRouteType,
  type BusSortMode,
  type RahatBusLine,
} from '../data/rahatBusesData';

export interface BusesHomeWidgetProps {
  buses?: RahatBusLine[];
  onSelectBus?: (busId: string) => void;
  onViewAllBuses?: () => void;
  busesPagePath?: string;
  maxItems?: number;
  [key: string]: unknown;
}

export const BusesHomeWidget: React.FC<BusesHomeWidgetProps> = ({
  buses: propBuses,
  onSelectBus,
  onViewAllBuses,
  busesPagePath,
  maxItems = 9,
}) => {
  const [storedBuses, setStoredBuses] = React.useState<RahatBusLine[]>(() =>
    loadRahatBuses()
  );
  const [routeFilter, setRouteFilter] = React.useState<'all' | BusRouteType>('all');
  const [sortMode, setSortMode] = React.useState<BusSortMode>('number-asc');
  const [quickNumberQuery, setQuickNumberQuery] = React.useState<string>('');
  const [now, setNow] = React.useState<Date>(() => new Date());

  React.useEffect(() => {
    const unsub = subscribeRahatBuses(() => {
      setStoredBuses(loadRahatBuses());
    });
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const allBuses = propBuses ?? storedBuses;

  const sortedAndFiltered = React.useMemo(() => {
    const filtered = allBuses.filter((b) => {
      if (!b.showOnHome && !quickNumberQuery.trim()) return false;
      if (routeFilter !== 'all' && b.routeType !== routeFilter) return false;
      if (quickNumberQuery.trim()) {
        const q = quickNumberQuery.trim().toLowerCase();
        return (
          b.lineNumber.toLowerCase().includes(q) ||
          b.toStation.toLowerCase().includes(q) ||
          b.fromStation.toLowerCase().includes(q) ||
          b.mainStops.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    });
    return sortRahatBuses(filtered, sortMode, now).slice(0, maxItems);
  }, [allBuses, maxItems, now, quickNumberQuery, routeFilter, sortMode]);

  const quickNumbersBar = React.useMemo(() => {
    return sortRahatBuses(
      allBuses.filter((b) => b.isActive),
      'number-asc',
      now
    );
  }, [allBuses, now]);

  const handleOpenBus = (busId: string) => {
    if (onSelectBus) {
      onSelectBus(busId);
      return;
    }
    if (typeof window !== 'undefined') {
      const target = resolveLiveBusesPath(busesPagePath);
      window.location.href = `${target}?line=${encodeURIComponent(busId)}`;
    }
  };

  const handleViewAll = () => {
    if (onViewAllBuses) {
      onViewAllBuses();
      return;
    }
    if (typeof window !== 'undefined') {
      const target = resolveLiveBusesPath(busesPagePath);
      window.location.href = target;
    }
  };

  return (
    <section
      dir="rtl"
      className="w-full bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200/80 dark:border-slate-800 overflow-hidden"
    >
      {/* Top Transit Header Strip */}
      <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-emerald-950 px-5 py-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 font-black text-lg">
              🚌
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg md:text-2xl font-black tracking-tight">
                  حافلات وخطوط مواصلات رهط
                </h2>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                  مرتبة بالأرقام
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                اضغط على رقم الحافلة لعرض المسار الكامل، المحطات، ومواعيد الانطلاق
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="search"
              value={quickNumberQuery}
              onChange={(e) => setQuickNumberQuery(e.target.value)}
              placeholder="رقم الخط أو المحطة..."
              className="w-40 sm:w-48 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-300 text-xs font-bold focus:outline-none focus:border-emerald-400"
            />
            <button
              type="button"
              onClick={handleViewAll}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs md:text-sm transition whitespace-nowrap shadow-sm"
            >
              صفحة الباصات ←
            </button>
          </div>
        </div>

        {/* Ordered Quick Bus Numbers Strip */}
        <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap ml-1">
            انتقال سريع برقم الخط:
          </span>
          {quickNumbersBar.map((bus) => {
            const meta = BUS_ROUTE_TYPE_META[bus.routeType];
            return (
              <button
                key={bus.id}
                type="button"
                onClick={() => handleOpenBus(bus.id)}
                style={{ background: meta.shieldBg }}
                className="shrink-0 min-w-[2.75rem] h-9 px-2.5 rounded-xl text-white font-black text-sm tabular-nums shadow-sm hover:scale-105 transition-transform flex items-center justify-center gap-1 border border-white/20"
                title={`خط ${bus.lineNumber}: ${bus.fromStation} ← ${bus.toStation}`}
              >
                <span>{bus.lineNumber}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="px-5 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { key: 'all', label: 'كل الخطوط' },
              { key: 'internal', label: 'داخلي رهط' },
              { key: 'beersheva', label: 'بئر السبع وسوروكا' },
              { key: 'train', label: 'محطة القطار' },
              { key: 'intercity', label: 'بين المدن' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setRouteFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                routeFilter === tab.key
                  ? 'bg-slate-900 text-white dark:bg-emerald-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-bold">الترتيب:</span>
          <button
            type="button"
            onClick={() =>
              setSortMode((prev) =>
                prev === 'number-asc' ? 'next-departure' : 'number-asc'
              )
            }
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-extrabold hover:bg-emerald-50 dark:hover:bg-slate-700 transition"
          >
            {sortMode === 'number-asc'
              ? '🔢 حسب رقم الحافلة (1 ← 999)'
              : '⏱️ الأقرب انطلاقاً الآن'}
          </button>
        </div>
      </div>

      {/* Sorted Bus Cards Focusing on Bus Number & Core Bus Info */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedAndFiltered.map((bus) => {
          const meta = BUS_ROUTE_TYPE_META[bus.routeType];
          const dep = getNextDepartureInfo(bus, now);

          return (
            <button
              key={bus.id}
              type="button"
              onClick={() => handleOpenBus(bus.id)}
              className={`group text-right w-full rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200/90 dark:border-slate-700/80 ${meta.borderAccent} hover:bg-white dark:hover:bg-slate-800 hover:shadow-md transition-all duration-200 p-4 flex flex-col justify-between gap-3.5`}
            >
              {/* Top Row: Giant Bus Number Shield + Route Core Info */}
              <div className="flex items-start gap-3.5 w-full">
                {/* HERO BUS NUMBER BADGE */}
                <div
                  style={{ background: meta.shieldBg }}
                  className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-md flex flex-col items-center justify-center text-white group-hover:scale-105 transition-transform border border-white/20"
                >
                  <span className="text-[10px] font-bold uppercase opacity-90 leading-none">
                    خط
                  </span>
                  <span className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight leading-tight mt-0.5">
                    {bus.lineNumber}
                  </span>
                </div>

                {/* Bus Route & Live Timing */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${meta.badgeBg}`}
                    >
                      {meta.shortLabel}
                    </span>

                    <span
                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        dep.isRunningNow
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          dep.isRunningNow ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {dep.statusLabel}
                    </span>
                  </div>

                  {/* From -> To */}
                  <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                    <div className="truncate">من: {bus.fromStation}</div>
                    <div className="truncate text-emerald-700 dark:text-emerald-400">
                      إلى: {bus.toStation}
                    </div>
                  </div>
                </div>
              </div>

              {/* Key Stops Pills */}
              <div className="flex flex-wrap items-center gap-1.5 w-full">
                {bus.mainStops.slice(0, 3).map((stop) => (
                  <span
                    key={stop}
                    className="text-[10px] font-bold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 rounded-lg truncate max-w-[10rem]"
                  >
                    📍 {stop}
                  </span>
                ))}
                {bus.mainStops.length > 3 && (
                  <span className="text-[10px] font-extrabold text-slate-500 px-1.5">
                    +{bus.mainStops.length - 3} محطات
                  </span>
                )}
              </div>

              {/* Structured Bottom Bus Info Bar */}
              <div className="w-full pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span>
                  🕒 {bus.firstBus} - {bus.lastBus}
                </span>
                <span>🔄 كل {bus.frequencyMinutes} د</span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {bus.priceILS}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const BusesSection = BusesHomeWidget;
export const BusesWidget = BusesHomeWidget;
export default BusesHomeWidget;
