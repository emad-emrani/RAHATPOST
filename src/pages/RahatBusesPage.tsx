import React from 'react';
import {
  BUS_ROUTE_TYPE_META,
  getNextDepartureInfo,
  loadRahatBuses,
  sortRahatBuses,
  subscribeRahatBuses,
  type BusRouteType,
  type BusSortMode,
  type RahatBusLine,
} from '../data/rahatBusesData';
import { BusLiveMapView } from '../components/BusLiveMapModal';

export interface RahatBusesPageProps {
  initialBusId?: string;
  [key: string]: unknown;
}

export const RahatBusesPage: React.FC<RahatBusesPageProps> = ({
  initialBusId,
}) => {
  const [buses, setBuses] = React.useState<RahatBusLine[]>(() =>
    loadRahatBuses()
  );
  const [selectedBusId, setSelectedBusId] = React.useState<string>(() => {
    if (initialBusId) return initialBusId;
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('line') || params.get('bus') || '';
  });
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [routeFilter, setRouteFilter] = React.useState<'all' | BusRouteType>('all');
  const [sortMode, setSortMode] = React.useState<BusSortMode>('custom');
  const [now, setNow] = React.useState<Date>(() => new Date());

  React.useEffect(() => {
    const unsub = subscribeRahatBuses(() => {
      setBuses(loadRahatBuses());
    });
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const orderedQuickBuses = React.useMemo(
    () => sortRahatBuses(buses, 'custom', now),
    [buses, now]
  );

  const displayedBuses = React.useMemo(() => {
    const filtered = buses.filter((b) => {
      if (routeFilter !== 'all' && b.routeType !== routeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          b.lineNumber.toLowerCase().includes(q) ||
          b.title.toLowerCase().includes(q) ||
          b.fromStation.toLowerCase().includes(q) ||
          b.toStation.toLowerCase().includes(q) ||
          b.operator.toLowerCase().includes(q) ||
          b.mainStops.some((stop) => stop.toLowerCase().includes(q))
        );
      }
      return true;
    });
    return sortRahatBuses(filtered, sortMode, now);
  }, [buses, now, routeFilter, searchQuery, sortMode]);

  const selectedBus = React.useMemo(
    () =>
      buses.find((b) => b.id === selectedBusId) ??
      displayedBuses[0] ??
      orderedQuickBuses[0] ??
      null,
    [buses, displayedBuses, orderedQuickBuses, selectedBusId]
  );

  const currentClock = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 py-6 px-4 md:px-8 pb-24"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 1. Rahat Post Yellow & White Hero Header */}
        <header className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border-2 border-[#ECC94B] shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-[#ECC94B] text-slate-950 text-xs font-black px-3 py-1 rounded-full mb-2">
                🚌 رهط بوست • الخريطة المباشرة ومواعيد الحافلات
              </span>
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                دليل ومواعيد باصات رهط
              </h1>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 mt-1 font-bold">
                اختر رقم الحافلة لمتابعة حركتها المباشرة على الخريطة ومواعيد الوصول لكل محطة
              </p>
            </div>

            <div className="bg-[#1E293B] rounded-2xl px-4 py-3 text-center shadow-xs">
              <div className="text-[11px] text-slate-300 font-bold">
                التوقيت المحلي الآن
              </div>
              <div className="text-2xl font-black tabular-nums text-[#ECC94B]">
                {currentClock}
              </div>
            </div>
          </div>

          {/* Quick-Select Bus Numbers Bar */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-2.5">
              اختر رقم الحافلة لفتح خريطتها المباشرة:
            </div>
            <div className="flex flex-wrap gap-2">
              {orderedQuickBuses.map((bus) => {
                const meta = BUS_ROUTE_TYPE_META[bus.routeType];
                const isSelected = selectedBus?.id === bus.id;
                return (
                  <button
                    key={bus.id}
                    type="button"
                    onClick={() => setSelectedBusId(bus.id)}
                    style={{ background: meta.shieldBg, color: meta.shieldText }}
                    className={`min-w-[3.4rem] h-12 px-3 rounded-2xl font-black text-lg tabular-nums transition-all flex flex-col items-center justify-center shadow-xs ${
                      isSelected
                        ? 'ring-4 ring-[#1E293B] dark:ring-white scale-105'
                        : 'opacity-90 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    <span className="text-[9px] font-black leading-none">
                      خط
                    </span>
                    <span className="leading-none mt-0.5">{bus.lineNumber}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* 2. Live Bus Map & Station Arrivals Spotlight for Selected Bus */}
        {selectedBus && (
          <BusLiveMapView bus={selectedBus} embedded={true} />
        )}

        {/* 3. Search, Filter & Ordering Toolbar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 shadow-xs">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث برقم الباص (مثلاً 42) أو اسم المحطة أو الوجهة..."
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
          />

          <select
            value={routeFilter}
            onChange={(e) =>
              setRouteFilter(e.target.value as 'all' | BusRouteType)
            }
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-extrabold"
          >
            <option value="all">جميع فئات الخطوط ({buses.length})</option>
            <option value="internal">خطوط رهط الداخلية</option>
            <option value="beersheva">خطوط بئر السبع وسوروكا</option>
            <option value="train">خطوط محطة قطار لهفيم-رهط</option>
            <option value="intercity">خطوط بين المدن والبلدات</option>
          </select>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as BusSortMode)}
            className="px-4 py-2.5 rounded-xl border-2 border-[#ECC94B] bg-[#FEF9C3]/50 dark:bg-slate-800 text-sm font-extrabold"
          >
            <option value="custom">
              ⭐ الترتيب: حسب لوحة التحكم
            </option>
            <option value="number-asc">
              🔢 الترتيب: رقم الحافلة تصاعدياً (1 ← 999)
            </option>
            <option value="next-departure">
              ⏱️ الترتيب: الأقرب موعد انطلاق الآن
            </option>
            <option value="type-then-number">
              🗂️ الترتيب: حسب نوع الخط ثم الرقم
            </option>
          </select>
        </div>

        {/* 4. All Sorted Bus Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedBuses.map((bus) => {
            const meta = BUS_ROUTE_TYPE_META[bus.routeType];
            const dep = getNextDepartureInfo(bus, now);
            const isSelected = selectedBus?.id === bus.id;

            return (
              <article
                key={bus.id}
                onClick={() => {
                  setSelectedBusId(bus.id);
                  if (typeof window !== 'undefined') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className={`cursor-pointer bg-white dark:bg-slate-900 rounded-3xl p-5 border-2 transition-all shadow-xs hover:shadow-md space-y-4 ${
                  isSelected
                    ? 'border-[#ECC94B] ring-2 ring-[#ECC94B]/40'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-[#ECC94B]'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    style={{ background: meta.shieldBg, color: meta.shieldText }}
                    className="w-20 h-20 rounded-2xl shadow-sm flex flex-col items-center justify-center shrink-0"
                  >
                    <span className="text-[11px] font-black">خط</span>
                    <span className="text-3xl font-black tabular-nums leading-none mt-0.5">
                      {bus.lineNumber}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${meta.badgeBg}`}
                      >
                        {meta.shortLabel}
                      </span>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          dep.isRunningNow
                            ? 'bg-[#FEF3C7] text-slate-900 border border-[#ECC94B]'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {dep.statusLabel}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                      {bus.title}
                    </h3>

                    <div className="text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                      <span className="text-slate-900 dark:text-white">
                        {bus.fromStation}
                      </span>{' '}
                      <span className="text-amber-600 font-black">⬅</span>{' '}
                      <span className="text-amber-700 dark:text-[#ECC94B]">
                        {bus.toStation}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {bus.mainStops.map((stop, idx) => (
                    <span
                      key={stop + idx}
                      className="text-[11px] font-bold bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700 px-2.5 py-1 rounded-xl"
                    >
                      {idx + 1}. {stop}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  <span>
                    🕒 العمل: {bus.firstBus} - {bus.lastBus}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-[#ECC94B] text-slate-950 font-black">
                    🗺️ عرض الخريطة المباشرة
                  </span>
                  <span>💳 {bus.priceILS}</span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
};

export const BusesPage = RahatBusesPage;
export const Buses = RahatBusesPage;
export default RahatBusesPage;
