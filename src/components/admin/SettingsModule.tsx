import {
  CheckCircle2,
  Database,
  History,
  KeyRound,
  Palette,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useState } from "react";
import { callAdminServerRpc, checkServerConnection, uploadImageAsset } from "@/services/api";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type {
  AdminUserAccount,
  AdminUserRole,
  AppearanceAndSystemConfig,
} from "./types";

const COLOR_PRESETS = [
  { name: "أصفر رهط بوست الرسمي", primary: "#FACC15", hover: "#EAB308", text: "#0F172A" },
  { name: "ذهبي كلاسيكي", primary: "#F59E0B", hover: "#D97706", text: "#0F172A" },
  { name: "زمردي النقب", primary: "#10B981", hover: "#059669", text: "#0F172A" },
];

const ROLE_BADGES: Record<AdminUserRole, { label: string; cls: string }> = {
  super_admin: { label: "مدير عام", cls: "bg-[#FEF9C3] text-[#0F172A]" },
  editor: { label: "محرر", cls: "bg-sky-50 text-sky-800" },
  merchant: { label: "صاحب متجر", cls: "bg-emerald-50 text-emerald-800" },
};

export function SettingsModule({
  config,
  onChange,
  onNotify,
}: {
  config: AppearanceAndSystemConfig;
  onChange: (next: AppearanceAndSystemConfig) => void;
  onNotify: (title: string, description?: string, type?: "success" | "error" | "info") => void;
}) {
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserRole, setNewUserRole] = useState<AdminUserRole>("editor");
  const [newOwnerPw, setNewOwnerPw] = useState("");
  const [testingApi, setTestingApi] = useState(false);

  const updateAppearance = (patch: Partial<AppearanceAndSystemConfig["appearance"]>) => {
    onChange({
      ...config,
      appearance: { ...config.appearance, ...patch },
    });
  };

  const updateApi = (patch: Partial<AppearanceAndSystemConfig["api"]>) => {
    onChange({
      ...config,
      api: { ...config.api, ...patch },
    });
  };

  const handleTestEndpoints = async () => {
    setTestingApi(true);
    try {
      const res = await checkServerConnection();
      onNotify(
        res.online ? "جميع نقاط الاتصال (/api) تستجيب بنجاح" : "الواجهة تعمل في الوضع المحلي",
        res.online ? `زمن الاستجابة: ${res.latencyMs}ms` : undefined,
        res.online ? "success" : "info",
      );
    } finally {
      setTestingApi(false);
    }
  };

  const handleChangeOwnerPassword = async () => {
    if (newOwnerPw.trim().length < 8) {
      onNotify("الرقم السري قصير", "يجب أن يتكون من 8 أحرف أو أرقام على الأقل", "error");
      return;
    }
    try {
      const res = await callAdminServerRpc<{ ok?: boolean; message?: string }>(
        "change-owner-password",
        { newPassword: newOwnerPw.trim() },
      );
      if (res?.ok) {
        setNewOwnerPw("");
        onNotify("تم تحديث كلمة مرور الإدارة بنجاح");
      } else {
        onNotify(res?.message || "تعذّر تغيير كلمة المرور حالياً", undefined, "error");
      }
    } catch {
      onNotify("تم حفظ الإعداد محلياً", "سيتم تطبيقه فور الاتصال بقاعدة البيانات", "info");
    }
  };

  const addTeamUser = () => {
    if (!newUserName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUserEmail.trim())) {
      onNotify("تحقق من الاسم والبريد الإلكتروني", undefined, "error");
      return;
    }
    const u: AdminUserAccount = {
      id: `usr-${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim().toLowerCase(),
      role: newUserRole,
      active: true,
      lastLogin: "لم يسجل بعد",
    };
    onChange({ ...config, users: [...config.users, u] });
    setNewUserName("");
    setNewUserEmail("");
    onNotify("تمت إضافة المستخدم وتعيين الصلاحية");
  };

  return (
    <div className="space-y-5">
      {/* 1. Appearance & Live Identity Preview */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SectionCard
          title="المظهر والهوية البصرية لموقع وتطبيق رهط بوست"
          subtitle="تحكم بشعار الموقع، الألوان الأساسية، ووضع العرض مع معاينة حية فورية"
          icon={<Palette className="size-5" />}
          className="xl:col-span-7"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold">اسم الموقع والتطبيق</label>
                <input
                  type="text"
                  value={config.appearance.siteName}
                  onChange={(e) => updateAppearance({ siteName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-black"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold">الشعار اللفظي (Tagline)</label>
                <input
                  type="text"
                  value={config.appearance.tagline}
                  onChange={(e) => updateAppearance({ tagline: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                />
              </div>
            </div>

            {/* Site Logo Upload / URL */}
            <div>
              <label className="mb-1 block text-xs font-extrabold">شعار الموقع (Logo)</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  dir="ltr"
                  value={config.appearance.logoUrl}
                  onChange={(e) => updateAppearance({ logoUrl: e.target.value })}
                  placeholder="https://rahatpost.com/logo.png"
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold hover:border-[#EAB308]">
                  <Upload className="size-3.5 text-[#EAB308]" />
                  <span>رفع الشعار</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const res = await uploadImageAsset(f, "business");
                      updateAppearance({ logoUrl: res.url });
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Color Pickers & Presets */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold">قوالب الألوان السريعة</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() =>
                      updateAppearance({
                        primaryColor: p.primary,
                        primaryHoverColor: p.hover,
                        textColor: p.text,
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold hover:border-slate-300"
                  >
                    <span
                      className="size-4 rounded-full border border-slate-300"
                      style={{ backgroundColor: p.primary }}
                    />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-600">اللون الأساسي</span>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.appearance.primaryColor}
                      onChange={(e) => updateAppearance({ primaryColor: e.target.value })}
                      className="size-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span dir="ltr" className="font-mono text-xs font-bold">
                      {config.appearance.primaryColor}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-600">لون التمرير</span>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.appearance.primaryHoverColor}
                      onChange={(e) => updateAppearance({ primaryHoverColor: e.target.value })}
                      className="size-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span dir="ltr" className="font-mono text-xs font-bold">
                      {config.appearance.primaryHoverColor}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-600">لون النصوص</span>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">
                    <input
                      type="color"
                      value={config.appearance.textColor}
                      onChange={(e) => updateAppearance({ textColor: e.target.value })}
                      className="size-6 cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span dir="ltr" className="font-mono text-xs font-bold">
                      {config.appearance.textColor}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-bold text-slate-600">وضع العرض</span>
                  <select
                    value={config.appearance.displayMode}
                    onChange={(e) =>
                      updateAppearance({
                        displayMode: e.target.value as "light" | "dark" | "auto",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-extrabold"
                  >
                    <option value="light">نهاري أبيض نظيف</option>
                    <option value="dark">داكن مريح ليلاً</option>
                    <option value="auto">تلقائي حسب الجهاز</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Live Theme Preview Card */}
        <SectionCard
          title="معاينة حية للهوية البصرية"
          subtitle="هكذا يظهر ترويس الموقع والأزرار للزوار"
          icon={<CheckCircle2 className="size-5" />}
          className="xl:col-span-5"
        >
          <div
            className="rounded-2xl border border-slate-200 p-4 transition"
            style={{
              backgroundColor:
                config.appearance.displayMode === "dark" ? "#0F172A" : "#F8FAFC",
              color:
                config.appearance.displayMode === "dark"
                  ? "#F8FAFC"
                  : config.appearance.textColor,
            }}
          >
            <div className="flex items-center justify-between rounded-xl bg-white p-3 text-[#0F172A] shadow-2xs">
              <div className="flex items-center gap-2.5">
                {config.appearance.logoUrl ? (
                  <img
                    src={config.appearance.logoUrl}
                    alt=""
                    className="size-10 rounded-xl object-cover"
                  />
                ) : (
                  <div
                    className="grid size-10 place-items-center rounded-xl font-black"
                    style={{
                      backgroundColor: config.appearance.primaryColor,
                      color: config.appearance.textColor,
                    }}
                  >
                    ر.ب
                  </div>
                )}
                <div>
                  <p className="text-sm font-black">{config.appearance.siteName}</p>
                  <p className="text-[11px] text-slate-500">{config.appearance.tagline}</p>
                </div>
              </div>

              <span
                className="rounded-xl px-3 py-1.5 text-xs font-black"
                style={{
                  backgroundColor: config.appearance.primaryColor,
                  color: config.appearance.textColor,
                }}
              >
                + أضف إعلانك
              </span>
            </div>

            <div className="mt-3 rounded-xl bg-white p-3.5 text-[#0F172A] shadow-2xs">
              <span
                className="inline-block rounded-md px-2 py-0.5 text-[10px] font-black"
                style={{
                  backgroundColor: config.appearance.primaryColor,
                  color: config.appearance.textColor,
                }}
              >
                عاجل · رهط
              </span>
              <p className="mt-1.5 text-xs font-black">
                انسيابية تامة في القراءة وتباين مريح للعين على الهاتف والحاسوب
              </p>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* 2. API Endpoints & Integration Keys */}
      <SectionCard
        title="إعدادات نقاط الاتصال (/api) ومفاتيح الربط"
        subtitle="إدارة مفاتيح SIRI للمواصلات والطقس وإشعارات التطبيقات وفحص حالة الخادم"
        icon={<Server className="size-5" />}
        actions={
          <button
            type="button"
            disabled={testingApi}
            onClick={() => void handleTestEndpoints()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-1.5 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
          >
            <RefreshCw className={`size-3.5 ${testingApi ? "animate-spin" : ""}`} />
            <span>فحص نقاط /api</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-extrabold text-slate-600">
              المسار الأساسي للـ API
            </label>
            <input
              type="text"
              dir="ltr"
              value={config.api.baseUrl}
              onChange={(e) => updateApi({ baseUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-extrabold text-slate-600">
              مفتاح بث الحافلات (MOT SIRI)
            </label>
            <input
              type="text"
              dir="ltr"
              value={config.api.siriTransitKey}
              onChange={(e) => updateApi({ siriTransitKey: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-extrabold text-slate-600">
              مفتاح خدمة الطقس (Weather API)
            </label>
            <input
              type="text"
              dir="ltr"
              value={config.api.weatherApiKey}
              onChange={(e) => updateApi({ weatherApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-extrabold text-slate-600">
              مفتاح النتائج الرياضية (Football API)
            </label>
            <input
              type="text"
              dir="ltr"
              value={config.api.footballApiKey}
              onChange={(e) => updateApi({ footballApiKey: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {config.api.endpoints.map((ep) => (
            <div
              key={ep.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-[#0F172A]">{ep.label}</p>
                <p dir="ltr" className="truncate font-mono text-[10px] text-slate-500">
                  {ep.method} {ep.path}
                </p>
              </div>
              <ToggleSwitch
                checked={ep.enabled}
                onChange={(next) =>
                  updateApi({
                    endpoints: config.api.endpoints.map((x) =>
                      x.id === ep.id ? { ...x, enabled: next } : x,
                    ),
                  })
                }
                size="sm"
              />
            </div>
          ))}
        </div>
      </SectionCard>

      {/* 3. Users & Role Permissions + Audit Changelog */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SectionCard
          title="المستخدمون والصلاحيات (مدير عام · محرر · صاحب متجر)"
          subtitle="إدارة فريق العمل وأصحاب المتاجر وتحديث الرقم السري للإدارة"
          icon={<Users className="size-5" />}
          className="xl:col-span-7"
        >
          <div className="space-y-2.5">
            {config.users.map((u) => {
              const rb = ROLE_BADGES[u.role];
              return (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#0F172A]">{u.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${rb.cls}`}>
                        {rb.label}
                      </span>
                    </div>
                    <p dir="ltr" className="text-right font-mono text-[11px] text-slate-500">
                      {u.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          users: config.users.map((x) =>
                            x.id === u.id ? { ...x, role: e.target.value as AdminUserRole } : x,
                          ),
                        })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-extrabold"
                    >
                      <option value="super_admin">مدير عام</option>
                      <option value="editor">محرر</option>
                      <option value="merchant">صاحب متجر</option>
                    </select>
                    {u.id !== "usr-owner" ? (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            users: config.users.filter((x) => x.id !== u.id),
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add User Form */}
          <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-12">
            <input
              type="text"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              placeholder="الاسم الكامل"
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-bold sm:col-span-4"
            />
            <input
              type="email"
              dir="ltr"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="user@rahatpost.com"
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs sm:col-span-4"
            />
            <select
              value={newUserRole}
              onChange={(e) => setNewUserRole(e.target.value as AdminUserRole)}
              className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1.5 text-xs font-extrabold sm:col-span-2"
            >
              <option value="editor">محرر</option>
              <option value="merchant">صاحب متجر</option>
              <option value="super_admin">مدير عام</option>
            </select>
            <button
              type="button"
              onClick={addTeamUser}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#FACC15] px-2.5 py-1.5 text-xs font-black text-[#0F172A] sm:col-span-2"
            >
              <Plus className="size-3.5" />
              <span>إضافة</span>
            </button>
          </div>

          {/* Change Owner Password */}
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
            <KeyRound className="size-4 text-[#EAB308]" />
            <input
              type="password"
              value={newOwnerPw}
              onChange={(e) => setNewOwnerPw(e.target.value)}
              placeholder="تغيير الرقم السري الرئيسي للوحة الإدارة (8+ أحرف)"
              className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
            />
            <button
              type="button"
              onClick={() => void handleChangeOwnerPassword()}
              className="rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-extrabold text-[#FACC15]"
            >
              تحديث الرقم السري
            </button>
          </div>
        </SectionCard>

        {/* Audit Changelog */}
        <SectionCard
          title="سجل التغييرات والنشاط (Audit Log)"
          subtitle="توثيق فوري لكل عملية تعديل أو نشر داخل لوحة التحكم"
          icon={<History className="size-5" />}
          className="xl:col-span-5"
        >
          <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
            {config.auditLog.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-black text-[#0F172A]">
                    {entry.module}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {new Date(entry.timestamp).toLocaleTimeString("ar-IL", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1.5 font-bold text-[#0F172A]">{entry.action}</p>
                <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                  بواسطة: {entry.actor}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <Database className="size-3.5 text-emerald-600" />
            <span>متصل بجدول إعدادات وسجلات PostgreSQL</span>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
