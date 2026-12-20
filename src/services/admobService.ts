import { Capacitor } from "@capacitor/core";
import { AdMob, BannerAdPosition, BannerAdSize } from "@capacitor-community/admob";

const env =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

export const APPROVED_ADMOB_APP_ID = "ca-app-pub-3208893837455367~8886366535";
export const APPROVED_ADMOB_BANNER_ID = "ca-app-pub-3208893837455367/8546954170";
export const APPROVED_ADMOB_INTERSTITIAL_ID = "ca-app-pub-3208893837455367/5439951244";

/** Synthetic legacy placeholder IDs that must auto-heal to real approved AdMob units. */
const LEGACY_PLACEHOLDER_UNIT_NUMS = new Set(["6123987410", "7291846321"]);

/**
 * إعدادات AdMob الرسمية والمعتمدة لمشروع رهط بوست (RAHATPOST) — Android & iOS
 */
export const ADMOB_CONFIG = {
  publisherId: "pub-3208893837455367",
  ios: {
    appId: APPROVED_ADMOB_APP_ID,
    bannerId: APPROVED_ADMOB_BANNER_ID,
    interstitialId: APPROVED_ADMOB_INTERSTITIAL_ID,
    inArticleId: APPROVED_ADMOB_BANNER_ID,
  },
  android: {
    appId: env.VITE_ADMOB_ANDROID_APP_ID || APPROVED_ADMOB_APP_ID,
    bannerId: env.VITE_ADMOB_ANDROID_BANNER_ID || APPROVED_ADMOB_BANNER_ID,
    interstitialId: env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID || APPROVED_ADMOB_INTERSTITIAL_ID,
    inArticleId: env.VITE_ADMOB_ANDROID_BANNER_ID || APPROVED_ADMOB_BANNER_ID,
  },
} as const;

/** Normalizes and heals any AdMob Ad Unit ID so invalid/placeholder IDs never cause No-Fill. */
export function normalizeAdMobUnitId(
  raw: string | undefined | null,
  kind: "banner" | "interstitial",
): string {
  const fallback =
    kind === "interstitial" ? APPROVED_ADMOB_INTERSTITIAL_ID : APPROVED_ADMOB_BANNER_ID;
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return fallback;

  if (/^\d{8,16}$/.test(trimmed)) {
    if (LEGACY_PLACEHOLDER_UNIT_NUMS.has(trimmed)) return fallback;
    return `ca-app-pub-3208893837455367/${trimmed}`;
  }

  if (/^ca-app-pub-\d{10,20}~\d{6,16}$/.test(trimmed)) {
    return fallback;
  }

  const m = trimmed.match(/^(ca-app-pub-\d{10,20})\/(\d{6,16})$/);
  if (!m) return fallback;
  if (LEGACY_PLACEHOLDER_UNIT_NUMS.has(m[2])) return fallback;
  return `${m[1]}/${m[2]}`;
}

export function isValidAdMobAppId(raw: string | undefined | null): boolean {
  return /^ca-app-pub-\d{10,20}~\d{6,16}$/.test(String(raw ?? "").trim());
}

export function isValidAdMobUnitId(raw: string | undefined | null): boolean {
  const t = String(raw ?? "").trim();
  const m = t.match(/^ca-app-pub-\d{10,20}\/(\d{6,16})$/);
  return Boolean(m && !LEGACY_PLACEHOLDER_UNIT_NUMS.has(m[1]));
}

type NativeAdMobBridge = {
  initialize: (opts?: Record<string, unknown>) => Promise<void>;
  trackingAuthorizationStatus?: () => Promise<{ status?: string }>;
  requestTrackingAuthorization?: () => Promise<void>;
  showBanner: (opts: Record<string, unknown>) => Promise<void>;
  hideBanner: () => Promise<void>;
  resumeBanner?: () => Promise<void>;
  removeBanner: () => Promise<void>;
  prepareInterstitial: (opts: Record<string, unknown>) => Promise<void>;
  showInterstitial: () => Promise<void>;
  addListener?: (eventName: string, listenerFunc: (...args: unknown[]) => void) => unknown;
};

type WindowWithCap = Window & {
  __GOOGLE_MOBILE_ADS_CONFIG__?: LiveRuntimeAdmob;
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    registerPlugin?: (name: string) => NativeAdMobBridge | undefined;
    Plugins?: {
      AdMob?: NativeAdMobBridge;
    };
  };
};

export type LiveRuntimeAdmob = {
  testMode?: boolean;
  pos?: "b" | "t";
  bannerPosition?: "bottom" | "top";
  cooldownMs?: number;
  interstitialCooldownSec?: number;
  popupOnLaunch?: boolean;
  popupLaunchDelaySec?: number;
  popupOnArticleOpen?: boolean;
  popupArticleEveryN?: number;
  popupOnSectionNav?: boolean;
  inArticleBannerEnabled?: boolean;
  allowAdsOnPage?: boolean;
  ios?: {
    enabled?: boolean;
    appId?: string;
    bannerId?: string;
    bannerEnabled?: boolean;
    interstitialId?: string;
    interstitialEnabled?: boolean;
    nativeId?: string;
    nativeEnabled?: boolean;
  };
  android?: {
    enabled?: boolean;
    appId?: string;
    bannerId?: string;
    bannerEnabled?: boolean;
    interstitialId?: string;
    interstitialEnabled?: boolean;
    nativeId?: string;
    nativeEnabled?: boolean;
  };
};

/**
 * التحقق المزدوج والآمن من التشغيل داخل التطبيق الأصلي (Android / iOS) فقط وليس متصفح الويب
 */
export const isNativeApp = (): boolean => {
  try {
    if (typeof window === "undefined") return false;
    const win = window as WindowWithCap;
    if (win.Capacitor?.isNativePlatform?.()) return true;
    if (Capacitor.isNativePlatform()) return true;
    if (typeof navigator !== "undefined" && /RahatPostApp\//i.test(navigator.userAgent)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
};

export const getNativePlatform = (): "ios" | "android" => {
  try {
    if (typeof window !== "undefined") {
      const p = (window as WindowWithCap).Capacitor?.getPlatform?.() || Capacitor.getPlatform();
      if (p === "ios") return "ios";
      if (p === "android") return "android";
    }
    if (typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      return "ios";
    }
  } catch {
    /* fallback android */
  }
  return "android";
};

let cachedBridgePlugin: NativeAdMobBridge | null = null;

function getAdMobBridge(): NativeAdMobBridge | null {
  if (!isNativeApp()) return null;
  if (cachedBridgePlugin) return cachedBridgePlugin;
  try {
    const win = window as WindowWithCap;
    const cap = win.Capacitor;
    const fromPlugins = cap?.Plugins?.AdMob;
    if (fromPlugins && typeof fromPlugins.showBanner === "function") {
      cachedBridgePlugin = fromPlugins;
      return cachedBridgePlugin;
    }
    if (typeof cap?.registerPlugin === "function") {
      const registered = cap.registerPlugin("AdMob");
      if (registered && typeof registered.showBanner === "function") {
        cachedBridgePlugin = registered;
        return cachedBridgePlugin;
      }
    }
    if (AdMob && typeof AdMob.showBanner === "function") {
      cachedBridgePlugin = AdMob as unknown as NativeAdMobBridge;
      return cachedBridgePlugin;
    }
  } catch {
    /* ignore outside native shell */
  }
  return null;
}

let isInitialized = false;
let initPromise: Promise<void> | null = null;
let listenersAttached = false;
let resizeListenerAttached = false;
let isBannerVisible = false;
let activeBannerAdId = "";
let activeBannerPos: "b" | "t" = "b";
let lastKnownBannerHeightPx = 0;
let hasExplicitSdkBannerSize = false;
let bannerPromise: Promise<void> | null = null;

let isInterstitialReady = false;
let preparedInterstitialAdId = "";
let prepareInterstitialPromise: Promise<boolean> | null = null;
let showingInterstitial = false;
let lastInterstitialTime = 0;

let launchPopupScheduled = false;
let launchPopupShown = false;
let articleOpenCount = 0;
let lastOpenedArticleSlug = "";
let sectionNavCount = 0;

const DEFAULT_COOLDOWN_MS = 90_000;

/**
 * Estimates Google Anchored Adaptive Banner height (~15.6% of viewport width, clamped 52..72px)
 * before the native SDK emits `bannerAdSizeChanged`, ensuring zero overlap flicker with the Bottom Bar.
 */
function estimateAdaptiveBannerHeightPx(): number {
  if (typeof window === "undefined") return 61;
  const vw = Math.max(320, window.innerWidth || 390);
  return Math.max(52, Math.min(72, Math.round(vw * 0.156)));
}

/**
 * Updates CSS custom properties on `:root` (`--rp-admob-banner-offset` / `--rp-admob-top-offset`)
 * so the Bottom Navigation Bar (`#rp-global-bottom-bar`) sits cleanly right ABOVE the native AdMob banner
 * on Android 11–16 (including edge-to-edge targetSdk 35+) and iOS 15–18 without covering any tabs.
 */
function setAdMobBannerLayoutOffset(heightCssPx: number, pos: "b" | "t"): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const cleanH = Math.max(0, Math.round(heightCssPx));
  if (cleanH <= 0) {
    root.removeAttribute("data-admob-pos");
    root.style.setProperty("--rp-admob-banner-offset", "0px");
    root.style.setProperty("--rp-admob-top-offset", "0px");
    return;
  }
  if (pos === "t") {
    root.setAttribute("data-admob-pos", "top");
    root.style.setProperty("--rp-admob-banner-offset", "0px");
    root.style.setProperty("--rp-admob-top-offset", `${cleanH}px`);
  } else {
    root.setAttribute("data-admob-pos", "bottom");
    root.style.setProperty("--rp-admob-top-offset", "0px");
    root.style.setProperty("--rp-admob-banner-offset", `${cleanH}px`);
  }
}

function ensureWindowResizeHook(): void {
  if (resizeListenerAttached || typeof window === "undefined") return;
  resizeListenerAttached = true;
  window.addEventListener("resize", () => {
    if (!isBannerVisible) return;
    if (!hasExplicitSdkBannerSize) {
      setAdMobBannerLayoutOffset(estimateAdaptiveBannerHeightPx(), activeBannerPos);
    }
  });
}

export const getPlatformUnits = () => {
  const platform = getNativePlatform();
  const base = platform === "ios" ? ADMOB_CONFIG.ios : ADMOB_CONFIG.android;
  const live =
    typeof window !== "undefined"
      ? (window as WindowWithCap).__GOOGLE_MOBILE_ADS_CONFIG__
      : undefined;
  const ov = platform === "ios" ? live?.ios : live?.android;

  const pos: "b" | "t" =
    live?.pos === "t" || live?.bannerPosition === "top" ? "t" : "b";

  const cooldownMs =
    typeof live?.cooldownMs === "number" && live.cooldownMs >= 30_000
      ? live.cooldownMs
      : typeof live?.interstitialCooldownSec === "number" && live.interstitialCooldownSec >= 30
        ? live.interstitialCooldownSec * 1000
        : DEFAULT_COOLDOWN_MS;

  const bannerId = normalizeAdMobUnitId(ov?.bannerId || base.bannerId, "banner");
  const interstitialId = normalizeAdMobUnitId(
    ov?.interstitialId || base.interstitialId,
    "interstitial",
  );
  const inArticleId = normalizeAdMobUnitId(
    ov?.nativeId || ov?.bannerId || base.inArticleId,
    "banner",
  );

  return {
    platform,
    appId: isValidAdMobAppId(ov?.appId) ? String(ov!.appId).trim() : base.appId,
    bannerId,
    interstitialId,
    inArticleId,
    enabled: ov?.enabled !== false,
    bannerEnabled: ov?.bannerEnabled !== false,
    interstitialEnabled: ov?.interstitialEnabled !== false,
    inArticleBannerEnabled:
      live?.inArticleBannerEnabled !== false && ov?.nativeEnabled !== false,
    isTesting: Boolean(live?.testMode),
    pos,
    cooldownMs,
    popupOnLaunch: live?.popupOnLaunch !== false,
    popupLaunchDelaySec:
      typeof live?.popupLaunchDelaySec === "number"
        ? Math.min(30, Math.max(2, live.popupLaunchDelaySec))
        : 4,
    popupOnArticleOpen: live?.popupOnArticleOpen !== false,
    popupArticleEveryN:
      typeof live?.popupArticleEveryN === "number"
        ? Math.min(10, Math.max(1, live.popupArticleEveryN))
        : 1,
    popupOnSectionNav: live?.popupOnSectionNav !== false,
    allowAdsOnPage: live?.allowAdsOnPage !== false,
  };
};

function attachAdMobListeners(bridge: NativeAdMobBridge) {
  ensureWindowResizeHook();
  if (listenersAttached || typeof bridge.addListener !== "function") return;
  listenersAttached = true;

  const onBannerSizeChanged = (rawInfo: unknown) => {
    const info = (rawInfo && typeof rawInfo === "object" ? rawInfo : {}) as {
      width?: number;
      height?: number;
    };
    const rawH = Number(info.height ?? 0);
    const rawW = Number(info.width ?? 0);
    if (!Number.isFinite(rawH) || rawH <= 0) {
      if (!isBannerVisible) setAdMobBannerLayoutOffset(0, activeBannerPos);
      return;
    }
    let cssH = rawH;
    if (typeof window !== "undefined") {
      const vw = window.innerWidth || 390;
      const dpr = window.devicePixelRatio || 1;
      // Convert physical pixels to CSS pixels only if reported dimensions exceed logical viewport width
      if (dpr > 1.2 && (rawW > vw * 1.4 || rawH > 135)) {
        cssH = Math.round(rawH / dpr);
      }
    }
    hasExplicitSdkBannerSize = true;
    lastKnownBannerHeightPx = Math.max(50, Math.min(115, Math.round(cssH)));
    if (isBannerVisible) {
      setAdMobBannerLayoutOffset(lastKnownBannerHeightPx, activeBannerPos);
    }
  };

  const onBannerLoaded = () => {
    if (isBannerVisible) {
      setAdMobBannerLayoutOffset(
        lastKnownBannerHeightPx || estimateAdaptiveBannerHeightPx(),
        activeBannerPos,
      );
    }
  };

  const onBannerFailed = () => {
    if (!lastKnownBannerHeightPx) {
      isBannerVisible = false;
      setAdMobBannerLayoutOffset(0, activeBannerPos);
    }
  };

  const onInterstitialDismissed = () => {
    isInterstitialReady = false;
    showingInterstitial = false;
    lastInterstitialTime = Date.now();
    setTimeout(() => {
      void prepareInterstitial();
    }, 3500);
  };

  const onInterstitialFailed = () => {
    isInterstitialReady = false;
    showingInterstitial = false;
  };

  try {
    bridge.addListener("bannerAdSizeChanged", onBannerSizeChanged);
    bridge.addListener("onBannerAdSizeChanged", onBannerSizeChanged);
    bridge.addListener("bannerAdLoaded", onBannerLoaded);
    bridge.addListener("onBannerAdLoaded", onBannerLoaded);
    bridge.addListener("bannerAdFailedToLoad", onBannerFailed);
    bridge.addListener("onBannerAdFailedToLoad", onBannerFailed);
    bridge.addListener("interstitialAdDismissed", onInterstitialDismissed);
    bridge.addListener("onInterstitialAdDismissed", onInterstitialDismissed);
    bridge.addListener("interstitialAdFailedToLoad", onInterstitialFailed);
    bridge.addListener("interstitialAdFailedToShow", onInterstitialFailed);
  } catch {
    /* optional event hooks */
  }
}

/**
 * تهيئة Google Mobile Ads SDK + طلب إذن التتبع ATT الرسمي لأجهزة iOS
 */
export const initAdMob = async (): Promise<void> => {
  if (!isNativeApp() || isInitialized) return;
  if (initPromise) return initPromise;

  const bridge = getAdMobBridge();
  if (!bridge) return;

  initPromise = (async () => {
    try {
      const units = getPlatformUnits();
      if (units.platform === "ios" && typeof bridge.requestTrackingAuthorization === "function") {
        try {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          const st = await bridge.trackingAuthorizationStatus?.();
          if (!st || st.status === "notDetermined") {
            await bridge.requestTrackingAuthorization();
          }
        } catch (attError) {
          console.warn("[AdMob] ATT request skipped:", attError);
        }
      }

      await bridge.initialize({
        initializeForTesting: units.isTesting,
      });

      attachAdMobListeners(bridge);
      isInitialized = true;
    } catch (error) {
      console.error("[AdMob] Initialization error:", error);
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
};

/**
 * إظهار البانر المتكيف (Adaptive Banner) عند حافة الشاشة (margin: 0) مع رفع البار السفلي فوقه تلقائياً
 * عبر `--rp-admob-banner-offset` لضمان عدم تغطية شريط التنقل السفلي على جميع أجهزة Android وiOS.
 */
export const showBanner = async (opts?: {
  adId?: string;
  pos?: "b" | "t";
  forceRefresh?: boolean;
}): Promise<void> => {
  if (!isNativeApp()) return;
  const bridge = getAdMobBridge();
  if (!bridge) return;

  const units = getPlatformUnits();
  if (!units.enabled || !units.bannerEnabled || !units.allowAdsOnPage) {
    if (isBannerVisible) await removeBanner();
    else setAdMobBannerLayoutOffset(0, activeBannerPos);
    return;
  }

  const targetAdId = normalizeAdMobUnitId(opts?.adId || units.bannerId, "banner");
  const targetPos = opts?.pos || units.pos;

  if (
    isBannerVisible &&
    !opts?.forceRefresh &&
    activeBannerAdId === targetAdId &&
    activeBannerPos === targetPos
  ) {
    setAdMobBannerLayoutOffset(
      lastKnownBannerHeightPx || estimateAdaptiveBannerHeightPx(),
      targetPos,
    );
    return;
  }

  if (bannerPromise) return bannerPromise;

  bannerPromise = (async () => {
    try {
      if (!isInitialized) {
        await initAdMob();
      } else {
        attachAdMobListeners(bridge);
      }

      if (
        isBannerVisible &&
        (activeBannerAdId !== targetAdId || activeBannerPos !== targetPos || opts?.forceRefresh)
      ) {
        await bridge.removeBanner().catch(() => {});
        isBannerVisible = false;
      }

      activeBannerAdId = targetAdId;
      activeBannerPos = targetPos;

      await bridge.showBanner({
        adId: targetAdId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position:
          targetPos === "t" ? BannerAdPosition.TOP_CENTER : BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: units.isTesting,
      });

      isBannerVisible = true;
      setAdMobBannerLayoutOffset(
        lastKnownBannerHeightPx || estimateAdaptiveBannerHeightPx(),
        targetPos,
      );
    } catch (error) {
      console.error("[AdMob] Show banner error:", error);
      if (!isBannerVisible) {
        setAdMobBannerLayoutOffset(0, targetPos);
      }
    } finally {
      bannerPromise = null;
    }
  })();

  return bannerPromise;
};

export const hideBanner = async (): Promise<void> => {
  if (!isNativeApp()) return;
  setAdMobBannerLayoutOffset(0, activeBannerPos);
  if (!isBannerVisible) return;
  const bridge = getAdMobBridge();
  if (!bridge) return;
  try {
    await bridge.hideBanner();
    isBannerVisible = false;
  } catch (error) {
    console.error("[AdMob] Hide banner error:", error);
  }
};

export const resumeBanner = async (): Promise<void> => {
  if (!isNativeApp() || isBannerVisible) return;
  const bridge = getAdMobBridge();
  if (!bridge) return;
  try {
    if (typeof bridge.resumeBanner === "function") {
      await bridge.resumeBanner();
      isBannerVisible = true;
      setAdMobBannerLayoutOffset(
        lastKnownBannerHeightPx || estimateAdaptiveBannerHeightPx(),
        activeBannerPos,
      );
    } else {
      await showBanner();
    }
  } catch {
    await showBanner();
  }
};

export const removeBanner = async (): Promise<void> => {
  setAdMobBannerLayoutOffset(0, activeBannerPos);
  if (!isNativeApp()) return;
  const bridge = getAdMobBridge();
  if (!bridge) return;
  try {
    await bridge.removeBanner();
    isBannerVisible = false;
    activeBannerAdId = "";
  } catch (error) {
    console.error("[AdMob] Remove banner error:", error);
  }
};

export const prepareInterstitial = async (overrideAdId?: string): Promise<boolean> => {
  if (!isNativeApp()) return false;
  const bridge = getAdMobBridge();
  if (!bridge) return false;

  const units = getPlatformUnits();
  if (!units.enabled || !units.interstitialEnabled) return false;

  const targetId = normalizeAdMobUnitId(overrideAdId || units.interstitialId, "interstitial");
  if (isInterstitialReady && preparedInterstitialAdId === targetId) {
    return true;
  }
  if (prepareInterstitialPromise) return prepareInterstitialPromise;

  prepareInterstitialPromise = (async () => {
    try {
      if (!isInitialized) {
        await initAdMob();
      }
      await bridge.prepareInterstitial({
        adId: targetId,
        isTesting: units.isTesting,
      });
      isInterstitialReady = true;
      preparedInterstitialAdId = targetId;
      return true;
    } catch (error) {
      isInterstitialReady = false;
      console.error("[AdMob] Prepare interstitial error:", error);
      return false;
    } finally {
      prepareInterstitialPromise = null;
    }
  })();

  return prepareInterstitialPromise;
};

export const showInterstitial = async (opts?: {
  adId?: string;
  ignoreCooldown?: boolean;
}): Promise<boolean> => {
  if (!isNativeApp() || showingInterstitial) return false;
  const bridge = getAdMobBridge();
  if (!bridge) return false;

  const units = getPlatformUnits();
  if (!units.enabled || !units.interstitialEnabled || !units.allowAdsOnPage) return false;

  const now = Date.now();
  if (
    !opts?.ignoreCooldown &&
    lastInterstitialTime > 0 &&
    now - lastInterstitialTime < units.cooldownMs
  ) {
    return false;
  }

  try {
    showingInterstitial = true;
    const targetId = normalizeAdMobUnitId(opts?.adId || units.interstitialId, "interstitial");
    if (!isInterstitialReady || preparedInterstitialAdId !== targetId) {
      const ok = await prepareInterstitial(targetId);
      if (!ok) {
        showingInterstitial = false;
        return false;
      }
    }

    await bridge.showInterstitial();
    isInterstitialReady = false;
    showingInterstitial = false;
    lastInterstitialTime = Date.now();

    setTimeout(() => {
      void prepareInterstitial();
    }, 4000);

    return true;
  } catch (error) {
    isInterstitialReady = false;
    showingInterstitial = false;
    console.error("[AdMob] Show interstitial error:", error);
    setTimeout(() => {
      void prepareInterstitial();
    }, 8000);
    return false;
  }
};

export const notifyArticleOpened = async (articleSlug: string): Promise<void> => {
  if (!isNativeApp() || !articleSlug) return;
  const units = getPlatformUnits();
  if (!units.enabled || !units.allowAdsOnPage) return;

  if (units.inArticleBannerEnabled && units.bannerEnabled) {
    void showBanner({ adId: units.inArticleId, pos: units.pos });
  }

  if (lastOpenedArticleSlug === articleSlug) return;
  lastOpenedArticleSlug = articleSlug;
  articleOpenCount += 1;

  if (
    units.interstitialEnabled &&
    units.popupOnArticleOpen &&
    articleOpenCount % units.popupArticleEveryN === 0
  ) {
    setTimeout(() => {
      void showInterstitial();
    }, 650);
  } else {
    void prepareInterstitial();
  }
};

export const syncMobileAdsRuntime = async (
  liveConfig: LiveRuntimeAdmob,
  pathname: string,
): Promise<void> => {
  if (typeof window !== "undefined") {
    (window as WindowWithCap).__GOOGLE_MOBILE_ADS_CONFIG__ = liveConfig;
  }
  if (!isNativeApp()) return;

  const units = getPlatformUnits();
  if (!units.enabled || !units.allowAdsOnPage) {
    if (isBannerVisible) await removeBanner();
    else setAdMobBannerLayoutOffset(0, activeBannerPos);
    return;
  }

  await initAdMob();

  if (units.bannerEnabled) {
    await showBanner({ adId: units.bannerId, pos: units.pos });
  } else if (isBannerVisible) {
    await removeBanner();
  } else {
    setAdMobBannerLayoutOffset(0, activeBannerPos);
  }

  if (units.interstitialEnabled) {
    void prepareInterstitial(units.interstitialId);

    if (units.popupOnLaunch && !launchPopupScheduled && !launchPopupShown) {
      launchPopupScheduled = true;
      setTimeout(() => {
        if (!launchPopupShown && getPlatformUnits().allowAdsOnPage) {
          launchPopupShown = true;
          void showInterstitial({ ignoreCooldown: lastInterstitialTime === 0 });
        }
      }, units.popupLaunchDelaySec * 1000);
    }

    const isDetailArticle = /^\/(news|israel-news)\/[^/]+/.test(pathname);
    if (
      !isDetailArticle &&
      units.popupOnSectionNav &&
      /^\/(news|israel-news|sports-news|tech-news|buses|directory)(\/|$)/.test(pathname)
    ) {
      sectionNavCount += 1;
      if (sectionNavCount >= 2 && sectionNavCount % 2 === 0) {
        void showInterstitial();
      }
    }
  }
};

export const initRahatPostAppAds = async (): Promise<void> => {
  if (!isNativeApp()) return;
  await initAdMob();
  await showBanner();
  void prepareInterstitial();
};

export const showBottomBanner = () => showBanner();
export const showInterstitialAd = () => showInterstitial();

export const admobService = {
  ADMOB_CONFIG,
  isNativeApp,
  getNativePlatform,
  normalizeAdMobUnitId,
  isValidAdMobAppId,
  isValidAdMobUnitId,
  getPlatformUnits,
  initAdMob,
  initRahatPostAppAds,
  syncMobileAdsRuntime,
  notifyArticleOpened,
  showBanner,
  showBottomBanner,
  hideBanner,
  resumeBanner,
  removeBanner,
  prepareInterstitial,
  showInterstitial,
  showInterstitialAd,
};

export default admobService;
