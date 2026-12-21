import { Link } from "@tanstack/react-router";
import { ChevronLeft, Copy, ExternalLink, Flame, ShoppingBag, Sparkles, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { getPublicAffiliateStore, trackAffiliateEvent } from "@/lib/affiliate/api";
import {
  AFFILIATE_PLATFORM_META,
  buildTrackedAffiliateUrl,
  calcDiscountPct,
  parseAffiliateQuickLinkFlag,
  type AffiliateProduct,
  type AffiliateStoreConfig,
} from "@/lib/affiliate/types";
import { tr, trv } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";

export function openAffiliateExternalUrl(url: string): void {
  if (typeof window === "undefined") return;
  const win = window as Window & {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        Browser?: { open: (opts: { url: string }) => Promise<void> };
      };
    };
  };
  if (win.Capacitor?.isNativePlatform?.() && win.Capacitor.Plugins?.Browser?.open) {
    void win.Capacitor.Plugins.Browser.open({ url }).catch(() => {
      window.open(url, "_blank", "noopener,noreferrer");
    });
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/**
 * Homepage Curated Affiliate Deals Section (`عروض وتسوق — شي إن وعلي إكسبريس`).
 * Strictly returns `null` (0px, completely hidden) whenever `affcfg` is disabled (`on:0` — the default!).
 */
export function AffiliateHomeSection() {
  const st = useSiteSettings();
  const flag = parseAffiliateQuickLinkFlag(st.quickLinks);
  const [store, setStore] = useState<AffiliateStoreConfig | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!flag.enabled || !flag.showOnHome) {
      setStore(null);
      return;
    }
    let active = true;
    void getPublicAffiliateStore({ data: { preview: false } })
      .then((res) => {
        if (active && res.enabled) {
          setStore(res.store);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [flag.enabled, flag.showOnHome]);

  if (!flag.enabled || !flag.showOnHome || !store || !store.settings.enabled) {
    return null;
  }

  const featured = store.products
    .filter((p) => p.enabled && p.featuredOnHome)
    .slice(0, 6);

  if (featured.length === 0) return null;

  const handleBuy = (prod: AffiliateProduct) => {
    const activeCoupon =
      prod.couponCode ||
      (prod.platform === "shein"
        ? store.settings.sheinGlobalCoupon
        : store.settings.aliGlobalCoupon);

    if (activeCoupon && typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(activeCoupon).catch(() => {});
      setCopiedId(prod.id);
      setTimeout(() => setCopiedId((cur) => (cur === prod.id ? null : cur)), 2500);
      void trackAffiliateEvent({ data: { productId: prod.id, event: "coupon" } }).catch(() => {});
    }

    void trackAffiliateEvent({ data: { productId: prod.id, event: "click" } }).catch(() => {});
    const targetUrl = buildTrackedAffiliateUrl(prod, store.settings);
    openAffiliateExternalUrl(targetUrl);
  };

  return (
    <section aria-label={trv(store.settings.sectionTitle)} className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-xl bg-primary text-ink shadow-2xs">
            <ShoppingBag className="size-4.5" aria-hidden />
          </span>
          <div>
            <Link
              to="/deals"
              className="text-lg font-extrabold tracking-tight text-ink transition hover:text-primary-ink sm:text-xl"
            >
              {trv(store.settings.sectionTitle)}
            </Link>
          </div>
        </div>
        <Link to="/deals" className="see-all">
          {tr("كل العروض")}
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      </div>

      {/* Horizontal / Responsive Grid of Featured Deals */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {featured.map((prod) => {
          const meta = AFFILIATE_PLATFORM_META[prod.platform];
          const discount = calcDiscountPct(prod.priceIls, prod.oldPriceIls);
          const coupon =
            prod.couponCode ||
            (prod.platform === "shein"
              ? store.settings.sheinGlobalCoupon
              : store.settings.aliGlobalCoupon);

          return (
            <div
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
                      <Sparkles className="size-8" />
                    </div>
                  )}

                  <span
                    className="absolute top-2 right-2 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold shadow-sm"
                    style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
                  >
                    {prod.platform === "shein" ? "SHEIN" : "AliExpress"}
                  </span>

                  {discount > 0 ? (
                    <span className="absolute top-2 left-2 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white shadow-sm">
                      -{discount}%
                    </span>
                  ) : prod.isHotDeal ? (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-sm">
                      <Flame className="size-3" />
                      {tr("ناري")}
                    </span>
                  ) : null}
                </div>

                <div className="p-3">
                  <h3 className="line-clamp-2 text-xs font-extrabold leading-snug text-ink sm:text-sm">
                    {trv(prod.title)}
                  </h3>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-base font-black text-ink sm:text-lg">
                      {prod.priceIls} ₪
                    </span>
                    {prod.oldPriceIls > prod.priceIls ? (
                      <span className="text-xs font-bold text-muted line-through">
                        {prod.oldPriceIls} ₪
                      </span>
                    ) : null}
                  </div>

                  {coupon ? (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-dashed border-primary-deep bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold text-ink">
                      <Tag className="size-3" />
                      <span>كود: {coupon}</span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="px-3 pb-3">
                <button
                  type="button"
                  onClick={() => handleBuy(prod)}
                  className="btn w-full justify-center gap-1.5 py-2 text-xs font-extrabold"
                >
                  {copiedId === prod.id ? (
                    <>
                      <Copy className="size-3.5" />
                      <span>{tr("تم نسخ الكود · جاري الفتح")}</span>
                    </>
                  ) : (
                    <>
                      <span>{coupon ? tr("نسخ الكود والتسوق") : tr("اطلب العرض الآن")}</span>
                      <ExternalLink className="size-3.5" aria-hidden />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
