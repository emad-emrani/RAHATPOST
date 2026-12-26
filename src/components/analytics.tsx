import { useLocation } from "@tanstack/react-router";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { useEffect, useRef } from "react";
import { trackLiveVisitor } from "@/lib/analytics/api";
import type { VisitorPlatform } from "@/lib/analytics/live-types";

/** Pages never measured: the admin area and the sign-in / account flows. */
const PRIVATE = /^\/(admin|login|reset-password|app-auth|my-)/;

const isPrivate = (url: string) => {
  try {
    return PRIVATE.test(new URL(url, "https://rahatpost.com").pathname);
  } catch {
    return false;
  }
};

const VID_STORAGE_KEY = "rp_live_vid_v1";
const SID_STORAGE_KEY = "rp_live_sid_v1";
const SID_TS_KEY = "rp_live_sid_ts_v1";
const SESSION_TIMEOUT_MS = 30 * 60_000;

function randomToken(len = 22): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const arr = new Uint8Array(len);
    crypto.getRandomValues(arr);
    let out = "";
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  }
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function getOrCreateVisitorIds(): { visitorId: string; sessionId: string } {
  let visitorId = "";
  let sessionId = "";
  const now = Date.now();
  try {
    visitorId = window.localStorage.getItem(VID_STORAGE_KEY) || "";
    if (visitorId.length < 12) {
      visitorId = `v_${randomToken(20)}`;
      window.localStorage.setItem(VID_STORAGE_KEY, visitorId);
    }
  } catch {
    visitorId = `v_${randomToken(20)}`;
  }

  try {
    const prevSid = window.sessionStorage.getItem(SID_STORAGE_KEY) || "";
    const prevTs = Number(window.sessionStorage.getItem(SID_TS_KEY) || 0);
    if (prevSid.length >= 12 && now - prevTs < SESSION_TIMEOUT_MS) {
      sessionId = prevSid;
    } else {
      sessionId = `s_${randomToken(18)}`;
      window.sessionStorage.setItem(SID_STORAGE_KEY, sessionId);
    }
    window.sessionStorage.setItem(SID_TS_KEY, String(now));
  } catch {
    sessionId = `s_${randomToken(18)}`;
  }

  return { visitorId, sessionId };
}

function detectClientDevice(): {
  platform: VisitorPlatform;
  osName: string;
  browserName: string;
} {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  const win = window as Window & {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    rpInlineAdMob?: unknown;
    webkit?: { messageHandlers?: { rpInlineAdMob?: unknown } };
  };

  const isSocialInAppBrowser =
    /FBAN|FBAV|FB_IAB|Instagram|BytedanceWebview|TikTok|Snapchat|Line\//i.test(ua);

  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (typeof navigator !== "undefined" &&
      navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1);

  const isAndroidDevice = /Android/i.test(ua);

  const osName = isIosDevice
    ? "iOS"
    : isAndroidDevice
      ? "Android"
      : /Windows/i.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "أخرى";

  const capNative =
    !isSocialInAppBrowser &&
    Boolean(
      win.Capacitor?.isNativePlatform?.() ||
        /RahatPostApp\//i.test(ua) ||
        document.documentElement.getAttribute("data-rp-native") === "1" ||
        win.webkit?.messageHandlers?.rpInlineAdMob ||
        win.rpInlineAdMob,
    );

  if (capNative) {
    const capPlat = win.Capacitor?.getPlatform?.();
    if (capPlat === "ios" || isIosDevice) {
      return {
        platform: "ios_app",
        osName: "iOS",
        browserName: "تطبيق رهط بوست iOS",
      };
    }
    return {
      platform: "android_app",
      osName: "Android",
      browserName: "تطبيق رهط بوست Android",
    };
  }

  const isPwaStandalone =
    !isSocialInAppBrowser &&
    Boolean(
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    );

  const browserName = /FBAN|FBAV/i.test(ua)
    ? "متصفح فيسبوك"
    : /Instagram/i.test(ua)
      ? "متصفح إنستغرام"
      : /TikTok|BytedanceWebview/i.test(ua)
        ? "متصفح تيك توك"
        : /SamsungBrowser/i.test(ua)
          ? "Samsung Internet"
          : /Edg\//i.test(ua)
            ? "Edge"
            : /CriOS|Chrome\//i.test(ua)
              ? "Chrome"
              : /FxiOS|Firefox\//i.test(ua)
                ? "Firefox"
                : /Safari\//i.test(ua)
                  ? "Safari"
                  : "متصفح ويب";

  if (isPwaStandalone) {
    return { platform: "pwa_app", osName, browserName: "تطبيق PWA" };
  }

  if (isIosDevice || isAndroidDevice || /Mobile|IEMobile|Opera Mini/i.test(ua)) {
    return { platform: "web_mobile", osName, browserName };
  }

  return { platform: "web_desktop", osName, browserName };
}

function LiveVisitorTracker() {
  const location = useLocation();
  const pathname = location.pathname || "/";
  const lastTrackedPathRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 });
  const initialReferrerRef = useRef<string>("");

  // Send pageview on initial load and every SPA route change
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (PRIVATE.test(pathname)) return;

    if (!initialReferrerRef.current && document.referrer) {
      initialReferrerRef.current = document.referrer;
    }

    const now = Date.now();
    if (
      lastTrackedPathRef.current.path === pathname &&
      now - lastTrackedPathRef.current.ts < 5_000
    ) {
      return;
    }
    lastTrackedPathRef.current = { path: pathname, ts: now };

    const timer = window.setTimeout(() => {
      const { visitorId, sessionId } = getOrCreateVisitorIds();
      const dev = detectClientDevice();
      void trackLiveVisitor({
        data: {
          event: "pageview",
          visitorId,
          sessionId,
          platform: dev.platform,
          osName: dev.osName,
          browserName: dev.browserName,
          path: pathname,
          pageTitle: document.title || "",
          referrer: initialReferrerRef.current || document.referrer || "",
          lang: document.documentElement.lang || "ar",
          screenW: window.innerWidth || 0,
        },
      }).catch(() => {});
    }, 180);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  // Real-time presence heartbeat every 25s while foregrounded
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (PRIVATE.test(pathname)) return;

    const sendHeartbeat = () => {
      if (document.visibilityState === "hidden") return;
      if (PRIVATE.test(window.location.pathname || "/")) return;
      const { visitorId, sessionId } = getOrCreateVisitorIds();
      const dev = detectClientDevice();
      void trackLiveVisitor({
        data: {
          event: "heartbeat",
          visitorId,
          sessionId,
          platform: dev.platform,
          osName: dev.osName,
          browserName: dev.browserName,
          path: window.location.pathname || pathname,
          pageTitle: document.title || "",
          referrer: initialReferrerRef.current || "",
          lang: document.documentElement.lang || "ar",
          screenW: window.innerWidth || 0,
        },
      }).catch(() => {});
    };

    const intervalId = window.setInterval(sendHeartbeat, 25_000);
    const onVis = () => {
      if (document.visibilityState === "visible") {
        sendHeartbeat();
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [pathname]);

  return null;
}

/**
 * First-party Real-Time Rahat Post Visitor & Apps Telemetry + Vercel Web Analytics & Speed Insights.
 */
export function SiteAnalytics() {
  return (
    <>
      <LiveVisitorTracker />
      <Analytics
        framework="tanstack-start"
        beforeSend={(event) => (isPrivate(event.url) ? null : event)}
      />
      <SpeedInsights
        framework="tanstack-start"
        beforeSend={(event) => (isPrivate(event.url) ? null : event)}
      />
    </>
  );
}
