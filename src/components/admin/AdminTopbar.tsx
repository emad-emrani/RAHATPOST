import {
  ExternalLink,
  LogOut,
  Menu,
  Save,
  Search,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ToggleSwitch } from "./AdminPrimitives";
import type { AdminDashboardState, AdminTabId } from "./types";

interface QuickSearchHit {
  id: string;
  title: string;
  categoryLabel: string;
  targetTab: AdminTabId;
}

export function AdminTopbar({
  state,
  onNavigateTab,
  onOpenMobileMenu,
  serverOnline,
  latencyMs,
  autoSave,
  onToggleAutoSave,
  onManualSave,
  saving,
  onLogout,
}: {
  state: AdminDashboardState;
  onNavigateTab: (tab: AdminTabId, searchHint?: string) => void;
  onOpenMobileMenu: () => void;
  serverOnline: boolean;
  latencyMs: number;
  autoSave: boolean;
  onToggleAutoSave: (next: boolean) => void;
  onManualSave: () => void;
  saving: boolean;
  onLogout?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const searchResults = useMemo<QuickSearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: QuickSearchHit[] = [];

    for (const a of state.articles) {
      if (a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q)) {
        hits.push({
          id: `art-${a.id}`,
          title: a.title,
          categoryLabel: `مقال · ${a.category}`,
          targetTab: "articles",
        });
      }
    }

    for (const b of state.buses.lines) {
      if (
        b.number.toLowerCase().includes(q) ||
        b.from.toLowerCase().includes(q) ||
        b.to.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `bus-${b.id}`,
          title: `خط ${b.number} (${b.from} ← ${b.to})`,
          categoryLabel: "حافلات رهط",
          targetTab: "buses",
        });
      }
    }

    for (const s of state.businesses) {
      if (s.name.toLowerCase().includes(q) || s.neighborhood.toLowerCase().includes(q)) {
        hits.push({
          id: `biz-${s.id}`,
          title: s.name,
          categoryLabel: `دليل المحلات · ${s.neighborhood}`,
          targetTab: "directory",
        });
      }
    }

    for (const p of state.affiliate?.products ?? []) {
      if (p.title.toLowerCase().includes(q) || p.platform.toLowerCase().includes(q)) {
        hits.push({
          id: `aff-${p.id}`,
          title: p.title,
          categoryLabel: `عروض ${p.platform === "shein" ? "شي إن" : "علي إكسبريس"} · ${p.priceIls} ₪`,
          targetTab: "affiliate",
        });
      }
    }

    for (const sp of state.socialPosts?.profiles ?? []) {
      if (sp.displayName.toLowerCase().includes(q) || sp.handle.toLowerCase().includes(q)) {
        hits.push({
          id: `soc-${sp.id}`,
          title: `${sp.displayName} (${sp.handle})`,
          categoryLabel: `منشورات ${sp.platform === "x" ? "X" : "فيسبوك"}`,
          targetTab: "social_posts",
        });
      }
    }

    return hits.slice(0, 7);
  }, [query, state.articles, state.buses.lines, state.businesses, state.affiliate?.products, state.socialPosts?.profiles]);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      {/* Right side: Mobile menu trigger + Quick global search */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#0F172A] hover:bg-slate-100 lg:hidden"
          aria-label="فتح القائمة الجانبية"
        >
          <Menu className="size-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 180)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث سريع في الأخبار، خطوط الباصات (455...)، أو المحلات..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold text-[#0F172A] placeholder:text-slate-400 focus:border-[#EAB308] focus:bg-white focus:outline-none"
          />

          {focused && query.trim().length > 0 ? (
            <div className="absolute right-0 left-0 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {searchResults.length === 0 ? (
                <p className="px-3.5 py-3 text-xs font-bold text-slate-500">
                  لا توجد نتائج مطابقة لـ «{query}»
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {searchResults.map((hit) => (
                    <li key={hit.id}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          onNavigateTab(hit.targetTab, query.trim());
                          setQuery("");
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right transition hover:bg-[#FEF9C3]/45"
                      >
                        <span className="truncate text-xs font-extrabold text-[#0F172A]">
                          {hit.title}
                        </span>
                        <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {hit.categoryLabel}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Left side: Server Status, Auto-Save, Save Button, Site Preview, Logout */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Server Connection Status Pill */}
        <div
          title={
            serverOnline
              ? `متصل بخادم رهط بوست (${latencyMs}ms)`
              : "يعمل بالوضع المحلي الفوري (Mock/Local)"
          }
          className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold sm:inline-flex ${
            serverOnline
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {serverOnline ? (
            <>
              <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
              <Wifi className="size-3.5" />
              <span>متصل بالخادم</span>
              {latencyMs > 0 ? (
                <span dir="ltr" className="text-[10px] opacity-75">
                  {latencyMs}ms
                </span>
              ) : null}
            </>
          ) : (
            <>
              <WifiOff className="size-3.5" />
              <span>وضع محلي فوري</span>
            </>
          )}
        </div>

        {/* Auto-Save Toggle */}
        <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 xl:flex">
          <span className="text-[11px] font-extrabold text-slate-600">حفظ تلقائي</span>
          <ToggleSwitch checked={autoSave} onChange={onToggleAutoSave} size="sm" />
        </div>

        {/* Quick Save Button */}
        <button
          type="button"
          onClick={onManualSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3 py-2 text-xs font-black text-[#0F172A] shadow-2xs transition hover:bg-[#EAB308] disabled:opacity-60"
        >
          <Save className="size-4" />
          <span className="hidden sm:inline">{saving ? "جاري الحفظ..." : "حفظ"}</span>
        </button>

        {/* Preview Site Button */}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-[#0F172A] transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
        >
          <ExternalLink className="size-4 text-[#EAB308]" />
          <span className="hidden md:inline">معاينة الموقع</span>
        </a>

        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            title="تسجيل الخروج"
            className="inline-flex size-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="size-4" />
          </button>
        ) : null}
      </div>
    </header>
  );
}
