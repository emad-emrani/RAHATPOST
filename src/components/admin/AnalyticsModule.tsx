import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  ExternalLink,
  FileText,
  Globe,
  Laptop,
  MapPin,
  MessageSquare,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  adminGetGaSettings,
  adminSaveGaSettings,
  adminStats,
  adminTestGa,
  type StatsResult,
} from "@/lib/analytics/api";
import {
  formatReferrerLabel,
  formatSectionLabel,
  PLATFORM_LABELS,
  type AnalyticsRangeKey,
  type LiveAnalyticsSnapshot,
  type VisitorPlatform,
} from "@/lib/analytics/live-types";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";

const RANGE_OPTIONS: { id: AnalyticsRangeKey; label: string }[] = [
  { id: "today", label: "اليوم (توقيت رهط)" },
  { id: "7d", label: "آخر 7 أيام" },
  { id: "30d", label: "آخر 30 يوماً" },
];

function PlatformBadge({ platform }: { platform: VisitorPlatform }) {
  if (platform === "ios_app") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-black text-indigo-700">
        <Smartphone className="size-3" />
        تطبيق iOS
      </span>
    );
  }
  if (platform === "android_app") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-black text-emerald-700">
        <Smartphone className="size-3" />
        تطبيق Android
      </span>
    );
  }
  if (platform === "pwa_app") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-black text-amber-800">
        <Smartphone className="size-3" />
        تطبيق PWA
      </span>
    );
  }
  if (platform === "web_desktop") {
    return (
      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
        <Laptop className="size-3" />
        متصفح كمبيوتر
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-extrabold text-sky-700">
      <Globe className="size-3" />
      متصفح الهاتف
    </span>
  );
}

function formatDurationAr(sec: number): string {
  if (sec < 60) return `${sec} ث`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m < 60) return s > 0 ? `${m} د ${s} ث` : `${m} د`;
  const h = Math.floor(m / 60);
  return `${h} س ${m % 60} د`;
}

export function AnalyticsModule({
  snapshot,
  range,
  loading,
  autoRefresh,
  onChangeRange,
  onToggleAutoRefresh,
  onRefreshNow,
  onNotify,
}: {
  snapshot: LiveAnalyticsSnapshot | null;
  range: AnalyticsRangeKey;
  loading: boolean;
  autoRefresh: boolean;
  onChangeRange: (next: AnalyticsRangeKey) => void;
  onToggleAutoRefresh: (next: boolean) => void;
  onRefreshNow: () => void;
  onNotify?: (title: string, desc?: string, type?: "success" | "error" | "info") => void;
}) {
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [gaPanelOpen, setGaPanelOpen] = useState(false);
  const [gaPropId, setGaPropId] = useState("");
  const [gaSaEmail, setGaSaEmail] = useState("");
  const [gaSaSaved, setGaSaSaved] = useState(false);
  const [gaSaJson, setGaSaJson] = useState("");
  const [gaSaving, setGaSaving] = useState(false);
  const [gaTesting, setGaTesting] = useState(false);
  const [gaReport, setGaReport] = useState<StatsResult | null>(null);

  useEffect(() => {
    setSelectedBarIdx(null);
  }, [range]);

  useEffect(() => {
    if (!gaPanelOpen) return;
    let alive = true;
    (async () => {
      try {
        const [cfg, rep] = await Promise.all([
          adminGetGaSettings(),
          adminStats({
            data: {
              start: range === "today" ? "today" : range === "7d" ? "6daysAgo" : "29daysAgo",
              end: "today",
            },
          }),
        ]);
        if (!alive) return;
        if (cfg.authed) {
          setGaPropId(cfg.propertyId || "");
          setGaSaEmail(cfg.saEmail || "");
          setGaSaSaved(Boolean(cfg.saSaved));
        }
        setGaReport(rep);
      } catch {
        /* ignore optional GA load errors */
      }
    })();
    return () => {
      alive = false;
    };
  }, [gaPanelOpen, range]);

  const rt = snapshot?.realtime;
  const today = snapshot?.today;
  const period = snapshot?.period;
  const series = snapshot?.series ?? [];
  const platforms = snapshot?.platforms ?? [];
  const topPages = snapshot?.topPages ?? [];
  const topArticles = snapshot?.topArticles ?? [];
  const sections = snapshot?.sections ?? [];
  const referrers = snapshot?.referrers ?? [];
  const cities = snapshot?.cities ?? [];
  const internal = snapshot?.internal;

  const maxChartViews = Math.max(1, ...series.map((p) => p.views));
  const activeBar = selectedBarIdx !== null ? series[selectedBarIdx] : null;

  const fetchedClock = snapshot?.fetchedAt
    ? new Date(snapshot.fetchedAt).toLocaleTimeString("ar-EG", {
        timeZone: "Asia/Jerusalem",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--";

  const totalPeriodVis = period?.visitors ?? 0;
  const webSharePct =
    totalPeriodVis > 0
      ? Math.round(((period?.webVisitors ?? 0) / totalPeriodVis) * 1000) / 10
      : 0;
  const appsSharePct =
    totalPeriodVis > 0
      ? Math.round(((period?.appsVisitors ?? 0) / totalPeriodVis) * 1000) / 10
      : 0;

  return (
    <div className="space-y-5">
      {/* 1. Top Live Control Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-[#FACC15] text-[#0F172A] shadow-xs">
              <BarChart3 className="size-5.5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-black text-[#0F172A] sm:text-lg">
                  إحصائيات الزيارات والتطبيقات المباشرة
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                  بيانات حقيقية 100% · مباشر
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                رصد حي وفوري لكل زيارة من الموقع (الهاتف والكمبيوتر) وتطبيقي iOS وAndroid · آخر تحديث:{" "}
                <span className="font-extrabold text-[#0F172A]">{fetchedClock}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Range Tabs */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
              {RANGE_OPTIONS.map((opt) => {
                const active = range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeRange(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? "bg-[#0F172A] text-[#FACC15] shadow-2xs"
                        : "text-slate-600 hover:text-[#0F172A]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Auto-refresh 15s */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5">
              <span className="text-[11px] font-extrabold text-slate-600">تحديث كل 15 ث</span>
              <ToggleSwitch checked={autoRefresh} onChange={onToggleAutoRefresh} size="sm" />
            </div>

            <button
              type="button"
              onClick={onRefreshNow}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-black text-[#0F172A] shadow-2xs transition hover:bg-[#EAB308] disabled:opacity-60"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              <span>تحديث الآن</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. 6 Core Real KPI Cards (Realtime + Today + Website + iOS App + Android App + Pageviews) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* KPI 1: Active Now */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">المتواجدون الآن</span>
            <span className="grid size-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Activity className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span
              className={`size-2.5 rounded-full ${
                (rt?.activeNow ?? 0) > 0 ? "animate-pulse bg-emerald-500" : "bg-slate-300"
              }`}
            />
            <span className="text-2xl font-black text-[#0F172A]">
              {(rt?.activeNow ?? 0).toLocaleString("en-US")}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            آخر 15 دقيقة: {(rt?.activeLast15m ?? 0).toLocaleString("en-US")} زائر
          </p>
        </div>

        {/* KPI 2: Today Unique Visitors */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">زوار اليوم الفريدون</span>
            <span className="grid size-8 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              <Users className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {(today?.visitors ?? 0).toLocaleString("en-US")}
            </span>
            {today?.trendPct !== null && today?.trendPct !== undefined ? (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  today.trendPct >= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-rose-50 text-rose-700"
                }`}
              >
                {today.trendPct >= 0 ? (
                  <ArrowUpRight className="size-3" />
                ) : (
                  <ArrowDownRight className="size-3" />
                )}
                {Math.abs(today.trendPct)}%
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            الأمس: {(today?.yesterdayVisitors ?? 0).toLocaleString("en-US")} زائر
          </p>
        </div>

        {/* KPI 3: Website Visitors (Browser Mobile + Desktop) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">زوار الموقع (المتصفح)</span>
            <span className="grid size-8 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <Globe className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {(period?.webVisitors ?? 0).toLocaleString("en-US")}
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-sky-700">
              {webSharePct}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            نشط الآن على الموقع: {(rt?.activeWebTotal ?? 0).toLocaleString("en-US")}
          </p>
        </div>

        {/* KPI 4: iOS App Users */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">تطبيق iOS (آيفون)</span>
            <span className="grid size-8 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
              <Smartphone className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {(period?.iosVisitors ?? 0).toLocaleString("en-US")}
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">
              نشط: {(rt?.activeByPlatform.ios_app ?? 0).toLocaleString("en-US")}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            اليوم عبر iOS: {(today?.iosVisitors ?? 0).toLocaleString("en-US")}
          </p>
        </div>

        {/* KPI 5: Android App Users */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">تطبيق Android</span>
            <span className="grid size-8 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Smartphone className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {(period?.androidVisitors ?? 0).toLocaleString("en-US")}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
              نشط: {(rt?.activeByPlatform.android_app ?? 0).toLocaleString("en-US")}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            اليوم عبر Android: {(today?.androidVisitors ?? 0).toLocaleString("en-US")}
          </p>
        </div>

        {/* KPI 6: Total Pageviews & Depth */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-500">مشاهدات الصفحات</span>
            <span className="grid size-8 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <Eye className="size-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {(period?.views ?? 0).toLocaleString("en-US")}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-slate-500">
            معدل التصفح: {period?.avgViewsPerSession ?? 0} صفحة / جلسة
          </p>
        </div>
      </div>

      {/* 3. Website vs Mobile Apps (iOS / Android / PWA) Detailed Breakdown + Traffic Time-Series Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Platform Comparison (5 cols) */}
        <SectionCard
          title="زيارات الموقع مقابل التطبيقات"
          subtitle={`الموقع (${webSharePct}%) مقابل التطبيقات (${appsSharePct}%) في الفترة المحددة`}
          icon={<Smartphone className="size-4.5" />}
          className="lg:col-span-5"
        >
          <div className="space-y-3">
            {platforms.map((row) => {
              const meta = PLATFORM_LABELS[row.platform];
              const barColor =
                row.platform === "ios_app"
                  ? "bg-indigo-500"
                  : row.platform === "android_app"
                    ? "bg-emerald-500"
                    : row.platform === "pwa_app"
                      ? "bg-amber-500"
                      : row.platform === "web_desktop"
                        ? "bg-slate-600"
                        : "bg-sky-500";
              return (
                <div
                  key={row.platform}
                  className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PlatformBadge platform={row.platform} />
                      {row.activeNow > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                          <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                          {row.activeNow} متصل الآن
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs font-black text-[#0F172A]">
                      {row.visitorsRange.toLocaleString("en-US")} زائر ({row.sharePct}%)
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${Math.max(row.visitorsRange > 0 ? 4 : 0, row.sharePct)}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span>{meta.label}</span>
                    <span>
                      اليوم: {row.visitorsToday.toLocaleString("en-US")} · المشاهدات:{" "}
                      {row.viewsRange.toLocaleString("en-US")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* Interactive Hourly / Daily Traffic Chart (7 cols) */}
        <SectionCard
          title={
            range === "today"
              ? "حركة الزيارات المباشرة اليوم (ساعة بساعة - توقيت رهط)"
              : range === "7d"
                ? "حركة الزيارات خلال آخر 7 أيام"
                : "حركة الزيارات خلال آخر 30 يوماً"
          }
          subtitle="الأزرق: زيارات الموقع (المتصفح) · الذهبي: زيارات التطبيقات (iOS و Android) — اضغط على أي عمود للتفاصيل"
          icon={<TrendingUp className="size-4.5" />}
          className="lg:col-span-7"
        >
          {activeBar ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FACC15] bg-[#FEF9C3]/40 px-3.5 py-2 text-xs">
              <span className="font-black text-[#0F172A]">
                الفترة: {activeBar.label}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-extrabold">
                <span className="text-slate-800">
                  الزوار: {activeBar.visitors.toLocaleString("en-US")}
                </span>
                <span className="text-sky-700">
                  مشاهدات الموقع: {activeBar.webViews.toLocaleString("en-US")}
                </span>
                <span className="text-amber-800">
                  مشاهدات التطبيقات: {activeBar.appViews.toLocaleString("en-US")}
                </span>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex h-52 items-end gap-1 sm:gap-1.5" dir="ltr">
              {series.map((pt, idx) => {
                const totalH = Math.round((pt.views / maxChartViews) * 100);
                const appRatio = pt.views > 0 ? pt.appViews / pt.views : 0;
                const appH = Math.round(totalH * appRatio);
                const webH = Math.max(0, totalH - appH);
                const isSelected = selectedBarIdx === idx;
                const showLabel =
                  series.length <= 10 ||
                  idx % (series.length > 24 ? 4 : 3) === 0 ||
                  idx === series.length - 1;

                return (
                  <button
                    key={pt.bucket}
                    type="button"
                    onClick={() => setSelectedBarIdx(isSelected ? null : idx)}
                    title={`${pt.label} — الزوار: ${pt.visitors} | المشاهدات: ${pt.views} (الموقع: ${pt.webViews}، التطبيقات: ${pt.appViews})`}
                    className={`group flex h-full flex-1 flex-col items-center justify-end rounded-lg px-0.5 transition ${
                      isSelected ? "bg-[#FEF9C3]/70 ring-1 ring-[#EAB308]" : "hover:bg-slate-200/50"
                    }`}
                  >
                    <div className="flex w-full max-w-6 flex-1 flex-col justify-end overflow-hidden rounded-t-md">
                      {pt.views === 0 ? (
                        <div className="h-1 w-full rounded-t bg-slate-200" />
                      ) : (
                        <>
                          {appH > 0 ? (
                            <div
                              className="w-full bg-[#FACC15] transition-all duration-300"
                              style={{ height: `${Math.max(6, appH)}%` }}
                            />
                          ) : null}
                          {webH > 0 ? (
                            <div
                              className="w-full bg-sky-500 transition-all duration-300"
                              style={{ height: `${Math.max(6, webH)}%` }}
                            />
                          ) : null}
                        </>
                      )}
                    </div>
                    <span className="mt-1.5 h-3.5 text-[9px] font-bold text-slate-500">
                      {showLabel ? pt.label : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-[11px] font-extrabold text-slate-600">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-sky-500" />
                  زيارات الموقع (المتصفح)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-[#FACC15]" />
                  زيارات التطبيقات (iOS + Android + PWA)
                </span>
              </div>
              <span>
                إجمالي المشاهدات في الرسم: {(period?.views ?? 0).toLocaleString("en-US")}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* 4. Live Active Visitors Right Now (المتواجدون الآن لحظة بلحظة) */}
      <SectionCard
        title={`المتواجدون الآن في الموقع والتطبيقات (${(rt?.activeNow ?? 0).toLocaleString("en-US")} زائر نشط)`}
        subtitle="يعرض الزوار الفعليين المتصلين خلال آخر 3 دقائق مع نوع الجهاز والصفحة المفتوحة الآن ومصدر الدخول"
        icon={<Activity className="size-4.5" />}
      >
        {!rt || rt.liveSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center">
            <p className="text-xs font-black text-[#0F172A]">
              لا يوجد زوار متصلون في هذه اللحظة (خلال آخر 3 دقائق)
            </p>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              افتح واجهة موقع رهط بوست أو تطبيق iOS / Android وستظهر الجلسة الحية هنا فوراً خلال ثوانٍ دون أي أرقام وهمية.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-black text-slate-500">
                  <th className="pb-2.5 pl-3">الزائر والمنصة</th>
                  <th className="pb-2.5 px-3">الصفحة المفتوحة الآن</th>
                  <th className="pb-2.5 px-3">المدينة / المنطقة</th>
                  <th className="pb-2.5 px-3">مصدر الدخول</th>
                  <th className="pb-2.5 px-3">التصفح</th>
                  <th className="pb-2.5 pr-3">آخر نشاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rt.liveSessions.map((sess) => (
                  <tr key={sess.visitorShortId} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 pl-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-slate-400">
                          #{sess.visitorShortId}
                        </span>
                        <PlatformBadge platform={sess.platform} />
                      </div>
                      <p className="mt-0.5 text-[10px] font-bold text-slate-400">
                        {[sess.osName, sess.browserName].filter(Boolean).join(" · ")}
                      </p>
                    </td>
                    <td className="max-w-[240px] py-2.5 px-3">
                      <p className="truncate font-extrabold text-[#0F172A]">{sess.pageTitle}</p>
                      <p dir="ltr" className="truncate text-right font-mono text-[10px] text-slate-400">
                        {sess.path}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3 text-slate-400" />
                        {sess.city || sess.country || "غير محدد"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-600">
                      {formatReferrerLabel(sess.referrerSource)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-600">
                      {sess.viewsInSession} صفحة · {formatDurationAr(sess.sessionDurationSec)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                        <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                        {sess.secondsAgo <= 5 ? "الآن" : `منذ ${sess.secondsAgo} ث`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* 5. Top Read Articles + Top Visited Pages & Sections */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top Read News Articles */}
        <SectionCard
          title="أكثر الأخبار والمقالات قراءةً"
          subtitle="ترتيب الأخبار الفعلي حسب القراءات الحقيقية من الموقع والتطبيقات"
          icon={<FileText className="size-4.5" />}
        >
          {topArticles.length === 0 ? (
            <p className="rounded-xl bg-[#F8FAFC] p-4 text-center text-xs font-bold text-slate-500">
              لم تُسجَّل قراءات لمقالات فردية في هذه الفترة بعد.
            </p>
          ) : (
            <div className="space-y-2">
              {topArticles.map((art, i) => (
                <div
                  key={art.path}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#FEF9C3] text-[11px] font-black text-[#0F172A]">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={art.path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 truncate text-xs font-extrabold text-[#0F172A] hover:text-[#B45309]"
                      >
                        <span className="truncate">{art.title}</span>
                        <ExternalLink className="size-3 shrink-0 text-slate-400" />
                      </a>
                      <p className="text-[10px] font-bold text-slate-400">
                        {art.visitors.toLocaleString("en-US")} قارئ فريد
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-black text-[#0F172A] shadow-2xs">
                    {art.views.toLocaleString("en-US")} قراءة
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Top Pages Overall */}
        <SectionCard
          title="أكثر الصفحات والمسارات زيارةً"
          subtitle="جميع صفحات رهط بوست (الرئيسية، الباصات، المباريات، الدليل، الأخبار)"
          icon={<Eye className="size-4.5" />}
        >
          {topPages.length === 0 ? (
            <p className="rounded-xl bg-[#F8FAFC] p-4 text-center text-xs font-bold text-slate-500">
              ستظهر هنا أكثر الصفحات زيارةً فور بدء حركة الزوار.
            </p>
          ) : (
            <div className="space-y-2">
              {topPages.slice(0, 10).map((pg, i) => (
                <div
                  key={pg.path}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-slate-400">#{i + 1}</span>
                      <p className="truncate text-xs font-extrabold text-[#0F172A]">{pg.title}</p>
                    </div>
                    <p dir="ltr" className="truncate text-right font-mono text-[10px] text-slate-400">
                      {pg.path}
                    </p>
                  </div>
                  <div className="shrink-0 text-left">
                    <p className="text-xs font-black text-[#0F172A]">
                      {pg.views.toLocaleString("en-US")} مشاهدة
                    </p>
                    <p className="text-[10px] font-bold text-slate-500">
                      {pg.visitors.toLocaleString("en-US")} زائر
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* 6. Sections Distribution + Traffic Sources + Cities/Regions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Sections */}
        <SectionCard
          title="تفاعل الأقسام"
          subtitle="نسبة الزيارات لكل قسم في رهط بوست"
          icon={<BarChart3 className="size-4.5" />}
        >
          {sections.length === 0 ? (
            <p className="text-xs font-bold text-slate-500">لا توجد بيانات أقسام بعد.</p>
          ) : (
            <div className="space-y-2.5">
              {sections.map((sec) => (
                <div key={sec.section}>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-[#0F172A]">{formatSectionLabel(sec.section)}</span>
                    <span className="text-slate-600">
                      {sec.views.toLocaleString("en-US")} ({sec.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#EAB308]"
                      style={{ width: `${Math.max(4, sec.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Traffic Sources */}
        <SectionCard
          title="مصادر الزيارات"
          subtitle="من أين يصل الزوار إلى الموقع والتطبيق"
          icon={<Share2 className="size-4.5" />}
        >
          {referrers.length === 0 ? (
            <p className="text-xs font-bold text-slate-500">لا توجد بيانات مصادر بعد.</p>
          ) : (
            <div className="space-y-2.5">
              {referrers.map((ref) => (
                <div key={ref.name}>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="truncate text-[#0F172A]">{formatReferrerLabel(ref.name)}</span>
                    <span className="shrink-0 text-slate-600">
                      {ref.visitors.toLocaleString("en-US")} زائر ({ref.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${Math.max(4, ref.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Cities & Regions */}
        <SectionCard
          title="المدن والمناطق الجغرافية"
          subtitle="توزيع الزوار حسب شبكة الاتصال الفعلية"
          icon={<MapPin className="size-4.5" />}
        >
          {cities.length === 0 ? (
            <p className="text-xs font-bold text-slate-500">لا توجد بيانات مدن بعد.</p>
          ) : (
            <div className="space-y-2.5">
              {cities.map((c) => (
                <div key={c.name}>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span className="text-[#0F172A]">{c.name}</span>
                    <span className="text-slate-600">
                      {c.visitors.toLocaleString("en-US")} زائر ({c.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.max(4, c.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* 7. Real Database Content & Community Counters */}
      {internal ? (
        <SectionCard
          title="إحصائيات المحتوى والمجتمع الحقيقية (قاعدة بيانات رهط بوست)"
          subtitle="أرقام فعلية مباشرة من جداول قاعدة البيانات الرسمية للموقع والتطبيق"
          icon={<ShieldCheck className="size-4.5" />}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">أخبار التحرير</span>
                <FileText className="size-3.5 text-[#EAB308]" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.staffNews.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                + {internal.readerNews} أخبار القراء
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">الأعضاء المسجلون</span>
                <Users className="size-3.5 text-sky-600" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.members.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-emerald-700">
                +{internal.newMembers7d} آخر 7 أيام
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">مشتركو الإشعارات</span>
                <Bell className="size-3.5 text-amber-600" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.pushSubscribers.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-slate-400">أجهزة مفعّلة للتنبيهات</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">إعلانات الحراج</span>
                <Store className="size-3.5 text-indigo-600" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.ads.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                {internal.pending.ads} بانتظار المراجعة
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">المحلات المضافة</span>
                <Store className="size-3.5 text-emerald-600" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.businesses.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                {internal.pending.businesses} طلبات معلّقة
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-extrabold">التعليقات المعتمدة</span>
                <MessageSquare className="size-3.5 text-rose-500" />
              </div>
              <p className="mt-1.5 text-xl font-black text-[#0F172A]">
                {internal.comments.toLocaleString("en-US")}
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                {internal.pending.comments} تعليق للمراجعة
              </p>
            </div>
          </div>
        </SectionCard>
      ) : null}

      {/* 8. Optional Collapsible Google Analytics 4 (GA4) External Bridge */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => setGaPanelOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-right sm:px-5"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="size-4.5 text-slate-500" />
            <div>
              <p className="text-xs font-black text-[#0F172A] sm:text-sm">
                ربط Google Analytics 4 الإضافي (اختياري)
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                الإحصائيات أعلاه تعمل ذاتياً دون أي إعداد خارجي، ويمكنك أيضاً ربط حساب خدمة GA4 لعرض تقارير Google
              </p>
            </div>
          </div>
          {gaPanelOpen ? (
            <ChevronUp className="size-4.5 text-slate-500" />
          ) : (
            <ChevronDown className="size-4.5 text-slate-500" />
          )}
        </button>

        {gaPanelOpen ? (
          <div className="border-t border-slate-100 px-4 py-4 sm:px-5">
            {gaReport?.ga ? (
              <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 sm:grid-cols-4">
                <div>
                  <span className="text-[10px] font-extrabold text-slate-500">GA4 نشطون الآن</span>
                  <p className="text-lg font-black text-[#0F172A]">{gaReport.ga.realtime.active}</p>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-slate-500">GA4 مستخدمو اليوم</span>
                  <p className="text-lg font-black text-[#0F172A]">{gaReport.ga.quick.today.users}</p>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-slate-500">GA4 آخر 7 أيام</span>
                  <p className="text-lg font-black text-[#0F172A]">{gaReport.ga.quick.d7.users}</p>
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-slate-500">GA4 آخر 30 يوماً</span>
                  <p className="text-lg font-black text-[#0F172A]">{gaReport.ga.quick.d30.users}</p>
                </div>
              </div>
            ) : gaReport?.gaError ? (
              <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                {gaReport.gaError}
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-slate-700">
                  معرّف موقع GA4 (Property ID)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={gaPropId}
                  onChange={(e) => setGaPropId(e.target.value)}
                  placeholder="123456789"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-mono font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
                {gaSaSaved && gaSaEmail ? (
                  <p className="mt-1 text-[11px] font-bold text-emerald-700">
                    حساب الخدمة المحفوظ: {gaSaEmail}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-slate-700">
                  ملف مفتاح حساب الخدمة (Service Account JSON)
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={gaSaJson}
                  onChange={(e) => setGaSaJson(e.target.value)}
                  placeholder='{"type":"service_account","client_email":"..."}'
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px] font-mono text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={gaSaving}
                onClick={async () => {
                  setGaSaving(true);
                  try {
                    const res = await adminSaveGaSettings({
                      data: {
                        propertyId: gaPropId.trim(),
                        saJson: gaSaJson.trim() || undefined,
                      },
                    });
                    onNotify?.(
                      res.message,
                      undefined,
                      res.ok ? "success" : "error",
                    );
                    if (res.ok) setGaSaJson("");
                  } finally {
                    setGaSaving(false);
                  }
                }}
                className="rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-black text-[#FACC15] hover:bg-slate-800 disabled:opacity-55"
              >
                {gaSaving ? "جاري الحفظ..." : "حفظ إعدادات GA4"}
              </button>

              <button
                type="button"
                disabled={gaTesting}
                onClick={async () => {
                  setGaTesting(true);
                  try {
                    const res = await adminTestGa();
                    onNotify?.(res.message, undefined, res.ok ? "success" : "error");
                  } finally {
                    setGaTesting(false);
                  }
                }}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-slate-100 disabled:opacity-55"
              >
                {gaTesting ? "جاري الاختبار..." : "اختبار اتصال GA4"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
