import {
  BadgeCheck,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  Phone,
  Plus,
  Search,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type { AdminUserRole, BusinessItem, MerchantEditRequest } from "./types";

const DIRECTORY_CATEGORIES = [
  "مطاعم ومقاهي",
  "بقالات",
  "صحة",
  "تعليم",
  "ملابس",
  "ورش",
  "سيارات ووقود",
  "بنوك وصرّافات",
  "خدمات",
];

export function DirectoryModule({
  businesses,
  merchantRequests,
  currentRole,
  initialSearch = "",
  onSaveBusiness,
  onDeleteBusiness,
  onSubmitMerchantEdit,
  onDecideMerchantEdit,
}: {
  businesses: BusinessItem[];
  merchantRequests: MerchantEditRequest[];
  currentRole: AdminUserRole;
  initialSearch?: string;
  onSaveBusiness: (biz: BusinessItem, isNew: boolean) => void;
  onDeleteBusiness: (id: string) => void;
  onSubmitMerchantEdit: (req: MerchantEditRequest) => void;
  onDecideMerchantEdit: (reqId: string, decision: "approved" | "rejected") => void;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [editingBiz, setEditingBiz] = useState<BusinessItem | null>(null);
  const [uploading, setUploading] = useState(false);

  // Store-owner portal state (when role === "merchant" or testing merchant submission)
  const merchantBiz = businesses[0] ?? null;
  const [merchantDraft, setMerchantDraft] = useState(() => ({
    businessId: merchantBiz?.id ?? "biz-101",
    logoUrl: merchantBiz?.logoUrl ?? "",
    workingHours: merchantBiz?.workingHours ?? "08:00 - 22:00",
    phone: merchantBiz?.phone ?? "08-9912345",
    currentOffer: merchantBiz?.currentOffer ?? "",
  }));

  const pendingList = useMemo(
    () => merchantRequests.filter((r) => r.status === "pending"),
    [merchantRequests],
  );

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((b) => {
      if (!q) return true;
      return `${b.name} ${b.category} ${b.neighborhood} ${b.phone}`.toLowerCase().includes(q);
    });
  }, [businesses, search]);

  const handleUploadLogo = async (
    file: File | undefined,
    onDone: (url: string) => void,
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImageAsset(file, "business");
      onDone(res.url);
    } finally {
      setUploading(false);
    }
  };

  // Dedicated simplified Merchant Self-Service View when role === "merchant"
  if (currentRole === "merchant") {
    const targetBiz =
      businesses.find((b) => b.id === merchantDraft.businessId) ?? businesses[0];
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <SectionCard
          title="بوابة صاحب المتجر · تحديث بيانات مصلحتك التجارية"
          subtitle="عدّل شعار المحل، ساعات العمل، الهاتف، والعروض اليومية — وسيتم نشرها فور موافقة إدارة رهط بوست"
          icon={<Store className="size-5" />}
        >
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                اختر متجرك المسجّل
              </label>
              <select
                value={merchantDraft.businessId}
                onChange={(e) => {
                  const found = businesses.find((b) => b.id === e.target.value);
                  if (found) {
                    setMerchantDraft({
                      businessId: found.id,
                      logoUrl: found.logoUrl,
                      workingHours: found.workingHours,
                      phone: found.phone,
                      currentOffer: found.currentOffer ?? "",
                    });
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-extrabold text-[#0F172A]"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.neighborhood})
                  </option>
                ))}
              </select>
            </div>

            {/* Square Logo Preview & Upload */}
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <img
                src={merchantDraft.logoUrl || "https://ui-avatars.com/api/?name=متجر&background=FACC15&color=0F172A"}
                alt=""
                className="size-16 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-2xs"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  type="url"
                  dir="ltr"
                  value={merchantDraft.logoUrl}
                  onChange={(e) => setMerchantDraft({ ...merchantDraft, logoUrl: e.target.value })}
                  placeholder="رابط شعار المتجر https://..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-2xs ring-1 ring-slate-200 hover:ring-[#EAB308]">
                  <Upload className="size-3.5 text-[#EAB308]" />
                  <span>{uploading ? "جاري الرفع..." : "رفع شعار جديد"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      void handleUploadLogo(e.target.files?.[0], (url) =>
                        setMerchantDraft((prev) => ({ ...prev, logoUrl: url })),
                      )
                    }
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  ساعات العمل
                </label>
                <input
                  type="text"
                  value={merchantDraft.workingHours}
                  onChange={(e) =>
                    setMerchantDraft({ ...merchantDraft, workingHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  رقم الهاتف للتواصل
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={merchantDraft.phone}
                  onChange={(e) => setMerchantDraft({ ...merchantDraft, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-right font-mono text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                العرض الترويجي الحالي لقرّاء رهط بوست
              </label>
              <textarea
                rows={2}
                value={merchantDraft.currentOffer}
                onChange={(e) =>
                  setMerchantDraft({ ...merchantDraft, currentOffer: e.target.value })
                }
                placeholder="اكتب عرضاً أو خصماً يظهر لزوار الدليل..."
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs font-bold"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (!targetBiz) return;
                onSubmitMerchantEdit({
                  id: `mreq-${Date.now()}`,
                  businessId: targetBiz.id,
                  businessName: targetBiz.name,
                  ownerName: "صاحب المتجر",
                  submittedAt: new Date().toISOString(),
                  status: "pending",
                  proposed: {
                    logoUrl: merchantDraft.logoUrl,
                    workingHours: merchantDraft.workingHours,
                    phone: merchantDraft.phone,
                    currentOffer: merchantDraft.currentOffer,
                  },
                });
              }}
              className="w-full rounded-xl bg-[#FACC15] py-2.5 text-xs font-black text-[#0F172A] shadow-xs transition hover:bg-[#EAB308]"
            >
              إرسال التعديلات لموافقة الإدارة
            </button>
          </div>
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Pending Merchant Edits Approval Queue */}
      {pendingList.length > 0 ? (
        <SectionCard
          title={`طلبات تعديل أصحاب المتاجر بانتظار الموافقة (${pendingList.length})`}
          subtitle="نظام الصلاحيات المبسّط: راجع تحديثات الشعار، ساعات العمل، الهاتف، والعروض قبل نشرها"
          icon={<Sparkles className="size-5" />}
        >
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {pendingList.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border-2 border-[#FACC15] bg-[#FEF9C3]/25 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={req.proposed.logoUrl}
                      alt={req.businessName}
                      className="size-14 shrink-0 rounded-2xl border border-slate-200 bg-white object-cover shadow-2xs"
                    />
                    <div>
                      <h4 className="text-xs font-black text-[#0F172A] sm:text-sm">
                        {req.businessName}
                      </h4>
                      <p className="text-[11px] font-bold text-slate-500">
                        مقدّم الطلب: {req.ownerName}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-black text-[#0F172A]">
                    بانتظار الموافقة
                  </span>
                </div>

                <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-[#EAB308]" />
                    <span className="font-bold text-slate-700">
                      ساعات العمل: {req.proposed.workingHours}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5 text-[#EAB308]" />
                    <span dir="ltr" className="font-mono font-bold text-slate-700">
                      {req.proposed.phone}
                    </span>
                  </div>
                  {req.proposed.currentOffer ? (
                    <div className="mt-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-800">
                      🎁 العرض الجديد: {req.proposed.currentOffer}
                    </div>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onDecideMerchantEdit(req.id, "rejected")}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-extrabold text-rose-600 hover:bg-rose-50"
                  >
                    <X className="size-3.5" />
                    <span>رفض</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDecideMerchantEdit(req.id, "approved")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-black text-white shadow-2xs hover:bg-emerald-700"
                  >
                    <Check className="size-3.5" />
                    <span>موافقة ونشر التحديث</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : null}

      {/* 2. Square Logo Tiles Preview + Directory Management */}
      <SectionCard
        title={`دليل المحلات والخدمات في رهط (${businesses.length} مصلحة)`}
        subtitle="تُعرض كمربعات أنيقة تحمل شعار المحل وتنتقل مباشرة لصفحة الدليل (/directory)"
        icon={<Store className="size-5" />}
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/directory"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]"
            >
              <ExternalLink className="size-3.5 text-[#EAB308]" />
              <span>صفحة الدليل</span>
            </a>
            <button
              type="button"
              onClick={() =>
                setEditingBiz({
                  id: "",
                  name: "",
                  category: "مطاعم ومقاهي",
                  logoUrl: "",
                  neighborhood: "المركز التجاري - رهط",
                  phone: "",
                  workingHours: "08:30 - 22:00",
                  currentOffer: "",
                  verified: true,
                  featuredOnHome: true,
                  status: "approved",
                })
              }
              className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
            >
              <Plus className="size-4" />
              <span>إضافة محل</span>
            </button>
          </div>
        }
      >
        {/* Live Square Logo Tiles Strip (Exactly how they render on Homepage -> /directory) */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-black text-[#0F172A]">
              معاينة مربعات شعارات المحلات في الصفحة الرئيسية (تنتقل لصفحة الدليل):
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {businesses.filter((b) => b.featuredOnHome).length} مربع مفعل
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {businesses
              .filter((b) => b.featuredOnHome && b.status === "approved")
              .slice(0, 6)
              .map((biz) => (
                <a
                  key={biz.id}
                  href="/directory"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-2.5 text-center shadow-2xs transition hover:border-[#EAB308] hover:shadow-sm"
                >
                  <img
                    src={biz.logoUrl}
                    alt={biz.name}
                    className="size-14 rounded-2xl border border-slate-100 object-cover transition group-hover:scale-105"
                  />
                  <span className="mt-2 line-clamp-1 text-[11px] font-extrabold text-[#0F172A]">
                    {biz.name}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{biz.category}</span>
                </a>
              ))}
          </div>
        </div>

        {/* Search & Full Business Cards Grid */}
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المحل، التصنيف، أو الحي في رهط..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredBusinesses.map((biz) => (
            <div
              key={biz.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300"
            >
              <div>
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={biz.logoUrl}
                      alt={biz.name}
                      className="size-13 shrink-0 rounded-2xl border border-slate-200 object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <h4 className="truncate text-xs font-black text-[#0F172A] sm:text-sm">
                          {biz.name}
                        </h4>
                        {biz.verified ? (
                          <BadgeCheck className="size-4 shrink-0 text-[#EAB308]" />
                        ) : null}
                      </div>
                      <p className="text-[11px] font-bold text-slate-500">
                        {biz.category} · {biz.neighborhood}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingBiz({ ...biz })}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-[#EAB308]"
                    >
                      <Edit3 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBusiness(biz.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                {biz.currentOffer ? (
                  <p className="mt-2.5 rounded-xl bg-[#FEF9C3]/55 px-2.5 py-1.5 text-[11px] font-bold text-[#0F172A]">
                    🏷️ {biz.currentOffer}
                  </p>
                ) : null}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                <span className="font-bold text-slate-500">{biz.workingHours}</span>
                <ToggleSwitch
                  checked={biz.featuredOnHome}
                  onChange={(next) => onSaveBusiness({ ...biz, featuredOnHome: next }, false)}
                  label="عرض بالمربعات"
                  size="sm"
                />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Add / Edit Business Modal */}
      {editingBiz ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div
            dir="rtl"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-black text-[#0F172A]">
                {editingBiz.id ? "تعديل بيانات المحل" : "إضافة محل جديد للدليل"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBiz(null)}
                className="rounded-xl p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-3.5 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold">اسم المحل *</label>
                  <input
                    type="text"
                    value={editingBiz.name}
                    onChange={(e) => setEditingBiz({ ...editingBiz, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">التصنيف</label>
                  <select
                    value={editingBiz.category}
                    onChange={(e) => setEditingBiz({ ...editingBiz, category: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold"
                  >
                    {DIRECTORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold">شعار المحل المربع (رفع أو رابط)</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    dir="ltr"
                    value={editingBiz.logoUrl}
                    onChange={(e) => setEditingBiz({ ...editingBiz, logoUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold hover:border-[#EAB308]">
                    <Upload className="size-3.5 text-[#EAB308]" />
                    <span>رفع</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleUploadLogo(e.target.files?.[0], (url) =>
                          setEditingBiz((prev) => (prev ? { ...prev, logoUrl: url } : prev)),
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold">الحي / العنوان</label>
                  <input
                    type="text"
                    value={editingBiz.neighborhood}
                    onChange={(e) => setEditingBiz({ ...editingBiz, neighborhood: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">رقم الهاتف</label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={editingBiz.phone}
                    onChange={(e) => setEditingBiz({ ...editingBiz, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">ساعات العمل</label>
                  <input
                    type="text"
                    value={editingBiz.workingHours}
                    onChange={(e) =>
                      setEditingBiz({ ...editingBiz, workingHours: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold">العرض الحالي</label>
                <input
                  type="text"
                  value={editingBiz.currentOffer ?? ""}
                  onChange={(e) => setEditingBiz({ ...editingBiz, currentOffer: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <ToggleSwitch
                  checked={editingBiz.verified}
                  onChange={(next) => setEditingBiz({ ...editingBiz, verified: next })}
                  label="متجر موثّق"
                  size="sm"
                />
                <ToggleSwitch
                  checked={editingBiz.featuredOnHome}
                  onChange={(next) => setEditingBiz({ ...editingBiz, featuredOnHome: next })}
                  label="إظهار في مربعات الرئيسية"
                  size="sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3">
              <button
                type="button"
                onClick={() => setEditingBiz(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingBiz.name.trim()) return;
                  const isNew = !editingBiz.id;
                  const finalBiz: BusinessItem = {
                    ...editingBiz,
                    id: editingBiz.id || `biz-${Date.now()}`,
                    logoUrl:
                      editingBiz.logoUrl.trim() ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(editingBiz.name)}&background=FACC15&color=0F172A&bold=true`,
                  };
                  onSaveBusiness(finalBiz, isNew);
                  setEditingBiz(null);
                }}
                className="rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A]"
              >
                حفظ المتجر
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
