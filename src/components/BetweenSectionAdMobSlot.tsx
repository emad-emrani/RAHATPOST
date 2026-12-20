import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteSettings } from "@/lib/site-settings/context";
import type { BetweenSectionAdMobSlot as BetweenSlotConfig } from "@/components/admin/types";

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

function normSectionMatchKey(k: string): string {
  return String(k ?? "")
    .replace(/^csec~/i, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/و\s+/g, "و")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

let lastBetweenInterstitialMs = 0;

function SingleBetweenAdMobTrigger({
  slot,
  testMode,
  bannerPos,
}: {
  slot: BetweenSlotConfig;
  testMode: boolean;
  bannerPos: "bottom" | "top";
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);
  const [isNativePlatform, setIsNativePlatform] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
        Plugins?: {
          AdMob?: {
            showBanner?: (opts: Record<string, unknown>) => Promise<void>;
            prepareInterstitial?: (opts: Record<string, unknown>) => Promise<void>;
            showInterstitial?: () => Promise<void>;
          };
        };
      };
    };

    const native = Boolean(win.Capacitor?.isNativePlatform?.());
    setIsNativePlatform(native);
    if (!native) return;

    const platform = win.Capacitor?.getPlatform?.() === "ios" ? "ios" : "android";
    const platformAllowed = platform === "ios" ? slot.iosEnabled : slot.androidEnabled;
    const unitId = (platform === "ios" ? slot.iosUnitId : slot.androidUnitId)?.trim();
    const admob = win.Capacitor?.Plugins?.AdMob;

    if (!platformAllowed || !unitId || !admob || !triggerRef.current) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || firedRef.current) continue;
          firedRef.current = true;

          if (
            slot.adFormat === "interstitial_trigger" &&
            typeof admob.prepareInterstitial === "function" &&
            typeof admob.showInterstitial === "function"
          ) {
            const now = Date.now();
            if (now - lastBetweenInterstitialMs >= 180_000) {
              lastBetweenInterstitialMs = now;
              void admob
                .prepareInterstitial({ adId: unitId, isTesting: testMode })
                .then(() => admob.showInterstitial?.())
                .catch(() => {});
            }
          } else if (typeof admob.showBanner === "function") {
            void admob
              .showBanner({
                adId: unitId,
                adSize: "ADAPTIVE_BANNER",
                position: bannerPos === "top" ? "TOP_CENTER" : "BOTTOM_CENTER",
                margin: bannerPos === "bottom" ? 56 : 0,
                isTesting: testMode,
              })
              .catch(() => {});
          }
        }
      },
      { threshold: 0.25 },
    );

    io.observe(triggerRef.current);
    return () => io.disconnect();
  }, [bannerPos, slot, testMode]);

  const hasVisualCard = Boolean(slot.fallbackImageUrl || slot.fallbackTitle);

  // Zero-height sentinel when no visual sponsor card is configured — NEVER renders an empty white box!
  if (!hasVisualCard) {
    return isNativePlatform ? (
      <div ref={triggerRef} aria-hidden className="h-0 w-full overflow-hidden p-0 m-0" />
    ) : null;
  }

  return (
    <div ref={triggerRef} className="overflow-hidden rounded-2xl border border-line bg-paper p-3 shadow-2xs">
      <a
        href={slot.fallbackTargetUrl || "/directory"}
        target={slot.fallbackTargetUrl?.startsWith("http") ? "_blank" : undefined}
        rel="noopener sponsored"
        className="block"
      >
        {slot.fallbackImageUrl ? (
          <img
            src={slot.fallbackImageUrl}
            alt={slot.fallbackTitle || slot.label}
            className="max-h-44 w-full rounded-xl object-cover"
            loading="lazy"
          />
        ) : null}
        {slot.fallbackTitle ? (
          <p className="mt-2 text-xs font-extrabold text-ink">{slot.fallbackTitle}</p>
        ) : null}
      </a>
    </div>
  );
}

/**
 * Renders configured Between-Section AdMob slots right after `sectionKey` (e.g. "news", "israel", "csec~فن و موضة").
 * Collapses cleanly to 0px whenever disabled or without inline visual payload — never creates blank white space!
 */
export function BetweenSectionAdMobSlot({
  sectionKey,
  sectionName,
}: {
  sectionKey: string;
  sectionName?: string;
}) {
  const st = useSiteSettings();

  const parsed = useMemo(() => {
    const item = (st.quickLinks ?? []).find((q) => q.id === "admobcfg");
    if (!item?.subtitle) return null;
    return decodeBase64UrlJson<{
      testMode?: boolean;
      bannerPosition?: "bottom" | "top";
      betweenSectionSlots?: BetweenSlotConfig[];
    }>(item.subtitle);
  }, [st.quickLinks]);

  const matchingSlots = useMemo(() => {
    const list = parsed?.betweenSectionSlots ?? [];
    if (!list.length) return [];
    const targetNormA = normSectionMatchKey(sectionKey);
    const targetNormB = sectionName ? normSectionMatchKey(sectionName) : "";
    return list.filter((s) => {
      if (!s.enabled) return false;
      const slotNorm = normSectionMatchKey(s.afterSectionKey);
      return (
        s.afterSectionKey === sectionKey ||
        (slotNorm && (slotNorm === targetNormA || (targetNormB && slotNorm === targetNormB)))
      );
    });
  }, [parsed, sectionKey, sectionName]);

  if (matchingSlots.length === 0) return null;

  return (
    <>
      {matchingSlots.map((slot) => (
        <SingleBetweenAdMobTrigger
          key={slot.id}
          slot={slot}
          testMode={Boolean(parsed?.testMode)}
          bannerPos={parsed?.bannerPosition === "top" ? "top" : "bottom"}
        />
      ))}
    </>
  );
}
