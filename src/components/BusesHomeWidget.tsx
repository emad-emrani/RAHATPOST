import React from 'react';
import {
  BUS_ROUTE_TYPE_META,
  getNextDepartureInfo,
  loadRahatBuses,
  resolveLiveBusesPath,
  sortRahatBuses,
  subscribeRahatBuses,
  type BusRouteType,
  type BusSortMode,
  type RahatBusLine,
} from '../data/rahatBusesData';
import { BusLiveMapModal } from './BusLiveMapModal';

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
  // Default to 'custom' so the Dashboard order is respected immediately!
  const [sortMode, setSortMode] = React.useState<BusSortMode>('custom');
  const [quickNumberQuery, setQuickNumberQuery] = React.useState<string>('');
  const [activeMapBusId, setActiveMapBusId] = React.useState<string | null>(null);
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
      'custom',
      now
    );
  }, [allBuses, now]);

  const activeMapBus = React.useMemo(
    () =>
      activeMapBusId
        ? allBuses.find((b) => b.id === activeMapBusId) ?? null
        : null,
    [activeMapBusId, allBuses]
  );

  const handleOpenBus = (busId: string) => {
    // Open interactive Live Bus Map directly on click!
    setActiveMapBusId(busId);
    if (onSelectBus) {
      onSelectBus(busId);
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
    <React.Fragment>
      <section
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl shadow-sm border-2 border-[#ECC94B]/70 dark:border-slate-800 overflow-hidden"
      >
        {/* Top Rahat Post Yellow & White Header */}
        <div className="bg-gradient-to-l from-[#FEF9C3] via-white to-[#FEF3C7] dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 px-5 py-5 border-b border-[#FDE68A] dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ECC94B] text-slate-950 flex items-center justify-center font-black text-2xl shadow-xs shrink-0">
                🚌
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    حافلات وخطوط مواصلات رهط
                  </h2>
                  <span className="bg-[#1E293B] text-[#ECC94B] text-[11px] font-black px-2.5 py-0.5 rounded-full">
                    تتبع مباشر على الخريطة
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-bold">
                  اضغط على أي خط لفتح الخريطة المباشرة لحركة الباص ومواعيد وصوله للمحطات
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="search"
                value={quickNumberQuery}
                onChange={(e) => setQuickNumberQuery(e.target.value)}
                placeholder="رقم الخط أو المحطة..."
                className="w-36 sm:w-48 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 text-xs font-bold focus:outline-none focus:border-[#ECC94B]"
              />
              <button
                type="button"
                onClick={handleViewAll}
                className="px-4 py-2 rounded-xl bg-[#ECC94B] hover:bg-[#FACC15] text-slate-950 font-black text-xs md:text-sm transition whitespace-nowrap shadow-xs"
              >
                صفحة الباصات ←
              </button>
            </div>
          </div>

          {/* Dashboard-Ordered Quick Bus Numbers Strip */}
          <div className="mt-4 pt-3 border-t border-[#FDE68A]/80 dark:border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 whitespace-nowrap ml-1">
              خريطة فورية لرقم الخط:
            </span>
            {quickNumbersBar.map((bus) => {
              const meta = BUS_ROUTE_TYPE_META[bus.routeType];
              return (
                <button
                  key={bus.id}
                  type="button"
                  onClick={() => handleOpenBus(bus.id)}
                  style={{ background: meta.shieldBg, color: meta.shieldText }}
                  className="shrink-0 min-w-[2.9rem] h-9 px-3 rounded-xl font-black text-sm tabular-nums shadow-xs hover:scale-105 transition-transform flex items-center justify-center gap-1 border border-black/10"
                  title={`فتح خريطة خط ${bus.lineNumber}: ${bus.fromStation} ← ${bus.toStation}`}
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
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                  routeFilter === tab.key
                    ? 'bg-[#ECC94B] text-slate-950 shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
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
                  prev === 'custom'
                    ? 'number-asc'
                    : prev === 'number-asc'
                    ? 'next-departure'
                    : 'custom'
                )
              }
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-extrabold hover:bg-[#FEF3C7] transition"
            >
              {sortMode === 'custom'
                ? '⭐ حسب ترتيب لوحة التحكم'
                : sortMode === 'number-asc'
                ? '🔢 حسب رقم الحافلة (1 ← 999)'
                : '⏱️ الأقرب انطلاقاً الآن'}
            </button>
          </div>
        </div>

        {/* Sorted Bus Cards Focusing on Bus Number, Core Info & Live Map Launch */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedAndFiltered.map((bus) => {
            const meta = BUS_ROUTE_TYPE_META[bus.routeType];
            const dep = getNextDepartureInfo(bus, now);

            return (
              <button
                key={bus.id}
                type="button"
                onClick={() => handleOpenBus(bus.id)}
                className={`group text-right w-full rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 ${meta.borderAccent} hover:bg-[#FEFCE8]/40 dark:hover:bg-slate-800 hover:shadow-md transition-all duration-200 p-4 flex flex-col justify-between gap-3.5`}
              >
                {/* Top Row: Giant Yellow/Dark Bus Number Shield + Route Core Info */}
                <div className="flex items-start gap-3.5 w-full">
                  <div
                    style={{ background: meta.shieldBg, color: meta.shieldText }}
                    className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shadow-sm flex flex-col items-center justify-center group-hover:scale-105 transition-transform border border-black/10"
                  >
                    <span className="text-[10px] font-black uppercase leading-none">
                      خط
                    </span>
                    <span className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight leading-tight mt-0.5">
                      {bus.lineNumber}
                    </span>
                  </div>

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
                            ? 'bg-[#FEF3C7] text-slate-900 border border-[#ECC94B] dark:bg-amber-950 dark:text-[#ECC94B]'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            dep.isRunningNow
                              ? 'bg-amber-600 animate-pulse'
                              : 'bg-slate-400'
                          }`}
                        />
                        {dep.statusLabel}
                      </span>
                    </div>

                    <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                      <div className="truncate">من: {bus.fromStation}</div>
                      <div className="truncate text-amber-700 dark:text-[#ECC94B]">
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
                      className="text-[10px] font-bold bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 rounded-lg truncate max-w-[10rem]"
                    >
                      📍 {stop}
                    </span>
                  ))}
                  {bus.mainStops.length > 3 && (
                    <span className="text-[10px] font-extrabold text-amber-800 dark:text-[#ECC94B] px-1.5">
                      +{bus.mainStops.length - 3} محطات
                    </span>
                  )}
                </div>

                {/* Structured Bottom Bus Info + Live Map Prompt */}
                <div className="w-full pt-2.5 border-t border-slate-100 dark:border-slate-700/70 flex items-center justify-between text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                  <span>
                    🕒 {bus.firstBus} - {bus.lastBus}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-[#ECC94B]/30 text-slate-950 dark:text-[#ECC94B] font-black">
                    🗺️ خريطة مباشرة
                  </span>
                  <span className="font-black text-slate-900 dark:text-white">
                    {bus.priceILS}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Live Bus Map Modal */}
      <BusLiveMapModal
        bus={activeMapBus}
        onClose={() => setActiveMapBusId(null)}
      />
    </React.Fragment>
  );
};

export const BusesSection = BusesHomeWidget;
export const BusesWidget = BusesHomeWidget;
export const BusSchedule = BusesHomeWidget;
export default BusesHomeWidget;
