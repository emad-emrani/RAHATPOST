import React, { useState } from 'react';
import { RahatBusiness } from '../data/rahatDirectoryData';

interface DirectoryDashboardControlProps {
  businesses: RahatBusiness[];
  onUpdateBusiness: (updated: RahatBusiness) => void;
  onAddBusiness: (created: RahatBusiness) => void;
  isAdmin?: boolean;
}

export const DirectoryDashboardControl: React.FC<DirectoryDashboardControlProps> = ({
  businesses,
  onUpdateBusiness,
  onAddBusiness,
  isAdmin = true,
}) => {
  const [selectedId, setSelectedId] = useState<string>(businesses[0]?.id || '');
  const activeBiz = businesses.find((b) => b.id === selectedId) || businesses[0];

  if (!activeBiz) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateBusiness({ ...activeBiz, logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div dir="rtl" className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            إدارة مربع الشعار وصفحة المحل في دليل رهط
          </h3>
          <p className="text-xs text-slate-500">
            تحكم مباشر في شعار المحل، حالة الفتح/الإغلاق، والعرض اليومي الظاهر في الواجهة الرئيسية
          </p>
        </div>

        <select
          value={activeBiz.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
        >
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.category})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Live Square Tile Preview */}
        <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
          <span className="text-xs font-bold text-slate-500 mb-3">معاينة حية لمربع الواجهة الرئيسية</span>
          <div className="relative w-32 h-32 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md flex flex-col items-center justify-center p-3">
            <span
              className={`absolute top-2.5 right-2.5 w-3 h-3 rounded-full ${
                activeBiz.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            {activeBiz.isVip && (
              <span className="absolute top-2.5 left-2.5 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded">
                VIP
              </span>
            )}
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center overflow-hidden"
              style={{ backgroundColor: activeBiz.brandColor }}
            >
              {activeBiz.logoUrl ? (
                <img src={activeBiz.logoUrl} alt={activeBiz.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-white font-black text-xl">{activeBiz.name.slice(0, 2)}</span>
              )}
            </div>
            <span className="mt-2 text-xs font-bold text-slate-800 dark:text-white line-clamp-1">
              {activeBiz.name}
            </span>
          </div>
        </div>

        {/* Form Controls */}
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">اسم المحل</label>
            <input
              type="text"
              value={activeBiz.name}
              onChange={(e) => onUpdateBusiness({ ...activeBiz, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">رفع شعار (Logo) جديد</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="w-full text-xs file:ml-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-emerald-600 file:text-white file:font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">حالة المحل الآن</label>
            <button
              type="button"
              onClick={() => onUpdateBusiness({ ...activeBiz, isOpen: !activeBiz.isOpen })}
              className={`w-full py-2 px-3 rounded-xl text-sm font-bold transition ${
                activeBiz.isOpen
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-rose-100 text-rose-800 border border-rose-300'
              }`}
            >
              {activeBiz.isOpen ? '🟢 مفتوح الآن (اضغط للإغلاق)' : '🔴 مغلق حالياً (اضغط للفتح)'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">لون خلفية الشعار</label>
            <input
              type="color"
              value={activeBiz.brandColor}
              onChange={(e) => onUpdateBusiness({ ...activeBiz, brandColor: e.target.value })}
              className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">العرض اليومي / رسالة سريعة</label>
            <input
              type="text"
              value={activeBiz.dailyOffer || ''}
              placeholder="مثال: خصم 20% اليوم فقط..."
              onChange={(e) => onUpdateBusiness({ ...activeBiz, dailyOffer: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          {isAdmin && (
            <div className="sm:col-span-2 flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeBiz.showOnHome}
                  onChange={(e) => onUpdateBusiness({ ...activeBiz, showOnHome: e.target.checked })}
                  className="rounded text-emerald-600"
                />
                إظهار المربع في الواجهة الرئيسية
              </label>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeBiz.isVip}
                  onChange={(e) => onUpdateBusiness({ ...activeBiz, isVip: e.target.checked })}
                  className="rounded text-amber-500"
                />
                تمييز بشارة VIP
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
