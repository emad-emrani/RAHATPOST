import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteSettings } from "@/lib/site-settings/context";
import type { BetweenSectionAdMobSlot as BetweenSlotConfig } from "@/components/admin/types";
import {
  getNativePlatform,
  isNativeApp,
  normalizeAdMobUnitId,
  showBanner,
  showInterstitial,
} from "@/services/admobService";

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

function SingleBetweenAdMobTrigger({
  slot,
  bannerPos,
}: {
  slot: BetweenSlotConfig;
  bannerPos: "bottom" | "top";
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);
  const [nativeActive, setNativeActive] = useState(false);

  useEffect(() => {
    const native = isNativeApp();
    setNativeActive(native);
    if (!native || !triggerRef.current) return;

    const platform = getNativePlatform();
    const platformAllowed = platform === "ios" ? slot.iosEnabled : slot.androidEnabled;
    const rawUnitId = platform === "ios" ? slot.iosUnitId : slot.androidUnitId;
    if (!platformAllowed) return;

    const isPopupTrigger = slot.adFormat === "interstitial_trigger";
    const safeUnitId = normalizeAdMobUnitId(
      rawUnitId,
      isPopupTrigger ? "interstitial" : "banner",
    );

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || firedRef.current) continue;
          firedRef.current = true;

          if (isPopupTrigger) {
            void showInterstitial({ adId: safeUnitId });
          } else {
            void showBanner({
              adId: safeUnitId,
              pos: bannerPos === "top" ? "t" : "b",
            });
          }
        }
      },
      { threshold: 0.25 },
    );

    io.observe(triggerRef.current);
    return () => io.disconnect();
  }, [bannerPos, slot]);

  const hasVisualCard = Boolean(slot.fallbackImageUrl || slot.fallbackTitle);

  // Zero-height sentinel when no visual sponsor card is configured — NEVER renders an empty white box!
  if (!hasVisualCard) {
    return nativeActive ? (
      <div ref={triggerRef} aria-hidden className="m-0 h-0 w-full overflow-hidden p-0" />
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
 * Uses unified `admobService` with automatic Ad Unit ID validation/healing and zero blank space.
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
          bannerPos={parsed?.bannerPosition === "top" ? "top" : "bottom"}
        />
      ))}
    </>
  );
}
