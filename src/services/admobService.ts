import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdSize,
  BannerAdPosition,
} from '@capacitor-community/admob';

const env =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

/**
 * إعدادات AdMob الرسمية لمشروع رهط بوست (RAHATPOST)
 * مطابقة لمعرّفات تطبيق أبل (iOS) المعتمدة والمقبولة في AdMob
 */
export const ADMOB_CONFIG = {
  publisherId: 'pub-3208893837455367',
  ios: {
    appId: 'ca-app-pub-3208893837455367~8886366535',
    bannerId: 'ca-app-pub-3208893837455367/8546954170',
    interstitialId: 'ca-app-pub-3208893837455367/5439951244',
  },
  android: {
    appId:
      env.VITE_ADMOB_ANDROID_APP_ID ||
      'ca-app-pub-3208893837455367~8886366535',
    bannerId:
      env.VITE_ADMOB_ANDROID_BANNER_ID ||
      'ca-app-pub-3208893837455367/8546954170',
    interstitialId:
      env.VITE_ADMOB_ANDROID_INTERSTITIAL_ID ||
      'ca-app-pub-3208893837455367/5439951244',
  },
} as const;

let isInitialized = false;
let initPromise: Promise<void> | null = null;
let isBannerVisible = false;
let bannerPromise: Promise<void> | null = null;
let isInterstitialReady = false;
let lastInterstitialTime = 0;

// فاصل زمني (3 دقائق) بين الإعلانات البينية للالتزام بسياسات أبل وAdMob
const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000;

/**
 * التحقق الآمن من التشغيل داخل التطبيق الأصلي (iOS / Android) فقط وليس متصفح الويب
 */
export const isNativeApp = (): boolean => {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

type LiveRuntimeAdmob = {
  testMode?: boolean;
  ios?: { enabled?: boolean; appId?: string; bannerId?: string; bannerEnabled?: boolean; interstitialId?: string; interstitialEnabled?: boolean };
  android?: { enabled?: boolean; appId?: string; bannerId?: string; bannerEnabled?: boolean; interstitialId?: string; interstitialEnabled?: boolean };
};

const getPlatformUnits = () => {
  const isIos = Capacitor.getPlatform() === 'ios';
  const base = isIos ? ADMOB_CONFIG.ios : ADMOB_CONFIG.android;
  const live = (typeof window !== 'undefined'
    ? (window as unknown as { __GOOGLE_MOBILE_ADS_CONFIG__?: LiveRuntimeAdmob }).__GOOGLE_MOBILE_ADS_CONFIG__
    : undefined);
  const ov = isIos ? live?.ios : live?.android;
  return {
    appId: ov?.appId || base.appId,
    bannerId: ov?.bannerId || base.bannerId,
    interstitialId: ov?.interstitialId || base.interstitialId,
    enabled: ov?.enabled !== false,
    bannerEnabled: ov?.bannerEnabled !== false,
    interstitialEnabled: ov?.interstitialEnabled !== false,
    isTesting: Boolean(live?.testMode),
  };
};

/**
 * تهيئة AdMob مع طلب إذن التتبع (App Tracking Transparency) الرسمي لأجهزة أبل
 */
export const initAdMob = async (): Promise<void> => {
  if (!isNativeApp() || isInitialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      if (Capacitor.getPlatform() === 'ios') {
        try {
          // انتظار اكتمال واجهة iOS قبل عرض نافذة إذن التتبع ATT حسب متطلبات أبل
          await new Promise((resolve) => setTimeout(resolve, 1200));
          const trackingStatus = await AdMob.trackingAuthorizationStatus();
          if (trackingStatus.status === 'notDetermined') {
            await AdMob.requestTrackingAuthorization();
          }
        } catch (attError) {
          console.warn('[AdMob] ATT request skipped:', attError);
        }
      }

      await AdMob.initialize({
        initializeForTesting: false,
      });

      isInitialized = true;
    } catch (error) {
      console.error('[AdMob] Initialization error:', error);
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
};

/**
 * إظهار البانر المتكيف (Adaptive Banner) أسفل الشاشة
 */
export const showBanner = async (): Promise<void> => {
  if (!isNativeApp() || isBannerVisible) return;
  if (bannerPromise) return bannerPromise;

  bannerPromise = (async () => {
    try {
      if (!isInitialized) {
        await initAdMob();
      }
      if (isBannerVisible) return;

      const { bannerId } = getPlatformUnits();
      await AdMob.showBanner({
        adId: bannerId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: false,
      });
      isBannerVisible = true;
    } catch (error) {
      console.error('[AdMob] Show banner error:', error);
    } finally {
      bannerPromise = null;
    }
  })();

  return bannerPromise;
};

export const hideBanner = async (): Promise<void> => {
  if (!isNativeApp() || !isBannerVisible) return;
  try {
    await AdMob.hideBanner();
    isBannerVisible = false;
  } catch (error) {
    console.error('[AdMob] Hide banner error:', error);
  }
};

export const resumeBanner = async (): Promise<void> => {
  if (!isNativeApp() || isBannerVisible) return;
  try {
    await AdMob.resumeBanner();
    isBannerVisible = true;
  } catch (error) {
    console.error('[AdMob] Resume banner error:', error);
  }
};

export const removeBanner = async (): Promise<void> => {
  if (!isNativeApp()) return;
  try {
    await AdMob.removeBanner();
    isBannerVisible = false;
  } catch (error) {
    console.error('[AdMob] Remove banner error:', error);
  }
};

/**
 * تجهيز الإعلان البيني (Interstitial) مسبقاً في الخلفية
 */
export const prepareInterstitial = async (): Promise<void> => {
  if (!isNativeApp()) return;
  try {
    if (!isInitialized) {
      await initAdMob();
    }

    const { interstitialId } = getPlatformUnits();
    await AdMob.prepareInterstitial({
      adId: interstitialId,
      isTesting: false,
    });
    isInterstitialReady = true;
  } catch (error) {
    isInterstitialReady = false;
    console.error('[AdMob] Prepare interstitial error:', error);
  }
};

/**
 * عرض الإعلان البيني مع مراعاة الفاصل الزمني الآمن
 */
export const showInterstitial = async (): Promise<boolean> => {
  if (!isNativeApp()) return false;

  const now = Date.now();
  if (now - lastInterstitialTime < INTERSTITIAL_COOLDOWN_MS) {
    return false;
  }

  try {
    if (!isInterstitialReady) {
      await prepareInterstitial();
    }
    if (!isInterstitialReady) return false;

    await AdMob.showInterstitial();
    isInterstitialReady = false;
    lastInterstitialTime = Date.now();

    setTimeout(() => {
      void prepareInterstitial();
    }, 5000);

    return true;
  } catch (error) {
    isInterstitialReady = false;
    console.error('[AdMob] Show interstitial error:', error);
    return false;
  }
};

/**
 * الدالة الشاملة لتشغيل إعلانات تطبيق رهط بوست عند بدء التشغيل
 */
export const initRahatPostAppAds = async (): Promise<void> => {
  if (!isNativeApp()) return;
  await initAdMob();
  await showBanner();
  void prepareInterstitial();
};

export const showBottomBanner = showBanner;
export const showInterstitialAd = showInterstitial;

export const admobService = {
  ADMOB_CONFIG,
  isNativeApp,
  initAdMob,
  initRahatPostAppAds,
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
