import {
  ArrowDown,
  ArrowUp,
  Edit3,
  GripVertical,
  Layers,
  Link2,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type {
  BetweenSectionAdMobSlot,
  NavItemConfig,
  NavSubLink,
  SectionConfig,
} from "./types";

export function BuilderModule({
  sections,
  navbarLinks,
  betweenAds,
  defaultAndroidUnitId,
  defaultIosUnitId,
  onChangeSections,
  onChangeNavbar,
  onChangeBetweenAds,
  onJumpToAdMobTab,
}: {
  sections: SectionConfig[];
  navbarLinks: NavItemConfig[];
  betweenAds: BetweenSectionAdMobSlot[];
  defaultAndroidUnitId: string;
  defaultIosUnitId: string;
  onChangeSections: (next: SectionConfig[]) => void;
  onChangeNavbar: (next: NavItemConfig[]) => void;
  onChangeBetweenAds: (next: BetweenSectionAdMobSlot[]) => void;
  onJumpToAdMobTab?: () => void;
}) {
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const [editingNav, setEditingNav] = useState<NavItemConfig | null>(null);
  const [newSubLabel, setNewSubLabel] = useState("");
  const [newSubHref, setNewSubHref] = useState("");

  const orderedSections = [...sections].sort((a, b) => a.order - b.order);
  const orderedNav = [...navbarLinks].sort((a, b) => a.order - b.order);

  const reorderSections = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= orderedSections.length) return;
    const copy = [...orderedSections];
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    onChangeSections(copy.map((item, idx) => ({ ...item, order: idx + 1 })));
  };

  const toggleSectionVisible = (id: string, visible: boolean) => {
    onChangeSections(orderedSections.map((s) => (s.id === id ? { ...s, visible } : s)));
  };

  const quickAddBetweenAd = (sec: SectionConfig) => {
    const newSlot: BetweenSectionAdMobSlot = {
      id: `bsec-${Date.now().toString(36)}`,
      label: `إعلان AdMob بعد ${sec.title}`,
      afterSectionKey: sec.siteSectionKey,
      enabled: true,
      androidEnabled: true,
      iosEnabled: true,
      androidUnitId: defaultAndroidUnitId || "ca-app-pub-3208893837455367/8546954170",
      iosUnitId: defaultIosUnitId || "ca-app-pub-3208893837455367/8546954170",
      adFormat: "banner",
    };
    onChangeBetweenAds([...betweenAds, newSlot]);
  };

  const moveNav = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedNav.length) return;
    const copy = [...orderedNav];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChangeNavbar(copy.map((n, idx) => ({ ...n, order: idx + 1 })));
  };

  const handleSaveNav = () => {
    if (!editingNav || !editingNav.label.trim() || !editingNav.href.trim()) return;
    const exists = orderedNav.some((n) => n.id === editingNav.id);
    const cleanNav: NavItemConfig = {
      ...editingNav,
      label: editingNav.label.trim(),
      href: editingNav.href.trim(),
    };
    if (exists) {
      onChangeNavbar(orderedNav.map((n) => (n.id === cleanNav.id ? cleanNav : n)));
    } else {
      onChangeNavbar([...orderedNav, { ...cleanNav, order: orderedNav.length + 1 }]);
    }
    setEditingNav(null);
  };

  const addSubLink = () => {
    if (!editingNav || !newSubLabel.trim() || !newSubHref.trim()) return;
    const sub: NavSubLink = {
      id: `sub-${Date.now()}`,
      label: newSubLabel.trim(),
      href: newSubHref.trim(),
      visible: true,
    };
    setEditingNav({ ...editingNav, children: [...editingNav.children, sub] });
    setNewSubLabel("");
    setNewSubHref("");
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* 1. Homepage Sections Drag & Drop + Inline AdMob Between Sections */}
      <SectionCard
        title="ترتيب أقسام الواجهة الرئيسية وإعلانات AdMob بينها"
        subtitle="الأسماء مطابقة تماماً لأقسام الواجهة الرئيسية (آخر الأخبار، أخبار إسرائيل، أخبار تقنية، فن و موضة...) مع إمكانية إدراج إعلان AdMob بعد أي قسم"
        icon={<Layers className="size-5" />}
        className="xl:col-span-7"
        actions={
          onJumpToAdMobTab ? (
            <button
              type="button"
              onClick={onJumpToAdMobTab}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0F172A] hover:border-[#EAB308]"
            >
              <Smartphone className="size-3.5 text-[#EAB308]" />
              <span>إعدادات وحدات AdMob</span>
            </button>
          ) : null
        }
      >
        <div className="space-y-2.5">
          {orderedSections.map((sec, idx) => {
            const isOver = overIdx === idx && draggedIdx !== idx;
            const attachedAds = betweenAds.filter((a) => a.afterSectionKey === sec.siteSectionKey);

            return (
              <div key={sec.id} className="space-y-1.5">
                <div
                  draggable
                  onDragStart={() => setDraggedIdx(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverIdx(idx);
                  }}
                  onDragEnd={() => {
                    setDraggedIdx(null);
                    setOverIdx(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedIdx !== null) reorderSections(draggedIdx, idx);
                    setDraggedIdx(null);
                    setOverIdx(null);
                  }}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                    isOver
                      ? "border-2 border-[#EAB308] bg-[#FEF9C3]/40"
                      : sec.visible
                        ? "border-slate-200 bg-white hover:border-slate-300"
                        : "border-slate-200/70 bg-slate-50 opacity-65"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className="cursor-grab rounded-lg bg-[#F8FAFC] p-1.5 text-slate-400 hover:text-[#0F172A] active:cursor-grabbing"
                      title="اسحب لإعادة الترتيب"
                    >
                      <GripVertical className="size-4.5" />
                    </span>

                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#FEF9C3] text-xs font-black text-[#0F172A]">
                      {idx + 1}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-xs font-black text-[#0F172A] sm:text-sm">
                          {sec.title}
                        </p>
                        {sec.badgeText ? (
                          <span className="rounded-full bg-[#FEF9C3] px-2 py-0.5 text-[10px] font-extrabold text-[#854D0E]">
                            {sec.badgeText}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                        {sec.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => quickAddBetweenAd(sec)}
                      title={`إضافة إعلان AdMob بعد قسم ${sec.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-[#FEF9C3]/50 px-2 py-1 text-[10px] font-black text-[#0F172A] transition hover:bg-[#FACC15]"
                    >
                      <Smartphone className="size-3 text-[#B45309]" />
                      <span>+ إعلان AdMob</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderSections(idx, idx - 1)}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        title="تحريك لأعلى"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedSections.length - 1}
                        onClick={() => reorderSections(idx, idx + 1)}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                        title="تحريك لأسفل"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                    </div>

                    <ToggleSwitch
                      checked={sec.visible}
                      onChange={(next) => toggleSectionVisible(sec.id, next)}
                      size="sm"
                    />
                  </div>
                </div>

                {/* Attached Between-Section AdMob Slots directly after this section */}
                {attachedAds.map((adSlot) => (
                  <div
                    key={adSlot.id}
                    className={`mr-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2 text-xs ${
                      adSlot.enabled
                        ? "border-[#EAB308] bg-[#FEF9C3]/35 text-[#0F172A]"
                        : "border-slate-300 bg-slate-50 text-slate-500 opacity-70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <Smartphone className="size-4 shrink-0 text-[#B45309]" />
                      <span className="truncate font-black">{adSlot.label}</span>
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                        {adSlot.adFormat === "native"
                          ? "Native"
                          : adSlot.adFormat === "interstitial_trigger"
                            ? "Interstitial"
                            : "Banner"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <ToggleSwitch
                        checked={adSlot.enabled}
                        onChange={(next) =>
                          onChangeBetweenAds(
                            betweenAds.map((x) =>
                              x.id === adSlot.id ? { ...x, enabled: next } : x,
                            ),
                          )
                        }
                        size="sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangeBetweenAds(betweenAds.filter((x) => x.id !== adSlot.id))
                        }
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                        title="إزالة موضع الإعلان"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* 2. Top Navbar & Sub-Links Manager */}
      <SectionCard
        title="إدارة القائمة العلوية (Navbar)"
        subtitle="إضافة، تعديل، وإعادة ترتيب الروابط الرئيسية والأقسام الفرعية"
        icon={<Link2 className="size-5" />}
        className="xl:col-span-5"
        actions={
          <button
            type="button"
            onClick={() =>
              setEditingNav({
                id: `nav-${Date.now()}`,
                label: "",
                href: "/",
                visible: true,
                order: orderedNav.length + 1,
                children: [],
              })
            }
            className="inline-flex items-center gap-1 rounded-xl bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
          >
            <Plus className="size-3.5" />
            <span>رابط جديد</span>
          </button>
        }
      >
        <div className="space-y-2.5">
          {orderedNav.map((nav, idx) => (
            <div
              key={nav.id}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#0F172A]">{nav.label}</span>
                    <span dir="ltr" className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                      {nav.href}
                    </span>
                  </div>
                  {nav.children.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {nav.children.map((sub) => (
                        <span
                          key={sub.id}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600"
                        >
                          ↳ {sub.label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveNav(idx, -1)}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowUp className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedNav.length - 1}
                    onClick={() => moveNav(idx, 1)}
                    className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                  >
                    <ArrowDown className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingNav({ ...nav, children: [...nav.children] })}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-[#EAB308]"
                    title="تعديل الرابط"
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                  <ToggleSwitch
                    checked={nav.visible}
                    onChange={(next) =>
                      onChangeNavbar(
                        orderedNav.map((n) => (n.id === nav.id ? { ...n, visible: next } : n)),
                      )
                    }
                    size="sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeNavbar(orderedNav.filter((n) => n.id !== nav.id))
                    }
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                    title="حذف الرابط"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {editingNav ? (
          <div className="mt-4 rounded-2xl border-2 border-[#FACC15] bg-white p-4">
            <h4 className="text-xs font-black text-[#0F172A]">
              تحرير الرابط والأقسام الفرعية
            </h4>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">اسم القسم</label>
                <input
                  type="text"
                  value={editingNav.label}
                  onChange={(e) => setEditingNav({ ...editingNav, label: e.target.value })}
                  placeholder="مثال: آخر الأخبار"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">المسار (URL)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editingNav.href}
                  onChange={(e) => setEditingNav({ ...editingNav, href: e.target.value })}
                  placeholder="/news"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-extrabold text-slate-600">الروابط الفرعية المنسدلة:</p>
              <div className="mt-1.5 space-y-1.5">
                {editingNav.children.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-bold text-[#0F172A]">
                      {sub.label} <span dir="ltr" className="text-slate-400">({sub.href})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingNav({
                          ...editingNav,
                          children: editingNav.children.filter((c) => c.id !== sub.id),
                        })
                      }
                      className="text-rose-600 hover:underline"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <input
                  type="text"
                  value={newSubLabel}
                  onChange={(e) => setNewSubLabel(e.target.value)}
                  placeholder="اسم الرابط الفرعي"
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newSubHref}
                  onChange={(e) => setNewSubHref(e.target.value)}
                  placeholder="/sub-path"
                  className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={addSubLink}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white"
                >
                  + فرعي
                </button>
              </div>
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingNav(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveNav}
                className="rounded-xl bg-[#FACC15] px-4 py-1.5 text-xs font-black text-[#0F172A]"
              >
                تطبيق الرابط
              </button>
            </div>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
