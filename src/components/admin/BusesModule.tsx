import {
  Bus,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Radio,
  Search,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type { BusesTransitConfig, BusLine, BusStopSchedule } from "./types";

export function BusesModule({
  config,
  initialSearch = "",
  onChange,
  onSyncMobileNow,
}: {
  config: BusesTransitConfig;
  initialSearch?: string;
  onChange: (next: BusesTransitConfig) => void;
  onSyncMobileNow: () => void;
}) {
  const [query, setQuery] = useState(initialSearch);
  const [scopeFilter, setScopeFilter] = useState<"all" | "city" | "between">("all");
  const [editingLine, setEditingLine] = useState<BusLine | null>(null);
  const [newStopCode, setNewStopCode] = useState("");
  const [newStopName, setNewStopName] = useState("");
  const [newStopOffset, setNewStopOffset] = useState("5");
  const [timesText, setTimesText] = useState("");

  const filteredLines = useMemo(() => {
    const q = query.trim().toLowerCase();
    return config.lines.filter((l) => {
      if (scopeFilter !== "all" && l.scope !== scopeFilter) return false;
      if (q) {
        const hay = `${l.number} ${l.from} ${l.to} ${l.stops.map((s) => s.name + " " + s.code).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [config.lines, query, scopeFilter]);

  const openEditor = (line?: BusLine) => {
    const target: BusLine = line
      ? structuredClone(line)
      : {
          id: `bus-${Date.now()}`,
          number: "",
          scope: "between",
          from: "رهط",
          to: "بئر السبع",
          operator: "غاليم (Galim · 23)",
          active: true,
          liveTracking: true,
          stops: [{ code: "16258", name: "الحديقة العامة وسط المدينة", offsetMinutes: 0 }],
          arrivalTimes: ["06:00", "07:00", "08:00", "12:00", "16:00"],
        };
    setEditingLine(target);
    setTimesText(target.arrivalTimes.join(", "));
  };

  const saveLine = () => {
    if (!editingLine || !editingLine.number.trim() || !editingLine.from.trim() || !editingLine.to.trim()) {
      return;
    }
    const parsedTimes = timesText
      .split(/[,\s،]+/)
      .map((t) => t.trim())
      .filter((t) => /^\d{1,2}:\d{2}$/.test(t));

    const updated: BusLine = {
      ...editingLine,
      number: editingLine.number.trim(),
      arrivalTimes: parsedTimes.length > 0 ? parsedTimes : editingLine.arrivalTimes,
    };

    const exists = config.lines.some((l) => l.id === updated.id);
    const nextLines = exists
      ? config.lines.map((l) => (l.id === updated.id ? updated : l))
      : [updated, ...config.lines];

    onChange({ ...config, lines: nextLines });
    setEditingLine(null);
  };

  const addStopToEditing = () => {
    if (!editingLine || !newStopName.trim()) return;
    const stop: BusStopSchedule = {
      code: newStopCode.trim() || String(16000 + editingLine.stops.length),
      name: newStopName.trim(),
      offsetMinutes: Math.max(0, Number(newStopOffset) || 0),
    };
    setEditingLine({ ...editingLine, stops: [...editingLine.stops, stop] });
    setNewStopCode("");
    setNewStopName("");
  };

  return (
    <div className="space-y-5">
      {/* Global Transit Controls Card */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Radio className="size-4.5" />
            </span>
            <ToggleSwitch
              checked={config.liveMapEnabled}
              onChange={(next) => onChange({ ...config, liveMapEnabled: next })}
            />
          </div>
          <h3 className="mt-3 text-xs font-black text-[#0F172A] sm:text-sm">
            الخريطة المباشرة لحركة الحافلات
          </h3>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            إظهار الحافلة المتحركة ببث SIRI المباشر ومواقع المحطات على الشوارع
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              <Bus className="size-4.5" />
            </span>
            <ToggleSwitch
              checked={config.pinToHomeTop}
              onChange={(next) => onChange({ ...config, pinToHomeTop: next })}
            />
          </div>
          <h3 className="mt-3 text-xs font-black text-[#0F172A] sm:text-sm">
            إبراز المواصلات في مقدمة الرئيسية
          </h3>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            رفع شبكة خطوط باصات رهط وشحن راف كاف لأعلى الصفحة الرئيسية
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="grid size-9 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <Smartphone className="size-4.5" />
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSyncMobileNow}
                className="rounded-lg bg-[#FACC15] px-2.5 py-1 text-[11px] font-black text-[#0F172A] hover:bg-[#EAB308]"
              >
                مزامنة الآن
              </button>
              <ToggleSwitch
                checked={config.syncMobileApps}
                onChange={(next) => onChange({ ...config, syncMobileApps: next })}
                size="sm"
              />
            </div>
          </div>
          <h3 className="mt-3 text-xs font-black text-[#0F172A] sm:text-sm">
            مزامنة تطبيقي iOS وAndroid
          </h3>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            تحديث فوري لجدول الخطوط والمحطات على تطبيقات الهاتف (Capacitor)
          </p>
        </div>
      </div>

      {/* Bus Lines Directory & Schedule Manager */}
      <SectionCard
        title={`خطوط حافلات رهط · غاليم (${config.lines.length} خط)`}
        subtitle="إبراز رقم الحافلة، المسار، المحطات على الشارع، ومواعيد الانطلاق والوصول"
        icon={<Bus className="size-5" />}
        actions={
          <button
            type="button"
            onClick={() => openEditor()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
          >
            <Plus className="size-4" />
            <span>إضافة خط حافلة</span>
          </button>
        }
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث برقم الحافلة (مثال: 455، 450، 1) أو اسم المحطة..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-9 pl-3 text-xs font-bold text-[#0F172A] focus:border-[#EAB308] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ["all", "كل الخطوط"],
                ["city", "داخلي رهط"],
                ["between", "بين المدن"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setScopeFilter(key)}
                className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                  scopeFilter === key
                    ? "bg-[#0F172A] text-[#FACC15]"
                    : "border border-slate-200 bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredLines.map((line) => (
            <div
              key={line.id}
              className={`rounded-2xl border p-4 transition ${
                line.active
                  ? "border-slate-200 bg-white hover:border-[#EAB308]"
                  : "border-slate-200 bg-slate-50 opacity-65"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* Prominent Yellow Bus Number Badge */}
                  <div className="flex h-12 min-w-14 flex-col items-center justify-center rounded-2xl border-2 border-[#0F172A] bg-[#FACC15] px-2.5 shadow-2xs">
                    <span className="text-base font-black leading-none text-[#0F172A]">
                      {line.number}
                    </span>
                    <span className="mt-0.5 text-[9px] font-extrabold text-[#0F172A]/80">
                      {line.scope === "city" ? "داخلي" : "خارجي"}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-xs font-black text-[#0F172A] sm:text-sm">
                      {line.from} ← {line.to}
                    </h4>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {line.operator} · {line.stops.length} محطات رئيسية
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditor(line)}
                    className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-1.5 text-slate-700 hover:border-[#EAB308]"
                    title="تعديل المسار والمواعيد"
                  >
                    <Edit3 className="size-3.5" />
                  </button>
                  <ToggleSwitch
                    checked={line.active}
                    onChange={(next) =>
                      onChange({
                        ...config,
                        lines: config.lines.map((l) =>
                          l.id === line.id ? { ...l, active: next } : l,
                        ),
                      })
                    }
                    size="sm"
                  />
                </div>
              </div>

              {/* Stops Chips */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {line.stops.slice(0, 5).map((st) => (
                  <span
                    key={`${line.id}-${st.code}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-bold text-slate-700"
                  >
                    <MapPin className="size-2.5 text-[#EAB308]" />
                    {st.name}
                    <span dir="ltr" className="font-mono text-slate-400">
                      #{st.code}
                    </span>
                  </span>
                ))}
                {line.stops.length > 5 ? (
                  <span className="text-[10px] font-extrabold text-slate-400">
                    +{line.stops.length - 5} محطات
                  </span>
                ) : null}
              </div>

              {/* Arrival Times Row */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2.5">
                <Clock className="ml-1 size-3.5 text-slate-400" />
                {line.arrivalTimes.slice(0, 7).map((t) => (
                  <span
                    key={t}
                    dir="ltr"
                    className="rounded-md bg-[#FEF9C3]/70 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-[#0F172A]"
                  >
                    {t}
                  </span>
                ))}
                {line.arrivalTimes.length > 7 ? (
                  <span className="text-[10px] font-bold text-slate-400">
                    +{line.arrivalTimes.length - 7}
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Bus Line Modal Editor */}
      {editingLine ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div
            dir="rtl"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-black text-[#0F172A] sm:text-base">
                {editingLine.number ? `تعديل خط حافلة ${editingLine.number}` : "إضافة خط حافلة جديد"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingLine(null)}
                className="rounded-xl p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-extrabold">رقم الخط *</label>
                  <input
                    type="text"
                    value={editingLine.number}
                    onChange={(e) => setEditingLine({ ...editingLine, number: e.target.value })}
                    placeholder="455"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-black"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">النطاق</label>
                  <select
                    value={editingLine.scope}
                    onChange={(e) =>
                      setEditingLine({
                        ...editingLine,
                        scope: e.target.value as "city" | "between",
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold"
                  >
                    <option value="city">داخلي رهط</option>
                    <option value="between">بين المدن</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">من (الانطلاق) *</label>
                  <input
                    type="text"
                    value={editingLine.from}
                    onChange={(e) => setEditingLine({ ...editingLine, from: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold">إلى (الوجهة) *</label>
                  <input
                    type="text"
                    value={editingLine.to}
                    onChange={(e) => setEditingLine({ ...editingLine, to: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              {/* Stops List Editor */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-[#0F172A]">
                  محطات الخط على الشارع (الاسم، الرمز الرسمي، الدقائق من الانطلاق)
                </label>
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  {editingLine.stops.map((st, idx) => (
                    <div
                      key={`${st.code}-${idx}`}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs shadow-2xs"
                    >
                      <span className="font-bold text-[#0F172A]">
                        {idx + 1}. {st.name}{" "}
                        <span dir="ltr" className="font-mono text-slate-400">
                          (#{st.code} · +{st.offsetMinutes}m)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingLine({
                            ...editingLine,
                            stops: editingLine.stops.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-rose-600 hover:underline"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="mt-2 grid grid-cols-1 gap-2 pt-1 sm:grid-cols-12">
                    <input
                      type="text"
                      value={newStopName}
                      onChange={(e) => setNewStopName(e.target.value)}
                      placeholder="اسم المحطة في الشارع"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:col-span-6"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={newStopCode}
                      onChange={(e) => setNewStopCode(e.target.value)}
                      placeholder="رمز (16258)"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs sm:col-span-3"
                    />
                    <input
                      type="number"
                      dir="ltr"
                      value={newStopOffset}
                      onChange={(e) => setNewStopOffset(e.target.value)}
                      placeholder="+دقائق"
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs sm:col-span-1"
                    />
                    <button
                      type="button"
                      onClick={addStopToEditing}
                      className="rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-xs font-extrabold text-[#FACC15] sm:col-span-2"
                    >
                      + محطة
                    </button>
                  </div>
                </div>
              </div>

              {/* Arrival Times */}
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  مواعيد الانطلاق والوصول (افصل بينها بفاصلة HH:MM)
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={timesText}
                  onChange={(e) => setTimesText(e.target.value)}
                  placeholder="05:50, 06:20, 07:00, 08:00, 12:30, 16:00"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A]"
                />
              </div>

              <ToggleSwitch
                checked={editingLine.liveTracking}
                onChange={(next) => setEditingLine({ ...editingLine, liveTracking: next })}
                label="تفعيل بث GPS المباشر (SIRI) لهذا الخط على الخريطة"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-[#F8FAFC] px-5 py-3">
              <button
                type="button"
                onClick={() => setEditingLine(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={saveLine}
                className="rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-black text-[#0F172A]"
              >
                حفظ بيانات الخط
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
