import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  RAHAT_LEAGUES,
  buildDemoLivePreviewMatch,
  fetchRahatMatchesByTab,
  getMatchJerusalemDateKey,
  getUpcomingWeekDays,
  navigateToMatchesSmart,
  subscribeCustomMatches,
  type MatchDayTab,
  type RahatMatch,
  type WeekDayMeta,
} from '../data/rahatMatchesService';
import {
  LiveMatchKeyframes,
  MatchSquareCard,
  TeamCrestSquare,
} from './MatchSquareCard';

export interface MatchesBoardProps {
  isHomeWidget?: boolean;
  compact?: boolean;
  fullBoard?: boolean;
  maxItems?: number;
  limit?: number;
  matchesPath?: string;
  initialMatchId?: string;
  onSelectMatch?: (matchId: string) => void;
  onViewAllMatches?: () => void;
  [key: string]: unknown;
}

export const MatchesBoard: React.FC<MatchesBoardProps> = ({
  isHomeWidget,
  compact,
  fullBoard,
  maxItems,
  limit,
  matchesPath,
  initialMatchId,
  onSelectMatch,
  onViewAllMatches,
}) => {
  const rootRef = useRef<HTMLElement | null>(null);
  const [autoDetectedHome, setAutoDetectedHome] = useState<boolean>(false);

  useEffect(() => {
    if (
      typeof isHomeWidget === 'boolean' ||
      typeof compact === 'boolean' ||
      typeof fullBoard === 'boolean'
    ) {
      return;
    }
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      const looksLikeMatchesUrl =
        p.includes('match') ||
        p.includes('sport') ||
        p.includes('live') ||
        p.includes('broadcast') ||
        h.includes('match') ||
        h.includes('sport');
      if (!looksLikeMatchesUrl && (p === '/' || p === '')) {
        const pageText = rootRef.current?.parentElement?.textContent || '';
        if (!pageText.includes('نتائج المباريات المباشرة والرياضة')) {
          setAutoDetectedHome(true);
        }
      }
    }
  }, [compact, fullBoard, isHomeWidget]);

  const homeMode = Boolean(
    !fullBoard &&
      (isHomeWidget ||
        compact ||
        typeof maxItems === 'number' ||
        typeof limit === 'number' ||
        autoDetectedHome)
  );

  // Home Page Week Expansion State
  const [isWeekExpanded, setIsWeekExpanded] = useState<boolean>(false);
  const [selectedWeekDayKey, setSelectedWeekDayKey] = useState<string>('all');

  const [dayTab, setDayTab] = useState<MatchDayTab>('today');
  const [selectedLeague, setSelectedLeague] = useState<string>('all');
  const [matches, setMatches] = useState<RahatMatch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [demoLiveActive, setDemoLiveActive] = useState<boolean>(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    if (initialMatchId) return initialMatchId;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      return sp.get('match') || '';
    }
    return '';
  });

  const activeQueryTab: MatchDayTab = homeMode
    ? isWeekExpanded
      ? 'week'
      : 'today'
    : dayTab;

  const loadData = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      else setLoading(true);
      const list = await fetchRahatMatchesByTab(activeQueryTab, force);
      setMatches(list);
      setLoading(false);
      setRefreshing(false);
    },
    [activeQueryTab]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    const unsub = subscribeCustomMatches(() => {
      void loadData(true);
    });
    const timer = window.setInterval(() => {
      void loadData(true);
    }, 45000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [loadData]);

  const weekDaysMeta: WeekDayMeta[] = useMemo(() => getUpcomingWeekDays(), []);

  const effectiveMatches = useMemo(() => {
    if (!demoLiveActive) return matches;
    return [buildDemoLivePreviewMatch(), ...matches];
  }, [demoLiveActive, matches]);

  const liveCount = useMemo(
    () =>
      effectiveMatches.filter(
        (m) => m.status === 'live' || m.status === 'ht'
      ).length,
    [effectiveMatches]
  );

  // Filter by League first
  const leagueFilteredMatches = useMemo(() => {
    if (selectedLeague === 'all') return effectiveMatches;
    if (selectedLeague === '__live__') {
      return effectiveMatches.filter(
        (m) => m.status === 'live' || m.status === 'ht'
      );
    }
    return effectiveMatches.filter((m) => m.leagueSlug === selectedLeague);
  }, [effectiveMatches, selectedLeague]);

  // Count matches per day of the 7-day week (after league filter)
  const countByDateKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of leagueFilteredMatches) {
      const dk = m.dateKey || getMatchJerusalemDateKey(m.isoDate);
      map.set(dk, (map.get(dk) || 0) + 1);
    }
    return map;
  }, [leagueFilteredMatches]);

  // Visible matches for current view
  const visibleMatches = useMemo(() => {
    if (homeMode) {
      if (!isWeekExpanded) {
        const cap = maxItems ?? limit ?? 6;
        return leagueFilteredMatches.slice(0, cap);
      }
      if (selectedWeekDayKey === 'all') {
        return leagueFilteredMatches;
      }
      return leagueFilteredMatches.filter(
        (m) =>
          (m.dateKey || getMatchJerusalemDateKey(m.isoDate)) ===
          selectedWeekDayKey
      );
    }
    return leagueFilteredMatches;
  }, [
    homeMode,
    isWeekExpanded,
    leagueFilteredMatches,
    limit,
    maxItems,
    selectedWeekDayKey,
  ]);

  // Group matches by day of the week when expanded in "كل الأسبوع" mode
  const groupedWeekSections = useMemo(() => {
    if (!isWeekExpanded && dayTab !== 'week') return [];
    const buckets = new Map<string, RahatMatch[]>();
    for (const m of visibleMatches) {
      const dk = m.dateKey || getMatchJerusalemDateKey(m.isoDate);
      const arr = buckets.get(dk);
      if (arr) arr.push(m);
      else buckets.set(dk, [m]);
    }
    const sections: Array<{
      dateKey: string;
      title: string;
      isToday: boolean;
      items: RahatMatch[];
    }> = [];

    for (const wd of weekDaysMeta) {
      const items = buckets.get(wd.dateKey);
      if (items && items.length > 0) {
        sections.push({
          dateKey: wd.dateKey,
          title: wd.fullLabel,
          isToday: wd.isToday,
          items,
        });
        buckets.delete(wd.dateKey);
      }
    }

    for (const [dk, items] of buckets.entries()) {
      if (items.length > 0) {
        sections.push({
          dateKey: dk,
          title: items[0].dateLabel || dk,
          isToday: false,
          items,
        });
      }
    }
    return sections;
  }, [dayTab, isWeekExpanded, visibleMatches, weekDaysMeta]);

  const selectedMatch = useMemo(
    () =>
      !homeMode && selectedMatchId
        ? effectiveMatches.find((m) => m.id === selectedMatchId) ?? null
        : null,
    [effectiveMatches, homeMode, selectedMatchId]
  );

  const handleTileClick = (m: RahatMatch) => {
    if (homeMode) {
      if (onSelectMatch) {
        onSelectMatch(m.id);
        return;
      }
      navigateToMatchesSmart(m.id, matchesPath);
      return;
    }
    setSelectedMatchId((prev) => (prev === m.id ? '' : m.id));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleViewAll = () => {
    if (onViewAllMatches) {
      onViewAllMatches();
      return;
    }
    navigateToMatchesSmart(undefined, matchesPath);
  };

  const handleToggleWeekExpand = () => {
    setIsWeekExpanded((prev) => {
      const next = !prev;
      if (!next) {
        setSelectedWeekDayKey('all');
        if (rootRef.current) {
          rootRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
      return next;
    });
  };

  // ============================================================================
  // HOME PAGE WIDGET (Directory-Style Square Match Tiles + Full Week Expansion)
  // ============================================================================
  if (homeMode) {
    const homeQuickTabs = [
      { id: 'all', label: 'الكل' },
      ...(liveCount > 0
        ? [{ id: '__live__', label: `🔴 مباشر (${liveCount})` }]
        : []),
      { id: 'isr.1', label: '⚽ الدوري الإسرائيلي' },
      { id: 'uefa.champions', label: '🏆 أبطال أوروبا' },
      { id: 'esp.1', label: '🇪🇸 لا ليغا' },
      { id: 'eng.1', label: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 الإنجليزي' },
      ...(isWeekExpanded
        ? [
            { id: 'ita.1', label: '🇮🇹 الإيطالي' },
            { id: 'ger.1', label: '🇩🇪 الألماني' },
            { id: 'ksa.1', label: '🇸🇦 السعودي' },
          ]
        : []),
    ];

    return (
      <React.Fragment>
        <LiveMatchKeyframes />
        <section
          ref={rootRef}
          dir="rtl"
          className="w-full py-5 sm:py-6 px-4 md:px-6 bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200/80 dark:border-slate-800 transition-all duration-300"
        >
          {/* Header Matching Directory Widget + Rahat Post Gold & Dark Slate */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#ECC94B] text-slate-950 flex items-center justify-center text-xl shadow-xs shrink-0">
                🏆
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">
                    {isWeekExpanded
                      ? 'جدول مباريات الأسبوع الكامل'
                      : 'نتائج المباريات المباشرة'}
                  </h2>
                  {liveCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 bg-[#ECC94B] text-slate-950 border border-amber-500/40 text-[11px] font-black px-2.5 py-0.5 rounded-full shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                      <span>{liveCount} جارية الآن</span>
                    </span>
                  )}
                  {isWeekExpanded && (
                    <span className="inline-flex items-center bg-[#FEF3C7] dark:bg-amber-950/70 text-[#92400E] dark:text-[#ECC94B] border border-[#FDE68A] dark:border-amber-800 text-[11px] font-black px-2.5 py-0.5 rounded-full">
                      7 أيام • {leagueFilteredMatches.length} مباراة
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isWeekExpanded
                    ? 'جميع مباريات الأسبوع في الدوريات المحلية والعالمية بتوقيت رهط والقدس'
                    : 'مربعات المباريات الحية بتوقيت رهط والقدس • اضغط على المباراة للتفاصيل'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isWeekExpanded && (
                <button
                  type="button"
                  onClick={handleToggleWeekExpand}
                  className="text-xs font-extrabold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 px-3 py-2 rounded-xl transition"
                >
                  طيّ الأسبوع ▲
                </button>
              )}
              <button
                type="button"
                onClick={handleViewAll}
                className="text-xs md:text-sm font-black text-slate-950 bg-[#ECC94B] hover:bg-[#EAB308] px-4 py-2 rounded-xl transition shadow-xs"
              >
                جدول المباريات ←
              </button>
            </div>
          </div>

          {/* Quick League Category Pills */}
          <div className="flex gap-2 overflow-x-auto pb-2.5 mb-2">
            {homeQuickTabs.map((tab) => {
              const active = selectedLeague === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedLeague(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#1E293B] text-white dark:bg-[#ECC94B] dark:text-slate-950 shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Expanded 7-Day Week Day Selector Bar */}
          {isWeekExpanded && (
            <div className="mt-2 mb-4 p-2.5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedWeekDayKey('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${
                    selectedWeekDayKey === 'all'
                      ? 'bg-[#ECC94B] text-slate-950 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:border-[#ECC94B]'
                  }`}
                >
                  <span>📅 كل الأسبوع</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-slate-900/10 dark:bg-white/10 text-[10px] tabular-nums">
                    {leagueFilteredMatches.length}
                  </span>
                </button>

                {weekDaysMeta.map((wd) => {
                  const cnt = countByDateKey.get(wd.dateKey) || 0;
                  const active = selectedWeekDayKey === wd.dateKey;
                  return (
                    <button
                      key={wd.dateKey}
                      type="button"
                      onClick={() => setSelectedWeekDayKey(wd.dateKey)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex flex-col items-center justify-center min-w-[72px] shrink-0 border ${
                        active
                          ? 'bg-[#1E293B] text-white border-[#1E293B] dark:bg-[#ECC94B] dark:text-slate-950 dark:border-[#ECC94B] shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:border-[#ECC94B]'
                      }`}
                    >
                      <span className="leading-tight">{wd.shortLabel}</span>
                      <span
                        className={`text-[10px] tabular-nums mt-0.5 ${
                          active
                            ? 'text-[#ECC94B] dark:text-slate-800 font-black'
                            : 'text-slate-400'
                        }`}
                      >
                        {wd.dayNumberMonth} ({cnt})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Matches Content Area */}
          {loading && visibleMatches.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : visibleMatches.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
              <p className="text-sm font-extrabold text-slate-600 dark:text-slate-300">
                {isWeekExpanded
                  ? 'لا توجد مباريات مسجلة في هذا اليوم لهذا التصنيف'
                  : 'لا توجد مباريات مسجلة في هذا التصنيف اليوم'}
              </p>
              {!isWeekExpanded && (
                <button
                  type="button"
                  onClick={handleToggleWeekExpand}
                  className="text-xs font-black text-amber-700 dark:text-[#ECC94B] underline"
                >
                  اضغط لتوسعة وعرض جدول مباريات الأسبوع كامل ←
                </button>
              )}
            </div>
          ) : isWeekExpanded && selectedWeekDayKey === 'all' ? (
            <div className="space-y-5">
              {groupedWeekSections.map((sec) => (
                <div key={sec.dateKey} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          sec.isToday ? 'bg-[#ECC94B] ring-4 ring-[#ECC94B]/25' : 'bg-[#1E293B] dark:bg-slate-400'
                        }`}
                      />
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                        {sec.title}
                      </h3>
                    </div>
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 tabular-nums">
                      {sec.items.length} مباريات
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-3.5">
                    {sec.items.map((m) => (
                      <MatchSquareCard
                        key={m.id}
                        match={m}
                        compact={true}
                        onSelect={handleTileClick}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-3.5">
              {visibleMatches.map((m) => (
                <MatchSquareCard
                  key={m.id}
                  match={m}
                  compact={true}
                  onSelect={handleTileClick}
                />
              ))}
            </div>
          )}

          {/* Bottom Expand / Collapse Full Week Button on Home Page */}
          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleToggleWeekExpand}
              className={`w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm transition-all flex items-center justify-center gap-2.5 shadow-2xs ${
                isWeekExpanded
                  ? 'bg-[#1E293B] text-white hover:bg-slate-800 dark:bg-slate-800 dark:text-[#ECC94B] border border-slate-700'
                  : 'bg-gradient-to-l from-[#FEF3C7] via-[#FDE68A]/70 to-[#FEF3C7] hover:from-[#ECC94B] hover:to-[#FACC15] text-slate-950 border border-[#ECC94B] dark:from-slate-800 dark:via-slate-800 dark:to-amber-950/40 dark:text-[#ECC94B] dark:border-[#ECC94B]/60'
              }`}
            >
              <span>📅</span>
              <span>
                {isWeekExpanded
                  ? 'طيّ جدول الأسبوع والعودة للعرض المختصر'
                  : 'توسعة لإظهار مباريات الأسبوع كامل (7 أيام)'}
              </span>
              <span
                className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] transition-transform duration-300 ${
                  isWeekExpanded
                    ? 'bg-white/15 text-[#ECC94B] rotate-180'
                    : 'bg-[#1E293B] text-[#ECC94B]'
                }`}
              >
                ▼
              </span>
            </button>
          </div>
        </section>
      </React.Fragment>
    );
  }

  // ============================================================================
  // FULL MATCHES BOARD (Rahat Post Gold/Dark Slate Theme + Square Tiles + Live FX)
  // ============================================================================
  return (
    <React.Fragment>
      <LiveMatchKeyframes />
      <section
        ref={rootRef}
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 md:p-7 shadow-sm border border-slate-200/80 dark:border-slate-800 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#ECC94B] text-slate-950 flex items-center justify-center text-2xl shadow-xs shrink-0">
              🏆
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  جدول ونتائج المباريات المباشرة
                </h2>
                {liveCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-[#ECC94B] text-slate-950 border border-amber-500/40 text-xs font-black px-3 py-1 rounded-full shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>{liveCount} مباراة جارية</span>
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                الدوري الإسرائيلي (ليغات هعَل)، لا ليغا، أبطال أوروبا والدوريات العالمية بتوقيت رهط والقدس
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className="px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#ECC94B] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-extrabold flex items-center gap-2 transition shadow-2xs"
            >
              <span className={refreshing ? 'animate-spin inline-block' : ''}>
                🔄
              </span>
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث النتائج الآن'}</span>
            </button>

            {liveCount === 0 && (
              <button
                type="button"
                onClick={() => setDemoLiveActive((prev) => !prev)}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition border ${
                  demoLiveActive
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-amber-50 dark:bg-slate-800 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-slate-700 hover:bg-amber-100'
                }`}
              >
                {demoLiveActive ? 'إيقاف معاينة المباشر ✕' : '⚡ معاينة أنيميشن المباشر'}
              </button>
            )}
          </div>
        </div>

        {/* 22 Leagues Scrollable Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedLeague('all')}
            className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-black whitespace-nowrap transition flex items-center gap-1.5 ${
              selectedLeague === 'all'
                ? 'bg-[#ECC94B] text-slate-950 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#ECC94B]'
            }`}
          >
            <span>⚽</span>
            <span>كل الدوريات ({RAHAT_LEAGUES.length})</span>
          </button>

          {RAHAT_LEAGUES.map((lg) => {
            const isActive = selectedLeague === lg.slug;
            return (
              <button
                key={lg.slug}
                type="button"
                onClick={() => setSelectedLeague(lg.slug)}
                className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#ECC94B] text-slate-950 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-[#ECC94B]'
                }`}
              >
                <span>{lg.icon}</span>
                <span>{lg.name}</span>
              </button>
            );
          })}
        </div>

        {/* Date Tabs (Including Full Week Tab) */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'today', label: 'مباريات اليوم' },
              { key: 'tomorrow', label: 'مباريات الغد' },
              { key: 'yesterday', label: 'نتائج الأمس' },
              { key: 'week', label: '📅 الأسبوع كامل (7 أيام)' },
              { key: 'upcoming', label: 'المباريات القادمة' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setDayTab(t.key)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold transition ${
                dayTab === t.key
                  ? 'bg-[#1E293B] text-white dark:bg-white dark:text-slate-950 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}

          {liveCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setSelectedLeague((prev) =>
                  prev === '__live__' ? 'all' : '__live__'
                )
              }
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-black transition flex items-center gap-1.5 ${
                selectedLeague === '__live__'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-current animate-ping" />
              <span>الجارية الآن ({liveCount})</span>
            </button>
          )}
        </div>

        {/* Selected Match Spotlight Card */}
        {selectedMatch && (
          <div
            className={`relative rounded-3xl p-5 sm:p-6 border-2 overflow-hidden transition-all ${
              selectedMatch.status === 'live' || selectedMatch.status === 'ht'
                ? 'rp-live-card bg-gradient-to-l from-amber-50/80 via-white to-rose-50/50 dark:from-slate-900 dark:via-slate-800 dark:to-rose-950/30'
                : 'bg-slate-50/90 dark:bg-slate-800/70 border-[#ECC94B]'
            }`}
          >
            {(selectedMatch.status === 'live' ||
              selectedMatch.status === 'ht') && (
              <span className="rp-live-ribbon absolute top-0 inset-x-0 h-1.5" />
            )}

            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 bg-[#ECC94B]/25 text-slate-900 dark:text-[#ECC94B] px-3 py-1 rounded-full text-xs font-black">
                <span>{selectedMatch.leagueIcon}</span>
                <span>{selectedMatch.leagueName}</span>
              </span>

              <button
                type="button"
                onClick={() => setSelectedMatchId('')}
                className="text-xs font-extrabold text-slate-500 hover:text-slate-800 dark:hover:text-white px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900"
              >
                إغلاق البطاقة ✕
              </button>
            </div>

            <div className="grid grid-cols-3 items-center gap-3 text-center">
              <div className="flex flex-col items-center">
                <TeamCrestSquare
                  name={selectedMatch.homeName}
                  shortText={selectedMatch.homeShort}
                  logoUrl={selectedMatch.homeLogo}
                  isLive={selectedMatch.status === 'live'}
                  size="lg"
                />
                <h3 className="mt-2 text-sm sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedMatch.homeName}
                </h3>
                <div className="mt-1 flex items-center gap-2 text-xs font-bold text-slate-500">
                  <span>🟨 {selectedMatch.homeYellowCards}</span>
                  {selectedMatch.homeRedCards > 0 && (
                    <span>🟥 {selectedMatch.homeRedCards}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center space-y-2">
                {selectedMatch.status === 'upcoming' ? (
                  <div className="px-4 py-2.5 rounded-2xl bg-[#1E293B] text-[#ECC94B] font-black text-xl sm:text-2xl tabular-nums shadow-sm">
                    {selectedMatch.kickoffTime}
                  </div>
                ) : (
                  <div className="rp-score-breath px-5 py-3 rounded-2xl bg-[#1E293B] text-[#FACC15] font-black text-2xl sm:text-4xl tabular-nums shadow-md flex items-center gap-2.5">
                    <span>{selectedMatch.homeScore}</span>
                    <span className="text-rose-400">:</span>
                    <span>{selectedMatch.awayScore}</span>
                  </div>
                )}

                <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                  {selectedMatch.status === 'live'
                    ? `🔴 جارية الآن • الدقيقة ${selectedMatch.liveMinute}'`
                    : selectedMatch.status === 'ht'
                    ? 'استراحة بين الشوطين'
                    : selectedMatch.status === 'ft'
                    ? 'النتيجة النهائية'
                    : selectedMatch.dateLabel}
                </span>
              </div>

              <div className="flex flex-col items-center">
                <TeamCrestSquare
                  name={selectedMatch.awayName}
                  shortText={selectedMatch.awayShort}
                  logoUrl={selectedMatch.awayLogo}
                  isLive={selectedMatch.status === 'live'}
                  size="lg"
                />
                <h3 className="mt-2 text-sm sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedMatch.awayName}
                </h3>
                <div className="mt-1 flex items-center gap-2 text-xs font-bold text-slate-500">
                  <span>🟨 {selectedMatch.awayYellowCards}</span>
                  {selectedMatch.awayRedCards > 0 && (
                    <span>🟥 {selectedMatch.awayRedCards}</span>
                  )}
                </div>
              </div>
            </div>

            {(selectedMatch.status === 'live' ||
              selectedMatch.status === 'ht') && (
              <div className="mt-4 space-y-1">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-500 tabular-nums">
                  <span>0&apos;</span>
                  <span>45&apos;</span>
                  <span>90&apos;</span>
                </div>
                <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="relative h-full rounded-full bg-gradient-to-l from-rose-500 via-[#ECC94B] to-emerald-500 overflow-hidden"
                    style={{ width: `${selectedMatch.progressPercent}%` }}
                  >
                    <span className="rp-pitch-shimmer absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                  </div>
                </div>
              </div>
            )}

            {selectedMatch.events.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700 flex flex-wrap gap-2">
                {selectedMatch.events.map((ev, idx) => (
                  <span
                    key={`${ev.minute}-${idx}`}
                    className="text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-xl"
                  >
                    {ev.type === 'goal'
                      ? '⚽'
                      : ev.type === 'red'
                      ? '🟥'
                      : '🟨'}{' '}
                    {ev.playerName} ({ev.minute}&apos;)
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>📅 {selectedMatch.dateLabel} • الساعة {selectedMatch.kickoffTime}</span>
              {selectedMatch.venue && <span>🏟️ {selectedMatch.venue}</span>}
              {selectedMatch.channel && (
                <span className="bg-[#1E293B] text-[#ECC94B] px-3 py-1 rounded-xl font-extrabold">
                  📡 القناة الناقلة: {selectedMatch.channel}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Directory-Style Square Match Tiles Grid */}
        {loading && visibleMatches.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : visibleMatches.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
            <div className="text-3xl">⚽</div>
            <h3 className="text-base font-black text-slate-800 dark:text-white">
              لا توجد مباريات مطابقة في هذا اليوم
            </h3>
            <p className="text-xs text-slate-500">
              جرّب التبديل إلى &quot;الأسبوع كامل&quot; أو &quot;كل الدوريات&quot; لعرض جميع المواعيد
            </p>
          </div>
        ) : dayTab === 'week' ? (
          <div className="space-y-6">
            {groupedWeekSections.map((sec) => (
              <div key={sec.dateKey} className="space-y-3">
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        sec.isToday ? 'bg-[#ECC94B] ring-4 ring-[#ECC94B]/25' : 'bg-[#1E293B] dark:bg-slate-400'
                      }`}
                    />
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {sec.title}
                    </h3>
                  </div>
                  <span className="text-xs font-extrabold px-3 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums">
                    {sec.items.length} مباريات
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {sec.items.map((m) => (
                    <MatchSquareCard
                      key={m.id}
                      match={m}
                      isSelected={selectedMatch?.id === m.id}
                      onSelect={handleTileClick}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {visibleMatches.map((m) => (
              <MatchSquareCard
                key={m.id}
                match={m}
                isSelected={selectedMatch?.id === m.id}
                onSelect={handleTileClick}
              />
            ))}
          </div>
        )}
      </section>
    </React.Fragment>
  );
};

export const MatchesHomeWidget: React.FC<MatchesBoardProps> = (props) => (
  <MatchesBoard isHomeWidget={true} {...props} />
);

export const LiveMatches = MatchesBoard;
export const LiveMatchesWidget = MatchesHomeWidget;
export const MatchesSection = MatchesHomeWidget;
export const MatchesWidget = MatchesHomeWidget;
export const LiveScores = MatchesBoard;
export default MatchesBoard;
