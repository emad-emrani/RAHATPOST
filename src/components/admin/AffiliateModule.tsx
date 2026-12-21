import {
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Link2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings2,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  adminExtractAffiliateUrlMeta,
  adminResetAffiliateStats,
} from "@/lib/affiliate/api";
import {
  AFFILIATE_CATEGORY_LABELS,
  AFFILIATE_PLATFORM_META,
  buildTrackedAffiliateUrl,
  calcDiscountPct,
  type AffiliateCategory,
  type AffiliatePlatform,
  type AffiliateProduct,
  type AffiliateStoreConfig,
} from "@/lib/affiliate/types";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";

const EMPTY_PRODUCT_DRAFT = (): Omit<AffiliateProduct, "id" | "clicks" | "couponCopies" | "createdAt"> => ({
  platform: "shein",
  category: "fashion",
  title: "",
  subtitle: "",
  imageUrl: "",
  originalUrl: "",
  customAffiliateUrl: "",
  priceIls: 59,
  oldPriceIls: 110,
  couponCode: "",
  badgeText: "",
  isHotDeal: true,
  featuredOnHome: true,
  enabled: true,
});

export function AffiliateModule({
  store,
  initialSearch = "",
  onChange,
  onInstantToggleMaster,
  onNotify,
}: {
  store: AffiliateStoreConfig;
  initialSearch?: string;
  onChange: (next: AffiliateStoreConfig) => void;
  onInstantToggleMaster: (nextEnabled: boolean, nextStore: AffiliateStoreConfig) => Promise<void>;
  onNotify: (title: string, description?: string, type?: "success" | "error" | "info") => void;
}) {
  const [subTab, setSubTab] = useState<"products" | "tracking" | "display">("products");
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [platformFilter, setPlatformFilter] = useState<"all" | AffiliatePlatform>("all");

  // Smart URL Importer & Product Editor Modal/Panel state
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_PRODUCT_DRAFT);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [togglingMaster, setTogglingMaster] = useState(false);

  // Instant Affiliate Link Tester state
  const [testRawUrl, setTestRawUrl] = useState("https://www.aliexpress.com/item/10050062148912.html");
  const [copiedTestLink, setCopiedTestLink] = useState(false);

  const { settings, products } = store;

  const stats = useMemo(() => {
    let totalClicks = 0;
    let sheinClicks = 0;
    let aliClicks = 0;
    let totalCoupons = 0;
    for (const p of products) {
      totalClicks += p.clicks || 0;
      totalCoupons += p.couponCopies || 0;
      if (p.platform === "shein") sheinClicks += p.clicks || 0;
      else aliClicks += p.clicks || 0;
    }
    const estOrders = totalClicks * ((settings.conversionRatePct || 4.2) / 100);
    const estCommissionIls = Math.round(
      estOrders * (settings.avgOrderValueIls || 145) * ((settings.avgCommissionPct || 8.5) / 100),
    );
    return {
      totalClicks,
      sheinClicks,
      aliClicks,
      totalCoupons,
      estCommissionIls,
      activeProducts: products.filter((p) => p.enabled).length,
      homeProducts: products.filter((p) => p.enabled && p.featuredOnHome).length,
    };
  }, [products, settings.avgCommissionPct, settings.avgOrderValueIls, settings.conversionRatePct]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      if (
        q &&
        !`${p.title} ${p.subtitle} ${p.couponCode} ${p.badgeText}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, platformFilter, searchQuery]);

  const handleSmartImport = async () => {
    const trimmed = importUrl.trim();
    if (!trimmed) {
      onNotify("ألصق رابط المنتج من شي إن أو علي إكسبريس أولاً", undefined, "error");
      return;
    }
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    setImporting(true);
    try {
      const res = await adminExtractAffiliateUrlMeta({ data: { url: normalized } });
      const detectedPlatform: AffiliatePlatform = /shein/i.test(normalized)
        ? "shein"
        : res.platform;
      const isShortAffiliate =
        /s\.click\.aliexpress\.com|ali\.ski|shein\.top|onelink\.shein\.com/i.test(normalized);

      setEditingId(null);
      setDraft({
        ...EMPTY_PRODUCT_DRAFT(),
        platform: detectedPlatform,
        title: res.title || "",
        imageUrl: res.imageUrl || "",
        originalUrl: res.resolvedUrl || normalized,
        customAffiliateUrl: isShortAffiliate ? normalized : "",
        priceIls: res.priceIls ?? 59,
        oldPriceIls: res.priceIls ? Math.round(res.priceIls * 1.45) : 99,
      });
      setEditorOpen(true);

      if (res.ok && (res.title || res.imageUrl)) {
        onNotify(
          "تم سحب بيانات المنتج تلقائياً",
          "راجع السعر والتصنيف ثم اضغط حفظ المنتج",
          "success",
        );
      } else {
        onNotify(
          "تم فتح نموذج المنتج مع الرابط",
          "بعض روابط المتاجر تتطلب إدخال العنوان أو رفع الصورة يدوياً",
          "info",
        );
      }
      setImportUrl("");
    } catch {
      const detectedPlatform: AffiliatePlatform = /shein/i.test(normalized)
        ? "shein"
        : "aliexpress";
      setEditingId(null);
      setDraft({
        ...EMPTY_PRODUCT_DRAFT(),
        platform: detectedPlatform,
        originalUrl: normalized,
      });
      setEditorOpen(true);
      onNotify("تم تجهيز الرابط في المحرر — أكمل اسم المنتج والسعر", undefined, "info");
    } finally {
      setImporting(false);
    }
  };

  const openNewProductModal = () => {
    setEditingId(null);
    setDraft(EMPTY_PRODUCT_DRAFT());
    setEditorOpen(true);
  };

  const openEditProductModal = (p: AffiliateProduct) => {
    setEditingId(p.id);
    setDraft({
      platform: p.platform,
      category: p.category,
      title: p.title,
      subtitle: p.subtitle,
      imageUrl: p.imageUrl,
      originalUrl: p.originalUrl,
      customAffiliateUrl: p.customAffiliateUrl,
      priceIls: p.priceIls,
      oldPriceIls: p.oldPriceIls,
      couponCode: p.couponCode,
      badgeText: p.badgeText,
      isHotDeal: p.isHotDeal,
      featuredOnHome: p.featuredOnHome,
      enabled: p.enabled,
    });
    setEditorOpen(true);
  };

  const handleSaveProduct = () => {
    if (!draft.title.trim()) {
      onNotify("يرجى إدخال اسم المنتج بالعربية", undefined, "error");
      return;
    }
    if (!draft.originalUrl.trim() && !draft.customAffiliateUrl.trim()) {
      onNotify("يرجى إدخال رابط المنتج أو رابط العمولة", undefined, "error");
      return;
    }

    if (editingId) {
      onChange({
        ...store,
        products: products.map((p) =>
          p.id === editingId
            ? {
                ...p,
                ...draft,
                title: draft.title.trim(),
                subtitle: draft.subtitle.trim(),
                priceIls: Math.max(1, Number(draft.priceIls) || 1),
                oldPriceIls: Math.max(0, Number(draft.oldPriceIls) || 0),
              }
            : p,
        ),
      });
      onNotify("تم تحديث بيانات المنتج بنجاح");
    } else {
      const created: AffiliateProduct = {
        ...draft,
        id: `aff-${draft.platform}-${Date.now().toString(36)}`,
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim(),
        priceIls: Math.max(1, Number(draft.priceIls) || 1),
        oldPriceIls: Math.max(0, Number(draft.oldPriceIls) || 0),
        clicks: 0,
        couponCopies: 0,
        createdAt: new Date().toISOString(),
      };
      onChange({
        ...store,
        products: [created, ...products],
      });
      onNotify("تمت إضافة المنتج إلى قائمة العروض");
    }
    setEditorOpen(false);
    setEditingId(null);
  };

  const exportPerformanceCsv = () => {
    const header = "ID,Platform,Category,Title,Price_ILS,Clicks,Coupon_Copies,Tracked_URL\n";
    const rows = products
      .map((p) => {
        const url = buildTrackedAffiliateUrl(p, settings);
        const safeTitle = `"${p.title.replace(/"/g, '""')}"`;
        return `${p.id},${p.platform},${p.category},${safeTitle},${p.priceIls},${p.clicks},${p.couponCopies},"${url}"`;
      })
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rahatpost-affiliate-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    onNotify("تم تحميل تقرير نقرات التسويق بالعمولة (CSV)");
  };

  const handleResetAllStats = async () => {
    try {
      await adminResetAffiliateStats({ data: {} });
    } catch {
      /* ignore offline */
    }
    onChange({
      ...store,
      products: products.map((p) => ({ ...p, clicks: 0, couponCopies: 0 })),
    });
    onNotify("تم تصفير عدادات النقرات والكوبونات");
  };

  const previewTrackedTestUrl = useMemo(() => {
    const plt: AffiliatePlatform = /shein/i.test(testRawUrl) ? "shein" : "aliexpress";
    return buildTrackedAffiliateUrl(
      { platform: plt, originalUrl: testRawUrl, customAffiliateUrl: "" },
      settings,
    );
  }, [testRawUrl, settings]);

  return (
    <div className="space-y-5">
      {/* ===================================================================== */}
      {/* MASTER VISIBILITY GATE BANNER (HIDDEN UNTIL EXPLICITLY ACTIVATED!)    */}
      {/* ===================================================================== */}
      <div
        className={`rounded-2xl border-2 p-4 shadow-2xs transition sm:p-5 ${
          settings.enabled
            ? "border-emerald-400 bg-gradient-to-l from-emerald-50 via-white to-white"
            : "border-[#FACC15] bg-gradient-to-l from-[#FEF9C3]/75 via-white to-[#F8FAFC]"
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`grid size-12 shrink-0 place-items-center rounded-2xl shadow-xs ${
                settings.enabled
                  ? "bg-emerald-600 text-white"
                  : "bg-[#0F172A] text-[#FACC15]"
              }`}
            >
              {settings.enabled ? (
                <ShoppingBag className="size-6" />
              ) : (
                <EyeOff className="size-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-black text-[#0F172A] sm:text-base">
                  حالة قسم التسويق بالعمولة (SHEIN &amp; AliExpress):
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-black ${
                    settings.enabled
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-[#0F172A] text-[#FACC15]"
                  }`}
                >
                  {settings.enabled ? (
                    <>🟢 مُشغّل وظاهر للزوار في الموقع والتطبيق</>
                  ) : (
                    <>
                      <Lock className="size-3" />
                      <span>مخفي عن الزوار (وضع التجهيز الآمن)</span>
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs font-bold text-slate-600">
                {settings.enabled
                  ? "القسم نشط الآن في الصفحة الرئيسية والقائمة وصفحة /deals، وجميع الروابط تُفتح بعمولتك مباشرة في تطبيق شي إن وعلي إكسبريس."
                  : "لا يظهر أي رابط أو قسم للعروض في الموقع أو التطبيق حالياً. جهّز منتجاتك ومعرّفات العمولة وعاين الصفحة، ثم شغّل المفتاح متى أردت النشر الفوري."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/deals?preview=1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-black text-[#0F172A] shadow-2xs transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
            >
              <Eye className="size-4 text-[#EAB308]" />
              <span>{settings.enabled ? "فتح صفحة العروض" : "معاينة خاصة قبل التشغيل"}</span>
              <ExternalLink className="size-3.5 text-slate-400" />
            </a>

            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 shadow-2xs">
              <ToggleSwitch
                checked={settings.enabled}
                disabled={togglingMaster}
                onChange={async (next) => {
                  setTogglingMaster(true);
                  const nextStore: AffiliateStoreConfig = {
                    ...store,
                    settings: { ...settings, enabled: next },
                  };
                  try {
                    await onInstantToggleMaster(next, nextStore);
                  } finally {
                    setTogglingMaster(false);
                  }
                }}
                label={settings.enabled ? "القسم مُشغّل للجمهور" : "تشغيل القسم في الموقع"}
                size="sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* KPI ANALYTICS CARDS                                                   */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-extrabold text-slate-500">إجمالي نقرات الشراء</p>
          <p className="mt-1 text-2xl font-black text-[#0F172A]">
            {stats.totalClicks.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[11px] font-bold text-slate-500">
            شي إن: {stats.sheinClicks} · علي إكسبريس: {stats.aliClicks}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-extrabold text-slate-500">مرات نسخ أكواد الخصم</p>
          <p className="mt-1 text-2xl font-black text-[#0F172A]">
            {stats.totalCoupons.toLocaleString("en-US")}
          </p>
          <p className="mt-1 text-[11px] font-bold text-emerald-700">
            كوبونات شي إن وعلي إكسبريس الفعّالة
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-[11px] font-extrabold text-slate-500">المنتجات الجاهزة للعرض</p>
          <p className="mt-1 text-2xl font-black text-[#0F172A]">
            {stats.activeProducts}{" "}
            <span className="text-xs font-bold text-slate-400">/ {products.length}</span>
          </p>
          <p className="mt-1 text-[11px] font-bold text-slate-500">
            {stats.homeProducts} مثبتة في شريط الرئيسية
          </p>
        </div>

        <div className="rounded-2xl border border-[#FACC15] bg-[#FEF9C3]/35 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-extrabold text-[#854D0E]">العمولة التقديرية</p>
            <TrendingUp className="size-4 text-[#854D0E]" />
          </div>
          <p className="mt-1 text-2xl font-black text-[#0F172A]">
            {stats.estCommissionIls.toLocaleString("en-US")} ₪
          </p>
          <p className="mt-1 text-[11px] font-bold text-slate-600">
            بمتوسط عمولة {settings.avgCommissionPct}% وتحويل {settings.conversionRatePct}%
          </p>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-TABS SELECTOR                                                     */}
      {/* ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("products")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
              subTab === "products"
                ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ShoppingBag className="size-4" />
            <span>إدارة المنتجات والعروض ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("tracking")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
              subTab === "tracking"
                ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Link2 className="size-4" />
            <span>حسابات العمولة والكوبونات (Affiliate IDs)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("display")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
              subTab === "display"
                ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Settings2 className="size-4" />
            <span>إعدادات الظهور وعنوان القسم</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={exportPerformanceCsv}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-slate-700 hover:border-[#EAB308]"
          >
            <Download className="size-3.5" />
            <span>تصدير CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleResetAllStats()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="size-3.5" />
            <span>تصفير النقرات</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SUB-TAB 1: PRODUCTS CATALOG & SMART URL IMPORTER                      */}
      {/* ===================================================================== */}
      {subTab === "products" ? (
        <SectionCard
          title="كتالوج عروض شي إن (SHEIN) وعلي إكسبريس (AliExpress)"
          subtitle="استورد أي منتج برابطه مباشرة أو أضفه يدوياً — يُدمج معرّف عمولتك وكود الخصم تلقائياً في زر الشراء"
          icon={<ShoppingBag className="size-5" />}
          actions={
            <button
              type="button"
              onClick={openNewProductModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] shadow-2xs hover:bg-[#EAB308]"
            >
              <Plus className="size-4" />
              <span>إضافة منتج يدوياً</span>
            </button>
          }
        >
          {/* Smart 1-Click URL Importer Bar */}
          <div className="mb-4 rounded-2xl border-2 border-dashed border-[#EAB308] bg-[#FEF9C3]/25 p-3.5">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-[#0F172A]">
              <Sparkles className="size-4 text-[#EAB308]" />
              <span>إضافة سريعة بالرابط (الصق رابط منتج أو رابط عمولة من SHEIN أو AliExpress):</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                dir="ltr"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSmartImport();
                  }
                }}
                placeholder="https://ar.shein.com/... أو https://s.click.aliexpress.com/e/..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs text-[#0F172A] focus:border-[#EAB308] focus:outline-none"
              />
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleSmartImport()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-black text-[#FACC15] transition hover:bg-slate-800 disabled:opacity-60"
              >
                {importing ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    <span>جاري سحب المنتج...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" />
                    <span>جلب بيانات المنتج تلقائياً</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Inline Product Editor Form */}
          {editorOpen ? (
            <div className="mb-5 rounded-2xl border-2 border-[#FACC15] bg-[#F8FAFC] p-4 sm:p-5">
              <div className="mb-3.5 flex items-center justify-between border-b border-slate-200 pb-2.5">
                <h4 className="text-sm font-black text-[#0F172A]">
                  {editingId ? "تعديل بيانات العرض / المنتج" : "إضافة عرض تسويقي جديد"}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-xl p-1 text-slate-500 hover:bg-slate-200"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    المتجر / المنصة
                  </label>
                  <select
                    value={draft.platform}
                    onChange={(e) =>
                      setDraft({ ...draft, platform: e.target.value as AffiliatePlatform })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black"
                  >
                    <option value="shein">شي إن (SHEIN)</option>
                    <option value="aliexpress">علي إكسبريس (AliExpress)</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    التصنيف
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as AffiliateCategory })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold"
                  >
                    {(Object.entries(AFFILIATE_CATEGORY_LABELS) as [AffiliateCategory, string][]).map(
                      ([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    اسم المنتج بالعربية *
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="مثال: سماعات بلوتوث لاسلكية عازلة للضوضاء..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold"
                  />
                </div>

                <div className="md:col-span-7">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    وصف ترويجي قصير (اختياري)
                  </label>
                  <input
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                    placeholder="مثال: شحن مجاني للبلاد خلال 10 أيام · تقييم 4.9 نجوم"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold"
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    صورة المنتج (رابط أو رفع مباشر)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      dir="ltr"
                      value={draft.imageUrl}
                      onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value.trim() })}
                      placeholder="https://..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold hover:border-[#EAB308]">
                      <Upload className="size-3.5 text-[#EAB308]" />
                      <span>{uploadingImg ? "..." : "رفع"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setUploadingImg(true);
                          try {
                            const up = await uploadImageAsset(f, "staff");
                            setDraft((prev) => ({ ...prev, imageUrl: up.url }));
                          } finally {
                            setUploadingImg(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    سعر العرض الحالي (₪) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    dir="ltr"
                    value={draft.priceIls}
                    onChange={(e) => setDraft({ ...draft, priceIls: Number(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-black"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    السعر قبل الخصم (₪)
                  </label>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={draft.oldPriceIls}
                    onChange={(e) =>
                      setDraft({ ...draft, oldPriceIls: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    كود كوبون خاص (اختياري)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={draft.couponCode}
                    onChange={(e) =>
                      setDraft({ ...draft, couponCode: e.target.value.toUpperCase().trim() })
                    }
                    placeholder={
                      draft.platform === "shein"
                        ? settings.sheinGlobalCoupon || "RAHAT15"
                        : settings.aliGlobalCoupon || "ALI10"
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    شارة البطاقة (اختياري)
                  </label>
                  <input
                    type="text"
                    value={draft.badgeText}
                    onChange={(e) => setDraft({ ...draft, badgeText: e.target.value })}
                    placeholder="شحن مجاني / الأكثر طلباً"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    رابط صفحة المنتج الأصلي *
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draft.originalUrl}
                    onChange={(e) => setDraft({ ...draft, originalUrl: e.target.value.trim() })}
                    placeholder="https://www.aliexpress.com/item/..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="md:col-span-6">
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    رابط عمولة مختصر جاهز (اختياري — مثل s.click.aliexpress.com أو shein.top)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draft.customAffiliateUrl}
                    onChange={(e) =>
                      setDraft({ ...draft, customAffiliateUrl: e.target.value.trim() })
                    }
                    placeholder="يُولَّد تلقائياً من معرّف عمولتك إن تُرك فارغاً"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                <span className="font-extrabold text-slate-600">معاينة رابط الربح النهائي: </span>
                <code dir="ltr" className="break-all font-mono font-bold text-emerald-700">
                  {buildTrackedAffiliateUrl(draft, settings)}
                </code>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  <ToggleSwitch
                    checked={draft.featuredOnHome}
                    onChange={(next) => setDraft({ ...draft, featuredOnHome: next })}
                    label="تثبيت في شريط الرئيسية"
                    size="sm"
                  />
                  <ToggleSwitch
                    checked={draft.isHotDeal}
                    onChange={(next) => setDraft({ ...draft, isHotDeal: next })}
                    label="شارة عرض ناري 🔥"
                    size="sm"
                  />
                  <ToggleSwitch
                    checked={draft.enabled}
                    onChange={(next) => setDraft({ ...draft, enabled: next })}
                    label="المنتج مفعّل"
                    size="sm"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveProduct}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A] shadow-2xs hover:bg-[#EAB308]"
                  >
                    <Save className="size-3.5" />
                    <span>{editingId ? "حفظ تعديلات المنتج" : "إضافة المنتج للقائمة"}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Filter & Search Bar */}
          <div className="mb-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في المنتجات..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "الكل"],
                  ["shein", "SHEIN شي إن"],
                  ["aliexpress", "AliExpress علي إكسبريس"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setPlatformFilter(k)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    platformFilter === k
                      ? "bg-[#0F172A] text-[#FACC15]"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Products List */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredProducts.map((p) => {
              const meta = AFFILIATE_PLATFORM_META[p.platform];
              const disc = calcDiscountPct(p.priceIls, p.oldPriceIls);
              const trackedUrl = buildTrackedAffiliateUrl(p, settings);

              return (
                <div
                  key={p.id}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                    p.enabled
                      ? "border-slate-200 bg-white hover:border-[#EAB308]"
                      : "border-slate-200 bg-slate-50 opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.title}
                        className="size-20 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
                        <ShoppingBag className="size-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-black"
                          style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                        >
                          {p.platform === "shein" ? "SHEIN" : "AliExpress"}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {AFFILIATE_CATEGORY_LABELS[p.category]}
                        </span>
                        {disc > 0 ? (
                          <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-black text-rose-700">
                            -{disc}%
                          </span>
                        ) : null}
                        {p.isHotDeal ? (
                          <Flame className="size-3.5 text-amber-500" />
                        ) : null}
                      </div>

                      <h4 className="mt-1 line-clamp-2 text-xs font-black text-[#0F172A] sm:text-sm">
                        {p.title}
                      </h4>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-black text-[#0F172A]">{p.priceIls} ₪</span>
                        {p.oldPriceIls > p.priceIls ? (
                          <span className="text-[11px] font-bold text-slate-400 line-through">
                            {p.oldPriceIls} ₪
                          </span>
                        ) : null}
                        <span className="text-[11px] font-extrabold text-emerald-700">
                          👆 {p.clicks} نقرة · 🏷️ {p.couponCopies} نسخ كود
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-3">
                      <ToggleSwitch
                        checked={p.enabled}
                        onChange={(next) =>
                          onChange({
                            ...store,
                            products: products.map((x) =>
                              x.id === p.id ? { ...x, enabled: next } : x,
                            ),
                          })
                        }
                        label="مفعّل"
                        size="sm"
                      />
                      <ToggleSwitch
                        checked={p.featuredOnHome}
                        onChange={(next) =>
                          onChange({
                            ...store,
                            products: products.map((x) =>
                              x.id === p.id ? { ...x, featuredOnHome: next } : x,
                            ),
                          })
                        }
                        label="بالرئيسية"
                        size="sm"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={trackedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="اختبار رابط العمولة"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#EAB308]"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => openEditProductModal(p)}
                        title="تعديل"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#EAB308]"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...store,
                            products: products.filter((x) => x.id !== p.id),
                          })
                        }
                        title="حذف"
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      ) : null}

      {/* ===================================================================== */}
      {/* SUB-TAB 2: AFFILIATE TRACKING IDS, COUPONS & LINK GENERATOR           */}
      {/* ===================================================================== */}
      {subTab === "tracking" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* AliExpress Portals Card */}
          <SectionCard
            title="ربط عمولة علي إكسبريس (AliExpress Portals)"
            subtitle="أدخل Tracking ID الخاص بك من portals.aliexpress.com ليُدمج تلقائياً في جميع روابط علي إكسبريس"
            icon={<Tag className="size-5" />}
          >
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  معرّف التتبع (AliExpress Tracking ID)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.aliTrackingId}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, aliTrackingId: e.target.value.trim() },
                    })
                  }
                  placeholder="مثال: rahatpost أو default"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  كود خصم علي إكسبريس العام للزوار (اختياري)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.aliGlobalCoupon}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: {
                        ...settings,
                        aliGlobalCoupon: e.target.value.toUpperCase().trim(),
                      },
                    })
                  }
                  placeholder="مثال: AEIL10"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  بادئة رابط تحويل Deep-Link مخصصة (اختياري للشبكات الوسيطة مثل Admitad)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={settings.aliDeepLinkPrefix}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, aliDeepLinkPrefix: e.target.value.trim() },
                    })
                  }
                  placeholder="اتركه فارغاً لاستخدام Tracking ID المباشر"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs"
                />
              </div>
            </div>
          </SectionCard>

          {/* SHEIN Affiliate Card */}
          <SectionCard
            title="ربط عمولة وكوبونات شي إن (SHEIN Affiliate)"
            subtitle="أدخل معرّف الإحالة الخاص بك وكود الخصم ليتم نسخه تلقائياً لهاتف الزائر عند الضغط على الشراء"
            icon={<Sparkles className="size-5" />}
          >
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  معرّف مسوّق شي إن (SHEIN Affiliate ID / Tag)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.sheinAffiliateId}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, sheinAffiliateId: e.target.value.trim() },
                    })
                  }
                  placeholder="مثال: rahatpost_kol أو رقم المعرّف"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-black"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  كود خصم شي إن العام (يُنسخ تلقائياً للزائر عند التسوق)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.sheinGlobalCoupon}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: {
                        ...settings,
                        sheinGlobalCoupon: e.target.value.toUpperCase().trim(),
                      },
                    })
                  }
                  placeholder="مثال: RAHAT15"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  بادئة رابط إحالة SHEIN مخصصة (اختياري)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={settings.sheinDeepLinkPrefix}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, sheinDeepLinkPrefix: e.target.value.trim() },
                    })
                  }
                  placeholder="اتركه فارغاً لاستخدام معرّف الإحالة المباشر"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-xs"
                />
              </div>
            </div>
          </SectionCard>

          {/* Instant Affiliate Link Tester */}
          <SectionCard
            title="فاحص ومولّد روابط العمولة الفوري"
            subtitle="اختبر أي رابط منتج للتأكد من دمج كود عمولتك فيه قبل نشره أو مشاركته على واتساب وتليجرام"
            icon={<Link2 className="size-5" />}
            className="lg:col-span-2"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-6">
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  رابط المنتج الخام للتجربة:
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={testRawUrl}
                  onChange={(e) => setTestRawUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
                />
              </div>
              <div className="md:col-span-6">
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  رابط الربح المتولد تلقائياً:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={previewTrackedTestUrl}
                    className="flex-1 rounded-xl border border-emerald-300 bg-emerald-50/50 px-3 py-2 font-mono text-xs font-bold text-emerald-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(previewTrackedTestUrl);
                      setCopiedTestLink(true);
                      setTimeout(() => setCopiedTestLink(false), 2000);
                      onNotify("تم نسخ رابط العمولة");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-black text-[#FACC15]"
                  >
                    {copiedTestLink ? <Check className="size-4" /> : <Copy className="size-4" />}
                    <span>نسخ</span>
                  </button>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* SUB-TAB 3: DISPLAY, TITLES & COMMISSION CALCULATOR SETTINGS           */}
      {/* ===================================================================== */}
      {subTab === "display" ? (
        <SectionCard
          title="إعدادات الظهور والعناوين ومعادلة احتساب الأرباح"
          subtitle="تحكم بمكان ظهور القسم بعد تشغيله، وأسماء العناوين في القائمة والرئيسية"
          icon={<Settings2 className="size-5" />}
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-black text-[#0F172A]">
                مواضع الظهور (تعمل فقط عندما يكون المفتاح الرئيسي للقسم مُشغّلاً):
              </p>
              <ToggleSwitch
                checked={settings.showOnHome}
                onChange={(next) =>
                  onChange({ ...store, settings: { ...settings, showOnHome: next } })
                }
                label="إظهار شريط العروض المختارة في الصفحة الرئيسية"
                size="sm"
              />
              <ToggleSwitch
                checked={settings.showInNavbar}
                onChange={(next) =>
                  onChange({ ...store, settings: { ...settings, showInNavbar: next } })
                }
                label="إظهار رابط القسم في القائمة العلوية والفوتر"
                size="sm"
              />
              <ToggleSwitch
                checked={settings.showFloatingCouponBanner}
                onChange={(next) =>
                  onChange({
                    ...store,
                    settings: { ...settings, showFloatingCouponBanner: next },
                  })
                }
                label="إظهار بطاقات نسخ الكوبون أعلى صفحة العروض"
                size="sm"
              />
              <ToggleSwitch
                checked={settings.showDisclosure}
                onChange={(next) =>
                  onChange({ ...store, settings: { ...settings, showDisclosure: next } })
                }
                label="إظهار سطر الإفصاح التسويقي أسفل صفحة العروض"
                size="sm"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  اسم الرابط في القائمة العلوية (مختصر)
                </label>
                <input
                  type="text"
                  value={settings.navLabel}
                  onChange={(e) =>
                    onChange({ ...store, settings: { ...settings, navLabel: e.target.value } })
                  }
                  placeholder="عروض وتسوق"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  عنوان القسم في الرئيسية وصفحة العروض
                </label>
                <input
                  type="text"
                  value={settings.sectionTitle}
                  onChange={(e) =>
                    onChange({ ...store, settings: { ...settings, sectionTitle: e.target.value } })
                  }
                  placeholder="عروض وتسوق — شي إن وعلي إكسبريس"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  الوصف الفرعي تحت العنوان
                </label>
                <input
                  type="text"
                  value={settings.sectionSubtitle}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, sectionSubtitle: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-3 md:col-span-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  متوسط نسبة العمولة (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={50}
                  dir="ltr"
                  value={settings.avgCommissionPct}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, avgCommissionPct: Number(e.target.value) || 8.5 },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  متوسط سلة الشراء (₪)
                </label>
                <input
                  type="number"
                  min={10}
                  dir="ltr"
                  value={settings.avgOrderValueIls}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, avgOrderValueIls: Number(e.target.value) || 145 },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  نسبة التحويل المتوقعة من النقرات (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={50}
                  dir="ltr"
                  value={settings.conversionRatePct}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, conversionRatePct: Number(e.target.value) || 4.2 },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                />
              </div>
            </div>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
