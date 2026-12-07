// خدمة تفعيل إعلانات AdMob المتوافقة مع معايير Apple ATT و Android بدون كسر بناء الويب
let lastInterstitialTime = 0;
const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000;

export interface AdMobConfig {
  iosBannerId: string;
  androidBannerId: string;
  bottomMargin?: number;
  isTesting?: boolean;
}

export async function initRahatPostAppAds(config: AdMobConfig): Promise<void> {
  if (typeof window === 'undefined') return;

  const cap = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  }).Capacitor;

  if (!cap?.isNativePlatform || !cap.isNativePlatform()) return;

  try {
    const admobPkg = '@capacitor-community/admob';
    const admobModule = await import(/* @vite-ignore */ admobPkg);
    const { AdMob, BannerAdSize, BannerAdPosition } = admobModule;

    const platform = cap.getPlatform ? cap.getPlatform() : 'web';

    if (platform === 'ios' && AdMob.trackingAuthorizationStatus) {
      const status = await AdMob.trackingAuthorizationStatus();
      if (status?.status === 'notDetermined') {
        await new Promise((resolve) => setTimeout(resolve, 1200));
        await AdMob.requestTrackingAuthorization();
      }
    }

    await AdMob.initialize({
      initializeForTesting: Boolean(config.isTesting),
    });

    const adId = platform === 'ios' ? config.iosBannerId : config.androidBannerId;
    if (!adId) return;

    await AdMob.showBanner({
      adId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: config.bottomMargin ?? 58,
      isTesting: Boolean(config.isTesting),
    });
  } catch (error) {
    console.warn('[RahatPost Ads] Native AdMob plugin not active yet:', error);
  }
}

export function canShowInterstitialAd(): boolean {
  const now = Date.now();
  if (now - lastInterstitialTime < INTERSTITIAL_COOLDOWN_MS) return false;
  lastInterstitialTime = now;
  return true;
}
