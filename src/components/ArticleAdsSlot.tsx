import { useEffect, useMemo } from "react";
import { AdSlots } from "@/components/google-services";
import { useSiteSettings } from "@/lib/site-settings/context";
import { tr } from "@/lib/i18n/core";
import type { LocalBannerAd, WebAdPlacement } from "@/components/admin/types";
import { notifyArticleOpened } from "@/services/admobService";

function decodeBase64UrlJson<T>(b64u: string): T | null {
  try {
    const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
    const bin = typeof atob === "function" ? atob(b64 + pad) : "";
    if (!bin) return null;
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

/**
 * Renders admin-configured Local Sponsor Banners (`localBanners`) on both Website & Mobile Apps.
 * Collapses cleanly to 0px when no active banner is configured for `placement` — zero empty white boxes!
 */
export function LocalBannerSlot({
  placement,
  className = "",
}: {
  placement: WebAdPlacement;
  className?: string;
}) {
  const st = useSiteSettings();

  const matching = useMemo(() => {
    const item = (st.quickLinks ?? []).find((q) => q.id === "locbancfg");
    if (!item?.subtitle) return [];
    const list = decodeBase64UrlJson<LocalBannerAd[]>(item.subtitle);
    if (!Array.isArray(list)) return [];
    const nowIso = new Date().toISOString().slice(0, 10);
    return list.filter((b) => {
      if (!b || !b.enabled || b.placement !== placement || !b.imageUrl) return false;
      if (b.expiresAt && b.expiresAt < nowIso) return false;
      return true;
    });
  }, [placement, st.quickLinks]);

  if (matching.length === 0) return null;

  return (
    <div className={`space-y-3 ${className}`.trim()}>
      {matching.map((ban) => {
        const external = /^https?:\/\//i.test(ban.targetUrl);
        return (
          <div
            key={ban.id}
            className="overflow-hidden rounded-2xl border border-line bg-paper p-2.5 shadow-2xs"
          >
            <div className="mb-1.5 flex items-center justify-between px-1 text-[10px] font-extrabold text-muted">
              <span>{tr("إعلان")}</span>
              <span className="truncate">{ban.title}</span>
            </div>
            <a
              href={ban.targetUrl || "/directory"}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer sponsored" : "sponsored"}
              className="block overflow-hidden rounded-xl"
            >
              <img
                src={ban.imageUrl}
                alt={ban.title}
                loading="lazy"
                decoding="async"
                className="max-h-56 w-full rounded-xl object-cover transition duration-300 hover:scale-[1.01]"
              />
            </a>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Unified In-Article Ads Component (`داخل الأخبار`) for BOTH Website (`rahatpost.com`) AND Mobile Apps (Android & iOS):
 * - On Mobile Apps: triggers `notifyArticleOpened(articleSlug)` to activate/refresh the in-article AdMob Banner
 *   AND display the preloaded Popup AdMob Interstitial (`إعلان AdMob منبثق داخل الأخبار`) when enabled.
 * - On Website: renders Google AdSense `<AdSlots placement="article" />` (auto-collapsing if unfilled).
 * - On Both: renders any active `article_inline` Local Sponsor Banner.
 */
export function ArticleAdsSlot({
  articleSlug,
  position,
}: {
  articleSlug: string;
  position: "mid" | "bottom";
}) {
  useEffect(() => {
    if (position !== "mid" || !articleSlug) return;
    void notifyArticleOpened(articleSlug);
  }, [articleSlug, position]);

  if (position === "mid") {
    return (
      <div className="my-4 empty:my-0 empty:hidden">
        <LocalBannerSlot placement="article_inline" />
        <AdSlots placement="article" />
      </div>
    );
  }

  return (
    <div className="my-3 empty:my-0 empty:hidden">
      <AdSlots placement="article" />
    </div>
  );
}
