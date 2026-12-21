import { ChevronLeft, ChevronRight, ExternalLink, Eye, Lock } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getPublicSocialFeed } from "@/lib/social-feed/api";
import {
  parseSocialQuickLinkFlag,
  type SocialFeedSettings,
  type SocialPlatform,
  type SocialPostItem,
} from "@/lib/social-feed/types";
import { tr, trv } from "@/lib/i18n/core";
import { useSiteSettings } from "@/lib/site-settings/context";

export function FacebookIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

export function XLogoIcon({ className = "size-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function VerifiedBadgeSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0 text-[#1D9BF0]"
      fill="currentColor"
      aria-label="حساب موثق"
    >
      <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
    </svg>
  );
}

function openExternalPostUrl(url: string): void {
  if (typeof window === "undefined" || !url) return;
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

function formatRelativeAr(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return tr("الآن");
  const diffMin = Math.max(1, Math.floor((Date.now() - ms) / 60_000));
  if (diffMin < 60) return diffMin <= 1 ? tr("منذ دقيقة") : `${tr("منذ")} ${diffMin} ${tr("دقيقة")}`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return diffHr === 1 ? tr("منذ ساعة") : `${tr("منذ")} ${diffHr} ${tr("ساعات")}`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return tr("أمس");
  if (diffDays < 30) return `${tr("منذ")} ${diffDays} ${tr("أيام")}`;
  return new Date(ms).toLocaleDateString("ar-IL", { month: "short", day: "numeric" });
}

function formatCompactCountAr(n: number): string {
  if (!n || n <= 0) return "";
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return n.toLocaleString("ar-EG");
}

/**
 * Reusable Square Social Posts Slider Card (used both on the Homepage and inside the Admin Live Preview!).
 * Designed 1-to-1 with the Rahat Post square social slider UI showcase (`#FFFFFF`, `#FACC15`, `#0F172A`).
 */
export function SocialSquareSliderCard({
  posts,
  settings,
  compactPreview = false,
}: {
  posts: SocialPostItem[];
  settings: SocialFeedSettings;
  compactPreview?: boolean;
}) {
  const [platformFilter, setPlatformFilter] = useState<"all" | SocialPlatform>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const hasFb = useMemo(() => posts.some((p) => p.platform === "facebook"), [posts]);
  const hasX = useMemo(() => posts.some((p) => p.platform === "x"), [posts]);

  const filtered = useMemo(() => {
    if (platformFilter === "all") return posts;
    return posts.filter((p) => p.platform === platformFilter);
  }, [posts, platformFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [platformFilter, filtered.length]);

  const total = filtered.length;
  const safeIdx = total > 0 ? ((activeIndex % total) + total) % total : 0;
  const current = filtered[safeIdx] ?? null;

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (!settings.autoSlideEnabled || paused || total <= 1) return;
    const ms = Math.max(3, settings.slideIntervalSec || 6) * 1000;
    const timer = setInterval(goNext, ms);
    return () => clearInterval(timer);
  }, [settings.autoSlideEnabled, settings.slideIntervalSec, paused, total, goNext]);

  if (!current) return null;

  const showImg = Boolean(current.imageUrl && !brokenImages[current.id]);
  const hasStats =
    settings.showEngagementStats &&
    (current.likesCount > 0 || current.commentsCount > 0 || current.sharesCount > 0);

  return (
    <div
      dir="rtl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartX.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        touchStartX.current = null;
        setTimeout(() => setPaused(false), 2500);
        if (startX !== null && endX !== null) {
          const delta = endX - startX;
          if (Math.abs(delta) > 38) {
            if (delta > 0) goNext();
            else goPrev();
          }
        }
      }}
      className={`relative mx-auto w-full ${
        compactPreview ? "max-w-[400px]" : "max-w-[450px]"
      } overflow-hidden rounded-[26px] border border-slate-200/95 bg-white p-4 shadow-sm transition-shadow hover:shadow-md`}
    >
      {/* Yellow Signature Accent Pill on Top-Right Edge */}
      <span
        aria-hidden="true"
        className=" absolute top-4 right-0 h-8 w-1.5 rounded-l-full bg-[#FACC15]"
      />

      {/* Top Header Row: Title + Platform Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 pr-2">
        <h2 className="text-base font-black tracking-tight text-[#0F172A] sm:text-lg">
          {trv(settings.sectionTitle || "آخر المنشورات")}
        </h2>

        {settings.showPlatformFilter ? (
          <div className="flex items-center gap-1.5">
            {hasFb && hasX ? (
              <button
                type="button"
                onClick={() => setPlatformFilter("all")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                  platformFilter === "all"
                    ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {tr("الكل")}
              </button>
            ) : null}

            {hasFb ? (
              <button
                type="button"
                onClick={() =>
                  setPlatformFilter((cur) => (cur === "facebook" && hasX ? "all" : "facebook"))
                }
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition ${
                  platformFilter === "facebook"
                    ? "border-[#1877F2]/40 bg-[#1877F2]/10 text-[#1877F2]"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="grid size-4 place-items-center rounded-full bg-[#1877F2] text-white">
                  <FacebookIcon className="size-2.5" />
                </span>
                <span>{tr("فيسبوك")}</span>
              </button>
            ) : null}

            {hasX ? (
              <button
                type="button"
                onClick={() => setPlatformFilter((cur) => (cur === "x" && hasFb ? "all" : "x"))}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition ${
                  platformFilter === "x"
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span
                  className={`grid size-4 place-items-center rounded-full ${
                    platformFilter === "x" ? "bg-white text-[#0F172A]" : "bg-[#0F172A] text-white"
                  }`}
                >
                  <XLogoIcon className="size-2.5" />
                </span>
                <span>{tr("إكس (X)")}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Inner Square Post Card Stage */}
      <div className="relative mt-3">
        <div className="flex aspect-square w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-[#FFFFFF] p-3.5 shadow-2xs">
          {/* Post Author Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              {current.authorAvatar ? (
                <img
                  src={current.authorAvatar}
                  alt={trv(current.authorName)}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                  className="size-10 shrink-0 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#0F172A] text-[11px] font-black text-[#FACC15] ring-2 ring-[#FACC15]/40">
                  {tr("رهط")}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-xs font-black text-[#0F172A] sm:text-sm">
                    {trv(current.authorName)}
                  </span>
                  {current.verified ? <VerifiedBadgeSvg /> : null}
                </div>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <span dir="ltr" className="truncate">
                    {current.authorHandle}
                  </span>
                  <span>·</span>
                  <span>{formatRelativeAr(current.publishedAt)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openExternalPostUrl(current.postUrl)}
              title={tr("فتح المنشور الأصلي")}
              className={`grid size-8 shrink-0 place-items-center rounded-xl transition ${
                current.platform === "facebook"
                  ? "bg-[#1877F2]/10 text-[#1877F2] hover:bg-[#1877F2] hover:text-white"
                  : "bg-slate-900/8 text-[#0F172A] hover:bg-[#0F172A] hover:text-white"
              }`}
            >
              {current.platform === "facebook" ? (
                <FacebookIcon className="size-4" />
              ) : (
                <XLogoIcon className="size-3.5" />
              )}
            </button>
          </div>

          {/* Middle Square Viewport: Image + Caption OR Editorial Text Post */}
          {showImg ? (
            <div className="my-2.5 flex min-h-0 flex-1 flex-col gap-2.5">
              <div
                onClick={() => openExternalPostUrl(current.postUrl)}
                className="group relative min-h-0 flex-1 cursor-pointer overflow-hidden rounded-xl bg-slate-100"
              >
                <img
                  src={current.imageUrl}
                  alt={trv(current.content.slice(0, 80) || current.authorName)}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({
                      ...prev,
                      [current.id]: true,
                    }))
                  }
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0F172A] shadow-sm backdrop-blur-xs">
                  {current.platform === "facebook" ? (
                    <>
                      <span className="grid size-3.5 place-items-center rounded-full bg-[#1877F2] text-white">
                        <FacebookIcon className="size-2" />
                      </span>
                      <span>{tr("فيسبوك")}</span>
                    </>
                  ) : (
                    <>
                      <span className="grid size-3.5 place-items-center rounded-full bg-[#0F172A] text-white">
                        <XLogoIcon className="size-2" />
                      </span>
                      <span>{tr("إكس (X)")}</span>
                    </>
                  )}
                </span>
              </div>

              {current.content ? (
                <p
                  dir="auto"
                  onClick={() => openExternalPostUrl(current.postUrl)}
                  className="line-clamp-3 cursor-pointer text-right text-xs font-bold leading-relaxed text-[#0F172A] sm:text-[13px]"
                >
                  {trv(current.content)}
                </p>
              ) : null}
            </div>
          ) : (
            <div
              onClick={() => openExternalPostUrl(current.postUrl)}
              className="my-2.5 flex min-h-0 flex-1 cursor-pointer flex-col justify-center rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#F8FAFC] via-white to-[#FEFCE8]/60 p-4"
            >
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700 shadow-2xs">
                {current.platform === "facebook" ? (
                  <>
                    <span className="grid size-3.5 place-items-center rounded-full bg-[#1877F2] text-white">
                      <FacebookIcon className="size-2" />
                    </span>
                    <span>{tr("منشور فيسبوك")}</span>
                  </>
                ) : (
                  <>
                    <span className="grid size-3.5 place-items-center rounded-full bg-[#0F172A] text-white">
                      <XLogoIcon className="size-2" />
                    </span>
                    <span>{tr("منشور إكس (X)")}</span>
                  </>
                )}
              </div>
              <p
                dir="auto"
                className="line-clamp-6 text-right text-sm font-extrabold leading-relaxed text-[#0F172A] sm:text-[15px]"
              >
                {trv(current.content)}
              </p>
            </div>
          )}

          {/* Footer Bar: Engagement Metrics + Open Original Post */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] font-bold text-slate-500">
            {hasStats ? (
              <div className="flex flex-wrap items-center gap-1.5 truncate">
                {current.likesCount > 0 ? (
                  <span>
                    {formatCompactCountAr(current.likesCount)} {tr("إعجاب")}
                  </span>
                ) : null}
                {current.commentsCount > 0 ? (
                  <>
                    <span>·</span>
                    <span>
                      {formatCompactCountAr(current.commentsCount)} {tr("تعليق")}
                    </span>
                  </>
                ) : null}
                {current.sharesCount > 0 ? (
                  <>
                    <span>·</span>
                    <span>
                      {formatCompactCountAr(current.sharesCount)} {tr("مشاركة")}
                    </span>
                  </>
                ) : null}
              </div>
            ) : (
              <span className="truncate text-[11px] font-semibold text-slate-400">
                {current.platform === "facebook" ? "Facebook Live Feed" : "X Timeline Feed"}
              </span>
            )}

            <button
              type="button"
              onClick={() => openExternalPostUrl(current.postUrl)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold text-[#0F172A] transition hover:bg-[#FACC15]"
            >
              <span>{tr("عرض المنشور")}</span>
              <ExternalLink className="size-3" />
            </button>
          </div>
        </div>

        {/* Left & Right Floating Slider Arrow Buttons */}
        {total > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={tr("المنشور السابق")}
              className="absolute top-1/2 -right-2.5 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-[#0F172A] shadow-md transition hover:border-[#EAB308] hover:bg-[#FACC15]"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={tr("المنشور التالي")}
              className="absolute top-1/2 -left-2.5 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white text-[#0F172A] shadow-md transition hover:border-[#EAB308] hover:bg-[#FACC15]"
            >
              <ChevronLeft className="size-4" />
            </button>
          </>
        ) : null}
      </div>

      {/* Bottom Yellow Pill Slider Indicator Dots */}
      {total > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-1.5" role="tablist">
          {filtered.map((item, idx) => {
            const active = idx === safeIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${tr("منشور")} ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  active ? "w-6 bg-[#FACC15]" : "w-2 bg-slate-200 hover:bg-slate-300"
                }`}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Public Homepage Component (`<SocialPostsHomeSlider />`).
 * Strictly returns `null` (0px, completely hidden) whenever `fbxpostscfg` is `on:0` (default)
 * unless an authenticated admin opens `/?socialPreview=1`!
 */
export function SocialPostsHomeSlider() {
  const st = useSiteSettings();
  const flag = parseSocialQuickLinkFlag(st.quickLinks);

  const [isUrlPreview, setIsUrlPreview] = useState(false);
  const [feedState, setFeedState] = useState<{
    enabled: boolean;
    isPreview: boolean;
    settings: SocialFeedSettings;
    posts: SocialPostItem[];
  } | null>(null);

  useEffect(() => {
    const wantPreview =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("socialPreview") === "1";
    setIsUrlPreview(wantPreview);

    if ((!flag.enabled || !flag.showOnHome) && !wantPreview) {
      setFeedState(null);
      return;
    }

    let alive = true;
    void getPublicSocialFeed({ data: { preview: wantPreview } })
      .then((res) => {
        if (!alive) return;
        if (res.enabled || res.isPreview) {
          setFeedState(res);
        } else {
          setFeedState(null);
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [flag.enabled, flag.showOnHome]);

  if (!feedState || feedState.posts.length === 0) {
    return null;
  }

  if (!feedState.isPreview && (!flag.enabled || !flag.showOnHome || !feedState.enabled)) {
    return null;
  }

  return (
    <section aria-label={trv(feedState.settings.sectionTitle)} className="space-y-2.5">
      {feedState.isPreview && isUrlPreview ? (
        <div
          dir="rtl"
          className="mx-auto flex max-w-[450px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAB308] bg-[#FEF9C3] px-3.5 py-2 text-xs font-extrabold text-[#0F172A]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-3.5 text-[#CA8A04]" />
            <span>وضع المعاينة الخاصة للإدارة (مخفي عن الزوار حالياً)</span>
          </span>
          <a
            href="/admin"
            className="inline-flex items-center gap-1 rounded-xl bg-[#0F172A] px-2.5 py-1 text-[11px] font-extrabold text-[#FACC15]"
          >
            <Eye className="size-3" />
            <span>لوحة التحكم</span>
          </a>
        </div>
      ) : null}

      <SocialSquareSliderCard posts={feedState.posts} settings={feedState.settings} />
    </section>
  );
}
