import {
  Bell,
  Edit3,
  Filter,
  Flame,
  Image as ImageIcon,
  Newspaper,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ARTICLE_CATEGORIES } from "@/data/mockData";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type { Article, ArticleCategory, ArticleStatus } from "./types";

const STATUS_LABELS: Record<ArticleStatus, { label: string; cls: string }> = {
  published: { label: "منشور", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  draft: { label: "مسودة", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  breaking: { label: "عاجل", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

function emptyArticleDraft(): Article {
  return {
    id: "",
    title: "",
    subtitle: "",
    category: "الشأن المحلي",
    status: "published",
    featuredImage: "",
    content: "",
    tags: ["رهط"],
    pinnedAsHero: false,
    sendPushNotification: false,
    authorName: "تحرير رهط بوست",
    views: 0,
    publishedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function ArticlesModule({
  articles,
  initialSearch = "",
  onSaveArticle,
  onDeleteArticle,
  onTogglePinHero,
}: {
  articles: Article[];
  initialSearch?: string;
  onSaveArticle: (article: Article, isNew: boolean) => Promise<void> | void;
  onDeleteArticle: (id: string) => Promise<void> | void;
  onTogglePinHero: (id: string, pinned: boolean) => void;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editing, setEditing] = useState<Article | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingImg, setUploadingImg] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (categoryFilter !== "all" && a.category !== categoryFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.subtitle} ${a.tags.join(" ")} ${a.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, search, categoryFilter, statusFilter]);

  const validateAndSubmit = async () => {
    if (!editing) return;
    const nextErrors: Record<string, string> = {};
    if (editing.title.trim().length < 6) {
      nextErrors.title = "يرجى إدخال عنوان واضح لا يقل عن 6 أحرف.";
    }
    if (editing.content.trim().length < 20) {
      nextErrors.content = "محتوى المقال قصير جداً (20 حرفاً على الأقل).";
    }
    if (
      editing.featuredImage.trim() &&
      !editing.featuredImage.startsWith("http") &&
      !editing.featuredImage.startsWith("/") &&
      !editing.featuredImage.startsWith("data:image/")
    ) {
      nextErrors.featuredImage = "أدخل رابط صورة صالحاً يبدأ بـ https:// أو ارفع صورة من جهازك.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const isNew = !editing.id;
    const finalArticle: Article = {
      ...editing,
      id: editing.id || `art-${Date.now()}`,
      title: editing.title.trim(),
      subtitle: editing.subtitle.trim(),
      content: editing.content.trim(),
      updatedAt: new Date().toISOString(),
      publishedAt: editing.publishedAt || new Date().toISOString(),
    };

    await onSaveArticle(finalArticle, isNew);
    setEditing(null);
    setErrors({});
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file || !editing) return;
    setUploadingImg(true);
    try {
      const res = await uploadImageAsset(file, "ad");
      setEditing({ ...editing, featuredImage: res.url });
    } finally {
      setUploadingImg(false);
    }
  };

  const addTag = () => {
    if (!editing) return;
    const clean = tagInput.trim().replace(/^#/, "");
    if (!clean || editing.tags.includes(clean)) {
      setTagInput("");
      return;
    }
    setEditing({ ...editing, tags: [...editing.tags, clean] });
    setTagInput("");
  };

  return (
    <div className="space-y-5">
      <SectionCard
        title="إدارة الأخبار والمقالات"
        subtitle="جدول ذكي للبحث والفلترة حسب القسم والحالة مع محرر مقالات متكامل وإشعارات التطبيقات"
        icon={<Newspaper className="size-5" />}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(emptyArticleDraft());
              setErrors({});
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] shadow-2xs transition hover:bg-[#EAB308]"
          >
            <Plus className="size-4" />
            <span>مقال / خبر جديد</span>
          </button>
        }
      >
        {/* Smart Filter Bar */}
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالعنوان، الوسوم، أو الكاتب..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="فلترة حسب القسم"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-8 pl-3 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            >
              <option value="all">جميع الأقسام ({articles.length})</option>
              {ARTICLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="فلترة حسب الحالة"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            >
              <option value="all">كل الحالات (منشور / مسودة / عاجل)</option>
              <option value="published">منشور</option>
              <option value="breaking">عاجل</option>
              <option value="draft">مسودة</option>
            </select>
          </div>
        </div>

        {/* Responsive Smart Articles Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[720px] border-collapse text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-black text-slate-600">
                <th className="px-3.5 py-3">المقال / الخبر</th>
                <th className="px-3 py-3">القسم</th>
                <th className="px-3 py-3">الحالة</th>
                <th className="px-3 py-3">خبر رئيسي</th>
                <th className="px-3 py-3">المشاهدات</th>
                <th className="px-3.5 py-3 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs font-bold text-slate-500">
                    لا توجد مقالات مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                filtered.map((art) => {
                  const st = STATUS_LABELS[art.status];
                  return (
                    <tr key={art.id} className="transition hover:bg-[#F8FAFC]">
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-3">
                          {art.featuredImage ? (
                            <img
                              src={art.featuredImage}
                              alt=""
                              className="size-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
                              <ImageIcon className="size-5" />
                            </div>
                          )}
                          <div className="min-w-0 max-w-md">
                            <p className="truncate font-black text-[#0F172A]">{art.title}</p>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                              {art.subtitle || art.content.slice(0, 85)}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1">
                              {art.tags.slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600"
                                >
                                  #{t}
                                </span>
                              ))}
                              {art.sendPushNotification ? (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-[#FEF9C3] px-1.5 py-0.5 text-[10px] font-extrabold text-[#854D0E]">
                                  <Bell className="size-2.5" /> Push
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-lg bg-[#F8FAFC] px-2.5 py-1 font-extrabold text-[#0F172A]">
                          {art.category}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${st.cls}`}
                        >
                          {art.status === "breaking" ? <Flame className="size-3" /> : null}
                          {st.label}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <ToggleSwitch
                          checked={art.pinnedAsHero}
                          onChange={(next) => onTogglePinHero(art.id, next)}
                          size="sm"
                        />
                      </td>
                      <td className="px-3 py-3 font-extrabold text-slate-700">
                        {art.views.toLocaleString("en-US")}
                      </td>
                      <td className="px-3.5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing({ ...art });
                              setErrors({});
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#0F172A] hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
                          >
                            <Edit3 className="size-3.5" />
                            <span>تحرير</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteArticle(art.id)}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                            title="حذف المقال"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Full Integrated Article Editor Modal */}
      {editing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-6"
          role="dialog"
          aria-modal="true"
        >
          <div
            dir="rtl"
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Editor Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-xl bg-[#FACC15] text-[#0F172A]">
                  <Newspaper className="size-4" />
                </span>
                <h3 className="text-sm font-black text-[#0F172A] sm:text-base">
                  {editing.id ? "تحرير المقال / الخبر" : "إنشاء مقال أو خبر جديد"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Editor Form Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Title & Subtitle */}
              <div className="grid grid-cols-1 gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    عنوان المقال الرئيسي *
                  </label>
                  <input
                    type="text"
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="أدخل عنواناً صحفياً واضحاً وجذاباً..."
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                  />
                  {errors.title ? (
                    <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.title}</p>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    العنوان الفرعي / الملخص السريع
                  </label>
                  <input
                    type="text"
                    value={editing.subtitle}
                    onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                    placeholder="سطر تمهيدي يظهر أسفل العنوان وفي بطاقات المشاركة..."
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Category & Status */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">القسم</label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value as ArticleCategory })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                  >
                    {ARTICLE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                    حالة النشر
                  </label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as ArticleStatus })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                  >
                    <option value="published">منشور فوراً</option>
                    <option value="breaking">خبر عاجل</option>
                    <option value="draft">حفظ كمسودة</option>
                  </select>
                </div>
              </div>

              {/* Featured Image (Upload or URL) */}
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  الصورة البارزة (رفع مباشر أو رابط URL)
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    dir="ltr"
                    value={editing.featuredImage}
                    onChange={(e) => setEditing({ ...editing, featuredImage: e.target.value })}
                    placeholder="https://example.com/photo.jpg"
                    className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40">
                    <Upload className="size-4 text-[#EAB308]" />
                    <span>{uploadingImg ? "جاري الرفع..." : "رفع صورة"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handleImageFile(e.target.files?.[0])}
                    />
                  </label>
                </div>
                {errors.featuredImage ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.featuredImage}</p>
                ) : null}
                {editing.featuredImage ? (
                  <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2">
                    <img
                      src={editing.featuredImage}
                      alt="معاينة"
                      className="h-16 w-24 rounded-lg object-cover"
                    />
                    <span className="text-[11px] font-bold text-slate-500">
                      معاينة الصورة البارزة للمقال
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Article Content */}
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  محتوى المقال الكامل *
                </label>
                <textarea
                  rows={7}
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  placeholder="اكتب تفاصيل الخبر أو المقال هنا..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs leading-relaxed font-medium text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none sm:text-sm"
                />
                {errors.content ? (
                  <p className="mt-1 text-[11px] font-bold text-rose-600">{errors.content}</p>
                ) : null}
              </div>

              {/* Tags */}
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  الوسوم (Tags)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="أضف وسماً واضغط Enter (مثال: بلدية رهط، غاليم...)"
                      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-8 pl-3 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addTag}
                    className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-[#0F172A] hover:bg-slate-200"
                  >
                    إضافة
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {editing.tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FEF9C3] px-2.5 py-1 text-xs font-extrabold text-[#0F172A]"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({ ...editing, tags: editing.tags.filter((x) => x !== t) })
                        }
                        className="text-slate-600 hover:text-rose-600"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Hero Pin & Mobile Push Toggles */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:grid-cols-2">
                <div className="flex items-center gap-2.5">
                  <Pin className="size-4 shrink-0 text-[#EAB308]" />
                  <div className="flex-1">
                    <ToggleSwitch
                      checked={editing.pinnedAsHero}
                      onChange={(next) => setEditing({ ...editing, pinnedAsHero: next })}
                      label="تثبيت كخبر رئيسي (Hero)"
                      description="يظهر في صدارة الصفحة الرئيسية"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <Bell className="size-4 shrink-0 text-[#EAB308]" />
                  <div className="flex-1">
                    <ToggleSwitch
                      checked={editing.sendPushNotification}
                      onChange={(next) => setEditing({ ...editing, sendPushNotification: next })}
                      label="إرسال إشعار Push للتطبيقات"
                      description="تنبيه فوري لمستخدمي أندرويد وآيفون والويب"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Editor Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-100"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => void validateAndSubmit()}
                className="rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A] shadow-xs transition hover:bg-[#EAB308]"
              >
                {editing.id ? "حفظ تعديلات المقال" : "نشر وحفظ المقال"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
