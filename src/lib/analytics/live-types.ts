import type { InternalStats } from "./internal.server";

export type VisitorPlatform =
  | "ios_app"
  | "android_app"
  | "pwa_app"
  | "web_mobile"
  | "web_desktop";

export type AnalyticsRangeKey = "today" | "7d" | "30d";

export interface VisitorBeaconInput {
  event: "pageview" | "heartbeat";
  visitorId: string;
  sessionId: string;
  platform: VisitorPlatform;
  osName: string;
  browserName: string;
  path: string;
  pageTitle: string;
  referrer: string;
  lang: string;
  screenW: number;
}

export interface LiveActiveSessionItem {
  visitorShortId: string;
  platform: VisitorPlatform;
  osName: string;
  browserName: string;
  path: string;
  pageTitle: string;
  section: string;
  referrerSource: string;
  country: string;
  city: string;
  viewsInSession: number;
  secondsAgo: number;
  sessionDurationSec: number;
}

export interface PlatformBreakdownRow {
  platform: VisitorPlatform;
  activeNow: number;
  visitorsToday: number;
  visitorsRange: number;
  viewsRange: number;
  sharePct: number;
}

export interface TimeSeriesPoint {
  bucket: string;
  label: string;
  visitors: number;
  views: number;
  webViews: number;
  appViews: number;
}

export interface TopPageRow {
  path: string;
  title: string;
  section: string;
  views: number;
  visitors: number;
}

export interface SectionBreakdownRow {
  section: string;
  views: number;
  visitors: number;
  sharePct: number;
}

export interface NamedCountRow {
  name: string;
  visitors: number;
  views: number;
  sharePct: number;
}

export interface LiveAnalyticsSnapshot {
  range: AnalyticsRangeKey;
  fetchedAt: string;
  timezone: string;
  realtime: {
    activeNow: number;
    activeLast15m: number;
    activeByPlatform: Record<VisitorPlatform, number>;
    activeWebTotal: number;
    activeAppsTotal: number;
    topActiveSection: string;
    topActivePage: string;
    liveSessions: LiveActiveSessionItem[];
  };
  today: {
    visitors: number;
    views: number;
    sessions: number;
    yesterdayVisitors: number;
    yesterdayViews: number;
    trendPct: number | null;
    webVisitors: number;
    iosVisitors: number;
    androidVisitors: number;
    pwaVisitors: number;
  };
  period: {
    visitors: number;
    views: number;
    sessions: number;
    avgViewsPerSession: number;
    webVisitors: number;
    appsVisitors: number;
    iosVisitors: number;
    androidVisitors: number;
    pwaVisitors: number;
  };
  platforms: PlatformBreakdownRow[];
  series: TimeSeriesPoint[];
  topPages: TopPageRow[];
  topArticles: TopPageRow[];
  sections: SectionBreakdownRow[];
  referrers: NamedCountRow[];
  cities: NamedCountRow[];
  articleViewsMap: Record<string, number>;
  internal: InternalStats | null;
}

export const ALL_PLATFORMS_ORDERED: VisitorPlatform[] = [
  "web_mobile",
  "ios_app",
  "android_app",
  "web_desktop",
  "pwa_app",
];

export const PLATFORM_LABELS: Record<
  VisitorPlatform,
  { label: string; shortLabel: string; group: "web" | "app" }
> = {
  ios_app: { label: "تطبيق iOS (آيفون وآيباد)", shortLabel: "تطبيق iOS", group: "app" },
  android_app: { label: "تطبيق Android", shortLabel: "تطبيق Android", group: "app" },
  pwa_app: { label: "تطبيق الويب المثبّت (PWA)", shortLabel: "تطبيق PWA", group: "app" },
  web_mobile: { label: "متصفح الهاتف (موبايل ويب)", shortLabel: "متصفح الهاتف", group: "web" },
  web_desktop: { label: "متصفح الكمبيوتر واللوحي", shortLabel: "متصفح الكمبيوتر", group: "web" },
};

export const SECTION_LABELS: Record<string, string> = {
  home: "الرئيسية",
  article: "قراءة الأخبار والمقالات",
  news: "قسم الأخبار المحلية",
  israel_news: "أخبار إسرائيل",
  sports: "مباريات اليوم والرياضة",
  tech: "أخبار التقنية",
  buses: "حافلات ومواصلات رهط",
  directory: "دليل المحلات والخدمات",
  haraj: "حراج والإعلانات المبوبة",
  today: "صفحة اليوم والطوارئ",
  deals: "العروض والتسوق",
  city: "خريطة ومدينة رهط",
  store: "المتجر الرقمي",
  other: "صفحات أخرى",
};

export const REFERRER_LABELS: Record<string, string> = {
  direct: "دخول مباشر (التطبيق / الرابط)",
  whatsapp: "واتساب (WhatsApp)",
  facebook: "فيسبوك (Facebook)",
  google: "بحث جوجل (Google)",
  instagram: "إنستغرام (Instagram)",
  tiktok: "تيك توك (TikTok)",
  x_twitter: "منصة إكس (X / Twitter)",
  telegram: "تيليغرام (Telegram)",
  youtube: "يوتيوب (YouTube)",
  bing: "بحث Bing",
};

export function formatSectionLabel(key: string): string {
  return SECTION_LABELS[key] || key || "الرئيسية";
}

export function formatReferrerLabel(key: string): string {
  if (!key) return REFERRER_LABELS.direct;
  return REFERRER_LABELS[key] || key;
}

export function classifyPathSection(rawPath: string): string {
  const p = (rawPath || "/").split("?")[0].trim().toLowerCase() || "/";
  if (p === "/") return "home";
  if (/^\/(news|israel-news)\/[^/]+/.test(p)) return "article";
  if (p.startsWith("/israel-news")) return "israel_news";
  if (p.startsWith("/sports-news")) return "sports";
  if (p.startsWith("/tech-news")) return "tech";
  if (p.startsWith("/news")) return "news";
  if (p.startsWith("/buses")) return "buses";
  if (p.startsWith("/directory")) return "directory";
  if (p.startsWith("/haraj") || p.startsWith("/ads")) return "haraj";
  if (p.startsWith("/today")) return "today";
  if (p.startsWith("/deals")) return "deals";
  if (p.startsWith("/city")) return "city";
  if (p.startsWith("/store") || p.startsWith("/cart")) return "store";
  return "other";
}
