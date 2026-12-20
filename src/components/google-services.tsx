import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useSiteSettings } from "@/lib/site-settings/context";
import type { AdPlacement } from "@/lib/site-settings/types";
import { tr } from "@/lib/i18n/core";

/** Pages that never get ads or third-party tracking. */
export const NO_THIRD_PARTY = /^\/(admin|login|app-auth|my-)/;

/** Known mobile AdMob unit IDs that must never render as Web AdSense <ins> blocks. */
const MOBILE_ADMOB_UNIT_IDS = new Set([
  "8546954170",
  "5439951244",
  "6123987410",
  "7291846321",
  "6300978111",
]);

function usePublicPage() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return !NO_THIRD_PARTY.test(path);
}

/**
 * GA4 / GTM / AdSense loaders.
 */
export function GoogleServices() {
  const { google: g } = useSiteSettings();
  const isPublic = usePublicPage();
  if (!isPublic) return null;
  const adsense = Boolean(g.adsensePub && (g.adsenseEnabled || g.autoAds));
  return (
    <>
      {g.gaEnabled && g.gaId ? (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${g.gaId}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(g.gaId)});`,
            }}
          />
        </>
      ) : null}
      {g.gtmId ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(g.gtmId)});`,
          }}
        />
      ) : null}
      {adsense ? (
        <script
          async
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${g.adsensePub}`}
        />
      ) : null}
    </>
  );
}

/** Manual AdSense units configured for one placement — collapses cleanly to 0px if unfilled! */
export function AdSlots({ placement }: { placement: AdPlacement }) {
  const { google: g } = useSiteSettings();
  const isPublic = usePublicPage();
  if (!isPublic || !g.adsenseEnabled || !g.adsensePub) return null;
  // Skip inside native Capacitor WebView (AdMob handles native app ads!) and skip mobile AdMob unit IDs
  if (typeof window !== "undefined") {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return null;
  }
  const slots = g.slots.filter(
    (s) => s.placement === placement && s.slot && !MOBILE_ADMOB_UNIT_IDS.has(String(s.slot).trim()),
  );
  if (!slots.length) return null;
  return (
    <>
      {slots.map((s) => (
        <AdUnit key={s.id} client={g.adsensePub} slot={s.slot} />
      ))}
    </>
  );
}

function AdUnit({ client, slot }: { client: string; slot: string }) {
  const insRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);
  const [status, setStatus] = useState<"pending" | "filled" | "unfilled">("pending");

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;

    const mo = new MutationObserver(() => {
      const adSt = el.getAttribute("data-ad-status");
      if (adSt === "filled") {
        setStatus("filled");
      } else if (adSt === "unfilled") {
        setStatus("unfilled");
      }
    });

    mo.observe(el, { attributes: true, attributeFilter: ["data-ad-status"] });

    if (!pushed.current) {
      pushed.current = true;
      try {
        ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle ||= []).push({});
      } catch {
        setStatus("unfilled");
      }
    }

    // Safety auto-collapse after 4.5s if AdSense did not mark filled (prevents blank white box!)
    const fallbackTimer = setTimeout(() => {
      const adSt = el.getAttribute("data-ad-status");
      const hasIframe = Boolean(el.querySelector("iframe"));
      if (adSt === "unfilled" || (adSt !== "filled" && !hasIframe)) {
        setStatus("unfilled");
      }
    }, 4500);

    return () => {
      mo.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, [client, slot]);

  if (status === "unfilled") return null;

  return (
    <div
      className={status === "filled" ? "overflow-hidden" : "h-0 overflow-hidden opacity-0 pointer-events-none"}
      aria-label={status === "filled" ? tr("إعلان") : undefined}
    >
      {status === "filled" ? (
        <p className="mb-1 text-xs font-semibold text-muted">{tr("إعلان")}</p>
      ) : null}
      <ins
        ref={insRef}
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
