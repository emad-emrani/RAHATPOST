import { useEffect, useId, useRef, useState } from "react";
import { tr } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";
import {
  getPlatformUnits,
  hasNativeInlineAdMobBridge,
  isNativeApp,
  normalizeAdMobUnitId,
  removeNativeInlineAdMobSlot,
  subscribeInlineAdMobSlot,
  upsertNativeInlineAdMobSlot,
} from "@/services/admobService";

const MOBILE_ONLY_UNIT_NUMS = new Set([
  "8546954170",
  "5439951244",
  "6123987410",
  "7291846321",
  "6300978111",
]);

/**
 * Renders a real inline scrolling ad slot inside the page flow (Between Homepage Sections & Inside News Articles):
 * 1. Inside iOS/Android Capacitor App with `rpInlineAdMob`: mounts a native scrolling AdMob `GADBannerView` / `AdView`
 *    at the exact slot coordinates, staying `0px` until `bannerViewDidReceiveAd` confirms ad fill!
 * 2. Inside iOS/Android WebView (before `.ipa` rebuild) or Mobile Browser: renders an auto-collapsing responsive
 *    Google `<ins class="adsbygoogle">` unit when a valid web AdSense slot is configured, collapsing to `0px` if unfilled.
 */
export function InlineMobileAdSlot({
  slotKey,
  adUnitId,
  format = "banner",
  webPlacement = "article",
  className = "",
}: {
  slotKey: string;
  adUnitId?: string;
  format?: "banner" | "medium_rectangle";
  webPlacement?: "home" | "newsList" | "article";
  className?: string;
}) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const uniqueSlotId = `${slotKey}-${reactId}`;
  const st = useSiteSettings();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedWebRef = useRef(false);

  const [mode, setMode] = useState<"checking" | "native-inline" | "web-slot" | "collapsed">(
    "checking",
  );
  const [nativeHeightPx, setNativeHeightPx] = useState<number>(0);
  const [webFilled, setWebFilled] = useState<boolean>(false);

  const matchingWebSlot = (st.google?.slots ?? []).find(
    (s) =>
      s.placement === webPlacement &&
      s.slot &&
      !MOBILE_ONLY_UNIT_NUMS.has(String(s.slot).trim()),
  );

  // 1. Detect Native Inline AdMob Bridge vs Web Slot Fallback
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (isNativeApp()) {
      const units = getPlatformUnits();
      if (!units.enabled || !units.allowAdsOnPage) {
        setMode("collapsed");
        return;
      }
      if (hasNativeInlineAdMobBridge()) {
        setMode("native-inline");
        return;
      }
    }

    if (st.google?.adsenseEnabled && st.google?.adsensePub && matchingWebSlot?.slot) {
      setMode("web-slot");
    } else {
      setMode("collapsed");
    }
  }, [matchingWebSlot?.slot, st.google?.adsenseEnabled, st.google?.adsensePub]);

  // 2. Drive Native Scrolling Inline AdMob `GADBannerView` / `AdView` (`mode === "native-inline"`)
  useEffect(() => {
    if (mode !== "native-inline") return;
    const units = getPlatformUnits();
    const resolvedUnit = normalizeAdMobUnitId(
      adUnitId || (format === "medium_rectangle" ? units.inArticleId : units.bannerId),
      "banner",
    );

    const unsub = subscribeInlineAdMobSlot(uniqueSlotId, (ev) => {
      if (ev.loaded && ev.height && ev.height > 20) {
        setNativeHeightPx(Math.round(ev.height));
      } else if (!ev.loaded) {
        setNativeHeightPx(0);
      }
    });

    const syncCoords = () => {
      const el = hostRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const scrollX = window.scrollX || document.documentElement.scrollLeft || 0;
      const containerW = Math.max(
        300,
        Math.min(window.innerWidth - 24, Math.round(rect.width || window.innerWidth - 32)),
      );
      upsertNativeInlineAdMobSlot({
        slotId: uniqueSlotId,
        adUnitId: resolvedUnit,
        format,
        docX: rect.left + scrollX + Math.max(0, (rect.width - containerW) / 2),
        docY: rect.top + scrollY + (nativeHeightPx > 0 ? 18 : 0),
        width: containerW,
        isTesting: units.isTesting,
      });
    };

    syncCoords();
    const t1 = setTimeout(syncCoords, 350);
    const t2 = setTimeout(syncCoords, 1200);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      ro = new ResizeObserver(() => syncCoords());
      ro.observe(document.body);
    }
    window.addEventListener("resize", syncCoords, { passive: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      ro?.disconnect();
      window.removeEventListener("resize", syncCoords);
      unsub();
      removeNativeInlineAdMobSlot(uniqueSlotId);
    };
  }, [adUnitId, format, mode, nativeHeightPx, uniqueSlotId]);

  // 3. Drive Auto-Collapsing Web / WebView `<ins class="adsbygoogle">` (`mode === "web-slot"`)
  useEffect(() => {
    if (mode !== "web-slot" || !insRef.current || !matchingWebSlot?.slot) return;
    const el = insRef.current;

    const mo = new MutationObserver(() => {
      const adSt = el.getAttribute("data-ad-status");
      if (adSt === "filled") setWebFilled(true);
      else if (adSt === "unfilled") setMode("collapsed");
    });
    mo.observe(el, { attributes: true, attributeFilter: ["data-ad-status"] });

    if (!pushedWebRef.current) {
      pushedWebRef.current = true;
      try {
        ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle ||= []).push({});
      } catch {
        setMode("collapsed");
      }
    }

    const collapseTimer = setTimeout(() => {
      const adSt = el.getAttribute("data-ad-status");
      const hasIframe = Boolean(el.querySelector("iframe"));
      if (adSt === "unfilled" || (adSt !== "filled" && !hasIframe)) {
        setMode("collapsed");
      }
    }, 4500);

    return () => {
      mo.disconnect();
      clearTimeout(collapseTimer);
    };
  }, [matchingWebSlot?.slot, mode]);

  if (mode === "collapsed" || mode === "checking") {
    return null;
  }

  if (mode === "native-inline") {
    return (
      <div
        ref={hostRef}
        aria-label={nativeHeightPx > 0 ? tr("إعلان") : undefined}
        className={
          nativeHeightPx > 0
            ? `my-3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 px-2 pt-1 pb-2 ${className}`.trim()
            : "m-0 h-0 w-full overflow-hidden p-0"
        }
      >
        {nativeHeightPx > 0 ? (
          <>
            <p className="mb-1 text-center text-[10px] font-bold text-slate-400">{tr("إعلان")}</p>
            <div style={{ height: `${nativeHeightPx}px`, width: "100%" }} />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={
        webFilled
          ? `my-3 overflow-hidden rounded-2xl border border-line bg-paper p-2 ${className}`.trim()
          : "h-0 overflow-hidden opacity-0 pointer-events-none"
      }
      aria-label={webFilled ? tr("إعلان") : undefined}
    >
      {webFilled ? (
        <p className="mb-1 text-[10px] font-bold text-muted">{tr("إعلان")}</p>
      ) : null}
      <ins
        ref={insRef}
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={st.google.adsensePub}
        data-ad-slot={matchingWebSlot?.slot}
        data-ad-format={format === "medium_rectangle" ? "fluid" : "auto"}
        data-full-width-responsive="true"
      />
    </div>
  );
}
