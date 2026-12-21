/**
 * Facebook & X (Twitter) Square Homepage Posts Slider — Types, Parsers & Sanitizers
 * Default state: `enabled: false` (strictly hidden on website & mobile apps until activated in /admin).
 */

export type SocialPlatform = "facebook" | "x";

export interface SocialProfile {
  id: string;
  platform: SocialPlatform;
  profileUrl: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  verified: boolean;
  /** Optional RSS / Atom / JSONFeed bridge URL (e.g. RSS.app, FetchRSS, OpenRSS, Nitter/XCancel RSS) */
  customRssUrl: string;
  enabled: boolean;
  maxPosts: number;
  lastSyncAt: string;
  lastSyncStatus: "idle" | "ok" | "partial" | "error";
  lastSyncMessage: string;
  fetchedCount: number;
}

export interface SocialPostItem {
  id: string;
  profileId: string;
  platform: SocialPlatform;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  verified: boolean;
  content: string;
  imageUrl: string;
  postUrl: string;
  publishedAt: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  pinned: boolean;
  enabled: boolean;
  isManual: boolean;
}

export interface SocialFeedSettings {
  /** Master switch: FALSE by default so nothing appears on the public site/app until turned ON! */
  enabled: boolean;
  showOnHome: boolean;
  sectionTitle: string;
  autoFetchEnabled: boolean;
  refreshIntervalMin: number;
  autoSlideEnabled: boolean;
  slideIntervalSec: number;
  showPlatformFilter: boolean;
  showEngagementStats: boolean;
  maxSlidesOnHome: number;
}

export interface SocialFeedStoreConfig {
  settings: SocialFeedSettings;
  profiles: SocialProfile[];
  posts: SocialPostItem[];
  lastGlobalSyncAt: string;
}

export const DEFAULT_SOCIAL_FEED_SETTINGS: SocialFeedSettings = {
  enabled: false, // STRICTLY HIDDEN BY DEFAULT UNTIL ENABLED BY ADMIN!
  showOnHome: true,
  sectionTitle: "آخر المنشورات",
  autoFetchEnabled: true,
  refreshIntervalMin: 15,
  autoSlideEnabled: true,
  slideIntervalSec: 6,
  showPlatformFilter: true,
  showEngagementStats: true,
  maxSlidesOnHome: 10,
};

export const INITIAL_SOCIAL_PROFILES: SocialProfile[] = [
  {
    id: "prof-fb-rahatpost",
    platform: "facebook",
    profileUrl: "https://www.facebook.com/rahatpost",
    handle: "@RahatPost.Official",
    displayName: "رهط بوست — الصفحة الرسمية",
    avatarUrl: "",
    verified: true,
    customRssUrl: "",
    enabled: true,
    maxPosts: 6,
    lastSyncAt: "2026-12-21T09:00:00.000Z",
    lastSyncStatus: "ok",
    lastSyncMessage: "جاهز للمزامنة التلقائية",
    fetchedCount: 1,
  },
  {
    id: "prof-x-rahatpost",
    platform: "x",
    profileUrl: "https://x.com/RahatPost",
    handle: "@RahatPost_News",
    displayName: "رهط بوست — الحساب الإخباري",
    avatarUrl: "",
    verified: true,
    customRssUrl: "",
    enabled: true,
    maxPosts: 6,
    lastSyncAt: "2026-12-21T09:00:00.000Z",
    lastSyncStatus: "ok",
    lastSyncMessage: "جاهز للمزامنة التلقائية",
    fetchedCount: 1,
  },
];

export const INITIAL_SOCIAL_POSTS: SocialPostItem[] = [
  {
    id: "spost-fb-101",
    profileId: "prof-fb-rahatpost",
    platform: "facebook",
    authorName: "رهط بوست — الصفحة الرسمية",
    authorHandle: "@RahatPost.Official",
    authorAvatar: "",
    verified: true,
    content:
      "تغطية خاصة: متابعة ميدانية لأهم أخبار وفعاليات مدينة رهط والنقب على مدار الساعة، شاركونا آراءكم ومقترحاتكم عبر صفحتنا الرسمية.",
    imageUrl:
      "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80",
    postUrl: "https://www.facebook.com/rahatpost",
    publishedAt: "2026-12-21T08:30:00.000Z",
    likesCount: 420,
    commentsCount: 38,
    sharesCount: 24,
    pinned: false,
    enabled: true,
    isManual: true,
  },
  {
    id: "spost-x-102",
    profileId: "prof-x-rahatpost",
    platform: "x",
    authorName: "رهط بوست — الحساب الإخباري",
    authorHandle: "@RahatPost_News",
    authorAvatar: "",
    verified: true,
    content:
      "عاجل | تحديثات مباشرة لأحوال الطرق، مواعيد الحافلات، وأبرز المستجدات المحلية في رهط والنقب لحظة بلحظة عبر منصة رهط بوست.",
    imageUrl: "",
    postUrl: "https://x.com/RahatPost",
    publishedAt: "2026-12-21T08:45:00.000Z",
    likesCount: 285,
    commentsCount: 19,
    sharesCount: 52,
    pinned: false,
    enabled: true,
    isManual: true,
  },
];

export const DEFAULT_SOCIAL_FEED_STORE: SocialFeedStoreConfig = {
  settings: DEFAULT_SOCIAL_FEED_SETTINGS,
  profiles: INITIAL_SOCIAL_PROFILES,
  posts: INITIAL_SOCIAL_POSTS,
  lastGlobalSyncAt: "",
};

/**
 * Parses a pasted Facebook or X profile URL or @handle into normalized platform, handle, slug, and canonical URL.
 */
export function parseSocialProfileInput(
  rawInput: string,
  fallbackPlatform: SocialPlatform = "facebook",
): {
  platform: SocialPlatform;
  slug: string;
  handle: string;
  profileUrl: string;
  inferredDisplayName: string;
  isDirectRss: boolean;
} {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) {
    return {
      platform: fallbackPlatform,
      slug: "",
      handle: "",
      profileUrl: "",
      inferredDisplayName: "",
      isDirectRss: false,
    };
  }

  const isDirectRss =
    /\.(xml|rss|atom|json)(\?|$)/i.test(trimmed) ||
    /\/(rss|feed|atom)(\/|\?|$)/i.test(trimmed) ||
    /rss\.app|fetchrss\.com|openrss\.org|xcancel\.com\/.+\/rss|nitter\./i.test(trimmed);

  let platform: SocialPlatform = fallbackPlatform;
  if (/(?:^|\/\/|\.)(?:x\.com|twitter\.com|xcancel\.com|nitter\.|fxtwitter\.com|vxtwitter\.com)/i.test(trimmed)) {
    platform = "x";
  } else if (/(?:^|\/\/|\.)(?:facebook\.com|fb\.com|fb\.watch|m\.facebook\.com)/i.test(trimmed)) {
    platform = "facebook";
  }

  // Handle bare @username input
  if (!/^https?:\/\//i.test(trimmed) && !trimmed.includes("/")) {
    const clean = trimmed.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 60);
    const profileUrl =
      platform === "x" ? `https://x.com/${clean}` : `https://www.facebook.com/${clean}`;
    return {
      platform,
      slug: clean,
      handle: clean ? `@${clean}` : "",
      profileUrl,
      inferredDisplayName: clean || (platform === "x" ? "حساب X" : "صفحة فيسبوك"),
      isDirectRss: false,
    };
  }

  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    const host = u.hostname.toLowerCase();
    if (host.includes("x.com") || host.includes("twitter.com") || host.includes("xcancel.com") || host.includes("nitter")) {
      platform = "x";
    } else if (host.includes("facebook.com") || host.includes("fb.com") || host.includes("fb.watch")) {
      platform = "facebook";
    }

    const segs = u.pathname
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);

    if (platform === "facebook") {
      // Handle profile.php?id=12345 or people/Name/12345 or /PageSlug
      const profileId = u.searchParams.get("id");
      let slug = segs[0] || "";
      if (slug === "profile.php" && profileId) {
        slug = profileId;
      } else if (slug === "people" && segs[1]) {
        slug = segs[2] || segs[1];
      } else if ((slug === "pages" || slug === "p") && segs[1]) {
        slug = segs[1];
      }
      const cleanSlug = decodeURIComponent(slug).replace(/^@+/, "").slice(0, 80);
      const canonical =
        segs[0] === "profile.php" && profileId
          ? `https://www.facebook.com/profile.php?id=${encodeURIComponent(profileId)}`
          : cleanSlug
            ? `https://www.facebook.com/${cleanSlug}`
            : withProto;
      return {
        platform: "facebook",
        slug: cleanSlug,
        handle: cleanSlug ? `@${cleanSlug}` : "@FacebookPage",
        profileUrl: isDirectRss ? withProto : canonical,
        inferredDisplayName: cleanSlug.replace(/[._-]+/g, " ") || "صفحة فيسبوك",
        isDirectRss,
      };
    }

    // X / Twitter URL
    const reserved = new Set(["home", "explore", "i", "intent", "search", "hashtag", "share"]);
    const firstSeg = segs[0] && !reserved.has(segs[0].toLowerCase()) ? segs[0] : segs[1] || "";
    const cleanUser = decodeURIComponent(firstSeg).replace(/^@+/, "").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 40);
    return {
      platform: "x",
      slug: cleanUser,
      handle: cleanUser ? `@${cleanUser}` : "@X_Account",
      profileUrl: isDirectRss ? withProto : cleanUser ? `https://x.com/${cleanUser}` : withProto,
      inferredDisplayName: cleanUser || "حساب X",
      isDirectRss,
    };
  } catch {
    return {
      platform,
      slug: trimmed.slice(0, 50),
      handle: `@${trimmed.replace(/^@+/, "").slice(0, 30)}`,
      profileUrl: withProto,
      inferredDisplayName: platform === "x" ? "حساب X" : "صفحة فيسبوك",
      isDirectRss,
    };
  }
}

/**
 * Parses compact quickLink `fbxpostscfg` synced into SiteSettings for instant SSR/CSR homepage visibility gating.
 * STRICTLY returns `enabled: false` unless explicitly `"on:1"`.
 */
export function parseSocialQuickLinkFlag(
  quickLinks: { id: string; title?: string; subtitle?: string }[] | undefined,
): {
  enabled: boolean;
  showOnHome: boolean;
  autoSlideEnabled: boolean;
  slideIntervalSec: number;
  sectionTitle: string;
} {
  const item = (quickLinks ?? []).find((q) => q.id === "fbxpostscfg");
  if (!item) {
    return {
      enabled: false,
      showOnHome: true,
      autoSlideEnabled: true,
      slideIntervalSec: DEFAULT_SOCIAL_FEED_SETTINGS.slideIntervalSec,
      sectionTitle: DEFAULT_SOCIAL_FEED_SETTINGS.sectionTitle,
    };
  }
  const sub = item.subtitle ?? "";
  const parts = new Map<string, string>();
  for (const tok of sub.split("|")) {
    const idx = tok.indexOf(":");
    if (idx > 0) parts.set(tok.slice(0, idx), tok.slice(idx + 1));
  }
  const secNum = Number(parts.get("sec"));
  return {
    enabled: parts.get("on") === "1", // STRICTLY FALSE UNLESS EXPLICITLY "on:1"
    showOnHome: parts.get("home") !== "0",
    autoSlideEnabled: parts.get("auto") !== "0",
    slideIntervalSec: Number.isFinite(secNum) && secNum >= 3 && secNum <= 30 ? secNum : 6,
    sectionTitle: (item.title ?? "").trim() || DEFAULT_SOCIAL_FEED_SETTINGS.sectionTitle,
  };
}

export function sanitizeSocialFeedStore(raw: unknown): SocialFeedStoreConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<SocialFeedStoreConfig>;
  const s = (obj.settings && typeof obj.settings === "object"
    ? obj.settings
    : {}) as Partial<SocialFeedSettings>;

  const cleanStr = (v: unknown, max: number, d = "") =>
    typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, max) : d;
  const cleanContent = (v: unknown, max: number, d = "") =>
    typeof v === "string" ? v.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/[<>]/g, "").trim().slice(0, max) : d;
  const cleanNum = (v: unknown, lo: number, hi: number, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d;
  };

  const settings: SocialFeedSettings = {
    enabled: s.enabled === true, // NEVER defaults to true unless explicitly boolean true!
    showOnHome: s.showOnHome !== false,
    sectionTitle:
      cleanStr(s.sectionTitle, 70, DEFAULT_SOCIAL_FEED_SETTINGS.sectionTitle) ||
      DEFAULT_SOCIAL_FEED_SETTINGS.sectionTitle,
    autoFetchEnabled: s.autoFetchEnabled !== false,
    refreshIntervalMin: cleanNum(s.refreshIntervalMin, 5, 180, 15),
    autoSlideEnabled: s.autoSlideEnabled !== false,
    slideIntervalSec: cleanNum(s.slideIntervalSec, 3, 25, 6),
    showPlatformFilter: s.showPlatformFilter !== false,
    showEngagementStats: s.showEngagementStats !== false,
    maxSlidesOnHome: cleanNum(s.maxSlidesOnHome, 2, 24, 10),
  };

  const rawProfiles = Array.isArray(obj.profiles) ? obj.profiles : INITIAL_SOCIAL_PROFILES;
  const profiles: SocialProfile[] = [];
  for (const item of rawProfiles.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<SocialProfile>;
    const platform: SocialPlatform = p.platform === "x" ? "x" : "facebook";
    const parsedInput = parseSocialProfileInput(p.profileUrl || p.handle || "", platform);
    const profileUrl = cleanStr(p.profileUrl, 500) || parsedInput.profileUrl;
    if (!profileUrl) continue;
    const statusRaw = p.lastSyncStatus;
    const lastSyncStatus: SocialProfile["lastSyncStatus"] =
      statusRaw === "ok" || statusRaw === "partial" || statusRaw === "error" ? statusRaw : "idle";

    profiles.push({
      id: cleanStr(p.id, 48) || `prof-${platform}-${Date.now()}-${profiles.length}`,
      platform,
      profileUrl,
      handle: cleanStr(p.handle, 60) || parsedInput.handle || (platform === "x" ? "@X_Account" : "@Facebook"),
      displayName:
        cleanStr(p.displayName, 90) ||
        parsedInput.inferredDisplayName ||
        (platform === "x" ? "حساب إكس (X)" : "صفحة فيسبوك"),
      avatarUrl: cleanStr(p.avatarUrl, 600),
      verified: p.verified !== false,
      customRssUrl: cleanStr(p.customRssUrl, 600),
      enabled: p.enabled !== false,
      maxPosts: cleanNum(p.maxPosts, 1, 20, 6),
      lastSyncAt: cleanStr(p.lastSyncAt, 40) || new Date().toISOString(),
      lastSyncStatus,
      lastSyncMessage: cleanStr(p.lastSyncMessage, 160),
      fetchedCount: cleanNum(p.fetchedCount, 0, 500, 0),
    });
  }

  const rawPosts = Array.isArray(obj.posts) ? obj.posts : INITIAL_SOCIAL_POSTS;
  const posts: SocialPostItem[] = [];
  for (const item of rawPosts.slice(0, 120)) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<SocialPostItem>;
    const content = cleanContent(p.content, 700);
    const imageUrl = cleanStr(p.imageUrl, 700);
    if (!content && !imageUrl) continue;
    const platform: SocialPlatform = p.platform === "x" ? "x" : "facebook";
    posts.push({
      id: cleanStr(p.id, 64) || `spost-${platform}-${Date.now()}-${posts.length}`,
      profileId: cleanStr(p.profileId, 48) || (profiles[0]?.id ?? "manual"),
      platform,
      authorName:
        cleanStr(p.authorName, 90) || (platform === "x" ? "رهط بوست — X" : "رهط بوست — فيسبوك"),
      authorHandle: cleanStr(p.authorHandle, 60) || (platform === "x" ? "@RahatPost" : "@RahatPost"),
      authorAvatar: cleanStr(p.authorAvatar, 600),
      verified: p.verified !== false,
      content,
      imageUrl,
      postUrl:
        cleanStr(p.postUrl, 600) ||
        (platform === "x" ? "https://x.com" : "https://www.facebook.com"),
      publishedAt: cleanStr(p.publishedAt, 40) || new Date().toISOString(),
      likesCount: cleanNum(p.likesCount, 0, 9_999_999, 0),
      commentsCount: cleanNum(p.commentsCount, 0, 9_999_999, 0),
      sharesCount: cleanNum(p.sharesCount, 0, 9_999_999, 0),
      pinned: Boolean(p.pinned),
      enabled: p.enabled !== false,
      isManual: Boolean(p.isManual),
    });
  }

  return {
    settings,
    profiles,
    posts,
    lastGlobalSyncAt: cleanStr(obj.lastGlobalSyncAt, 40),
  };
}
