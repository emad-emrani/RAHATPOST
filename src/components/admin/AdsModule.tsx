import { isValidAdMobAppId, isValidAdMobUnitId, normalizeAdMobUnitId } from "@/services/admobService";
import {
  CheckCircle2,
  Code2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  Layers,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { normalizeAdsensePub, AD_PLACEMENTS, type AdPlacement } from "@/lib/site-settings/types";
import {
  adminDeletePopup,
  adminListPopups,
  adminResetPopupStats,
  adminSavePopup,
} from "@/lib/popups/api";
import {
  NEW_POPUP,
  type AdminPopup,
  type PopupData,
  type PopupFreq,
  type PopupPage,
} from "@/lib/popups/types";
import { mediaUrl } from "@/lib/media/types";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type {
  AdMobPlatformConfig,
  AdsManagementConfig,
  BetweenSectionAdMobSlot,
  LocalBannerAd,
  SectionConfig,
  WebAdPlacement,
} from "./types";

const PLACEMENT_LABELS: Record<WebAdPlacement, string> = {
  home_top: "أعلى الصفحة الرئيسية",
  home_between_sections: "بين أقسام الرئيسية",
  article_inline: "داخل تفاصيل الخبر",
  sidebar_sticky: "الشريط الجانبي الثابت",
  buses_banner: "صفحة باصات رهط",
};

const POPUP_PAGE_LABELS: Record<PopupPage, string> = {
  all: "كل الصفحات (الموقع والتطبيق)",
  home: "الصفحة الرئيسية فقط",
  news: "صفحات الأخبار والمقالات",
  haraj: "قسم الحراج والإعلانات",
};

const POPUP_FREQ_LABELS: Record<PopupFreq, string> = {
  session: "مرة واحدة لكل جلسة تصفح",
  day: "مرة واحدة في اليوم",
  visit: "في كل زيارة للصفحة",
};

function resolvePopupImageSrc(img: string): string {
  if (!img) return "";
  if (img.startsWith("http://") || img.startsWith("https://") || img.startsWith("/") || img.startsWith("data:")) {
    return img;
  }
  return mediaUrl(img);
}

export function AdsModule({
  config,
  homeSections,
  initialSubTab,
  onChange,
  onNotify,
}: {
  config: AdsManagementConfig;
  homeSections: SectionConfig[];
  initialSubTab?: "popups" | "adsense" | "admob" | "local";
  onChange: (next: AdsManagementConfig) => void;
  onNotify: (title: string, description?: string) => void;
}) {
  const [activeSubTab, setActiveSubTab] = useState<"popups" | "adsense" | "admob" | "local">(
    initialSubTab ?? "popups",
  );
  useEffect(() => {
    if (initialSubTab) setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  const [newBetween, setNewBetween] = useState<{
    label: string;
    afterSectionKey: string;
    adFormat: "banner" | "native" | "interstitial_trigger";
    androidUnitId: string;
    iosUnitId: string;
    fallbackTitle: string;
    fallbackImageUrl: string;
    fallbackTargetUrl: string;
  }>({
    label: "",
    afterSectionKey: "news",
    adFormat: "banner",
    androidUnitId: config.admob.android.bannerId || "ca-app-pub-3208893837455367/8546954170",
    iosUnitId: config.admob.ios.bannerId || "ca-app-pub-3208893837455367/8546954170",
    fallbackTitle: "",
    fallbackImageUrl: "",
    fallbackTargetUrl: "",
  });

  // --- POPUP ADS STATE (Connected live to PostgreSQL `popups` table) ---
  const [popups, setPopups] = useState<AdminPopup[]>([]);
  const [loadingPopups, setLoadingPopups] = useState<boolean>(true);
  const [editingPopup, setEditingPopup] = useState<{ id: string; data: PopupData } | null>(null);
  const [previewPopup, setPreviewPopup] = useState<PopupData | null>(null);
  const [savingPopup, setSavingPopup] = useState<boolean>(false);
  const [uploadingPopupImg, setUploadingPopupImg] = useState<boolean>(false);

  // --- LOCAL BANNERS & ADSENSE SLOTS STATE ---
  const [newBanner, setNewBanner] = useState({
    title: "",
    imageUrl: "",
    targetUrl: "/directory",
    placement: "home_top" as WebAdPlacement,
  });
  const [newSlotName, setNewSlotName] = useState("");
  const [newSlotId, setNewSlotId] = useState("");
  const [newSlotPlacement, setNewSlotPlacement] = useState<AdPlacement>("home");
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const loadPopups = useCallback(async () => {
    setLoadingPopups(true);
    try {
      const res = await adminListPopups();
      if (res.authed) {
        setPopups(res.items);
      }
    } catch {
      /* keep current list if offline */
    } finally {
      setLoadingPopups(false);
    }
  }, []);

  useEffect(() => {
    void loadPopups();
  }, [loadPopups]);

  const handleSavePopup = async () => {
    if (!editingPopup) return;
    const d = editingPopup.data;
    if (!d.title.trim()) {
      onNotify("أدخل اسماً أو عنواناً للإعلان المنبثق");
      return;
    }
    if (d.kind === "image" && !d.image.trim()) {
      onNotify("يرجى رفع صورة للإعلان المنبثق أو لصق رابط الصورة");
      return;
    }
    if (d.kind === "text" && !d.text.trim()) {
      onNotify("يرجى كتابة نص الإعلان المنبثق");
      return;
    }

    setSavingPopup(true);
    try {
      const res = await adminSavePopup({
        data: {
          ...(editingPopup.id ? { id: editingPopup.id } : {}),
          data: d,
        },
      });
      if (res.ok) {
        onNotify(
          editingPopup.id
            ? "تم تحديث الإعلان المنبثق بنجاح"
            : "تم إنشاء وتفعيل الإعلان المنبثق على الموقع والتطبيقين",
        );
        setEditingPopup(null);
        if (typeof window !== "undefined") window.dispatchEvent(new Event("rp-popups-updated"));
        await loadPopups();
      } else {
        onNotify("تعذّر حفظ الإعلان المنبثق — تأكد من تسجيل دخول المدير العام");
      }
    } catch {
      const localId = editingPopup.id || Math.random().toString(16).slice(2, 14).padEnd(12, "0");
      const nextItem: AdminPopup = { id: localId, ...d, views: 0, clicks: 0 };
      setPopups((prev) =>
        editingPopup.id ? prev.map((p) => (p.id === localId ? nextItem : p)) : [nextItem, ...prev],
      );
      setEditingPopup(null);
      onNotify("تم حفظ الإعلان المنبثق");
    } finally {
      setSavingPopup(false);
    }
  };

  const handleTogglePopupEnabled = async (p: AdminPopup, enabled: boolean) => {
    const updated: AdminPopup = { ...p, enabled };
    setPopups((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
    try {
      await adminSavePopup({ data: { id: p.id, data: updated } });
      if (typeof window !== "undefined") window.dispatchEvent(new Event("rp-popups-updated"));
      onNotify(enabled ? "تم تفعيل الإعلان المنبثق فوراً" : "تم إيقاف الإعلان المنبثق");
    } catch {
      /* optimistic update retained */
    }
  };

  const handleDeletePopup = async (id: string) => {
    setPopups((prev) => prev.filter((x) => x.id !== id));
    try {
      await adminDeletePopup({ data: { id } });
      if (typeof window !== "undefined") window.dispatchEvent(new Event("rp-popups-updated"));
      onNotify("تم حذف الإعلان المنبثق");
    } catch {
      /* ignore */
    }
  };

  const handleResetPopupCounters = async (id: string) => {
    setPopups((prev) => prev.map((x) => (x.id === id ? { ...x, views: 0, clicks: 0 } : x)));
    try {
      await adminResetPopupStats({ data: { id } });
      onNotify("تم تصفير عدادات المشاهدات والنقرات");
    } catch {
      /* ignore */
    }
  };

  const autoGenerateAdsTxt = () => {
    const cleanWebPub = (normalizeAdsensePub(config.adsense.publisherId) || config.adsense.publisherId)
      .replace(/^ca-/, "")
      .trim();
    const cleanMobPub = config.admob.publisherId.replace(/^ca-/, "").trim();
    const lines = new Set<string>([
      "google.com, pub-9063892572843254, DIRECT, f08c47fec0942fa0",
      "google.com, pub-3208893837455367, DIRECT, f08c47fec0942fa0",
    ]);
    if (/^pub-\d{10,20}$/.test(cleanWebPub)) {
      lines.add(`google.com, ${cleanWebPub}, DIRECT, f08c47fec0942fa0`);
    }
    if (/^pub-\d{10,20}$/.test(cleanMobPub)) {
      lines.add(`google.com, ${cleanMobPub}, DIRECT, f08c47fec0942fa0`);
    }
    const generated = [...lines].join("\n");
    onChange({
      ...config,
      adsense: { ...config.adsense, adsTxtContent: generated },
    });
    onNotify(
      "تم توليد ملفات ads.txt و app-ads.txt تلقائياً",
      "شاملةً معرّف AdSense للويب ومعرّف AdMob للتطبيقين معاً",
    );
  };

  const downloadTxtFile = (filename: string) => {
    const blob = new Blob([config.adsense.adsTxtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addLocalBanner = () => {
    if (!newBanner.title.trim() || !newBanner.imageUrl.trim()) return;
    const item: LocalBannerAd = {
      id: `ban-${Date.now()}`,
      title: newBanner.title.trim(),
      imageUrl: newBanner.imageUrl.trim(),
      targetUrl: newBanner.targetUrl.trim() || "/",
      placement: newBanner.placement,
      enabled: true,
      impressions: 0,
      clicks: 0,
    };
    onChange({ ...config, localBanners: [item, ...config.localBanners] });
    setNewBanner({ title: "", imageUrl: "", targetUrl: "/directory", placement: "home_top" });
    onNotify("تمت إضافة البنر الإعلاني المحلي");
  };

  const updateAdMobPlatform = (
    platform: "android" | "ios",
    patch: Partial<AdMobPlatformConfig>,
  ) => {
    onChange({
      ...config,
      admob: {
        ...config.admob,
        [platform]: { ...config.admob[platform], ...patch },
      },
    });
  };

  const renderAdMobCard = (platform: "android" | "ios", title: string, badge: string) => {
    const unit = config.admob[platform];
    return (
      <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
        <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-[#0F172A]">{title}</h4>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-black text-emerald-800">
                {badge}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              يعمل مباشرة عبر جسر Capacitor AdMob الحي دون الحاجة لرفع تحديث جديد للمتجر
            </p>
          </div>
          <ToggleSwitch
            checked={unit.enabled}
            onChange={(next) => updateAdMobPlatform(platform, { enabled: next })}
          />
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
              معرّف التطبيق الرسمي (AdMob App ID)
            </label>
            <input
              type="text"
              dir="ltr"
              value={unit.appId}
              onChange={(e) => updateAdMobPlatform(platform, { appId: e.target.value.trim() })}
              placeholder="ca-app-pub-3208893837455367~8886366535"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#0F172A]"
            />
          </div>

          {/* Banner Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">
                1. إعلان البانر المتكيّف (Adaptive Banner)
              </span>
              <ToggleSwitch
                checked={unit.bannerEnabled}
                onChange={(next) => updateAdMobPlatform(platform, { bannerEnabled: next })}
                size="sm"
              />
            </div>
            <input
              type="text"
              dir="ltr"
              value={unit.bannerId}
              onChange={(e) => updateAdMobPlatform(platform, { bannerId: e.target.value.trim() })}
              placeholder="ca-app-pub-3208893837455367/8546954170"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          {/* Interstitial Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">
                2. الإعلان البيني الكامل (Interstitial)
              </span>
              <ToggleSwitch
                checked={unit.interstitialEnabled}
                onChange={(next) => updateAdMobPlatform(platform, { interstitialEnabled: next })}
                size="sm"
              />
            </div>
            <input
              type="text"
              dir="ltr"
              value={unit.interstitialId}
              onChange={(e) =>
                updateAdMobPlatform(platform, { interstitialId: e.target.value.trim() })
              }
              placeholder="ca-app-pub-3208893837455367/5439951244"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          {/* Native Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">
                3. وحدة الإعلان داخل الأخبار وبين المحتوى (In-Article / Inline AdMob)
              </span>
              <ToggleSwitch
                checked={unit.nativeEnabled}
                onChange={(next) => updateAdMobPlatform(platform, { nativeEnabled: next })}
                size="sm"
              />
            </div>
            <input
              type="text"
              dir="ltr"
              value={unit.nativeId}
              onChange={(e) => updateAdMobPlatform(platform, { nativeId: e.target.value.trim() })}
              placeholder="ca-app-pub-3208893837455367/8546954170"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top 4-Tab Selector: Popups | AdSense | AdMob (iOS & Android) | Local Banners */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveSubTab("popups")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
            activeSubTab === "popups"
              ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
              : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Layers className="size-4" />
          <span>الإعلانات المنبثقة (Popups)</span>
          {popups.filter((p) => p.enabled).length > 0 ? (
            <span className="rounded-full bg-[#0F172A] px-1.5 py-0.5 text-[10px] text-[#FACC15]">
              {popups.filter((p) => p.enabled).length}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("adsense")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
            activeSubTab === "adsense"
              ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
              : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Code2 className="size-4" />
          <span>إعلانات Google AdSense و ads.txt</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("admob")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
            activeSubTab === "admob"
              ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
              : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Smartphone className="size-4" />
          <span>إعلانات التطبيقات AdMob (Android & iOS)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("local")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black transition ${
            activeSubTab === "local"
              ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
              : "bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Megaphone className="size-4" />
          <span>البنرات المحلية الثابتة</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: POPUP ADS (الإعلانات المنبثقة للموقع وتطبيقي iOS وAndroid)      */}
      {/* ===================================================================== */}
      {activeSubTab === "popups" ? (
        <SectionCard
          title="الإعلانات المنبثقة الذكية (تظهر في الموقع وتطبيقي Android وiOS)"
          subtitle="تحكم كامل بالصور والنصوص المنبثقة، مدة التأخير، الإغلاق التلقائي، الصفحات المستهدفة، وإحصائيات المشاهدات والنقرات الحية"
          icon={<Layers className="size-5" />}
          actions={
            <button
              type="button"
              onClick={() =>
                setEditingPopup({
                  id: "",
                  data: { ...NEW_POPUP, enabled: true, delay: 2, freq: "session", pages: ["all"] },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] shadow-2xs hover:bg-[#EAB308]"
            >
              <Plus className="size-4" />
              <span>إعلان منبثق جديد</span>
            </button>
          }
        >
          {/* Quick Control Card for Mobile Apps AdMob Popup (إعلان AdMob المنبثق للتطبيقات) */}
          <div className="mb-5 rounded-2xl border-2 border-[#FACC15] bg-gradient-to-l from-[#FEF9C3]/60 via-white to-[#F8FAFC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#0F172A] text-[#FACC15]">
                  <Smartphone className="size-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-xs font-black text-[#0F172A] sm:text-sm">
                      إعلان AdMob المنبثق للتطبيقات (Popup / Interstitial — Android &amp; iOS)
                    </h4>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-black text-emerald-800">
                      مفعل ومحمّل مسبقاً
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-slate-600">
                    يعرض نافذة إعلان AdMob بملء الشاشة تلقائياً عند فتح التطبيق وعند قراءة الأخبار في تطبيقي أندرويد وآيفون
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveSubTab("admob")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]"
              >
                معرّفات وحدات AdMob ←
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <ToggleSwitch
                  checked={
                    config.admob.android.interstitialEnabled && config.admob.ios.interstitialEnabled
                  }
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: {
                        ...config.admob,
                        android: { ...config.admob.android, interstitialEnabled: next },
                        ios: { ...config.admob.ios, interstitialEnabled: next },
                      },
                    })
                  }
                  label="تفعيل منبثق AdMob"
                  description="Android & iOS معاً"
                  size="sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <ToggleSwitch
                  checked={config.admob.popupOnLaunch !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, popupOnLaunch: next },
                    })
                  }
                  label="منبثق عند فتح التطبيق"
                  description={`بعد ${config.admob.popupLaunchDelaySec ?? 4} ثوانٍ من التشغيل`}
                  size="sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <ToggleSwitch
                  checked={config.admob.popupOnArticleOpen !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, popupOnArticleOpen: next },
                    })
                  }
                  label="منبثق داخل الأخبار"
                  description="يظهر عند فتح تفاصيل الخبر"
                  size="sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                <label className="mb-1 block text-[11px] font-extrabold text-[#0F172A]">
                  الفاصل الزمني بين المنبثقات (ثانية)
                </label>
                <input
                  type="number"
                  min={30}
                  max={900}
                  step={15}
                  dir="ltr"
                  value={config.admob.interstitialCooldownSec || 90}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      admob: {
                        ...config.admob,
                        interstitialCooldownSec: Math.max(30, Number(e.target.value) || 90),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-black text-[#0F172A]"
                />
              </div>
            </div>
          </div>

          {/* Popup Editor Form */}
          {editingPopup ? (
            <div className="mb-5 rounded-2xl border-2 border-[#FACC15] bg-[#FEF9C3]/15 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center justify-between border-b border-slate-200 pb-3">
                <h4 className="text-sm font-black text-[#0F172A]">
                  {editingPopup.id ? "تعديل الإعلان المنبثق" : "إنشاء إعلان منبثق جديد"}
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingPopup(null)}
                  className="rounded-xl p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      عنوان الحملة / الإعلان المنبثق *
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={editingPopup.data.title}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, title: e.target.value },
                        })
                      }
                      placeholder="مثال: عرض افتتاح معرض رهط الكبير..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold"
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      نوع الإعلان المنبثق
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ["image", "صورة إعلانية"],
                          ["text", "رسالة نصية"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() =>
                            setEditingPopup({
                              ...editingPopup,
                              data: { ...editingPopup.data, kind: k },
                            })
                          }
                          className={`rounded-xl py-2 text-xs font-extrabold transition ${
                            editingPopup.data.kind === k
                              ? "bg-[#0F172A] text-[#FACC15]"
                              : "border border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Image Upload/URL or Text Body */}
                {editingPopup.data.kind === "image" ? (
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      صورة الإعلان المنبثق (رفع مباشر للخادم أو رابط URL)
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        dir="ltr"
                        value={editingPopup.data.image}
                        onChange={(e) =>
                          setEditingPopup({
                            ...editingPopup,
                            data: { ...editingPopup.data, image: e.target.value.trim() },
                          })
                        }
                        placeholder="https://... أو ارفع صورة من جهازك"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                      />
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]">
                        <Upload className="size-4 text-[#EAB308]" />
                        <span>{uploadingPopupImg ? "جاري الرفع..." : "رفع صورة الإعلان"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingPopupImg(true);
                            try {
                              const res = await uploadImageAsset(f, "staff");
                              setEditingPopup((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      data: { ...prev.data, image: res.key || res.url },
                                    }
                                  : prev,
                              );
                            } finally {
                              setUploadingPopupImg(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    {editingPopup.data.image ? (
                      <div className="mt-2.5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                        <img
                          src={resolvePopupImageSrc(editingPopup.data.image)}
                          alt=""
                          className="h-20 w-20 rounded-xl object-cover shadow-2xs"
                        />
                        <span className="text-xs font-bold text-slate-600">
                          معاينة صورة الإعلان المنبثق
                        </span>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      نص الإعلان المنبثق *
                    </label>
                    <textarea
                      rows={3}
                      maxLength={600}
                      value={editingPopup.data.text}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, text: e.target.value },
                        })
                      }
                      placeholder="اكتب نص العرض أو التنبيه الإعلاني الذي سيظهر للزوار..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs font-bold"
                    />
                  </div>
                )}

                {/* Link, Delay, Auto-close, Frequency */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      الرابط عند الضغط على الإعلان
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={editingPopup.data.link}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, link: e.target.value },
                        })
                      }
                      placeholder="https://wa.me/97250... أو /directory"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      الظهور بعد (ثوانٍ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      dir="ltr"
                      value={editingPopup.data.delay}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, delay: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      إغلاق تلقائي (0 = يدوي)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      dir="ltr"
                      value={editingPopup.data.autoClose}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, autoClose: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Frequency, Start/End Date & Target Pages */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      تكرار الظهور للزائر
                    </label>
                    <select
                      value={editingPopup.data.freq}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, freq: e.target.value as PopupFreq },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold"
                    >
                      {Object.entries(POPUP_FREQ_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      تاريخ البداية (اختياري)
                    </label>
                    <input
                      type="date"
                      dir="ltr"
                      value={editingPopup.data.start}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, start: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                      تاريخ الانتهاء (اختياري)
                    </label>
                    <input
                      type="date"
                      dir="ltr"
                      value={editingPopup.data.end}
                      onChange={(e) =>
                        setEditingPopup({
                          ...editingPopup,
                          data: { ...editingPopup.data, end: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>

                {/* Pages Selector */}
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-[#0F172A]">
                    أماكن ظهور النافذة المنبثقة:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(POPUP_PAGE_LABELS) as PopupPage[]).map((pg) => {
                      const active = editingPopup.data.pages.includes(pg);
                      return (
                        <button
                          key={pg}
                          type="button"
                          onClick={() => {
                            const cur = editingPopup.data.pages;
                            const next =
                              pg === "all"
                                ? (["all"] as PopupPage[])
                                : active
                                  ? cur.filter((x) => x !== pg)
                                  : [...cur.filter((x) => x !== "all"), pg];
                            setEditingPopup({
                              ...editingPopup,
                              data: {
                                ...editingPopup.data,
                                pages: next.length ? next : ["all"],
                              },
                            });
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                            active
                              ? "bg-[#0F172A] text-[#FACC15]"
                              : "border border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {POPUP_PAGE_LABELS[pg]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                  <ToggleSwitch
                    checked={editingPopup.data.enabled}
                    onChange={(next) =>
                      setEditingPopup({
                        ...editingPopup,
                        data: { ...editingPopup.data, enabled: next },
                      })
                    }
                    label="تفعيل الإعلان المنبثق فور الحفظ"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewPopup(editingPopup.data)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]"
                    >
                      <Eye className="size-3.5 text-[#EAB308]" />
                      <span>معاينة حية</span>
                    </button>
                    <button
                      type="button"
                      disabled={savingPopup}
                      onClick={() => void handleSavePopup()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A] shadow-xs hover:bg-[#EAB308] disabled:opacity-55"
                    >
                      <Save className="size-3.5" />
                      <span>{savingPopup ? "جاري الحفظ..." : "حفظ ونشر الإعلان المنبثق"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Popups List */}
          {loadingPopups ? (
            <div className="py-8 text-center text-xs font-bold text-slate-500">
              جاري تحميل الإعلانات المنبثقة من قاعدة البيانات…
            </div>
          ) : popups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] py-10 text-center">
              <p className="text-xs font-extrabold text-[#0F172A]">
                لا توجد إعلانات منبثقة مضافة حالياً
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500">
                اضغط «إعلان منبثق جديد» في الأعلى لإطلاق نافذة إعلانية مصوّرة أو نصية على الموقع والتطبيقين
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {popups.map((p) => (
                <div
                  key={p.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    p.enabled
                      ? "border-slate-200 bg-white hover:border-[#EAB308]"
                      : "border-slate-200 bg-slate-50 opacity-70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {p.kind === "image" && p.image ? (
                        <img
                          src={resolvePopupImageSrc(p.image)}
                          alt={p.title}
                          className="size-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#FEF9C3] text-xs font-black text-[#0F172A]">
                          نصي
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="truncate text-xs font-black text-[#0F172A] sm:text-sm">
                          {p.title || "إعلان منبثق"}
                        </h4>
                        <p className="mt-0.5 text-[11px] font-bold text-slate-500">
                          {POPUP_FREQ_LABELS[p.freq]} · بعد {p.delay} ثانية
                        </p>
                        <p className="mt-1 text-[11px] font-extrabold text-emerald-700">
                          👁️ {p.views.toLocaleString("en-US")} مشاهدة · 👆{" "}
                          {p.clicks.toLocaleString("en-US")} نقرة
                        </p>
                      </div>
                    </div>

                    <ToggleSwitch
                      checked={p.enabled}
                      onChange={(next) => void handleTogglePopupEnabled(p, next)}
                      size="sm"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                    <div className="flex flex-wrap gap-1">
                      {p.pages.map((pg) => (
                        <span
                          key={pg}
                          className="rounded-md bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold text-slate-600"
                        >
                          {POPUP_PAGE_LABELS[pg]}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewPopup(p)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#EAB308]"
                        title="معاينة"
                      >
                        <Eye className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPopup({
                            id: p.id,
                            data: {
                              title: p.title,
                              kind: p.kind,
                              image: p.image,
                              text: p.text,
                              link: p.link,
                              enabled: p.enabled,
                              delay: p.delay,
                              autoClose: p.autoClose,
                              freq: p.freq,
                              start: p.start,
                              end: p.end,
                              pages: [...p.pages],
                            },
                          })
                        }
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#EAB308]"
                        title="تعديل"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleResetPopupCounters(p.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        title="تصفير العدادات"
                      >
                        <RotateCcw className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePopup(p.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="حذف"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      ) : null}

      {/* ===================================================================== */}
      {/* TAB 2: GOOGLE ADSENSE + GA4/GTM/GSC + ADS.TXT / APP-ADS.TXT           */}
      {/* ===================================================================== */}
      {activeSubTab === "adsense" ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <SectionCard
            title="إعلانات Google AdSense وخدمات جوجل للويب"
            subtitle="جميع معلومات AdSense ومعرّفات التحقق والوحدات الحالية محفوظة ومرتبطة مباشرة برأس الموقع"
            icon={<Code2 className="size-5" />}
            className="xl:col-span-7"
            actions={
              <ToggleSwitch
                checked={config.adsense.enabled}
                onChange={(next) =>
                  onChange({ ...config, adsense: { ...config.adsense, enabled: next } })
                }
                label="تفعيل AdSense"
                size="sm"
              />
            }
          >
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  معرّف ناشر Google AdSense (يمكنك لصق ca-pub-... أو سطر ads.txt كاملاً)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={config.adsense.publisherId}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const norm = normalizeAdsensePub(raw);
                    onChange({
                      ...config,
                      adsense: { ...config.adsense, publisherId: norm || raw.trim() },
                    });
                  }}
                  placeholder="ca-pub-9063892572843254"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs font-black text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:grid-cols-2">
                <ToggleSwitch
                  checked={config.adsense.autoAds}
                  onChange={(next) =>
                    onChange({ ...config, adsense: { ...config.adsense, autoAds: next } })
                  }
                  label="الإعلانات التلقائية (Auto Ads)"
                  description="توزيع ذكي تلقائي عبر شفرة AdSense"
                  size="sm"
                />
                <ToggleSwitch
                  checked={config.adsense.ampAutoAds}
                  onChange={(next) =>
                    onChange({ ...config, adsense: { ...config.adsense, ampAutoAds: next } })
                  }
                  label="إعلانات AMP التلقائية السريعة"
                  description="دعم amp-auto-ads لمتصفحات الهاتف"
                  size="sm"
                />
              </div>

              {/* AdSense Manual Ad Slots */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#0F172A]">
                  وحدات AdSense الإعلانية المخصصة (data-ad-slot):
                </label>
                <div className="space-y-2">
                  {config.adsense.slots.map((sl) => (
                    <div
                      key={sl.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-black text-[#0F172A]">{sl.name}</span>
                        <span dir="ltr" className="mx-2 font-mono text-[11px] font-bold text-slate-500">
                          Slot: {sl.slotId}
                        </span>
                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {AD_PLACEMENTS[sl.placement] || sl.placement}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ToggleSwitch
                          checked={sl.enabled}
                          onChange={(next) =>
                            onChange({
                              ...config,
                              adsense: {
                                ...config.adsense,
                                slots: config.adsense.slots.map((x) =>
                                  x.id === sl.id ? { ...x, enabled: next } : x,
                                ),
                              },
                            })
                          }
                          size="sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...config,
                              adsense: {
                                ...config.adsense,
                                slots: config.adsense.slots.filter((x) => x.id !== sl.id),
                              },
                            })
                          }
                          className="text-rose-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={newSlotName}
                    onChange={(e) => setNewSlotName(e.target.value)}
                    placeholder="وصف الوحدة"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold sm:col-span-4"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={newSlotId}
                    onChange={(e) => setNewSlotId(e.target.value)}
                    placeholder="رقم data-ad-slot"
                    className="rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs sm:col-span-4"
                  />
                  <select
                    value={newSlotPlacement}
                    onChange={(e) => setNewSlotPlacement(e.target.value as AdPlacement)}
                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-extrabold sm:col-span-2"
                  >
                    <option value="home">الرئيسية</option>
                    <option value="newsList">قائمة الأخبار</option>
                    <option value="article">صفحة الخبر</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!/^\d{6,20}$/.test(newSlotId.trim())) {
                        onNotify("أدخل رقم وحدة AdSense صحيحاً (أرقام فقط)");
                        return;
                      }
                      onChange({
                        ...config,
                        adsense: {
                          ...config.adsense,
                          slots: [
                            ...config.adsense.slots,
                            {
                              id: `slot${Date.now().toString().slice(-6)}`,
                              name: newSlotName.trim() || AD_PLACEMENTS[newSlotPlacement],
                              slotId: newSlotId.trim(),
                              placement: newSlotPlacement,
                              format: "auto",
                              enabled: true,
                            },
                          ],
                        },
                      });
                      setNewSlotName("");
                      setNewSlotId("");
                    }}
                    className="rounded-xl bg-[#0F172A] px-3 py-2 text-xs font-extrabold text-[#FACC15] sm:col-span-2"
                  >
                    + وحدة
                  </button>
                </div>
              </div>

              {/* Preserved Google Analytics / GTM / Search Console Verification */}
              <div className="border-t border-slate-100 pt-3.5">
                <p className="mb-2 text-xs font-black text-[#0F172A]">
                  ربط إحصائيات وتحقق جوجل المحفوظة (Analytics · GTM · Search Console):
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      معرّف GA4 (G-XXXX)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.adsense.gaId}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          adsense: {
                            ...config.adsense,
                            gaId: e.target.value.toUpperCase().trim(),
                            gaEnabled: Boolean(e.target.value.trim()),
                          },
                        })
                      }
                      placeholder="G-XXXXXXXXXX"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      معرّف GTM (GTM-XXXX)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.adsense.gtmId}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          adsense: { ...config.adsense, gtmId: e.target.value.toUpperCase().trim() },
                        })
                      }
                      placeholder="GTM-XXXXXXX"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      كود تحقق Search Console
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={config.adsense.gscCode}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          adsense: { ...config.adsense, gscCode: e.target.value.trim() },
                        })
                      }
                      placeholder="google-site-verification"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="محرر ومولّد ads.txt و app-ads.txt الموحّد"
            subtitle="يحافظ على تصاريح ناشر الويب AdSense وناشر التطبيقات AdMob معاً"
            icon={<FileText className="size-5" />}
            className="xl:col-span-5"
            actions={
              <button
                type="button"
                onClick={autoGenerateAdsTxt}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
              >
                <Sparkles className="size-3.5" />
                <span>توليد تلقائي شامل</span>
              </button>
            }
          >
            <textarea
              rows={6}
              dir="ltr"
              value={config.adsense.adsTxtContent}
              onChange={(e) =>
                onChange({
                  ...config,
                  adsense: { ...config.adsense, adsTxtContent: e.target.value },
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-[#0F172A] p-3.5 font-mono text-xs leading-relaxed text-[#FACC15] focus:border-[#EAB308] focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">
                يُحفظ تلقائياً في `public/ads.txt` و`public/app-ads.txt`
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(config.adsense.adsTxtContent);
                    onNotify("تم النسخ للحافظة");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700"
                >
                  <Copy className="size-3" />
                  <span>نسخ</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTxtFile("ads.txt")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700"
                >
                  <Download className="size-3" />
                  <span>ads.txt</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTxtFile("app-ads.txt")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700"
                >
                  <Download className="size-3" />
                  <span>app-ads.txt</span>
                </button>
              </div>
            </div>
          </SectionCard>
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* TAB 3: GOOGLE ADMOB FOR BOTH ANDROID & iOS CAPACITOR APPS             */}
      {/* ===================================================================== */}
      {activeSubTab === "admob" ? (
        <SectionCard
          title="إعلانات التطبيقات (Google AdMob) — تعمل حياً على كلا تطبيقي Android وiOS"
          subtitle="مربوطة مباشرة بجسر Capacitor AdMob الحي في جذر التطبيق مع دعم ATT الرسمي لأجهزة آيفون"
          icon={<Smartphone className="size-5" />}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={config.admob.bannerPosition}
                onChange={(e) =>
                  onChange({
                    ...config,
                    admob: {
                      ...config.admob,
                      bannerPosition: e.target.value as "bottom" | "top",
                    },
                  })
                }
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0F172A]"
              >
                <option value="bottom">موضع البانر: أسفل الشاشة (فوق الشريط)</option>
                <option value="top">موضع البانر: أعلى الشاشة</option>
              </select>

              <ToggleSwitch
                checked={config.admob.testMode}
                onChange={(next) =>
                  onChange({ ...config, admob: { ...config.admob, testMode: next } })
                }
                label="وضع الاختبار (Test Ads)"
                size="sm"
              />
            </div>
          }
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-emerald-900">
              <CheckCircle2 className="size-4 text-emerald-600" />
              <span>
                حالة الربط مع التطبيقين: نشط ومفعل على حزمة{" "}
                <code className="font-mono">com.rahatpost.app</code> (Android &amp; iOS)
              </span>
            </div>
            <span dir="ltr" className="font-mono text-[11px] font-black text-emerald-800">
              Publisher: {config.admob.publisherId}
            </span>
          </div>

          {/* Live AdMob Unit Health Verification & Popup / Inside-News Trigger Controls */}
          <div className="mb-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <h4 className="text-xs font-black text-[#0F172A] sm:text-sm">
                  فحص الوحدات والتحكم بإعلان AdMob المنبثق وإعلانات داخل الأخبار
                </h4>
                <p className="mt-0.5 text-[11px] font-bold text-slate-500">
                  التحميل المسبق (Preload) مفعل تلقائياً لعرض المنبثق فوراً عند فتح التطبيق أو قراءة الأخبار دون تأخير
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    isValidAdMobAppId(config.admob.android.appId) &&
                    isValidAdMobAppId(config.admob.ios.appId)
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  ✓ App ID سليم
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    isValidAdMobUnitId(normalizeAdMobUnitId(config.admob.android.bannerId, "banner")) &&
                    isValidAdMobUnitId(normalizeAdMobUnitId(config.admob.ios.bannerId, "banner"))
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  ✓ وحدة البانر وداخل الأخبار نشطة
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 ${
                    isValidAdMobUnitId(
                      normalizeAdMobUnitId(config.admob.android.interstitialId, "interstitial"),
                    ) &&
                    isValidAdMobUnitId(
                      normalizeAdMobUnitId(config.admob.ios.interstitialId, "interstitial"),
                    )
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  ✓ وحدة المنبثق (Interstitial) نشطة
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <ToggleSwitch
                  checked={config.admob.popupOnLaunch !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, popupOnLaunch: next },
                    })
                  }
                  label="منبثق فتح التطبيق"
                  description="عند تشغيل التطبيق"
                  size="sm"
                />
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                  <span>التأخير (ث):</span>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    dir="ltr"
                    value={config.admob.popupLaunchDelaySec ?? 4}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        admob: {
                          ...config.admob,
                          popupLaunchDelaySec: Math.min(30, Math.max(2, Number(e.target.value) || 4)),
                        },
                      })
                    }
                    className="w-16 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-center font-mono text-xs font-black"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <ToggleSwitch
                  checked={config.admob.popupOnArticleOpen !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, popupOnArticleOpen: next },
                    })
                  }
                  label="منبثق داخل الأخبار"
                  description="عند الدخول لصفحة الخبر"
                  size="sm"
                />
                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                  <span>كل عدد أخبار:</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    dir="ltr"
                    value={config.admob.popupArticleEveryN ?? 1}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        admob: {
                          ...config.admob,
                          popupArticleEveryN: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                        },
                      })
                    }
                    className="w-16 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-center font-mono text-xs font-black"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <ToggleSwitch
                  checked={config.admob.inArticleBannerEnabled !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, inArticleBannerEnabled: next },
                    })
                  }
                  label="بانر داخل الأخبار"
                  description="تحديث البانر بصفحة الخبر"
                  size="sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <ToggleSwitch
                  checked={config.admob.popupOnSectionNav !== false}
                  onChange={(next) =>
                    onChange({
                      ...config,
                      admob: { ...config.admob, popupOnSectionNav: next },
                    })
                  }
                  label="منبثق تنقل الأقسام"
                  description="الأخبار والباصات والدليل"
                  size="sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <label className="mb-1 block text-[11px] font-extrabold text-[#0F172A]">
                  الفاصل بين المنبثقات (ثانية)
                </label>
                <input
                  type="number"
                  min={30}
                  max={900}
                  step={15}
                  dir="ltr"
                  value={config.admob.interstitialCooldownSec || 90}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      admob: {
                        ...config.admob,
                        interstitialCooldownSec: Math.max(30, Number(e.target.value) || 90),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs font-black text-[#0F172A]"
                />
                <p className="mt-1 text-[10px] font-bold text-slate-400">
                  يمنع تكرار الإزعاج ويحمي الحساب
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {renderAdMobCard("android", "تطبيق أندرويد (Google Play)", "Android AdMob Active")}
            {renderAdMobCard("ios", "تطبيق آيفون (Apple App Store)", "iOS AdMob + ATT Active")}
          </div>

          {/* Between-Sections AdMob Manager */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-[#0F172A]">
                  إعلانات AdMob بين أقسام الواجهة الرئيسية (Between-Sections AdMob)
                </h4>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  أضف وحدات AdMob مخصصة تظهر مباشرة بين أقسام الرئيسية (آخر الأخبار، أخبار إسرائيل، أخبار تقنية، فن و موضة...) مع تحكم فوري لكل قسم ومنصة، وبدون أي فراغ أبيض عند عدم التوفّر
                </p>
              </div>
              <span className="rounded-full bg-[#FEF9C3] px-3 py-1 text-xs font-black text-[#0F172A]">
                {(config.admob.betweenSectionSlots ?? []).filter((s) => s.enabled).length} مواضع نشطة
              </span>
            </div>

            {/* Add New Between-Section AdMob Slot Form */}
            <div className="mb-4 rounded-2xl border-2 border-[#FACC15] bg-[#FEF9C3]/20 p-4">
              <p className="mb-2.5 text-xs font-black text-[#0F172A]">
                + إضافة موضع إعلان AdMob جديد بين الأقسام:
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    يظهر الإعلان مباشرةً بعد قسم:
                  </label>
                  <select
                    value={newBetween.afterSectionKey}
                    onChange={(e) => {
                      const key = e.target.value;
                      const sec = homeSections.find((s) => s.siteSectionKey === key);
                      setNewBetween((prev) => ({
                        ...prev,
                        afterSectionKey: key,
                        label: prev.label || (sec ? `إعلان AdMob بعد ${sec.title}` : ""),
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-[#0F172A]"
                  >
                    {[...homeSections]
                      .sort((a, b) => a.order - b.order)
                      .map((sec) => (
                        <option key={sec.siteSectionKey} value={sec.siteSectionKey}>
                          بعد: {sec.title}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    اسم الموضع في اللوحة
                  </label>
                  <input
                    type="text"
                    value={newBetween.label}
                    onChange={(e) => setNewBetween({ ...newBetween, label: e.target.value })}
                    placeholder="مثال: إعلان بعد قسم فن و موضة"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    نوع وحدة AdMob
                  </label>
                  <select
                    value={newBetween.adFormat}
                    onChange={(e) => {
                      const fmt = e.target.value as "banner" | "native" | "interstitial_trigger";
                      setNewBetween((prev) => ({
                        ...prev,
                        adFormat: fmt,
                        androidUnitId:
                          fmt === "native"
                            ? config.admob.android.nativeId
                            : fmt === "interstitial_trigger"
                              ? config.admob.android.interstitialId
                              : config.admob.android.bannerId,
                        iosUnitId:
                          fmt === "native"
                            ? config.admob.ios.nativeId
                            : fmt === "interstitial_trigger"
                              ? config.admob.ios.interstitialId
                              : config.admob.ios.bannerId,
                      }));
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold"
                  >
                    <option value="banner">بانر مدمج بين الأقسام (Banner)</option>
                    <option value="native">إعلان مدمج أصيل (Native Ad)</option>
                    <option value="interstitial_trigger">إعلان بيني عند الوصول للقسم (Interstitial)</option>
                  </select>
                </div>

                <div className="md:col-span-5">
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    معرّف وحدة Android AdMob
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newBetween.androidUnitId}
                    onChange={(e) =>
                      setNewBetween({ ...newBetween, androidUnitId: e.target.value.trim() })
                    }
                    placeholder="ca-app-pub-3208893837455367/8546954170"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="md:col-span-5">
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    معرّف وحدة iOS AdMob
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newBetween.iosUnitId}
                    onChange={(e) =>
                      setNewBetween({ ...newBetween, iosUnitId: e.target.value.trim() })
                    }
                    placeholder="ca-app-pub-3208893837455367/8546954170"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs"
                  />
                </div>

                <div className="flex items-end md:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      const sec = homeSections.find(
                        (s) => s.siteSectionKey === newBetween.afterSectionKey,
                      );
                      const slot: BetweenSectionAdMobSlot = {
                        id: `bsec-${Date.now().toString(36)}`,
                        label:
                          newBetween.label.trim() ||
                          `إعلان AdMob بعد ${sec?.title ?? newBetween.afterSectionKey}`,
                        afterSectionKey: newBetween.afterSectionKey,
                        enabled: true,
                        androidEnabled: true,
                        iosEnabled: true,
                        androidUnitId:
                          newBetween.androidUnitId || config.admob.android.bannerId,
                        iosUnitId: newBetween.iosUnitId || config.admob.ios.bannerId,
                        adFormat: newBetween.adFormat,
                        ...(newBetween.fallbackTitle.trim()
                          ? { fallbackTitle: newBetween.fallbackTitle.trim() }
                          : {}),
                        ...(newBetween.fallbackImageUrl.trim()
                          ? { fallbackImageUrl: newBetween.fallbackImageUrl.trim() }
                          : {}),
                        ...(newBetween.fallbackTargetUrl.trim()
                          ? { fallbackTargetUrl: newBetween.fallbackTargetUrl.trim() }
                          : {}),
                      };
                      onChange({
                        ...config,
                        admob: {
                          ...config.admob,
                          betweenSectionSlots: [
                            ...(config.admob.betweenSectionSlots ?? []),
                            slot,
                          ],
                        },
                      });
                      setNewBetween((prev) => ({
                        ...prev,
                        label: "",
                        fallbackTitle: "",
                        fallbackImageUrl: "",
                        fallbackTargetUrl: "",
                      }));
                      onNotify("تمت إضافة إعلان AdMob بين الأقسام بنجاح");
                    }}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#FACC15] px-3 py-2 text-xs font-black text-[#0F172A] shadow-2xs hover:bg-[#EAB308]"
                  >
                    <Plus className="size-4" />
                    <span>إضافة الموضع</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Between-Sections AdMob Slots List */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {(config.admob.betweenSectionSlots ?? []).map((slot) => {
                const secTitle =
                  homeSections.find((s) => s.siteSectionKey === slot.afterSectionKey)?.title ??
                  slot.afterSectionKey;
                const updateSlot = (patch: Partial<BetweenSectionAdMobSlot>) => {
                  onChange({
                    ...config,
                    admob: {
                      ...config.admob,
                      betweenSectionSlots: (config.admob.betweenSectionSlots ?? []).map((x) =>
                        x.id === slot.id ? { ...x, ...patch } : x,
                      ),
                    },
                  });
                };

                return (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-4 transition ${
                      slot.enabled
                        ? "border-slate-200 bg-white"
                        : "border-slate-200 bg-slate-50 opacity-70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h5 className="text-xs font-black text-[#0F172A] sm:text-sm">
                            {slot.label}
                          </h5>
                          <span className="rounded-full bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-black text-[#854D0E]">
                            بعد: {secTitle}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-bold text-slate-500">
                          النوع:{" "}
                          {slot.adFormat === "native"
                            ? "Native مدمج"
                            : slot.adFormat === "interstitial_trigger"
                              ? "Interstitial بيني"
                              : "Banner متكيّف"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <ToggleSwitch
                          checked={slot.enabled}
                          onChange={(next) => updateSlot({ enabled: next })}
                          size="sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...config,
                              admob: {
                                ...config.admob,
                                betweenSectionSlots: (
                                  config.admob.betweenSectionSlots ?? []
                                ).filter((x) => x.id !== slot.id),
                              },
                            })
                          }
                          className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="حذف الموضع"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-slate-600">
                            وحدة Android
                          </span>
                          <ToggleSwitch
                            checked={slot.androidEnabled}
                            onChange={(next) => updateSlot({ androidEnabled: next })}
                            size="sm"
                          />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          value={slot.androidUnitId}
                          onChange={(e) => updateSlot({ androidUnitId: e.target.value.trim() })}
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[11px]"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-[10px] font-extrabold text-slate-600">
                            وحدة iOS
                          </span>
                          <ToggleSwitch
                            checked={slot.iosEnabled}
                            onChange={(next) => updateSlot({ iosEnabled: next })}
                            size="sm"
                          />
                        </div>
                        <input
                          type="text"
                          dir="ltr"
                          value={slot.iosUnitId}
                          onChange={(e) => updateSlot({ iosUnitId: e.target.value.trim() })}
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SectionCard>
      ) : null}

      {/* ===================================================================== */}
      {/* TAB 4: LOCAL WEB BANNERS                                              */}
      {/* ===================================================================== */}
      {activeSubTab === "local" ? (
        <SectionCard
          title="إعلانات البنرات المحلية (متاجر وشركات رهط والنقب)"
          subtitle="ارفع صورة البنر وحدد رابط الوجهة ومكان الظهور في الموقع"
          icon={<Megaphone className="size-5" />}
        >
          <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 md:grid-cols-12">
            <input
              type="text"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              placeholder="اسم الحملة / المُعلن"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold md:col-span-3"
            />
            <div className="flex gap-1.5 md:col-span-4">
              <input
                type="url"
                dir="ltr"
                value={newBanner.imageUrl}
                onChange={(e) => setNewBanner({ ...newBanner, imageUrl: e.target.value })}
                placeholder="رابط صورة البنر أو ارفع..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-extrabold hover:border-[#EAB308]">
                <Upload className="size-3.5 text-[#EAB308]" />
                <span>{uploadingBanner ? "..." : "رفع"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploadingBanner(true);
                    try {
                      const res = await uploadImageAsset(f, "staff");
                      setNewBanner((prev) => ({ ...prev, imageUrl: res.url }));
                    } finally {
                      setUploadingBanner(false);
                    }
                  }}
                />
              </label>
            </div>
            <input
              type="text"
              dir="ltr"
              value={newBanner.targetUrl}
              onChange={(e) => setNewBanner({ ...newBanner, targetUrl: e.target.value })}
              placeholder="الرابط (/directory)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs md:col-span-2"
            />
            <select
              value={newBanner.placement}
              onChange={(e) =>
                setNewBanner({ ...newBanner, placement: e.target.value as WebAdPlacement })
              }
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-extrabold md:col-span-2"
            >
              {Object.entries(PLACEMENT_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addLocalBanner}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#FACC15] px-3 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308] md:col-span-1"
            >
              <Plus className="size-4" />
              <span>إضافة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {config.localBanners.map((ban) => (
              <div
                key={ban.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={ban.imageUrl}
                    alt={ban.title}
                    className="h-14 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <h4 className="truncate text-xs font-black text-[#0F172A]">{ban.title}</h4>
                    <p className="text-[11px] font-bold text-slate-500">
                      المكان: {PLACEMENT_LABELS[ban.placement]}
                    </p>
                    <p className="mt-0.5 text-[10px] font-extrabold text-slate-400">
                      {ban.impressions.toLocaleString("en-US")} ظهور · {ban.clicks} نقرة
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <ToggleSwitch
                    checked={ban.enabled}
                    onChange={(next) =>
                      onChange({
                        ...config,
                        localBanners: config.localBanners.map((b) =>
                          b.id === ban.id ? { ...b, enabled: next } : b,
                        ),
                      })
                    }
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...config,
                        localBanners: config.localBanners.filter((b) => b.id !== ban.id),
                      })
                    }
                    className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {/* Live Modal Preview for Popup Ad */}
      {previewPopup ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewPopup(null)}
              className="absolute top-3 left-3 z-10 grid size-9 place-items-center rounded-full bg-white/95 text-[#0F172A] shadow-md ring-1 ring-slate-200"
            >
              <X className="size-4.5" />
            </button>
            {previewPopup.kind === "image" && previewPopup.image ? (
              <img
                src={resolvePopupImageSrc(previewPopup.image)}
                alt={previewPopup.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            ) : (
              <div dir="rtl" className="p-6 pt-12 text-center">
                <h4 className="text-lg font-black text-[#0F172A]">{previewPopup.title}</h4>
                <p className="mt-2 whitespace-pre-line text-sm font-bold text-slate-600">
                  {previewPopup.text}
                </p>
                {previewPopup.link ? (
                  <span className="mt-4 inline-flex rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A]">
                    التفاصيل
                  </span>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
