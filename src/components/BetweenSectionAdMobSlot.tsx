import { useEffect, useMemo, useRef } from "react";
import type { BetweenSectionAdMobSlot as BetweenSlotConfig } from "@/components/admin/types";
import { InlineMobileAdSlot } from "@/components/InlineMobileAdSlot";
import { tr } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";
import {
  APPROVED_ADMOB_BANNER_ID,
  getNativePlatform,
  isNativeApp,
  normalizeAdMobUnitId,
  showBanner,
  showInterstitial,
} from "@/services/admobService";

const DEFAULT_BETWEEN_SECTION_SLOTS: BetweenSlotConfig[] = [
  {
    id: "bsec-after-news",
    label: "إعلان AdMob بعد قسم آخر الأخبار",
    afterSectionKey: "news",
    enabled: true,
    androidEnabled: true,
    iosEnabled: true,
    androidUnitId: APPROVED_ADMOB_BANNER_ID,
    iosUnitId: APPROVED_ADMOB_BANNER_ID,
    adFormat: "banner",
  },
  {
    id: "bsec-after-matches",
    label: "إعلان AdMob بعد قسم مباريات اليوم",
    afterSectionKey: "matches",
    enabled: true,
    androidEnabled: true,
    iosEnabled: true,
    androidUnitId: APPROVED_ADMOB_BANNER_ID,
    iosUnitId: APPROVED_ADMOB_BANNER_ID,
    adFormat: "banner",
  },
  {
    id: "bsec-after-israel",
    label: "إعلان AdMob بعد قسم أخبار إسرائيل",
    afterSectionKey: "israel",
    enabled: true,
    androidEnabled: true,
    iosEnabled: true,
    androidUnitId: APPROVED_ADMOB_BANNER_ID,
    iosUnitId: APPROVED_ADMOB_BANNER_ID,
    adFormat: "native",
  },
  {
    id: "bsec-after-sports",
    label: "إعلان AdMob بعد قسم رياضة",
    afterSectionKey: "sports",
    enabled: true,
    androidEnabled: true,
    iosEnabled: true,
    androidUnitId: APPROVED_ADMOB_BANNER_ID,
    iosUnitId: APPROVED_ADMOB_BANNER_ID,
    adFormat: "banner",
  },
];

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

function SingleBetweenAdMobRenderer({
  slot,
  bannerPos,
}: {
  slot: BetweenSlotConfig;
  bannerPos: "bottom" | "top";
}) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);

  const platform = getNativePlatform();
  const platformAllowed = !isNativeApp() || (platform === "ios" ? slot.iosEnabled !== false : slot.androidEnabled !== false);
  const rawUnitId = platform === "ios" ? slot.iosUnitId : slot.androidUnitId;
  const isPopupTrigger = slot.adFormat === "interstitial_trigger";
  const safeUnitId = normalizeAdMobUnitId(
    rawUnitId,
    isPopupTrigger ? "interstitial" : "banner",
  );

  useEffect(() => {
    if (!isNativeApp() || !platformAllowed || !triggerRef.current) return;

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
      { threshold: 0.2 },
    );

    io.observe(triggerRef.current);
    return () => io.disconnect();
  }, [bannerPos, isPopupTrigger, platformAllowed, safeUnitId]);

  if (!platformAllowed) return null;

  const hasVisualSponsorCard = Boolean(slot.fallbackImageUrl || slot.fallbackTitle);

  return (
    <div ref={triggerRef} className="empty:m-0 empty:hidden">
      {/* 1. Real Inline AdMob / Responsive Google Slot between sections */}
      {!isPopupTrigger ? (
        <InlineMobileAdSlot
          slotKey={`bsec-${slot.id}`}
          adUnitId={safeUnitId}
          format={slot.adFormat === "native" ? "medium_rectangle" : "banner"}
          webPlacement="home"
        />
      ) : null}

      {/* 2. Optional Admin Sponsor Fallback Card if configured */}
      {hasVisualSponsorCard ? (
        <div className="my-2 overflow-hidden rounded-2xl border border-line bg-paper p-3 shadow-2xs">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-extrabold text-muted">
            <span>{tr("إعلان")}</span>
            <span>{slot.label}</span>
          </div>
          <a
            href={slot.fallbackTargetUrl || "/directory"}
            target={slot.fallbackTargetUrl?.startsWith("http") ? "_blank" : undefined}
            rel="noopener noreferrer sponsored"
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
      ) : null}
    </div>
  );
}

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

  const activeSlotsList = useMemo(() => {
    if (Array.isArray(parsed?.betweenSectionSlots) && parsed.betweenSectionSlots.length > 0) {
      return parsed.betweenSectionSlots;
    }
    return DEFAULT_BETWEEN_SECTION_SLOTS;
  }, [parsed]);

  const matchingSlots = useMemo(() => {
    const targetNormA = normSectionMatchKey(sectionKey);
    const targetNormB = sectionName ? normSectionMatchKey(sectionName) : "";
    return activeSlotsList.filter((s) => {
      if (!s.enabled) return false;
      const slotNorm = normSectionMatchKey(s.afterSectionKey);
      return (
        s.afterSectionKey === sectionKey ||
        (slotNorm && (slotNorm === targetNormA || (targetNormB && slotNorm === targetNormB)))
      );
    });
  }, [activeSlotsList, sectionKey, sectionName]);

  if (matchingSlots.length === 0) return null;

  return (
    <>
      {matchingSlots.map((slot) => (
        <SingleBetweenAdMobRenderer
          key={slot.id}
          slot={slot}
          bannerPos={parsed?.bannerPosition === "top" ? "top" : "bottom"}
        />
      ))}
    </>
  );
}
