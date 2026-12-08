export type MatchStatusType = 'live' | 'ht' | 'ft' | 'upcoming';

export type MatchDayTab =
  | 'today'
  | 'tomorrow'
  | 'yesterday'
  | 'upcoming'
  | 'week'
  | 'live';

export interface MatchEventItem {
  minute: string;
  type: 'goal' | 'yellow' | 'red';
  playerName: string;
  isHome: boolean;
}

export interface RahatMatch {
  id: string;
  leagueSlug: string;
  leagueName: string;
  leagueShort: string;
  leagueIcon: string;
  status: MatchStatusType;
  liveMinute: string;
  progressPercent: number;
  kickoffTime: string;
  dateLabel: string;
  dateKey?: string;
  isoDate: string;
  homeName: string;
  homeShort: string;
  homeLogo: string;
  homeScore: number;
  homeYellowCards: number;
  homeRedCards: number;
  awayName: string;
  awayShort: string;
  awayLogo: string;
  awayScore: number;
  awayYellowCards: number;
  awayRedCards: number;
  channel: string;
  venue: string;
  events: MatchEventItem[];
  isPinnedOnHome?: boolean;
  isCustomLocal?: boolean;
}

export interface LeagueConfig {
  slug: string;
  name: string;
  shortName: string;
  icon: string;
  defaultChannel: string;
  priority: number;
}

export interface WeekDayMeta {
  dateKey: string;
  fullLabel: string;
  shortLabel: string;
  dayNumberMonth: string;
  isToday: boolean;
  isTomorrow: boolean;
}

export let DETECTED_MATCHES_PATH = '/sports-news';

export function setDetectedMatchesPath(pathStr: string): void {
  if (pathStr && pathStr.startsWith('/')) {
    DETECTED_MATCHES_PATH = pathStr;
  }
}

// Exact 22 Global & Local Leagues (matching Rahat Post "كل الدوريات (22)")
export const RAHAT_LEAGUES: LeagueConfig[] = [
  {
    slug: 'isr.1',
    name: 'الدوري الإسرائيلي الممتاز (ليغات هعَل)',
    shortName: 'الدوري الإسرائيلي',
    icon: '⚽',
    defaultChannel: 'Sport 5',
    priority: 1,
  },
  {
    slug: 'uefa.champions',
    name: 'دوري أبطال أوروبا',
    shortName: 'أبطال أوروبا',
    icon: '🏆',
    defaultChannel: 'Sport 5 / beIN',
    priority: 2,
  },
  {
    slug: 'esp.1',
    name: 'الدوري الإسباني (لا ليغا)',
    shortName: 'لا ليغا',
    icon: '🇪🇸',
    defaultChannel: 'ONE / beIN',
    priority: 3,
  },
  {
    slug: 'eng.1',
    name: 'الدوري الإنجليزي الممتاز',
    shortName: 'الدوري الإنجليزي',
    icon: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    defaultChannel: 'Sport 1 / beIN',
    priority: 4,
  },
  {
    slug: 'ita.1',
    name: 'الدوري الإيطالي (سيريا آ)',
    shortName: 'الدوري الإيطالي',
    icon: '🇮🇹',
    defaultChannel: 'ONE 2 / Starz',
    priority: 5,
  },
  {
    slug: 'ger.1',
    name: 'الدوري الألماني (بوندسليغا)',
    shortName: 'الدوري الألماني',
    icon: '🇩🇪',
    defaultChannel: 'Sport 3 / beIN',
    priority: 6,
  },
  {
    slug: 'fra.1',
    name: 'الدوري الفرنسي',
    shortName: 'الدوري الفرنسي',
    icon: '🇫🇷',
    defaultChannel: 'Sport 5 / beIN',
    priority: 7,
  },
  {
    slug: 'uefa.europa',
    name: 'الدوري الأوروبي',
    shortName: 'الدوري الأوروبي',
    icon: '🏆',
    defaultChannel: 'Sport 2 / beIN',
    priority: 8,
  },
  {
    slug: 'uefa.europa.conf',
    name: 'دوري المؤتمر الأوروبي',
    shortName: 'دوري المؤتمر',
    icon: '🏆',
    defaultChannel: 'Sport 4 / beIN',
    priority: 9,
  },
  {
    slug: 'ksa.1',
    name: 'دوري روشن السعودي',
    shortName: 'الدوري السعودي',
    icon: '🇸🇦',
    defaultChannel: 'SSC',
    priority: 10,
  },
  {
    slug: 'egy.1',
    name: 'الدوري المصري الممتاز',
    shortName: 'الدوري المصري',
    icon: '🇪🇬',
    defaultChannel: 'ON Time',
    priority: 11,
  },
  {
    slug: 'esp.copa_del_rey',
    name: 'كأس ملك إسبانيا',
    shortName: 'كأس إسبانيا',
    icon: '🏆',
    defaultChannel: 'Sport 5 / SSC',
    priority: 12,
  },
  {
    slug: 'eng.fa',
    name: 'كأس الاتحاد الإنجليزي',
    shortName: 'كأس إنجلترا',
    icon: '🏆',
    defaultChannel: 'Sport 1 / beIN',
    priority: 13,
  },
  {
    slug: 'eng.league_cup',
    name: 'كأس الرابطة الإنجليزية',
    shortName: 'كأس الرابطة',
    icon: '🏆',
    defaultChannel: 'Sport 2 / beIN',
    priority: 14,
  },
  {
    slug: 'ned.1',
    name: 'الدوري الهولندي الممتاز',
    shortName: 'الدوري الهولندي',
    icon: '🇳🇱',
    defaultChannel: 'Sport 4',
    priority: 15,
  },
  {
    slug: 'por.1',
    name: 'الدوري البرتغالي',
    shortName: 'الدوري البرتغالي',
    icon: '🇵🇹',
    defaultChannel: 'Sport 3',
    priority: 16,
  },
  {
    slug: 'tur.1',
    name: 'الدوري التركي الممتاز',
    shortName: 'الدوري التركي',
    icon: '🇹🇷',
    defaultChannel: 'beIN',
    priority: 17,
  },
  {
    slug: 'uefa.nations',
    name: 'دوري الأمم الأوروبية',
    shortName: 'دوري الأمم',
    icon: '🌍',
    defaultChannel: 'Sport 5 / beIN',
    priority: 18,
  },
  {
    slug: 'fifa.worldq.uefa',
    name: 'تصفيات كأس العالم - أوروبا',
    shortName: 'تصفيات المونديال',
    icon: '🌍',
    defaultChannel: 'Sport 5 / beIN',
    priority: 19,
  },
  {
    slug: 'caf.champions',
    name: 'دوري أبطال أفريقيا',
    shortName: 'أبطال أفريقيا',
    icon: '🌍',
    defaultChannel: 'beIN',
    priority: 20,
  },
  {
    slug: 'afc.champions',
    name: 'دوري أبطال آسيا للنخبة',
    shortName: 'أبطال آسيا',
    icon: '🌏',
    defaultChannel: 'SSC / beIN',
    priority: 21,
  },
  {
    slug: 'conmebol.libertadores',
    name: 'كوبا ليبرتادوريس',
    shortName: 'ليبرتادوريس',
    icon: '🌎',
    defaultChannel: 'beIN',
    priority: 22,
  },
];

const TEAM_AR_MAP: Record<string, string> = {
  "Hapoel Be'er Sheva": 'هبوعيل بئر السبع',
  'Hapoel Beer Sheva': 'هبوعيل بئر السبع',
  'Maccabi Haifa': 'مكابي حيفا',
  'Maccabi Tel Aviv': 'مكابي تل أبيب',
  'Hapoel Tel Aviv': 'هبوعيل تل أبيب',
  'Beitar Jerusalem': 'بيتار القدس',
  'Hapoel Jerusalem': 'هبوعيل القدس',
  'Bnei Sakhnin': 'أبناء سخنين',
  'Ihud Bnei Sakhnin': 'أبناء سخنين',
  'Maccabi Bnei Reineh': 'مكابي أبناء الرينة',
  'Maccabi Netanya': 'مكابي نتانيا',
  'Hapoel Haifa': 'هبوعيل حيفا',
  'MS Ashdod': 'م.س أشدود',
  'F.C. Ashdod': 'م.س أشدود',
  'Ashdod': 'أشدود',
  'Ironi Tiberias': 'عيروني طبريا',
  'Ironi Kiryat Shmona': 'كريات شمونة',
  'Hapoel Kiryat Shmona': 'كريات شمونة',
  'Maccabi Petah Tikva': 'مكابي بيتح تكفا',
  'Hapoel Petah Tikva': 'هبوعيل بيتح تكفا',
  'Hapoel Hadera': 'هبوعيل الخضيرة',
  'Real Madrid': 'ريال مدريد',
  'Barcelona': 'برشلونة',
  'Atlético Madrid': 'أتلتيكو مدريد',
  'Atletico Madrid': 'أتلتيكو مدريد',
  'Villarreal': 'فياريال',
  'Sevilla': 'إشبيلية',
  'Real Sociedad': 'ريال سوسيداد',
  'Real Betis': 'ريال بيتيس',
  'Athletic Club': 'أتلتيك بلباو',
  'Valencia': 'فالنسيا',
  'Girona': 'جيرونا',
  'Osasuna': 'أوساسونا',
  'Celta Vigo': 'سيلتا فيغو',
  'Mallorca': 'مايوركا',
  'Liverpool': 'ليفربول',
  'Arsenal': 'أرسنال',
  'Manchester City': 'مانشستر سيتي',
  'Manchester United': 'مانشستر يونايتد',
  'Chelsea': 'تشيلسي',
  'Tottenham Hotspur': 'توتنهام',
  'Newcastle United': 'نيوكاسل',
  'Aston Villa': 'أستون فيلا',
  'Brighton & Hove Albion': 'برايتون',
  'West Ham United': 'وست هام',
  'Bayern Munich': 'بايرن ميونخ',
  'Borussia Dortmund': 'بوروسيا دورتموند',
  'Bayer Leverkusen': 'باير ليفركوزن',
  'RB Leipzig': 'لايبزيغ',
  'VfB Stuttgart': 'شتوتغارت',
  'Eintracht Frankfurt': 'آينتراخت فرانكفورت',
  'Paris Saint-Germain': 'باريس سان جيرمان',
  'Marseille': 'مارسيليا',
  'AS Monaco': 'موناكو',
  'Monaco': 'موناكو',
  'Lille': 'ليل',
  'Lyon': 'ليون',
  'Inter Milan': 'إنتر ميلان',
  'Internazionale': 'إنتر ميلان',
  'AC Milan': 'ميلان',
  'Juventus': 'يوفنتوس',
  'Napoli': 'نابولي',
  'AS Roma': 'روما',
  'Roma': 'روما',
  'Atalanta': 'أتالانتا',
  'Lazio': 'لاتسيو',
  'Fiorentina': 'فيورنتينا',
  'Feyenoord': 'فينورد',
  'Ajax': 'أياكس',
  'Ajax Amsterdam': 'أياكس',
  'PSV Eindhoven': 'آيندهوفن',
  'Benfica': 'بنفيكا',
  'FC Porto': 'بورتو',
  'Porto': 'بورتو',
  'Sporting CP': 'سبورتينغ لشبونة',
  'Galatasaray': 'غلطة سراي',
  'Fenerbahce': 'فنربخشة',
  'Fenerbahçe': 'فنربخشة',
  'Besiktas': 'بشكتاش',
  'Beşiktaş': 'بشكتاش',
  'Celtic': 'سيلتيك',
  'Club Brugge': 'كلوب بروج',
  'Red Bull Salzburg': 'سالزبورغ',
  'Shakhtar Donetsk': 'شاختار دونيتسك',
  'Dinamo Zagreb': 'دينامو زغرب',
  'Al Hilal': 'الهلال',
  'Al-Hilal': 'الهلال',
  'Al Nassr': 'النصر',
  'Al-Nassr': 'النصر',
  'Al Ittihad': 'الاتحاد',
  'Al-Ittihad': 'الاتحاد',
  'Al Ahli': 'الأهلي السعودي',
  'Al-Ahli': 'الأهلي السعودي',
  'Al Ahly': 'الأهلي المصري',
  'Zamalek': 'الزمالك',
  'Pyramids FC': 'بيراميدز',
  'Raja Casablanca': 'الرجاء الرياضي',
  'Wydad AC': 'الوداد الرياضي',
  'Esperance Tunis': 'الترجي التونسي',
};

export function translateTeamName(rawName: string): string {
  const trimmed = (rawName || '').trim();
  if (!trimmed) return 'فريق';
  if (TEAM_AR_MAP[trimmed]) return TEAM_AR_MAP[trimmed];
  const lower = trimmed.toLowerCase();
  for (const [en, ar] of Object.entries(TEAM_AR_MAP)) {
    if (en.toLowerCase() === lower) return ar;
  }
  return trimmed;
}

export function getTeamInitials(name: string): string {
  const clean = (name || '').trim();
  if (!clean) return '⚽';
  const words = clean.split(/\s+/).filter(Boolean);
  if (/^[\u0600-\u06FF]/.test(clean)) {
    return clean.replace(/\s+/g, '').slice(0, 2);
  }
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function formatJerusalemDateKeyFromDate(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}${m}${day}`;
}

export function formatJerusalemDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return formatJerusalemDateKeyFromDate(d);
}

export function getMatchJerusalemDateKey(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return formatJerusalemDateKey(0);
    return formatJerusalemDateKeyFromDate(d);
  } catch {
    return formatJerusalemDateKey(0);
  }
}

export function getUpcomingWeekDays(): WeekDayMeta[] {
  const days: WeekDayMeta[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const dateKey = formatJerusalemDateKeyFromDate(d);
    const weekday = new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'Asia/Jerusalem',
      weekday: 'long',
    }).format(d);
    const dayMonthLong = new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'Asia/Jerusalem',
      day: 'numeric',
      month: 'long',
    }).format(d);
    const dayParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jerusalem',
      day: '2-digit',
      month: '2-digit',
    }).format(d);

    const isToday = offset === 0;
    const isTomorrow = offset === 1;

    const shortLabel = isToday
      ? 'اليوم'
      : isTomorrow
      ? 'غداً'
      : weekday;

    const fullLabel = isToday
      ? `اليوم • ${weekday}، ${dayMonthLong}`
      : isTomorrow
      ? `غداً • ${weekday}، ${dayMonthLong}`
      : `${weekday}، ${dayMonthLong}`;

    days.push({
      dateKey,
      fullLabel,
      shortLabel,
      dayNumberMonth: dayParts,
      isToday,
      isTomorrow,
    });
  }
  return days;
}

export function formatArabicDateLabel(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'Asia/Jerusalem',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(d);
  } catch {
    return '';
  }
}

export function formatKickoffJerusalem(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jerusalem',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return '--:--';
  }
}

const CUSTOM_STORAGE_KEY = 'rahatpost_custom_matches_v1';
const CUSTOM_SYNC_EVENT = 'rahatpost-matches-updated';

export function loadCustomRahatMatches(): RahatMatch[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RahatMatch[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomRahatMatches(list: RahatMatch[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(CUSTOM_SYNC_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeCustomMatches(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => cb();
  window.addEventListener(CUSTOM_SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CUSTOM_SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

interface EspnCompetitor {
  id?: string;
  homeAway?: string;
  score?: string;
  team?: {
    id?: string;
    displayName?: string;
    shortDisplayName?: string;
    logo?: string;
  };
  statistics?: Array<{ name?: string; displayValue?: string }>;
}

interface EspnDetail {
  clock?: { displayValue?: string };
  team?: { id?: string };
  scoringPlay?: boolean;
  yellowCard?: boolean;
  redCard?: boolean;
  athletesInvolved?: Array<{ displayName?: string; shortName?: string }>;
}

interface EspnEvent {
  id?: string;
  date?: string;
  status?: {
    displayClock?: string;
    type?: {
      state?: string;
      name?: string;
      shortDetail?: string;
    };
  };
  competitions?: Array<{
    venue?: { fullName?: string };
    broadcasts?: Array<{ names?: string[] }>;
    competitors?: EspnCompetitor[];
    details?: EspnDetail[];
  }>;
}

function parseMinuteProgress(clockText: string, status: MatchStatusType): number {
  if (status === 'ft') return 100;
  if (status === 'upcoming') return 0;
  if (status === 'ht') return 50;
  const nums = (clockText || '').match(/\d+/g);
  if (!nums || nums.length === 0) return 45;
  const baseMin = parseInt(nums[0], 10);
  if (Number.isNaN(baseMin)) return 45;
  return Math.min(98, Math.max(4, Math.round((baseMin / 90) * 100)));
}

function parseEspnEvent(ev: EspnEvent, league: LeagueConfig): RahatMatch | null {
  const comp = ev.competitions?.[0];
  const competitors = comp?.competitors;
  if (!comp || !competitors || competitors.length < 2) return null;

  const homeComp =
    competitors.find((c) => c.homeAway === 'home') || competitors[0];
  const awayComp =
    competitors.find((c) => c.homeAway === 'away') || competitors[1];

  const state = ev.status?.type?.state || 'pre';
  const typeName = ev.status?.type?.name || '';
  const rawClock = ev.status?.displayClock || ev.status?.type?.shortDetail || '';

  let status: MatchStatusType = 'upcoming';
  if (state === 'in') {
    status = typeName.includes('HALFTIME') ? 'ht' : 'live';
  } else if (state === 'post') {
    status = 'ft';
  }

  const cleanMinute =
    rawClock.replace(/'/g, '').trim() || (status === 'live' ? 'مباشر' : '');

  const getStat = (c: EspnCompetitor, statName: string): number => {
    const found = c.statistics?.find((s) => s.name === statName);
    const val = found?.displayValue ? parseInt(found.displayValue, 10) : 0;
    return Number.isNaN(val) ? 0 : val;
  };

  let homeYellow = getStat(homeComp, 'yellowCards');
  let homeRed = getStat(homeComp, 'redCards');
  let awayYellow = getStat(awayComp, 'yellowCards');
  let awayRed = getStat(awayComp, 'redCards');

  const events: MatchEventItem[] = [];
  if (Array.isArray(comp.details)) {
    let hy = 0;
    let hr = 0;
    let ay = 0;
    let ar = 0;
    for (const det of comp.details) {
      const isHome = det.team?.id === homeComp.team?.id;
      const player =
        det.athletesInvolved?.[0]?.shortName ||
        det.athletesInvolved?.[0]?.displayName ||
        '';
      const min = (det.clock?.displayValue || '').replace(/'/g, '');
      if (det.scoringPlay) {
        events.push({ minute: min, type: 'goal', playerName: player, isHome });
      } else if (det.redCard) {
        if (isHome) hr++;
        else ar++;
        events.push({ minute: min, type: 'red', playerName: player, isHome });
      } else if (det.yellowCard) {
        if (isHome) hy++;
        else ay++;
        events.push({ minute: min, type: 'yellow', playerName: player, isHome });
      }
    }
    if (homeYellow === 0 && hy > 0) homeYellow = hy;
    if (homeRed === 0 && hr > 0) homeRed = hr;
    if (awayYellow === 0 && ay > 0) awayYellow = ay;
    if (awayRed === 0 && ar > 0) awayRed = ar;
  }

  const rawHome =
    homeComp.team?.displayName || homeComp.team?.shortDisplayName || 'الفريق الأول';
  const rawAway =
    awayComp.team?.displayName || awayComp.team?.shortDisplayName || 'الفريق الثاني';
  const homeAr = translateTeamName(rawHome);
  const awayAr = translateTeamName(rawAway);

  const broadcastName =
    comp.broadcasts?.[0]?.names?.[0] || league.defaultChannel;

  const isoDate = ev.date || new Date().toISOString();

  return {
    id: `${league.slug}-${ev.id || Math.random().toString(36).slice(2)}`,
    leagueSlug: league.slug,
    leagueName: league.name,
    leagueShort: league.shortName,
    leagueIcon: league.icon,
    status,
    liveMinute: status === 'ht' ? 'استراحة' : cleanMinute,
    progressPercent: parseMinuteProgress(cleanMinute, status),
    kickoffTime: formatKickoffJerusalem(isoDate),
    dateLabel: formatArabicDateLabel(isoDate),
    dateKey: getMatchJerusalemDateKey(isoDate),
    isoDate,
    homeName: homeAr,
    homeShort: getTeamInitials(homeAr),
    homeLogo: homeComp.team?.logo || '',
    homeScore: parseInt(homeComp.score || '0', 10) || 0,
    homeYellowCards: homeYellow,
    homeRedCards: homeRed,
    awayName: awayAr,
    awayShort: getTeamInitials(awayAr),
    awayLogo: awayComp.team?.logo || '',
    awayScore: parseInt(awayComp.score || '0', 10) || 0,
    awayYellowCards: awayYellow,
    awayRedCards: awayRed,
    channel: broadcastName,
    venue: comp.venue?.fullName || '',
    events,
  };
}

const memoryCache = new Map<string, { ts: number; data: RahatMatch[] }>();

async function fetchSingleLeagueForDate(
  league: LeagueConfig,
  dateParam: string
): Promise<RahatMatch[]> {
  try {
    const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.slug}/scoreboard?dates=${dateParam}&limit=100`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const json = (await res.json()) as { events?: EspnEvent[] };
    if (!Array.isArray(json.events)) return [];
    const out: RahatMatch[] = [];
    for (const ev of json.events) {
      const parsed = parseEspnEvent(ev, league);
      if (parsed) out.push(parsed);
    }
    return out;
  } catch {
    return [];
  }
}

export function sortMatchesSmart(matches: RahatMatch[]): RahatMatch[] {
  const priorityBySlug = new Map<string, number>();
  RAHAT_LEAGUES.forEach((l) => priorityBySlug.set(l.slug, l.priority));

  const statusRank = (s: MatchStatusType): number => {
    if (s === 'live') return 0;
    if (s === 'ht') return 1;
    if (s === 'upcoming') return 2;
    return 3;
  };

  return [...matches].sort((a, b) => {
    if (Boolean(a.isPinnedOnHome) !== Boolean(b.isPinnedOnHome)) {
      return Number(Boolean(b.isPinnedOnHome)) - Number(Boolean(a.isPinnedOnHome));
    }
    const srA = statusRank(a.status);
    const srB = statusRank(b.status);
    if (srA !== srB) return srA - srB;

    const lpA = priorityBySlug.get(a.leagueSlug) ?? 50;
    const lpB = priorityBySlug.get(b.leagueSlug) ?? 50;
    if (lpA !== lpB) return lpA - lpB;

    return a.isoDate.localeCompare(b.isoDate);
  });
}

export async function fetchRahatMatchesByTab(
  tab: MatchDayTab,
  forceRefresh = false
): Promise<RahatMatch[]> {
  let dateQuery = formatJerusalemDateKey(0);
  if (tab === 'tomorrow') {
    dateQuery = formatJerusalemDateKey(1);
  } else if (tab === 'yesterday') {
    dateQuery = formatJerusalemDateKey(-1);
  } else if (tab === 'upcoming') {
    const start = formatJerusalemDateKey(2);
    const end = formatJerusalemDateKey(5);
    dateQuery = `${start}-${end}`;
  } else if (tab === 'week') {
    const start = formatJerusalemDateKey(0);
    const end = formatJerusalemDateKey(6);
    dateQuery = `${start}-${end}`;
  }

  const cacheKey = `tab:${tab}:${dateQuery}`;
  const now = Date.now();
  const cached = memoryCache.get(cacheKey);
  if (!forceRefresh && cached && now - cached.ts < 60000) {
    const custom = loadCustomRahatMatches();
    return sortMatchesSmart([...custom, ...cached.data]);
  }

  const settled = await Promise.allSettled(
    RAHAT_LEAGUES.map((lg) => fetchSingleLeagueForDate(lg, dateQuery))
  );

  const merged: RahatMatch[] = [];
  const seen = new Set<string>();
  for (const item of settled) {
    if (item.status === 'fulfilled') {
      for (const m of item.value) {
        if (!seen.has(m.id)) {
          seen.add(m.id);
          merged.push(m);
        }
      }
    }
  }

  const filtered =
    tab === 'live'
      ? merged.filter((m) => m.status === 'live' || m.status === 'ht')
      : merged;

  memoryCache.set(cacheKey, { ts: now, data: filtered });

  const custom = loadCustomRahatMatches().filter((cm) =>
    tab === 'live' ? cm.status === 'live' || cm.status === 'ht' : true
  );

  return sortMatchesSmart([...custom, ...filtered]);
}

export function buildDemoLivePreviewMatch(): RahatMatch {
  return {
    id: 'demo-live-preview',
    leagueSlug: 'isr.1',
    leagueName: 'الدوري الإسرائيلي الممتاز (معاينة أنيميشن المباشر)',
    leagueShort: 'معاينة مباشر',
    leagueIcon: '⚡',
    status: 'live',
    liveMinute: '67',
    progressPercent: 74,
    kickoffTime: '20:30',
    dateLabel: 'معاينة حية للأنيميشن',
    dateKey: formatJerusalemDateKey(0),
    isoDate: new Date().toISOString(),
    homeName: 'هبوعيل بئر السبع',
    homeShort: 'هب',
    homeLogo: '',
    homeScore: 2,
    homeYellowCards: 1,
    homeRedCards: 0,
    awayName: 'مكابي حيفا',
    awayShort: 'مك',
    awayLogo: '',
    awayScore: 1,
    awayYellowCards: 2,
    awayRedCards: 0,
    channel: 'Sport 5',
    venue: 'استاد تيرنر - بئر السبع',
    events: [
      { minute: '18', type: 'goal', playerName: 'هدف التقدم', isHome: true },
      { minute: '41', type: 'goal', playerName: 'هدف التعادل', isHome: false },
      { minute: '63', type: 'goal', playerName: 'هدف الثاني', isHome: true },
    ],
    isPinnedOnHome: true,
    isCustomLocal: true,
  };
}

export function navigateToMatchesSmart(
  matchId?: string,
  targetPath?: string
): void {
  if (typeof window === 'undefined') return;
  const basePath = targetPath || DETECTED_MATCHES_PATH || '/matches';
  const query = matchId ? `?match=${encodeURIComponent(matchId)}` : '';

  window.dispatchEvent(
    new CustomEvent('rahatpost-open-matches', { detail: { matchId } })
  );

  const buttons = Array.from(document.querySelectorAll('button, a'));
  const navBtn = buttons.find((el) => {
    const txt = (el.textContent || '').trim();
    return txt === 'بث مباريات' || txt === 'المباريات';
  });

  if (navBtn && navBtn instanceof HTMLElement) {
    if (matchId) {
      const url = new URL(window.location.href);
      url.searchParams.set('match', matchId);
      window.history.replaceState({}, '', url.toString());
    }
    navBtn.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  if (window.location.hash.startsWith('#/')) {
    window.location.hash = `#${basePath}${query}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  window.history.pushState({}, '', `${basePath}${query}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
