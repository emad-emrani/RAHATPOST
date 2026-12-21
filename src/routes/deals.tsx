import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Lock,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { useMemo, useState } from "react";
import { openAffiliateExternalUrl } from "@/components/AffiliateHomeSection";
import { Shell } from "@/components/shell";
import { getPublicAffiliateStore, trackAffiliateEvent } from "@/lib/affiliate/api";
import {
  AFFILIATE_CATEGORY_LABELS,
  AFFILIATE_PLATFORM_META,
  buildTrackedAffiliateUrl,
  calcDiscountPct,
  type AffiliateCategory,
  type AffiliatePlatform,
  type AffiliateProduct,
} from "@/lib/affiliate/types";
import { tr, trv } from "@/lib/i18n/core";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/deals")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { preview?: string; platform?: string; cat?: string } => ({
    preview: search.preview === "1" || search.preview === 1 ? "1" : undefined,
    platform:
      search.platform === "shein" || search.platform === "aliexpress"
        ? search.platform
        : undefined,
    cat: typeof search.cat === "string" ? search.cat : undefined,
  }),
  loaderDeps: ({ search }) => ({ preview: search.preview === "1" }),
  loader: async ({ deps }) => {
    return getPublicAffiliateStore({ data: { preview: deps.preview } });
  },
  head: ({ loaderData }) => {
    const active = Boolean(loaderData?.enabled);
    const title = loaderData?.store?.settings?.sectionTitle || "عروض وتسوق — شي إن وعلي إكسبريس";
    return seo({
      title: active
        ? tr("{0} · رهط بوست", title)
        : tr("قسم العروض والتسوق · رهط بوست"),
      description: tr(
        "أقوى عروض وتخفيضات شي إن (SHEIN) وعلي إكسبريس (AliExpress) المختارة مع أكواد خصم فعّالة وتوصيل للبلاد عبر رهط بوست.",
      ),
      path: "/deals",
      robots: active ? "index" : "noindex",
    });
  },
  component: DealsStorefrontPage,
});

function DealsStorefrontPage() {
  const { enabled, isPreview, store } = Route.useLoaderData();
  const searchParams = Route.useSearch();

  const [platformFilter, setPlatformFilter] = useState<"all" | AffiliatePlatform>(
    searchParams.platform === "shein" || searchParams.platform === "aliexpress"
      ? searchParams.platform
      : "all",
  );
  const [catFilter, setCatFilter] = useState<"all" | AffiliateCategory>("all");
  const [sortBy, setSortBy] = useState<"featured" | "discount" | "price_asc">("featured");
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedProdId, setCopiedProdId] = useState<string | null>(null);

  // STRICT GATE: Completely hidden for regular visitors until turned ON in Admin Dashboard!
  if (!enabled && !isPreview) {
    return (
      <Shell>
        <div className="stamp mx-auto my-8 max-w-lg p-8 text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-primary-soft text-ink">
            <Lock className="size-7" aria-hidden />
          </div>
          <h1 className="text-xl font-extrabold text-ink">
            {tr("قسم العروض والتسوق غير مفعّل حالياً")}
          </h1>
          <p className="mt-2 text-sm font-semibold text-muted">
            {tr("يتم حالياً تجهيز أحدث العروض وأكواد الخصم، وسيتم إتاحتها قريباً.")}
          </p>
          <Link to="/" className="btn mt-5 inline-flex">
            {tr("العودة للصفحة الرئيسية")}
          </Link>
        </div>
      </Shell>
    );
  }

  const { settings, products } = store;

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.enabled) return false;
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (
        q &&
        !`${p.title} ${p.subtitle} ${p.badgeText} ${p.couponCode}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.priceIls - b.priceIls;
      if (sortBy === "discount") {
        return (
          calcDiscountPct(b.priceIls, b.oldPriceIls) -
          calcDiscountPct(a.priceIls, a.oldPriceIls)
        );
      }
      if (a.isHotDeal !== b.isHotDeal) return a.isHotDeal ? -1 : 1;
      return b.clicks - a.clicks;
    });
  }, [products, platformFilter, catFilter, query, sortBy]);

  const copyCouponOnly = (code: string, productId?: string) => {
    if (!code) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 2500);
    if (productId) {
      void trackAffiliateEvent({ data: { productId, event: "coupon" } }).catch(() => {});
    }
  };

  const handleOpenProduct = (prod: AffiliateProduct) => {
    const coupon =
      prod.couponCode ||
      (prod.platform === "shein" ? settings.sheinGlobalCoupon : settings.aliGlobalCoupon);

    if (coupon && typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(coupon).catch(() => {});
      setCopiedProdId(prod.id);
      setTimeout(() => setCopiedProdId((cur) => (cur === prod.id ? null : cur)), 2500);
      void trackAffiliateEvent({ data: { productId: prod.id, event: "coupon" } }).catch(() => {});
    }

    void trackAffiliateEvent({ data: { productId: prod.id, event: "click" } }).catch(() => {});
    const trackedUrl = buildTrackedAffiliateUrl(prod, settings);
    openAffiliateExternalUrl(trackedUrl);
  };

  return (
    <Shell wide>
      {/* Admin-Only Preview Notice when section is still hidden from the public */}
      {isPreview && !enabled ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#EAB308] bg-[#FEF9C3] px-4 py-3 text-xs font-extrabold text-[#0F172A]">
          <div className="flex items-center gap-2">
            <Eye className="size-4 shrink-0 text-[#854D0E]" />
            <span>
              وضع المعاينة الخاص بالإدارة — هذه الصفحة مخفية حالياً عن زوار الموقع والتطبيق ولن تظهر إلا بعد تشغيلها من لوحة التحكم.
            </span>
          </div>
          <Link
            to="/admin"
            className="rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-black text-[#FACC15]"
          >
            الرجوع للوحة التحكم
          </Link>
        </div>
      ) : null}

      {/* Hero Header */}
      <div className="stamp mb-5 overflow-hidden bg-gradient-to-l from-[#FEF9C3]/70 via-paper to-paper p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-extrabold text-primary">
              <ShoppingBag className="size-3.5" />
              <span>SHEIN &amp; AliExpress · عروض مختارة</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-ink sm:text-3xl">
              {trv(settings.sectionTitle)}
            </h1>
            <p className="max-w-2xl text-sm font-semibold text-muted">
              {trv(settings.sectionSubtitle)}
            </p>
          </div>

          {/* Global Promo Coupons Strip */}
          {settings.showFloatingCouponBanner &&
          (settings.sheinGlobalCoupon || settings.aliGlobalCoupon) ? (
            <div className="flex flex-wrap gap-2.5">
              {settings.sheinGlobalCoupon ? (
                <button
                  type="button"
                  onClick={() => copyCouponOnly(settings.sheinGlobalCoupon)}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-dashed border-ink bg-paper px-3.5 py-2 text-right shadow-2xs transition hover:bg-primary-soft"
                >
                  <div>
                    <p className="text-[10px] font-extrabold text-muted">كود خصم SHEIN</p>
                    <p className="font-mono text-sm font-black text-ink">
                      {settings.sheinGlobalCoupon}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-ink px-2.5 py-1 text-[11px] font-extrabold text-primary">
                    {copiedCode === settings.sheinGlobalCoupon ? (
                      <>
                        <Check className="size-3.5" />
                        <span>نُسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </span>
                </button>
              ) : null}

              {settings.aliGlobalCoupon ? (
                <button
                  type="button"
                  onClick={() => copyCouponOnly(settings.aliGlobalCoupon)}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-dashed border-rose-600 bg-paper px-3.5 py-2 text-right shadow-2xs transition hover:bg-rose-50"
                >
                  <div>
                    <p className="text-[10px] font-extrabold text-rose-700">
                      كود خصم AliExpress
                    </p>
                    <p className="font-mono text-sm font-black text-ink">
                      {settings.aliGlobalCoupon}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1 text-[11px] font-extrabold text-white">
                    {copiedCode === settings.aliGlobalCoupon ? (
                      <>
                        <Check className="size-3.5" />
                        <span>نُسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Search + Platform Filter + Sort Bar */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-line pt-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr("ابحث عن منتج، ملابس، شاحن، إلكترونيات...")}
              className="w-full rounded-2xl border border-line bg-paper py-2.5 pr-10 pl-3.5 text-xs font-bold text-ink focus:border-primary-deep focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 md:col-span-4">
            {(
              [
                ["all", "كل المتاجر"],
                ["shein", "SHEIN شي إن"],
                ["aliexpress", "AliExpress علي إكسبريس"],
              ] as const
            ).map(([key, lbl]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPlatformFilter(key)}
                className={
                  platformFilter === key
                    ? "chip chip-ink text-xs font-extrabold"
                    : "chip text-xs font-bold"
                }
              >
                {tr(lbl)}
              </button>
            ))}
          </div>

          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label={tr("ترتيب العروض")}
              className="w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-xs font-extrabold text-ink"
            >
              <option value="featured">{tr("الترتيب: العروض المميزة والنارية")}</option>
              <option value="discount">{tr("الترتيب: أعلى نسبة خصم")}</option>
              <option value="price_asc">{tr("الترتيب: السعر من الأقل للأعلى")}</option>
            </select>
          </div>
        </div>

        {/* Categories Row */}
        <div className="scroll-row -mx-2 mt-3 px-2">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            className={catFilter === "all" ? "chip chip-deep shrink-0" : "chip shrink-0"}
          >
            {tr("جميع التصنيفات")}
          </button>
          {(Object.entries(AFFILIATE_CATEGORY_LABELS) as [AffiliateCategory, string][]).map(
            ([catKey, catLbl]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => setCatFilter(catKey)}
                className={catFilter === catKey ? "chip chip-deep shrink-0" : "chip shrink-0"}
              >
                {tr(catLbl)}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div className="stamp p-10 text-center">
          <p className="text-base font-extrabold text-ink">
            {tr("لا توجد عروض مطابقة لخيارات البحث الحالية.")}
          </p>
          <button
            type="button"
            onClick={() => {
              setPlatformFilter("all");
              setCatFilter("all");
              setQuery("");
            }}
            className="btn mt-4"
          >
            {tr("عرض كافة المنتجات")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((prod) => {
            const meta = AFFILIATE_PLATFORM_META[prod.platform];
            const discount = calcDiscountPct(prod.priceIls, prod.oldPriceIls);
            const savingsIls =
              prod.oldPriceIls > prod.priceIls ? prod.oldPriceIls - prod.priceIls : 0;
            const activeCoupon =
              prod.couponCode ||
              (prod.platform === "shein"
                ? settings.sheinGlobalCoupon
                : settings.aliGlobalCoupon);

            return (
              <article
                key={prod.id}
                className="stamp group flex flex-col justify-between overflow-hidden transition hover:border-primary"
              >
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                    {prod.imageUrl ? (
                      <img
                        src={prod.imageUrl}
                        alt={trv(prod.title)}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted">
                        <Sparkles className="size-10" />
                      </div>
                    )}

                    <span
                      className="absolute top-2.5 right-2.5 rounded-full px-3 py-1 text-[11px] font-black shadow-md"
                      style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                    >
                      {meta.labelAr}
                    </span>

                    <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                      {discount > 0 ? (
                        <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-black text-white shadow-md">
                          خصم {discount}%
                        </span>
                      ) : null}
                      {prod.isHotDeal ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950 shadow-md">
                          <Flame className="size-3" />
                          <span>عرض ناري</span>
                        </span>
                      ) : null}
                    </div>

                    {prod.badgeText ? (
                      <span className="absolute right-2.5 bottom-2.5 rounded-lg bg-black/75 px-2.5 py-0.5 text-[10px] font-extrabold text-white backdrop-blur-xs">
                        {trv(prod.badgeText)}
                      </span>
                    ) : null}
                  </div>

                  <div className="p-4">
                    <span className="text-[11px] font-extrabold text-muted">
                      {tr(AFFILIATE_CATEGORY_LABELS[prod.category])}
                    </span>
                    <h2 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-ink sm:text-base">
                      {trv(prod.title)}
                    </h2>
                    {prod.subtitle ? (
                      <p className="mt-1 line-clamp-2 text-xs font-semibold text-muted">
                        {trv(prod.subtitle)}
                      </p>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-black text-ink">{prod.priceIls} ₪</span>
                        {prod.oldPriceIls > prod.priceIls ? (
                          <span className="text-xs font-bold text-muted line-through">
                            {prod.oldPriceIls} ₪
                          </span>
                        ) : null}
                      </div>
                      {savingsIls > 0 ? (
                        <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800">
                          وفّر {savingsIls} ₪
                        </span>
                      ) : null}
                    </div>

                    {activeCoupon ? (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-primary-deep bg-primary-soft/80 px-3 py-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-black text-ink">
                          <Tag className="size-3.5" />
                          <span>كوبون:</span>
                          <code className="font-mono">{activeCoupon}</code>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyCouponOnly(activeCoupon, prod.id)}
                          className="rounded-lg bg-paper px-2 py-0.5 text-[11px] font-extrabold text-ink shadow-2xs hover:bg-primary"
                        >
                          {copiedCode === activeCoupon ? "✓ نُسخ" : "نسخ"}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="border-t border-line/60 p-3.5 pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenProduct(prod)}
                    className="btn w-full justify-center gap-2 py-2.5 text-xs font-black sm:text-sm"
                  >
                    {copiedProdId === prod.id ? (
                      <>
                        <Check className="size-4" />
                        <span>{tr("تم نسخ الكود · يفتح المتجر الآن...")}</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {activeCoupon
                            ? tr("انسخ الكود وتسوق من {0}", prod.platform === "shein" ? "شي إن" : "علي إكسبريس")
                            : tr("اطلب الآن من {0}", prod.platform === "shein" ? "شي إن" : "علي إكسبريس")}
                        </span>
                        <ExternalLink className="size-4" aria-hidden />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Transparent Affiliate Disclosure Footer */}
      {settings.showDisclosure && settings.disclosureText ? (
        <p className="mt-6 rounded-2xl border border-line bg-paper p-3.5 text-center text-xs font-semibold text-muted">
          {trv(settings.disclosureText)}
        </p>
      ) : null}
    </Shell>
  );
}
