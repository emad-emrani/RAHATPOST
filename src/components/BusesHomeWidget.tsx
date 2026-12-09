import React from "react";
import { Link } from "@tanstack/react-router";
import { BusBoard } from "@/components/bus-board";

function ClassicBusesFallback() {
  const internal = ["1", "2", "3", "4", "4أ", "5", "6"];
  const intercity = ["40", "423", "427", "450", "451", "452", "454", "455", "462", "466", "467", "471"];
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">باصات رهط</h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">مواعيد الانطلاق الحية ومسارات خطوط غاليم</p>
        </div>
        <Link to="/buses" className="rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-800 dark:bg-stone-800 dark:text-stone-200">جدول الباصات ←</Link>
      </div>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 text-xs font-semibold text-stone-500">داخل رهط:</span>
          {internal.map((n) => (
            <Link key={n} to="/buses" className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-bold text-stone-800 hover:border-amber-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100">{n}</Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ml-1 text-xs font-semibold text-stone-500">بئر السبع وخارجية:</span>
          {intercity.map((n) => (
            <Link key={n} to="/buses" className="rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-bold text-stone-800 hover:border-amber-400 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100">{n}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}

class BusWidgetBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <ClassicBusesFallback />;
    return this.props.children;
  }
}

export function BusesHomeWidget(props: any) {
  const OldBusComp = BusBoard as any;
  return (
    <section data-rp-section="buses" className="my-4">
      <BusWidgetBoundary>
        <OldBusComp compact {...props} />
      </BusWidgetBoundary>
    </section>
  );
}

export default BusesHomeWidget;
