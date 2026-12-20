import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { X } from "lucide-react";
import { getActivePopups, trackPopup } from "@/lib/popups/api";
import { pageOf, type Popup } from "@/lib/popups/types";
import { mediaUrl } from "@/lib/media/types";
import { tr, trv } from "@/lib/i18n/core";

const KEY = (id: string) => `popup-seen-${id}`;
let cachedPopups: Popup[] | null = null;
let cachedPopupsAt = 0;
const POPUPS_CACHE_TTL_MS = 60_000;

function seen(p: Popup): boolean {
  try {
    if (p.freq === "session") return sessionStorage.getItem(KEY(p.id)) === "1";
    if (p.freq === "day") return localStorage.getItem(KEY(p.id)) === new Date().toDateString();
  } catch {
    /* storage blocked */
  }
  return false;
}

function markSeen(p: Popup) {
  try {
    if (p.freq === "session") sessionStorage.setItem(KEY(p.id), "1");
    if (p.freq === "day") localStorage.setItem(KEY(p.id), new Date().toDateString());
  } catch {
    /* storage blocked */
  }
}

function matchesPopupPage(p: Popup, pathname: string): boolean {
  if (p.pages.includes("all")) return true;
  const isSpecific =
    pathname === "/" ||
    pathname === "" ||
    pathname.startsWith("/haraj") ||
    /^\/(news|israel-news|sports-news|tech-news)(\/|$)/.test(pathname);
  if (!isSpecific) return false;
  return p.pages.includes(pageOf(pathname));
}

/** «الإعلانات المنبثقة»: works across Website & Capacitor Apps without route-change timer drops. */
export function PopupHost() {
  const { pathname } = useLocation();
  const [list, setList] = useState<Popup[] | null>(() =>
    cachedPopups && Date.now() - cachedPopupsAt < POPUPS_CACHE_TTL_MS ? cachedPopups : null,
  );
  const [open, setOpen] = useState<Popup | null>(null);
  const shownHere = useRef(new Set<string>());
  const closeBtn = useRef<HTMLButtonElement>(null);

  const refreshPopups = useCallback((force = false) => {
    if (!force && cachedPopups && Date.now() - cachedPopupsAt < POPUPS_CACHE_TTL_MS) {
      setList(cachedPopups);
      return;
    }
    void getActivePopups()
      .then((items) => {
        cachedPopups = items;
        cachedPopupsAt = Date.now();
        setList(items);
      })
      .catch(() => {
        if (!cachedPopups) setList([]);
      });
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (cachedPopups && Date.now() - cachedPopupsAt < POPUPS_CACHE_TTL_MS) {
      setList(cachedPopups);
    } else {
      const t = setTimeout(() => refreshPopups(false), 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [pathname, refreshPopups]);

  useEffect(() => {
    const onAdminUpdate = () => {
      cachedPopups = null;
      cachedPopupsAt = 0;
      shownHere.current.clear();
      refreshPopups(true);
    };
    window.addEventListener("rp-popups-updated", onAdminUpdate);
    return () => window.removeEventListener("rp-popups-updated", onAdminUpdate);
  }, [refreshPopups]);

  useEffect(() => {
    if (!list || open || pathname.startsWith("/admin")) return;
    const p = list.find((x) => !shownHere.current.has(x.id) && !seen(x) && matchesPopupPage(x, pathname));
    if (!p) return;
    const delayMs = Math.max(0, (Number(p.delay) || 0) * 1000);
    const t = setTimeout(() => {
      shownHere.current.add(p.id);
      markSeen(p);
      setOpen(p);
      void trackPopup({ data: { id: p.id, ev: "view" } }).catch(() => {});
    }, delayMs);
    return () => clearTimeout(t);
  }, [list, pathname, open]);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    const t = open.autoClose > 0 ? setTimeout(() => setOpen(null), open.autoClose * 1000) : undefined;
    return () => {
      window.removeEventListener("keydown", onKey);
      if (t) clearTimeout(t);
    };
  }, [open]);

  if (!open) return null;
  const click = () => void trackPopup({ data: { id: open.id, ev: "click" } }).catch(() => {});
  const body =
    open.kind === "image" ? (
      <img
        src={/^(?:https?:\/\/|\/|data:)/i.test(open.image) ? open.image : mediaUrl(open.image)}
        alt={open.title || tr("إعلان")}
        className="mx-auto block h-auto max-h-[85vh] w-auto max-w-full rounded-3xl object-contain shadow-2xl"
        decoding="async"
      />
    ) : (
      <div className="max-h-[85vh] overflow-y-auto rounded-3xl bg-paper p-6 pt-12 text-center shadow-2xl">
        {open.title ? <p className="mb-2 text-xl font-extrabold">{trv(open.title)}</p> : null}
        <p className="whitespace-pre-line text-base font-semibold">{trv(open.text)}</p>
        {open.link ? <span className="btn mt-4 inline-flex">{tr("التفاصيل")}</span> : null}
      </div>
    );

  return (
    <div
      className="fixed inset-0 z-[90] grid place-items-center pb-[max(1rem,env(safe-area-inset-bottom))] pe-[max(1rem,env(safe-area-inset-right))] ps-[max(1rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))]"
      role="dialog"
      aria-modal="true"
      aria-label={open.title || tr("إعلان")}
    >
      <button
        type="button"
        className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-[1px]"
        aria-label={tr("إغلاق")}
        tabIndex={-1}
        onClick={() => setOpen(null)}
      />
      <div className={`relative max-w-[min(92vw,32rem)] ${open.kind === "image" ? "w-fit" : "w-[min(92vw,26rem)]"}`}>
        <button
          ref={closeBtn}
          type="button"
          onClick={() => setOpen(null)}
          aria-label={tr("إغلاق الإعلان")}
          className="absolute end-2.5 top-2.5 z-10 grid size-10 place-items-center rounded-full bg-paper/95 text-ink shadow-lg ring-1 ring-line transition hover:scale-105"
        >
          <X className="size-5" aria-hidden />
        </button>
        {open.link ? (
          <a href={open.link} target="_blank" rel="noopener noreferrer sponsored" onClick={click} className="block">
            {body}
          </a>
        ) : (
          body
        )}
      </div>
    </div>
  );
}
