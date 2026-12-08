import React from 'react';
import {
  BUS_ROUTE_TYPE_META,
  loadRahatBuses,
  parseBusNumber,
  saveRahatBuses,
  sortRahatBuses,
  subscribeRahatBuses,
  type BusRouteType,
  type RahatBusLine,
} from '../data/rahatBusesData';

export interface BusesDashboardControlProps {
  buses?: RahatBusLine[];
  onSaveBuses?: (list: RahatBusLine[]) => void;
  [key: string]: unknown;
}

export const BusesDashboardControl: React.FC<BusesDashboardControlProps> = ({
  buses: propBuses,
  onSaveBuses,
}) => {
  const [internalBuses, setInternalBuses] = React.useState<RahatBusLine[]>(() =>
    loadRahatBuses()
  );
  const [selectedId, setSelectedId] = React.useState<string>('');
  const [statusMsg, setStatusMsg] = React.useState<string>('');

  React.useEffect(() => {
    return subscribeRahatBuses(() => {
      setInternalBuses(loadRahatBuses());
    });
  }, []);

  const buses = propBuses ?? internalBuses;
  const orderedList = React.useMemo(
    () =>
      [...buses].sort(
        (a, b) =>
          (a.customOrder ?? 999) - (b.customOrder ?? 999) ||
          parseBusNumber(a.lineNumber) - parseBusNumber(b.lineNumber)
      ),
    [buses]
  );

  const activeBus =
    orderedList.find((b) => b.id === selectedId) ?? orderedList[0] ?? null;

  const commitBuses = (nextList: RahatBusLine[], message?: string) => {
    setInternalBuses(nextList);
    saveRahatBuses(nextList);
    if (onSaveBuses) {
      onSaveBuses(nextList);
    }
    if (message) {
      setStatusMsg(message);
      window.setTimeout(() => setStatusMsg(''), 2500);
    }
  };

  const updateActiveBus = (patch: Partial<RahatBusLine>) => {
    if (!activeBus) return;
    const next = buses.map((item) =>
      item.id === activeBus.id ? { ...item, ...patch } : item
    );
    commitBuses(next, 'تم حفظ بيانات الحافلة');
  };

  const handleAutoSortByNumber = () => {
    const sorted = sortRahatBuses(buses, 'number-asc').map((item, index) => ({
      ...item,
      customOrder: index + 1,
    }));
    commitBuses(sorted, 'تم ترتيب جميع الخطوط تصاعدياً حسب رقم الحافلة (1 ← 999)');
  };

  const handleMoveOrder = (busId: string, direction: -1 | 1) => {
    const idx = orderedList.findIndex((b) => b.id === busId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= orderedList.length) return;
    const swapped = [...orderedList];
    const temp = swapped[idx];
    swapped[idx] = swapped[targetIdx];
    swapped[targetIdx] = temp;
    const normalized = swapped.map((b, i) => ({ ...b, customOrder: i + 1 }));
    commitBuses(normalized, 'تم تحديث ترتيب الخط');
  };

  const handleAddBus = () => {
    const newBus: RahatBusLine = {
      id: `bus-${Date.now()}`,
      lineNumber: '6',
      routeType: 'internal',
      title: 'خط جديد في رهط',
      fromStation: 'رهط - المركز التجاري',
      toStation: 'الأحياء الجديدة',
      mainStops: ['المركز التجاري', 'البلدية', 'الأحياء الجديدة'],
      firstBus: '06:00',
      lastBus: '21:30',
      frequencyMinutes: 20,
      scheduleTimes: [],
      weekendNote: 'الجمعة حتى 15:00',
      operator: 'جاليم (Galim)',
      platformOrStop: 'محطة المركز التجاري',
      priceILS: '5.5 ₪',
      durationMinutes: 20,
      isActive: true,
      isPinned: false,
      showOnHome: true,
      customOrder: orderedList.length + 1,
      alertNote: '',
    };
    const next = [...orderedList, newBus];
    setSelectedId(newBus.id);
    commitBuses(next, 'تمت إضافة خط حافلة جديد');
  };

  const handleDeleteBus = () => {
    if (!activeBus || buses.length <= 1) return;
    const next = orderedList
      .filter((b) => b.id !== activeBus.id)
      .map((b, i) => ({ ...b, customOrder: i + 1 }));
    setSelectedId(next[0]?.id || '');
    commitBuses(next, 'تم حذف خط الحافلة');
  };

  if (!activeBus) return null;

  const activeMeta = BUS_ROUTE_TYPE_META[activeBus.routeType];

  return (
    <div
      dir="rtl"
      className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 md:p-6 shadow-sm space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
            لوحة إدارة وترتيب باصات رهط
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تحكم كامل برقم الحافلة، ترتيب الظهور، المحطات، المواعيد، والظهور في الواجهة الرئيسية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutoSortByNumber}
            className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-extrabold transition"
          >
            🔢 ترتيب تلقائي بالأرقام (1 ← 999)
          </button>
          <button
            type="button"
            onClick={handleAddBus}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition"
          >
            + إضافة خط باص
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Right Column: Ordered Bus List with Quick Up/Down Sorting */}
        <div className="lg:col-span-4 space-y-2 max-h-[30rem] overflow-y-auto pl-1">
          <div className="text-xs font-extrabold text-slate-500 mb-2">
            قائمة وترتيب الخطوط الحالية ({orderedList.length}):
          </div>
          {orderedList.map((bus, idx) => {
            const meta = BUS_ROUTE_TYPE_META[bus.routeType];
            const isSelected = bus.id === activeBus.id;
            return (
              <div
                key={bus.id}
                onClick={() => setSelectedId(bus.id)}
                className={`cursor-pointer rounded-2xl p-2.5 border transition flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    style={{ background: meta.shieldBg }}
                    className="w-11 h-11 rounded-xl text-white font-black text-base tabular-nums flex items-center justify-center shrink-0 shadow-sm"
                  >
                    {bus.lineNumber}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                      خط {bus.lineNumber} • {meta.shortLabel}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {bus.fromStation} ← {bus.toStation}
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveOrder(bus.id, -1)}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black disabled:opacity-30"
                    title="رفع الترتيب"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedList.length - 1}
                    onClick={() => handleMoveOrder(bus.id, 1)}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black disabled:opacity-30"
                    title="خفض الترتيب"
                  >
                    ↓
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Left Column: Detailed Bus Editor */}
        <div className="lg:col-span-8 space-y-4">
          {/* Live Bus Number Preview Banner */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                style={{ background: activeMeta.shieldBg }}
                className="w-16 h-16 rounded-2xl text-white flex flex-col items-center justify-center shadow-md"
              >
                <span className="text-[10px] font-bold">خط</span>
                <span className="text-2xl font-black tabular-nums leading-none mt-0.5">
                  {activeBus.lineNumber}
                </span>
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  {activeBus.title}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {activeBus.fromStation} ⬅ {activeBus.toStation} • كل{' '}
                  {activeBus.frequencyMinutes} د
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => updateActiveBus({ isActive: !activeBus.isActive })}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                activeBus.isActive
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}
            >
              {activeBus.isActive ? '🟢 الخط نشط ويعمل' : '🔴 الخط متوقف مؤقتاً'}
            </button>
          </div>

          {/* Form Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-extrabold mb-1">
                رقم الحافلة (البارز)
              </label>
              <input
                type="text"
                value={activeBus.lineNumber}
                onChange={(e) => updateActiveBus({ lineNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 border-emerald-500/60 bg-transparent text-base font-black tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">فئة الخط</label>
              <select
                value={activeBus.routeType}
                onChange={(e) =>
                  updateActiveBus({ routeType: e.target.value as BusRouteType })
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                <option value="internal">داخلي رهط</option>
                <option value="beersheva">بئر السبع وسوروكا</option>
                <option value="train">محطة قطار لهفيم-رهط</option>
                <option value="intercity">بين المدن والبلدات</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                سعر التذكرة (راف-كاف)
              </label>
              <input
                type="text"
                value={activeBus.priceILS}
                onChange={(e) => updateActiveBus({ priceILS: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-extrabold mb-1">
                عنوان ووصف الخط
              </label>
              <input
                type="text"
                value={activeBus.title}
                onChange={(e) => updateActiveBus({ title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                محطة الانطلاق (من)
              </label>
              <input
                type="text"
                value={activeBus.fromStation}
                onChange={(e) => updateActiveBus({ fromStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                الوجهة النهائية (إلى)
              </label>
              <input
                type="text"
                value={activeBus.toStation}
                onChange={(e) => updateActiveBus({ toStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                الرصيف / موقع المحطة
              </label>
              <input
                type="text"
                value={activeBus.platformOrStop}
                onChange={(e) =>
                  updateActiveBus({ platformOrStop: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">أول حافلة</label>
              <input
                type="text"
                value={activeBus.firstBus}
                onChange={(e) => updateActiveBus({ firstBus: e.target.value })}
                placeholder="05:30"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">آخر حافلة</label>
              <input
                type="text"
                value={activeBus.lastBus}
                onChange={(e) => updateActiveBus({ lastBus: e.target.value })}
                placeholder="23:00"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                التردد (كل كم دقيقة)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={activeBus.frequencyMinutes}
                onChange={(e) =>
                  updateActiveBus({
                    frequencyMinutes: Math.max(5, Number(e.target.value) || 20),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                الشركة المشغلة
              </label>
              <input
                type="text"
                value={activeBus.operator}
                onChange={(e) => updateActiveBus({ operator: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-extrabold mb-1">
                مواعيد الجمعة والسبت
              </label>
              <input
                type="text"
                value={activeBus.weekendNote}
                onChange={(e) => updateActiveBus({ weekendNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-extrabold mb-1">
                المحطات الرئيسية بالترتيب (افصل بين كل محطة بفاصلة أو سطر جديد)
              </label>
              <textarea
                rows={2}
                value={activeBus.mainStops.join(' ، ')}
                onChange={(e) => {
                  const stops = e.target.value
                    .split(/[،,\n]+/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  updateActiveBus({ mainStops: stops });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-extrabold mb-1">
                تنبيه أو معلومة مهمة للركاب
              </label>
              <input
                type="text"
                value={activeBus.alertNote}
                onChange={(e) => updateActiveBus({ alertNote: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeBus.showOnHome}
                  onChange={(e) =>
                    updateActiveBus({ showOnHome: e.target.checked })
                  }
                  className="rounded text-emerald-600"
                />
                إظهار في قسم الباصات بالواجهة الرئيسية
              </label>

              <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeBus.isPinned}
                  onChange={(e) =>
                    updateActiveBus({ isPinned: e.target.checked })
                  }
                  className="rounded text-amber-500"
                />
                تثبيت كخط رئيسي مميز
              </label>
            </div>

            {buses.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteBus}
                className="px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-extrabold transition"
              >
                حذف الخط
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusesDashboardControl;
