import { useLocation, useRouter } from "@tanstack/react-router";
import { ArrowDown, Check, House, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNativeShell } from "@/components/native-shell";
import { tr } from "@/lib/i18n/core";

type PtrPhase = "idle" | "pulling" | "armed" | "refreshing" | "done";
type SwipeHomePhase = "idle" | "dragging" | "armed";

const PTR_THRESHOLD_PX = 64;
const PTR_MAX_PX = 126;
const PTR_HOLD_PX = 54;

const SWIPE_HOME_THRESHOLD_PX = 84;
const SWIPE_HOME_MAX_PX = 132;
const SWIPE_LEFT_EDGE_ZONE_PX = 36;

/**
 * Fires subtle native haptic feedback on Android/iOS Capacitor & mobile WebViews.
 */
export function triggerTouchHaptic(kind: "tap" | "tick" | "confirm"): void {
  if (typeof window === "undefined") return;
  try {
    const win = window as Window & {
      Capacitor?: {
        Plugins?: {
          Haptics?: {
            impact?: (opts: { style: "LIGHT" | "MEDIUM" | "HEAVY" }) => Promise<void>;
            notification?: (opts: { type: "SUCCESS" | "WARNING" | "ERROR" }) => Promise<void>;
            selectionStart?: () => Promise<void>;
          };
        };
      };
    };
    const capHaptics = win.Capacitor?.Plugins?.Haptics;
    if (capHaptics) {
      if (kind === "confirm" && capHaptics.notification) {
        void capHaptics.notification({ type: "SUCCESS" }).catch(() => {});
        return;
      }
      if (capHaptics.impact) {
        void capHaptics
          .impact({ style: kind === "tick" ? "MEDIUM" : "LIGHT" })
          .catch(() => {});
        return;
      }
    }

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      if (kind === "tap") navigator.vibrate(5);
      else if (kind === "tick") navigator.vibrate(11);
      else navigator.vibrate([8, 26, 10]);
    }
  } catch {
    /* ignore unsupported vibration environments */
  }
}

function isScrollableAncestorScrolledDown(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  let el: HTMLElement | null = target;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollTop > 1) {
      const oy = window.getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll" || oy === "overlay") {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function isInsideBlockedZone(target: EventTarget | null, mode: "ptr" | "swipe"): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const baseSelector =
    mode === "ptr"
      ? '.leaflet-container, input, textarea, select, [contenteditable="true"], [role="dialog"], [data-no-ptr]'
      : '.leaflet-container, input[type="range"], textarea, select, [contenteditable="true"], [role="dialog"], [data-no-swipe-home]';
  return Boolean(target.closest(baseSelector));
}

function isInsideHorizontalScrollerOrCarousel(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target.closest(
      '.carousel, .scroll-row, [role="tablist"], .swiper, [data-horizontal-slider]',
    )
  ) {
    return true;
  }
  let el: HTMLElement | null = target;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollWidth > el.clientWidth + 8) {
      const ox = window.getComputedStyle(el).overflowX;
      if (ox === "auto" || ox === "scroll" || ox === "overlay") {
        return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Global Native Mobile Touch Physics, Elastic Pull-to-Refresh, and Swipe-Right-to-Home Engine.
 * Works across both Capacitor Android/iOS apps and mobile touch browsers at 120fps.
 */
export function AppTouchPhysicsBridge() {
  const router = useRouter();
  const location = useLocation();
  const nativeShell = useNativeShell();
  const pathname = location.pathname || "/";
  const isAdminScreen = pathname.startsWith("/admin");
  const canSwipeToHome = pathname !== "/" && !isAdminScreen;

  const [ptrPhase, setPtrPhase] = useState<PtrPhase>("idle");
  const [swipePhase, setSwipePhase] = useState<SwipeHomePhase>("idle");

  const ptrPhaseRef = useRef<PtrPhase>("idle");
  const swipePhaseRef = useRef<SwipeHomePhase>("idle");
  const ptrCapsuleRef = useRef<HTMLDivElement | null>(null);
  const ptrArrowRef = useRef<HTMLSpanElement | null>(null);
  const swipeCapsuleRef = useRef<HTMLDivElement | null>(null);
  const swipeRingRef = useRef<SVGCircleElement | null>(null);

  const setPtrPhaseSync = (next: PtrPhase) => {
    if (ptrPhaseRef.current !== next) {
      ptrPhaseRef.current = next;
      setPtrPhase(next);
    }
  };

  const setSwipePhaseSync = (next: SwipeHomePhase) => {
    if (swipePhaseRef.current !== next) {
      swipePhaseRef.current = next;
      setSwipePhase(next);
    }
  };

  // 1. Enable Global CSS Touch Physics Mode & Instant 0ms Tactile Pointer Compression + Haptics
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const root = document.documentElement;
    const hasTouch =
      nativeShell ||
      "ontouchstart" in window ||
      (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0);

    if (hasTouch) {
      root.classList.add("rp-touch-physics");
    }

    const INTERACTIVE_SELECTOR =
      'a, button, [role="button"], .btn, .press, .stamp.press, .pill, .chip, summary, #rp-global-bottom-bar a, nav.custom-botbar a';
    const HAPTIC_TAP_SELECTOR =
      '.btn, #rp-global-bottom-bar a, nav.custom-botbar a, header a, header button, [data-haptic="tap"]';

    let activeEl: HTMLElement | null = null;
    let pressStartTime = 0;
    let startX = 0;
    let startY = 0;
    let releaseTimer: ReturnType<typeof setTimeout> | null = null;

    const clearPressed = (immediate = false) => {
      if (!activeEl) return;
      const target = activeEl;
      activeEl = null;
      const elapsed = Date.now() - pressStartTime;
      const minHold = immediate ? 0 : Math.max(0, 72 - elapsed);

      if (releaseTimer) clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => {
        delete target.dataset.rpPressed;
        if (!immediate && target.closest("#rp-global-bottom-bar, nav.custom-botbar")) {
          target.dataset.rpTabPop = "1";
          setTimeout(() => {
            delete target.dataset.rpTabPop;
          }, 380);
        }
      }, minHold);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !nativeShell) return;
      if (!(e.target instanceof HTMLElement)) return;
      const found = e.target.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!found || found.hasAttribute("disabled") || found.getAttribute("aria-disabled") === "true") {
        return;
      }

      if (activeEl && activeEl !== found) {
        delete activeEl.dataset.rpPressed;
      }

      const rect = found.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const rx = Math.round(((e.clientX - rect.left) / rect.width) * 100);
        const ry = Math.round(((e.clientY - rect.top) / rect.height) * 100);
        found.style.setProperty("--rp-tx", `${rx}%`);
        found.style.setProperty("--rp-ty", `${ry}%`);
      }

      activeEl = found;
      pressStartTime = Date.now();
      startX = e.clientX;
      startY = e.clientY;
      found.dataset.rpPressed = "1";

      if (found.matches(HAPTIC_TAP_SELECTOR) || found.closest("#rp-global-bottom-bar, nav.custom-botbar")) {
        triggerTouchHaptic("tap");
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeEl) return;
      if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) {
        clearPressed(true);
      }
    };

    const onPointerUp = () => clearPressed(false);
    const onPointerCancel = () => clearPressed(true);
    const onScroll = () => {
      if (activeEl) clearPressed(true);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (releaseTimer) clearTimeout(releaseTimer);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("scroll", onScroll);
    };
  }, [nativeShell]);

  // 2. Smooth Route Transition Micro-Spring on Navigation
  useEffect(() => {
    if (typeof document === "undefined" || isAdminScreen) return;
    const mainEl = document.querySelector("main");
    if (!mainEl) return;
    mainEl.classList.remove("rp-route-spring-enter");
    void (mainEl as HTMLElement).offsetWidth;
    mainEl.classList.add("rp-route-spring-enter");
    const t = setTimeout(() => mainEl.classList.remove("rp-route-spring-enter"), 280);
    return () => clearTimeout(t);
  }, [pathname, isAdminScreen]);

  // 3. Elastic Pull-to-Refresh + Swipe-Right-to-Home Gesture Physics (120fps rAF DOM Engine)
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined" || isAdminScreen) {
      return;
    }

    const root = document.documentElement;
    let activeMode: "none" | "locked-out" | "ptr" | "swipe-home" = "none";
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastX = 0;
    let allowPtr = false;
    let allowSwipeHome = false;
    let currentPullPx = 0;
    let currentSwipePx = 0;
    let rawSwipeDx = 0;
    let rafId: number | null = null;

    const applyVisualFrame = () => {
      rafId = null;
      if (ptrCapsuleRef.current) {
        const y = currentPullPx;
        const progress = Math.min(1, y / PTR_THRESHOLD_PX);
        ptrCapsuleRef.current.style.transform = `translate3d(-50%, ${Math.round(y - 64)}px, 0) scale(${(
          0.82 +
          progress * 0.18
        ).toFixed(3)})`;
        ptrCapsuleRef.current.style.opacity = y > 3 ? Math.min(1, y / 28).toFixed(2) : "0";
        if (ptrArrowRef.current && ptrPhaseRef.current !== "refreshing") {
          ptrArrowRef.current.style.transform = `rotate(${Math.round(progress * 180)}deg)`;
        }
      }

      if (swipeCapsuleRef.current) {
        const x = currentSwipePx;
        const progress = Math.min(1, rawSwipeDx / SWIPE_HOME_THRESHOLD_PX);
        swipeCapsuleRef.current.style.transform = `translate3d(${Math.round(x - 76)}px, -50%, 0) scale(${(
          0.85 +
          progress * 0.15
        ).toFixed(3)})`;
        swipeCapsuleRef.current.style.opacity = x > 4 ? Math.min(1, x / 26).toFixed(2) : "0";
        if (swipeRingRef.current) {
          const circumference = 88;
          swipeRingRef.current.style.strokeDashoffset = `${Math.max(
            0,
            circumference * (1 - progress),
          ).toFixed(1)}`;
        }
      }

      root.style.setProperty(
        "--rp-ptr-y",
        currentPullPx > 0 ? `${Math.round(currentPullPx * 0.44)}px` : "0px",
      );
      root.style.setProperty(
        "--rp-swipe-x",
        currentSwipePx > 0 ? `${Math.round(currentSwipePx * 0.26)}px` : "0px",
      );
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyVisualFrame);
      }
    };

    const resetVisualsSmoothly = () => {
      root.classList.remove("rp-gesture-active");
      root.classList.add("rp-gesture-snapping");
      currentPullPx = 0;
      currentSwipePx = 0;
      rawSwipeDx = 0;
      applyVisualFrame();
      setTimeout(() => {
        root.classList.remove("rp-gesture-snapping");
      }, 360);
    };

    const runRefresh = async () => {
      root.classList.add("rp-gesture-snapping");
      currentPullPx = PTR_HOLD_PX;
      applyVisualFrame();
      setPtrPhaseSync("refreshing");

      const started = Date.now();
      try {
        window.dispatchEvent(new CustomEvent("rp:pull-refresh"));
        await Promise.race([
          router.invalidate(),
          new Promise<void>((_, reject) =>
            setTimeout(() => reject(new Error("refresh-timeout")), 6500),
          ),
        ]);
      } catch {
        window.location.reload();
        return;
      }

      const waitMore = Math.max(0, 520 - (Date.now() - started));
      if (waitMore > 0) {
        await new Promise((r) => setTimeout(r, waitMore));
      }

      setPtrPhaseSync("done");
      triggerTouchHaptic("confirm");

      await new Promise((r) => setTimeout(r, 340));
      setPtrPhaseSync("idle");
      resetVisualsSmoothly();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (ptrPhaseRef.current === "refreshing" || ptrPhaseRef.current === "done") return;
      if (e.touches.length !== 1) {
        activeMode = "locked-out";
        return;
      }

      const touch = e.touches[0];
      if (!touch) return;
      root.classList.remove("rp-gesture-snapping");

      startX = touch.clientX;
      startY = touch.clientY;
      lastX = startX;
      startTime = Date.now();
      activeMode = "none";

      const winScrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;

      allowPtr =
        winScrollTop <= 2 &&
        !isInsideBlockedZone(e.target, "ptr") &&
        !isScrollableAncestorScrolledDown(e.target);

      const isLeftEdgeStart = startX <= SWIPE_LEFT_EDGE_ZONE_PX;
      allowSwipeHome =
        canSwipeToHome &&
        !isInsideBlockedZone(e.target, "swipe") &&
        (isLeftEdgeStart || !isInsideHorizontalScrollerOrCarousel(e.target));
    };

    const onTouchMove = (e: TouchEvent) => {
      if (
        activeMode === "locked-out" ||
        ptrPhaseRef.current === "refreshing" ||
        ptrPhaseRef.current === "done"
      ) {
        return;
      }
      if (e.touches.length !== 1) {
        activeMode = "locked-out";
        setPtrPhaseSync("idle");
        setSwipePhaseSync("idle");
        resetVisualsSmoothly();
        return;
      }

      const touch = e.touches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      lastX = touch.clientX;

      if (activeMode === "none") {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX < 10 && absY < 10) return;

        // Check Vertical Pull-Down at Top -> Pull-to-Refresh
        const atTopNow =
          (window.scrollY || document.documentElement.scrollTop || 0) <= 2;
        if (allowPtr && atTopNow && dy > 10 && dy > absX * 1.35) {
          activeMode = "ptr";
          root.classList.add("rp-gesture-active");
        } else if (allowSwipeHome && dx > 13 && dx > absY * 1.6) {
          // Rightward horizontal swipe (`dx > 0`, finger moving to the right `→`) -> Return to Homepage `/`
          activeMode = "swipe-home";
          root.classList.add("rp-gesture-active");
        } else {
          activeMode = "locked-out";
          return;
        }
      }

      if (activeMode === "ptr") {
        if (dy <= 0) {
          currentPullPx = 0;
          setPtrPhaseSync("idle");
          scheduleFrame();
          return;
        }
        if (e.cancelable) e.preventDefault();

        // Logarithmic rubber-band resistance
        const dampedY = Math.min(
          PTR_MAX_PX,
          PTR_THRESHOLD_PX * Math.log1p(Math.max(0, dy - 8) / 52) * 0.96,
        );
        currentPullPx = dampedY;

        if (dampedY >= PTR_THRESHOLD_PX) {
          if (ptrPhaseRef.current !== "armed") {
            setPtrPhaseSync("armed");
            triggerTouchHaptic("tick");
          }
        } else {
          setPtrPhaseSync("pulling");
        }
        scheduleFrame();
        return;
      }

      if (activeMode === "swipe-home") {
        if (dx <= 0) {
          currentSwipePx = 0;
          rawSwipeDx = 0;
          setSwipePhaseSync("idle");
          scheduleFrame();
          return;
        }
        if (e.cancelable) e.preventDefault();

        rawSwipeDx = dx;
        const dampedX = Math.min(
          SWIPE_HOME_MAX_PX,
          76 * Math.log1p(Math.max(0, dx - 10) / 58) * 1.02,
        );
        currentSwipePx = dampedX;

        if (dx >= SWIPE_HOME_THRESHOLD_PX) {
          if (swipePhaseRef.current !== "armed") {
            setSwipePhaseSync("armed");
            triggerTouchHaptic("tick");
          }
        } else {
          setSwipePhaseSync("dragging");
        }
        scheduleFrame();
      }
    };

    const onTouchEndOrCancel = (e: TouchEvent) => {
      if (ptrPhaseRef.current === "refreshing" || ptrPhaseRef.current === "done") return;

      if (activeMode === "ptr") {
        activeMode = "none";
        if (ptrPhaseRef.current === "armed" && currentPullPx >= PTR_THRESHOLD_PX * 0.95) {
          void runRefresh();
        } else {
          setPtrPhaseSync("idle");
          resetVisualsSmoothly();
        }
        return;
      }

      if (activeMode === "swipe-home") {
        activeMode = "none";
        const elapsedMs = Math.max(16, Date.now() - startTime);
        const totalDx = lastX - startX;
        const velocityX = totalDx / elapsedMs; // px/ms
        const shouldGoHome =
          e.type === "touchend" &&
          (swipePhaseRef.current === "armed" ||
            totalDx >= SWIPE_HOME_THRESHOLD_PX ||
            (totalDx >= 46 && velocityX >= 0.62));

        setSwipePhaseSync("idle");
        resetVisualsSmoothly();

        if (shouldGoHome) {
          triggerTouchHaptic("confirm");
          void router.navigate({ to: "/" }).then(() => {
            window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
          });
        }
        return;
      }

      activeMode = "none";
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEndOrCancel, { passive: true });
    window.addEventListener("touchcancel", onTouchEndOrCancel, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEndOrCancel);
      window.removeEventListener("touchcancel", onTouchEndOrCancel);
      root.classList.remove("rp-gesture-active", "rp-gesture-snapping");
      root.style.setProperty("--rp-ptr-y", "0px");
      root.style.setProperty("--rp-swipe-x", "0px");
    };
  }, [router, canSwipeToHome, isAdminScreen]);

  if (isAdminScreen) return null;

  return (
    <>
      {/* 1. Elastic Pull-to-Refresh Floating Capsule */}
      <div
        ref={ptrCapsuleRef}
        dir="rtl"
        aria-live="polite"
        style={{
          top: "calc(var(--rp-admob-top-offset, 0px) + 12px)",
          transform: "translate3d(-50%, -64px, 0) scale(0.82)",
          opacity: 0,
        }}
        className={`rp-ptr-capsule pointer-events-none fixed left-1/2 z-50 flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-extrabold shadow-lg backdrop-blur-md ${
          ptrPhase === "armed" || ptrPhase === "refreshing"
            ? "border-[#D9A92A] bg-[#FACC15] text-[#0F172A]"
            : ptrPhase === "done"
              ? "border-emerald-500 bg-emerald-600 text-white"
              : "border-slate-200/90 bg-white/95 text-[#0F172A]"
        }`}
      >
        {ptrPhase === "refreshing" ? (
          <RefreshCw className="size-4 animate-spin text-[#0F172A]" aria-hidden />
        ) : ptrPhase === "done" ? (
          <Check className="size-4 text-white" aria-hidden />
        ) : (
          <span
            ref={ptrArrowRef}
            className="grid size-5 place-items-center rounded-full bg-[#0F172A] text-[#FACC15] transition-transform duration-75"
          >
            <ArrowDown className="size-3.5" aria-hidden />
          </span>
        )}
        <span className="whitespace-nowrap">
          {ptrPhase === "refreshing"
            ? tr("جاري تحديث الصفحة…")
            : ptrPhase === "done"
              ? tr("تم التحديث")
              : ptrPhase === "armed"
                ? tr("أفلت لتحديث الصفحة")
                : tr("اسحب للتحديث")}
        </span>
      </div>

      {/* 2. Swipe-Right-to-Homepage Interactive Edge Capsule */}
      {canSwipeToHome ? (
        <div
          ref={swipeCapsuleRef}
          dir="rtl"
          aria-hidden={swipePhase === "idle"}
          style={{
            transform: "translate3d(-76px, -50%, 0) scale(0.85)",
            opacity: 0,
          }}
          className={`rp-swipe-capsule pointer-events-none fixed top-1/2 left-2 z-50 flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-extrabold shadow-xl backdrop-blur-md ${
            swipePhase === "armed"
              ? "border-[#D9A92A] bg-[#FACC15] text-[#0F172A]"
              : "border-slate-200/90 bg-[#0F172A]/92 text-white"
          }`}
        >
          <span className="relative grid size-7 place-items-center">
            <svg className="absolute inset-0 size-7 -rotate-90" viewBox="0 0 32 32">
              <circle
                cx="16"
                cy="16"
                r="14"
                fill="none"
                stroke={swipePhase === "armed" ? "rgba(15,23,42,0.18)" : "rgba(255,255,255,0.2)"}
                strokeWidth="2.5"
              />
              <circle
                ref={swipeRingRef}
                cx="16"
                cy="16"
                r="14"
                fill="none"
                stroke={swipePhase === "armed" ? "#0F172A" : "#FACC15"}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="88"
                strokeDashoffset="88"
              />
            </svg>
            <House className="size-3.5" aria-hidden />
          </span>
          <span className="whitespace-nowrap pr-0.5">{tr("الرئيسية")}</span>
        </div>
      ) : null}
    </>
  );
}
