import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  Sparkles,
  Tv,
  Users,
} from "lucide-react";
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

const ARABIC_CLUB_MAP: Record<string, string> = {
  // Saudi Pro League (دوري روشن)
  "al hilal": "الهلال",
  "al-hilal": "الهلال",
  "al nassr": "النصر",
  "al-nassr": "النصر",
  "al ittihad": "الاتحاد",
  "al-ittihad": "الاتحاد",
  "al ahli": "الأهلي",
  "al-ahli": "الأهلي",
  "al ahli saudi": "الأهلي",
  "al shabab": "الشباب",
  "al-shabab": "الشباب",
  "al riyadh": "الرياض",
  "al-riyadh": "الرياض",
  "al ettifaq": "الاتفاق",
  "al-ettifaq": "الاتفاق",
  "alettifaq": "الاتفاق",
  "al taawoun": "التعاون",
  "al-taawoun": "التعاون",
  "al fateh": "الفتح",
  "al-fateh": "الفتح",
  "al fayha": "الفيحاء",
  "al-fayha": "الفيحاء",
  "al raed": "الرائد",
  "al-raed": "الرائد",
  "al khaleej": "الخليج",
  "al-khaleej": "الخليج",
  "al wehda": "الوحدة",
  "al-wehda": "الوحدة",
  "al okhdood": "الأخدود",
  "al-okhdood": "الأخدود",
  "al orobah": "العروبة",
  "al-orobah": "العروبة",
  "al kholood": "الخلود",
  "al-kholood": "الخلود",
  "al qadsiah": "القادسية",
  "al-qadsiah": "القادسية",
  "al qadisiyah": "القادسية",
  "damac": "ضمك",
  "damac fc": "ضمك",
  "abha": "أبها",
  "al tai": "الطائي",
  "neom": "نيوم",
  // La Liga
  "real madrid": "ريال مدريد",
  "barcelona": "برشلونة",
  "fc barcelona": "برشلونة",
  "atletico madrid": "أتلتيكو مدريد",
  "atlético madrid": "أتلتيكو مدريد",
  "athletic club": "أتلتيك بلباو",
  "athletic bilbao": "أتلتيك بلباو",
  "real sociedad": "ريال سوسيداد",
  "real betis": "ريال بيتيس",
  "villarreal": "فياريال",
  "sevilla": "إشبيلية",
  "valencia": "فالنسيا",
  "girona": "جيرونا",
  "celta vigo": "سلتا فيغو",
  "osasuna": "أوساسونا",
  "getafe": "خيتافي",
  "mallorca": "مايوركا",
  "rayo vallecano": "رايو فايكانو",
  "las palmas": "لاس بالماس",
  "espanyol": "إسبانيول",
  "alaves": "ألافيس",
  "leganes": "ليغانيس",
  "real valladolid": "بلد الوليد",
  // Premier League
  "manchester city": "مانشستر سيتي",
  "liverpool": "ليفربول",
  "arsenal": "أرسنال",
  "chelsea": "تشيلسي",
  "manchester united": "مانشستر يونايتد",
  "tottenham hotspur": "توتنهام",
  "tottenham": "توتنهام",
  "newcastle united": "نيوكاسل",
  "aston villa": "أستون فيلا",
  "brighton": "برايتون",
  "brighton & hove albion": "برايتون",
  "west ham united": "وست هام",
  "fulham": "فولهام",
  "brentford": "برينتفورد",
  "crystal palace": "كريستال بالاس",
  "bournemouth": "بورنموث",
  "AFC bournemouth": "بورنموث",
  "nottingham forest": "نوتنغهام فورست",
  "everton": "إيفرتون",
  "wolverhampton wanderers": "وولفرهامبتون",
  "wolves": "وولفرهامبتون",
  "leicester city": "ليستر سيتي",
  "ipswich town": "إبسويتش تاون",
  "southampton": "ساوثهامبتون",
  // Serie A, Bundesliga, Ligue 1 & UCL
  "inter milan": "إنتر ميلان",
  "internazionale": "إنتر ميلان",
  "inter": "إنتر ميلان",
  "ac milan": "ميلان",
  "milan": "ميلان",
  "juventus": "يوفنتوس",
  "napoli": "نابولي",
  "as roma": "روما",
  "roma": "روما",
  "lazio": "لاتسيو",
  "atalanta": "أتالانتا",
  "fiorentina": "فيورنتينا",
  "bologna": "بولونيا",
  "torino": "تورينو",
  "como": "كومو",
  "bayern munich": "بايرن ميونخ",
  "fc bayern münchen": "بايرن ميونخ",
  "borussia dortmund": "بوروسيا دورتموند",
  "bayer leverkusen": "باير ليفركوزن",
  "rb leipzig": "لايبزيغ",
  "stuttgart": "شتوتغارت",
  "eintracht frankfurt": "آينتراخت فرانكفورت",
  "paris saint-germain": "باريس سان جيرمان",
  "psg": "باريس سان جيرمان",
  "marseille": "مارسيليا",
  "olympique de marseille": "مارسيليا",
  "monaco": "موناكو",
  "as monaco": "موناكو",
  "lyon": "ليون",
  "lille": "ليل",
  "benfica": "بنفيكا",
  "porto": "بورتو",
  "sporting cp": "سبورتينغ لشبونة",
  "ajax": "أياكس",
  "psv eindhoven": "آيندهوفن",
  "galatasaray": "غلطة سراي",
  "fenerbahce": "فنربخشة",
  // Local / Ligat Ha'Al & Leumit
  "maccabi tel aviv": "مكابي تل أبيب",
  "maccabi haifa": "مكابي حيفا",
  "hapoel beer sheva": "هبوعيل بئر السبع",
  "hapoel be'er sheva": "هبوعيل بئر السبع",
  "beitar jerusalem": "بيتار القدس",
  "bnei sakhnin": "اتحاد أبناء سخنين",
  "ihud bnei sakhnin": "اتحاد أبناء سخنين",
  "maccabi bnei reineh": "مكابي أبناء الرينة",
  "hapoel haifa": "هبوعيل حيفا",
  "maccabi netanya": "مكابي نتانيا",
  "hapoel jerusalem": "هبوعيل القدس",
  "hapoel tel aviv": "هبوعيل تل أبيب",
  "ashdod": "م.س أشدود",
  "fc ashdod": "م.س أشدود",
  "ironi tiberias": "عيروني طبريا",
  "ironi kiryat shmona": "كريات شمونة",
  "maccabi petah tikva": "مكابي بيتح تكفا",
  "hapoel hadera": "هبوعيل الخضيرة",
};

export function translateClubNameAr(raw: string): string {
  const clean = String(raw ?? "").trim();
  if (!clean) return "";
  const lower = clean
    .toLowerCase()
    .replace(/\bfc\b|\bsc\b|\bcf\b|\bsfc\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (ARABIC_CLUB_MAP[clean.toLowerCase()]) return ARABIC_CLUB_MAP[clean.toLowerCase()];
  if (ARABIC_CLUB_MAP[lower]) return ARABIC_CLUB_MAP[lower];
  return trv(clean);
}

export function formatKickoffCountdownAr(kickoffIso: string, fallbackLabel?: string): string {
  const ms = Date.parse(kickoffIso);
  if (!Number.isFinite(ms)) return fallbackLabel || "";
  const diffMin = Math.round((ms - Date.now()) / 60_000);
  if (diffMin <= -115) return tr("انتهت");
  if (diffMin <= 0) return tr("تنطلق الآن");
  if (diffMin < 60) return `${tr("تبدأ خلال")} ${diffMin} ${tr("دقيقة")}`;
  const hrs = Math.floor(diffMin / 60);
  const remMin = diffMin % 60;
  if (hrs === 1) {
    return remMin >= 10
      ? `${tr("تبدأ بعد ساعة و")}${remMin} ${tr("د")}`
      : tr("تبدأ بعد ساعة");
  }
  if (hrs === 2) return tr("تبدأ بعد ساعتين");
  if (hrs <= 10) return `${tr("تبدأ بعد")} ${hrs} ${tr("ساعات")}`;
  if (hrs < 24) return `${tr("تبدأ بعد")} ${hrs} ${tr("ساعة")}`;
  return fallbackLabel || "";
}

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
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(
      ids.leagueId,
    )}/summary?event=${encodeURIComponent(ids.eventId)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("espn_summary_failed");
    const data: unknown = await res.json();
    const rosters = Array.isArray((data as { rosters?: unknown[] })?.rosters)
      ? ((data as { rosters: Record<string, unknown>[] }).rosters ?? [])
      : [];

    const parseRoster = (
      r: Record<string, unknown> | null,
      fallbackName: string,
    ): TeamLineupData | null => {
      if (!r || !Array.isArray(r.roster) || r.roster.length === 0) return null;
      const formation = String(r.formation ?? "4-3-3");
      const starters: LineupPlayer[] = [];
      const subs: LineupPlayer[] = [];

      for (const rawP of r.roster as Record<string, unknown>[]) {
        const athlete = (rawP?.athlete ?? {}) as Record<string, unknown>;
        const name = String(
          athlete.shortName ?? athlete.displayName ?? rawP?.displayName ?? "",
        ).trim();
        if (!name) continue;
        const jersey = String(rawP?.jersey ?? athlete.jersey ?? "").trim();
        const posObj = (rawP?.position ?? {}) as Record<string, unknown>;
        const pos = String(posObj.abbreviation ?? posObj.name ?? "").toUpperCase();
        const starter = Boolean(rawP?.starter);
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
      home: parseRoster(homeRoster, translateClubNameAr(m.homeTeam)),
      away: parseRoster(awayRoster, translateClubNameAr(m.awayTeam)),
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
  variant?: "stadium" | "card";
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
  variant = "card",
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
  const isStadium = variant === "stadium";

  const homeNameAr = translateClubNameAr(m.homeTeam);
  const awayNameAr = translateClubNameAr(m.awayTeam);

  const [watchOpen, setWatchOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(null);
  const [lineupSide, setLineupSide] = useState<"home" | "away">("home");
  const [lineups, setLineups] = useState<MatchLineupsPayload | null>(null);
  const [lineupsLoading, setLineupsLoading] = useState(false);
  const [reminded, setReminded] = useState(false);

  // Interactive "جوووول!" celebration state
  const [goalBanner, setGoalBanner] = useState<{ team: string; scorer?: string } | null>(null);
  const prevScoreRef = useRef<{ id: string; home: number; away: number }>({
    id: m.id,
    home: m.homeScore ?? 0,
    away: m.awayScore ?? 0,
  });

  useEffect(() => {
    setWatchOpen(false);
    setActiveTab(null);
  }, [m.id]);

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
        team: homeScored ? homeNameAr : awayNameAr,
        scorer: latestScorer,
      });
    }
    prevScoreRef.current = { id: m.id, home: curHome, away: curAway };
  }, [
    m.id,
    m.homeScore,
    m.awayScore,
    homeNameAr,
    awayNameAr,
    isLive,
    details.homeGoals,
    details.awayGoals,
  ]);

  useEffect(() => {
    if (!goalBanner) return;
    const t = setTimeout(() => setGoalBanner(null), 6500);
    return () => clearTimeout(t);
  }, [goalBanner]);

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
    () =>
      activeTeamLineup
        ? buildPitchRows(activeTeamLineup.starters, activeTeamLineup.formation)
        : [],
    [activeTeamLineup],
  );

  const countdownAr = useMemo(
    () => formatKickoffCountdownAr(m.kickoffIso, m.dateLabelAr),
    [m.kickoffIso, m.dateLabelAr],
  );

  const toggleTab = (tab: ActiveTab) => {
    setActiveTab((cur) => (cur === tab ? null : tab));
  };

  // Shared expandable drawers (Live Stream Embed + Events + Pitch Lineups + Cards)
  const renderExpandableDrawers = (darkTheme: boolean) => (
    <>
      {/* Embedded Live Stream Player */}
      {watchOpen && streamUrl ? (
        <div
          className={`mt-2.5 overflow-hidden rounded-2xl border ${
            darkTheme ? "border-white/15 bg-black" : "border-slate-200 bg-black"
          }`}
        >
          {embed?.type === "iframe" ? (
            <iframe
              src={embed.src}
              title={`${homeNameAr} vs ${awayNameAr}`}
              className="aspect-video w-full border-0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : embed?.type === "video" ? (
            <video src={embed.src} controls autoPlay playsInline className="aspect-video w-full" />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-5 text-center text-white">
              <Tv className="size-6 text-[#FACC15]" />
              <p className="text-xs font-bold">{tr("البث المباشر متاح في نافذة المشغل الخارجي")}</p>
              <a
                href={streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A]"
              >
                <span>{tr("فتح البث المباشر الآن")}</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>
          )}
        </div>
      ) : null}

      {/* Events Tab */}
      {activeTab === "events" ? (
        <div
          className={`mt-2.5 rounded-2xl border p-3 text-xs ${
            darkTheme
              ? "border-white/12 bg-white/[0.06] text-slate-100"
              : "border-slate-200 bg-slate-50 text-ink"
          }`}
        >
          {timelineEvents.length === 0 ? (
            <p className="py-2 text-center text-[11px] font-bold opacity-75">
              {isLive || isDone
                ? tr("لا توجد أهداف أو بطاقات مسجّلة حتى الآن")
                : tr("ستظهر أحداث المباراة والأهداف فور انطلاق صافرة البداية")}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {timelineEvents.map((ev) => (
                <li
                  key={ev.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 ${
                    darkTheme ? "bg-white/[0.05]" : "bg-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-extrabold">
                    <span>
                      {ev.kind === "goal" ? "⚽" : ev.kind === "red" ? "🟥" : "🟨"}
                    </span>
                    <span>{trv(ev.player)}</span>
                    {ev.extra ? (
                      <span className="text-[10px] opacity-75">({ev.extra})</span>
                    ) : null}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] font-bold opacity-80">
                    <span>{ev.side === "home" ? homeNameAr : awayNameAr}</span>
                    <span
                      dir="ltr"
                      className="rounded-md bg-[#FACC15]/20 px-1.5 py-0.5 font-black text-[#FACC15]"
                    >
                      {ev.minute}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {/* Pitch Lineup Tab */}
      {activeTab === "lineup" ? (
        <div
          className={`mt-2.5 rounded-2xl border p-3 text-xs ${
            darkTheme
              ? "border-white/12 bg-white/[0.06] text-white"
              : "border-slate-200 bg-slate-50 text-ink"
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setLineupSide("home")}
                className={`rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
                  lineupSide === "home"
                    ? "bg-[#FACC15] text-[#0F172A]"
                    : darkTheme
                      ? "bg-white/10 text-slate-300"
                      : "bg-white text-slate-600"
                }`}
              >
                {homeNameAr}
              </button>
              <button
                type="button"
                onClick={() => setLineupSide("away")}
                className={`rounded-xl px-3 py-1 text-[11px] font-extrabold transition ${
                  lineupSide === "away"
                    ? "bg-[#FACC15] text-[#0F172A]"
                    : darkTheme
                      ? "bg-white/10 text-slate-300"
                      : "bg-white text-slate-600"
                }`}
              >
                {awayNameAr}
              </button>
            </div>
            {activeTeamLineup?.formation ? (
              <span
                dir="ltr"
                className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[11px] font-black text-emerald-400"
              >
                {activeTeamLineup.formation}
              </span>
            ) : null}
          </div>

          {lineupsLoading ? (
            <div className="flex items-center justify-center gap-2 py-5 text-xs font-bold opacity-80">
              <Loader2 className="size-4 animate-spin text-[#FACC15]" />
              <span>{tr("جاري جلب التشكيلة الرسمية…")}</span>
            </div>
          ) : activeTeamLineup && pitchRows.length > 0 ? (
            <div className="space-y-2 rounded-2xl border border-emerald-500/30 bg-gradient-to-b from-emerald-950/90 via-emerald-900/85 to-emerald-950/90 p-3 text-white">
              {pitchRows.map((row, rIdx) => (
                <div key={rIdx} className="flex items-center justify-around gap-1 py-1">
                  {row.map((pl, pIdx) => (
                    <div key={`${pl.jersey}-${pIdx}`} className="flex flex-col items-center text-center">
                      <span className="grid size-7 place-items-center rounded-full border border-[#FACC15]/70 bg-[#0F172A] text-[10px] font-black text-[#FACC15] shadow-xs">
                        {pl.jersey}
                      </span>
                      <span className="mt-0.5 max-w-18 truncate text-[10px] font-bold text-white">
                        {pl.name}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-3 text-center text-[11px] font-bold opacity-75">
              {tr("تُنشر التشكيلة الرسمية قبل انطلاق المباراة بحوالي 45 دقيقة")}
            </p>
          )}
        </div>
      ) : null}

      {/* Cards Summary Tab */}
      {activeTab === "cards" ? (
        <div
          className={`mt-2.5 grid grid-cols-2 gap-2 rounded-2xl border p-3 text-xs ${
            darkTheme
              ? "border-white/12 bg-white/[0.06] text-slate-100"
              : "border-slate-200 bg-slate-50 text-ink"
          }`}
        >
          <div className="rounded-xl bg-black/15 p-2.5 text-center">
            <p className="truncate text-[11px] font-extrabold opacity-80">{homeNameAr}</p>
            <p className="mt-1 text-sm font-black">
              🟨 {details.homeYellowCards} &nbsp; 🟥 {details.homeRedCards}
            </p>
          </div>
          <div className="rounded-xl bg-black/15 p-2.5 text-center">
            <p className="truncate text-[11px] font-extrabold opacity-80">{awayNameAr}</p>
            <p className="mt-1 text-sm font-black">
              🟨 {details.awayYellowCards} &nbsp; 🟥 {details.awayRedCards}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );

  // ==========================================================================
  // VARIANT 1: DARK STADIUM HERO CARD (النموذج 1: بطاقة الملعب الداكنة — ستايل بث مباشر)
  // ==========================================================================
  if (isStadium) {
    const homeGoalSummary = details.homeGoals
      .map((g) => `${trv(g.scorer)}${g.minute ? ` ${g.minute}` : ""}`)
      .join("، ");
    const awayGoalSummary = details.awayGoals
      .map((g) => `${trv(g.scorer)}${g.minute ? ` ${g.minute}` : ""}`)
      .join("، ");
    const hasGoals = Boolean(homeGoalSummary || awayGoalSummary);

    const handlePrimaryStadiumCta = () => {
      if (streamUrl) {
        if (embed) {
          setWatchOpen((v) => !v);
        } else if (typeof window !== "undefined") {
          window.open(streamUrl, "_blank", "noopener,noreferrer");
        }
        return;
      }
      setActiveTab((cur) => (cur ? null : isLive || isDone ? "events" : "lineup"));
    };

    return (
      <div
        className="relative overflow-hidden rounded-[26px] border border-slate-800/90 bg-gradient-to-b from-[#0F172A] via-[#132038] to-[#0B1220] p-4 text-white shadow-[0_14px_34px_rgba(15,23,42,0.24)]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 16% 4%, rgba(250, 204, 21, 0.17), transparent 46%), radial-gradient(circle at 84% 4%, rgba(56, 189, 248, 0.15), transparent 46%), linear-gradient(180deg, #0F172A 0%, #132038 54%, #0B1220 100%)",
        }}
      >
        {/* Subtle Decorative Stadium Pitch Arc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 -top-16 h-32 rounded-full border border-white/[0.06]"
        />

        {/* Interactive Golden "جوووول!" Celebration Banner */}
        {goalBanner ? (
          <div className="mb-3 flex items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] shadow-md">
            <Sparkles className="size-4" />
            <span>
              ⚽ {tr("جوووول!")} {goalBanner.team}
              {goalBanner.scorer ? ` — ${trv(goalBanner.scorer)}` : ""}
            </span>
          </div>
        ) : null}

        {/* Top Center Live / Match Status Badge + League Subtitle */}
        <div className="flex flex-col items-center text-center">
          {isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 py-1 text-xs font-black text-white shadow-[0_0_20px_rgba(220,38,38,0.5)]">
              <span className="size-2 animate-ping rounded-full bg-white" />
              <span>{tr("مباشر")}</span>
              <span dir="ltr">{formattedLiveClock || m.statusTextAr}</span>
            </span>
          ) : isDone ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-extrabold text-slate-200">
              <span>{tr("انتهت المباراة")}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/35 bg-[#FACC15]/15 px-3.5 py-1 text-[11px] font-extrabold text-[#FACC15]">
              <Clock className="size-3" />
              <span>{countdownAr || m.dateLabelAr || tr("مباراة اليوم")}</span>
            </span>
          )}

          {showLeagueBadge ? (
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
              <span>{m.leagueBadge}</span>
              <span>{trv(m.leagueNameAr)}</span>
              {channel ? (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#FACC15]">📺 {channel}</span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>

        {/* Main Stadium Scoreboard Row: Home Crest | Bold Gold Score/Time | Away Crest */}
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {/* Home Team (Right in RTL) */}
          <div className="flex min-w-0 flex-col items-center text-center">
            <div className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/10 p-2 shadow-inner backdrop-blur-xs sm:size-16 [&_img]:size-10 [&_img]:object-contain sm:[&_img]:size-11">
              {renderCrest(homeNameAr, m.homeLogo)}
            </div>
            <span className="mt-2 line-clamp-1 max-w-full text-xs font-black text-white sm:text-sm">
              {homeNameAr}
            </span>
          </div>

          {/* Center Golden Score / Kickoff Display (NO duplicate time!) */}
          <div className="flex flex-col items-center justify-center px-1 text-center">
            {isLive || isDone ? (
              <>
                <div
                  dir="ltr"
                  className="text-3xl font-black tracking-wider text-[#FACC15] drop-shadow-[0_2px_14px_rgba(250,204,21,0.3)] sm:text-4xl"
                >
                  {m.homeScore ?? 0} <span className="text-white/45">-</span> {m.awayScore ?? 0}
                </div>
                <span className="mt-1 text-[10px] font-bold text-slate-300">
                  {isLive
                    ? details.periodTextAr || tr("الشوط الجاري")
                    : tr("النتيجة النهائية")}
                </span>
              </>
            ) : (
              <>
                <div
                  dir="ltr"
                  className="rounded-2xl border border-[#FACC15]/35 bg-white/[0.07] px-3.5 py-1.5 text-2xl font-black tracking-wide text-[#FACC15] shadow-inner sm:text-3xl"
                >
                  {m.kickoffTimeAr}
                </div>
                <span className="mt-1 text-[10px] font-bold text-slate-400">
                  {m.dateLabelAr || tr("بتوقيت القدس")}
                </span>
              </>
            )}
          </div>

          {/* Away Team (Left in RTL) */}
          <div className="flex min-w-0 flex-col items-center text-center">
            <div className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/10 p-2 shadow-inner backdrop-blur-xs sm:size-16 [&_img]:size-10 [&_img]:object-contain sm:[&_img]:size-11">
              {renderCrest(awayNameAr, m.awayLogo)}
            </div>
            <span className="mt-2 line-clamp-1 max-w-full text-xs font-black text-white sm:text-sm">
              {awayNameAr}
            </span>
          </div>
        </div>

        {/* Scorers / Stadium / Note Line */}
        {hasGoals || m.venue || cleanNote ? (
          <div className="mt-3 truncate border-t border-white/10 pt-2.5 text-center text-[11px] font-semibold text-slate-300">
            {hasGoals ? (
              <span>
                {homeGoalSummary ? `⚽ ${homeGoalSummary}` : ""}
                {homeGoalSummary && awayGoalSummary ? "  |  " : ""}
                {awayGoalSummary ? `⚽ ${awayGoalSummary}` : ""}
              </span>
            ) : (
              <span>{cleanNote || (m.venue ? `🏟️ ${m.venue}` : "")}</span>
            )}
          </div>
        ) : null}

        {/* Prominent Full-Width Yellow CTA Button (Exact Model 1 Signature!) */}
        <div className="mt-3.5 space-y-2">
          <button
            type="button"
            onClick={handlePrimaryStadiumCta}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-4 py-2.5 text-xs font-black text-[#0F172A] shadow-[0_6px_20px_rgba(250,204,21,0.25)] transition hover:bg-[#EAB308] sm:text-sm"
          >
            <span className="grid size-5 place-items-center rounded-full bg-[#DC2626] text-white">
              <Play className="size-2.5 fill-current" />
            </span>
            <span>
              {streamUrl
                ? watchOpen
                  ? tr("إخفاء مشغل البث المباشر")
                  : tr("بث مباشر")
                : isLive
                  ? tr("بث مباشر وأحداث المباراة")
                  : tr("تفاصيل المباراة والتشكيلة")}
            </span>
          </button>

          {/* Frosted Dark Quick-Action Pills: Events | Lineup | Cards */}
          <div className="grid grid-cols-3 gap-1.5 text-[11px] font-extrabold">
            <button
              type="button"
              onClick={() => toggleTab("events")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                activeTab === "events"
                  ? "bg-white text-[#0F172A]"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/15"
              }`}
            >
              <Clock className="size-3.5" />
              <span>{tr("الأحداث")}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTab("lineup")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                activeTab === "lineup"
                  ? "bg-white text-[#0F172A]"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/15"
              }`}
            >
              <Users className="size-3.5" />
              <span>{tr("التشكيلة")}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleTab("cards")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-1.5 transition ${
                activeTab === "cards"
                  ? "bg-white text-[#0F172A]"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/15"
              }`}
            >
              <span className="inline-block size-2.5 rounded-[2px] bg-[#FACC15]" />
              <span>
                {tr("البطاقات")}
                {totalYellow + totalRed > 0 ? ` (${totalYellow + totalRed})` : ""}
              </span>
            </button>
          </div>
        </div>

        {renderExpandableDrawers(true)}
      </div>
    );
  }

  // ==========================================================================
  // VARIANT 2: CLEAN MODERN APP CARD (for /sports-news full grid)
  // ==========================================================================
  return (
    <div
      className={`rp-match-pro relative flex flex-col gap-2 rounded-2xl border p-3.5 transition-all ${
        isLive
          ? "border-[#EAB308] bg-white shadow-sm"
          : "border-slate-200/90 bg-white hover:border-[#FACC15]"
      }`}
    >
      {showLeagueBadge || isLive ? (
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
          <span className="inline-flex min-w-0 items-center gap-1 truncate">
            <span>{m.leagueBadge}</span>
            <span className="truncate">{trv(m.leagueNameAr)}</span>
          </span>
          {isLive ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10px] font-black text-white">
              <span className="size-1.5 animate-ping rounded-full bg-white" />
              <span>{tr("مباشر")}</span>
              <span dir="ltr">{formattedLiveClock || m.statusTextAr}</span>
            </span>
          ) : (
            <span>{countdownAr || m.dateLabelAr}</span>
          )}
        </div>
      ) : null}

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="shrink-0 [&_img]:size-8 [&_img]:object-contain">
            {renderCrest(homeNameAr, m.homeLogo)}
          </div>
          <span className="truncate text-xs font-extrabold text-[#0F172A] sm:text-sm">
            {homeNameAr}
          </span>
        </div>

        <div className="flex flex-col items-center px-1.5">
          {isLive || isDone ? (
            <div
              dir="ltr"
              className={`rounded-xl px-2.5 py-1 text-sm font-black sm:text-base ${
                isLive
                  ? "bg-[#FEF9C3] text-[#0F172A] ring-1 ring-[#EAB308]"
                  : "bg-slate-100 text-[#0F172A]"
              }`}
            >
              {m.homeScore ?? 0} - {m.awayScore ?? 0}
            </div>
          ) : (
            <div
              dir="ltr"
              className="rounded-xl bg-[#FACC15] px-2.5 py-1 text-xs font-black text-[#0F172A]"
            >
              {m.kickoffTimeAr}
            </div>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="truncate text-xs font-extrabold text-[#0F172A] sm:text-sm">
            {awayNameAr}
          </span>
          <div className="shrink-0 [&_img]:size-8 [&_img]:object-contain">
            {renderCrest(awayNameAr, m.awayLogo)}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 text-[11px] font-bold">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleTab("events")}
            className={`rounded-lg px-2 py-1 transition ${
              activeTab === "events"
                ? "bg-[#0F172A] text-[#FACC15]"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {tr("الأحداث")}
          </button>
          <button
            type="button"
            onClick={() => toggleTab("lineup")}
            className={`rounded-lg px-2 py-1 transition ${
              activeTab === "lineup"
                ? "bg-[#0F172A] text-[#FACC15]"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {tr("التشكيلة")}
          </button>
          <button
            type="button"
            onClick={() => toggleTab("cards")}
            className={`rounded-lg px-2 py-1 transition ${
              activeTab === "cards"
                ? "bg-[#0F172A] text-[#FACC15]"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {tr("البطاقات")}
          </button>
        </div>

        {streamUrl ? (
          <button
            type="button"
            onClick={() => setWatchOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-2.5 py-1 text-[11px] font-black text-[#0F172A]"
          >
            <Tv className="size-3" />
            <span>{tr("بث مباشر")}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setReminded((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold ${
              reminded ? "bg-[#FEF9C3] text-[#854D0E]" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            <Bell className="size-3" />
            <span>{reminded ? tr("مُفعّل") : tr("تذكير")}</span>
          </button>
        )}
      </div>

      {renderExpandableDrawers(false)}
    </div>
  );
}
