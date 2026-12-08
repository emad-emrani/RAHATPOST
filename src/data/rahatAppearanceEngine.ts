export type SectionsMenuStyle =
  | 'pills'
  | 'squares'
  | 'circles'
  | 'tabs'
  | 'bento'
  | 'glass'
  | 'minimal';

export type NewsCardStyle =
  | 'modern-cards'
  | 'square-grid'
  | 'compact-list'
  | 'magazine-overlay';

export type HeaderVisualStyle =
  | 'classic-white'
  | 'dark-slate'
  | 'gold-accent'
  | 'glass-sticky';

export type BottomNavVisualStyle =
  | 'classic-fixed'
  | 'floating-dock'
  | 'minimal-icons';

export type TickerVisualStyle =
  | 'red-alert'
  | 'gold-ribbon'
  | 'dark-breaking';

export type ThemeLightingMode = 'light' | 'dark' | 'system';

export type ArabicFontFamily =
  | 'Cairo'
  | 'Tajawal'
  | 'Readex Pro'
  | 'IBM Plex Sans Arabic'
  | 'Almarai';

export type CornerRadiusPreset = 'sharp' | 'medium' | 'modern' | 'ultra';

export type CardShadowPreset = 'flat' | 'soft' | 'elevated';

export interface SectionMenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  badge?: string;
  accentColor: string;
  enabled: boolean;
  order: number;
}

export interface HomeBlockOrderItem {
  id: string;
  label: string;
  icon: string;
  description: string;
  enabled: boolean;
  order: number;
}

export interface RahatAppearanceSettings {
  presetId: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  themeMode: ThemeLightingMode;

  sectionsMenuStyle: SectionsMenuStyle;
  sectionsMenuSize: 'sm' | 'md' | 'lg';
  showSectionIcons: boolean;
  showSectionBadges: boolean;
  stickySectionsMenu: boolean;

  newsCardStyle: NewsCardStyle;
  headerStyle: HeaderVisualStyle;
  bottomNavStyle: BottomNavVisualStyle;
  tickerStyle: TickerVisualStyle;
  tickerSpeed: 'slow' | 'normal' | 'fast';

  fontFamily: ArabicFontFamily;
  fontScale: number;
  borderRadius: CornerRadiusPreset;
  cardShadow: CardShadowPreset;
  gridDensity: 'compact' | 'comfortable' | 'spacious';
  enableAnimations: boolean;
}

export interface RahatSiteTextsAndTicker {
  siteName: string;
  regionalTagline: string;
  welcomeHeadline: string;
  footerText: string;
  breakingEnabled: boolean;
  breakingLabel: string;
  breakingText: string;
  whatsappUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
}

export interface RahatAdminNewsArticle {
  id: string;
  title: string;
  category: string;
  summary: string;
  imageUrl: string;
  isBreaking: boolean;
  isFeatured: boolean;
  publishedAt: string;
  views: number;
}

export interface RahatAdsAndApiConfig {
  adsensePublisherId: string;
  admobAppIdIos: string;
  admobBannerUnitId: string;
  enableHeaderBanner: boolean;
  enableInFeedAds: boolean;
  localBannerTitle: string;
  localBannerLink: string;
  localBannerImageUrl: string;
  customAdsTxtLines: string;
  apiEndpoint: string;
  ga4MeasurementId: string;
  enabledLanguages: string[];
}

export interface RahatFullDashboardState {
  appearance: RahatAppearanceSettings;
  sectionsMenu: SectionMenuItem[];
  homeBlocks: HomeBlockOrderItem[];
  siteTexts: RahatSiteTextsAndTicker;
  newsArticles: RahatAdminNewsArticle[];
  adsAndApi: RahatAdsAndApiConfig;
  updatedAt: string;
}

export interface ThemeColorPreset {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  themeMode: ThemeLightingMode;
}

export const RAHAT_THEME_PRESETS: ThemeColorPreset[] = [
  {
    id: 'rahat-gold',
    name: 'ذهبي رهط بوست (الأصلي)',
    primaryColor: '#ECC94B',
    secondaryColor: '#1E293B',
    backgroundColor: '#F4F6F9',
    surfaceColor: '#FFFFFF',
    themeMode: 'light',
  },
  {
    id: 'negev-emerald',
    name: 'زمردي النقب العصري',
    primaryColor: '#10B981',
    secondaryColor: '#0F172A',
    backgroundColor: '#F0FDF4',
    surfaceColor: '#FFFFFF',
    themeMode: 'light',
  },
  {
    id: 'royal-press',
    name: 'أزرق إخباري رسمي',
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
    backgroundColor: '#F1F5F9',
    surfaceColor: '#FFFFFF',
    themeMode: 'light',
  },
  {
    id: 'crimson-breaking',
    name: 'عنابي الصحافة العاجلة',
    primaryColor: '#E11D48',
    secondaryColor: '#18181B',
    backgroundColor: '#FFF1F2',
    surfaceColor: '#FFFFFF',
    themeMode: 'light',
  },
  {
    id: 'amber-sand',
    name: 'كهرماني دافئ',
    primaryColor: '#D97706',
    secondaryColor: '#1C1917',
    backgroundColor: '#FFFBEB',
    surfaceColor: '#FFFFFF',
    themeMode: 'light',
  },
  {
    id: 'night-gold',
    name: 'ليلي فاخر (داكن ذهبي)',
    primaryColor: '#ECC94B',
    secondaryColor: '#0F172A',
    backgroundColor: '#090D16',
    surfaceColor: '#111827',
    themeMode: 'dark',
  },
];

export const DEFAULT_APPEARANCE_SETTINGS: RahatAppearanceSettings = {
  presetId: 'rahat-gold',
  primaryColor: '#ECC94B',
  secondaryColor: '#1E293B',
  backgroundColor: '#F4F6F9',
  surfaceColor: '#FFFFFF',
  themeMode: 'light',

  sectionsMenuStyle: 'pills',
  sectionsMenuSize: 'md',
  showSectionIcons: true,
  showSectionBadges: true,
  stickySectionsMenu: false,

  newsCardStyle: 'modern-cards',
  headerStyle: 'classic-white',
  bottomNavStyle: 'classic-fixed',
  tickerStyle: 'red-alert',
  tickerSpeed: 'normal',

  fontFamily: 'Cairo',
  fontScale: 100,
  borderRadius: 'modern',
  cardShadow: 'soft',
  gridDensity: 'comfortable',
  enableAnimations: true,
};

export const DEFAULT_SECTIONS_MENU: SectionMenuItem[] = [
  {
    id: 'sec-home',
    label: 'الرئيسية',
    icon: '🏠',
    path: '/',
    badge: '',
    accentColor: '#ECC94B',
    enabled: true,
    order: 1,
  },
  {
    id: 'sec-local',
    label: 'أخبار رهط والنقب',
    icon: '📰',
    path: '/news',
    badge: 'محلي',
    accentColor: '#1E293B',
    enabled: true,
    order: 2,
  },
  {
    id: 'sec-matches',
    label: 'نتائج المباريات',
    icon: '🏆',
    path: '/sports-news',
    badge: 'مباشر',
    accentColor: '#E11D48',
    enabled: true,
    order: 3,
  },
  {
    id: 'sec-directory',
    label: 'دليل محلات رهط',
    icon: '🏪',
    path: '/directory',
    badge: 'VIP',
    accentColor: '#059669',
    enabled: true,
    order: 4,
  },
  {
    id: 'sec-buses',
    label: 'باصات رهط',
    icon: '🚌',
    path: '/app',
    badge: '',
    accentColor: '#2563EB',
    enabled: true,
    order: 5,
  },
  {
    id: 'sec-today',
    label: 'الطقس والصلاة',
    icon: '🕌',
    path: '/today',
    badge: '',
    accentColor: '#0D9488',
    enabled: true,
    order: 6,
  },
  {
    id: 'sec-community',
    label: 'مجتمع ومناسبات',
    icon: '🤝',
    path: '/community',
    badge: '',
    accentColor: '#7C3AED',
    enabled: true,
    order: 7,
  },
  {
    id: 'sec-jobs',
    label: 'وظائف وإعلانات',
    icon: '💼',
    path: '/jobs',
    badge: 'جديد',
    accentColor: '#D97706',
    enabled: true,
    order: 8,
  },
];

export const DEFAULT_HOME_BLOCKS: HomeBlockOrderItem[] = [
  {
    id: 'block-weather-prayer',
    label: 'شريط الطقس ومواقيت الصلاة في رهط',
    icon: '🌤️',
    description: 'أنيميشن الطقس الحي وأوقات الأذان أعلى الموقع',
    enabled: true,
    order: 1,
  },
  {
    id: 'block-breaking-ticker',
    label: 'شريط الأخبار العاجلة المتحرك',
    icon: '⚡',
    description: 'التنبيهات الإخبارية الفورية لمدينة رهط والنقب',
    enabled: true,
    order: 2,
  },
  {
    id: 'block-sections-menu',
    label: 'قائمة الأقسام السريعة في الواجهة',
    icon: '🗂️',
    description: 'تتغير تلقائياً حسب الشكل المختار في قسم المظهر',
    enabled: true,
    order: 3,
  },
  {
    id: 'block-hero-slider',
    label: 'السلايدر والأخبار الرئيسية البارزة',
    icon: '🖼️',
    description: 'أهم عناوين وتقارير اليوم المصورة',
    enabled: true,
    order: 4,
  },
  {
    id: 'block-live-matches',
    label: 'مربعات نتائج المباريات المباشرة (مع توسعة الأسبوع)',
    icon: '🏆',
    description: 'نتائج الدوريات الـ 22 ومباريات النقب بأنيميشن مباشر',
    enabled: true,
    order: 5,
  },
  {
    id: 'block-directory-grid',
    label: 'مربعات شعارات دليل محلات وخدمات رهط',
    icon: '🏪',
    description: 'شبكة شعارات المصالح التجارية وحالة الفتح والعروض',
    enabled: true,
    order: 6,
  },
  {
    id: 'block-rahat-buses',
    label: 'لوحة أرقام ومواعيد باصات رهط',
    icon: '🚌',
    description: 'خطوط جاليم ومتروبولين مرتبة بالأرقام ومواعيد الانطلاق',
    enabled: true,
    order: 7,
  },
  {
    id: 'block-local-news',
    label: 'تغطيات بلدية رهط وأخبار الأحياء',
    icon: '🏘️',
    description: 'آخر المستجدات الخدمية والمشاريع المحلية',
    enabled: true,
    order: 8,
  },
  {
    id: 'block-negev-news',
    label: 'أخبار بلدات النقب والمنطقة',
    icon: '📍',
    description: 'تغطيات شاملة من بئر السبع وكافة بلدات النقب',
    enabled: true,
    order: 9,
  },
  {
    id: 'block-ads-banners',
    label: 'المساحات الإعلانية والرعاة المحليون',
    icon: '📢',
    description: 'وحدات Google AdSense والبنرات التجارية المحلية',
    enabled: true,
    order: 10,
  },
];

export const DEFAULT_SITE_TEXTS: RahatSiteTextsAndTicker = {
  siteName: 'رهط بوست',
  regionalTagline: 'رهط والنقب',
  welcomeHeadline: 'منصة أخبار وخدمات مدينة رهط والنقب الأولى على مدار الساعة',
  footerText: '© جميع الحقوق محفوظة لمنصة رهط بوست الإخبارية والخدمية',
  breakingEnabled: true,
  breakingLabel: 'عاجل',
  breakingText: 'تغطية إخبارية حية ومستمرة من مدينة رهط وكافة بلدات النقب على مدار الساعة',
  whatsappUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  tiktokUrl: '',
};

export const DEFAULT_NEWS_ARTICLES: RahatAdminNewsArticle[] = [
  {
    id: 'news-1',
    title: 'بلدية رهط تطلق مشاريع تطويرية جديدة لتحسين البنية التحتية والخدمات في الأحياء',
    category: 'أخبار رهط والنقب',
    summary: 'خطة عمل شاملة لتطوير الشوارع والحدائق العامة والمراكز الخدمية لخدمة أهالي المدينة.',
    imageUrl: '',
    isBreaking: true,
    isFeatured: true,
    publishedAt: 'اليوم',
    views: 1420,
  },
  {
    id: 'news-2',
    title: 'تحديث شامل في خدمات المواصلات العامة وربط أحياء رهط بمحطة قطار لهفيم وبئر السبع',
    category: 'باصات ومواصلات',
    summary: 'تعزيز تردد الخطوط الداخلية والخارجية لتسهيل تنقل الطلاب والعاملين يومياً.',
    imageUrl: '',
    isBreaking: false,
    isFeatured: true,
    publishedAt: 'اليوم',
    views: 980,
  },
];

export const DEFAULT_ADS_AND_API: RahatAdsAndApiConfig = {
  adsensePublisherId: 'pub-0000000000000000',
  admobAppIdIos: '',
  admobBannerUnitId: '',
  enableHeaderBanner: true,
  enableInFeedAds: true,
  localBannerTitle: 'أعلن معنا في منصة رهط بوست',
  localBannerLink: '/directory',
  localBannerImageUrl: '',
  customAdsTxtLines: '',
  apiEndpoint: '/api/admin/settings',
  ga4MeasurementId: '',
  enabledLanguages: ['ar', 'he'],
};

const DASHBOARD_STORAGE_KEY = 'rahatpost_unified_dashboard_v3';
const LEGACY_APPEARANCE_KEY = 'rahatpost_appearance_settings';
export const APPEARANCE_SYNC_EVENT = 'rahatpost-appearance-updated';

function safeObject<T extends object>(candidate: unknown, fallback: T): T {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return { ...fallback };
  }
  return { ...fallback, ...(candidate as Partial<T>) };
}

function safeArray<T>(candidate: unknown, fallback: T[]): T[] {
  if (Array.isArray(candidate) && candidate.length > 0) {
    return candidate as T[];
  }
  return [...fallback];
}

export function loadRahatDashboardState(): RahatFullDashboardState {
  const defaultState: RahatFullDashboardState = {
    appearance: { ...DEFAULT_APPEARANCE_SETTINGS },
    sectionsMenu: [...DEFAULT_SECTIONS_MENU],
    homeBlocks: [...DEFAULT_HOME_BLOCKS],
    siteTexts: { ...DEFAULT_SITE_TEXTS },
    newsArticles: [...DEFAULT_NEWS_ARTICLES],
    adsAndApi: { ...DEFAULT_ADS_AND_API },
    updatedAt: new Date().toISOString(),
  };

  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = window.localStorage.getItem(DASHBOARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RahatFullDashboardState>;
      return {
        appearance: safeObject(parsed.appearance, DEFAULT_APPEARANCE_SETTINGS),
        sectionsMenu: safeArray(parsed.sectionsMenu, DEFAULT_SECTIONS_MENU),
        homeBlocks: safeArray(parsed.homeBlocks, DEFAULT_HOME_BLOCKS),
        siteTexts: safeObject(parsed.siteTexts, DEFAULT_SITE_TEXTS),
        newsArticles: Array.isArray(parsed.newsArticles)
          ? parsed.newsArticles
          : [...DEFAULT_NEWS_ARTICLES],
        adsAndApi: safeObject(parsed.adsAndApi, DEFAULT_ADS_AND_API),
        updatedAt: parsed.updatedAt || defaultState.updatedAt,
      };
    }

    // Migrate gracefully from any older dashboard localStorage keys if present
    const legacyRaw =
      window.localStorage.getItem(LEGACY_APPEARANCE_KEY) ||
      window.localStorage.getItem('rahatpost_settings') ||
      window.localStorage.getItem('site_settings');
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Record<string, unknown>;
      return {
        ...defaultState,
        appearance: safeObject(
          legacyParsed.appearance ?? legacyParsed,
          DEFAULT_APPEARANCE_SETTINGS
        ),
        siteTexts: safeObject(
          legacyParsed.siteTexts ?? legacyParsed,
          DEFAULT_SITE_TEXTS
        ),
      };
    }
  } catch {
    // Corrupted JSON in localStorage: recover cleanly without crashing
  }

  return defaultState;
}

export function saveRahatDashboardState(
  nextState: RahatFullDashboardState
): void {
  if (typeof window === 'undefined') return;
  try {
    const stamped: RahatFullDashboardState = {
      ...nextState,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(stamped));
    window.localStorage.setItem(
      LEGACY_APPEARANCE_KEY,
      JSON.stringify(stamped.appearance)
    );
    applyAppearanceToDOM(stamped.appearance);
    window.dispatchEvent(
      new CustomEvent(APPEARANCE_SYNC_EVENT, { detail: stamped })
    );
  } catch {
    // Ignore storage quota errors safely
  }
}

export async function syncDashboardStateWithApi(
  state: RahatFullDashboardState
): Promise<{ ok: boolean; mode: 'api' | 'local'; message: string }> {
  saveRahatDashboardState(state);
  const endpoint = (state.adsAndApi.apiEndpoint || '/api/admin/settings').trim();
  if (!endpoint || typeof window === 'undefined') {
    return {
      ok: true,
      mode: 'local',
      message: 'تم الحفظ وتطبيق المظهر فوراً على الموقع',
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (res.ok) {
      return {
        ok: true,
        mode: 'api',
        message: 'تم الحفظ ومزامنة الإعدادات والمظهر مع الخادم (/api) بنجاح',
      };
    }
    return {
      ok: true,
      mode: 'local',
      message: 'تم تطبيق المظهر وحفظ الإعدادات فوراً في المتصفح (الوضع الساكن بدون خادم API)',
    };
  } catch {
    return {
      ok: true,
      mode: 'local',
      message: 'تم تطبيق المظهر وحفظ جميع التغييرات فوراً على الموقع',
    };
  }
}

export function subscribeRahatAppearance(
  callback: (state: RahatFullDashboardState) => void
): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => callback(loadRahatDashboardState());
  window.addEventListener(APPEARANCE_SYNC_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(APPEARANCE_SYNC_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

const GOOGLE_FONT_URLS: Record<ArabicFontFamily, string> = {
  Cairo:
    'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap',
  Tajawal:
    'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap',
  'Readex Pro':
    'https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600;700&display=swap',
  'IBM Plex Sans Arabic':
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap',
  Almarai:
    'https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap',
};

function ensureArabicFontLoaded(font: ArabicFontFamily): void {
  if (typeof document === 'undefined') return;
  const linkId = 'rahatpost-dynamic-google-font';
  const href = GOOGLE_FONT_URLS[font] || GOOGLE_FONT_URLS.Cairo;
  let linkEl = document.getElementById(linkId) as HTMLLinkElement | null;
  if (!linkEl) {
    linkEl = document.createElement('link');
    linkEl.id = linkId;
    linkEl.rel = 'stylesheet';
    document.head.appendChild(linkEl);
  }
  if (linkEl.href !== href) {
    linkEl.href = href;
  }
}

export function applyAppearanceToDOM(
  appearanceInput?: RahatAppearanceSettings
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const ap = appearanceInput || loadRahatDashboardState().appearance;
  const root = document.documentElement;

  ensureArabicFontLoaded(ap.fontFamily);

  const prefersDark =
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark =
    ap.themeMode === 'dark' || (ap.themeMode === 'system' && prefersDark);

  root.classList.toggle('dark', shouldBeDark);

  const radiusMap: Record<CornerRadiusPreset, string> = {
    sharp: '8px',
    medium: '14px',
    modern: '22px',
    ultra: '30px',
  };

  const shadowMap: Record<CardShadowPreset, string> = {
    flat: 'none',
    soft: '0 2px 12px -2px rgba(15, 23, 42, 0.06)',
    elevated: '0 14px 30px -8px rgba(15, 23, 42, 0.14)',
  };

  root.style.setProperty('--rp-primary', ap.primaryColor);
  root.style.setProperty('--rp-secondary', ap.secondaryColor);
  root.style.setProperty('--rp-bg', ap.backgroundColor);
  root.style.setProperty('--rp-surface', ap.surfaceColor);
  root.style.setProperty(
    '--rp-font-family',
    `'${ap.fontFamily}', system-ui, -apple-system, sans-serif`
  );
  root.style.setProperty(
    '--rp-radius',
    radiusMap[ap.borderRadius] || '22px'
  );
  root.style.setProperty(
    '--rp-card-shadow',
    shadowMap[ap.cardShadow] || shadowMap.soft
  );

  const safeScale = Math.min(120, Math.max(90, Number(ap.fontScale) || 100));
  root.style.fontSize = `${safeScale}%`;

  root.dataset.rpSectionsStyle = ap.sectionsMenuStyle;
  root.dataset.rpNewsStyle = ap.newsCardStyle;
  root.dataset.rpHeaderStyle = ap.headerStyle;
  root.dataset.rpBottomNav = ap.bottomNavStyle;
  root.dataset.rpTickerStyle = ap.tickerStyle;
  root.dataset.rpRadius = ap.borderRadius;
  root.dataset.rpShadow = ap.cardShadow;
  root.dataset.rpDensity = ap.gridDensity;
  root.dataset.rpAnimations = ap.enableAnimations ? 'on' : 'off';

  const styleId = 'rahatpost-live-appearance-css';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    body, button, input, select, textarea {
      font-family: var(--rp-font-family);
    }
    html:not(.dark) body {
      background-color: var(--rp-bg);
    }
    .rp-themed-primary-bg {
      background-color: var(--rp-primary) !important;
    }
    .rp-themed-secondary-bg {
      background-color: var(--rp-secondary) !important;
    }
    html[data-rp-radius="sharp"] main section,
    html[data-rp-radius="sharp"] main article {
      border-radius: 8px !important;
    }
    html[data-rp-radius="medium"] main section,
    html[data-rp-radius="medium"] main article {
      border-radius: 14px !important;
    }
    html[data-rp-radius="ultra"] main section,
    html[data-rp-radius="ultra"] main article {
      border-radius: 30px !important;
    }
    html[data-rp-shadow="flat"] main section,
    html[data-rp-shadow="flat"] main article {
      box-shadow: none !important;
    }
    html[data-rp-shadow="elevated"] main section,
    html[data-rp-shadow="elevated"] main article {
      box-shadow: var(--rp-card-shadow) !important;
    }
    html[data-rp-header-style="dark-slate"] header:first-of-type {
      background-color: var(--rp-secondary) !important;
      color: #ffffff !important;
    }
    html[data-rp-header-style="gold-accent"] header:first-of-type {
      border-bottom: 3px solid var(--rp-primary) !important;
    }
    html[data-rp-header-style="glass-sticky"] header:first-of-type {
      position: sticky !important;
      top: 0 !important;
      z-index: 40 !important;
      backdrop-filter: blur(14px) !important;
    }
    html[data-rp-bottom-nav="floating-dock"] nav.fixed.bottom-0 {
      bottom: 10px !important;
      left: 12px !important;
      right: 12px !important;
      border-radius: 22px !important;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.18) !important;
    }
    html[data-rp-animations="off"] *,
    html[data-rp-animations="off"] *::before,
    html[data-rp-animations="off"] *::after {
      animation-duration: 0.001ms !important;
      transition-duration: 0.001ms !important;
    }
  `;
}

export function generateAdsTxtContent(config: RahatAdsAndApiConfig): string {
  const pub = (config.adsensePublisherId || '').trim();
  const lines: string[] = [];
  if (pub && pub !== 'pub-0000000000000000') {
    const cleanPub = pub.startsWith('pub-') ? pub : `pub-${pub}`;
    lines.push(`google.com, ${cleanPub}, DIRECT, f08c47fec0942fa0`);
  } else {
    lines.push('# أدخل معرف الناشر AdSense (pub-XXXXXXXXXXXXXXXX) لتوليد السطر الرسمي');
    lines.push('google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0');
  }
  if (config.customAdsTxtLines && config.customAdsTxtLines.trim()) {
    lines.push(config.customAdsTxtLines.trim());
  }
  return lines.join('\n') + '\n';
}

// Auto-boot live appearance styles as soon as module is imported in the browser
if (typeof window !== 'undefined') {
  try {
    applyAppearanceToDOM();
  } catch {
    // Fail-safe boot
  }
}
