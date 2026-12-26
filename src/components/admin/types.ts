import type { SocialFeedStoreConfig } from "@/lib/social-feed/types";
import type { AffiliateStoreConfig } from "@/lib/affiliate/types";

/**
 * Strict TypeScript Interfaces for Rahat Post (رهط بوست) Admin Dashboard
 */

export type AdminTabId =
  | "overview"
  | "analytics"
  | "articles"
  | "feeds"
  | "builder"
  | "buses"
  | "directory"
  | "scores_weather"
  | "affiliate"
  | "social_posts"
  | "ads"
  | "settings";

export type AdminUserRole = "super_admin" | "editor" | "merchant";

export type ArticleCategory =
  | "آخر الأخبار"
  | "أخبار إسرائيل"
  | "رياضة"
  | "أخبار تقنية"
  | "فن و موضة"
  | "رهط والنقب"
  | "بلدية"
  | "اقتصاد"
  | (string & {});

export type ArticleStatus = "published" | "draft" | "breaking";

export interface Article {
  id: string;
  title: string;
  subtitle: string;
  category: ArticleCategory;
  status: ArticleStatus;
  featuredImage: string;
  content: string;
  tags: string[];
  pinnedAsHero: boolean;
  sendPushNotification: boolean;
  authorName: string;
  views: number;
  publishedAt: string;
  updatedAt: string;
}

export interface BreakingNewsBarConfig {
  enabled: boolean;
  text: string;
  link: string;
  durationMinutes: number; // 0 = continuous, 30, 60, 180, 720, 1440
  expiresAt: string | null;
  updatedAt: string;
}

export interface LiveServiceStatus {
  id: "buses" | "matches" | "weather";
  label: string;
  online: boolean;
  latencyMs: number;
  lastSync: string;
  details: string;
}

export interface DashboardKpis {
  visitorsToday: number;
  visitorsTrendPct: number;
  activeNow: number;
  publishedArticlesCount: number;
  services: LiveServiceStatus[];
}

export interface SectionConfig {
  id: string;
  siteSectionKey: string;
  title: string;
  description: string;
  iconName: string;
  visible: boolean;
  order: number;
  badgeText?: string;
}

export interface NavSubLink {
  id: string;
  label: string;
  href: string;
  visible: boolean;
}

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  visible: boolean;
  order: number;
  highlight?: boolean;
  children: NavSubLink[];
}

export interface BusStopSchedule {
  code: string;
  name: string;
  offsetMinutes: number;
}

export interface BusLine {
  id: string;
  number: string;
  scope: "city" | "between";
  from: string;
  to: string;
  operator: string;
  active: boolean;
  liveTracking: boolean;
  stops: BusStopSchedule[];
  arrivalTimes: string[];
  note?: string;
}

export interface BusesTransitConfig {
  liveMapEnabled: boolean;
  pinToHomeTop: boolean;
  syncMobileApps: boolean;
  refreshIntervalSec: number;
  lastMobileSyncAt: string;
  lines: BusLine[];
}

export interface BusinessItem {
  id: string;
  name: string;
  category: string;
  logoUrl: string;
  neighborhood: string;
  phone: string;
  whatsapp?: string;
  workingHours: string;
  currentOffer?: string;
  verified: boolean;
  featuredOnHome: boolean;
  ownerEmail?: string;
  status: "approved" | "pending" | "hidden";
}

export interface MerchantEditRequest {
  id: string;
  businessId: string;
  businessName: string;
  ownerName: string;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
  proposed: {
    logoUrl: string;
    workingHours: string;
    phone: string;
    currentOffer: string;
  };
}

export interface AdminLeagueItem {
  id: string;
  nameAr: string;
  shortAr: string;
  countryAr: string;
  badge: string;
  enabled: boolean;
  builtin?: boolean;
}

export interface LiveMatchCardItem {
  id: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  minuteOrTime: string;
  status: "live" | "upcoming" | "finished";
  leagueId?: string;
  streamUrl?: string;
  channel?: string;
  dateOffset?: -1 | 0 | 1;
}

export interface ScoresAndWeatherConfig {
  matches: {
    enabled: boolean;
    showOnHome: boolean;
    livePulseAnimation: boolean;
    enableFullWeekExpandButton: boolean;
    defaultLeague: string;
    leagues?: AdminLeagueItem[];
    featuredMatches: LiveMatchCardItem[];
  };
  weather: {
    enabled: boolean;
    city: string;
    autoApiSync: boolean;
    apiIntervalMinutes: number;
    currentTempC: number;
    conditionLabel: string;
    manualAlertActive: boolean;
    manualAlertSeverity: "info" | "warning" | "urgent";
    manualAlertText: string;
  };
}

export type WebAdPlacement =
  | "home_top"
  | "home_between_sections"
  | "article_inline"
  | "sidebar_sticky"
  | "buses_banner";

export interface LocalBannerAd {
  id: string;
  title: string;
  imageUrl: string;
  targetUrl: string;
  placement: WebAdPlacement;
  enabled: boolean;
  impressions: number;
  clicks: number;
  expiresAt?: string;
}

export interface AdSlot {
  id: string;
  name: string;
  slotId: string;
  placement: "home" | "newsList" | "article";
  format: "auto" | "horizontal" | "rectangle";
  enabled: boolean;
}

export interface BetweenSectionAdMobSlot {
  id: string;
  label: string;
  afterSectionKey: string;
  enabled: boolean;
  androidEnabled: boolean;
  iosEnabled: boolean;
  androidUnitId: string;
  iosUnitId: string;
  adFormat: "banner" | "native" | "interstitial_trigger";
  fallbackTitle?: string;
  fallbackImageUrl?: string;
  fallbackTargetUrl?: string;
}

export interface AdMobPlatformConfig {
  enabled: boolean;
  appId: string;
  bannerId: string;
  bannerEnabled: boolean;
  interstitialId: string;
  interstitialEnabled: boolean;
  nativeId: string;
  nativeEnabled: boolean;
}

export interface AdsManagementConfig {
  localBanners: LocalBannerAd[];
  adsense: {
    enabled: boolean;
    publisherId: string;
    autoAds: boolean;
    ampAutoAds: boolean;
    gaId: string;
    gaEnabled: boolean;
    gtmId: string;
    gscCode: string;
    slots: AdSlot[];
    adsTxtContent: string;
  };
  admob: {
    publisherId: string;
    testMode: boolean;
    bannerPosition: "bottom" | "top";
    interstitialCooldownSec: number;
    popupOnLaunch?: boolean;
    popupLaunchDelaySec?: number;
    popupOnArticleOpen?: boolean;
    popupArticleEveryN?: number;
    popupOnSectionNav?: boolean;
    inArticleBannerEnabled?: boolean;
    android: AdMobPlatformConfig;
    ios: AdMobPlatformConfig;
    betweenSectionSlots: BetweenSectionAdMobSlot[];
  };
}

export interface ApiEndpointConfig {
  id: string;
  label: string;
  path: string;
  method: "GET" | "POST";
  enabled: boolean;
  status: "healthy" | "degraded" | "offline";
}

export interface AdminUserAccount {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
  assignedBusinessId?: string;
  active: boolean;
  lastLogin: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: AdminUserRole;
  module: string;
  action: string;
}

export interface AppearanceAndSystemConfig {
  appearance: {
    siteName: string;
    tagline: string;
    logoUrl: string;
    primaryColor: string;
    primaryHoverColor: string;
    backgroundColor: string;
    surfaceColor: string;
    textColor: string;
    displayMode: "light" | "dark" | "auto";
    compactCards: boolean;
  };
  api: {
    baseUrl: string;
    siriTransitKey: string;
    weatherApiKey: string;
    footballApiKey: string;
    vapidPublicKey: string;
    endpoints: ApiEndpointConfig[];
  };
  users: AdminUserAccount[];
  auditLog: AuditLogEntry[];
}

export interface AdminDashboardState {
  breakingNews: BreakingNewsBarConfig;
  kpis: DashboardKpis;
  articles: Article[];
  homeSections: SectionConfig[];
  navbarLinks: NavItemConfig[];
  buses: BusesTransitConfig;
  businesses: BusinessItem[];
  merchantRequests: MerchantEditRequest[];
  scoresWeather: ScoresAndWeatherConfig;
  affiliate: AffiliateStoreConfig;
  socialPosts: SocialFeedStoreConfig;
  ads: AdsManagementConfig;
  system: AppearanceAndSystemConfig;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}
