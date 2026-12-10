import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles, Users, Clock, Tv, ExternalLink, Loader2 } from "lucide-react";
import { tr, trv } from "@/lib/i18n/core";
import type { MatchItem } from "@/lib/news/matches";

export interface ProGoalEvent {
  minute: string;
  scorer: string;
  penalty?: boolean;
  ownGoal?: boolean;
}

export interface ProCardEvent {
  minute: string;
  player: string;
  card: "yellow" | "red";
}

export interface ProLiveDetails {
  liveClockSeconds?: number;
  liveMinuteText?: string;
  periodTextAr?: string;
  isHalftime?: boolean;
  homeGoals: ProGoalEvent[];
  awayGoals: ProGoalEvent[];
  homeYellowCards: number;
  homeRedCards: number;
  awayYellowCards: number;
  awayRedCards: number;
  homeCardEvents: ProCardEvent[];
  awayCardEvents: ProCardEvent[];
}

export interface LineupPlayer {
  name: string;
  jersey: string;
  position: string;
  starter: boolean;
  yellowCard?: boolean;
  redCard?: boolean;
  scored?: boolean;
}

export interface TeamLineupData {
  teamName: string;
  formation: string;
  starters: LineupPlayer[];
  subs: LineupPlayer[];
}

export interface MatchLineupsPayload {
  home: TeamLineupData | null;
  away: TeamLineupData | null;
  fetched: boolean;
}

type ActiveTab = null | "events" | "lineup" | "cards";

const lineupCache = new Map<string, MatchLineupsPayload>();

function extractEspnIds(m: MatchItem): { leagueId: string; eventId: string } | null {
  const idStr = String(m.id ?? "");
  const espnMatch = idStr.match(/espn[-_:]([^-_:]+)[-_:](\d+)/i);
  if (espnMatch) {
    return { leagueId: espnMatch[1], eventId: espnMatch[2] };
  }
  const numMatch = idStr.match(/(\d{5,12})$/);
  if (numMatch && m.leagueId && !idStr.startsWith("custom") && !idStr.startsWith("sdb")) {
    return { leagueId: m.leagueId, eventId: numMatch[1] };
  }
  return null;
}

function parseMinuteNum(min?: string): number {
  if (!min) return 999;
  const m = String(min).match(/(\d+)/);
  return m ? Number(m[1]) : 999;
}

async function fetchEspnLineups(m: MatchItem): Promise<MatchLineupsPayload> {
  const cacheKey = `${m.leagueId}:${m.id}`;
  const cached = lineupCache.get(cacheKey);
  if (cached) return cached;

  const ids = extractEspnIds(m);
  if (!ids) {
    const empty: MatchLineupsPayload = { home: null, away: null, fetched: true };
    lineupCache.set(cacheKey, empty);
    return empty;
  }

  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(ids.leagueId)}/summary?event=${encodeURIComponent(ids.eventId)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("espn_summary_failed");
    const data: any = await res.json();
    const rosters: any[] = Array.isArray(data?.rosters) ? data.rosters : [];

    const parseRoster = (r: any, fallbackName: string): TeamLineupData | null => {
      if (!r || !Array.isArray(r.roster) || r.roster.length === 0) return null;
      const formation = String(r.formation ?? "4-3-3");
      const starters: LineupPlayer[] = [];
      const subs: LineupPlayer[] = [];

      for (const p of r.roster) {
        const athlete = p?.athlete ?? {};
        const name = String(athlete.shortName ?? athlete.displayName ?? p?.displayName ?? "").trim();
        if (!name) continue;
        const jersey = String(p?.jersey ?? athlete.jersey ?? "").trim();
        const pos = String(p?.position?.abbreviation ?? p?.position?.name ?? "").toUpperCase();
        const starter = Boolean(p?.starter);
        const item: LineupPlayer = {
          name,
          jersey: jersey || "•",
          position: pos,
          starter,
        };
        if (starter) starters.push(item);
        else subs.push(item);
      }

      if (starters.length === 0 && subs.length === 0) return null;
      return {
        teamName: fallbackName,
        formation,
        starters: starters.slice(0, 11),
        subs: subs.slice(0, 12),
      };
    };

    const homeRoster =
      rosters.find((r) => String(r?.homeAway).toLowerCase() === "home") ?? rosters[0] ?? null;
    const awayRoster =
      rosters.find((r) => String(r?.homeAway).toLowerCase() === "away") ?? rosters[1] ?? null;

    const payload: MatchLineupsPayload = {
      home: parseRoster(homeRoster, m.homeTeam),
      away: parseRoster(awayRoster, m.awayTeam),
      fetched: true,
    };
    lineupCache.set(cacheKey, payload);
    return payload;
  } catch {
    const empty: MatchLineupsPayload = { home: null, away: null, fetched: true };
    lineupCache.set(cacheKey, empty);
    return empty;
  }
}

function buildPitchRows(starters: LineupPlayer[], formation: string): LineupPlayer[][] {
  if (starters.length === 0) return [];
  const gkIdx = starters.findIndex((p) => p.position === "G" || p.position === "GK");
  const gk = gkIdx >= 0 ? starters[gkIdx] : starters[0];
  const outfield = starters.filter((_, i) => i !== (gkIdx >= 0 ? gkIdx : 0));

  const nums = formation
    .split("-")
    .map((n) => parseInt(n.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  const sum = nums.reduce((a, b) => a + b, 0);
  const rows: LineupPlayer[][] = [];

  if (nums.length >= 2 && sum === outfield.length) {
    let cursor = 0;
    // Attackers at top, goalkeeper at bottom (reverse formation lines)
    const lines: LineupPlayer[][] = [];
    for (const count of nums) {
      lines.push(outfield.slice(cursor, cursor + count));
      cursor += count;
    }
    for (let i = lines.length - 1; i >= 0; i--) {
      rows.push(lines[i]);
    }
    rows.push([gk]);
    return rows;
  }

  // Balanced fallback layout (3-3-4 / 3-4-3)
  const attackers = outfield.slice(7);
  const mids = outfield.slice(4, 7);
  const defs = outfield.slice(0, 4);
  if (attackers.length > 0) rows.push(attackers);
  if (mids.length > 0) rows.push(mids);
  if (defs.length > 0) rows.push(defs);
  rows.push([gk]);
  return rows;
}

export interface LiveMatchProCardProps {
  m: MatchItem;
  showLeagueBadge?: boolean;
  details: ProLiveDetails;
  formattedLiveClock: string;
  streamUrl?: string;
  channel?: string;
  cleanNote?: string;
  embed?: { type: "iframe" | "video"; src: string } | null;
  renderCrest: (name: string, logo?: string) => React.ReactNode;
}

export function LiveMatchProCard({
  m,
  showLeagueBadge,
  details,
  formattedLiveClock,
  streamUrl,
  channel,
  cleanNote,
  embed,
  renderCrest,
}: LiveMatchProCardProps) {
  const isLive = m.status === "in";
  const isDone = m.status === "post";

  const [watchOpen, setWatchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(null);
  const [lineupSide, setLineupSide] = useState<"home" | "away">("home");
  const [lineups, setLineups] = useState<MatchLineupsPayload | null>(null);
  const [lineupsLoading, setLineupsLoading] = useState(false);

  // Interactive "جوووول!" celebration state
  const [goalBanner, setGoalBanner] = useState<{ team: string; scorer?: string } | null>(null);
  const totalScore = (m.homeScore ?? 0) + (m.awayScore ?? 0);
  const prevScoreRef = useRef<{ id: string; home: number; away: number }>({
    id: m.id,
    home: m.homeScore ?? 0,
    away: m.awayScore ?? 0,
  });

  // Trigger interactive "جوووول!" automatically whenever live score increments
  useEffect(() => {
    const prev = prevScoreRef.current;
    const curHome = m.homeScore ?? 0;
    const curAway = m.awayScore ?? 0;

    if (prev.id !== m.id) {
      prevScoreRef.current = { id: m.id, home: curHome, away: curAway };
      setGoalBanner(null);
      return;
    }

    if (isLive && (curHome > prev.home || curAway > prev.away)) {
      const homeScored = curHome > prev.home;
      const goalsList = homeScored ? details.homeGoals : details.awayGoals;
      const latestScorer = goalsList[goalsList.length - 1]?.scorer;
      setGoalBanner({
        team: homeScored ? m.homeTeam : m.awayTeam,
        scorer: latestScorer,
      });
    }
    prevScoreRef.current = { id: m.id, home: curHome, away: curAway };
  }, [m.id, m.homeScore, m.awayScore, m.homeTeam, m.awayTeam, isLive, details.homeGoals, details.awayGoals]);

  useEffect(() => {
    if (!goalBanner) return;
    const t = setTimeout(() => setGoalBanner(null), 6500);
    return () => clearTimeout(t);
  }, [goalBanner]);

  // Lazy-load ESPN lineups when user opens "التشكيلة"
  useEffect(() => {
    if (activeTab !== "lineup" || lineups?.fetched) return;
    let alive = true;
    setLineupsLoading(true);
    fetchEspnLineups(m)
      .then((res) => {
        if (alive) setLineups(res);
      })
      .finally(() => {
        if (alive) setLineupsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [activeTab, m, lineups?.fetched]);

  const timelineEvents = useMemo(() => {
    type TimelineItem = {
      id: string;
      minute: string;
      minNum: number;
      side: "home" | "away";
      kind: "goal" | "yellow" | "red";
      player: string;
      extra?: string;
    };
    const items: TimelineItem[] = [];
    details.homeGoals.forEach((g, idx) =>
      items.push({
        id: `hg-${idx}`,
        minute: g.minute || "—",
        minNum: parseMinuteNum(g.minute),
        side: "home",
        kind: "goal",
        player: g.scorer,
        extra: g.penalty ? tr("ر.ج") : g.ownGoal ? tr("عكسي") : undefined,
      }),
    );
    details.awayGoals.forEach((g, idx) =>
      items.push({
        id: `ag-${idx}`,
        minute: g.minute || "—",
        minNum: parseMinuteNum(g.minute),
        side: "away",
        kind: "goal",
        player: g.scorer,
        extra: g.penalty ? tr("ر.ج") : g.ownGoal ? tr("عكسي") : undefined,
      }),
    );
    details.homeCardEvents.forEach((c, idx) =>
      items.push({
        id: `hc-${idx}`,
        minute: c.minute || "—",
        minNum: parseMinuteNum(c.minute),
        side: "home",
        kind: c.card,
        player: c.player,
      }),
    );
    details.awayCardEvents.forEach((c, idx) =>
      items.push({
        id: `ac-${idx}`,
        minute: c.minute || "—",
        minNum: parseMinuteNum(c.minute),
        side: "away",
        kind: c.card,
        player: c.player,
      }),
    );
    return items.sort((a, b) => a.minNum - b.minNum);
  }, [details]);

  const totalYellow = details.homeYellowCards + details.awayYellowCards;
  const totalRed = details.homeRedCards + details.awayRedCards;
  const activeTeamLineup = lineupSide === "home" ? lineups?.home : lineups?.away;
  const pitchRows = useMemo(
    () => (activeTeamLineup ? buildPitchRows(activeTeamLineup.starters, activeTeamLineup.formation) : []),
    [activeTeamLineup],
  );

  const toggleTab = (tab: ActiveTab) => {
    setActiveTab((cur) => (cur === tab ? null : tab));
  };

  return (
    <div
      className={`rp-match-pro relative flex flex-col gap-1.5 rounded-2xl border px-3 py-2.5 transition-all ${
        goalBanner
          ? "rp-goal-card-glow border-primary bg-paper shadow-md"
          : isLive
            ? "border-primary/80 bg-paper shadow-sm"
            : "border-line bg-paper hover:border-primary/50"
      }`}
    >
      {/* Interactive Golden "جوووول!" Celebration Overlay Banner */}
      {goalBanner ? (
        <div className="rp-goal-banner relative -mx-1 -mt-0.5 mb-0.5 flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary px-3 py-1.5 text-ink shadow-sm">
          <span className="rp-goal-sparkle">✨</span>
          <span className="text-xs font-black tracking-wide sm:text-sm">
            ⚽ {tr("جوووول!")} {trv(goalBanner.team)}
            {goalBanner.scorer ? ` — ${trv(goalBanner.scorer)}` : ""}
          </span>
          <span className="rp-goal-sparkle">✨</span>
        </div>
      ) : null}

      {/* Top Meta Row: League + Live Pill / Date */}
      {showLeagueBadge || isLive ? (
        <div className="flex items-center justify-between gap-2 text-[10px] leading-none font-bold text-muted">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <span>{m.leagueBadge}</span>
            <span className="truncate">{trv(m.leagueNameAr)}</span>
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            {isLive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-alert px-2 py-0.5 text-[10px] font-extrabold text-white shadow-2xs">
                <span className="size-1.5 animate-ping rounded-full bg-white" />
                <span>{tr("مباشر")}</span>
                <span dir="ltr">{formattedLiveClock || m.statusTextAr}</span>
              </span>
            ) : (
              <span>{m.dateLabelAr}</span>
            )}
          </div>
        </div>
      ) : null}

      {/* Main Match Scoreboard Row */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 pt-0.5">
        {/* Home Team (Right in RTL) */}
        <div className="flex min-w-0 flex-col items-center text-center sm:items-start sm:text-start">
          <div className="flex items-center gap-1.5">
            {renderCrest(m.homeTeam, m.homeLogo)}
            <span className="truncate text-xs font-extrabold text-ink sm:text-sm">
              {trv(m.homeTeam)}
            </span>
          </div>

          {/* Home Goal Scorers */}
          {details.homeGoals.length > 0 ? (
            <div className="mt-1 flex flex-wrap justify-center gap-1 sm:justify-start">
              {details.homeGoals.map((g, idx) => (
                <button
                  key={`hg-${idx}-${g.minute}-${g.scorer}`}
                  type="button"
                  onClick={() => setGoalBanner({ team: m.homeTeam, scorer: g.scorer })}
                  title={tr("اضغط لعرض أنميشن الهدف")}
                  className="inline-flex items-center gap-0.5 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-bold text-ink transition hover:bg-primary-soft"
                >
                  <span className="text-[9px]">⚽</span>
                  <span className="max-w-24 truncate">{trv(g.scorer)}</span>
                  {g.minute ? (
                    <span dir="ltr" className="font-extrabold text-primary-ink">
                      {g.minute}
                    </span>
                  ) : null}
                  {g.penalty ? <span className="text-[8px] text-muted">({tr("ر.ج")})</span> : null}
                  {g.ownGoal ? <span className="text-[8px] text-alert">({tr("عكسي")})</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Center Score / Kickoff Pill */}
        <div className="flex flex-col items-center justify-center px-1">
          {isLive || isDone ? (
            <div
              dir="ltr"
              className={`rounded-xl px-2.5 py-1 text-base font-black tracking-wider sm:text-lg ${
                isLive
                  ? "bg-primary/20 text-ink ring-1 ring-primary/60"
                  : "bg-surface text-ink"
              }`}
            >
              {m.homeScore ?? 0} - {m.awayScore ?? 0}
            </div>
          ) : (
            <div
              dir="ltr"
              className="rounded-xl bg-primary px-2.5 py-1 text-xs font-black text-ink shadow-2xs"
            >
              {m.kickoffTimeAr}
            </div>
          )}
          <span className="mt-0.5 text-[9px] font-extrabold text-muted">
            {isLive
              ? details.periodTextAr || tr("الشوط الجاري")
              : isDone
                ? tr("انتهت")
                : m.statusTextAr || m.kickoffTimeAr}
          </span>
        </div>

        {/* Away Team (Left in RTL) */}
        <div className="flex min-w-0 flex-col items-center text-center sm:items-end sm:text-end">
          <div className="flex flex-row-reverse items-center gap-1.5 sm:flex-row">
            <span className="truncate text-xs font-extrabold text-ink sm:text-sm">
              {trv(m.awayTeam)}
            </span>
            {renderCrest(m.awayTeam, m.awayLogo)}
          </div>

          {/* Away Goal Scorers */}
          {details.awayGoals.length > 0 ? (
            <div className="mt-1 flex flex-wrap justify-center gap-1 sm:justify-end">
              {details.awayGoals.map((g, idx) => (
                <button
                  key={`ag-${idx}-${g.minute}-${g.scorer}`}
                  type="button"
                  onClick={() => setGoalBanner({ team: m.awayTeam, scorer: g.scorer })}
                  title={tr("اضغط لعرض أنميشن الهدف")}
                  className="inline-flex items-center gap-0.5 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-bold text-ink transition hover:bg-primary-soft"
                >
                  <span className="text-[9px]">⚽</span>
                  <span className="max-w-24 truncate">{trv(g.scorer)}</span>
                  {g.minute ? (
                    <span dir="ltr" className="font-extrabold text-primary-ink">
                      {g.minute}
                    </span>
                  ) : null}
                  {g.penalty ? <span className="text-[8px] text-muted">({tr("ر.ج")})</span> : null}
                  {g.ownGoal ? <span className="text-[8px] text-alert">({tr("عكسي")})</span> : null}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Compact Cards Summary Strip (Yellow & Red Cards) */}
      {(totalYellow > 0 || totalRed > 0 || isLive || isDone) ? (
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-line/50 pt-1.5 text-[10px] font-extrabold">
          <span
            dir="ltr"
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ${
              totalYellow > 0 ? "bg-[#FEF08A] text-[#854D0E]" : "bg-surface text-muted"
            }`}
          >
            🟨 {details.homeYellowCards} : {details.awayYellowCards}
          </span>
          {(totalRed > 0 || isLive) ? (
            <span
              dir="ltr"
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 ${
                totalRed > 0 ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-surface text-muted"
              }`}
            >
              🟥 {details.homeRedCards} : {details.awayRedCards}
            </span>
          ) : null}
          {totalScore > 0 ? (
            <button
              type="button"
              onClick={() =>
                setGoalBanner({
                  team:
                    details.homeGoals.length >= details.awayGoals.length
                      ? m.homeTeam
                      : m.awayTeam,
                  scorer:
                    details.homeGoals[details.homeGoals.length - 1]?.scorer ??
                    details.awayGoals[details.awayGoals.length - 1]?.scorer,
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-primary-ink transition hover:bg-primary hover:text-ink"
            >
              <Sparkles className="size-3" />
              {tr("جوووول!")}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Interactive Tabs Bar: الأحداث | التشكيلة | البطاقات + Stream Button */}
      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-line/60 pt-1.5">
        <div className="grid flex-1 grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => toggleTab("events")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
              activeTab === "events"
                ? "bg-primary text-ink shadow-2xs"
                : "bg-surface text-muted hover:text-ink"
            }`}
          >
            <Clock className="size-3" />
            <span>{tr("الأحداث")}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleTab("lineup")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
              activeTab === "lineup"
                ? "bg-primary text-ink shadow-2xs"
                : "bg-surface text-muted hover:text-ink"
            }`}
          >
            <Users className="size-3" />
            <span>{tr("التشكيلة")}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleTab("cards")}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-extrabold transition ${
              activeTab === "cards"
                ? "bg-primary text-ink shadow-2xs"
                : "bg-surface text-muted hover:text-ink"
            }`}
          >
            <span>🟨</span>
            <span>{tr("البطاقات")}</span>
          </button>
        </div>

        {streamUrl ? (
          <button
            type="button"
            onClick={() => setWatchOpen((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-[10px] font-extrabold text-white shadow-2xs transition ${
              watchOpen ? "bg-ink" : "bg-[#DC2626] hover:bg-[#B91C1C]"
            }`}
          >
            <Tv className="size-3" />
            {watchOpen ? tr("إغلاق") : tr("بث مباشر")}
          </button>
        ) : null}
      </div>

      {/* Tab 1: Match Timeline Events (الخط الزمني للمباراة) */}
      {activeTab === "events" ? (
        <div className="mt-1 rounded-xl border border-line/70 bg-surface/60 p-2.5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold text-ink">
            <span>{tr("الخط الزمني للمباراة")}</span>
            <span className="text-[10px] font-bold text-muted">
              {timelineEvents.length} {tr("أحداث")}
            </span>
          </div>
          {timelineEvents.length > 0 ? (
            <div className="space-y-1.5">
              {timelineEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-paper px-2 py-1 text-[11px] shadow-2xs"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span dir="ltr" className="w-8 shrink-0 text-center font-black text-primary-ink">
                      {ev.minute}
                    </span>
                    <span>{ev.kind === "goal" ? "⚽" : ev.kind === "yellow" ? "🟨" : "🟥"}</span>
                    <span className="truncate font-extrabold text-ink">{trv(ev.player)}</span>
                    {ev.extra ? (
                      <span className="rounded bg-surface px-1 text-[9px] font-bold text-muted">
                        {ev.extra}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-[9px] font-bold text-muted">
                    {trv(ev.side === "home" ? m.homeTeam : m.awayTeam)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-2 text-center text-[11px] font-bold text-muted">
              {tr("لا توجد أهداف أو أحداث مسجّلة حتى الآن.")}
            </p>
          )}
        </div>
      ) : null}

      {/* Tab 2: Interactive Tactical Lineup Pitch (عرض التشكيلة) */}
      {activeTab === "lineup" ? (
        <div className="mt-1 rounded-xl border border-line/70 bg-surface/60 p-2.5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
            <div className="inline-flex rounded-xl bg-paper p-0.5 ring-1 ring-line">
              <button
                type="button"
                onClick={() => setLineupSide("home")}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold transition ${
                  lineupSide === "home" ? "bg-primary text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {trv(m.homeTeam)}
              </button>
              <button
                type="button"
                onClick={() => setLineupSide("away")}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold transition ${
                  lineupSide === "away" ? "bg-primary text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {trv(m.awayTeam)}
              </button>
            </div>
            {activeTeamLineup ? (
              <span dir="ltr" className="rounded-lg bg-paper px-2 py-0.5 text-[10px] font-black text-ink ring-1 ring-line">
                {tr("خطة:")} {activeTeamLineup.formation}
              </span>
            ) : null}
          </div>

          {lineupsLoading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs font-bold text-muted">
              <Loader2 className="size-4 animate-spin text-primary-ink" />
              <span>{tr("جاري تحميل التشكيلة الرسمية...")}</span>
            </div>
          ) : activeTeamLineup && pitchRows.length > 0 ? (
            <div className="space-y-2">
              {/* Tactical Pitch */}
              <div className="rp-pitch relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[#15803D]/40 bg-gradient-to-b from-[#166534] via-[#15803D] to-[#166534] px-2 py-3 text-white shadow-inner">
                {/* Subtle pitch markings */}
                <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px bg-white/25" />
                <div className="pointer-events-none absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25" />
                <div className="pointer-events-none absolute inset-x-12 bottom-0 h-8 border-x border-t border-white/25" />
                <div className="pointer-events-none absolute inset-x-12 top-0 h-8 border-x border-b border-white/25" />

                {pitchRows.map((row, rIdx) => (
                  <div
                    key={`row-${rIdx}`}
                    className="relative z-10 flex items-center justify-around gap-1"
                  >
                    {row.map((player, pIdx) => (
                      <div
                        key={`p-${rIdx}-${pIdx}-${player.name}`}
                        className="flex min-w-0 max-w-[74px] flex-col items-center text-center"
                      >
                        <span
                          className={`grid size-7 place-items-center rounded-full text-[11px] font-black shadow-sm ring-2 ring-white/80 ${
                            lineupSide === "home"
                              ? "bg-primary text-ink"
                              : "bg-ink text-white"
                          }`}
                        >
                          {player.jersey}
                        </span>
                        <span className="mt-0.5 max-w-full truncate rounded bg-black/45 px-1 py-0.5 text-[9px] font-bold leading-none text-white">
                          {trv(player.name)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Substitutes Strip */}
              {activeTeamLineup.subs.length > 0 ? (
                <div className="rounded-xl bg-paper p-2 ring-1 ring-line/60">
                  <div className="mb-1 text-[10px] font-extrabold text-muted">{tr("البدلاء")}</div>
                  <div className="flex flex-wrap gap-1">
                    {activeTeamLineup.subs.map((sub, idx) => (
                      <span
                        key={`sub-${idx}-${sub.name}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-surface px-1.5 py-0.5 text-[10px] font-bold text-ink"
                      >
                        <span className="font-black text-primary-ink">{sub.jersey}</span>
                        <span>{trv(sub.name)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="py-4 text-center text-[11px] font-bold text-muted">
              {tr("التشكيلة الرسمية غير متوفرة حالياً لهذه المباراة (تُنشر عادةً قبل انطلاق المباراة بساعة).")}
            </p>
          )}
        </div>
      ) : null}

      {/* Tab 3: Yellow & Red Cards Breakdown (البطاقات) */}
      {activeTab === "cards" ? (
        <div className="mt-1 rounded-xl border border-line/70 bg-surface/60 p-2.5">
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                {
                  team: m.homeTeam,
                  yellow: details.homeYellowCards,
                  red: details.homeRedCards,
                  events: details.homeCardEvents,
                },
                {
                  team: m.awayTeam,
                  yellow: details.awayYellowCards,
                  red: details.awayRedCards,
                  events: details.awayCardEvents,
                },
              ] as const
            ).map((side) => (
              <div key={side.team} className="rounded-xl bg-paper p-2 ring-1 ring-line/60">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-extrabold text-ink">
                  <span className="truncate">{trv(side.team)}</span>
                  <span dir="ltr" className="shrink-0 text-[10px]">
                    🟨{side.yellow} 🟥{side.red}
                  </span>
                </div>
                {side.events.length > 0 ? (
                  <div className="space-y-1">
                    {side.events.map((c, idx) => (
                      <div
                        key={`ce-${idx}-${c.player}`}
                        className="flex items-center justify-between text-[10px] font-bold"
                      >
                        <span className="truncate text-ink">
                          {c.card === "yellow" ? "🟨" : "🟥"} {trv(c.player)}
                        </span>
                        <span dir="ltr" className="font-extrabold text-primary-ink">
                          {c.minute}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-muted">{tr("بدون بطاقات مسجّلة")}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Channel / Venue / Clean Note Meta */}
      {(channel || m.venue || cleanNote) ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold text-muted">
          {channel ? <span className="truncate">📺 {trv(channel)}</span> : null}
          {m.venue ? <span className="truncate">🏟️ {trv(m.venue)}</span> : null}
          {cleanNote ? <span className="truncate">{trv(cleanNote)}</span> : null}
        </div>
      ) : null}

      {/* Live Stream Player Drawer */}
      {watchOpen && streamUrl && embed ? (
        <div className="mt-1 overflow-hidden rounded-2xl border border-line bg-black text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-ink px-3 py-1.5 text-xs font-extrabold text-paper">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 animate-ping rounded-full bg-[#DC2626]" />
              {tr("بث مباشر:")} {trv(m.homeTeam)} × {trv(m.awayTeam)}
            </span>
            <a
              href={streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/25"
            >
              <span>{tr("فتح في نافذة مستقلة")}</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
          <div className="relative aspect-video w-full bg-black">
            {embed.type === "video" ? (
              <video
                src={embed.src}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <iframe
                src={embed.src}
                title={`${m.homeTeam} vs ${m.awayTeam}`}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
