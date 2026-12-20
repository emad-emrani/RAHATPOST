import {
  Code2,
  Copy,
  Download,
  FileText,
  Megaphone,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type {
  AdMobPlatformConfig,
  AdsManagementConfig,
  LocalBannerAd,
  WebAdPlacement,
} from "./types";

const PLACEMENT_LABELS: Record<WebAdPlacement, string> = {
  home_top: "أعلى الصفحة الرئيسية",
  home_between_sections: "بين أقسام الرئيسية",
  article_inline: "داخل تفاصيل الخبر",
  sidebar_sticky: "الشريط الجانبي الثابت",
  buses_banner: "صفحة باصات رهط",
};

export function AdsModule({
  config,
  onChange,
  onNotify,
}: {
  config: AdsManagementConfig;
  onChange: (next: AdsManagementConfig) => void;
  onNotify: (title: string, description?: string) => void;
}) {
  const [newBanner, setNewBanner] = useState({
    title: "",
    imageUrl: "",
    targetUrl: "/directory",
    placement: "home_top" as WebAdPlacement,
  });
  const [newSlotName, setNewSlotName] = useState("");
  const [newSlotId, setNewSlotId] = useState("");
  const [uploading, setUploading] = useState(false);

  const autoGenerateAdsTxt = () => {
    const cleanWebPub = config.adsense.publisherId.replace(/^ca-/, "").trim();
    const cleanMobPub = config.admob.publisherId.replace(/^ca-/, "").trim();
    const lines = new Set<string>();
    if (/^pub-\d{10,20}$/.test(cleanWebPub)) {
      lines.add(`google.com, ${cleanWebPub}, DIRECT, f08c47fec0942fa0`);
    }
    if (/^pub-\d{10,20}$/.test(cleanMobPub)) {
      lines.add(`google.com, ${cleanMobPub}, DIRECT, f08c47fec0942fa0`);
    }
    if (lines.size === 0) {
      lines.add("google.com, pub-3208893837455367, DIRECT, f08c47fec0942fa0");
    }
    const generated = [...lines].join("\n");
    onChange({
      ...config,
      adsense: { ...config.adsense, adsTxtContent: generated },
    });
    onNotify("تم توليد ملف public/ads.txt تلقائياً", "جاهز للحفظ والمزامنة مع الخادم");
  };

  const downloadAdsTxt = () => {
    const blob = new Blob([config.adsense.adsTxtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ads.txt";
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
              <span className="rounded-full bg-[#FEF9C3] px-2 py-0.5 font-mono text-[10px] font-black text-[#0F172A]">
                {badge}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              تفعيل أو إيقاف وحدات AdMob فوريّاً دون تحديث التطبيق من المتجر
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
              معرّف التطبيق (AdMob App ID)
            </label>
            <input
              type="text"
              dir="ltr"
              value={unit.appId}
              onChange={(e) => updateAdMobPlatform(platform, { appId: e.target.value.trim() })}
              placeholder="ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-[#0F172A]"
            />
          </div>

          {/* Banner Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">1. إعلان البانر (Banner Unit)</span>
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
              placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/bbbbbbbbbb"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          {/* Interstitial Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">
                2. الإعلان البيني (Interstitial Unit)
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
              placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/iiiiiiiiii"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          {/* Native Unit */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-black text-[#0F172A]">
                3. الإعلان المدمج (Native Advanced Unit)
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
              placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/nnnnnnnnnn"
              className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* 1. Local Web Banners Manager */}
      <SectionCard
        title="إعلانات الويب المحلية (بنرات المحلات والشركات في رهط)"
        subtitle="ارفع صورة البنر وحدد رابط الوجهة ومكان الظهور في الموقع مع تتبع المشاهدات والنقرات"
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
              <span>{uploading ? "..." : "رفع"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploading(true);
                  try {
                    const res = await uploadImageAsset(f, "ad");
                    setNewBanner((prev) => ({ ...prev, imageUrl: res.url }));
                  } finally {
                    setUploading(false);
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
            placeholder="الرابط عند الضغط (/directory)"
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

      {/* 2. Google AdSense & Integrated public/ads.txt Generator/Editor */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SectionCard
          title="إعلانات Google AdSense للويب"
          subtitle="إدارة معرّف الناشر ووحدات العرض الإعلانية التلقائية والمخصصة"
          icon={<Code2 className="size-5" />}
          className="xl:col-span-6"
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
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  معرّف ناشر AdSense
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={config.adsense.publisherId}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      adsense: { ...config.adsense, publisherId: e.target.value.trim() },
                    })
                  }
                  placeholder="ca-pub-3208893837455367"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs font-bold"
                />
              </div>
              <div className="flex items-end pb-1">
                <ToggleSwitch
                  checked={config.adsense.autoAds}
                  onChange={(next) =>
                    onChange({ ...config, adsense: { ...config.adsense, autoAds: next } })
                  }
                  label="الإعلانات التلقائية (Auto Ads)"
                  size="sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              {config.adsense.slots.map((sl) => (
                <div
                  key={sl.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-black text-[#0F172A]">{sl.name}</span>
                    <span dir="ltr" className="mr-2 font-mono text-[11px] text-slate-500">
                      Slot: {sl.slotId}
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

            <div className="flex gap-2">
              <input
                type="text"
                value={newSlotName}
                onChange={(e) => setNewSlotName(e.target.value)}
                placeholder="اسم الوحدة (مثال: أسفل المقال)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                dir="ltr"
                value={newSlotId}
                onChange={(e) => setNewSlotId(e.target.value)}
                placeholder="Slot ID (أرقام)"
                className="w-36 rounded-xl border border-slate-200 px-3 py-1.5 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSlotName.trim() || !/^\d{6,20}$/.test(newSlotId.trim())) return;
                  onChange({
                    ...config,
                    adsense: {
                      ...config.adsense,
                      slots: [
                        ...config.adsense.slots,
                        {
                          id: `slot${Date.now().toString().slice(-6)}`,
                          name: newSlotName.trim(),
                          slotId: newSlotId.trim(),
                          placement: "article",
                          format: "auto",
                          enabled: true,
                        },
                      ],
                    },
                  });
                  setNewSlotName("");
                  setNewSlotId("");
                }}
                className="rounded-xl bg-[#0F172A] px-3 py-1.5 text-xs font-extrabold text-[#FACC15]"
              >
                + وحدة
              </button>
            </div>
          </div>
        </SectionCard>

        {/* Integrated public/ads.txt Editor & Auto-Generator */}
        <SectionCard
          title="محرر ومولّد ملف public/ads.txt المدمج"
          subtitle="توليد قياسي فوري لمعرّفات Google DIRECT لمنع تحذيرات الأرباح في AdSense وAdMob"
          icon={<FileText className="size-5" />}
          className="xl:col-span-6"
          actions={
            <button
              type="button"
              onClick={autoGenerateAdsTxt}
              className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
            >
              <Sparkles className="size-3.5" />
              <span>توليد تلقائي</span>
            </button>
          }
        >
          <textarea
            rows={5}
            dir="ltr"
            value={config.adsense.adsTxtContent}
            onChange={(e) =>
              onChange({
                ...config,
                adsense: { ...config.adsense, adsTxtContent: e.target.value },
              })
            }
            placeholder="google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0"
            className="w-full rounded-xl border border-slate-200 bg-[#0F172A] p-3.5 font-mono text-xs leading-relaxed text-[#FACC15] focus:border-[#EAB308] focus:outline-none"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-500">
              يتم حفظ المحتوى ومزامنته مع `public/ads.txt` عند الضغط على حفظ
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(config.adsense.adsTxtContent);
                  onNotify("تم نسخ محتوى ads.txt للحافظة");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700 hover:bg-slate-50"
              >
                <Copy className="size-3" />
                <span>نسخ</span>
              </button>
              <button
                type="button"
                onClick={downloadAdsTxt}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-700 hover:bg-slate-50"
              >
                <Download className="size-3" />
                <span>تنزيل ads.txt</span>
              </button>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* 3. Mobile App Ads (Google AdMob — Separate Android & iOS Panels) */}
      <SectionCard
        title="إعلانات تطبيقات الهاتف (Google AdMob — Android & iOS)"
        subtitle="إدارة منفصلة لمعرّفات وحدات Banner وInterstitial وNative لكل نظام تشغيل مع تفعيل فوري"
        icon={<Smartphone className="size-5" />}
        actions={
          <ToggleSwitch
            checked={config.admob.testMode}
            onChange={(next) =>
              onChange({ ...config, admob: { ...config.admob, testMode: next } })
            }
            label="وضع الاختبار الآمن (Test Ads)"
            size="sm"
          />
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {renderAdMobCard("android", "تطبيق أندرويد (Google Play)", "Android SDK")}
          {renderAdMobCard("ios", "تطبيق آيفون (Apple App Store)", "iOS ATT Ready")}
        </div>
      </SectionCard>
    </div>
  );
}
