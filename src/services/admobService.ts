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
    interstitialId: "ca-app-pub-3208893837455367/5439951244",
    inArticleId: APPROVED_ADMOB_BANNER_ID,
  },
  android: {
    appId: env.VITE_ADMOB_ANDROID_APP_ID || APPROVED_ADMOB_APP_ID,
    bannerId: env.VITE_ADMOB_ANDROID_BANNER_ID || APPROVED_ADMOB_BANNER_ID,
    interstitialId:
      env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID || "ca-app-pub-3208893837455367/5439951244",
    inArticleId: env.VITE_ADMOB_ANDROID_BANNER_ID || APPROVED_ADMOB_BANNER_ID,
  },
} as const;

export function normalizeAdMobUnitId(
  raw: string | undefined | null,
  kind: "banner" | "interstitial",
): string {
  const fallback =
    kind === "interstitial"
      ? "ca-app-pub-3208893837455367/5439951244"
      : APPROVED_ADMOB_BANNER_ID;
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
  return Boolean(m && !LEGACY_PLACEHOLDER_UNIT_NUMS.has(m[2]));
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

export type InlineAdMobEventPayload = {
  slotId: string;
  loaded: boolean;
  height?: number;
};

type WindowWithCap = Window & {
  __GOOGLE_MOBILE_ADS_CONFIG__?: LiveRuntimeAdmob;
  __rpOnInlineAdMobEvent?: (ev: InlineAdMobEventPayload) => void;
  rpInlineAdMob?: {
    postMessage?: (jsonStr: string) => void;
  };
  webkit?: {
    messageHandlers?: {
      rpInlineAdMob?: {
        postMessage: (msg: Record<string, unknown>) => void;
      };
    };
  };
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    registerPlugin?: (name: string) => NativeAdMobBridge | undefined;
    Plugins?: {
      AdMob?: NativeAdMobBridge;
      StatusBar?: {
        setStyle?: (opts: { style: "DARK" | "LIGHT" | "DEFAULT" }) => Promise<void>;
        setBackgroundColor?: (opts: { color: string }) => Promise<void>;
      };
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
    if (typeof navigator !== "undefined") {
      if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return "ios";
      if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return "ios";
    }
  } catch {
    /* fallback android */
  }
  return "android";
};

function syncDocumentPlatformAttributes(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (isNativeApp()) {
    const plat = getNativePlatform();
    root.setAttribute("data-rp-native", "1");
    root.setAttribute("data-rp-platform", plat);
  }
}

// ============================================================================
// Native Scrolling Inline AdMob Bridge (`rpInlineAdMob` on iOS WKWebView & Android WebView)
// ============================================================================
const inlineSlotSubscribers = new Map<string, (ev: InlineAdMobEventPayload) => void>();
let inlineBridgeHooked = false;

function ensureInlineBridgeCallback(): void {
  if (inlineBridgeHooked || typeof window === "undefined") return;
  inlineBridgeHooked = true;
  const win = window as WindowWithCap;
  win.__rpOnInlineAdMobEvent = (ev: InlineAdMobEventPayload) => {
    if (!ev || !ev.slotId) return;
    const cb = inlineSlotSubscribers.get(ev.slotId);
    if (cb) cb(ev);
  };
}

export function hasNativeInlineAdMobBridge(): boolean {
  if (typeof window === "undefined" || !isNativeApp()) return false;
  const win = window as WindowWithCap;
  if (win.webkit?.messageHandlers?.rpInlineAdMob?.postMessage) return true;
  if (typeof win.rpInlineAdMob?.postMessage === "function") return true;
  return false;
}

function sendInlineAdMobCommand(payload: Record<string, unknown>): boolean {
  if (typeof window === "undefined") return false;
  ensureInlineBridgeCallback();
  const win = window as WindowWithCap;
  try {
    if (win.webkit?.messageHandlers?.rpInlineAdMob?.postMessage) {
      win.webkit.messageHandlers.rpInlineAdMob.postMessage(payload);
      return true;
    }
    if (typeof win.rpInlineAdMob?.postMessage === "function") {
      win.rpInlineAdMob.postMessage(JSON.stringify(payload));
      return true;
    }
  } catch {
    /* ignore bridge error */
  }
  return false;
}

function computeSafeClipBounds(): { topClip: number; bottomClip: number } {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { topClip: 64, bottomClip: 700 };
  }
  const vh = window.innerHeight || 844;
  let topClip = 0;
  const headerEl = document.querySelector("header.sticky, header.edge-b");
  if (headerEl) {
    const r = headerEl.getBoundingClientRect();
    if (r.bottom > 0 && r.bottom < vh * 0.35) {
      topClip = Math.max(topClip, Math.round(r.bottom));
    }
  }
  let bottomClip = vh;
  const botEl =
    document.getElementById("rp-global-bottom-bar") ||
    document.querySelector("nav.custom-botbar");
  if (botEl) {
    const r = botEl.getBoundingClientRect();
    if (r.top > vh * 0.5 && r.top <= vh) {
      bottomClip = Math.min(bottomClip, Math.round(r.top));
    }
  }
  return { topClip, bottomClip };
}

export function subscribeInlineAdMobSlot(
  slotId: string,
  cb: (ev: InlineAdMobEventPayload) => void,
): () => void {
  ensureInlineBridgeCallback();
  inlineSlotSubscribers.set(slotId, cb);
  return () => {
    inlineSlotSubscribers.delete(slotId);
  };
}

export function upsertNativeInlineAdMobSlot(opts: {
  slotId: string;
  adUnitId: string;
  format: "banner" | "medium_rectangle";
  docX: number;
  docY: number;
  width: number;
  isTesting?: boolean;
}): boolean {
  const { topClip, bottomClip } = computeSafeClipBounds();
  return sendInlineAdMobCommand({
    action: "upsert",
    slotId: opts.slotId,
    adUnitId: normalizeAdMobUnitId(opts.adUnitId, "banner"),
    format: opts.format,
    x: Math.round(opts.docX),
    y: Math.round(opts.docY),
    width: Math.max(280, Math.round(opts.width)),
    topClip,
    bottomClip,
    isTesting: Boolean(opts.isTesting),
  });
}

export function removeNativeInlineAdMobSlot(slotId: string): void {
  inlineSlotSubscribers.delete(slotId);
  sendInlineAdMobCommand({ action: "remove", slotId });
}

export function clearAllNativeInlineAdMobSlots(): void {
  sendInlineAdMobCommand({ action: "clearAll" });
}

// ============================================================================
// Anchored Adaptive Banner & Interstitial Runtime
// ============================================================================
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
let interstitialLoadedWaiters: Array<(ok: boolean) => void> = [];
let showingInterstitial = false;
let lastInterstitialTime = 0;

let launchPopupScheduled = false;
let launchPopupShown = false;
let articleOpenCount = 0;
let lastOpenedArticleSlug = "";
let sectionNavCount = 0;

const DEFAULT_COOLDOWN_MS = 45_000;

/**
 * Estimates Google Anchored Adaptive Banner height before `bannerAdSizeChanged` arrives.
 * On iPhone Pro Max (`430–444pt` wide), Google Anchored Adaptive Banner is `67–70pt` tall!
 */
function estimateAdaptiveBannerHeightPx(): number {
  if (typeof window === "undefined") return 66;
  const vw = Math.max(320, window.innerWidth || 393);
  const plat = getNativePlatform();
  if (plat === "ios") {
    return Math.max(60, Math.min(76, Math.round(vw * 0.158)));
  }
  return Math.max(54, Math.min(72, Math.round(vw * 0.156)));
}

function setAdMobBannerLayoutOffset(heightCssPx: number, pos: "b" | "t"): void {
  if (typeof document === "undefined") return;
  syncDocumentPlatformAttributes();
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

  const rawCd =
    typeof live?.cooldownMs === "number" && live.cooldownMs >= 20_000
      ? live.cooldownMs
      : typeof live?.interstitialCooldownSec === "number" && live.interstitialCooldownSec >= 20
        ? live.interstitialCooldownSec * 1000
        : DEFAULT_COOLDOWN_MS;
  // Cap default 90s to 50s for smoother in-article testing unless explicitly configured higher (>120s)
  const cooldownMs = rawCd === 90_000 ? 45_000 : rawCd;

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

function flushInterstitialWaiters(ok: boolean) {
  const list = interstitialLoadedWaiters;
  interstitialLoadedWaiters = [];
  for (const fn of list) {
    try {
      fn(ok);
    } catch {
      /* ignore */
    }
  }
}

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
      const vw = window.innerWidth || 393;
      const dpr = window.devicePixelRatio || 1;
      if (dpr > 1.2 && (rawW > vw * 1.4 || rawH > 135)) {
        cssH = Math.round(rawH / dpr);
      }
    }
    hasExplicitSdkBannerSize = true;
    // Add +2px safety buffer on iOS so rounded tabs never touch the top border of GADBannerView
    const platExtra = getNativePlatform() === "ios" ? 2 : 0;
    lastKnownBannerHeightPx = Math.max(52, Math.min(120, Math.round(cssH) + platExtra));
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

  const onInterstitialLoaded = () => {
    isInterstitialReady = true;
    flushInterstitialWaiters(true);
  };

  const onInterstitialDismissed = () => {
    isInterstitialReady = false;
    showingInterstitial = false;
    lastInterstitialTime = Date.now();
    setTimeout(() => {
      void prepareInterstitial();
    }, 2500);
  };

  const onInterstitialFailed = () => {
    isInterstitialReady = false;
    showingInterstitial = false;
    flushInterstitialWaiters(false);
  };

  try {
    bridge.addListener("bannerAdSizeChanged", onBannerSizeChanged);
    bridge.addListener("onBannerAdSizeChanged", onBannerSizeChanged);
    bridge.addListener("bannerAdLoaded", onBannerLoaded);
    bridge.addListener("onBannerAdLoaded", onBannerLoaded);
    bridge.addListener("bannerAdFailedToLoad", onBannerFailed);
    bridge.addListener("onBannerAdFailedToLoad", onBannerFailed);
    bridge.addListener("interstitialAdLoaded", onInterstitialLoaded);
    bridge.addListener("onInterstitialAdLoaded", onInterstitialLoaded);
    bridge.addListener("interstitialAdDismissed", onInterstitialDismissed);
    bridge.addListener("onInterstitialAdDismissed", onInterstitialDismissed);
    bridge.addListener("interstitialAdFailedToLoad", onInterstitialFailed);
    bridge.addListener("interstitialAdFailedToShow", onInterstitialFailed);
  } catch {
    /* optional event hooks */
  }
}

export const initAdMob = async (): Promise<void> => {
  syncDocumentPlatformAttributes();
  if (!isNativeApp() || isInitialized) return;
  if (initPromise) return initPromise;

  const bridge = getAdMobBridge();
  if (!bridge) return;

  initPromise = (async () => {
    try {
      const units = getPlatformUnits();

      // Ensure crisp dark iOS StatusBar icons over Rahat Post's white header on iPhone Pro Max
      if (units.platform === "ios" && typeof window !== "undefined") {
        const sb = (window as WindowWithCap).Capacitor?.Plugins?.StatusBar;
        void sb?.setStyle?.({ style: "DARK" }).catch(() => {});
        void sb?.setBackgroundColor?.({ color: "#FFFFFF" }).catch(() => {});
      }

      if (units.platform === "ios" && typeof bridge.requestTrackingAuthorization === "function") {
        try {
          await new Promise((resolve) => setTimeout(resolve, 900));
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

      // Apply proactive layout offset BEFORE showBanner resolves so bottom bar NEVER flashes under the ad on iOS!
      setAdMobBannerLayoutOffset(
        lastKnownBannerHeightPx || estimateAdaptiveBannerHeightPx(),
        targetPos,
      );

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
      } else {
        attachAdMobListeners(bridge);
      }

      const eventPromise = new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => resolve(true), 2400);
        interstitialLoadedWaiters.push((ok) => {
          clearTimeout(timer);
          resolve(ok);
        });
      });

      await bridge.prepareInterstitial({
        adId: targetId,
        isTesting: units.isTesting,
      });

      // On iOS GADInterstitialAd, wait briefly for the native load callback if not yet marked ready
      if (!isInterstitialReady) {
        const loadedOk = await eventPromise;
        if (!loadedOk) return false;
      }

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
    }, 3000);

    return true;
  } catch (error) {
    isInterstitialReady = false;
    showingInterstitial = false;
    console.error("[AdMob] Show interstitial error:", error);
    setTimeout(() => {
      void prepareInterstitial();
    }, 6000);
    return false;
  }
};

export const notifyArticleOpened = async (articleSlug: string): Promise<void> => {
  if (!isNativeApp() || !articleSlug) return;
  const units = getPlatformUnits();
  if (!units.enabled || !units.allowAdsOnPage) return;

  if (units.inArticleBannerEnabled && units.bannerEnabled) {
    void showBanner({ adId: units.inArticleId, pos: units.pos, forceRefresh: true });
  }

  if (lastOpenedArticleSlug === articleSlug) return;
  lastOpenedArticleSlug = articleSlug;
  articleOpenCount += 1;

  if (
    units.interstitialEnabled &&
    units.popupOnArticleOpen &&
    articleOpenCount % units.popupArticleEveryN === 0
  ) {
    // Allow the very first opened article to trigger if at least 18s passed since launch popup
    const allowEarlyFirstArticle =
      articleOpenCount === 1 && Date.now() - lastInterstitialTime >= 18_000;
    setTimeout(() => {
      void showInterstitial({ ignoreCooldown: allowEarlyFirstArticle });
    }, 450);
  } else {
    void prepareInterstitial();
  }
};

export const syncMobileAdsRuntime = async (
  liveConfig: LiveRuntimeAdmob,
  pathname: string,
): Promise<void> => {
  syncDocumentPlatformAttributes();
  if (typeof window !== "undefined") {
    (window as WindowWithCap).__GOOGLE_MOBILE_ADS_CONFIG__ = liveConfig;
  }
  if (!isNativeApp()) return;

  const units = getPlatformUnits();
  if (!units.enabled || !units.allowAdsOnPage) {
    clearAllNativeInlineAdMobSlots();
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

    const isDetailArticle = /^\/(news|israel-news)\/[^/]+/.test(pathname);
    if (units.popupOnLaunch && !launchPopupScheduled && !launchPopupShown && !isDetailArticle) {
      launchPopupScheduled = true;
      setTimeout(() => {
        const curPath = typeof window !== "undefined" ? window.location.pathname : pathname;
        const onArticleNow = /^\/(news|israel-news)\/[^/]+/.test(curPath);
        if (!launchPopupShown && !onArticleNow && getPlatformUnits().allowAdsOnPage) {
          launchPopupShown = true;
          void showInterstitial({ ignoreCooldown: lastInterstitialTime === 0 });
        }
      }, units.popupLaunchDelaySec * 1000);
    }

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
  hasNativeInlineAdMobBridge,
  subscribeInlineAdMobSlot,
  upsertNativeInlineAdMobSlot,
  removeNativeInlineAdMobSlot,
  clearAllNativeInlineAdMobSlots,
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
