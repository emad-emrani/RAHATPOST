import {
  BarChart3,
  Bus,
  CloudSun,
  LayoutDashboard,
  Layers,
  Megaphone,
  Newspaper,
  PanelRightClose,
  PanelRightOpen,
  Rss,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import type { AdminTabId, AdminUserRole } from "./types";

export interface NavModuleMeta {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  icon: ReactNode;
  allowedRoles: AdminUserRole[];
  badge?: number;
}

export function getAdminModules(pendingMerchantCount: number, activeVisitorsCount = 0): NavModuleMeta[] {
  return [
    {
      id: "overview",
      label: "النظرة العامة والعاجل",
      shortLabel: "الرئيسية",
      icon: <LayoutDashboard className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "analytics",
      label: "الإحصائيات والزيارات المباشرة",
      shortLabel: "الإحصائيات",
      icon: <BarChart3 className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
      badge: activeVisitorsCount > 0 ? activeVisitorsCount : undefined,
    },
    {
      id: "articles",
      label: "الأخبار والمقالات",
      shortLabel: "المقالات",
      icon: <Newspaper className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "feeds",
      label: "روابط التغذية (RSS)",
      shortLabel: "التغذية",
      icon: <Rss className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "builder",
      label: "باني الرئيسية والقائمة",
      shortLabel: "الباني",
      icon: <Layers className="size-5 shrink-0" />,
      allowedRoles: ["super_admin"],
    },
    {
      id: "buses",
      label: "حافلات ومواصلات رهط",
      shortLabel: "الحافلات",
      icon: <Bus className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "directory",
      label: "دليل المحلات والخدمات",
      shortLabel: "الدليل",
      icon: <Store className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor", "merchant"],
      badge: pendingMerchantCount > 0 ? pendingMerchantCount : undefined,
    },
    {
      id: "scores_weather",
      label: "المباريات والطقس",
      shortLabel: "المباريات",
      icon: <CloudSun className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "affiliate",
      label: "عروض شي إن وعلي إكسبريس",
      shortLabel: "العروض",
      icon: <ShoppingBag className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "social_posts",
      label: "منشورات فيسبوك و X",
      shortLabel: "المنشورات",
      icon: <Share2 className="size-5 shrink-0" />,
      allowedRoles: ["super_admin", "editor"],
    },
    {
      id: "ads",
      label: "الإعلانات والمنبثقة (AdSense & AdMob)",
      shortLabel: "الإعلانات",
      icon: <Megaphone className="size-5 shrink-0" />,
      allowedRoles: ["super_admin"],
    },
    {
      id: "settings",
      label: "المظهر وإعدادات النظام",
      shortLabel: "الإعدادات",
      icon: <Settings className="size-5 shrink-0" />,
      allowedRoles: ["super_admin"],
    },
  ];
}

const ROLE_LABELS: Record<AdminUserRole, string> = {
  super_admin: "مدير عام",
  editor: "محرر أخبار",
  merchant: "صاحب متجر",
};

export function AdminSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  currentRole,
  onChangeRole,
  pendingMerchantCount,
  activeVisitorsCount = 0,
  siteName,
}: {
  activeTab: AdminTabId;
  onSelectTab: (id: AdminTabId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentRole: AdminUserRole;
  onChangeRole: (role: AdminUserRole) => void;
  pendingMerchantCount: number;
  activeVisitorsCount?: number;
  siteName: string;
}) {
  const modules = getAdminModules(pendingMerchantCount, activeVisitorsCount).filter((m) =>
    m.allowedRoles.includes(currentRole),
  );

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-white text-[#0F172A]">
        {/* Brand Header */}
        <div>
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-3.5">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#FACC15] font-black text-[#0F172A] shadow-xs">
                ر.ب
              </div>
              {!isCollapsed ? (
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-[#0F172A]">{siteName}</p>
                  <p className="truncate text-[11px] font-bold text-slate-500">لوحة الإدارة الذكية</p>
                </div>
              ) : null}
            </div>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="إغلاق القائمة"
              >
                <X className="size-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                title={isCollapsed ? "توسيع القائمة الجانبية" : "طي القائمة الجانبية"}
                className="hidden rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F172A] lg:inline-flex"
              >
                {isCollapsed ? (
                  <PanelRightOpen className="size-4.5" />
                ) : (
                  <PanelRightClose className="size-4.5" />
                )}
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="mt-3 space-y-1 px-2.5" aria-label="أقسام لوحة التحكم">
            {modules.map((m) => {
              const active = activeTab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(m.id);
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  title={isCollapsed ? m.label : undefined}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right text-xs font-extrabold transition ${
                    active
                      ? "bg-[#FACC15] text-[#0F172A] shadow-2xs"
                      : "text-slate-600 hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  } ${isCollapsed ? "justify-center px-2" : ""}`}
                >
                  <span className={active ? "text-[#0F172A]" : "text-slate-500 group-hover:text-[#0F172A]"}>
                    {m.icon}
                  </span>
                  {!isCollapsed ? (
                    <span className="flex-1 truncate text-[13px]">{m.label}</span>
                  ) : null}
                  {m.badge ? (
                    <span
                      className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                        active ? "bg-[#0F172A] text-[#FACC15]" : m.id === "analytics" ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                      } ${isCollapsed ? "absolute -top-1 left-1" : ""}`}
                    >
                      {m.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Role Switcher / Preview Footer */}
        <div className="border-t border-slate-200 p-3">
          {!isCollapsed ? (
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-600">
                <ShieldCheck className="size-3.5 text-[#EAB308]" />
                <span>منظور الصلاحية الحالي:</span>
              </div>
              <select
                value={currentRole}
                onChange={(e) => onChangeRole(e.target.value as AdminUserRole)}
                aria-label="تبديل منظور الصلاحية"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0F172A] focus:border-[#EAB308] focus:outline-none"
              >
                <option value="super_admin">مدير عام (كامل الصلاحيات)</option>
                <option value="editor">محرر أخبار ومحتوى</option>
                <option value="merchant">صاحب متجر (تعديل متجره)</option>
              </select>
            </div>
          ) : (
            <div
              title={`الصلاحية: ${ROLE_LABELS[currentRole]}`}
              className="mx-auto grid size-9 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]"
            >
              <ShieldCheck className="size-4.5" />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Right RTL Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-30 hidden border-l border-slate-200 bg-white transition-all duration-200 lg:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Right Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 right-0 z-10 w-72 max-w-[85vw] border-l border-slate-200 bg-white shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
