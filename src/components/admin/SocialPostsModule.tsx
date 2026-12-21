import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Lock,
  Pin,
  Plus,
  RefreshCw,
  Rss,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  FacebookIcon,
  SocialSquareSliderCard,
  XLogoIcon,
} from "@/components/SocialPostsHomeSlider";
import {
  adminImportSingleSocialPost,
  adminSyncSocialProfiles,
} from "@/lib/social-feed/api";
import {
  parseSocialProfileInput,
  type SocialFeedStoreConfig,
  type SocialPlatform,
  type SocialPostItem,
  type SocialProfile,
} from "@/lib/social-feed/types";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";

function formatSyncTimeAr(iso: string): string {
  if (!iso) return "لم تتم المزامنة بعد";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "الآن";
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60_000));
  if (diffMin < 1) return "الآن";
  if (diffMin < 60) return `قبل ${diffMin} دقيقة`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `قبل ${diffHr} ساعة`;
  return new Date(ms).toLocaleDateString("ar-IL", { month: "short", day: "numeric" });
}

const EMPTY_MANUAL_POST = (): {
  platform: SocialPlatform;
  authorName: string;
  authorHandle: string;
  content: string;
  imageUrl: string;
  postUrl: string;
  pinned: boolean;
} => ({
  platform: "facebook",
  authorName: "رهط بوست — الصفحة الرسمية",
  authorHandle: "@RahatPost.Official",
  content: "",
  imageUrl: "",
  postUrl: "https://www.facebook.com/rahatpost",
  pinned: false,
});

export function SocialPostsModule({
  store,
  onChange,
  onInstantToggleMaster,
  onNotify,
}: {
  store: SocialFeedStoreConfig;
  onChange: (next: SocialFeedStoreConfig) => void;
  onInstantToggleMaster: (nextEnabled: boolean, nextStore: SocialFeedStoreConfig) => Promise<void>;
  onNotify: (title: string, description?: string, type?: "success" | "error" | "info") => void;
}) {
  const { settings, profiles, posts } = store;

  // Profile input form state (matches the mockup card!)
  const [profileUrlInput, setProfileUrlInput] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>("facebook");
  const [customNameInput, setCustomNameInput] = useState("");
  const [customRssInput, setCustomRssInput] = useState("");
  const [showAdvancedProfile, setShowAdvancedProfile] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);

  // Sync & loading states
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingProfileId, setSyncingProfileId] = useState<string | null>(null);
  const [togglingMaster, setTogglingMaster] = useState(false);

  // Single post URL importer & manual post modal/drawer
  const [singlePostUrl, setSinglePostUrl] = useState("");
  const [importingPost, setImportingPost] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postDraft, setPostDraft] = useState(EMPTY_MANUAL_POST);
  const [uploadingImg, setUploadingImg] = useState(false);

  const activePostsForPreview = useMemo(
    () => posts.filter((p) => p.enabled).slice(0, settings.maxSlidesOnHome || 10),
    [posts, settings.maxSlidesOnHome],
  );

  const handleProfileInputChange = (val: string) => {
    setProfileUrlInput(val);
    if (/(?:x\.com|twitter\.com|xcancel\.com|nitter\.)/i.test(val)) {
      setSelectedPlatform("x");
    } else if (/(?:facebook\.com|fb\.com|fb\.watch)/i.test(val)) {
      setSelectedPlatform("facebook");
    }
  };

  const handleMasterToggle = async (nextEnabled: boolean) => {
    setTogglingMaster(true);
    try {
      const nextStore: SocialFeedStoreConfig = {
        ...store,
        settings: {
          ...settings,
          enabled: nextEnabled,
        },
      };
      await onInstantToggleMaster(nextEnabled, nextStore);
    } finally {
      setTogglingMaster(false);
    }
  };

  const handleAddOrUpdateProfile = async () => {
    const raw = profileUrlInput.trim();
    if (!raw) {
      onNotify("أدخل رابط الملف الشخصي أو اسم الحساب", "مثال: https://facebook.com/rahatpost أو https://x.com/rahatpost", "error");
      return;
    }

    const parsed = parseSocialProfileInput(raw, selectedPlatform);
    if (!parsed.profileUrl) {
      onNotify("تعذر قراءة الرابط", "يرجى التحقق من رابط حساب فيسبوك أو X", "error");
      return;
    }

    if (editingProfileId) {
      const nextProfiles = profiles.map((p) =>
        p.id === editingProfileId
          ? {
              ...p,
              platform: parsed.platform,
              profileUrl: parsed.profileUrl,
              handle: parsed.handle || p.handle,
              displayName: customNameInput.trim() || p.displayName || parsed.inferredDisplayName,
              customRssUrl: customRssInput.trim() || (parsed.isDirectRss ? parsed.profileUrl : ""),
            }
          : p,
      );
      const updatedStore: SocialFeedStoreConfig = { ...store, profiles: nextProfiles };
      onChange(updatedStore);
      setEditingProfileId(null);
      setProfileUrlInput("");
      setCustomNameInput("");
      setCustomRssInput("");
      onNotify("تم تحديث بيانات الحساب المرتبط", "جاري مزامنة أحدث المنشورات...", "info");
      void triggerSync(updatedStore, editingProfileId);
      return;
    }

    const newId = `prof-${parsed.platform}-${Date.now()}`;
    const newProfile: SocialProfile = {
      id: newId,
      platform: parsed.platform,
      profileUrl: parsed.profileUrl,
      handle: parsed.handle || (parsed.platform === "x" ? "@X_Account" : "@FacebookPage"),
      displayName:
        customNameInput.trim() ||
        parsed.inferredDisplayName ||
        (parsed.platform === "x" ? "حساب X مرتبط" : "صفحة فيسبوك مرتبطة"),
      avatarUrl: "",
      verified: true,
      customRssUrl: customRssInput.trim() || (parsed.isDirectRss ? parsed.profileUrl : ""),
      enabled: true,
      maxPosts: 6,
      lastSyncAt: new Date().toISOString(),
      lastSyncStatus: "idle",
      lastSyncMessage: "جاري الجلب الأول...",
      fetchedCount: 0,
    };

    const nextStore: SocialFeedStoreConfig = {
      ...store,
      profiles: [newProfile, ...profiles],
    };
    onChange(nextStore);
    setProfileUrlInput("");
    setCustomNameInput("");
    setCustomRssInput("");
    setShowAdvancedProfile(false);

    await triggerSync(nextStore, newId);
  };

  const triggerSync = async (targetStore: SocialFeedStoreConfig, profileId?: string) => {
    if (profileId) setSyncingProfileId(profileId);
    else setSyncingAll(true);

    try {
      const res = await adminSyncSocialProfiles({
        data: { store: targetStore, profileId },
      });
      if (res.ok) {
        onChange(res.store);
        onNotify(
          res.fetchedTotal > 0
            ? `تم جلب ومزامنة ${res.fetchedTotal} منشورات بنجاح`
            : "تمت مزامنة الحسابات المرتبطة",
          res.fetchedTotal > 0
            ? "تم تحديث السلايدر المربع بأحدث المنشورات تلقائياً"
            : "الحسابات متصلة؛ يمكنك أيضاً استيراد أي منشور برابط مباشر بالأسفل",
          "success",
        );
      } else {
        onNotify("تعذرت المزامنة مع الخادم", "تأكد من تسجيل الدخول كمسؤول في اللوحة", "error");
      }
    } catch {
      onNotify("حدث خطأ أثناء جلب المنشورات", "حاول مرة أخرى بعد قليل", "error");
    } finally {
      setSyncingProfileId(null);
      setSyncingAll(false);
    }
  };

  const handleImportSingleUrl = async () => {
    const u = singlePostUrl.trim();
    if (!u) return;
    setImportingPost(true);
    try {
      const res = await adminImportSingleSocialPost({
        data: { postUrl: u, profileId: profiles[0]?.id ?? "manual" },
      });
      if (res.ok && res.post) {
        const nextPosts = [res.post, ...posts.filter((p) => p.id !== res.post?.id)];
        onChange({ ...store, posts: nextPosts });
        setSinglePostUrl("");
        onNotify("تم استيراد المنشور وإضافته للسلايدر", res.message, "success");
      } else {
        onNotify("تنبيه الاستيراد", res.message, "info");
      }
    } catch {
      onNotify("تعذر استيراد الرابط", "يمكنك إضافة المنشور يدوياً من الزر المجاور", "error");
    } finally {
      setImportingPost(false);
    }
  };

  const handleSaveManualPost = () => {
    if (!postDraft.content.trim() && !postDraft.imageUrl.trim()) {
      onNotify("أدخل نص المنشور أو ارفع صورة", undefined, "error");
      return;
    }

    if (editingPostId) {
      const nextPosts = posts.map((p) =>
        p.id === editingPostId
          ? {
              ...p,
              platform: postDraft.platform,
              authorName: postDraft.authorName.trim() || p.authorName,
              authorHandle: postDraft.authorHandle.trim() || p.authorHandle,
              content: postDraft.content.trim(),
              imageUrl: postDraft.imageUrl.trim(),
              postUrl: postDraft.postUrl.trim() || p.postUrl,
              pinned: postDraft.pinned,
            }
          : p,
      );
      onChange({ ...store, posts: nextPosts });
      setEditingPostId(null);
      setManualOpen(false);
      onNotify("تم حفظ تعديلات المنشور", undefined, "success");
      return;
    }

    const created: SocialPostItem = {
      id: `sp-manual-${Date.now()}`,
      profileId: profiles.find((pr) => pr.platform === postDraft.platform)?.id ?? "manual",
      platform: postDraft.platform,
      authorName:
        postDraft.authorName.trim() ||
        (postDraft.platform === "x" ? "رهط بوست — الحساب الإخباري" : "رهط بوست — الصفحة الرسمية"),
      authorHandle:
        postDraft.authorHandle.trim() ||
        (postDraft.platform === "x" ? "@RahatPost_News" : "@RahatPost.Official"),
      authorAvatar: "",
      verified: true,
      content: postDraft.content.trim(),
      imageUrl: postDraft.imageUrl.trim(),
      postUrl:
        postDraft.postUrl.trim() ||
        (postDraft.platform === "x" ? "https://x.com" : "https://www.facebook.com"),
      publishedAt: new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      pinned: postDraft.pinned,
      enabled: true,
      isManual: true,
    };

    onChange({ ...store, posts: [created, ...posts] });
    setPostDraft(EMPTY_MANUAL_POST());
    setManualOpen(false);
    onNotify("تمت إضافة المنشور إلى السلايدر المربع", undefined, "success");
  };

  return (
    <div dir="rtl" className="space-y-5">
      {/* 1. Master Visibility Gate Banner (Hidden Until Turned ON!) */}
      <div
        className={`rounded-2xl border p-4 shadow-2xs transition ${
          settings.enabled
            ? "border-emerald-300 bg-emerald-50/70"
            : "border-[#FACC15] bg-[#FEFCE8]"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <span
              className={`mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl font-black shadow-2xs ${
                settings.enabled
                  ? "bg-emerald-600 text-white"
                  : "bg-[#0F172A] text-[#FACC15]"
              }`}
            >
              {settings.enabled ? <Eye className="size-5" /> : <Lock className="size-5" />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black text-[#0F172A] sm:text-lg">
                  سلايدر منشورات فيسبوك و X المربع في الصفحة الرئيسية
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                    settings.enabled
                      ? "bg-emerald-600 text-white"
                      : "bg-[#0F172A] text-[#FACC15]"
                  }`}
                >
                  {settings.enabled ? "مُشغّل وظاهر للزوار" : "مخفي عن الزوار لحين التشغيل"}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                {settings.enabled
                  ? "السلايدر المربع يظهر الآن في الصفحة الرئيسية للموقع والتطبيقين ويتبدل تلقائياً بين أحدث منشورات حساباتك."
                  : "القسم مخفي تماماً عن الزوار حالياً (0 ظهور في الموقع والتطبيق). أضف حساباتك بالأسفل وجرّب السلايدر في المعاينة الحية، ثم شغّله بضغطة زر متى جهزت."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/?socialPreview=1"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0F172A] shadow-2xs transition hover:border-[#EAB308] hover:bg-slate-50"
            >
              <Eye className="size-4 text-[#CA8A04]" />
              <span>معاينة خاصة في الرئيسية</span>
              <ExternalLink className="size-3.5 text-slate-400" />
            </a>

            <button
              type="button"
              disabled={togglingMaster}
              onClick={() => void handleMasterToggle(!settings.enabled)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black shadow-sm transition ${
                settings.enabled
                  ? "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                  : "bg-[#FACC15] text-[#0F172A] hover:bg-[#EAB308]"
              }`}
            >
              {settings.enabled ? (
                <>
                  <EyeOff className="size-4" />
                  <span>إخفاء القسم مؤقتاً</span>
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  <span>تشغيل القسم في الموقع الآن</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Two-Column Showcase Layout matching our UI Mockup 1-to-1! */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        {/* Right/Main Column (7 cols): Profile Linking & Auto-Fetch Card */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          {/* Signature Yellow Bar on Top-Right Edge */}
          <span
            aria-hidden="true"
            className="absolute top-5 right-0 h-12 w-1.5 rounded-l-full bg-[#FACC15]"
          />

          <div className="pr-2">
            <h3 className="text-lg font-black text-[#0F172A]">إدارة حسابات فيسبوك و X</h3>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              ربط ومزامنة منصات التواصل الاجتماعي لجلب المحتوى تلقائياً إلى السلايدر المربع
            </p>
          </div>

          {/* Add Profile Input Box */}
          <div className="mt-5 space-y-3 rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4">
            <label className="block text-xs font-extrabold text-[#0F172A]">
              {editingProfileId
                ? "تعديل رابط الملف الشخصي المرتبط"
                : "إضافة رابط ملف شخصي لجلب آخر المنشورات"}
            </label>

            <div className="relative flex items-center">
              <input
                type="url"
                dir="ltr"
                value={profileUrlInput}
                onChange={(e) => handleProfileInputChange(e.target.value)}
                placeholder="https://facebook.com/rahatpost  أو  https://x.com/rahatpost"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-left text-xs font-bold text-[#0F172A] placeholder:text-slate-400 focus:border-[#EAB308] focus:ring-2 focus:ring-[#FACC15]/40 focus:outline-none"
              />
              <Link2 className="pointer-events-none absolute left-3 size-4 text-slate-400" />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Platform Selector Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlatform("facebook")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                    selectedPlatform === "facebook"
                      ? "border-[#1877F2] bg-[#1877F2]/10 text-[#1877F2]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className="grid size-4 place-items-center rounded-full bg-[#1877F2] text-white">
                    <FacebookIcon className="size-2.5" />
                  </span>
                  <span>فيسبوك</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPlatform("x")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                    selectedPlatform === "x"
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`grid size-4 place-items-center rounded-full ${
                      selectedPlatform === "x"
                        ? "bg-white text-[#0F172A]"
                        : "bg-[#0F172A] text-white"
                    }`}
                  >
                    <XLogoIcon className="size-2.5" />
                  </span>
                  <span>إكس (X)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAdvancedProfile((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-200/60 hover:text-[#0F172A]"
                >
                  <Rss className="size-3" />
                  <span>{showAdvancedProfile ? "إخفاء الخيارات الإضافية" : "اسم مخصص / RSS اختياري"}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {editingProfileId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfileId(null);
                      setProfileUrlInput("");
                      setCustomNameInput("");
                      setCustomRssInput("");
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    إلغاء
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={syncingAll || Boolean(syncingProfileId)}
                  onClick={() => void handleAddOrUpdateProfile()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] shadow-2xs transition hover:bg-[#EAB308] disabled:opacity-60"
                >
                  <Plus className="size-4" />
                  <span>{editingProfileId ? "حفظ ومزامنة الحساب" : "إضافة الحساب"}</span>
                </button>
              </div>
            </div>

            {showAdvancedProfile ? (
              <div className="grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    اسم العرض في السلايدر (اختياري)
                  </label>
                  <input
                    type="text"
                    value={customNameInput}
                    onChange={(e) => setCustomNameInput(e.target.value)}
                    placeholder="مثال: بلدية رهط — الصفحة الرسمية"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    رابط RSS مساند (اختياري — مثل RSS.app لصفحات فيسبوك المقيدة)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={customRssInput}
                    onChange={(e) => setCustomRssInput(e.target.value)}
                    placeholder="https://rss.app/feeds/..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A]"
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Auto-Fetch Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <div className="min-w-0 flex-1">
              <ToggleSwitch
                checked={settings.autoFetchEnabled}
                onChange={(next) =>
                  onChange({
                    ...store,
                    settings: { ...settings, autoFetchEnabled: next },
                  })
                }
                label="جلب تلقائي للمنشورات"
                description={`تحديث ومزامنة فورية كل ${settings.refreshIntervalMin} دقيقة`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={settings.refreshIntervalMin}
                onChange={(e) =>
                  onChange({
                    ...store,
                    settings: {
                      ...settings,
                      refreshIntervalMin: Number(e.target.value) || 15,
                    },
                  })
                }
                className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0F172A]"
              >
                <option value={5}>كل 5 دقائق</option>
                <option value={15}>كل 15 دقيقة</option>
                <option value={30}>كل 30 دقيقة</option>
                <option value={60}>كل ساعة</option>
              </select>

              <button
                type="button"
                disabled={syncingAll}
                onClick={() => void triggerSync(store)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3] disabled:opacity-55"
              >
                <RefreshCw className={`size-3.5 ${syncingAll ? "animate-spin" : ""}`} />
                <span>{syncingAll ? "جاري الجلب..." : "جلب الآن"}</span>
              </button>
            </div>
          </div>

          {/* Connected Profiles List */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-[#0F172A]">الحسابات المرتبطة</h4>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
                  {profiles.length}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {profiles.map((prof) => {
                const isSyncingThis = syncingProfileId === prof.id;
                return (
                  <div
                    key={prof.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                      prof.enabled
                        ? "border-slate-200 bg-white"
                        : "border-slate-200/70 bg-slate-50 opacity-70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`grid size-11 shrink-0 place-items-center rounded-2xl text-white shadow-2xs ${
                          prof.platform === "facebook" ? "bg-[#1877F2]" : "bg-[#0F172A]"
                        }`}
                      >
                        {prof.platform === "facebook" ? (
                          <FacebookIcon className="size-6" />
                        ) : (
                          <XLogoIcon className="size-5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-black text-[#0F172A]">
                            {prof.displayName}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              prof.enabled
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {prof.enabled ? "نشط" : "متوقف"}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <span dir="ltr">{prof.handle}</span>
                          <span>·</span>
                          <span>آخر جلب: {formatSyncTimeAr(prof.lastSyncAt)}</span>
                        </div>
                        {prof.lastSyncMessage ? (
                          <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-400">
                            {prof.lastSyncMessage}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <ToggleSwitch
                        size="sm"
                        checked={prof.enabled}
                        onChange={(next) =>
                          onChange({
                            ...store,
                            profiles: profiles.map((p) =>
                              p.id === prof.id ? { ...p, enabled: next } : p,
                            ),
                          })
                        }
                      />

                      <button
                        type="button"
                        disabled={isSyncingThis || syncingAll}
                        onClick={() => void triggerSync(store, prof.id)}
                        title="جلب أحدث منشورات هذا الحساب الآن"
                        className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
                      >
                        <RefreshCw className={`size-4 ${isSyncingThis ? "animate-spin text-[#CA8A04]" : ""}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingProfileId(prof.id);
                          setProfileUrlInput(prof.profileUrl);
                          setSelectedPlatform(prof.platform);
                          setCustomNameInput(prof.displayName);
                          setCustomRssInput(prof.customRssUrl);
                          setShowAdvancedProfile(Boolean(prof.customRssUrl));
                        }}
                        title="تعديل الحساب"
                        className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
                      >
                        <Edit3 className="size-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const nextProfiles = profiles.filter((p) => p.id !== prof.id);
                          const nextPosts = posts.filter(
                            (pt) => pt.profileId !== prof.id || pt.isManual,
                          );
                          onChange({ ...store, profiles: nextProfiles, posts: nextPosts });
                          onNotify("تم حذف الحساب المرتبط", undefined, "info");
                        }}
                        title="حذف الحساب"
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {profiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs font-bold text-slate-500">
                  لا توجد حسابات مرتبطة حالياً — الصق رابط صفحة فيسبوك أو حساب X بالأعلى للبدء.
                </div>
              ) : null}
            </div>
          </div>

          {/* Sync Summary Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs font-bold text-slate-500">
            <span>
              إجمالي المنشورات في السلايدر:{" "}
              <strong className="font-black text-[#0F172A]">{posts.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="size-2 rounded-full bg-emerald-500" />
              <span>حالة المزامنة: متصل</span>
            </span>
          </div>
        </div>

        {/* Left Column (5 cols): Live Interactive Square Slider Preview + Slider Controls */}
        <div className="space-y-4 xl:col-span-5">
          <SectionCard
            title="معاينة السلايدر المربع المباشرة"
            subtitle="نفس الشكل المربع والتبديل التلقائي الذي يظهر في الصفحة الرئيسية"
          >
            {activePostsForPreview.length > 0 ? (
              <SocialSquareSliderCard
                posts={activePostsForPreview}
                settings={settings}
                compactPreview
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs font-bold text-slate-500">
                لا توجد منشورات مفعّلة حالياً للمعاينة. اضغط «جلب الآن» أو أضف منشوراً بالأسفل.
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="إعدادات شكل وحركة السلايدر"
            subtitle="تحكم بعنوان البطاقة المربعة وسرعة التقليب بين المنشورات"
            actions={<SlidersHorizontal className="size-4 text-slate-400" />}
          >
            <div className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  عنوان البطاقة في الصفحة الرئيسية
                </label>
                <input
                  type="text"
                  value={settings.sectionTitle}
                  onChange={(e) =>
                    onChange({
                      ...store,
                      settings: { ...settings, sectionTitle: e.target.value },
                    })
                  }
                  placeholder="آخر المنشورات"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    سرعة السلايدر (ثانية)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={25}
                    value={settings.slideIntervalSec}
                    onChange={(e) =>
                      onChange({
                        ...store,
                        settings: {
                          ...settings,
                          slideIntervalSec: Math.min(25, Math.max(3, Number(e.target.value) || 6)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    أقصى عدد شرائح
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={settings.maxSlidesOnHome}
                    onChange={(e) =>
                      onChange({
                        ...store,
                        settings: {
                          ...settings,
                          maxSlidesOnHome: Math.min(20, Math.max(2, Number(e.target.value) || 10)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <ToggleSwitch
                  checked={settings.autoSlideEnabled}
                  onChange={(next) =>
                    onChange({
                      ...store,
                      settings: { ...settings, autoSlideEnabled: next },
                    })
                  }
                  label="تقليب تلقائي بين المنشورات"
                  description="يتوقف مؤقتاً عند لمس الزائر للبطاقة لقراءة المنشور"
                />
                <ToggleSwitch
                  checked={settings.showPlatformFilter}
                  onChange={(next) =>
                    onChange({
                      ...store,
                      settings: { ...settings, showPlatformFilter: next },
                    })
                  }
                  label="إظهار أزرار فلترة (فيسبوك / X)"
                />
              </div>
            </div>
          </SectionCard>
        </div>
      </div>

      {/* 3. Posts Management & Direct Single-Post URL Importer */}
      <SectionCard
        title="قائمة المنشورات المعروضة واستيراد منشور برابط مباشر"
        subtitle="يمكنك تثبيت أهم المنشورات في بداية السلايدر، أو لصق رابط أي منشور فيسبوك / تغريدة X لاستيراده فوراً"
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingPostId(null);
              setPostDraft(EMPTY_MANUAL_POST());
              setManualOpen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-extrabold text-[#FACC15] transition hover:bg-slate-800"
          >
            <Plus className="size-4" />
            <span>إضافة منشور يدوي</span>
          </button>
        }
      >
        {/* Single Post Direct URL Importer */}
        <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3 sm:flex-row">
          <input
            type="url"
            dir="ltr"
            value={singlePostUrl}
            onChange={(e) => setSinglePostUrl(e.target.value)}
            placeholder="الصق رابط تغريدة X أو منشور فيسبوك محدد لاستيراده فوراً (https://x.com/.../status/...)"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A]"
          />
          <button
            type="button"
            disabled={importingPost || !singlePostUrl.trim()}
            onClick={() => void handleImportSingleUrl()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308] disabled:opacity-50"
          >
            <Sparkles className="size-3.5" />
            <span>{importingPost ? "جاري الاستيراد..." : "استيراد المنشور"}</span>
          </button>
        </div>

        {/* Manual Post Editor Drawer */}
        {manualOpen ? (
          <div className="mb-5 space-y-3 rounded-2xl border border-[#FACC15] bg-[#FEFCE8]/50 p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-[#0F172A]">
                {editingPostId ? "تعديل المنشور" : "إضافة منشور مخصص للسلايدر المربع"}
              </h4>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">المنصة</label>
                <select
                  value={postDraft.platform}
                  onChange={(e) => {
                    const pl = e.target.value === "x" ? "x" : "facebook";
                    setPostDraft((d) => ({
                      ...d,
                      platform: pl,
                      authorName:
                        pl === "x" ? "رهط بوست — الحساب الإخباري" : "رهط بوست — الصفحة الرسمية",
                      authorHandle: pl === "x" ? "@RahatPost_News" : "@RahatPost.Official",
                    }));
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                >
                  <option value="facebook">فيسبوك (Facebook)</option>
                  <option value="x">إكس (X / Twitter)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  اسم الصفحة / الحساب
                </label>
                <input
                  type="text"
                  value={postDraft.authorName}
                  onChange={(e) => setPostDraft((d) => ({ ...d, authorName: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  المعرّف (@handle)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={postDraft.authorHandle}
                  onChange={(e) => setPostDraft((d) => ({ ...d, authorHandle: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-bold text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                نص المنشور
              </label>
              <textarea
                rows={3}
                value={postDraft.content}
                onChange={(e) => setPostDraft((d) => ({ ...d, content: e.target.value }))}
                placeholder="اكتب نص المنشور أو الخبر هنا..."
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-bold text-[#0F172A]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  رابط صورة المنشور (أو ارفع صورة من جهازك)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={postDraft.imageUrl}
                    onChange={(e) => setPostDraft((d) => ({ ...d, imageUrl: e.target.value }))}
                    placeholder="https://..."
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A]"
                  />
                  <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-slate-50">
                    <Upload className="size-3.5" />
                    <span>{uploadingImg ? "..." : "رفع"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingImg(true);
                        try {
                          const uploaded = await uploadImageAsset(file);
                          setPostDraft((d) => ({ ...d, imageUrl: uploaded.url }));
                          onNotify("تم رفع صورة المنشور بنجاح", undefined, "success");
                        } catch {
                          onNotify("تعذر رفع الصورة", undefined, "error");
                        } finally {
                          setUploadingImg(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                  رابط المنشور الأصلي عند النقر
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={postDraft.postUrl}
                  onChange={(e) => setPostDraft((d) => ({ ...d, postUrl: e.target.value }))}
                  placeholder="https://facebook.com/..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <ToggleSwitch
                size="sm"
                checked={postDraft.pinned}
                onChange={(next) => setPostDraft((d) => ({ ...d, pinned: next }))}
                label="تثبيت في بداية السلايدر"
              />

              <button
                type="button"
                onClick={handleSaveManualPost}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
              >
                <CheckCircle2 className="size-4" />
                <span>{editingPostId ? "حفظ التعديلات" : "إضافة للسلايدر"}</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Posts Table / Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {posts.slice(0, 24).map((post) => (
            <div
              key={post.id}
              className={`flex items-start justify-between gap-3 rounded-2xl border p-3 transition ${
                post.enabled
                  ? "border-slate-200 bg-white"
                  : "border-slate-200/60 bg-slate-50 opacity-65"
              }`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {post.imageUrl ? (
                  <img
                    src={post.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="size-14 shrink-0 rounded-xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div
                    className={`grid size-14 shrink-0 place-items-center rounded-xl text-white ${
                      post.platform === "facebook" ? "bg-[#1877F2]" : "bg-[#0F172A]"
                    }`}
                  >
                    {post.platform === "facebook" ? (
                      <FacebookIcon className="size-5" />
                    ) : (
                      <XLogoIcon className="size-5" />
                    )}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-black text-[#0F172A]">
                      {post.authorName}
                    </span>
                    {post.pinned ? (
                      <span className="rounded-full bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-extrabold text-[#854D0E]">
                        مثبّت
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold text-slate-600">
                    {post.content || "(منشور مصوّر)"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  title={post.pinned ? "إلغاء التثبيت" : "تثبيت في أول السلايدر"}
                  onClick={() =>
                    onChange({
                      ...store,
                      posts: posts.map((p) =>
                        p.id === post.id ? { ...p, pinned: !p.pinned } : p,
                      ),
                    })
                  }
                  className={`rounded-lg p-1.5 transition ${
                    post.pinned
                      ? "bg-[#FACC15] text-[#0F172A]"
                      : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  }`}
                >
                  <Pin className="size-3.5" />
                </button>

                <button
                  type="button"
                  title={post.enabled ? "إخفاء من السلايدر" : "إظهار في السلايدر"}
                  onClick={() =>
                    onChange({
                      ...store,
                      posts: posts.map((p) =>
                        p.id === post.id ? { ...p, enabled: !p.enabled } : p,
                      ),
                    })
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  {post.enabled ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                </button>

                <button
                  type="button"
                  title="تعديل المنشور"
                  onClick={() => {
                    setEditingPostId(post.id);
                    setPostDraft({
                      platform: post.platform,
                      authorName: post.authorName,
                      authorHandle: post.authorHandle,
                      content: post.content,
                      imageUrl: post.imageUrl,
                      postUrl: post.postUrl,
                      pinned: post.pinned,
                    });
                    setManualOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <Edit3 className="size-3.5" />
                </button>

                <button
                  type="button"
                  title="حذف المنشور"
                  onClick={() =>
                    onChange({
                      ...store,
                      posts: posts.filter((p) => p.id !== post.id),
                    })
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
