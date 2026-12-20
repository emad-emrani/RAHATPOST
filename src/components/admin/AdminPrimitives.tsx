import { CheckCircle2, AlertTriangle, Info, RotateCcw, Save, X } from "lucide-react";
import type { ReactNode } from "react";
import type { ToastMessage } from "./types";

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = "md",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const trackCls =
    size === "sm"
      ? "h-5 w-9"
      : "h-6 w-11";
  const thumbCls =
    size === "sm"
      ? `size-3.5 ${checked ? "-translate-x-4" : "-translate-x-0.5"}`
      : `size-4.5 ${checked ? "-translate-x-5" : "-translate-x-0.5"}`;

  return (
    <label
      className={`inline-flex items-center justify-between gap-3 ${
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer"
      }`}
    >
      {(label || description) ? (
        <span className="min-w-0 flex-1 text-right">
          {label ? <span className="block text-xs font-extrabold text-[#0F172A] sm:text-sm">{label}</span> : null}
          {description ? <span className="mt-0.5 block text-[11px] font-medium text-slate-500">{description}</span> : null}
        </span>
      ) : null}

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#FACC15] focus:ring-offset-1 ${trackCls} ${
          checked
            ? "border-[#EAB308] bg-[#FACC15]"
            : "border-slate-300 bg-slate-200"
        }`}
      >
        <span
          className={`inline-block rounded-full bg-[#0F172A] shadow-xs transition-transform duration-150 ${
            checked ? "bg-[#0F172A]" : "bg-white"
          } ${thumbCls}`}
        />
      </button>
    </label>
  );
}

export function DashboardSkeleton() {
  return (
    <div dir="rtl" className="space-y-4 p-4 sm:p-6" aria-busy="true" aria-label="جاري تحميل لوحة التحكم">
      <div className="h-16 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((k) => (
          <div key={k} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-2.5 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      dir="rtl"
      className="pointer-events-none fixed bottom-5 left-5 z-50 flex max-w-sm flex-col gap-2.5"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const isSuccess = t.type === "success";
        const isError = t.type === "error";
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg transition-all ${
              isSuccess
                ? "border-emerald-200 bg-white text-[#0F172A]"
                : isError
                  ? "border-rose-200 bg-rose-50 text-rose-950"
                  : "border-[#FACC15] bg-white text-[#0F172A]"
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {isSuccess ? (
                <CheckCircle2 className="size-5 text-emerald-600" />
              ) : isError ? (
                <AlertTriangle className="size-5 text-rose-600" />
              ) : (
                <Info className="size-5 text-[#EAB308]" />
              )}
            </span>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-xs font-extrabold">{t.title}</p>
              {t.description ? (
                <p className="mt-0.5 text-[11px] font-medium text-slate-600">{t.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="إغلاق الإشعار"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function FloatingSaveBar({
  dirty,
  saving,
  autoSave,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  autoSave: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  if (!dirty && !saving) return null;

  return (
    <div
      dir="rtl"
      className="fixed bottom-4 right-1/2 z-40 flex translate-x-1/2 items-center gap-3 rounded-2xl border border-[#EAB308] bg-[#0F172A] px-4 py-2.5 text-white shadow-2xl"
    >
      <span className="size-2.5 animate-pulse rounded-full bg-[#FACC15]" />
      <span className="text-xs font-bold whitespace-nowrap">
        {saving
          ? "جاري حفظ ومزامنة التغييرات…"
          : autoSave
            ? "سيتم الحفظ التلقائي خلال لحظات…"
            : "لديك تعديلات غير محفوظة"}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-1.5 text-xs font-black text-[#0F172A] transition hover:bg-[#EAB308] disabled:opacity-60"
        >
          <Save className="size-3.5" />
          <span>حفظ التغييرات</span>
        </button>
        {!saving ? (
          <button
            type="button"
            onClick={onDiscard}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
          >
            <RotateCcw className="size-3.5" />
            <span>تراجع</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  icon,
  actions,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          {icon ? (
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#FEF9C3] text-[#0F172A]">
              {icon}
            </span>
          ) : null}
          <div>
            <h2 className="text-sm font-black text-[#0F172A] sm:text-base">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs font-medium text-slate-500">{subtitle}</p> : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}
