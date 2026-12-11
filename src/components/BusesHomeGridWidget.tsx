import { Link } from "@tanstack/react-router";
import { Bus, ChevronLeft, CreditCard, MapPin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { busLines } from "@/data/buses";
import { getStopLive } from "@/lib/buses/api";
import { tr, trv } from "@/lib/i18n/core";

// Real active Rahat lines: 3 main internal lines + 3 busiest Be'er Sheva lines (including 455)
const FEATURED_NUMBERS = ["1", "2", "3", "450", "454", "455"];
const HUB_STOPS = [
  "16258",
  "16368",
  "16296",
  "16308",
  "16370",
  "10886",
  "15461",
  "15455",
  "15482",
  "13112",
];

function normLine(n: string): string {
  return String(n ?? "").replace("א", "أ").replace("ב", "ب");
}

export function BusesHomeGridWidget() {
  const [liveLines, setLiveLines] = useState<Record<string, number>>({});

  useEffect(() => {
    let alive = true;
    const scan = async () => {
      try {
        const results = await Promise.allSettled(
          HUB_STOPS.map((stop) => getStopLive({ data: { stop } })),
        );
        if (!alive) return;
        const counts: Record<string, Set<string>> = {};
        for (const res of results) {
          if (res.status !== "fulfilled" || !res.value?.ok) continue;
          for (const v of res.value.vehicles ?? []) {
            const ln = normLine(v.line);
            if (!ln) continue;
            if (!counts[ln]) counts[ln] = new Set();
            counts[ln].add(v.ref);
          }
          for (const a of res.value.arrivals ?? []) {
            const ln = normLine(a.line);
            if (a.live && ln && !counts[ln]) {
              counts[ln] = new Set([a.vehicle || a.eta]);
            }
          }
        }
        const next: Record<string, number> = {};
        for (const [ln, set] of Object.entries(counts)) {
          if (set.size > 0) next[ln] = set.size;
        }
        setLiveLines(next);
      } catch {
        // fail silently on home widget
      }
    };
    scan();
    const timer = setInterval(scan, 35_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const gridLines = useMemo(() => {
    const picked: typeof busLines = [];
    for (const num of FEATURED_NUMBERS) {
      const found = busLines.find((l) => l.number === num);
      if (found) picked.push(found);
    }
    for (const l of busLines) {
      if (picked.length >= 6) break;
      if (!picked.some((p) => p.number === l.number)) picked.push(l);
    }
    return picked.slice(0, 6);
  }, []);

  return (
    <section className="stamp px-3 py-2.5" aria-label={tr("باصات رهط · شبكة الخطوط")}>
      {/* Header Row */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-ink">
            <Bus className="size-4" aria-hidden />
          </span>
          <h2 className="text-sm font-extrabold text-ink">
            {tr("باصات رهط • شبكة الخطوط")}
          </h2>
        </div>

        <Link
          to="/buses"
          className="inline-flex items-center gap-0.5 rounded-xl bg-primary-soft px-2.5 py-1 text-xs font-extrabold text-primary-ink transition hover:bg-primary hover:text-ink"
        >
          <span>{tr("كل الخطوط")} ({trv(String(busLines.length))})</span>
          <ChevronLeft className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* 3x2 Grid of Featured Bus Line Tiles */}
      <div className="grid grid-cols-3 gap-2">
        {gridLines.map((l) => {
          const liveCount = liveLines[l.number] ?? 0;
          const isLive = liveCount > 0;
          return (
            <Link
              key={l.number}
              to="/buses"
              hash={`line-${l.number}`}
              className="relative flex flex-col items-center justify-center rounded-2xl border border-line bg-surface/70 px-2 py-2.5 text-center transition hover:border-primary hover:bg-primary-soft/35 active:scale-95"
            >
              {isLive ? (
                <span
                  title={tr("{0} باص مباشر الآن", liveCount)}
                  className="absolute start-2 top-2 size-2.5 animate-pulse rounded-full bg-[#22C55E] ring-2 ring-paper"
                />
              ) : null}

              <span className="inline-flex min-w-11 items-center justify-center rounded-xl bg-primary px-2.5 py-1 text-sm font-black leading-none text-ink shadow-2xs">
                {trv(l.number)}
              </span>

              <span className="mt-1.5 max-w-full truncate text-[11px] font-extrabold text-ink">
                {l.scope === "city" ? tr("داخلي {0}", l.number) : trv(l.to)}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Bottom 2-Button Action Bar: شحن راف كاف & أقرب محطة */}
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <Link
          to="/buses/ravkav"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-ink shadow-2xs transition hover:brightness-95"
        >
          <CreditCard className="size-4 shrink-0" aria-hidden />
          <span>{tr("شحن راف كاف")}</span>
        </Link>

        <Link
          to="/buses"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-extrabold text-ink transition hover:border-primary hover:bg-primary-soft/40"
        >
          <MapPin className="size-4 shrink-0 text-primary-ink" aria-hidden />
          <span>{tr("أقرب محطة")}</span>
        </Link>
      </div>
    </section>
  );
}
