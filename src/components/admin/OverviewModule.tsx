import {
  Activity,
  ArrowUpRight,
  Bus,
  CheckCircle2,
  Clock,
  CloudSun,
  Flame,
  Layers,
  Newspaper,
  Send,
  Store,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type {
  AdminDashboardState,
  AdminTabId,
  BreakingNewsBarConfig,
} from "./types";

const DURATION_OPTIONS: { value: number; label: string }[] = [
  { value: 30, label: "30 دقيقة" },
  { value: 60, label: "ساعة واحدة" },
  { value: 180, label: "3 ساعات" },
  { value: 360, label: "6 ساعات" },
  { value: 720, label: "12 ساعة" },
  { value: 1440, label: "24 ساعة" },
  { value: 0, label: "مستمر حتى الإيقاف يدوياً" },
];

export function OverviewModule({
  state,
  onPublishBreaking,
  onToggleLiveService,
  onNavigateTab,
}: {
  state: AdminDashboardState;
  onPublishBreaking: (next: BreakingNewsBarConfig) => Promise<void> | void;
  onToggleLiveService: (serviceId: "buses" | "matches" | "weather", online: boolean) => void;
  onNavigateTab: (tab: AdminTabId) => void;
}) {
  const [text, setText] = useState(state.breakingNews.text);
  const [enabled, setEnabled] = useState(state.breakingNews.enabled);
  const [durationMinutes, setDurationMinutes] = useState(state.breakingNews.durationMinutes);
  const [link, setLink] = useState(state.breakingNews.link || "/news");
  const [publishing, setPublishing] = useState(false);

  const publishedCount = state.articles.filter((a) => a.status !== "draft").length;
  const pendingMerchants = state.merchantRequests.filter((r) => r.status === "pending").length;

  const handleInstantPublish = async () => {
    if (enabled && text.trim().length < 5) return;
    setPublishing(true);
    try {
      const expiresAt =
        durationMinutes > 0
          ? new Date(Date.now() + durationMinutes * 60_000).toISOString()
          : null;
      await onPublishBreaking({
        enabled,
        text: text.trim(),
        link: link.trim() || "/news",
        durationMinutes,
        expiresAt,
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. Instant Breaking News Ticker Bar Editor */}
      <div className="rounded-2xl border-2 border-[#FACC15] bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-xl bg-[#FACC15] text-[#0F172A] shadow-2xs">
              <Flame className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black text-[#0F172A] sm:text-base">
                  شريط الأخبار العاجلة الفوري
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    enabled
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      enabled ? "animate-pulse bg-emerald-500" : "bg-slate-400"
                    }`}
                  />
                  {enabled ? "مفعّل على الموقع والتطبيق" : "متوقف مؤقتاً"}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                تحديث فوري بضغطة زر يظهر أعلى الموقع وتطبيقي iOS وAndroid
              </p>
            </div>
          </div>

          <ToggleSwitch
            checked={enabled}
            onChange={(next) => {
              setEnabled(next);
              void onPublishBreaking({
                enabled: next,
                text: text.trim(),
                link: link.trim() || "/news",
                durationMinutes,
                expiresAt:
                  durationMinutes > 0
                    ? new Date(Date.now() + durationMinutes * 60_000).toISOString()
                    : null,
                updatedAt: new Date().toISOString(),
              });
            }}
            label={enabled ? "إيقاف مؤقت" : "تفعيل الشريط"}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <label className="mb-1 block text-xs font-extrabold text-slate-700">
              نص الخبر العاجل
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={240}
              placeholder="اكتب نص الخبر العاجل هنا ليظهر فوراً للزوار..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block text-xs font-extrabold text-slate-700">
              مدة العرض التلقائية
            </label>
            <div className="relative">
              <Clock className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pr-9 pl-3 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-end lg:col-span-2">
            <button
              type="button"
              disabled={publishing || (enabled && text.trim().length < 5)}
              onClick={() => void handleInstantPublish()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-black text-[#0F172A] shadow-xs transition hover:bg-[#EAB308] disabled:opacity-55"
            >
              <Send className="size-4" />
              <span>{publishing ? "جاري النشر..." : "نشر فوري"}</span>
            </button>
          </div>
        </div>

        {/* Live Ticker Preview */}
        {text.trim() ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs text-white">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 rounded-md bg-[#FACC15] px-2 py-0.5 text-[10px] font-black text-[#0F172A]">
                معاينة حية
              </span>
              <p className="truncate font-bold">{text}</p>
            </div>
            <input
              type="text"
              dir="ltr"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="/news"
              aria-label="رابط الخبر العاجل"
              className="w-28 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-mono text-slate-200 focus:border-[#FACC15] focus:outline-none"
            />
          </div>
        ) : null}
      </div>

      {/* 2. 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Visitors Today */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">زوار اليوم (رهط والنقب)</span>
            <span className="grid size-9 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              <Users className="size-4.5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#0F172A]">
              {state.kpis.visitorsToday.toLocaleString("en-US")}
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
              <ArrowUpRight className="size-3" />
              {state.kpis.visitorsTrendPct}%
            </span>
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-slate-500">
            عبر الموقع وتطبيقي iOS وAndroid
          </p>
        </div>

        {/* Active Now */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">المتواجدون الآن</span>
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Activity className="size-4.5" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="size-2.5 animate-pulse rounded-full bg-emerald-500" />
            <span className="text-2xl font-black text-[#0F172A]">
              {state.kpis.activeNow.toLocaleString("en-US")}
            </span>
            <span className="text-xs font-bold text-slate-500">زائر نشط</span>
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-slate-500">
            أعلى تفاعل: صفحة الباصات والأخبار المحلية
          </p>
        </div>

        {/* Published Articles */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">المقالات والأخبار المنشورة</span>
            <span className="grid size-9 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              <Newspaper className="size-4.5" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#0F172A]">
              {Math.max(state.kpis.publishedArticlesCount, publishedCount)}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab("articles")}
              className="text-xs font-extrabold text-[#B45309] hover:underline"
            >
              + مقال جديد
            </button>
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-slate-500">
            {state.articles.filter((a) => a.status === "draft").length} مسودات جاهزة للمراجعة
          </p>
        </div>

        {/* Live Services Health */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500">حالة الخدمات المباشرة</span>
            <span className="grid size-9 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              <Zap className="size-4.5" />
            </span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {state.kpis.services.map((srv) => (
              <div key={srv.id} className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#0F172A]">{srv.label}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    srv.online
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  <CheckCircle2 className="size-3" />
                  {srv.online ? "نشط" : "متوقف"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Live Services Quick Control + Quick Shortcuts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SectionCard
          title="التحكم الفوري بالخدمات الحية"
          subtitle="تشغيل أو إيقاف البث المباشر للباصات والمباريات والطقس بضغطة زر"
          icon={<Zap className="size-4.5" />}
          className="lg:col-span-2"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {state.kpis.services.map((srv) => {
              const Icon =
                srv.id === "buses" ? Bus : srv.id === "matches" ? Trophy : CloudSun;
              return (
                <div
                  key={srv.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="grid size-8 place-items-center rounded-lg bg-white text-[#0F172A] shadow-2xs">
                        <Icon className="size-4" />
                      </span>
                      <ToggleSwitch
                        checked={srv.online}
                        onChange={(next) => onToggleLiveService(srv.id, next)}
                        size="sm"
                      />
                    </div>
                    <h3 className="mt-2.5 text-xs font-black text-[#0F172A]">{srv.label}</h3>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">{srv.details}</p>
                  </div>
                  <p className="mt-3 text-[10px] font-bold text-slate-400">
                    آخر مزامنة: {srv.lastSync}
                  </p>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          title="وصول سريع للمهام اليومية"
          subtitle="اختصارات الإدارة الأكثر استخداماً"
          icon={<Layers className="size-4.5" />}
        >
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onNavigateTab("articles")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
            >
              <span>نشر خبر أو مقال جديد</span>
              <Newspaper className="size-4 text-[#EAB308]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("directory")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
            >
              <span>مراجعة تعديلات أصحاب المحلات</span>
              <span className="inline-flex items-center gap-1">
                {pendingMerchants > 0 ? (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-black text-white">
                    {pendingMerchants} بانتظارك
                  </span>
                ) : null}
                <Store className="size-4 text-[#EAB308]" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("buses")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
            >
              <span>إدارة خطوط باصات رهط ({state.buses.lines.length} خط)</span>
              <Bus className="size-4 text-[#EAB308]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("builder")}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
            >
              <span>ترتيب أقسام الصفحة الرئيسية</span>
              <Layers className="size-4 text-[#EAB308]" />
            </button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
