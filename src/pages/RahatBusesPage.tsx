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
  const [sortMode, setSortMode] = React.useState<BusSortMode>('number-asc');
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

  // All lines sorted numerically for the top quick-jump number bar
  const numericOrderedBuses = React.useMemo(
    () => sortRahatBuses(buses, 'number-asc', now),
    [buses, now]
  );

  // Filtered and user-sorted buses list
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
      numericOrderedBuses[0] ??
      null,
    [buses, displayedBuses, numericOrderedBuses, selectedBusId]
  );

  const currentClock = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 dark:bg-slate-950 py-6 px-4 md:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 1. Modern Transit Station Hero Board */}
        <header className="bg-gradient-to-l from-slate-900 via-slate-800 to-emerald-950 rounded-3xl p-6 md:p-8 text-white shadow-lg space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-extrabold px-3 py-1 rounded-full mb-2">
                🚌 رهط بوست • مركز معلومات المواصلات والحافلات
              </span>
              <h1 className="text-2xl md:text-4xl font-black tracking-tight">
                دليل ومواعيد باصات رهط
              </h1>
              <p className="text-xs md:text-sm text-slate-300 mt-1">
                جميع خطوط الحافلات مرتبة حسب رقم الحافلة مع تفاصيل المسار والمحطات ومواعيد الانطلاق
              </p>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-center backdrop-blur-sm">
              <div className="text-[11px] text-slate-300 font-bold">
                التوقيت المحلي الآن
              </div>
              <div className="text-2xl font-black tabular-nums text-emerald-300">
                {currentClock}
              </div>
            </div>
          </div>

          {/* Quick-Select Sorted Bus Numbers Bar */}
          <div className="pt-4 border-t border-white/10">
            <div className="text-xs font-extrabold text-slate-300 mb-2.5">
              اختر رقم الحافلة مباشرة (مرتبة تصاعدياً):
            </div>
            <div className="flex flex-wrap gap-2">
              {numericOrderedBuses.map((bus) => {
                const meta = BUS_ROUTE_TYPE_META[bus.routeType];
                const isSelected = selectedBus?.id === bus.id;
                return (
                  <button
                    key={bus.id}
                    type="button"
                    onClick={() => setSelectedBusId(bus.id)}
                    style={{ background: meta.shieldBg }}
                    className={`min-w-[3.4rem] h-12 px-3 rounded-2xl text-white font-black text-lg tabular-nums transition-all flex flex-col items-center justify-center shadow ${
                      isSelected
                        ? 'ring-4 ring-white scale-105'
                        : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                  >
                    <span className="text-[9px] font-bold leading-none opacity-90">
                      خط
                    </span>
                    <span className="leading-none mt-0.5">{bus.lineNumber}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* 2. Selected Bus Full Information Spotlight */}
        {selectedBus && (() => {
          const meta = BUS_ROUTE_TYPE_META[selectedBus.routeType];
          const dep = getNextDepartureInfo(selectedBus, now);

          return (
            <section className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-500/80 shadow-md overflow-hidden">
              <div className="p-6 md:p-7 space-y-6">
                {/* Spotlight Top Header: Oversized Bus Number + Core Specs */}
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div className="flex items-center gap-4 sm:gap-5">
                    <div
                      style={{ background: meta.shieldBg }}
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl text-white shadow-lg flex flex-col items-center justify-center shrink-0 border-2 border-white/25"
                    >
                      <span className="text-xs font-extrabold opacity-90">
                        رقم الحافلة
                      </span>
                      <span className="text-4xl sm:text-5xl font-black tabular-nums tracking-tight leading-none mt-1">
                        {selectedBus.lineNumber}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full border ${meta.badgeBg}`}
                        >
                          {meta.label}
                        </span>
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                            dep.isRunningNow
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {dep.statusLabel}
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                        {selectedBus.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200">
                        <span className="bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-xl">
                          الانطلاق: {selectedBus.fromStation}
                        </span>
                        <span className="text-emerald-600 font-black">⬅</span>
                        <span className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-3 py-1 rounded-xl">
                          الوجهة: {selectedBus.toStation}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Key Info Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full lg:w-auto">
                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700">
                      <div className="text-[11px] text-slate-500 font-bold">
                        ساعات العمل
                      </div>
                      <div className="text-sm font-black tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {selectedBus.firstBus} - {selectedBus.lastBus}
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700">
                      <div className="text-[11px] text-slate-500 font-bold">
                        تردد الحافلة
                      </div>
                      <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                        كل {selectedBus.frequencyMinutes} دقيقة
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700">
                      <div className="text-[11px] text-slate-500 font-bold">
                        سعر التذكرة
                      </div>
                      <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {selectedBus.priceILS}
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-2xl px-3.5 py-2.5 border border-slate-200/70 dark:border-slate-700">
                      <div className="text-[11px] text-slate-500 font-bold">
                        الشركة / المدة
                      </div>
                      <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 truncate">
                        {selectedBus.operator} (~{selectedBus.durationMinutes} د)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upcoming Departures Strip */}
                {dep.upcomingTimes.length > 0 && (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm font-black text-emerald-950 dark:text-emerald-200">
                      ⏱️ مواعيد الانطلاق القادمة لخط {selectedBus.lineNumber}:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {dep.upcomingTimes.map((timeStr, idx) => (
                        <span
                          key={timeStr + idx}
                          className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black tabular-nums ${
                            idx === 0
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-emerald-200 dark:border-slate-700'
                          }`}
                        >
                          {timeStr}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ordered Stations Timeline */}
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white mb-3">
                    📍 مسار ومحطات خط {selectedBus.lineNumber} بالترتيب ({selectedBus.mainStops.length} محطات رئيسية):
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {selectedBus.mainStops.map((stop, index) => (
                      <div
                        key={stop + index}
                        className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700"
                      >
                        <span
                          style={{ background: meta.shieldBg }}
                          className="w-7 h-7 rounded-full text-white font-black text-xs tabular-nums flex items-center justify-center shrink-0"
                        >
                          {index + 1}
                        </span>
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-snug">
                          {stop}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Platform, Weekend & Passenger Alert Footer */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-bold">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300">
                    🚏 <strong className="font-black">المحطة / الرصيف:</strong>{' '}
                    {selectedBus.platformOrStop} •{' '}
                    <strong className="font-black">نهاية الأسبوع:</strong>{' '}
                    {selectedBus.weekendNote}
                  </div>
                  {selectedBus.alertNote && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200/70 dark:border-amber-800">
                      💡 <strong className="font-black">معلومة الخط:</strong>{' '}
                      {selectedBus.alertNote}
                    </div>
                  )}
                </div>
              </div>
            </section>
          );
        })()}

        {/* 3. Search, Filter & Ordering Toolbar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 shadow-sm">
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
            className="px-4 py-2.5 rounded-xl border-2 border-emerald-500/50 bg-emerald-50/40 dark:bg-slate-800 text-sm font-extrabold"
          >
            <option value="number-asc">
              🔢 الترتيب: رقم الحافلة تصاعدياً (1 ← 999)
            </option>
            <option value="next-departure">
              ⏱️ الترتيب: الأقرب موعد انطلاق الآن
            </option>
            <option value="type-then-number">
              🗂️ الترتيب: حسب نوع الخط ثم الرقم
            </option>
            <option value="custom">
              ⭐ الترتيب: الخطوط الرئيسية والمخصص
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
                className={`cursor-pointer bg-white dark:bg-slate-900 rounded-3xl p-5 border-2 transition-all shadow-sm hover:shadow-md space-y-4 ${
                  isSelected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Prominent Bus Number */}
                  <div
                    style={{ background: meta.shieldBg }}
                    className="w-20 h-20 rounded-2xl text-white shadow-md flex flex-col items-center justify-center shrink-0"
                  >
                    <span className="text-[11px] font-bold opacity-90">
                      خط
                    </span>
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
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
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
                      <span className="text-emerald-600 font-black">⬅</span>{' '}
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {bus.toStation}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stops Preview */}
                <div className="flex flex-wrap gap-1.5">
                  {bus.mainStops.map((stop, idx) => (
                    <span
                      key={stop + idx}
                      className="text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-xl"
                    >
                      {idx + 1}. {stop}
                    </span>
                  ))}
                </div>

                {/* Bus Metadata Footer */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-600 dark:text-slate-300">
                  <span>
                    🕒 العمل: {bus.firstBus} - {bus.lastBus}
                  </span>
                  <span>🔄 كل {bus.frequencyMinutes} دقيقة</span>
                  <span>🏢 {bus.operator}</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    💳 {bus.priceILS}
                  </span>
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
