import { useEffect, useMemo } from "react";
import type { LocalBannerAd, WebAdPlacement } from "@/components/admin/types";
import { InlineMobileAdSlot } from "@/components/InlineMobileAdSlot";
import { tr } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";
import { getPlatformUnits, isNativeApp, notifyArticleOpened } from "@/services/admobService";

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
 * Unified In-Article Ads Component (`داخل الخبر`) for BOTH Mobile Apps (iOS & Android) AND Website:
 * - Triggers `notifyArticleOpened(articleSlug)` (native AdMob Interstitial + fresh In-Article AdMob unit)
 * - Mounts real inline scrolling `<InlineMobileAdSlot />` at `mid` (Medium Rectangle) and `bottom` (Adaptive Banner)
 * - Renders any configured `article_inline` Local Sponsor Banner and Web `<AdSlots placement="article" />`
 */
export function ArticleAdsSlot({
  articleSlug,
  position,
}: {
  articleSlug: string;
  position: "mid" | "bottom" | "para";
}) {
  useEffect(() => {
    if (position !== "mid" || !articleSlug) return;
    void notifyArticleOpened(articleSlug);
  }, [articleSlug, position]);

  const native = typeof window !== "undefined" && isNativeApp();
  const units = native ? getPlatformUnits() : null;

  if (position === "mid" || position === "para") {
    return (
      <div className="my-4 empty:my-0 empty:hidden">
        {position === "mid" ? <LocalBannerSlot placement="article_inline" /> : null}
        <InlineMobileAdSlot
          slotKey={`art-${position}-${articleSlug}`}
          adUnitId={units?.inArticleId}
          format={position === "mid" ? "medium_rectangle" : "banner"}
          webPlacement="article"
        />
      </div>
    );
  }

  return (
    <div className="my-3 empty:my-0 empty:hidden">
      <InlineMobileAdSlot
        slotKey={`art-bot-${articleSlug}`}
        adUnitId={units?.bannerId}
        format="banner"
        webPlacement="article"
      />
    </div>
  );
}
