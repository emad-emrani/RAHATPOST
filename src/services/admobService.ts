 ?? 58,
        isTesting,
      });
    }

    // 4. تجهيز الإعلان البيني (Interstitial) مسبقاً في الخلفية
    const interstitialId =
      platform === 'ios'
        ? (options.iosInterstitialId || RAHATPOST_ADMOB_IDS.iosInterstitialId)
        : (options.androidInterstitialId || '');

    if (interstitialId && AdMob.prepareInterstitial) {
      await AdMob.prepareInterstitial({
        adId: interstitialId,
        isTesting,
      });
      interstitialReady = true;
    }
  } catch (err) {

export async function maybeShowRahatPostInterstitial(): Promise<void> {
  if (!adsInitialized || !interstitialReady || typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) return;

  try {
    const admobPkg = '@capacitor-community/admob';
    const { AdMob } = await import(/* @vite-ignore */ admobPkg);
    lastInterstitialShownAt = now;
    interstitialReady = false;
    await AdMob.showInterstitial();

    // إعادة تحضير الإعلان البيني التالي
    await AdMob.prepareInterstitial({
      adId: RAHATPOST_ADMOB_IDS.iosInterstitialId,
      isTesting: false,
    });
    interstitialReady = true;
  } catch (err) {
    // خدمة إعلانات Google AdMob الرسمية لتطبيق رهط بوست (iOS & Android)
export const RAHATPOST_ADMOB_IDS = {
  iosAppId: 'ca-app-pub-3208893837455367~8886366535',
  iosBannerId: 'ca-app-pub-3208893837455367/8546954170',
  iosInterstitialId: 'ca-app-pub-3208893837455367/5439951244',
} as const;

let adsInitialized = false;
let interstitialReady = false;
let lastInterstitialShownAt = Date.now();
const INTERSTITIAL_COOLDOWN_MS = 3 * 60 * 1000;

export interface AdMobInitOptions {
  iosBannerId?: string;
  iosInterstitialId?: string;
  androidBannerId?: string;
  androidInterstitialId?: string;
  bottomMargin?: number;
  isTesting?: boolean;
}

export async function initRahatPostAppAds(options: AdMobInitOptions = {}): Promise<void> {
  if (adsInitialized || typeof window === 'undefined') return;

  const cap = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  }).Capacitor;

  if (!cap?.isNativePlatform || !cap.isNativePlatform()) return;

  try {
    const admobPkg = '@capacitor-community/admob';
    const admobModule = await import(/* @vite-ignore */ admobPkg);
    const { AdMob, BannerAdSize, BannerAdPosition } = admobModule;

    const platform = cap.getPlatform ? cap.getPlatform() : 'web';
    const isTesting = Boolean(options.isTesting);

    if (platform === 'ios' && AdMob.trackingAuthorizationStatus) {
      try {
        const status = await AdMob.trackingAuthorizationStatus();
        if (status?.status === 'notDetermined') {
          await new Promise((r) => setTimeout(r, 1000));
          await AdMob.requestTrackingAuthorization();
        }
      } catch {
        // متابعة التشغيل عبر SKAdNetwork حتى عند رفض التتبع
      }
    }

    await AdMob.initialize({
      initializeForTesting: isTesting,
    });
    adsInitialized = true;

    const bannerId =
      platform === 'ios'
        ? (options.iosBannerId || RAHATPOST_ADMOB_IDS.iosBannerId)
        : (options.androidBannerId || '');

    if (bannerId) {
      await AdMob.showBanner({
        adId: bannerId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: options.bottomMargin ?? 58,
        isTesting,
      });
    }

    const interstitialId =
      platform === 'ios'
        ? (options.iosInterstitialId || RAHATPOST_ADMOB_IDS.iosInterstitialId)
        : (options.androidInterstitialId || '');

    if (interstitialId && AdMob.prepareInterstitial) {
      await AdMob.prepareInterstitial({
        adId: interstitialId,
        isTesting,
      });
      interstitialReady = true;
    }
  } catch (err) {
    console.warn('[RahatPost AdMob] Init warning:', err);
  }
}

export async function maybeShowRahatPostInterstitial(): Promise<void> {
  if (!adsInitialized || !interstitialReady || typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastInterstitialShownAt < INTERSTITIAL_COOLDOWN_MS) return;

  try {
    const admobPkg = '@capacitor-community/admob';
    const { AdMob } = await import(/* @vite-ignore */ admobPkg);
    lastInterstitialShownAt = now;
    interstitialReady = false;
    await AdMob.showInterstitial();

    await AdMob.prepareInterstitial({
      adId: RAHATPOST_ADMOB_IDS.iosInterstitialId,
      isTesting: false,
    });
    interstitialReady = true;
  } catch (err) {
    console.warn('[RahatPost AdMob] Interstitial skipped:', err);
  }
}
