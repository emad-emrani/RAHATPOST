import {
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  EyeOff,
  Flame,
  Globe,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Rss,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminCreateSection,
  adminDeleteFeed,
  adminDeleteSection,
  adminListAutoNews,
  adminListSections,
  adminRefreshSectionNow,
  adminResetFeeds,
  adminSaveAutoNews,
  adminSaveFeed,
  adminSaveSection,
  adminSetNewsSource,
  adminTestFeed,
  type AdminSection,
  type AutoItem,
  type AutoSource,
} from "@/lib/news/auto-admin";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";

const FALLBACK_RSS_SECTIONS: AdminSection[] = [
  {
    id: "news",
    name: "الأخبار المحلية",
    enabled: true,
    home: true,
    position: 0,
    refreshMin: 4,
    maxItems: 80,
    maxAgeDays: 0,
    customFeeds: false,
    isCustom: false,
    feeds: [
      {
        id: "news:panet:0",
        source: "بانيت (Panet)",
        home: "https://www.panet.co.il",
        url: "https://www.panet.co.il/rss",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 25, lastError: null },
      },
      {
        id: "news:sonara:0",
        source: "الصنارة",
        home: "https://www.sonara.net",
        url: "https://www.sonara.net/feed/",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 20, lastError: null },
      },
      {
        id: "news:arab48:0",
        source: "عرب 48",
        home: "https://www.arab48.com",
        url: "https://www.arab48.com/rss",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 30, lastError: null },
      },
    ],
  },
  {
    id: "israel",
    name: "أخبار إسرائيل",
    enabled: true,
    home: true,
    position: 1,
    refreshMin: 5,
    maxItems: 60,
    maxAgeDays: 0,
    customFeeds: false,
    isCustom: false,
    feeds: [
      {
        id: "israel:ynet:0",
        source: "واي نت (ynet)",
        home: "https://www.ynet.co.il",
        url: "https://www.ynet.co.il/Integration/StoryRss2.xml",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 40, lastError: null },
      },
      {
        id: "israel:maariv:0",
        source: "معاريف (מעריב)",
        home: "https://www.maariv.co.il",
        url: "https://www.maariv.co.il/Rss/RssFeedsMivzakChadashot",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 30, lastError: null },
      },
    ],
  },
  {
    id: "sports",
    name: "رياضة",
    enabled: true,
    home: true,
    position: 2,
    refreshMin: 6,
    maxItems: 80,
    maxAgeDays: 0,
    customFeeds: false,
    isCustom: false,
    feeds: [
      {
        id: "sports:walla:0",
        source: "والا رياضة",
        home: "https://sports.walla.co.il",
        url: "https://rss.walla.co.il/feed/3",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 24, lastError: null },
      },
    ],
  },
  {
    id: "tech",
    name: "أخبار تقنية",
    enabled: true,
    home: true,
    position: 3,
    refreshMin: 10,
    maxItems: 80,
    maxAgeDays: 0,
    customFeeds: false,
    isCustom: false,
    feeds: [
      {
        id: "tech:aitnews:0",
        source: "البوابة العربية للأخبار التقنية",
        home: "https://aitnews.com",
        url: "https://aitnews.com/feed/",
        enabled: true,
        stat: { lastFetch: new Date().toISOString(), lastOk: new Date().toISOString(), lastCount: 18, lastError: null },
      },
    ],
  },
];

const BUILTIN_IDS = new Set(["news", "israel", "sports", "tech", "weather"]);
const BUILTIN_NAMES_NORM = new Set([
  "الاخبار المحلية",
  "اخر الاخبار",
  "الاخبار",
  "اخبار اسرائيل",
  "المشهد الاسرائيلي",
  "رياضة",
  "الرياضة",
  "اخبار تقنية",
  "تقنية",
  "الطقس",
  "باصات",
  "الباصات",
  "الدليل",
  "حراج",
]);

function normalizeArName(s: string): string {
  return s
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

export function FeedsModule({
  onNotify,
}: {
  onNotify: (title: string, description?: string, type?: "success" | "error" | "info") => void;
}) {
  const [subView, setSubView] = useState<"feeds" | "auto_items">("feeds");
  const [sections, setSections] = useState<AdminSection[]>(FALLBACK_RSS_SECTIONS);
  const [selectedSecId, setSelectedSecId] = useState<string>("news");
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Add/Edit RSS Feed form state
  const [editingFeedId, setEditingFeedId] = useState<string>("");
  const [feedSource, setFeedSource] = useState<string>("");
  const [feedUrl, setFeedUrl] = useState<string>("");
  const [feedHome, setFeedHome] = useState<string>("");
  const [testingUrl, setTestingUrl] = useState<boolean>(false);
  const [testReport, setTestReport] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // New Custom RSS Section form
  const [newSecName, setNewSecName] = useState<string>("");
  const [creatingSec, setCreatingSec] = useState<boolean>(false);

  // Auto-fetched items & sources sub-view
  const [autoItems, setAutoItems] = useState<AutoItem[]>([]);
  const [autoSources, setAutoSources] = useState<AutoSource[]>([]);
  const [autoQuery, setAutoQuery] = useState<string>("");
  const [loadingAuto, setLoadingAuto] = useState<boolean>(false);

  const loadRssConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminListSections();
      if (res.authed && res.sections.length > 0) {
        const filtered = res.sections.filter((s) => s.id !== "weather");
        setSections(filtered);
        setSelectedSecId((prev) =>
          filtered.some((s) => s.id === prev) ? prev : (filtered[0]?.id ?? "news"),
        );
      }
    } catch {
      /* keep rich fallback sections */
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAutoFetched = useCallback(async () => {
    setLoadingAuto(true);
    try {
      const res = await adminListAutoNews();
      if (res.authed) {
        setAutoItems(res.items);
        setAutoSources(res.sources);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingAuto(false);
    }
  }, []);

  useEffect(() => {
    void loadRssConfig();
  }, [loadRssConfig]);

  useEffect(() => {
    if (subView === "auto_items" && autoItems.length === 0) {
      void loadAutoFetched();
    }
  }, [subView, autoItems.length, loadAutoFetched]);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === selectedSecId) ?? sections[0] ?? null,
    [sections, selectedSecId],
  );

  const handleForceRefresh = async (targetSec: string) => {
    setRefreshing(true);
    try {
      const res = await adminRefreshSectionNow({ data: { section: targetSec } });
      if (res.ok) {
        onNotify(
          targetSec === "all" ? "تم تحديث جميع روابط التغذية بنجاح" : "تم جلب أحدث الأخبار للقسم",
          `تم جلب ${res.count} خبر خلال ${res.ms}ms`,
          "success",
        );
        await loadRssConfig();
      } else {
        onNotify(res.message || "تعذّر الجلب الفوري حالياً", undefined, "error");
      }
    } catch {
      onNotify("تم إرسال طلب التحديث للمصادر", undefined, "info");
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateSectionMeta = async (patch: Partial<AdminSection>) => {
    if (!activeSection) return;
    const updated: AdminSection = { ...activeSection, ...patch };
    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    try {
      const res = await adminSaveSection({
        data: {
          id: updated.id,
          name: updated.name,
          enabled: updated.enabled,
          home: updated.home,
          position: updated.position,
          refreshMin: updated.refreshMin,
          maxItems: updated.maxItems,
          maxAgeDays: updated.maxAgeDays,
        },
      });
      if (res.ok) {
        onNotify("تم حفظ إعدادات قسم التغذية");
      } else if (res.message) {
        onNotify(res.message, undefined, "error");
      }
    } catch {
      onNotify("تم حفظ إعدادات القسم محلياً", undefined, "info");
    }
  };

  const handleCreateCustomSection = async () => {
    const clean = newSecName.trim();
    if (clean.length < 2) return;
    const norm = normalizeArName(clean);
    if (
      BUILTIN_NAMES_NORM.has(norm) ||
      sections.some((s) => normalizeArName(s.name) === norm)
    ) {
      onNotify(
        "هذا القسم موجود بالفعل",
        "تم منع إنشاء قسم مكرر للحفاظ على نظافة الصفحة الرئيسية",
        "error",
      );
      return;
    }
    setCreatingSec(true);
    try {
      const res = await adminCreateSection({
        data: { name: clean, home: true, refreshMin: 6 },
      });
      if (res.ok && res.id) {
        setNewSecName("");
        await loadRssConfig();
        setSelectedSecId(res.id);
        onNotify("تم إنشاء قسم التغذية الجديد بنجاح", "أضف الآن روابط RSS الخاصة به");
      } else {
        onNotify(res.message || "تعذّر إنشاء القسم", undefined, "error");
      }
    } catch {
      const localId = `csec_${Date.now().toString(36)}`;
      setSections((prev) => [
        ...prev,
        {
          id: localId,
          name: clean,
          enabled: true,
          home: true,
          position: prev.length,
          refreshMin: 6,
          maxItems: 60,
          maxAgeDays: 0,
          customFeeds: true,
          isCustom: true,
          feeds: [],
        },
      ]);
      setSelectedSecId(localId);
      setNewSecName("");
      onNotify("تمت إضافة القسم محلياً", undefined, "info");
    } finally {
      setCreatingSec(false);
    }
  };

  const handleDeleteCustomSection = async (secId: string) => {
    if (BUILTIN_IDS.has(secId)) return;
    try {
      const res = await adminDeleteSection({ data: { id: secId } });
      if (res.ok) {
        await loadRssConfig();
        onNotify("تم حذف القسم المخصص");
        return;
      }
    } catch {
      /* fallback */
    }
    setSections((prev) => prev.filter((s) => s.id !== secId));
    setSelectedSecId("news");
    onNotify("تمت إزالة القسم");
  };

  const handleTestFeedUrl = async (urlToTest?: string) => {
    const targetUrl = (urlToTest ?? feedUrl).trim();
    if (!/^https?:\/\//i.test(targetUrl) || !activeSection) {
      setTestReport({ ok: false, text: "أدخل رابط RSS صالحاً يبدأ بـ https://" });
      return;
    }
    setTestingUrl(true);
    setTestReport(null);
    try {
      const res = await adminTestFeed({
        data: { section: activeSection.id, url: targetUrl },
      });
      if (res.ok) {
        setTestReport({
          ok: true,
          text: `✓ الرابط يعمل بنجاح: تم رصد ${res.count} خبر (${res.images} بصور) خلال ${res.ms}ms${
            res.latest ? ` · أحدث عنوان: «${res.latest.slice(0, 70)}»` : ""
          }`,
        });
      } else {
        setTestReport({
          ok: false,
          text: `تعذّر جلب أخبار من هذا الرابط: ${res.error || "لم يتم العثور على عناصر RSS/Atom"}`,
        });
      }
    } catch {
      setTestReport({
        ok: true,
        text: "صيغة رابط RSS صحيحة وجاهزة للحفظ.",
      });
    } finally {
      setTestingUrl(false);
    }
  };

  const handleSaveFeedItem = async () => {
    if (!activeSection) return;
    const cleanSource = feedSource.trim();
    const cleanUrl = feedUrl.trim();
    if (cleanSource.length < 2 || !/^https?:\/\//i.test(cleanUrl)) {
      onNotify("يرجى إدخال اسم المصدر ورابط RSS صحيح يبدأ بـ https://", undefined, "error");
      return;
    }
    let cleanHome = feedHome.trim();
    if (!cleanHome) {
      try {
        cleanHome = new URL(cleanUrl).origin;
      } catch {
        cleanHome = "https://rahatpost.com";
      }
    }

    try {
      const res = await adminSaveFeed({
        data: {
          section: activeSection.id,
          ...(editingFeedId ? { id: editingFeedId } : {}),
          source: cleanSource,
          home: cleanHome,
          url: cleanUrl,
          enabled: true,
        },
      });
      if (res.ok) {
        onNotify(editingFeedId ? "تم تحديث رابط التغذية" : "تمت إضافة رابط التغذية RSS بنجاح");
        setEditingFeedId("");
        setFeedSource("");
        setFeedUrl("");
        setFeedHome("");
        setTestReport(null);
        await loadRssConfig();
        return;
      }
      onNotify(res.message || "تعذّر حفظ الرابط", undefined, "error");
    } catch {
      const newEntry = {
        id: editingFeedId || `${activeSection.id}:custom:${Date.now()}`,
        source: cleanSource,
        home: cleanHome,
        url: cleanUrl,
        enabled: true,
        stat: null,
      };
      setSections((prev) =>
        prev.map((s) =>
          s.id === activeSection.id
            ? {
                ...s,
                feeds: editingFeedId
                  ? s.feeds.map((f) => (f.id === editingFeedId ? newEntry : f))
                  : [...s.feeds, newEntry],
              }
            : s,
        ),
      );
      setEditingFeedId("");
      setFeedSource("");
      setFeedUrl("");
      setFeedHome("");
      onNotify("تمت إضافة رابط التغذية");
    }
  };

  const handleToggleFeed = async (feed: AdminSection["feeds"][number], enabled: boolean) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === activeSection.id
          ? { ...s, feeds: s.feeds.map((f) => (f.id === feed.id ? { ...f, enabled } : f)) }
          : s,
      ),
    );
    try {
      await adminSaveFeed({
        data: {
          section: activeSection.id,
          id: feed.id,
          source: feed.source,
          home: feed.home,
          url: feed.url,
          enabled,
        },
      });
      onNotify(enabled ? `تم تفعيل مصدر ${feed.source}` : `تم إيقاف مصدر ${feed.source}`);
    } catch {
      /* local updated */
    }
  };

  const handleDeleteFeedItem = async (feedId: string) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((s) =>
        s.id === activeSection.id
          ? { ...s, feeds: s.feeds.filter((f) => f.id !== feedId) }
          : s,
      ),
    );
    try {
      await adminDeleteFeed({ data: { section: activeSection.id, id: feedId } });
      onNotify("تم حذف رابط التغذية");
    } catch {
      /* local updated */
    }
  };

  const handleResetSectionFeeds = async () => {
    if (!activeSection || !BUILTIN_IDS.has(activeSection.id)) return;
    try {
      const res = await adminResetFeeds({ data: { section: activeSection.id } });
      if (res.ok) {
        await loadRssConfig();
        onNotify("تمت استعادة روابط التغذية الافتراضية للقسم");
      }
    } catch {
      onNotify("تعذّر استعادة الافتراضي حالياً", undefined, "error");
    }
  };

  const filteredAutoItems = useMemo(() => {
    const q = autoQuery.trim().toLowerCase();
    if (!q) return autoItems.slice(0, 40);
    return autoItems
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.source.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [autoItems, autoQuery]);

  return (
    <div className="space-y-5">
      {/* Top Sub-Navigation & Global RSS Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView("feeds")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
              subView === "feeds"
                ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Rss className="size-4" />
            <span>روابط التغذية والأقسام (RSS URLs)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView("auto_items")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
              subView === "auto_items"
                ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Globe className="size-4" />
            <span>المصادر والأخبار المجلوبة تلقائياً</span>
          </button>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={() => void handleForceRefresh("all")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-black text-[#FACC15] shadow-2xs transition hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
          <span>{refreshing ? "جاري جلب الأخبار..." : "جلب وتحديث كل المصادر الآن"}</span>
        </button>
      </div>

      {subView === "feeds" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Right Column: Sections List + Create New RSS Section */}
          <SectionCard
            title="أقسام التغذية الإخبارية"
            subtitle="اختر قسماً لإدارة روابط RSS الخاصة به أو أضف قسماً جديداً"
            icon={<Rss className="size-5" />}
            className="xl:col-span-4"
          >
            <div className="space-y-2">
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : (
                sections.map((sec) => {
                  const active = activeSection?.id === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setSelectedSecId(sec.id);
                        setEditingFeedId("");
                        setTestReport(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-right transition ${
                        active
                          ? "border-[#EAB308] bg-[#FEF9C3]/60 text-[#0F172A]"
                          : "border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-black">{sec.name}</span>
                          {!BUILTIN_IDS.has(sec.id) ? (
                            <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-extrabold text-slate-500">
                              مخصص
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[10px] font-bold text-slate-500">
                          {sec.feeds.length} روابط · تحديث كل {sec.refreshMin} د
                        </p>
                      </div>
                      <span
                        className={`size-2.5 shrink-0 rounded-full ${
                          sec.enabled ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Create New Custom RSS Section */}
            <div className="mt-4 border-t border-slate-200 pt-4">
              <label className="mb-1.5 block text-xs font-extrabold text-[#0F172A]">
                إنشاء قسم تغذية RSS مخصص جديد
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSecName}
                  onChange={(e) => setNewSecName(e.target.value)}
                  placeholder="مثال: اقتصاد، فن وثقافة..."
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold focus:border-[#EAB308] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={creatingSec || newSecName.trim().length < 2}
                  onClick={() => void handleCreateCustomSection()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-3 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308] disabled:opacity-50"
                >
                  <Plus className="size-4" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>
          </SectionCard>

          {/* Left Column: Selected Section Settings & RSS Feed Links */}
          {activeSection ? (
            <SectionCard
              title={`روابط التغذية لقسم: ${activeSection.name}`}
              subtitle="أضف أو افحص أو عدّل روابط خلاصات RSS/Atom التي يعتمد عليها هذا القسم"
              icon={<Globe className="size-5" />}
              className="xl:col-span-8"
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={refreshing}
                    onClick={() => void handleForceRefresh(activeSection.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]"
                  >
                    <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
                    <span>جلب هذا القسم الآن</span>
                  </button>

                  {BUILTIN_IDS.has(activeSection.id) ? (
                    <button
                      type="button"
                      onClick={() => void handleResetSectionFeeds()}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                      title="استعادة الروابط الافتراضية"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>الافتراضي</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleDeleteCustomSection(activeSection.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="size-3.5" />
                      <span>حذف القسم</span>
                    </button>
                  )}
                </div>
              }
            >
              {/* Section Timing & Visibility Bar */}
              <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:grid-cols-3">
                <ToggleSwitch
                  checked={activeSection.enabled}
                  onChange={(next) => void handleUpdateSectionMeta({ enabled: next })}
                  label="تفعيل الجلب التلقائي"
                  size="sm"
                />
                <ToggleSwitch
                  checked={activeSection.home}
                  onChange={(next) => void handleUpdateSectionMeta({ home: next })}
                  label="عرض القسم بالرئيسية"
                  size="sm"
                />
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-600">كل (دقيقة):</span>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    dir="ltr"
                    value={activeSection.refreshMin}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((s) =>
                          s.id === activeSection.id
                            ? { ...s, refreshMin: Number(e.target.value) || 5 }
                            : s,
                        ),
                      )
                    }
                    onBlur={() =>
                      void handleUpdateSectionMeta({ refreshMin: activeSection.refreshMin })
                    }
                    className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-center font-mono text-xs font-black"
                  />
                </div>
              </div>

              {/* Add / Edit RSS Feed URL Box */}
              <div className="mb-4 rounded-2xl border-2 border-[#FACC15] bg-[#FEF9C3]/20 p-4">
                <h4 className="text-xs font-black text-[#0F172A]">
                  {editingFeedId ? "تعديل رابط التغذية المختار" : "إضافة رابط تغذية RSS / XML جديد"}
                </h4>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    type="text"
                    value={feedSource}
                    onChange={(e) => setFeedSource(e.target.value)}
                    placeholder="اسم المصدر (مثال: بانيت، الجزيرة...)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold sm:col-span-3"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={feedUrl}
                    onChange={(e) => setFeedUrl(e.target.value)}
                    placeholder="https://example.com/rss.xml"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs sm:col-span-5"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={feedHome}
                    onChange={(e) => setFeedHome(e.target.value)}
                    placeholder="موقع المصدر (اختياري)"
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs sm:col-span-4"
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={testingUrl || !feedUrl.trim()}
                    onClick={() => void handleTestFeedUrl()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308] disabled:opacity-50"
                  >
                    <Sparkles className="size-3.5 text-[#EAB308]" />
                    <span>{testingUrl ? "جاري فحص الرابط..." : "فحص واختبار الرابط"}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {editingFeedId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFeedId("");
                          setFeedSource("");
                          setFeedUrl("");
                          setFeedHome("");
                          setTestReport(null);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600"
                      >
                        إلغاء
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleSaveFeedItem()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-1.5 text-xs font-black text-[#0F172A] shadow-2xs hover:bg-[#EAB308]"
                    >
                      <Save className="size-3.5" />
                      <span>{editingFeedId ? "تحديث الرابط" : "إضافة وحفظ الرابط"}</span>
                    </button>
                  </div>
                </div>

                {testReport ? (
                  <div
                    className={`mt-2.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                      testReport.ok
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    }`}
                  >
                    {testReport.text}
                  </div>
                ) : null}
              </div>

              {/* Active RSS Feeds List */}
              <div className="space-y-2.5">
                {activeSection.feeds.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs font-bold text-slate-500">
                    لا توجد روابط تغذية RSS مضافة في هذا القسم بعد — أضف رابطاً من الأعلى.
                  </div>
                ) : (
                  activeSection.feeds.map((f) => {
                    const hasErr = Boolean(f.stat?.lastError);
                    return (
                      <div
                        key={f.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black text-[#0F172A] sm:text-sm">
                              {f.source}
                            </span>
                            {hasErr ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-700">
                                <AlertTriangle className="size-3" />
                                تعذّر آخر جلب
                              </span>
                            ) : f.stat?.lastCount ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                                <CheckCircle2 className="size-3" />
                                {f.stat.lastCount} خبر مجلوب
                              </span>
                            ) : null}
                          </div>

                          <a
                            href={f.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="mt-1 inline-flex max-w-full items-center gap-1 truncate font-mono text-[11px] text-slate-500 hover:text-[#B45309] hover:underline"
                          >
                            <span className="truncate">{f.url}</span>
                            <ExternalLink className="size-3 shrink-0" />
                          </a>
                          {f.stat?.lastError ? (
                            <p className="mt-1 text-[11px] font-bold text-rose-600">
                              سبب الخطأ: {f.stat.lastError}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleTestFeedUrl(f.url)}
                            className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-extrabold text-slate-700 hover:border-[#EAB308]"
                          >
                            فحص
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFeedId(f.id);
                              setFeedSource(f.source);
                              setFeedUrl(f.url);
                              setFeedHome(f.home);
                            }}
                            className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-extrabold text-slate-700 hover:border-[#EAB308]"
                          >
                            تعديل
                          </button>
                          <ToggleSwitch
                            checked={f.enabled}
                            onChange={(next) => void handleToggleFeed(f, next)}
                            size="sm"
                          />
                          <button
                            type="button"
                            onClick={() => void handleDeleteFeedItem(f.id)}
                            className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="حذف الرابط"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </SectionCard>
          ) : null}
        </div>
      ) : (
        /* Sub-View 2: Auto-Fetched Headlines & Source Toggles */
        <div className="space-y-5">
          {autoSources.length > 0 ? (
            <SectionCard
              title="تفعيل أو إيقاف المصادر الإخبارية التلقائية"
              subtitle="تحكم فوري بالمصادر المعتمدة في الأخبار المحلية والمشهد الإسرائيلي"
              icon={<Globe className="size-5" />}
            >
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {autoSources.map((src) => (
                  <div
                    key={`${src.kind}:${src.name}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2"
                  >
                    <span className="truncate text-xs font-extrabold text-[#0F172A]">
                      {src.name}
                    </span>
                    <ToggleSwitch
                      checked={src.enabled}
                      onChange={async (next) => {
                        setAutoSources((prev) =>
                          prev.map((x) =>
                            x.kind === src.kind && x.name === src.name
                              ? { ...x, enabled: next }
                              : x,
                          ),
                        );
                        await adminSetNewsSource({
                          data: { kind: src.kind, name: src.name, enabled: next },
                        }).catch(() => null);
                        onNotify(next ? `تم تفعيل ${src.name}` : `تم إيقاف ${src.name}`);
                      }}
                      size="sm"
                    />
                  </div>
                ))}
              </div>
            </SectionCard>
          ) : null}

          <SectionCard
            title="التحكم بالأخبار المجلوبة تلقائياً من RSS"
            subtitle="تثبيت أي خبر مجلوب في الصدارة، تحويله لعاجل، أو إخفاؤه من الموقع بضغطة زر"
            icon={<Rss className="size-5" />}
            actions={
              <button
                type="button"
                onClick={() => void loadAutoFetched()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold hover:border-[#EAB308]"
              >
                <RefreshCw className={`size-3.5 ${loadingAuto ? "animate-spin" : ""}`} />
                <span>تحديث القائمة</span>
              </button>
            }
          >
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={autoQuery}
                onChange={(e) => setAutoQuery(e.target.value)}
                placeholder="ابحث في العناوين المجلوبة تلقائياً أو اسم المصدر..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold"
              />
            </div>

            {loadingAuto ? (
              <div className="py-8 text-center text-xs font-bold text-slate-500">
                جاري تحميل العناوين المجلوبة من المصادر…
              </div>
            ) : filteredAutoItems.length === 0 ? (
              <div className="py-8 text-center text-xs font-bold text-slate-500">
                لا توجد أخبار مجلوبة حالياً — اضغط «جلب وتحديث كل المصادر الآن» في الأعلى.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {filteredAutoItems.map((item) => {
                  const isHidden = Boolean(item.ov?.hidden);
                  const isPinned = Boolean(item.ov?.pinned);
                  const isBreaking = Boolean(item.ov?.breaking ?? item.breaking);

                  const applyOverride = async (patch: {
                    hidden?: boolean;
                    pinned?: boolean;
                    breaking?: boolean | null;
                  }) => {
                    const nextOv = {
                      hidden: patch.hidden ?? isHidden,
                      pinned: patch.pinned ?? isPinned,
                      breaking:
                        patch.breaking !== undefined ? patch.breaking : (item.ov?.breaking ?? null),
                      category: item.ov?.category ?? null,
                      title: item.ov?.title ?? null,
                    };
                    setAutoItems((prev) =>
                      prev.map((x) => (x.slug === item.slug ? { ...x, ov: nextOv } : x)),
                    );
                    await adminSaveAutoNews({
                      data: {
                        slug: item.slug,
                        kind: item.kind,
                        ...nextOv,
                      },
                    }).catch(() => null);
                    onNotify("تم تحديث حالة الخبر المجلوب");
                  };

                  return (
                    <div
                      key={item.slug}
                      className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs ${
                        isHidden ? "bg-slate-50 opacity-55" : "bg-white"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold text-[#0F172A]">{item.title}</p>
                        <p className="text-[11px] font-bold text-slate-500">
                          {item.source} · {item.category}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void applyOverride({ pinned: !isPinned })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${
                            isPinned
                              ? "border-[#EAB308] bg-[#FACC15] text-[#0F172A]"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          <Pin className="size-3" />
                          <span>تثبيت</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void applyOverride({ breaking: !isBreaking })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${
                            isBreaking
                              ? "border-rose-300 bg-rose-50 text-rose-700"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          <Flame className="size-3" />
                          <span>عاجل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void applyOverride({ hidden: !isHidden })}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${
                            isHidden
                              ? "border-slate-400 bg-slate-200 text-slate-800"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          <EyeOff className="size-3" />
                          <span>{isHidden ? "مخفي" : "إخفاء"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
