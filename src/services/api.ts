import { adminLiveAnalytics } from "@/lib/analytics/api";
import type { AnalyticsRangeKey, LiveAnalyticsSnapshot } from "@/lib/analytics/live-types";
import { BUILTIN_LEAGUES } from "@/lib/news/matches";
import { adminGetSocialFeed, adminSaveSocialFeed } from "@/lib/social-feed/api";
import { DEFAULT_SOCIAL_FEED_STORE, sanitizeSocialFeedStore } from "@/lib/social-feed/types";
import { adminGetAffiliateStore, adminSaveAffiliateStore } from "@/lib/affiliate/api";
import { DEFAULT_AFFILIATE_STORE, sanitizeAffiliateStore } from "@/lib/affiliate/types";
import { normalizeAdMobUnitId } from "@/services/admobService";
import type { LocalBannerAd } from "@/components/admin/types";
import { EXACT_HOMEPAGE_SECTIONS, INITIAL_ADMIN_DATA } from "@/data/mockData";
import { adminListSections, adminSaveSection } from "@/lib/news/auto-admin";
import type {
  AdminDashboardState,
  AdsManagementConfig,
  Article,
  ArticleCategory,
  BreakingNewsBarConfig,
  MerchantEditRequest,
} from "@/components/admin/types";
import { adminGetSiteSettings, adminSaveSiteSettings } from "@/lib/site-settings/api";
import {
  AD_PLACEMENTS,
  DEFAULT_SETTINGS,
  HOME_SECTIONS,
  NAV_ITEMS,
  normalizeAdsensePub,
  syncHomeOrderToSliderCfg,
  type AdPlacement,
  type HomeSectionId,
  type NavId,
  type SiteSettings,
  type Toggle,
} from "@/lib/site-settings/types";
import { adminListStaffNews, adminSaveStaffNews, adminUpdateStaffNews } from "@/lib/staff-news/api";
import { adminDecide, adminList } from "@/lib/directory/api";
import { adminGetMatchesSettings, adminSaveMatchesSettings } from "@/lib/news/matches";
import { mediaUrl } from "@/lib/media/types";

const LOCAL_CACHE_KEY = "rahatpost_admin_v3_state";

function encodePayload(obj: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(obj ?? {}));
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function toBase64Url(jsonStr: string): string {
  return encodePayload(JSON.parse(jsonStr))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url<T>(b64u: string): T | null {
  try {
    const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}


function healAdmobState(admob: AdsManagementConfig["admob"]): AdsManagementConfig["admob"] {
  const fixPlat = (p: AdsManagementConfig["admob"]["android"]) => ({
    ...p,
    appId: /^ca-app-pub-\d{10,20}~\d{6,16}$/.test(String(p.appId ?? "").trim())
      ? String(p.appId).trim()
      : "ca-app-pub-3208893837455367~8886366535",
    bannerId: normalizeAdMobUnitId(p.bannerId, "banner"),
    interstitialId: normalizeAdMobUnitId(p.interstitialId, "interstitial"),
    nativeId: normalizeAdMobUnitId(p.nativeId, "banner"),
  });
  return {
    ...admob,
    interstitialCooldownSec:
      typeof admob.interstitialCooldownSec === "number" && admob.interstitialCooldownSec >= 30
        ? admob.interstitialCooldownSec
        : 90,
    popupOnLaunch: admob.popupOnLaunch !== false,
    popupLaunchDelaySec:
      typeof admob.popupLaunchDelaySec === "number"
        ? Math.min(30, Math.max(2, admob.popupLaunchDelaySec))
        : 4,
    popupOnArticleOpen: admob.popupOnArticleOpen !== false,
    popupArticleEveryN:
      typeof admob.popupArticleEveryN === "number"
        ? Math.min(10, Math.max(1, admob.popupArticleEveryN))
        : 1,
    popupOnSectionNav: admob.popupOnSectionNav !== false,
    inArticleBannerEnabled: admob.inArticleBannerEnabled !== false,
    android: fixPlat(admob.android),
    ios: fixPlat(admob.ios),
    betweenSectionSlots: (admob.betweenSectionSlots ?? []).map((s) => ({
      ...s,
      androidUnitId: normalizeAdMobUnitId(
        s.androidUnitId,
        s.adFormat === "interstitial_trigger" ? "interstitial" : "banner",
      ),
      iosUnitId: normalizeAdMobUnitId(
        s.iosUnitId,
        s.adFormat === "interstitial_trigger" ? "interstitial" : "banner",
      ),
    })),
  };
}

export async function callAdminServerRpc<T = Record<string, unknown>>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const res = await fetch(`/admin?_rpc=${Date.now()}`, {
    method: "GET",
    credentials: "include",
    headers: {
      "x-rp-admin-action": action,
      "x-rp-admin-payload": encodePayload(payload),
      accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

function mapStaffCategoryToAdmin(cat: string): ArticleCategory {
  if (cat === "رياضة") return "رياضة";
  if (cat === "أعمال") return "اقتصاد";
  if (cat === "بلدية") return "بلدية";
  if (/فن|موضة/.test(cat)) return "فن و موضة";
  return "آخر الأخبار";
}

function mapAdminCategoryToStaff(cat: ArticleCategory): string {
  if (cat === "رياضة") return "رياضة";
  if (cat === "اقتصاد") return "أعمال";
  if (cat === "بلدية") return "بلدية";
  if (cat === "أخبار إسرائيل") return "النقب";
  return "رهط";
}


export async function fetchLiveAnalyticsSnapshot(
  range: AnalyticsRangeKey = "today",
): Promise<LiveAnalyticsSnapshot | null> {
  try {
    const direct = await adminLiveAnalytics({ data: { range } });
    if (direct?.authed && direct.snapshot) return direct.snapshot;
  } catch {
    /* fallback to admin RPC */
  }
  try {
    const rpc = await callAdminServerRpc<{ ok?: boolean; snapshot?: LiveAnalyticsSnapshot }>(
      "admin-live-analytics",
      { range },
    );
    if (rpc?.ok && rpc.snapshot) return rpc.snapshot;
  } catch {
    /* offline */
  }
  return null;
}

export async function checkServerConnection(): Promise<{ online: boolean; latencyMs: number }> {
  const t0 = performance.now();
  try {
    const res = await callAdminServerRpc<{ ok?: boolean }>("ping-health", {});
    const latencyMs = Math.max(8, Math.round(performance.now() - t0));
    return { online: Boolean(res?.ok), latencyMs };
  } catch {
    return { online: false, latencyMs: 0 };
  }
}

/**
 * Loads full Admin Dashboard state from live PostgreSQL / Server Functions,
 * strictly preserving ALL existing AdSense (publisherId, slots, GA4, GTM, GSC, AMP) & AdMob (Android & iOS) settings!
 */
export async function loadAdminDashboardState(): Promise<{
  state: AdminDashboardState;
  source: "server" | "local";
}> {
  let base: AdminDashboardState = structuredClone(INITIAL_ADMIN_DATA);

  if (typeof window !== "undefined") {
    try {
      const cached = window.localStorage.getItem(LOCAL_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<AdminDashboardState>;
        base = {
          ...base,
          ...parsed,
          kpis: { ...base.kpis, services: parsed.kpis?.services ?? base.kpis.services, visitorsToday: 0, visitorsTrendPct: 0, activeNow: 0 },
          affiliate: sanitizeAffiliateStore(parsed.affiliate ?? base.affiliate),
          socialPosts: sanitizeSocialFeedStore(parsed.socialPosts ?? base.socialPosts),
          ads: {
            ...base.ads,
            ...(parsed.ads ?? {}),
            adsense: { ...base.ads.adsense, ...(parsed.ads?.adsense ?? {}) },
            admob: { ...base.ads.admob, ...(parsed.ads?.admob ?? {}) },
          },
        };
      }
    } catch {
      /* ignore corrupt local cache */
    }
  }

  try {
    const [rpcSnap, siteRes, staffRes, dirRes, matchesRes, rssSecsRes, affStoreRes, socialFeedRes] = await Promise.allSettled([
      callAdminServerRpc<{ ok?: boolean; state?: Partial<AdminDashboardState>; adsTxt?: string }>(
        "admin-dashboard-load",
        {},
      ),
      adminGetSiteSettings(),
      adminListStaffNews(),
      adminList(),
      adminGetMatchesSettings(),
      adminListSections(),
      adminGetAffiliateStore(),
      adminGetSocialFeed(),
    ]);

    let connectedToServer = false;

    if (rpcSnap.status === "fulfilled" && rpcSnap.value?.ok) {
      connectedToServer = true;
      if (rpcSnap.value.state && typeof rpcSnap.value.state === "object") {
        const srv = rpcSnap.value.state;
        base = {
          ...base,
          ...srv,
          kpis: { ...base.kpis, services: srv.kpis?.services ?? base.kpis.services, visitorsToday: 0, visitorsTrendPct: 0, activeNow: 0 },
          ads: {
            ...base.ads,
            ...(srv.ads ?? {}),
            adsense: { ...base.ads.adsense, ...(srv.ads?.adsense ?? {}) },
            admob: {
              ...base.ads.admob,
              ...(srv.ads?.admob ?? {}),
              android: { ...base.ads.admob.android, ...(srv.ads?.admob?.android ?? {}) },
              ios: { ...base.ads.admob.ios, ...(srv.ads?.admob?.ios ?? {}) },
            },
          },
        };
      }
      if (typeof rpcSnap.value.adsTxt === "string" && rpcSnap.value.adsTxt.trim()) {
        base.ads.adsense.adsTxtContent = rpcSnap.value.adsTxt;
      }
    }

    // Authoritative merge from live SiteSettings (NEVER lose existing AdSense, slots, GA4, GTM, GSC, or AdMob!)
    if (siteRes.status === "fulfilled" && siteRes.value?.authed && siteRes.value.settings) {
      connectedToServer = true;
      const st = siteRes.value.settings;

      if (st.announce?.text) {
        base.breakingNews = {
          ...base.breakingNews,
          enabled: st.announce.enabled,
          text: st.announce.text,
          link: st.announce.link || "/news",
        };
      }

      base.system.appearance = {
        ...base.system.appearance,
        siteName: st.texts.siteName || base.system.appearance.siteName,
        tagline: st.texts.tagline || base.system.appearance.tagline,
        logoUrl: st.logoKey ? mediaUrl(st.logoKey) : base.system.appearance.logoUrl,
        primaryColor: st.theme.primary ? st.theme.primary.toUpperCase() : base.system.appearance.primaryColor,
      };

      const sliderItem = (st.quickLinks ?? []).find((q) => q.id === "slidercfg");
      const ampAutoAds = !(sliderItem?.title ?? "").includes("amp:0");

      // Preserve real Web AdSense slots while stripping accidental mobile AdMob unit numbers that caused blank unfilled boxes!
      const ADMOB_UNIT_NUMS = new Set(["8546954170", "5439951244", "6123987410", "7291846321", "6300978111"]);
      const liveSlots = Array.isArray(st.google.slots)
        ? st.google.slots
            .filter((s) => s.slot && !ADMOB_UNIT_NUMS.has(String(s.slot).trim()))
            .map((s, idx) => ({
              id: s.id || `slot0${idx + 1}`,
              name: AD_PLACEMENTS[s.placement] || `وحدة إعلانية #${idx + 1}`,
              slotId: s.slot,
              placement: s.placement,
              format: "auto" as const,
              enabled: true,
            }))
        : [];

      base.ads.adsense = {
        ...base.ads.adsense,
        enabled: st.google.adsenseEnabled,
        publisherId: st.google.adsensePub || base.ads.adsense.publisherId,
        autoAds: st.google.autoAds,
        ampAutoAds,
        gaId: st.google.gaId ?? "",
        gaEnabled: Boolean(st.google.gaEnabled),
        gtmId: st.google.gtmId ?? "",
        gscCode: st.google.gscCode ?? "",
        slots: liveSlots,
      };

      // Load live AdMob config from quickLinks `admobcfg` if present
      const admobItem = (st.quickLinks ?? []).find((q) => q.id === "admobcfg");
      if (admobItem?.subtitle) {
        const decodedAdmob = fromBase64Url<AdsManagementConfig["admob"]>(admobItem.subtitle);
        if (decodedAdmob && decodedAdmob.android && decodedAdmob.ios) {
          base.ads.admob = {
            ...base.ads.admob,
            ...decodedAdmob,
            android: { ...base.ads.admob.android, ...decodedAdmob.android },
            ios: { ...base.ads.admob.ios, ...decodedAdmob.ios },
          };
        }
      }
      base.ads.admob = healAdmobState(base.ads.admob);

      // Load live Local Banners from quickLinks `locbancfg` if present
      const locBanItem = (st.quickLinks ?? []).find((q) => q.id === "locbancfg");
      if (locBanItem?.subtitle) {
        const decodedBans = fromBase64Url<LocalBannerAd[]>(locBanItem.subtitle);
        if (Array.isArray(decodedBans) && decodedBans.length > 0) {
          const byId = new Map(base.ads.localBanners.map((b) => [b.id, b]));
          for (const lb of decodedBans) {
            if (lb?.id) byId.set(lb.id, lb);
          }
          base.ads.localBanners = [...byId.values()];
        }
      }

      // Ensure ads.txt contains BOTH active Web AdSense pub and Mobile AdMob pub
      const requiredPubs = new Set<string>(["pub-9063892572843254", "pub-3208893837455367"]);
      const webPubClean = (base.ads.adsense.publisherId || "").replace(/^ca-/, "").trim();
      const mobPubClean = (base.ads.admob.publisherId || "").replace(/^ca-/, "").trim();
      if (/^pub-\d{10,20}$/.test(webPubClean)) requiredPubs.add(webPubClean);
      if (/^pub-\d{10,20}$/.test(mobPubClean)) requiredPubs.add(mobPubClean);
      const curTxt = base.ads.adsense.adsTxtContent || "";
      const txtLines = curTxt
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      for (const p of requiredPubs) {
        if (!txtLines.some((l) => l.includes(p))) {
          txtLines.push(`google.com, ${p}, DIRECT, f08c47fec0942fa0`);
        }
      }
      base.ads.adsense.adsTxtContent = txtLines.join("\n");

      // Sync exact Homepage Section Names (1-to-1 with rahatpost.com) + dynamic custom sections (e.g. فن و موضة)
      const exactTitleByKey = new Map(
        EXACT_HOMEPAGE_SECTIONS.map((s) => [s.siteSectionKey, s]),
      );
      const mergedSecs = base.homeSections.map((s) => {
        const exact = exactTitleByKey.get(s.siteSectionKey);
        return exact
          ? { ...s, title: exact.title, description: exact.description }
          : s;
      });
      for (const [k, tmpl] of exactTitleByKey.entries()) {
        if (!mergedSecs.some((x) => x.siteSectionKey === k)) {
          mergedSecs.push(structuredClone(tmpl));
        }
      }

      // Also inject any custom RSS sections from database (such as "فن و موضة" or user-created sections)
      if (rssSecsRes.status === "fulfilled" && rssSecsRes.value?.authed) {
        const builtinRss = new Set(["news", "israel", "sports", "tech", "weather"]);
        for (const cs of rssSecsRes.value.sections) {
          if (builtinRss.has(cs.id)) continue;
          const cKey = `csec~${cs.name.trim()}`;
          const existingIdx = mergedSecs.findIndex(
            (x) =>
              x.siteSectionKey === cKey ||
              x.siteSectionKey === `csec~${cs.id}` ||
              x.title.trim() === cs.name.trim(),
          );
          if (existingIdx !== -1) {
            mergedSecs[existingIdx] = {
              ...mergedSecs[existingIdx],
              siteSectionKey: cKey,
              title: cs.name.trim(),
              visible: cs.enabled && cs.home,
            };
          } else {
            mergedSecs.push({
              id: `sec-${cs.id}`,
              siteSectionKey: cKey,
              title: cs.name.trim(),
              description: `قسم تغذية مخصص (${cs.feeds.length} روابط RSS)`,
              iconName: "Sparkles",
              visible: cs.enabled && cs.home,
              order: mergedSecs.length + 1,
              badgeText: "قسم مخصص",
            });
          }
        }
      }

      const seenKeys = new Set<string>();
      const uniqueSecs = mergedSecs.filter((s) => {
        const norm = s.siteSectionKey.trim().toLowerCase();
        if (!norm || seenKeys.has(norm)) return false;
        seenKeys.add(norm);
        return true;
      });

      // Read ordering from slidercfg (/hord) first if present, then st.home
      const hordUrl = sliderItem?.url?.startsWith("/__hord?") ? sliderItem.url.slice(8) : "";
      const orderMap = new Map<string, { idx: number; visible: boolean }>();
      if (hordUrl) {
        hordUrl
          .split("|")
          .filter(Boolean)
          .forEach((tok, idx) => {
            const colon = tok.lastIndexOf(":");
            const rawK = (colon > 0 ? tok.slice(0, colon) : tok).replace(/%20/g, " ").trim();
            const vis = colon > 0 ? tok.slice(colon + 1) !== "0" : true;
            orderMap.set(rawK, { idx, visible: vis });
          });
      }
      if (Array.isArray(st.home)) {
        st.home.forEach((h, idx) => {
          if (!orderMap.has(h.id)) {
            orderMap.set(h.id, { idx: 100 + idx, visible: h.visible });
          } else {
            const cur = orderMap.get(h.id)!;
            orderMap.set(h.id, { idx: cur.idx, visible: h.visible });
          }
        });
      }

      base.homeSections = uniqueSecs
        .map((sec, i) => {
          const hit = orderMap.get(sec.siteSectionKey);
          return hit ? { ...sec, visible: hit.visible, order: hit.idx + 1 } : { ...sec, order: 200 + i };
        })
        .sort((a, b) => a.order - b.order)
        .map((sec, i) => ({ ...sec, order: i + 1 }));
    }

    // Merge real Staff News articles from DB
    if (staffRes.status === "fulfilled" && staffRes.value?.authed && staffRes.value.items.length > 0) {
      connectedToServer = true;
      const dbArticles: Article[] = staffRes.value.items.map((item, index) => ({
        id: item.id,
        title: item.title,
        subtitle: item.body.slice(0, 110),
        category: mapStaffCategoryToAdmin(item.category),
        status: item.breaking ? "breaking" : "published",
        featuredImage: item.imageKey ? mediaUrl(item.imageKey) : base.articles[0]?.featuredImage ?? "",
        content: item.body,
        tags: [item.category, "رهط بوست"],
        pinnedAsHero: index === 0 && item.breaking,
        sendPushNotification: item.breaking,
        authorName: item.authorName || "تحرير رهط بوست",
        views: 0,
        publishedAt: item.createdAt,
        updatedAt: item.createdAt,
      }));
      const existingCustom = base.articles.filter((a) => a.status === "draft");
      base.articles = [...dbArticles, ...existingCustom];
      base.kpis.publishedArticlesCount = dbArticles.length;
    }

    // Hydrate real live visitor KPIs & real article pageviews from PostgreSQL telemetry
    const liveSnap = await fetchLiveAnalyticsSnapshot("today");
    if (liveSnap) {
      connectedToServer = true;
      base.kpis.visitorsToday = liveSnap.today.visitors;
      base.kpis.visitorsTrendPct = liveSnap.today.trendPct ?? 0;
      base.kpis.activeNow = liveSnap.realtime.activeNow;
      if (liveSnap.internal) {
        base.kpis.publishedArticlesCount =
          liveSnap.internal.staffNews + liveSnap.internal.readerNews;
      }
      base.articles = base.articles.map((art) => ({
        ...art,
        views:
          liveSnap.articleViewsMap[art.id] ??
          liveSnap.articleViewsMap[`rp-${art.id}`] ??
          0,
      }));
    }

    // Merge real Directory submissions from DB
    if (dirRes.status === "fulfilled" && dirRes.value?.authed && dirRes.value.items.length > 0) {
      connectedToServer = true;
      for (const sub of dirRes.value.items) {
        if (sub.status === "pending" && !base.merchantRequests.some((r) => r.id === sub.id)) {
          base.merchantRequests.unshift({
            id: sub.id,
            businessId: `biz-${sub.id}`,
            businessName: sub.name,
            ownerName: sub.posterName || "صاحب مصلحة تجارية",
            submittedAt: sub.createdAt,
            status: "pending",
            proposed: {
              logoUrl: sub.photo
                ? mediaUrl(sub.photo)
                : `https://ui-avatars.com/api/?name=${encodeURIComponent(sub.name)}&background=FACC15&color=0F172A&bold=true`,
              workingHours: "08:00 - 22:00",
              phone: sub.phone,
              currentOffer: sub.about,
            },
          });
        } else if (sub.status === "approved" && !base.businesses.some((b) => b.id === `biz-${sub.id}`)) {
          base.businesses.unshift({
            id: `biz-${sub.id}`,
            name: sub.name,
            category: sub.category,
            logoUrl: sub.photo
              ? mediaUrl(sub.photo)
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(sub.name)}&background=FACC15&color=0F172A&bold=true`,
            neighborhood: sub.area,
            phone: sub.phone,
            workingHours: "08:30 - 22:00",
            currentOffer: sub.about,
            verified: true,
            featuredOnHome: true,
            status: "approved",
          });
        }
      }
    }

    // Merge real Matches settings
    if (matchesRes.status === "fulfilled" && matchesRes.value?.authed && matchesRes.value.settings) {
      connectedToServer = true;
      const ms = matchesRes.value.settings;
      base.scoresWeather.matches.enabled = ms.enabled;
      base.scoresWeather.matches.showOnHome = ms.showOnHome;
      base.scoresWeather.matches.defaultLeague = ms.defaultLeague;
      base.scoresWeather.matches.leagues =
        Array.isArray(ms.leagues) && ms.leagues.length > 0
          ? ms.leagues
          : structuredClone(BUILTIN_LEAGUES);
      if (Array.isArray(ms.customMatches) && ms.customMatches.length > 0) {
        base.scoresWeather.matches.featuredMatches = ms.customMatches.map((cm) => ({
          id: cm.id,
          leagueId: cm.leagueId,
          league: cm.leagueNameAr,
          homeTeam: cm.homeTeam,
          awayTeam: cm.awayTeam,
          homeScore: cm.homeScore,
          awayScore: cm.awayScore,
          minuteOrTime: cm.status === "in" ? (cm.minute || cm.kickoff) : cm.kickoff,
          status: cm.status === "in" ? "live" : cm.status === "post" ? "finished" : "upcoming",
          streamUrl: cm.streamUrl,
          channel: cm.channel,
          dateOffset: cm.dateOffset,
        }));
      }
    }

    // Authoritative Facebook & X Square Slider merge from PostgreSQL (`social_posts_feed_v1`)
    if (socialFeedRes.status === "fulfilled" && socialFeedRes.value?.authed && socialFeedRes.value.store) {
      connectedToServer = true;
      base.socialPosts = sanitizeSocialFeedStore(socialFeedRes.value.store);
    } else {
      base.socialPosts = sanitizeSocialFeedStore(base.socialPosts ?? DEFAULT_SOCIAL_FEED_STORE);
    }
    base.homeSections = base.homeSections.map((sec) =>
      sec.siteSectionKey === "fbxposts"
        ? {
            ...sec,
            title: base.socialPosts.settings.sectionTitle,
            visible: base.socialPosts.settings.enabled && base.socialPosts.settings.showOnHome,
          }
        : sec,
    );

    // Authoritative Affiliate Store merge from PostgreSQL (`affiliate_deals_v1` + live click counters)
    if (affStoreRes.status === "fulfilled" && affStoreRes.value?.authed && affStoreRes.value.store) {
      connectedToServer = true;
      base.affiliate = sanitizeAffiliateStore(affStoreRes.value.store);
    } else {
      base.affiliate = sanitizeAffiliateStore(base.affiliate ?? DEFAULT_AFFILIATE_STORE);
    }
    base.homeSections = base.homeSections.map((sec) =>
      sec.siteSectionKey === "deals"
        ? {
            ...sec,
            title: base.affiliate.settings.sectionTitle,
            visible: base.affiliate.settings.enabled && base.affiliate.settings.showOnHome,
          }
        : sec,
    );

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(base));
      } catch {
        /* storage full */
      }
    }

    base.ads.admob = healAdmobState(base.ads.admob);
    return { state: base, source: connectedToServer ? "server" : "local" };
  } catch {
    return { state: base, source: "local" };
  }
}

/**
 * Persists Admin Dashboard state to PostgreSQL (`auth_settings`) AND live `SiteSettings`
 * preserving all AdSense/GA4/GTM/GSC info and syncing AdMob live to both Android & iOS Capacitor apps!
 */
export async function saveAdminDashboardState(state: AdminDashboardState): Promise<{
  ok: boolean;
  syncedServer: boolean;
  message: string;
}> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }

  try {
    const rpcPromise = callAdminServerRpc<{ ok?: boolean; message?: string }>("admin-dashboard-save", {
      state,
      adsTxt: state.ads.adsense.adsTxtContent,
    });

    const siteSyncPromise = (async () => {
      const currentRes = await adminGetSiteSettings();
      const baseSettings: SiteSettings = currentRes.settings ?? structuredClone(DEFAULT_SETTINGS);

      const sortedHomeSecs = [...state.homeSections].sort((a, b) => {
        if (state.buses.pinToHomeTop) {
          if (a.siteSectionKey === "buses") return -1;
          if (b.siteSectionKey === "buses") return 1;
        }
        return a.order - b.order;
      });

      const knownHomeIds = Object.keys(HOME_SECTIONS) as HomeSectionId[];
      const homeToggles: Toggle<HomeSectionId>[] = [];
      for (const sec of sortedHomeSecs) {
        const key = sec.siteSectionKey as HomeSectionId;
        if (knownHomeIds.includes(key) && !homeToggles.some((t) => t.id === key)) {
          homeToggles.push({ id: key, visible: sec.visible });
        }
      }
      for (const existing of baseSettings.home) {
        if (!homeToggles.some((t) => t.id === existing.id)) {
          homeToggles.push(existing);
        }
      }

      const knownNavIds = Object.keys(NAV_ITEMS) as NavId[];
      const navToggles: Toggle<NavId>[] = [];
      for (const nav of [...state.navbarLinks].sort((a, b) => a.order - b.order)) {
        const nid = nav.href as NavId;
        if (knownNavIds.includes(nid) && !navToggles.some((t) => t.id === nid)) {
          navToggles.push({ id: nid, visible: nav.visible });
        }
      }
      for (const existing of baseSettings.nav) {
        if (!navToggles.some((t) => t.id === existing.id)) {
          navToggles.push(existing);
        }
      }

      // Extract logoKey if logoUrl points to /media/<32hex>.jpg|webp
      const logoKeyMatch = state.system.appearance.logoUrl.match(/([a-f0-9]{32}\.(?:webp|jpg))/i);

      const nextSettings: SiteSettings = {
        ...baseSettings,
        logoKey: logoKeyMatch ? logoKeyMatch[1] : baseSettings.logoKey,
        texts: {
          ...baseSettings.texts,
          siteName: state.system.appearance.siteName,
          tagline: state.system.appearance.tagline,
        },
        theme: {
          ...baseSettings.theme,
          primary: state.system.appearance.primaryColor.toLowerCase(),
          ink: state.system.appearance.textColor.toLowerCase(),
        },
        announce: {
          enabled: state.breakingNews.enabled && Boolean(state.breakingNews.text.trim()),
          text: state.breakingNews.text.trim().slice(0, 240),
          link: state.breakingNews.link || "/news",
          kind: "urgent",
          scope: "all",
          rev: String(Date.now()).slice(-8),
        },
        // Strictly preserve all Google AdSense, Slots, GA4, GTM, and Search Console values!
        google: {
          ...baseSettings.google,
          adsenseEnabled: state.ads.adsense.enabled,
          adsensePub:
            normalizeAdsensePub(state.ads.adsense.publisherId) || baseSettings.google.adsensePub,
          autoAds: state.ads.adsense.autoAds,
          gaId: state.ads.adsense.gaId.trim() || baseSettings.google.gaId,
          gaEnabled: state.ads.adsense.gaEnabled,
          gtmId: state.ads.adsense.gtmId.trim() || baseSettings.google.gtmId,
          gscCode: state.ads.adsense.gscCode.trim() || baseSettings.google.gscCode,
          slots: state.ads.adsense.slots
            .filter((s) => s.enabled && /^\d{6,20}$/.test(s.slotId))
            .map((s, idx) => ({
              id:
                s.id.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 16) ||
                `slot0${idx + 1}`,
              slot: s.slotId,
              placement: (s.placement in { home: 1, newsList: 1, article: 1 }
                ? s.placement
                : "home") as AdPlacement,
            })),
        },
        home: homeToggles,
        nav: navToggles,
        quickLinks: (() => {
          let ql = syncHomeOrderToSliderCfg(baseSettings.quickLinks, homeToggles);
          // Preserve exact interleaved order of BOTH built-in sections AND custom sections (like csec~فن و موضة)!
          const orderedAllTokens: string[] = [];
          const seenTok = new Set<string>();
          for (const sec of sortedHomeSecs) {
            const k = sec.siteSectionKey.trim();
            if (!k || seenTok.has(k.toLowerCase())) continue;
            seenTok.add(k.toLowerCase());
            orderedAllTokens.push(`${k}:${sec.visible ? "1" : "0"}`);
          }
          for (const h of homeToggles) {
            if (!seenTok.has(h.id.toLowerCase())) {
              seenTok.add(h.id.toLowerCase());
              orderedAllTokens.push(`${h.id}:${h.visible ? "1" : "0"}`);
            }
          }
          const ampFlag = state.ads.adsense.ampAutoAds ? "amp:1" : "amp:0";
          const sliderIdx = ql.findIndex((q) => q.id === "slidercfg");
          const hordFullUrl = ("/__hord?" + orderedAllTokens.join("|")).slice(0, 1200);
          if (sliderIdx === -1) {
            ql = [
              ...ql,
              {
                id: "slidercfg",
                title: ampFlag,
                subtitle: "size:md",
                url: hordFullUrl,
                emoji: "",
              },
            ];
          } else {
            const prevTitleParts = (ql[sliderIdx].title ?? "")
              .split("|")
              .filter((p) => p && !p.startsWith("amp:"));
            prevTitleParts.unshift(ampFlag);
            ql[sliderIdx] = {
              ...ql[sliderIdx],
              title: prevTitleParts.join("|") || ampFlag,
              url: hordFullUrl,
            };
          }

          // Encode healed Android & iOS AdMob configuration into `admobcfg` so Capacitor apps apply it live!
          const cleanAdmob = healAdmobState(state.ads.admob);
          const admobEncoded = toBase64Url(JSON.stringify(cleanAdmob));
          const admobEntry = {
            id: "admobcfg",
            title: cleanAdmob.publisherId || "pub-3208893837455367",
            subtitle: admobEncoded.slice(0, 3950),
            url: "/__admob",
            emoji: "",
          };
          const admobIdx = ql.findIndex((q) => q.id === "admobcfg");
          if (admobIdx !== -1) {
            ql[admobIdx] = admobEntry;
          } else {
            ql = [...ql, admobEntry];
          }

          // Encode active Local Sponsor Banners into `locbancfg` so Website & Mobile Apps render them live!
          const activeLocalBanners = (state.ads.localBanners ?? [])
            .filter((b) => b.enabled && b.imageUrl && !b.imageUrl.startsWith("data:"))
            .slice(0, 12);
          const locBanEncoded = toBase64Url(JSON.stringify(activeLocalBanners));
          if (locBanEncoded.length <= 3900) {
            const locEntry = {
              id: "locbancfg",
              title: "localbanners",
              subtitle: locBanEncoded,
              url: "/__lban",
              emoji: "",
            };
            const locIdx = ql.findIndex((q) => q.id === "locbancfg");
            if (locIdx !== -1) {
              ql[locIdx] = locEntry;
            } else {
              ql = [...ql, locEntry];
            }
          }

          // Sync dirhubcfg home:1 / home:0
          const dirVisible = homeToggles.find((h) => h.id === "directory")?.visible !== false;
          const dirIdx = ql.findIndex((q) => q.id === "dirhubcfg");
          if (dirIdx !== -1) {
            const parts = (ql[dirIdx].subtitle ?? "")
              .split("|")
              .filter((p) => p && p !== "home:0" && p !== "home:1");
            parts.unshift(dirVisible ? "home:1" : "home:0");
            ql[dirIdx] = { ...ql[dirIdx], subtitle: parts.join("|") };
          } else {
            ql = [
              ...ql,
              {
                id: "dirhubcfg",
                title: "دليل محلات وخدمات رهط",
                subtitle: dirVisible ? "home:1" : "home:0",
                url: "/directory",
                emoji: "",
              },
            ];
          }

          const builtinAr = new Set([
            "الأخبار المحلية",
            "آخر الأخبار",
            "أخبار إسرائيل",
            "رياضة",
            "أخبار تقنية",
            "الطقس",
            "الباصات",
            "باصات",
            "الدليل",
            "حراج",
          ]);
          // Sync Affiliate Marketing visibility gate (`affcfg` — defaults to on:0 hidden!)
          const affSettings = sanitizeAffiliateStore(state.affiliate ?? DEFAULT_AFFILIATE_STORE).settings;
          const cleanNavLbl = (affSettings.navLabel || "عروض وتسوق").replace(/\|/g, " ").slice(0, 28);
          const affEntry = {
            id: "affcfg",
            title: (affSettings.sectionTitle || "عروض وتسوق — شي إن وعلي إكسبريس").slice(0, 140),
            subtitle: `on:${affSettings.enabled ? "1" : "0"}|nav:${affSettings.showInNavbar ? "1" : "0"}|home:${affSettings.showOnHome ? "1" : "0"}|nlbl:${cleanNavLbl}`,
            url: "/__aff",
            emoji: "",
          };
          const affIdx = ql.findIndex((q) => q.id === "affcfg");
          if (affIdx !== -1) {
            ql[affIdx] = affEntry;
          } else {
            ql = [...ql, affEntry];
          }

          // Sync Facebook & X Square Slider visibility gate (`fbxpostscfg` — defaults to on:0 hidden!)
          const fbxSettings = sanitizeSocialFeedStore(state.socialPosts ?? DEFAULT_SOCIAL_FEED_STORE).settings;
          const fbxEntry = {
            id: "fbxpostscfg",
            title: (fbxSettings.sectionTitle || "آخر المنشورات").slice(0, 140),
            subtitle: `on:${fbxSettings.enabled ? "1" : "0"}|home:${fbxSettings.showOnHome ? "1" : "0"}|auto:${fbxSettings.autoSlideEnabled ? "1" : "0"}|sec:${fbxSettings.slideIntervalSec || 6}`,
            url: "/__fbx",
            emoji: "",
          };
          const fbxIdx = ql.findIndex((q) => q.id === "fbxpostscfg");
          if (fbxIdx !== -1) {
            ql[fbxIdx] = fbxEntry;
          } else {
            ql = [...ql, fbxEntry];
          }

          ql = ql.filter((q) => !(q.id.startsWith("sec") && builtinAr.has(q.title.trim())));
          return ql;
        })(),
      };

      return adminSaveSiteSettings({ data: nextSettings });
    })();

    const customRssVisPromise = (async () => {
      try {
        const rss = await adminListSections();
        if (!rss.authed) return;
        for (const cs of rss.sections) {
          const matchSec = state.homeSections.find(
            (x) =>
              x.siteSectionKey === `csec~${cs.name.trim()}` ||
              x.siteSectionKey === `csec~${cs.id}` ||
              x.title.trim() === cs.name.trim(),
          );
          if (matchSec && cs.home !== matchSec.visible) {
            await adminSaveSection({
              data: {
                id: cs.id,
                name: cs.name,
                enabled: cs.enabled,
                home: matchSec.visible,
                position: cs.position,
                refreshMin: cs.refreshMin,
                maxItems: cs.maxItems,
                maxAgeDays: cs.maxAgeDays,
              },
            });
          }
        }
      } catch {
        /* ignore */
      }
    })();

    const matchesSyncPromise = (async () => {
      const mCur = await adminGetMatchesSettings();
      if (!mCur.authed || !mCur.settings) return;
      const activeLeagues =
        Array.isArray(state.scoresWeather.matches.leagues) &&
        state.scoresWeather.matches.leagues.length > 0
          ? state.scoresWeather.matches.leagues
          : mCur.settings.leagues;
      const syncedCustomMatches = (state.scoresWeather.matches.featuredMatches ?? []).map((fm) => {
        const lg =
          activeLeagues.find(
            (l) => l.id === fm.leagueId || l.shortAr === fm.league || l.nameAr === fm.league,
          ) ?? activeLeagues[0];
        return {
          id: String(fm.id || `m-${Date.now()}`).replace(/^custom-/, "").slice(0, 24),
          leagueId: lg?.id ?? "local.rahat",
          leagueNameAr: lg?.shortAr || fm.league || "مباريات اليوم",
          homeTeam: fm.homeTeam,
          awayTeam: fm.awayTeam,
          homeScore: Number(fm.homeScore) || 0,
          awayScore: Number(fm.awayScore) || 0,
          kickoff: fm.minuteOrTime || "20:00",
          dateOffset: fm.dateOffset === -1 || fm.dateOffset === 1 ? fm.dateOffset : (0 as const),
          status: fm.status === "live" ? ("in" as const) : fm.status === "finished" ? ("post" as const) : ("pre" as const),
          minute: fm.status === "live" ? fm.minuteOrTime : undefined,
          streamUrl: fm.streamUrl?.trim() || undefined,
          channel: fm.channel?.trim() || undefined,
        };
      });
      await adminSaveMatchesSettings({
        data: {
          ...mCur.settings,
          enabled: state.scoresWeather.matches.enabled,
          showOnHome: state.scoresWeather.matches.showOnHome,
          defaultLeague: state.scoresWeather.matches.defaultLeague || "all",
          leagues: activeLeagues,
          customMatches: syncedCustomMatches,
        },
      });
    })();

    const affSavePromise = adminSaveAffiliateStore({ data: { store: state.affiliate } });
    const socialSavePromise = adminSaveSocialFeed({ data: { store: state.socialPosts } });
    const [rpcRes] = await Promise.allSettled([rpcPromise, siteSyncPromise, matchesSyncPromise, customRssVisPromise, affSavePromise, socialSavePromise]);
    const serverOk = rpcRes.status === "fulfilled" && Boolean(rpcRes.value?.ok);

    return {
      ok: true,
      syncedServer: serverOk,
      message: serverOk
        ? "تم حفظ ومزامنة الإعدادات وإعلانات AdSense وAdMob مع الموقع والتطبيقين"
        : "تم حفظ التغييرات فوراً في المتصفح",
    };
  } catch {
    return {
      ok: true,
      syncedServer: false,
      message: "تم الحفظ محلياً بنجاح",
    };
  }
}

export async function publishInstantBreakingNews(
  breaking: BreakingNewsBarConfig,
  fullState: AdminDashboardState,
): Promise<{ ok: boolean; message: string }> {
  const nextState: AdminDashboardState = { ...fullState, breakingNews: breaking };
  const res = await saveAdminDashboardState(nextState);
  return {
    ok: res.ok,
    message: breaking.enabled
      ? "تم نشر شريط الأخبار العاجلة في الموقع والتطبيق فوراً"
      : "تم إيقاف شريط الأخبار العاجلة مؤقتاً",
  };
}

export async function persistArticleToServer(article: Article): Promise<{ ok: boolean; id?: string }> {
  try {
    if (article.status === "draft") return { ok: true, id: article.id };
    const isHexId = /^[a-f0-9]{16}$/.test(article.id);
    const keyMatch = article.featuredImage.match(/([a-f0-9]{32}\.(?:webp|jpg))/i);
    const res = await adminSaveStaffNews({
      data: {
        ...(isHexId ? { id: article.id } : {}),
        title: article.title,
        category: mapAdminCategoryToStaff(article.category),
        body: `${article.subtitle ? article.subtitle + "\n\n" : ""}${article.content}`,
        imageKey: keyMatch ? keyMatch[1] : "",
        breaking: article.status === "breaking" || article.pinnedAsHero,
      },
    });
    if (article.sendPushNotification) {
      await callAdminServerRpc("send-article-push", {
        title: article.title,
        body: article.subtitle || article.content.slice(0, 140),
      }).catch(() => null);
    }
    return { ok: res.ok, id: article.id };
  } catch {
    return { ok: true, id: article.id };
  }
}

export async function deleteArticleFromServer(articleId: string): Promise<void> {
  if (/^[a-f0-9]{16}$/.test(articleId)) {
    await adminUpdateStaffNews({ data: { id: articleId, action: "delete" } }).catch(() => null);
  }
}

export async function syncMerchantDecisionToServer(
  reqItem: MerchantEditRequest,
  decision: "approved" | "rejected",
): Promise<void> {
  if (/^[a-f0-9]{16}$/.test(reqItem.id)) {
    await adminDecide({ data: { id: reqItem.id, action: decision } }).catch(() => null);
  }
}

/**
 * Compresses any picked image (PNG/JPEG/WebP) to <= 1600px JPEG blob and uploads raw bytes
 * to `/api/media?kind=staff` (authenticated via admin session cookie), returning `{ url, key }`.
 */
async function compressImageToJpegBlob(file: File): Promise<Blob> {
  if ((file.type === "image/jpeg" || file.type === "image/webp") && file.size <= 2_400_000) {
    return file;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const maxSide = 1600;
      const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("تعذّر ضغط الصورة"))),
        "image/jpeg",
        0.86,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error("تعذّر قراءة الصورة"));
    };
    img.src = objUrl;
  });
}

export async function uploadImageAsset(
  file: File,
  _kind: "ad" | "business" | "staff" = "staff",
): Promise<{ url: string; key?: string }> {
  try {
    const blob = await compressImageToJpegBlob(file);
    const res = await fetch("/api/media?kind=staff", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": blob.type || "image/jpeg" },
      body: blob,
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; key?: string };
      if (data?.key) {
        return { url: mediaUrl(data.key), key: data.key };
      }
    }
  } catch {
    /* fallback to client data URL below */
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ url: String(reader.result ?? "") });
    reader.onerror = () => reject(new Error("تعذّر قراءة ملف الصورة"));
    reader.readAsDataURL(file);
  });
}
