/**
 * Affiliate Marketing & Deals Storefront Types & URL Builder (SHEIN & AliExpress)
 * Default state: `enabled: false` (strictly hidden on website & mobile apps until activated in /admin).
 */

export type AffiliatePlatform = "shein" | "aliexpress";

export type AffiliateCategory =
  | "fashion"
  | "electronics"
  | "home"
  | "auto"
  | "beauty"
  | "kids";

export const AFFILIATE_CATEGORY_LABELS: Record<AffiliateCategory, string> = {
  fashion: "أزياء وموضة",
  electronics: "إلكترونيات وذكي",
  home: "منزل ومطبخ",
  auto: "مستلزمات سيارات",
  beauty: "عناية وجمال",
  kids: "أطفال وهدايا",
};

export const AFFILIATE_PLATFORM_META: Record<
  AffiliatePlatform,
  { labelAr: string; badgeBg: string; badgeText: string; domainHint: string }
> = {
  shein: {
    labelAr: "شي إن · SHEIN",
    badgeBg: "#0F172A",
    badgeText: "#FACC15",
    domainHint: "shein.com",
  },
  aliexpress: {
    labelAr: "علي إكسبريس · AliExpress",
    badgeBg: "#E11D48",
    badgeText: "#FFFFFF",
    domainHint: "aliexpress.com",
  },
};

export interface AffiliateProduct {
  id: string;
  platform: AffiliatePlatform;
  category: AffiliateCategory;
  title: string;
  subtitle: string;
  imageUrl: string;
  originalUrl: string;
  customAffiliateUrl: string;
  priceIls: number;
  oldPriceIls: number;
  couponCode: string;
  badgeText: string;
  isHotDeal: boolean;
  featuredOnHome: boolean;
  enabled: boolean;
  clicks: number;
  couponCopies: number;
  createdAt: string;
}

export interface AffiliateProgramSettings {
  /** Master switch: FALSE by default so nothing appears on the public site/app until turned ON! */
  enabled: boolean;
  showOnHome: boolean;
  showInNavbar: boolean;
  showFloatingCouponBanner: boolean;
  showDisclosure: boolean;
  navLabel: string;
  sectionTitle: string;
  sectionSubtitle: string;
  /** AliExpress Portals settings */
  aliTrackingId: string;
  aliDeepLinkPrefix: string;
  aliGlobalCoupon: string;
  aliGlobalCouponNote: string;
  /** SHEIN Affiliate / KOL settings */
  sheinAffiliateId: string;
  sheinDeepLinkPrefix: string;
  sheinGlobalCoupon: string;
  sheinGlobalCouponNote: string;
  /** Analytics & commission estimation */
  avgCommissionPct: number;
  avgOrderValueIls: number;
  conversionRatePct: number;
  disclosureText: string;
}

export interface AffiliateStoreConfig {
  settings: AffiliateProgramSettings;
  products: AffiliateProduct[];
}

export const DEFAULT_AFFILIATE_SETTINGS: AffiliateProgramSettings = {
  enabled: false, // STRICTLY HIDDEN BY DEFAULT UNTIL ENABLED BY ADMIN!
  showOnHome: true,
  showInNavbar: true,
  showFloatingCouponBanner: true,
  showDisclosure: true,
  navLabel: "عروض وتسوق",
  sectionTitle: "عروض وتسوق — شي إن وعلي إكسبريس",
  sectionSubtitle: "منتجات مختارة بأقوى الخصومات وأكواد الكوبون الفعّالة مع توصيل سريع للبلاد",
  aliTrackingId: "",
  aliDeepLinkPrefix: "",
  aliGlobalCoupon: "",
  aliGlobalCouponNote: "خصم إضافي على مختارات علي إكسبريس",
  sheinAffiliateId: "",
  sheinDeepLinkPrefix: "",
  sheinGlobalCoupon: "",
  sheinGlobalCouponNote: "كود خصم إضافي عند الدفع في تطبيق شي إن",
  avgCommissionPct: 8.5,
  avgOrderValueIls: 145,
  conversionRatePct: 4.2,
  disclosureText:
    "تتضمن هذه الصفحة عروضاً مختارة من متجري SHEIN وAliExpress؛ يتم الشراء والشحن مباشرة عبر التطبيق أو الموقع الرسمي لكل متجر، وقد يحصل موقع رهط بوست على عمولة تسويقية بسيطة دون أي تكلفة إضافية عليك.",
};

export const INITIAL_AFFILIATE_PRODUCTS: AffiliateProduct[] = [
  {
    id: "aff-ali-101",
    platform: "aliexpress",
    category: "auto",
    title: "شاحن سيارة سريع 120W مع كابلات سحب مدمجة للهواتف الذكية (Type-C & iPhone)",
    subtitle: "الأكثر طلباً في البلاد · شحن فائق السرعة مع شاشة رقمية لقياس جهد البطارية",
    imageUrl:
      "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
    originalUrl: "https://www.aliexpress.com/",
    customAffiliateUrl: "",
    priceIls: 39,
    oldPriceIls: 85,
    couponCode: "",
    badgeText: "شحن مجاني Choice",
    isHotDeal: true,
    featuredOnHome: true,
    enabled: true,
    clicks: 0,
    couponCopies: 0,
    createdAt: "2026-12-20T10:00:00.000Z",
  },
  {
    id: "aff-shein-102",
    platform: "shein",
    category: "fashion",
    title: "طقم كاجوال شتوي أنيق بقصة مريحة وخامة قطنية ثقيلة — تشكيلة الموسم",
    subtitle: "متوفر بجميع المقاسات وألوان متعددة مع تقييم 4.9 نجوم",
    imageUrl:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
    originalUrl: "https://ar.shein.com/",
    customAffiliateUrl: "",
    priceIls: 64,
    oldPriceIls: 119,
    couponCode: "",
    badgeText: "الأكثر مبيعاً",
    isHotDeal: true,
    featuredOnHome: true,
    enabled: true,
    clicks: 0,
    couponCopies: 0,
    createdAt: "2026-12-20T10:05:00.000Z",
  },
  {
    id: "aff-ali-103",
    platform: "aliexpress",
    category: "electronics",
    title: "كاميرا سيارة أمامية وخلفية Dash Cam 4K مع واي فاي ورؤية ليلية واضحة",
    subtitle: "تسجيل تلقائي للطوارئ وتطبيق مباشر على الهاتف بالعربية",
    imageUrl:
      "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=80",
    originalUrl: "https://www.aliexpress.com/",
    customAffiliateUrl: "",
    priceIls: 118,
    oldPriceIls: 229,
    couponCode: "",
    badgeText: "خصم 48%",
    isHotDeal: true,
    featuredOnHome: true,
    enabled: true,
    clicks: 0,
    couponCopies: 0,
    createdAt: "2026-12-20T10:10:00.000Z",
  },
  {
    id: "aff-shein-104",
    platform: "shein",
    category: "home",
    title: "طقم منظمات مطبخ وتخزين ذكي شفاف 12 قطعة بتصميم عصري محكم الإغلاق",
    subtitle: "يوفر المساحة ويحافظ على المواد الغذائية طازجة لفترة أطول",
    imageUrl:
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
    originalUrl: "https://ar.shein.com/",
    customAffiliateUrl: "",
    priceIls: 48,
    oldPriceIls: 89,
    couponCode: "",
    badgeText: "عرض منزلي",
    isHotDeal: false,
    featuredOnHome: true,
    enabled: true,
    clicks: 0,
    couponCopies: 0,
    createdAt: "2026-12-20T10:15:00.000Z",
  },
];

export const DEFAULT_AFFILIATE_STORE: AffiliateStoreConfig = {
  settings: DEFAULT_AFFILIATE_SETTINGS,
  products: INITIAL_AFFILIATE_PRODUCTS,
};

/** Computes discount percentage safely (0..95). */
export function calcDiscountPct(priceIls: number, oldPriceIls: number): number {
  if (!oldPriceIls || oldPriceIls <= priceIls || priceIls <= 0) return 0;
  return Math.min(95, Math.max(1, Math.round(((oldPriceIls - priceIls) / oldPriceIls) * 100)));
}

/**
 * Generates the final tracked Affiliate URL for SHEIN or AliExpress:
 * 1. Uses `customAffiliateUrl` verbatim if the admin pasted a ready short link (e.g. s.click.aliexpress.com / shein.top / onelink.shein.com).
 * 2. Applies `aliDeepLinkPrefix` / `sheinDeepLinkPrefix` if configured.
 * 3. Injects `aliTrackingId` (AliExpress Portals params) or `sheinAffiliateId` (SHEIN KOL params) automatically into any raw product URL!
 */
export function buildTrackedAffiliateUrl(
  product: Pick<AffiliateProduct, "platform" | "originalUrl" | "customAffiliateUrl">,
  settings: Pick<
    AffiliateProgramSettings,
    "aliTrackingId" | "aliDeepLinkPrefix" | "sheinAffiliateId" | "sheinDeepLinkPrefix"
  >,
): string {
  const custom = (product.customAffiliateUrl ?? "").trim();
  if (custom && /^https?:\/\//i.test(custom)) {
    return custom;
  }

  let raw = (product.originalUrl ?? "").trim();
  if (!raw) {
    raw = product.platform === "shein" ? "https://ar.shein.com/" : "https://www.aliexpress.com/";
  } else if (!/^https?:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }

  // Already a shortened official affiliate link -> return intact
  if (/s\.click\.aliexpress\.com|ali\.ski|shein\.top|onelink\.shein\.com/i.test(raw)) {
    return raw;
  }

  if (product.platform === "aliexpress") {
    const prefix = (settings.aliDeepLinkPrefix ?? "").trim();
    if (prefix && /^https?:\/\//i.test(prefix)) {
      const sep = prefix.includes("?") ? "&" : "?";
      return `${prefix}${sep}dl_target_url=${encodeURIComponent(raw)}`;
    }
    const trackId = (settings.aliTrackingId ?? "").trim();
    if (!trackId) return raw;
    try {
      const u = new URL(raw);
      u.searchParams.set("aff_platform", "portals-tool");
      u.searchParams.set("sk", trackId);
      u.searchParams.set("aff_trace_key", trackId);
      u.searchParams.set("terminal_id", "rahatpost");
      return u.toString();
    } catch {
      return raw;
    }
  }

  // SHEIN platform
  const shPrefix = (settings.sheinDeepLinkPrefix ?? "").trim();
  if (shPrefix && /^https?:\/\//i.test(shPrefix)) {
    const sep = shPrefix.includes("?") ? "&" : "?";
    return `${shPrefix}${sep}url=${encodeURIComponent(raw)}`;
  }
  const shId = (settings.sheinAffiliateId ?? "").trim();
  if (!shId) return raw;
  try {
    const u = new URL(raw);
    u.searchParams.set("aff_id", shId);
    u.searchParams.set("url_from", shId);
    u.searchParams.set("ref", "rahatpost");
    return u.toString();
  } catch {
    return raw;
  }
}

/** Parses compact quickLink `affcfg` synced into SiteSettings for instant SSR navbar & homepage gating. */
export function parseAffiliateQuickLinkFlag(
  quickLinks: { id: string; title?: string; subtitle?: string }[] | undefined,
): {
  enabled: boolean;
  showInNavbar: boolean;
  showOnHome: boolean;
  navLabel: string;
  sectionTitle: string;
} {
  const item = (quickLinks ?? []).find((q) => q.id === "affcfg");
  if (!item) {
    return {
      enabled: false,
      showInNavbar: true,
      showOnHome: true,
      navLabel: DEFAULT_AFFILIATE_SETTINGS.navLabel,
      sectionTitle: DEFAULT_AFFILIATE_SETTINGS.sectionTitle,
    };
  }
  const sub = item.subtitle ?? "";
  const parts = new Map<string, string>();
  for (const tok of sub.split("|")) {
    const idx = tok.indexOf(":");
    if (idx > 0) parts.set(tok.slice(0, idx), tok.slice(idx + 1));
  }
  return {
    enabled: parts.get("on") === "1", // STRICTLY FALSE UNLESS EXPLICITLY "on:1"
    showInNavbar: parts.get("nav") !== "0",
    showOnHome: parts.get("home") !== "0",
    navLabel: parts.get("nlbl") || DEFAULT_AFFILIATE_SETTINGS.navLabel,
    sectionTitle: (item.title ?? "").trim() || DEFAULT_AFFILIATE_SETTINGS.sectionTitle,
  };
}

export function sanitizeAffiliateStore(raw: unknown): AffiliateStoreConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<AffiliateStoreConfig>;
  const s = (obj.settings && typeof obj.settings === "object"
    ? obj.settings
    : {}) as Partial<AffiliateProgramSettings>;

  const cleanStr = (v: unknown, max: number, d = "") =>
    typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, max) : d;
  const cleanNum = (v: unknown, lo: number, hi: number, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
  };

  const settings: AffiliateProgramSettings = {
    enabled: s.enabled === true, // NEVER defaults to true unless explicitly boolean true!
    showOnHome: s.showOnHome !== false,
    showInNavbar: s.showInNavbar !== false,
    showFloatingCouponBanner: s.showFloatingCouponBanner !== false,
    showDisclosure: s.showDisclosure !== false,
    navLabel: cleanStr(s.navLabel, 28, DEFAULT_AFFILIATE_SETTINGS.navLabel) || "عروض وتسوق",
    sectionTitle:
      cleanStr(s.sectionTitle, 80, DEFAULT_AFFILIATE_SETTINGS.sectionTitle) ||
      DEFAULT_AFFILIATE_SETTINGS.sectionTitle,
    sectionSubtitle:
      cleanStr(s.sectionSubtitle, 180, DEFAULT_AFFILIATE_SETTINGS.sectionSubtitle) ||
      DEFAULT_AFFILIATE_SETTINGS.sectionSubtitle,
    aliTrackingId: cleanStr(s.aliTrackingId, 80, ""),
    aliDeepLinkPrefix: cleanStr(s.aliDeepLinkPrefix, 240, ""),
    aliGlobalCoupon: cleanStr(s.aliGlobalCoupon, 40, ""),
    aliGlobalCouponNote: cleanStr(
      s.aliGlobalCouponNote,
      120,
      DEFAULT_AFFILIATE_SETTINGS.aliGlobalCouponNote,
    ),
    sheinAffiliateId: cleanStr(s.sheinAffiliateId, 80, ""),
    sheinDeepLinkPrefix: cleanStr(s.sheinDeepLinkPrefix, 240, ""),
    sheinGlobalCoupon: cleanStr(s.sheinGlobalCoupon, 40, ""),
    sheinGlobalCouponNote: cleanStr(
      s.sheinGlobalCouponNote,
      120,
      DEFAULT_AFFILIATE_SETTINGS.sheinGlobalCouponNote,
    ),
    avgCommissionPct: cleanNum(s.avgCommissionPct, 0.5, 50, 8.5),
    avgOrderValueIls: cleanNum(s.avgOrderValueIls, 10, 5000, 145),
    conversionRatePct: cleanNum(s.conversionRatePct, 0.2, 50, 4.2),
    disclosureText:
      cleanStr(s.disclosureText, 450, DEFAULT_AFFILIATE_SETTINGS.disclosureText) ||
      DEFAULT_AFFILIATE_SETTINGS.disclosureText,
  };

  const validCats = new Set<AffiliateCategory>([
    "fashion",
    "electronics",
    "home",
    "auto",
    "beauty",
    "kids",
  ]);

  const rawList = Array.isArray(obj.products) ? obj.products : INITIAL_AFFILIATE_PRODUCTS;
  const products: AffiliateProduct[] = [];

  for (const item of rawList.slice(0, 150)) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<AffiliateProduct>;
    const title = cleanStr(p.title, 160);
    if (!title) continue;
    const platform: AffiliatePlatform = p.platform === "shein" ? "shein" : "aliexpress";
    const category: AffiliateCategory = validCats.has(p.category as AffiliateCategory)
      ? (p.category as AffiliateCategory)
      : "fashion";
    products.push({
      id: cleanStr(p.id, 40) || `aff-${Date.now()}-${products.length}`,
      platform,
      category,
      title,
      subtitle: cleanStr(p.subtitle, 220),
      imageUrl: cleanStr(p.imageUrl, 600),
      originalUrl: cleanStr(p.originalUrl, 600),
      customAffiliateUrl: cleanStr(p.customAffiliateUrl, 600),
      priceIls: cleanNum(p.priceIls, 1, 99999, 49),
      oldPriceIls: cleanNum(p.oldPriceIls, 0, 99999, 0),
      couponCode: cleanStr(p.couponCode, 40),
      badgeText: cleanStr(p.badgeText, 36),
      isHotDeal: Boolean(p.isHotDeal),
      featuredOnHome: p.featuredOnHome !== false,
      enabled: p.enabled !== false,
      clicks: Math.max(0, Math.round(Number(p.clicks) || 0)),
      couponCopies: Math.max(0, Math.round(Number(p.couponCopies) || 0)),
      createdAt: cleanStr(p.createdAt, 40) || new Date().toISOString(),
    });
  }

  return { settings, products };
}
