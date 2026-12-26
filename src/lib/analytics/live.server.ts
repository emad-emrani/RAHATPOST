import { getRequest, getRequestIP } from "@tanstack/react-start/server";
import { getSql, type Sql } from "@/lib/db";
import { internalStats } from "./internal.server";
import {
  ALL_PLATFORMS_ORDERED,
  classifyPathSection,
  formatSectionLabel,
  type AnalyticsRangeKey,
  type LiveActiveSessionItem,
  type LiveAnalyticsSnapshot,
  type NamedCountRow,
  type PlatformBreakdownRow,
  type SectionBreakdownRow,
  type TimeSeriesPoint,
  type TopPageRow,
  type VisitorBeaconInput,
  type VisitorPlatform,
} from "./live-types";

const VALID_PLATFORMS = new Set<VisitorPlatform>([
  "ios_app",
  "android_app",
  "pwa_app",
  "web_mobile",
  "web_desktop",
]);

const PRIVATE_PATH_RE = /^\/(admin|login|reset-password|app-auth|my-|api\/)/i;

const BOT_UA_RE =
  /bot\b|crawler|spider|slurp|mediapartners-google|adsbot|bingpreview|facebookexternalhit|facebot|twitterbot|linkedinbot|embedly|quora link preview|pinterest|slackbot|discordbot|telegrambot|applebot|yandex|baiduspider|duckduckbot|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|headlesschrome|phantomjs|lighthouse|pagespeed|gtmetrix|uptimerobot|pingdom|statuscake/i;

const CITY_AR_MAP: Record<string, string> = {
  rahat: "رهط",
  "be'er sheva": "بئر السبع",
  "beer sheva": "بئر السبع",
  beersheba: "بئر السبع",
  "tel aviv": "تل أبيب",
  "tel aviv-yafo": "تل أبيب - يافا",
  jerusalem: "القدس",
  hura: "حورة",
  lakiya: "اللقية",
  laqiya: "اللقية",
  kuseife: "كسيفة",
  ksife: "كسيفة",
  "ar'arat an-naqab": "عرعرة النقب",
  "arara-banegev": "عرعرة النقب",
  "tel sheva": "تل السبع",
  "segev shalom": "شقيب السلام",
  lehavim: "لهافيم",
  omer: "عومر",
  meitar: "ميتار",
  sderot: "سديروت",
  netivot: "نتيفوت",
  ofakim: "أوفاكيم",
  "kiryat gat": "كريات غات",
  ashkelon: "أشكلون",
  ashdod: "أشدود",
  dimona: "ديمونا",
  eilat: "إيلات",
  haifa: "حيفا",
  nazareth: "الناصرة",
  ramla: "الرملة",
  lod: "اللد",
  "umm al-fahm": "أم الفحم",
  tayibe: "الطيبة",
  tira: "الطيرة",
  sakhnin: "سخنين",
  tamra: "طمرة",
  "shefa-'amr": "شفاعمرو",
  "petah tikva": "بيتح تكفا",
  "rishon lezion": "ريشون لتسيون",
  ramallah: "رام الله",
  hebron: "الخليل",
  nablus: "نابلس",
  amman: "عمّان",
  cairo: "القاهرة",
  riyadh: "الرياض",
  dubai: "دبي",
};

const COUNTRY_AR_MAP: Record<string, string> = {
  IL: "البلاد",
  PS: "فلسطين",
  JO: "الأردن",
  EG: "مصر",
  SA: "السعودية",
  AE: "الإمارات",
  QA: "قطر",
  KW: "الكويت",
  TR: "تركيا",
  DE: "ألمانيا",
  US: "الولايات المتحدة",
  GB: "بريطانيا",
  FR: "فرنسا",
  CA: "كندا",
};

let schemaReadyPromise: Promise<void> | null = null;
let writeCounter = 0;

export async function ensureLiveAnalyticsSchema(sql: Sql): Promise<void> {
  schemaReadyPromise ??= (async () => {
    await sql.query(`
      CREATE TABLE IF NOT EXISTS visitor_live_sessions (
        visitor_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        platform TEXT NOT NULL DEFAULT 'web_mobile',
        os_name TEXT NOT NULL DEFAULT '',
        browser_name TEXT NOT NULL DEFAULT '',
        path TEXT NOT NULL DEFAULT '/',
        page_title TEXT NOT NULL DEFAULT '',
        section TEXT NOT NULL DEFAULT 'home',
        referrer_source TEXT NOT NULL DEFAULT 'direct',
        country TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        lang TEXT NOT NULL DEFAULT 'ar',
        screen_w INT NOT NULL DEFAULT 0,
        views_in_session INT NOT NULL DEFAULT 1,
        started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_live_last_seen ON visitor_live_sessions (last_seen_at DESC)`,
    );
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_live_platform_seen ON visitor_live_sessions (platform, last_seen_at DESC)`,
    );
    await sql.query(`
      CREATE TABLE IF NOT EXISTS visitor_pageviews (
        id BIGSERIAL PRIMARY KEY,
        visitor_id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL
      )
    `).catch(() => {});
    await sql.query(`
      CREATE TABLE IF NOT EXISTS visitor_pageviews (
        id BIGSERIAL PRIMARY KEY,
        visitor_id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        platform TEXT NOT NULL DEFAULT 'web_mobile',
        os_name TEXT NOT NULL DEFAULT '',
        path TEXT NOT NULL DEFAULT '/',
        page_title TEXT NOT NULL DEFAULT '',
        section TEXT NOT NULL DEFAULT 'home',
        referrer_source TEXT NOT NULL DEFAULT 'direct',
        country TEXT NOT NULL DEFAULT '',
        city TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_pv_created ON visitor_pageviews (created_at DESC)`,
    );
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_pv_platform_created ON visitor_pageviews (platform, created_at DESC)`,
    );
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_pv_path_created ON visitor_pageviews (path, created_at DESC)`,
    );
    await sql.query(
      `CREATE INDEX IF NOT EXISTS idx_visitor_pv_vid_created ON visitor_pageviews (visitor_id, created_at DESC)`,
    );
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });
  return schemaReadyPromise;
}

const ipBuckets = new Map<string, { count: number; windowStart: number }>();

function isRateLimitedIp(ip: string): boolean {
  const now = Date.now();
  const cur = ipBuckets.get(ip);
  if (!cur || now - cur.windowStart > 60_000) {
    if (ipBuckets.size > 6000) ipBuckets.clear();
    ipBuckets.set(ip, { count: 1, windowStart: now });
    return false;
  }
  cur.count += 1;
  return cur.count > 90; // max 90 events/min per IP
}

function isBotUserAgent(ua: string): boolean {
  const trimmed = ua.trim();
  if (!trimmed || trimmed.length < 12) return true;
  if (BOT_UA_RE.test(trimmed)) return true;
  if (!/Mozilla\/5\.0/i.test(trimmed) && !/RahatPostApp\//i.test(trimmed)) {
    return true;
  }
  return false;
}

function parseReferrerSource(rawRef: string, ua: string): string {
  const r = (rawRef || "").trim().toLowerCase();
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/BytedanceWebview|TikTok|musical_ly/i.test(ua)) return "tiktok";
  if (!r) return "direct";
  try {
    const u = new URL(r);
    const h = u.hostname.replace(/^www\./, "").toLowerCase();
    if (h.includes("rahatpost.com") || h === "localhost" || h === "127.0.0.1") return "direct";
    if (h.includes("whatsapp.") || h === "wa.me") return "whatsapp";
    if (h.includes("facebook.") || h === "fb.com" || h === "m.facebook.com" || h === "l.facebook.com")
      return "facebook";
    if (h.includes("instagram.")) return "instagram";
    if (h.includes("tiktok.")) return "tiktok";
    if (h.includes("t.co") || h.includes("twitter.") || h.includes("x.com")) return "x_twitter";
    if (h.includes("t.me") || h.includes("telegram.")) return "telegram";
    if (h.includes("google.")) return "google";
    if (h.includes("bing.")) return "bing";
    if (h.includes("youtube.") || h === "youtu.be") return "youtube";
    return h.slice(0, 48);
  } catch {
    return "direct";
  }
}

function extractGeoFromHeaders(headers: Headers): { country: string; city: string } {
  const rawCountry = (
    headers.get("x-vercel-ip-country") ||
    headers.get("cf-ipcountry") ||
    ""
  )
    .trim()
    .toUpperCase()
    .slice(0, 4);

  let rawCity = (headers.get("x-vercel-ip-city") || headers.get("cf-ipcity") || "").trim();
  if (rawCity) {
    try {
      rawCity = decodeURIComponent(rawCity).replace(/\+/g, " ").trim();
    } catch {
      /* keep raw */
    }
  }

  const country = COUNTRY_AR_MAP[rawCountry] || rawCountry;
  const cityLookup = CITY_AR_MAP[rawCity.toLowerCase()];
  const city = cityLookup || rawCity.slice(0, 48);

  return { country, city };
}

function refinePlatformWithUa(clientPlat: VisitorPlatform, ua: string): VisitorPlatform {
  if (/RahatPostApp\//i.test(ua)) {
    return /iPhone|iPad|iPod/i.test(ua) ? "ios_app" : "android_app";
  }
  // Distinguish Facebook / Instagram / TikTok embedded browsers from native RahatPost apps
  if (/FBAN|FBAV|Instagram|BytedanceWebview|TikTok|Snapchat|Line\//i.test(ua)) {
    return "web_mobile";
  }
  if (VALID_PLATFORMS.has(clientPlat)) return clientPlat;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return "web_mobile";
  return "web_desktop";
}

function sanitizeCleanPath(raw: string): string {
  const base = String(raw || "/").split("?")[0].split("#")[0].trim();
  if (!base.startsWith("/")) return "/";
  const normalized = base.length > 1 ? base.replace(/\/+$/, "") : "/";
  return normalized.slice(0, 180) || "/";
}

function sanitizeCleanTitle(rawTitle: string, path: string): string {
  const cleaned = String(rawTitle || "")
    .replace(/\s*[·|\-–—]\s*رهط بوست.*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  if (cleaned) return cleaned;
  return formatSectionLabel(classifyPathSection(path));
}

export async function recordVisitorBeaconServer(
  input: VisitorBeaconInput,
): Promise<{ ok: boolean }> {
  const req = getRequest();
  const ua = req?.headers?.get("user-agent") ?? "";
  if (req && isBotUserAgent(ua)) {
    return { ok: true };
  }

  const ip = getRequestIP({ xForwardedFor: true }) ?? "local";
  if (isRateLimitedIp(ip)) {
    return { ok: false };
  }

  const cleanPath = sanitizeCleanPath(input.path);
  if (PRIVATE_PATH_RE.test(cleanPath)) {
    return { ok: true };
  }

  const visitorId = String(input.visitorId || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 64);
  const sessionId = String(input.sessionId || "")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 64);

  if (visitorId.length < 8 || sessionId.length < 8) {
    return { ok: false };
  }

  const platform = refinePlatformWithUa(input.platform, ua);
  const osName = String(input.osName || "").trim().slice(0, 32);
  const browserName =
    platform === "ios_app"
      ? "تطبيق رهط بوست iOS"
      : platform === "android_app"
        ? "تطبيق رهط بوست Android"
        : String(input.browserName || "").trim().slice(0, 36);
  const section = classifyPathSection(cleanPath);
  const pageTitle = sanitizeCleanTitle(input.pageTitle, cleanPath);
  const referrerSource = parseReferrerSource(input.referrer, ua);
  const geo = req ? extractGeoFromHeaders(req.headers) : { country: "", city: "" };
  const lang = String(input.lang || "ar").slice(0, 8);
  const screenW = Math.max(0, Math.min(8000, Math.round(Number(input.screenW) || 0)));

  const sql = await getSql();
  await ensureLiveAnalyticsSchema(sql);

  if (input.event === "pageview") {
    // Prevent accidental double-count within 8 seconds for same visitor + path (e.g. hydration re-render)
    const dup = await sql.query<{ id: number }>(
      `SELECT id FROM visitor_pageviews
       WHERE visitor_id = $1 AND path = $2 AND created_at > now() - interval '8 seconds'
       LIMIT 1`,
      [visitorId, cleanPath],
    );

    const isDup = dup.length > 0;
    if (!isDup) {
      await sql.query(
        `INSERT INTO visitor_pageviews
          (visitor_id, session_id, platform, os_name, path, page_title, section, referrer_source, country, city)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          visitorId,
          sessionId,
          platform,
          osName,
          cleanPath,
          pageTitle,
          section,
          referrerSource,
          geo.country,
          geo.city,
        ],
      );
    }

    await sql.query(
      `INSERT INTO visitor_live_sessions
        (visitor_id, session_id, platform, os_name, browser_name, path, page_title, section, referrer_source, country, city, lang, screen_w, views_in_session, started_at, last_seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 1, now(), now())
       ON CONFLICT (visitor_id) DO UPDATE SET
         views_in_session = CASE
           WHEN visitor_live_sessions.session_id = EXCLUDED.session_id
           THEN visitor_live_sessions.views_in_session + ${isDup ? 0 : 1}
           ELSE 1
         END,
         started_at = CASE
           WHEN visitor_live_sessions.session_id = EXCLUDED.session_id
           THEN visitor_live_sessions.started_at
           ELSE now()
         END,
         session_id = EXCLUDED.session_id,
         platform = EXCLUDED.platform,
         os_name = EXCLUDED.os_name,
         browser_name = EXCLUDED.browser_name,
         path = EXCLUDED.path,
         page_title = EXCLUDED.page_title,
         section = EXCLUDED.section,
         referrer_source = CASE
           WHEN EXCLUDED.referrer_source <> 'direct' THEN EXCLUDED.referrer_source
           WHEN visitor_live_sessions.session_id = EXCLUDED.session_id THEN visitor_live_sessions.referrer_source
           ELSE EXCLUDED.referrer_source
         END,
         country = CASE WHEN EXCLUDED.country <> '' THEN EXCLUDED.country ELSE visitor_live_sessions.country END,
         city = CASE WHEN EXCLUDED.city <> '' THEN EXCLUDED.city ELSE visitor_live_sessions.city END,
         lang = EXCLUDED.lang,
         screen_w = EXCLUDED.screen_w,
         last_seen_at = now()`,
      [
        visitorId,
        sessionId,
        platform,
        osName,
        browserName,
        cleanPath,
        pageTitle,
        section,
        referrerSource,
        geo.country,
        geo.city,
        lang,
        screenW,
      ],
    );
  } else {
    // Heartbeat: keep active status & current open screen fresh without adding a pageview row
    await sql.query(
      `INSERT INTO visitor_live_sessions
        (visitor_id, session_id, platform, os_name, browser_name, path, page_title, section, referrer_source, country, city, lang, screen_w, views_in_session, started_at, last_seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 1, now(), now())
       ON CONFLICT (visitor_id) DO UPDATE SET
         session_id = EXCLUDED.session_id,
         platform = EXCLUDED.platform,
         os_name = CASE WHEN EXCLUDED.os_name <> '' THEN EXCLUDED.os_name ELSE visitor_live_sessions.os_name END,
         browser_name = CASE WHEN EXCLUDED.browser_name <> '' THEN EXCLUDED.browser_name ELSE visitor_live_sessions.browser_name END,
         path = EXCLUDED.path,
         page_title = CASE WHEN EXCLUDED.page_title <> '' THEN EXCLUDED.page_title ELSE visitor_live_sessions.page_title END,
         section = EXCLUDED.section,
         country = CASE WHEN EXCLUDED.country <> '' THEN EXCLUDED.country ELSE visitor_live_sessions.country END,
         city = CASE WHEN EXCLUDED.city <> '' THEN EXCLUDED.city ELSE visitor_live_sessions.city END,
         last_seen_at = now()`,
      [
        visitorId,
        sessionId,
        platform,
        osName,
        browserName,
        cleanPath,
        pageTitle,
        section,
        referrerSource,
        geo.country,
        geo.city,
        lang,
        screenW,
      ],
    );
  }

  // Periodic lightweight retention maintenance
  writeCounter += 1;
  if (writeCounter % 250 === 0) {
    void sql
      .query(`DELETE FROM visitor_live_sessions WHERE last_seen_at < now() - interval '7 days'`)
      .catch(() => {});
    void sql
      .query(`DELETE FROM visitor_pageviews WHERE created_at < now() - interval '90 days'`)
      .catch(() => {});
  }

  return { ok: true };
}

function rangeWhereSql(range: AnalyticsRangeKey): string {
  if (range === "today") {
    return `(created_at AT TIME ZONE 'Asia/Jerusalem')::date = (now() AT TIME ZONE 'Asia/Jerusalem')::date`;
  }
  if (range === "7d") {
    return `(created_at AT TIME ZONE 'Asia/Jerusalem')::date >= ((now() AT TIME ZONE 'Asia/Jerusalem')::date - 6)`;
  }
  return `(created_at AT TIME ZONE 'Asia/Jerusalem')::date >= ((now() AT TIME ZONE 'Asia/Jerusalem')::date - 29)`;
}

export async function queryLiveAnalyticsSnapshot(
  rawRange?: string,
): Promise<LiveAnalyticsSnapshot> {
  const range: AnalyticsRangeKey =
    rawRange === "7d" || rawRange === "30d" ? rawRange : "today";

  const sql = await getSql();
  await ensureLiveAnalyticsSchema(sql);

  const whereClause = rangeWhereSql(range);
  const todayClause = `(created_at AT TIME ZONE 'Asia/Jerusalem')::date = (now() AT TIME ZONE 'Asia/Jerusalem')::date`;
  const yesterdayClause = `(created_at AT TIME ZONE 'Asia/Jerusalem')::date = ((now() AT TIME ZONE 'Asia/Jerusalem')::date - 1)`;

  const [
    liveRows,
    active15Rows,
    todaySummaryRows,
    yesterdaySummaryRows,
    todayPlatRows,
    periodSummaryRows,
    periodPlatRows,
    seriesRows,
    topPagesRows,
    topArticlesRows,
    sectionRows,
    refRows,
    cityRows,
    allArticleViewRows,
    dbInternal,
  ] = await Promise.all([
    // 1. Currently active sessions (last 3 minutes)
    sql.query<{
      visitor_id: string;
      platform: string;
      os_name: string;
      browser_name: string;
      path: string;
      page_title: string;
      section: string;
      referrer_source: string;
      country: string;
      city: string;
      views_in_session: number;
      sec_ago: number;
      dur_sec: number;
    }>(`
      SELECT
        visitor_id,
        platform,
        os_name,
        browser_name,
        path,
        page_title,
        section,
        referrer_source,
        country,
        city,
        views_in_session,
        GREATEST(0, EXTRACT(EPOCH FROM (now() - last_seen_at))::int) AS sec_ago,
        GREATEST(1, EXTRACT(EPOCH FROM (last_seen_at - started_at))::int) AS dur_sec
      FROM visitor_live_sessions
      WHERE last_seen_at > now() - interval '3 minutes'
      ORDER BY last_seen_at DESC
      LIMIT 100
    `),

    // 2. Active in last 15 minutes
    sql.query<{ n: number }>(`
      SELECT COUNT(*)::int AS n
      FROM visitor_live_sessions
      WHERE last_seen_at > now() - interval '15 minutes'
    `),

    // 3. Today totals (Asia/Jerusalem)
    sql.query<{ visitors: number; sessions: number; views: number }>(`
      SELECT
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(DISTINCT session_id)::int AS sessions,
        COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE ${todayClause}
    `),

    // 4. Yesterday totals (Asia/Jerusalem)
    sql.query<{ visitors: number; views: number }>(`
      SELECT
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE ${yesterdayClause}
    `),

    // 5. Today visitors by platform
    sql.query<{ platform: string; visitors: number; views: number }>(`
      SELECT
        platform,
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE ${todayClause}
      GROUP BY platform
    `),

    // 6. Selected range totals
    sql.query<{ visitors: number; sessions: number; views: number }>(`
      SELECT
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(DISTINCT session_id)::int AS sessions,
        COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE ${whereClause}
    `),

    // 7. Selected range by platform
    sql.query<{ platform: string; visitors: number; views: number }>(`
      SELECT
        platform,
        COUNT(DISTINCT visitor_id)::int AS visitors,
        COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE ${whereClause}
      GROUP BY platform
    `),

    // 8. Time series (hourly for today, daily for 7d/30d)
    range === "today"
      ? sql.query<{
          bucket: string;
          visitors: number;
          views: number;
          web_views: number;
          app_views: number;
        }>(`
          SELECT
            to_char(created_at AT TIME ZONE 'Asia/Jerusalem', 'HH24') AS bucket,
            COUNT(DISTINCT visitor_id)::int AS visitors,
            COUNT(*)::int AS views,
            COUNT(*) FILTER (WHERE platform IN ('web_mobile', 'web_desktop'))::int AS web_views,
            COUNT(*) FILTER (WHERE platform IN ('ios_app', 'android_app', 'pwa_app'))::int AS app_views
          FROM visitor_pageviews
          WHERE ${todayClause}
          GROUP BY 1
          ORDER BY 1 ASC
        `)
      : sql.query<{
          bucket: string;
          visitors: number;
          views: number;
          web_views: number;
          app_views: number;
        }>(`
          SELECT
            to_char(created_at AT TIME ZONE 'Asia/Jerusalem', 'YYYY-MM-DD') AS bucket,
            COUNT(DISTINCT visitor_id)::int AS visitors,
            COUNT(*)::int AS views,
            COUNT(*) FILTER (WHERE platform IN ('web_mobile', 'web_desktop'))::int AS web_views,
            COUNT(*) FILTER (WHERE platform IN ('ios_app', 'android_app', 'pwa_app'))::int AS app_views
          FROM visitor_pageviews
          WHERE ${whereClause}
          GROUP BY 1
          ORDER BY 1 ASC
        `),

    // 9. Top Pages overall in range
    sql.query<{ path: string; title: string; section: string; views: number; visitors: number }>(`
      SELECT
        path,
        MAX(page_title) AS title,
        MAX(section) AS section,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM visitor_pageviews
      WHERE ${whereClause}
      GROUP BY path
      ORDER BY views DESC, visitors DESC
      LIMIT 15
    `),

    // 10. Top Read News Articles in range
    sql.query<{ path: string; title: string; section: string; views: number; visitors: number }>(`
      SELECT
        path,
        MAX(page_title) AS title,
        MAX(section) AS section,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM visitor_pageviews
      WHERE ${whereClause} AND (path LIKE '/news/%' OR path LIKE '/israel-news/%')
      GROUP BY path
      ORDER BY views DESC, visitors DESC
      LIMIT 12
    `),

    // 11. Breakdown by Rahat Post Section
    sql.query<{ section: string; views: number; visitors: number }>(`
      SELECT
        section,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM visitor_pageviews
      WHERE ${whereClause}
      GROUP BY section
      ORDER BY views DESC
    `),

    // 12. Breakdown by Referrer Source
    sql.query<{ name: string; views: number; visitors: number }>(`
      SELECT
        referrer_source AS name,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM visitor_pageviews
      WHERE ${whereClause}
      GROUP BY referrer_source
      ORDER BY visitors DESC, views DESC
      LIMIT 10
    `),

    // 13. Breakdown by City / Region
    sql.query<{ name: string; views: number; visitors: number }>(`
      SELECT
        CASE
          WHEN city <> '' THEN city
          WHEN country <> '' THEN country
          ELSE 'غير محدد'
        END AS name,
        COUNT(*)::int AS views,
        COUNT(DISTINCT visitor_id)::int AS visitors
      FROM visitor_pageviews
      WHERE ${whereClause}
      GROUP BY 1
      ORDER BY visitors DESC, views DESC
      LIMIT 10
    `),

    // 14. All-time article views map (for real article view badges in AdminDashboard)
    sql.query<{ path: string; views: number }>(`
      SELECT path, COUNT(*)::int AS views
      FROM visitor_pageviews
      WHERE path LIKE '/news/%' OR path LIKE '/israel-news/%'
      GROUP BY path
      LIMIT 400
    `),

    // 15. Internal DB content & community counts
    internalStats().catch(() => null),
  ]);

  // Process Realtime Active Sessions
  const activeByPlatform: Record<VisitorPlatform, number> = {
    ios_app: 0,
    android_app: 0,
    pwa_app: 0,
    web_mobile: 0,
    web_desktop: 0,
  };
  const activeSectionCounts = new Map<string, number>();
  const activePageCounts = new Map<string, number>();

  for (const r of liveRows) {
    const plat = VALID_PLATFORMS.has(r.platform as VisitorPlatform)
      ? (r.platform as VisitorPlatform)
      : "web_mobile";
    activeByPlatform[plat] += 1;
    const secKey = r.section || classifyPathSection(r.path);
    activeSectionCounts.set(secKey, (activeSectionCounts.get(secKey) ?? 0) + 1);
    const pgLabel = r.page_title || r.path;
    activePageCounts.set(pgLabel, (activePageCounts.get(pgLabel) ?? 0) + 1);
  }

  let topActiveSection = "";
  let topSecMax = 0;
  for (const [sec, cnt] of activeSectionCounts.entries()) {
    if (cnt > topSecMax) {
      topSecMax = cnt;
      topActiveSection = formatSectionLabel(sec);
    }
  }

  let topActivePage = "";
  let topPageMax = 0;
  for (const [pg, cnt] of activePageCounts.entries()) {
    if (cnt > topPageMax) {
      topPageMax = cnt;
      topActivePage = pg;
    }
  }

  const liveSessions: LiveActiveSessionItem[] = liveRows.slice(0, 30).map((r) => ({
    visitorShortId: r.visitor_id.slice(-6).toUpperCase(),
    platform: VALID_PLATFORMS.has(r.platform as VisitorPlatform)
      ? (r.platform as VisitorPlatform)
      : "web_mobile",
    osName: r.os_name || "",
    browserName: r.browser_name || "",
    path: r.path || "/",
    pageTitle: r.page_title || formatSectionLabel(r.section || "home"),
    section: r.section || classifyPathSection(r.path),
    referrerSource: r.referrer_source || "direct",
    country: r.country || "",
    city: r.city || "",
    viewsInSession: Math.max(1, Number(r.views_in_session) || 1),
    secondsAgo: Math.max(0, Number(r.sec_ago) || 0),
    sessionDurationSec: Math.max(1, Number(r.dur_sec) || 1),
  }));

  const activeNow = liveRows.length;
  const activeWebTotal = activeByPlatform.web_mobile + activeByPlatform.web_desktop;
  const activeAppsTotal =
    activeByPlatform.ios_app + activeByPlatform.android_app + activeByPlatform.pwa_app;

  // Today metrics
  const todayVis = Number(todaySummaryRows[0]?.visitors ?? 0);
  const todaySess = Number(todaySummaryRows[0]?.sessions ?? 0);
  const todayViews = Number(todaySummaryRows[0]?.views ?? 0);
  const yestVis = Number(yesterdaySummaryRows[0]?.visitors ?? 0);
  const yestViews = Number(yesterdaySummaryRows[0]?.views ?? 0);
  const trendPct =
    yestVis > 0 ? Math.round(((todayVis - yestVis) / yestVis) * 1000) / 10 : null;

  const todayByPlat = new Map<VisitorPlatform, { visitors: number; views: number }>();
  for (const r of todayPlatRows) {
    if (VALID_PLATFORMS.has(r.platform as VisitorPlatform)) {
      todayByPlat.set(r.platform as VisitorPlatform, {
        visitors: Number(r.visitors) || 0,
        views: Number(r.views) || 0,
      });
    }
  }

  // Range metrics
  const rangeVis = Number(periodSummaryRows[0]?.visitors ?? 0);
  const rangeSess = Number(periodSummaryRows[0]?.sessions ?? 0);
  const rangeViews = Number(periodSummaryRows[0]?.views ?? 0);

  const rangeByPlat = new Map<VisitorPlatform, { visitors: number; views: number }>();
  for (const r of periodPlatRows) {
    if (VALID_PLATFORMS.has(r.platform as VisitorPlatform)) {
      rangeByPlat.set(r.platform as VisitorPlatform, {
        visitors: Number(r.visitors) || 0,
        views: Number(r.views) || 0,
      });
    }
  }

  const platDenominator =
    Array.from(rangeByPlat.values()).reduce((acc, v) => acc + v.visitors, 0) || 1;

  const platforms: PlatformBreakdownRow[] = ALL_PLATFORMS_ORDERED.map((p) => {
    const rStat = rangeByPlat.get(p) ?? { visitors: 0, views: 0 };
    const tStat = todayByPlat.get(p) ?? { visitors: 0, views: 0 };
    return {
      platform: p,
      activeNow: activeByPlatform[p],
      visitorsToday: tStat.visitors,
      visitorsRange: rStat.visitors,
      viewsRange: rStat.views,
      sharePct:
        rangeVis > 0 ? Math.round((rStat.visitors / platDenominator) * 1000) / 10 : 0,
    };
  });

  const periodIosVis = rangeByPlat.get("ios_app")?.visitors ?? 0;
  const periodAndroidVis = rangeByPlat.get("android_app")?.visitors ?? 0;
  const periodPwaVis = rangeByPlat.get("pwa_app")?.visitors ?? 0;
  const periodWebVis =
    (rangeByPlat.get("web_mobile")?.visitors ?? 0) +
    (rangeByPlat.get("web_desktop")?.visitors ?? 0);

  // Build complete zero-filled time series in Asia/Jerusalem time
  const seriesMap = new Map(
    seriesRows.map((r) => [
      r.bucket,
      {
        visitors: Number(r.visitors) || 0,
        views: Number(r.views) || 0,
        webViews: Number(r.web_views) || 0,
        appViews: Number(r.app_views) || 0,
      },
    ]),
  );

  const series: TimeSeriesPoint[] = [];
  if (range === "today") {
    for (let h = 0; h < 24; h++) {
      const hh = String(h).padStart(2, "0");
      const hit = seriesMap.get(hh);
      series.push({
        bucket: hh,
        label: `${hh}:00`,
        visitors: hit?.visitors ?? 0,
        views: hit?.views ?? 0,
        webViews: hit?.webViews ?? 0,
        appViews: hit?.appViews ?? 0,
      });
    }
  } else {
    const daysCount = range === "7d" ? 7 : 30;
    const nowIl = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }),
    );
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(nowIl);
      d.setDate(nowIl.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      const hit = seriesMap.get(key);
      series.push({
        bucket: key,
        label: `${dd}/${mm}`,
        visitors: hit?.visitors ?? 0,
        views: hit?.views ?? 0,
        webViews: hit?.webViews ?? 0,
        appViews: hit?.appViews ?? 0,
      });
    }
  }

  const topPages: TopPageRow[] = topPagesRows.map((r) => ({
    path: r.path,
    title: r.title || formatSectionLabel(r.section),
    section: r.section || classifyPathSection(r.path),
    views: Number(r.views) || 0,
    visitors: Number(r.visitors) || 0,
  }));

  const topArticles: TopPageRow[] = topArticlesRows.map((r) => ({
    path: r.path,
    title: r.title || r.path,
    section: r.section || "article",
    views: Number(r.views) || 0,
    visitors: Number(r.visitors) || 0,
  }));

  const totalSecViews = sectionRows.reduce((s, r) => s + (Number(r.views) || 0), 0) || 1;
  const sections: SectionBreakdownRow[] = sectionRows.map((r) => ({
    section: r.section || "other",
    views: Number(r.views) || 0,
    visitors: Number(r.visitors) || 0,
    sharePct:
      rangeViews > 0 ? Math.round(((Number(r.views) || 0) / totalSecViews) * 1000) / 10 : 0,
  }));

  const totalRefVis = refRows.reduce((s, r) => s + (Number(r.visitors) || 0), 0) || 1;
  const referrers: NamedCountRow[] = refRows.map((r) => ({
    name: r.name || "direct",
    visitors: Number(r.visitors) || 0,
    views: Number(r.views) || 0,
    sharePct:
      rangeVis > 0 ? Math.round(((Number(r.visitors) || 0) / totalRefVis) * 1000) / 10 : 0,
  }));

  const totalCityVis = cityRows.reduce((s, r) => s + (Number(r.visitors) || 0), 0) || 1;
  const cities: NamedCountRow[] = cityRows.map((r) => ({
    name: r.name || "غير محدد",
    visitors: Number(r.visitors) || 0,
    views: Number(r.views) || 0,
    sharePct:
      rangeVis > 0 ? Math.round(((Number(r.visitors) || 0) / totalCityVis) * 1000) / 10 : 0,
  }));

  const articleViewsMap: Record<string, number> = {};
  for (const r of allArticleViewRows) {
    const v = Number(r.views) || 0;
    articleViewsMap[r.path] = v;
    const slug = r.path.replace(/^\/(news|israel-news)\//, "");
    if (slug) {
      articleViewsMap[slug] = (articleViewsMap[slug] ?? 0) + v;
      if (slug.startsWith("rp-")) {
        const rawId = slug.slice(3);
        articleViewsMap[rawId] = (articleViewsMap[rawId] ?? 0) + v;
      }
    }
  }

  return {
    range,
    fetchedAt: new Date().toISOString(),
    timezone: "Asia/Jerusalem",
    realtime: {
      activeNow,
      activeLast15m: Number(active15Rows[0]?.n ?? activeNow),
      activeByPlatform,
      activeWebTotal,
      activeAppsTotal,
      topActiveSection,
      topActivePage,
      liveSessions,
    },
    today: {
      visitors: todayVis,
      views: todayViews,
      sessions: todaySess,
      yesterdayVisitors: yestVis,
      yesterdayViews: yestViews,
      trendPct,
      webVisitors:
        (todayByPlat.get("web_mobile")?.visitors ?? 0) +
        (todayByPlat.get("web_desktop")?.visitors ?? 0),
      iosVisitors: todayByPlat.get("ios_app")?.visitors ?? 0,
      androidVisitors: todayByPlat.get("android_app")?.visitors ?? 0,
      pwaVisitors: todayByPlat.get("pwa_app")?.visitors ?? 0,
    },
    period: {
      visitors: rangeVis,
      views: rangeViews,
      sessions: rangeSess,
      avgViewsPerSession:
        rangeSess > 0 ? Math.round((rangeViews / rangeSess) * 10) / 10 : 0,
      webVisitors: periodWebVis,
      appsVisitors: periodIosVis + periodAndroidVis + periodPwaVis,
      iosVisitors: periodIosVis,
      androidVisitors: periodAndroidVis,
      pwaVisitors: periodPwaVis,
    },
    platforms,
    series,
    topPages,
    topArticles,
    sections,
    referrers,
    cities,
    articleViewsMap,
    internal: dbInternal,
  };
}
