import { LocalBannerSlot } from "@/components/ArticleAdsSlot";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  Bus,
  Clock,
  CreditCard,
  Search,
  Compass,
  Gauge,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Navigation,
  Phone,
  Radio,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LeafletMap, Marker as LeafletMarker } from "leaflet";
import { Shell } from "@/components/shell";
import { GmapsStopButtons } from "@/components/gmaps-buttons";
import { MapChoices } from "@/components/map-links";
import { busSchedule } from "@/data/bus-schedule";
import { busLines, galimPhone, galimSource } from "@/data/buses";
import { getArrivals, getLineVehicles, getStopLive } from "@/lib/buses/api";
import { gmapsPlace, gmapsTransitRoute, shapeFile, type LineShapes } from "@/lib/buses/map";
import {
  departures,
  israelClock,
  lineInfo,
  plannedArrivals,
  scheduleDates,
  stopName,
  toMinutes,
} from "@/lib/buses/schedule";
import type { ArrivalsResult } from "@/lib/buses/types";
import { breadcrumbLd, seo } from "@/lib/seo";
import { tr, trv } from "@/lib/i18n/core";

type RawVehicle = {
  ref: string;
  dir: string;
  lat: number;
  lon: number;
  at: string;
};

type EnrichedVehicle = RawVehicle & {
  plateFormatted: string;
  speedKmh: number;
  bearing: number | null;
  compassAr: string;
  nextStopCode: string;
  nextStopName: string;
  distToNextStopM: number | null;
  etaMinutes: number | null;
  scheduledStart: string | null;
  distanceTraveledKm: number | null;
  signalAgeSec: number;
  operatorName: string;
};

type StrideVehicleRow = {
  siri_ride__vehicle_ref?: string | number | null;
  velocity?: number | null;
  bearing?: number | null;
  lat?: number | null;
  lon?: number | null;
  recorded_at_time?: string | null;
  siri_ride__scheduled_start_time?: string | null;
  distance_from_journey_start?: number | null;
};

export const Route = createFileRoute("/buses")({
  head: () =>
    seo({
      title: tr("باصات رهط: الخريطة المباشرة، لوحة الترخيص وسرعة الباص الحية · رهط بوست"),
      description: tr(
        "تتبّع باصات رهط والنقب (شركة غاليم) مباشرة على الخريطة مع رقم لوحة الترخيص الحقيقي، سرعة الباص المباشرة (كم/س)، المحطة القادمة، وأوقات الوصول من نظام وزارة المواصلات.",
      ),
      path: "/buses",
      jsonLd: [breadcrumbLd([{ name: tr("باصات رهط"), path: "/buses" }])],
    }),
  loader: () => ({ now: Date.now() }),
  component: BusesPage,
});

const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function dayLabel(date: string, index: number) {
  if (index === 0) return tr("اليوم");
  if (index === 1) return tr("غداً");
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

function minutesLabel(diff: number) {
  if (diff <= 0) return tr("يصل الآن");
  if (diff === 1) return tr("بعد دقيقة");
  if (diff === 2) return tr("بعد دقيقتين");
  if (diff <= 10) return tr("بعد {0} دقائق", diff);
  if (diff < 60) return tr("بعد {0} دقيقة", diff);
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return tr("بعد {0}{1}", h === 1 ? "ساعة" : h === 2 ? "ساعتين" : `${h} ساعات`, m ? ` و${m} د` : "");
}

/** Format official 7- or 8-digit Israeli SIRI vehicle_ref into standard license plate format. */
function formatLicensePlate(ref: string): string {
  const digits = String(ref ?? "").replace(/\D/g, "");
  if (digits.length === 8) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
  }
  if (digits.length === 7) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  return ref || "—";
}

/** Great-circle distance in kilometers between two GPS coordinates. */
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Calculate initial compass bearing (0-360°) between two GPS coordinates. */
function computeBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (Math.round(toDeg(Math.atan2(y, x))) + 360) % 360;
}

function compassLabelAr(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return tr("على المسار");
  const dirs = [
    "شمال",
    "شمال شرق",
    "شرق",
    "جنوب شرق",
    "جنوب",
    "جنوب غرب",
    "غرب",
    "شمال غرب",
  ];
  return dirs[Math.round(deg / 45) % 8] ?? "على المسار";
}

/** Fetch real SIRI telemetry (velocity km/h, bearing, trip start, distance) from OpenBus Stride API. */
async function fetchStrideVehicleTelemetry(vehicleRef: string): Promise<{
  speedKmh: number | null;
  bearing: number | null;
  scheduledStart: string | null;
  distanceTraveledKm: number | null;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://open-bus-stride-api.hasadna.org.il/siri_vehicle_locations/list?siri_ride__vehicle_ref=${encodeURIComponent(
      vehicleRef,
    )}&limit=3&order_by=recorded_at_time%20desc`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { speedKmh: null, bearing: null, scheduledStart: null, distanceTraveledKm: null };
    const rows = (await res.json()) as StrideVehicleRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return { speedKmh: null, bearing: null, scheduledStart: null, distanceTraveledKm: null };
    }
    const latest = rows[0];
    let speedKmh: number | null =
      typeof latest.velocity === "number" && latest.velocity >= 0
        ? Math.round(latest.velocity)
        : null;
    let bearing: number | null =
      typeof latest.bearing === "number" && latest.bearing >= 0
        ? Math.round(latest.bearing)
        : null;

    // If velocity sensor reported 0 or null, compute real ground speed from the two latest GPS fixes
    if ((speedKmh === null || speedKmh === 0) && rows.length >= 2) {
      const p0 = rows[0];
      const p1 = rows[1];
      if (
        typeof p0.lat === "number" &&
        typeof p0.lon === "number" &&
        typeof p1.lat === "number" &&
        typeof p1.lon === "number" &&
        p0.recorded_at_time &&
        p1.recorded_at_time
      ) {
        const dtHours =
          Math.abs(Date.parse(p0.recorded_at_time) - Date.parse(p1.recorded_at_time)) / 3_600_000;
        const distKm = haversineKm(p1.lat, p1.lon, p0.lat, p0.lon);
        if (dtHours > 0.0005 && dtHours < 0.25 && distKm > 0.005) {
          const calcSpeed = Math.round(distKm / dtHours);
          if (calcSpeed >= 0 && calcSpeed <= 125) speedKmh = calcSpeed;
        }
        if (bearing === null && distKm > 0.005) {
          bearing = computeBearing(p1.lat, p1.lon, p0.lat, p0.lon);
        }
      }
    }

    const scheduledStart = latest.siri_ride__scheduled_start_time
      ? new Date(latest.siri_ride__scheduled_start_time).toLocaleTimeString("ar-u-nu-latn", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jerusalem",
        })
      : null;

    const distanceTraveledKm =
      typeof latest.distance_from_journey_start === "number" && latest.distance_from_journey_start > 0
        ? Number((latest.distance_from_journey_start / 1000).toFixed(1))
        : null;

    return { speedKmh, bearing, scheduledStart, distanceTraveledKm };
  } catch {
    return { speedKmh: null, bearing: null, scheduledStart: null, distanceTraveledKm: null };
  }
}

function BusesPage() {
  const { now: serverNow } = Route.useLoaderData();
  const [now, setNow] = useState(serverNow);
  const [scopeFilter, setScopeFilter] = useState<"live" | "all" | "city" | "between">("all");
  const [busQuery, setBusQuery] = useState<string>("");
  const [selectedLine, setSelectedLine] = useState<string>(busLines[0]?.number ?? "1");

  const info = useMemo(() => lineInfo(selectedLine), [selectedLine]);
  const meta = useMemo(() => busLines.find((l) => l.number === selectedLine), [selectedLine]);

  const [dir, setDir] = useState<string>(info?.dirs[0]?.dir ?? "1");
  const currentDir = useMemo(
    () => info?.dirs.find((d) => d.dir === dir) ?? info?.dirs[0],
    [info, dir],
  );

  const [selectedStop, setSelectedStop] = useState<string>(currentDir?.stops[0]?.[0] ?? "");
  const [stopArrivals, setStopArrivals] = useState<ArrivalsResult | null>(null);
  const [loadingStop, setLoadingStop] = useState(false);

  const [vehicles, setVehicles] = useState<EnrichedVehicle[]>([]);
  const [selectedVehicleRef, setSelectedVehicleRef] = useState<string>("");
  const [activeLinesMap, setActiveLinesMap] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number>(serverNow);

  // Store previous GPS coordinates per vehicle_ref to calculate live delta speed & bearing
  const prevGpsRef = useRef<
    Map<string, { lat: number; lon: number; atMs: number; speedKmh: number; bearing: number | null }>
  >(new Map());

  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const LRef = useRef<typeof import("leaflet") | null>(null);
  const routeLayerRef = useRef<LayerGroup | null>(null);
  const busLayerRef = useRef<LayerGroup | null>(null);
  const meLayerRef = useRef<LayerGroup | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [followBus, setFollowBus] = useState(false);
  const busMarkersRef = useRef<
    Map<string, { marker: LeafletMarker; lat: number; lon: number; rafId?: number }>
  >(new Map());
  const routeLineKeyRef = useRef<string>("");

  // Support direct links like /buses?line=455 or /buses#line-455
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const qLine = params.get("line");
    const hLine = window.location.hash.replace(/^#(?:line-)?/, "");
    const target = decodeURIComponent(qLine || hLine || "").trim();
    if (target && busLines.some((l) => l.number === target)) {
      const nextInfo = lineInfo(target);
      const firstDir = nextInfo?.dirs[0];
      setSelectedLine(target);
      setDir(firstDir?.dir ?? "1");
      setSelectedStop(firstDir?.stops[0]?.[0] ?? "");
      setSelectedVehicleRef("");
    }
  }, []);

  useEffect(() => {
    setNow(Date.now());
    const clockId = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(clockId);
  }, []);

  const filteredLines = useMemo(() => {
    const q = busQuery.trim().toLowerCase();
    let list = busLines.filter((l) => {
      if (scopeFilter === "city" && l.scope !== "city") return false;
      if (scopeFilter === "between" && l.scope !== "between") return false;
      if (scopeFilter === "live" && (activeLinesMap[l.number] ?? 0) === 0) return false;
      if (q) {
        const hay = [l.number, l.from, l.to, l.note ?? ""].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (scopeFilter === "live" && list.length === 0 && !q) {
      list = busLines;
    }
    return [...list].sort((a, b) => (activeLinesMap[b.number] ?? 0) - (activeLinesMap[a.number] ?? 0));
  }, [scopeFilter, busQuery, activeLinesMap]);

  // Scan key central Rahat stops to highlight which lines have live buses right now
  const scanActiveRahatLines = useCallback(async () => {
    const hubStops = ["16258", "16368", "16296", "16308", "16370", "10886", "15461", "15455", "15482", "13112"];
    try {
      const results = await Promise.allSettled(
        hubStops.map((s) => getStopLive({ data: { stop: s } })),
      );
      const counts: Record<string, Set<string>> = {};
      for (const r of results) {
        if (r.status !== "fulfilled" || !r.value.ok) continue;
        for (const v of r.value.vehicles) {
          if (!counts[v.line]) counts[v.line] = new Set();
          counts[v.line].add(v.ref);
        }
      }
      const nextMap: Record<string, number> = {};
      for (const [ln, set] of Object.entries(counts)) {
        if (set.size > 0) nextMap[ln] = set.size;
      }
      setActiveLinesMap((prev) => ({ ...prev, ...nextMap }));
    } catch {
      /* ignore background scan errors */
    }
  }, []);

  useEffect(() => {
    void scanActiveRahatLines();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void scanActiveRahatLines();
    }, 30_000);
    return () => clearInterval(id);
  }, [scanActiveRahatLines]);

  const handleSelectLine = (lineNum: string) => {
    const nextInfo = lineInfo(lineNum);
    const firstDir = nextInfo?.dirs[0];
    setSelectedLine(lineNum);
    setDir(firstDir?.dir ?? "1");
    setSelectedStop(firstDir?.stops[0]?.[0] ?? "");
    setSelectedVehicleRef("");
    setStopArrivals(null);
    for (const entry of busMarkersRef.current.values()) {
      if (entry.rafId) cancelAnimationFrame(entry.rafId);
    }
    busMarkersRef.current.clear();
    busLayerRef.current?.clearLayers();
  };

  const handleSelectDir = (nextDir: string) => {
    const dObj = info?.dirs.find((x) => x.dir === nextDir);
    setDir(nextDir);
    setSelectedStop(dObj?.stops[0]?.[0] ?? "");
    setStopArrivals(null);
  };

  // Initialize Leaflet Map once on mount
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((mod) => {
      if (cancelled || !mapEl.current || mapRef.current) return;
      const Lf = (mod as unknown as { default?: typeof mod }).default ?? mod;
      LRef.current = Lf;
      const m = Lf.map(mapEl.current, { zoomControl: false, attributionControl: true }).setView(
        [31.393, 34.756],
        13,
      );
      Lf.control.zoom({ position: "bottomleft" }).addTo(m);
      Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).addTo(m);
      routeLayerRef.current = Lf.layerGroup().addTo(m);
      busLayerRef.current = Lf.layerGroup().addTo(m);
      meLayerRef.current = Lf.layerGroup().addTo(m);
      mapRef.current = m;
      setMapReady(true);
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Draw route polyline & rich street stop markers with full info popups
  useEffect(() => {
    const Lf = LRef.current;
    if (!mapReady || !Lf || !routeLayerRef.current || !mapRef.current || !currentDir) return;
    let cancelled = false;
    routeLayerRef.current.clearLayers();
    const stopPts = currentDir.stops
      .map(([code, offset]) => ({ code, offset, s: busSchedule.stops[code] }))
      .filter((x) => Boolean(x.s));

    const lineDirKey = `${selectedLine}::${currentDir.dir}`;
    const shouldFitBounds = routeLineKeyRef.current !== lineDirKey;
    routeLineKeyRef.current = lineDirKey;

    const nextBusStopCodes = new Set(vehicles.map((v) => v.nextStopCode).filter(Boolean));

    void fetch(`/data/bus-shapes/${shapeFile(selectedLine)}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<LineShapes>) : null))
      .catch(() => null)
      .then((shapes) => {
        if (cancelled || !routeLayerRef.current || !mapRef.current) return;
        const path =
          shapes?.dirs[currentDir.dir] ??
          stopPts.map((x) => [x.s.lat, x.s.lon] as [number, number]);

        if (path.length > 0) {
          // Outer charcoal casing + inner golden street line for crisp visibility on roads
          const polyOuter = Lf.polyline(path, {
            color: "#111827",
            weight: 7,
            opacity: 0.85,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(routeLayerRef.current);

          Lf.polyline(path, {
            color: "#F5C518",
            weight: 3.5,
            opacity: 0.96,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(routeLayerRef.current);

          for (const [i, x] of stopPts.entries()) {
            const isStart = i === 0;
            const isEnd = i === stopPts.length - 1;
            const isSelected = x.code === selectedStop;
            const isNextBusStop = nextBusStopCodes.has(x.code);
            const nameAr = stopName(x.code);

            const bg = isSelected
              ? "#DC2626"
              : isNextBusStop
                ? "#16A34A"
                : isStart || isEnd
                  ? "#111827"
                  : "#FFFFFF";
            const fg = isSelected || isNextBusStop
              ? "#FFFFFF"
              : isStart || isEnd
                ? "#F5C518"
                : "#111827";
            const border = isSelected
              ? "#FFFFFF"
              : isNextBusStop
                ? "#DCFCE7"
                : "#111827";
            const size = isSelected ? 28 : isNextBusStop || isStart || isEnd ? 24 : 20;

            const plannedList = plannedArrivals(Date.now(), selectedLine, currentDir.dir, x.code, 3);
            const plannedHtml = plannedList.length
              ? plannedList
                  .map(
                    (t) =>
                      `<span dir="ltr" style="display:inline-block;background:#FEF9C3;color:#854D0E;border:1px solid #FDE047;border-radius:6px;padding:1px 6px;font-size:11px;font-weight:800;">${t}</span>`,
                  )
                  .join(" ")
              : `<span style="color:#6B7280;font-size:11px;">لا توجد رحلات قادمة اليوم</span>`;

            let distBusHtml = "";
            if (vehicles.length > 0) {
              let nearestM = Infinity;
              for (const v of vehicles) {
                const dM = Math.round(haversineKm(v.lat, v.lon, x.s.lat, x.s.lon) * 1000);
                if (dM < nearestM) nearestM = dM;
              }
              if (Number.isFinite(nearestM)) {
                const distTxt = nearestM >= 1000 ? `${(nearestM / 1000).toFixed(1)} كم` : `${nearestM} م`;
                distBusHtml = `<div style="margin-top:6px;padding:4px 8px;border-radius:8px;background:#DCFCE7;color:#15803D;font-size:11px;font-weight:800;">🚌 أقرب باص مباشر يبعد ${distTxt}</div>`;
              }
            }

            const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${x.s.lat},${x.s.lon}`;
            const wazeUrl = `https://waze.com/ul?ll=${x.s.lat},${x.s.lon}&navigate=yes`;
            const roleBadge = isStart
              ? "محطة الانطلاق"
              : isEnd
                ? "المحطة النهائية"
                : isNextBusStop
                  ? "المحطة القادمة للباص"
                  : `محطة #${i + 1}`;

            const popupHtml = `<div dir="rtl" style="padding:10px 12px;text-align:right;font-family:inherit;color:#111827;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                <span style="background:#F5C518;color:#111827;font-size:10px;font-weight:900;padding:2px 7px;border-radius:999px;">${roleBadge}</span>
                <span dir="ltr" style="font-family:monospace;font-size:11px;font-weight:800;color:#4B5563;background:#F3F4F6;padding:1px 6px;border-radius:6px;">#${x.code}</span>
              </div>
              <div style="font-size:13px;font-weight:900;line-height:1.35;margin-bottom:4px;">${nameAr}</div>
              <div style="font-size:11px;color:#4B5563;font-weight:700;margin-bottom:6px;">
                خط ${selectedLine} · +${x.offset} د من بداية المسار
              </div>
              <div style="border-top:1px solid #E5E7EB;padding-top:6px;">
                <div style="font-size:10px;font-weight:800;color:#6B7280;margin-bottom:4px;">المواعيد القادمة في هذه المحطة:</div>
                <div style="display:flex;flex-wrap:wrap;gap:4px;">${plannedHtml}</div>
              </div>
              ${distBusHtml}
              <div style="display:flex;gap:6px;margin-top:8px;padding-top:7px;border-top:1px solid #E5E7EB;">
                <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#111827;color:#FFFFFF;font-size:11px;font-weight:800;padding:5px 6px;border-radius:8px;text-decoration:none;">خرائط جوجل</a>
                <a href="${wazeUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#38BDF8;color:#0F172A;font-size:11px;font-weight:800;padding:5px 6px;border-radius:8px;text-decoration:none;">ويز Waze</a>
                <a href="/buses/stop/${x.code}" style="flex:1;text-align:center;background:#FEF9C3;color:#854D0E;font-size:11px;font-weight:800;padding:5px 6px;border-radius:8px;text-decoration:none;">مباشر</a>
              </div>
            </div>`;

            const stopMarker = Lf.marker([x.s.lat, x.s.lon], {
              icon: Lf.divIcon({
                className: "",
                html: `<div class="${isSelected ? "rp-stop-selected-ring" : ""}" style="width:${size}px;height:${size}px;border-radius:999px;background:${bg};color:${fg};border:2.5px solid ${border};box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-size:${size >= 24 ? 11 : 9.5}px;font-weight:900;cursor:pointer;line-height:1;">${i + 1}</div>`,
                iconSize: [size, size],
                iconAnchor: [size / 2, size / 2],
              }),
              zIndexOffset: isSelected ? 900 : isNextBusStop ? 800 : isStart || isEnd ? 600 : 300,
            })
              .addTo(routeLayerRef.current)
              .bindTooltip(`${i + 1}. ${nameAr} (${x.code})`, { direction: "top", offset: [0, -10] })
              .bindPopup(popupHtml, { className: "rp-bus-popup", maxWidth: 300 })
              .on("click", () => {
                setSelectedStop(x.code);
              });

            if (isSelected && !shouldFitBounds) {
              stopMarker.openPopup();
            }
          }

          if (shouldFitBounds) {
            mapRef.current.fitBounds(polyOuter.getBounds(), { padding: [30, 30] });
          }
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, selectedLine, currentDir, selectedStop, vehicles.length]);
  // Enrich raw SIRI vehicles with real license plate, live speed (km/h), bearing, next stop & ETA
  const enrichVehicles = useCallback(
    async (rawList: RawVehicle[]): Promise<EnrichedVehicle[]> => {
      const nowMs = Date.now();
      const dirStops = (currentDir?.stops ?? [])
        .map(([code, offset]) => ({ code, offset, s: busSchedule.stops[code] }))
        .filter((x) => Boolean(x.s));

      const enriched = await Promise.all(
        rawList.map(async (v) => {
          const atMs = Date.parse(v.at) || nowMs;
          const prev = prevGpsRef.current.get(v.ref);

          // 1. Compute speed & bearing from consecutive GPS pings if position changed
          let deltaSpeedKmh: number | null = null;
          let deltaBearing: number | null = prev?.bearing ?? null;
          if (prev) {
            const distKm = haversineKm(prev.lat, prev.lon, v.lat, v.lon);
            const dtHours = Math.abs(atMs - prev.atMs) / 3_600_000;
            if (distKm > 0.005 && dtHours > 0.0005 && dtHours < 0.25) {
              const s = Math.round(distKm / dtHours);
              if (s >= 0 && s <= 125) deltaSpeedKmh = s;
              deltaBearing = computeBearing(prev.lat, prev.lon, v.lat, v.lon);
            } else if (distKm <= 0.005 && Math.abs(nowMs - prev.atMs) < 45_000) {
              deltaSpeedKmh = prev.speedKmh;
            }
          }

          // 2. Query OpenBus Stride SIRI API for official sensor velocity & trip metadata
          const stride = await fetchStrideVehicleTelemetry(v.ref);

          // 3. Determine closest/upcoming stop on the route & distance in meters
          let closestIdx = 0;
          let minDistKm = Infinity;
          for (let i = 0; i < dirStops.length; i++) {
            const dKm = haversineKm(v.lat, v.lon, dirStops[i].s.lat, dirStops[i].s.lon);
            if (dKm < minDistKm) {
              minDistKm = dKm;
              closestIdx = i;
            }
          }
          const nextIdx = Math.min(dirStops.length - 1, closestIdx + (minDistKm < 0.08 ? 1 : 0));
          const nextStop = dirStops[nextIdx] ?? dirStops[0];
          const distToNextKm = nextStop
            ? haversineKm(v.lat, v.lon, nextStop.s.lat, nextStop.s.lon)
            : null;
          const distToNextStopM =
            distToNextKm !== null ? Math.max(10, Math.round(distToNextKm * 1000)) : null;

          // Final real speed in km/h (prefer Stride sensor velocity, then GPS delta speed)
          const finalSpeedKmh =
            stride.speedKmh !== null && stride.speedKmh > 0
              ? stride.speedKmh
              : deltaSpeedKmh !== null
                ? deltaSpeedKmh
                : stride.speedKmh ?? 0;

          const finalBearing = stride.bearing ?? deltaBearing;

          prevGpsRef.current.set(v.ref, {
            lat: v.lat,
            lon: v.lon,
            atMs,
            speedKmh: finalSpeedKmh,
            bearing: finalBearing,
          });

          const effectiveSpeedForEta = Math.max(18, finalSpeedKmh || 28);
          const etaMinutes =
            distToNextKm !== null
              ? Math.max(0, Math.round((distToNextKm / effectiveSpeedForEta) * 60))
              : null;

          return {
            ...v,
            plateFormatted: formatLicensePlate(v.ref),
            speedKmh: finalSpeedKmh,
            bearing: finalBearing,
            compassAr: compassLabelAr(finalBearing),
            nextStopCode: nextStop?.code ?? "",
            nextStopName: nextStop ? stopName(nextStop.code) : tr("على مسار الخط"),
            distToNextStopM,
            etaMinutes,
            scheduledStart: stride.scheduledStart,
            distanceTraveledKm: stride.distanceTraveledKm,
            signalAgeSec: Math.max(1, Math.round((nowMs - atMs) / 1000)),
            operatorName: tr("شركة غاليم (Galim · مشغّل 23)"),
          };
        }),
      );

      return enriched;
    },
    [currentDir],
  );

  // Fetch live vehicles for the selected line every 10s
  const refreshVehicles = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await getLineVehicles({ data: { line: selectedLine } });
      const enriched = await enrichVehicles(res.vehicles);
      setVehicles(enriched);
      setActiveLinesMap((prev) => ({
        ...prev,
        [selectedLine]: enriched.length,
      }));
      setSelectedVehicleRef((prev) =>
        enriched.some((v) => v.ref === prev) ? prev : (enriched[0]?.ref ?? ""),
      );
      setStatus(res.ok ? "ok" : "error");
      setLastUpdatedMs(res.now || Date.now());
    } catch {
      setStatus("error");
    }
  }, [selectedLine, enrichVehicles]);

  useEffect(() => {
    void refreshVehicles();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void refreshVehicles();
    }, 10_000);
    return () => clearInterval(id);
  }, [refreshVehicles]);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.ref === selectedVehicleRef) ?? vehicles[0] ?? null,
    [vehicles, selectedVehicleRef],
  );

  // Render & smoothly animate live moving bus markers on the Leaflet map with SIRI feed
  useEffect(() => {
    const Lf = LRef.current;
    if (!mapReady || !Lf || !busLayerRef.current) return;
    const layer = busLayerRef.current;
    const activeRefs = new Set(vehicles.map((v) => v.ref));

    // Remove stale bus markers that stopped reporting
    for (const [refKey, entry] of busMarkersRef.current.entries()) {
      if (!activeRefs.has(refKey)) {
        if (entry.rafId) cancelAnimationFrame(entry.rafId);
        layer.removeLayer(entry.marker);
        busMarkersRef.current.delete(refKey);
      }
    }

    for (const v of vehicles) {
      const isSelected = activeVehicle?.ref === v.ref;
      const speedBadge = v.speedKmh > 0 ? `${v.speedKmh} كم/س` : "في محطة";
      const arrowDeg = typeof v.bearing === "number" ? Math.round(v.bearing) : 0;
      const showArrow = typeof v.bearing === "number";

      const iconHtml = `<div style="position:relative;display:inline-flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);cursor:pointer;">
        <div style="position:relative;display:flex;align-items:center;justify-content:center;">
          <span class="rp-bus-radar-ring" style="position:absolute;width:36px;height:36px;border-radius:999px;background:rgba(34,197,94,0.45);pointer-events:none;"></span>
          <div style="position:relative;display:inline-flex;align-items:center;gap:5px;background:${isSelected ? "#111827" : "#F5C518"};color:${isSelected ? "#F5C518" : "#111827"};font-weight:900;font-size:12px;padding:5px 10px;border-radius:999px;border:2.5px solid #111827;box-shadow:0 6px 16px rgba(0,0,0,0.34);white-space:nowrap;">
            <span style="width:8px;height:8px;border-radius:999px;background:#22C55E;box-shadow:0 0 0 2px rgba(34,197,94,0.35);display:inline-block;"></span>
            <span>🚌 ${selectedLine}</span>
            ${showArrow ? `<span style="display:inline-block;transform:rotate(${arrowDeg}deg);font-size:11px;line-height:1;">▲</span>` : ""}
            <span style="opacity:0.35">|</span>
            <span dir="ltr">${speedBadge}</span>
          </div>
        </div>
        <div dir="ltr" style="margin-top:2px;background:#FACC15;color:#111827;font-family:monospace;font-weight:900;font-size:10px;padding:1px 6px;border-radius:4px;border:1.5px solid #111827;box-shadow:0 2px 5px rgba(0,0,0,0.25);white-space:nowrap;">
          IL ${v.plateFormatted}
        </div>
      </div>`;

      const busIcon = Lf.divIcon({
        className: "",
        html: iconHtml,
        iconSize: [128, 52],
        iconAnchor: [64, 26],
      });

      const busPopupHtml = `<div dir="rtl" style="padding:10px 12px;text-align:right;font-family:inherit;color:#111827;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <span style="display:inline-flex;align-items:center;gap:4px;background:#DCFCE7;color:#15803D;font-size:10px;font-weight:900;padding:2px 8px;border-radius:999px;">🟢 بث مباشر GPS</span>
          <span dir="ltr" style="background:#FACC15;color:#111827;font-family:monospace;font-size:11px;font-weight:900;padding:1px 6px;border-radius:4px;border:1px solid #111827;">IL ${v.plateFormatted}</span>
        </div>
        <div style="font-size:13px;font-weight:900;margin-bottom:6px;">حافلة خط ${selectedLine} · غاليم</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;margin-bottom:6px;">
          <div style="background:#F9FAFB;padding:5px 7px;border-radius:8px;border:1px solid #E5E7EB;">
            <div style="color:#6B7280;font-size:10px;">السرعة الحالية</div>
            <div style="font-weight:900;">${speedBadge}</div>
          </div>
          <div style="background:#F9FAFB;padding:5px 7px;border-radius:8px;border:1px solid #E5E7EB;">
            <div style="color:#6B7280;font-size:10px;">الاتجاه</div>
            <div style="font-weight:900;">${v.compassAr}</div>
          </div>
        </div>
        <div style="background:#FEF9C3;border:1px solid #FDE047;border-radius:8px;padding:6px 8px;font-size:11px;">
          <div style="color:#854D0E;font-size:10px;font-weight:800;">المحطة القادمة:</div>
          <div style="font-weight:900;color:#111827;">${v.nextStopName}</div>
          <div style="color:#713F12;font-weight:700;margin-top:2px;">
            ${v.distToNextStopM !== null ? `يبعد ${v.distToNextStopM} م` : ""}${v.etaMinutes !== null ? ` · الوصول خلال ~${v.etaMinutes} د` : ""}
          </div>
        </div>
        <div style="margin-top:6px;font-size:10px;color:#6B7280;font-weight:700;">آخر إشارة قبل ${v.signalAgeSec} ثانية</div>
      </div>`;

      const existing = busMarkersRef.current.get(v.ref);
      if (existing) {
        existing.marker.setIcon(busIcon);
        existing.marker.setZIndexOffset(isSelected ? 2200 : 1200);
        existing.marker.setPopupContent(busPopupHtml);
        const fromLat = existing.lat;
        const fromLon = existing.lon;
        const toLat = v.lat;
        const toLon = v.lon;
        if (Math.abs(fromLat - toLat) > 0.00001 || Math.abs(fromLon - toLon) > 0.00001) {
          if (existing.rafId) cancelAnimationFrame(existing.rafId);
          const startTs = performance.now();
          const durationMs = 1500;
          const step = (nowTs: number) => {
            const p = Math.min(1, (nowTs - startTs) / durationMs);
            const ease = 1 - Math.pow(1 - p, 3);
            const curLat = fromLat + (toLat - fromLat) * ease;
            const curLon = fromLon + (toLon - fromLon) * ease;
            existing.marker.setLatLng([curLat, curLon]);
            existing.lat = curLat;
            existing.lon = curLon;
            if (p < 1) {
              existing.rafId = requestAnimationFrame(step);
            } else {
              existing.rafId = undefined;
            }
          };
          existing.rafId = requestAnimationFrame(step);
        }
      } else {
        const marker = Lf.marker([v.lat, v.lon], {
          icon: busIcon,
          zIndexOffset: isSelected ? 2200 : 1200,
        })
          .addTo(layer)
          .bindTooltip(
            `خط ${selectedLine} · لوحة ${v.plateFormatted} · ${speedBadge} · القادمة: ${v.nextStopName}`,
            { direction: "top", offset: [0, -18] },
          )
          .bindPopup(busPopupHtml, { className: "rp-bus-popup", maxWidth: 290 })
          .on("click", () => {
            setSelectedVehicleRef(v.ref);
            mapRef.current?.setView([v.lat, v.lon], 16, { animate: true });
          });
        busMarkersRef.current.set(v.ref, { marker, lat: v.lat, lon: v.lon });
      }

      if (followBus && isSelected && mapRef.current) {
        mapRef.current.panTo([v.lat, v.lon], { animate: true, duration: 1.2 });
      }
    }
  }, [vehicles, activeVehicle, mapReady, selectedLine, followBus]);
  // Fetch arrivals for the currently selected stop
  const loadStopArrivals = useCallback(async (stopCode: string) => {
    if (!stopCode) return;
    setLoadingStop(true);
    try {
      setStopArrivals(await getArrivals({ data: { stop: stopCode } }));
    } catch {
      setStopArrivals({ ok: false, now: Date.now(), stop: stopCode, arrivals: [] });
    } finally {
      setLoadingStop(false);
    }
  }, []);

  useEffect(() => {
    if (selectedStop) void loadStopArrivals(selectedStop);
  }, [selectedStop, loadStopArrivals]);

  const focusStopOnMap = (code: string) => {
    setSelectedStop(code);
    const s = busSchedule.stops[code];
    if (s && mapRef.current) {
      mapRef.current.setView([s.lat, s.lon], 16, { animate: true });
    }
  };

  const locateMe = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const Lf = LRef.current;
        if (!Lf || !meLayerRef.current || !mapRef.current) return;
        meLayerRef.current.clearLayers();
        const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        Lf.circleMarker(p, {
          radius: 9,
          color: "#ffffff",
          weight: 3,
          fillColor: "#1a73e8",
          fillOpacity: 1,
        })
          .addTo(meLayerRef.current)
          .bindTooltip(tr("موقعك الحالي"));
        mapRef.current.setView(p, 15, { animate: true });

        if (currentDir) {
          let best = "";
          let bestD = Infinity;
          for (const [code] of currentDir.stops) {
            const s = busSchedule.stops[code];
            if (!s) continue;
            const d =
              (s.lat - pos.coords.latitude) ** 2 + ((s.lon - pos.coords.longitude) * 0.85) ** 2;
            if (d < bestD) {
              bestD = d;
              best = code;
            }
          }
          if (best) setSelectedStop(best);
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const today = israelClock(now).date;
  const dates = useMemo(() => scheduleDates.filter((d) => d >= today).slice(0, 7), [today]);
  const [selectedDate, setSelectedDate] = useState<string>(dates[0] ?? today);
  const activeDate = dates.includes(selectedDate) ? selectedDate : (dates[0] ?? today);
  const nowMinutes = israelClock(now).minutes;

  const stopLiveForLine =
    stopArrivals?.stop === selectedStop
      ? stopArrivals.arrivals.filter((a) => a.line === selectedLine && a.live)
      : [];
  const stopPlanned = selectedStop
    ? plannedArrivals(now, selectedLine, currentDir?.dir ?? dir, selectedStop, 4)
    : [];

  const otherActiveLines = Object.entries(activeLinesMap).filter(
    ([ln, count]) => count > 0 && ln !== selectedLine,
  );

  return (
    <Shell>
      <LocalBannerSlot placement="buses_banner" className="mb-3" />
      {/* Header Bar — Quick Departures Board Style */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-2xl bg-primary text-ink shadow-2xs">
            <Bus className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              {tr("باصات رهط · لوحة المواعيد السريعة")}
            </h1>
            <p className="text-xs font-semibold text-muted">
              {tr("مواعيد وخطوط غاليم والتتبع الحي عبر نظام وزارة المواصلات (SIRI)")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href={`tel:${galimPhone.replaceAll("-", "")}`}
            className="chip text-xs font-extrabold"
          >
            <Phone className="size-3.5" aria-hidden />
            {tr("غاليم")} {trv(galimPhone)}
          </a>
          <a
            href={galimSource}
            target="_blank"
            rel="noopener noreferrer"
            className="chip text-xs"
          >
            {tr("المشغّل")}
          </a>
        </div>
      </div>

      {/* Search Bar */}
      <label className="search-field mb-3 block">
        <span className="sr-only">{tr("ابحث عن رقم خط أو محطة")}</span>
        <Search className="size-5" aria-hidden />
        <input
          type="search"
          className="field"
          value={busQuery}
          onChange={(e) => setBusQuery(e.target.value)}
          placeholder={tr("ابحث عن رقم خط، حي، أو وجهة (مثل: 1، 440، بئر السبع)...")}
        />
      </label>

      {/* Two Golden Shortcut Cards: Rav-Kav & Nearest Stop */}
      <div className="mb-3 grid grid-cols-2 gap-2.5">
        <Link
          to="/buses/ravkav"
          className="flex items-center gap-2.5 rounded-2xl border border-primary/70 bg-primary-soft/60 p-3 shadow-2xs transition hover:bg-primary-soft"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper text-primary-ink shadow-2xs">
            <CreditCard className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-xs font-extrabold text-ink">{tr("شحن راف كاف")}</span>
            <span className="block truncate text-[10px] font-semibold text-muted">{tr("تعبئة الرصيد والاشتراكات")}</span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => {
            locateMe();
            document.getElementById("live-bus-map-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="flex items-center gap-2.5 rounded-2xl border border-primary/70 bg-primary-soft/60 p-3 text-start shadow-2xs transition hover:bg-primary-soft"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper text-primary-ink shadow-2xs">
            <LocateFixed className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-xs font-extrabold text-ink">{tr("أقرب محطة إليّ")}</span>
            <span className="block truncate text-[10px] font-semibold text-muted">{tr("تحديد الموقع الحالي")}</span>
          </div>
        </button>
      </div>

      {/* Filter Pills Row */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(
          [
            { key: "live", label: "النشطة الآن 🟢" },
            { key: "all", label: "كل الخطوط" },
            { key: "city", label: "داخلي رهط (1–6)" },
            { key: "between", label: "بئر السبع والنقب" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setScopeFilter(tab.key)}
            className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
              scopeFilter === tab.key
                ? "bg-primary text-ink shadow-2xs"
                : "border border-line bg-paper text-muted hover:text-ink"
            }`}
          >
            {tr(tab.label)}
          </button>
        ))}
      </div>

      {/* 1. DEPARTURES-FIRST BUS LINE CARDS */}
      <section className="mb-4" aria-label={tr("بطاقات خطوط الباصات المباشرة")}>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {filteredLines.map((l) => {
            const active = l.number === selectedLine;
            const liveCount = activeLinesMap[l.number] ?? 0;
            const lineDeps = departures(activeDate, l.number, "1");
            const lineMins = toMinutes(lineDeps);
            const nextIdx = lineMins.findIndex((m) => m >= nowMinutes);
            const nextDep = nextIdx >= 0 ? lineDeps[nextIdx] : (lineDeps[0] ?? null);
            const minsLeft = nextIdx >= 0 ? lineMins[nextIdx] - nowMinutes : null;
            return (
              <div
                key={l.number}
                onClick={() => handleSelectLine(l.number)}
                className={`stamp flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                  active
                    ? "border-primary bg-primary-soft/25 shadow-sm ring-2 ring-primary/40"
                    : "border-line bg-paper hover:border-primary/60"
                }`}
              >
                {/* Golden Line Number Badge */}
                <div className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-lg font-black text-ink shadow-2xs">
                  <span>{trv(l.number)}</span>
                  {liveCount > 0 ? (
                    <span
                      title={tr("{0} باص مباشر الآن", liveCount)}
                      className="absolute -top-1 -start-1 size-3 rounded-full bg-[#22C55E] ring-2 ring-paper"
                    />
                  ) : null}
                </div>

                {/* Route Info & Live Countdown */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-extrabold text-ink">
                      {l.scope === "city"
                        ? tr("خط {0} الداخلي", l.number)
                        : `${tr("خط")} ${trv(l.number)} • ${trv(l.to)}`}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] font-bold text-muted">
                    {trv(l.from)} ← {trv(l.to)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {liveCount > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                        <span className="size-1.5 animate-pulse rounded-full bg-[#22C55E]" />
                        {tr("{0} مباشر الآن", liveCount)}
                      </span>
                    ) : null}
                    {nextDep ? (
                      <span dir="ltr" className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[10px] font-extrabold text-ink">
                        {minsLeft !== null && minsLeft >= 0 && minsLeft <= 60
                          ? tr("بعد {0} د", Math.max(1, minsLeft))
                          : nextDep}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Quick Map Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectLine(l.number);
                    setTimeout(() => {
                      document.getElementById("live-bus-map-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 80);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-extrabold text-ink shadow-2xs transition hover:brightness-95"
                >
                  <MapIcon className="size-3.5" aria-hidden />
                  <span>{tr("خريطة")}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <div id="live-bus-map-panel" className="scroll-mt-4" />
      {/* 2. LIVE INTERACTIVE MAP & REAL-TIME BUS TELEMETRY CARD */}
      <section className="stamp mt-4 overflow-hidden p-0" aria-label={tr("الخريطة المباشرة للخط")}>
        {/* Map Header: Line Route + Direction Switcher */}
        <div className="border-b border-line bg-paper p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-ink px-3 py-1.5 text-sm font-extrabold text-paper">
                {tr("خط")} {trv(selectedLine)}
              </span>
              <div>
                <h2 className="text-base font-extrabold">
                  {meta ? `${trv(meta.from)} ↔ ${trv(meta.to)}` : `${tr("خط")} ${trv(selectedLine)}`}
                </h2>
                <p className="text-xs font-semibold text-muted">
                  {vehicles.length > 0
                    ? tr(
                        "🟢 {0} باص حقيقي يبث موقعه وسرعته ورقم لوحته الآن على الخط",
                        vehicles.length,
                      )
                    : status === "loading"
                      ? tr("جاري الاتصال بنظام وزارة المواصلات (SIRI) لجلب بيانات الباص…")
                      : tr("لا يوجد باص يبث إشارة GPS على هذا الخط في هذه اللحظة")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {vehicles.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    const next = !followBus;
                    setFollowBus(next);
                    if (next && activeVehicle && mapRef.current) {
                      mapRef.current.setView([activeVehicle.lat, activeVehicle.lon], 16, { animate: true });
                    }
                  }}
                  className={
                    followBus
                      ? "inline-flex items-center gap-1 rounded-xl bg-[#16A34A] px-2.5 py-1.5 text-xs font-extrabold text-white shadow-2xs"
                      : "btn btn-ghost px-2.5 py-1.5 text-xs"
                  }
                  title={tr("تتبّع حركة الحافلة تلقائياً على الخريطة")}
                >
                  <Radio className={`size-3.5 ${followBus ? "animate-pulse" : ""}`} aria-hidden />
                  {followBus ? tr("جاري التتبّع") : tr("تتبّع الحافلة")}
                </button>
              ) : null}
              <button
                type="button"
                onClick={locateMe}
                className="btn btn-ghost px-2.5 py-1.5 text-xs"
                title={tr("موقعي وأقرب محطة")}
              >
                <LocateFixed className="size-4" aria-hidden />
                {tr("أقرب محطة لي")}
              </button>
              <button
                type="button"
                onClick={() => void refreshVehicles()}
                className="btn btn-ghost px-2.5 py-1.5 text-xs"
                title={tr("تحديث بيانات الباص المباشرة")}
              >
                <RefreshCw className={`size-4 ${status === "loading" ? "animate-spin" : ""}`} aria-hidden />
              </button>
              <Link
                to="/buses/map/$line"
                params={{ line: selectedLine }}
                className="btn btn-ghost px-2.5 py-1.5 text-xs"
                title={tr("ملء الشاشة")}
              >
                <Maximize2 className="size-4" aria-hidden />
              </Link>
            </div>
          </div>

          {/* Direction selector pills */}
          {info && info.dirs.length > 1 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {info.dirs.map((dItem) => (
                <button
                  key={dItem.dir}
                  type="button"
                  onClick={() => handleSelectDir(dItem.dir)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    dItem.dir === currentDir?.dir
                      ? "bg-ink text-paper shadow-2xs"
                      : "border border-line bg-surface text-ink hover:bg-primary-soft"
                  }`}
                >
                  <Navigation className="size-3.5" aria-hidden />
                  {tr("اتجاه إلى:")} {stopName(dItem.to)}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Leaflet Live Map Container */}
        <div className="relative h-[380px] w-full sm:h-[440px]">
          <div ref={mapEl} className="absolute inset-0 z-10" dir="ltr" />
          <div className="pointer-events-none absolute start-3 top-3 z-20 rounded-xl bg-paper/95 px-3 py-1.5 text-xs font-extrabold shadow-md">
            🚌 {tr("خط")} {trv(selectedLine)} · {currentDir ? `${tr("إلى")} ${stopName(currentDir.to)}` : ""}
          </div>
        </div>

        {/* ==================== REAL-TIME BUS TELEMETRY DASHBOARD ==================== */}
        <div className="border-t border-line bg-paper p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-emerald-500/15 text-emerald-700">
                <Radio className="size-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-ink">
                  {tr("بيانات الباص المباشرة والحقيقية (نظام وزارة المواصلات SIRI)")}
                </h3>
                <p className="text-[11px] font-semibold text-muted">
                  {tr("تتحدث تلقائياً كل 10 ثوانٍ من جهاز الـ GPS المثبت في الباص")}
                </p>
              </div>
            </div>

            {vehicles.length > 1 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-muted">{tr("اختر الباص:")}</span>
                {vehicles.map((v, i) => (
                  <button
                    key={v.ref}
                    type="button"
                    onClick={() => {
                      setSelectedVehicleRef(v.ref);
                      mapRef.current?.setView([v.lat, v.lon], 16, { animate: true });
                    }}
                    className={`rounded-xl px-3 py-1 text-xs font-extrabold transition ${
                      activeVehicle?.ref === v.ref
                        ? "bg-ink text-paper shadow-xs"
                        : "border border-line bg-surface text-ink hover:bg-primary-soft"
                    }`}
                  >
                    🚌 {tr("باص")} {i + 1} ({v.plateFormatted})
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {activeVehicle ? (
            <div className="rounded-3xl border border-line bg-surface/60 p-4">
              {/* Top Row: Israeli License Plate Badge + Live Speed Gauge + Movement Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {/* 1. Official License Plate */}
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper p-3.5 shadow-2xs">
                  <span className="text-[11px] font-extrabold text-muted">
                    {tr("رقم لوحة الترخيص الحقيقي")}
                  </span>
                  <div className="mt-2 flex items-center justify-center">
                    <div
                      dir="ltr"
                      className="inline-flex w-full max-w-[210px] items-center justify-between overflow-hidden rounded-xl border-2 border-[#111827] bg-[#facc15] shadow-xs"
                    >
                      <span className="flex h-9 flex-col items-center justify-center bg-[#1d4ed8] px-2 text-[9px] font-black leading-none text-white">
                        <span>🇮🇱</span>
                        <span>IL</span>
                      </span>
                      <span className="flex-1 px-2 text-center font-mono text-base font-black tracking-wider text-[#111827]">
                        {activeVehicle.plateFormatted}
                      </span>
                    </div>
                  </div>
                  <span className="mt-1.5 text-[10px] font-bold text-muted">
                    {tr("معرّف المركبة الرسمي:")} <span dir="ltr">{activeVehicle.ref}</span>
                  </span>
                </div>

                {/* 2. Live Bus Speed (km/h) */}
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-muted">
                      {tr("سرعة الباص المباشرة")}
                    </span>
                    <Gauge className="size-4 text-primary-ink" />
                  </div>
                  <div className="my-1.5 flex items-baseline gap-2">
                    <span className="text-3xl font-black text-ink" dir="ltr">
                      {activeVehicle.speedKmh}
                    </span>
                    <span className="text-xs font-extrabold text-muted">{tr("كم/ساعة")}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`size-2 rounded-full ${
                        activeVehicle.speedKmh > 3 ? "bg-emerald-600" : "bg-amber-500"
                      }`}
                    />
                    <span className="text-[11px] font-extrabold text-ink">
                      {activeVehicle.speedKmh > 3
                        ? tr("يتحرك الآن على المسار")
                        : tr("متوقف في محطة / إشارة")}
                    </span>
                  </div>
                </div>

                {/* 3. Next Stop & Distance / ETA */}
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-muted">
                      {tr("المحطة القادمة للباص")}
                    </span>
                    <MapPin className="size-4 text-[#DC2626]" />
                  </div>
                  <p className="my-1.5 truncate text-sm font-extrabold text-ink">
                    {activeVehicle.nextStopName}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-extrabold">
                    {activeVehicle.distToNextStopM !== null ? (
                      <span className="text-muted">
                        {activeVehicle.distToNextStopM >= 1000
                          ? `${(activeVehicle.distToNextStopM / 1000).toFixed(1)} ${tr("كم")}`
                          : `${activeVehicle.distToNextStopM} ${tr("متر")}`}
                      </span>
                    ) : null}
                    {activeVehicle.etaMinutes !== null ? (
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-emerald-800">
                        {minutesLabel(activeVehicle.etaMinutes)}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* 4. Trip Metadata & Signal Freshness */}
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-paper p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold text-muted">
                      {tr("معلومات الرحلة والإشارة")}
                    </span>
                    <Activity className="size-4 text-emerald-600" />
                  </div>
                  <div className="my-1 space-y-1 text-xs font-bold text-ink">
                    <p className="flex items-center justify-between">
                      <span className="text-muted">{tr("الاتجاه:")}</span>
                      <span>
                        {activeVehicle.compassAr}
                        {activeVehicle.bearing !== null ? ` (${activeVehicle.bearing}°)` : ""}
                      </span>
                    </p>
                    {activeVehicle.scheduledStart ? (
                      <p className="flex items-center justify-between">
                        <span className="text-muted">{tr("انطلاق الرحلة:")}</span>
                        <span dir="ltr">{activeVehicle.scheduledStart}</span>
                      </p>
                    ) : null}
                    {activeVehicle.distanceTraveledKm !== null ? (
                      <p className="flex items-center justify-between">
                        <span className="text-muted">{tr("المسافة المقطوعة:")}</span>
                        <span>{activeVehicle.distanceTraveledKm} {tr("كم")}</span>
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-1.5 text-[10px] font-extrabold text-muted">
                    <span>
                      {tr("آخر إشارة:")}{" "}
                      {activeVehicle.signalAgeSec < 60
                        ? tr("قبل {0} ث", activeVehicle.signalAgeSec)
                        : tr("قبل {0} د", Math.round(activeVehicle.signalAgeSec / 60))}
                    </span>
                    <MapChoices
                      target={{ lat: activeVehicle.lat, lon: activeVehicle.lon }}
                      googleUrl={gmapsPlace(activeVehicle.lat, activeVehicle.lon)}
                    />
                  </div>
                </div>
              </div>

              {/* Extra Bottom Strip: Operator, Exact GPS Coordinates, Focus Button */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs font-bold text-muted">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-ink">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    {activeVehicle.operatorName}
                  </span>
                  <span className="inline-flex items-center gap-1" dir="ltr">
                    <Compass className="size-3.5" />
                    GPS: {activeVehicle.lat.toFixed(5)}, {activeVehicle.lon.toFixed(5)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {tr("توقيت الإشارة:")}{" "}
                    {new Date(activeVehicle.at).toLocaleTimeString("ar-u-nu-latn", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      timeZone: "Asia/Jerusalem",
                    })}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    mapRef.current?.setView([activeVehicle.lat, activeVehicle.lon], 16, {
                      animate: true,
                    })
                  }
                  className="rounded-xl bg-ink px-3 py-1.5 text-xs font-extrabold text-paper transition hover:opacity-90"
                >
                  🎯 {tr("تتبّع الباص على الخريطة")}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface/50 p-4 text-center">
              <p className="text-sm font-extrabold text-ink">
                {status === "loading"
                  ? tr("جاري البحث عن الباصات النشطة على خط {0} في نظام وزارة المواصلات…", selectedLine)
                  : tr(
                      "لا يوجد باص يبث إشارة GPS مباشرة على خط {0} في هذه اللحظة (الخط خارج أوقات الرحلات الجارية حالياً).",
                      selectedLine,
                    )}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted">
                {tr(
                  "بمجرد انطلاق الباص وتشغيل جهاز SIRI، ستظهر هنا فوراً لوحة الترخيص الحقيقية وسرعة الباص وموقعه المباشر.",
                )}
              </p>

              {otherActiveLines.length > 0 ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="mb-2 text-xs font-extrabold text-emerald-800">
                    🟢 {tr("خطوط باصات في رهط يتواجد عليها باصات تبث بياناتها المباشرة الآن:")}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {otherActiveLines.map(([ln, count]) => (
                      <button
                        key={ln}
                        type="button"
                        onClick={() => handleSelectLine(ln)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                      >
                        🚌 {tr("خط")} {ln} ({count} {tr("مباشر")})
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Selected Stop Live Arrival Bar right below telemetry */}
        {selectedStop && busSchedule.stops[selectedStop] ? (
          <div className="border-t border-line bg-surface/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-muted">{tr("المحطة المحددة على الخريطة:")}</span>
                <h3 className="text-sm font-extrabold">
                  📍 {stopName(selectedStop)} <span className="text-xs text-muted">({trv(selectedStop)})</span>
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {stopLiveForLine.length > 0 ? (
                  stopLiveForLine.slice(0, 2).map((a) => (
                    <span
                      key={a.eta}
                      className="rounded-xl bg-[#16A34A] px-3 py-1 text-xs font-extrabold text-white"
                    >
                      🟢 {tr("مباشر:")} {minutesLabel(Math.round((Date.parse(a.eta) - now) / 60_000))}
                    </span>
                  ))
                ) : stopPlanned.length > 0 ? (
                  stopPlanned.slice(0, 3).map((diff) => (
                    <span
                      key={diff}
                      className="rounded-xl bg-primary px-2.5 py-1 text-xs font-extrabold text-ink"
                    >
                      🕒 {minutesLabel(diff)}
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-bold text-muted">
                    {loadingStop ? tr("جاري فحص وصول الباص…") : tr("لا توجد رحلة قريبة حالياً")}
                  </span>
                )}
              </div>
            </div>
            <div className="mt-2">
              <GmapsStopButtons
                lat={busSchedule.stops[selectedStop].lat}
                lon={busSchedule.stops[selectedStop].lon}
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. INTERACTIVE STOPS LIST FOR SELECTED LINE */}
      {currentDir ? (
        <section className="stamp mt-4 p-4" aria-label={tr("محطات الخط")}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold">
                {tr("محطات خط")} {trv(selectedLine)} ({currentDir.stops.length} {tr("محطة")})
              </h2>
              <p className="text-xs font-semibold text-muted">
                {tr("اضغط على أي محطة لتحديد موقعها على الخريطة ومعرفة متى يصل إليها الباص:")}
              </p>
            </div>
            {busSchedule.stops[currentDir.from] && busSchedule.stops[currentDir.to] ? (
              <MapChoices
                target={{
                  lat: busSchedule.stops[currentDir.to].lat,
                  lon: busSchedule.stops[currentDir.to].lon,
                  origin: busSchedule.stops[currentDir.from],
                }}
                googleUrl={gmapsTransitRoute(
                  busSchedule.stops[currentDir.from],
                  busSchedule.stops[currentDir.to],
                )}
              />
            ) : null}
          </div>

          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {currentDir.stops.map(([code], idx) => {
              const isSel = code === selectedStop;
              const isNextForBus = activeVehicle?.nextStopCode === code;
              const nextArr = plannedArrivals(now, selectedLine, currentDir.dir, code, 1)[0];
              return (
                <li key={`${code}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => focusStopOnMap(code)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-start transition ${
                      isSel
                        ? "border-ink bg-primary-soft/60 font-extrabold shadow-2xs"
                        : isNextForBus
                          ? "border-emerald-500 bg-emerald-50/70 font-extrabold"
                          : "border-line bg-surface/60 hover:bg-primary-soft/30"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                          isSel
                            ? "bg-[#DC2626] text-white"
                            : isNextForBus
                              ? "bg-emerald-600 text-white"
                              : "bg-paper text-ink"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">
                          {stopName(code)}
                          {isNextForBus ? (
                            <span className="ms-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] text-white">
                              {tr("المحطة القادمة للباص")}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[10px] font-semibold text-muted">
                          {tr("رمز المحطة:")} {trv(code)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-paper px-2.5 py-1 text-[11px] font-extrabold text-primary-ink">
                      {nextArr !== undefined ? minutesLabel(nextArr) : tr("عرض")}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {/* 4. DEPARTURE SCHEDULE FOR SELECTED LINE */}
      <section className="stamp mt-4 p-4" aria-label={tr("مواعيد انطلاق الخط")}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {tr("جدول مواعيد انطلاق خط")} {trv(selectedLine)}
          </h2>
          <div className="scroll-row gap-1.5">
            {dates.map((dStr, i) => (
              <button
                key={dStr}
                type="button"
                onClick={() => setSelectedDate(dStr)}
                className={`rounded-xl px-2.5 py-1 text-xs font-extrabold transition ${
                  activeDate === dStr
                    ? "bg-ink text-paper"
                    : "bg-surface text-muted hover:text-ink"
                }`}
              >
                {dayLabel(dStr, i)}
              </button>
            ))}
          </div>
        </div>

        {(info?.dirs ?? []).map((dItem) => {
          const times = departures(activeDate, selectedLine, dItem.dir);
          const mins = toMinutes(times);
          return (
            <div key={dItem.dir} className="mt-3 rounded-2xl bg-surface p-3.5">
              <p className="text-xs font-extrabold text-muted">
                {tr("من")} {stopName(dItem.from)} {tr("إلى")} {stopName(dItem.to)}
              </p>
              {times.length === 0 ? (
                <p className="mt-1 text-xs font-semibold text-muted">
                  {tr("لا توجد رحلات مسجلة في هذا اليوم.")}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {times.map((t, i) => {
                    const past = activeDate === today && mins[i] < nowMinutes;
                    return (
                      <span
                        key={`${t}-${i}`}
                        dir="ltr"
                        className={`rounded-lg px-2 py-0.5 text-xs font-extrabold ${
                          past ? "bg-paper/50 text-ink/35" : "bg-paper text-ink shadow-2xs"
                        }`}
                      >
                        {trv(t)}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </Shell>
  );
}
