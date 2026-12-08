import React from 'react';
import {
  RAHAT_CATEGORIES,
  RAHAT_NEIGHBORHOODS,
  loadRahatBusinesses,
  saveRahatBusinesses,
  subscribeRahatDirectory,
  type RahatBusiness,
} from '../data/rahatDirectoryData';

export interface DirectoryDashboardControlProps {
  businesses?: RahatBusiness[];
  onSaveBusinesses?: (list: RahatBusiness[]) => void;
  isAdmin?: boolean;
}

export const DirectoryDashboardControl: React.FC<DirectoryDashboardControlProps> = ({
  businesses: propBusinesses,
  onSaveBusinesses,
  isAdmin = true,
}) => {
  const [internalList, setInternalList] = React.useState<RahatBusiness[]>(() =>
    loadRahatBusinesses()
  );
  const [selectedId, setSelectedId] = React.useState<string>('');
  const [pinInput, setPinInput] = React.useState<string>('');
  const [ownerUnlocked, setOwnerUnlocked] = React.useState<boolean>(isAdmin);
  const [statusMessage, setStatusMessage] = React.useState<string>('');

  React.useEffect(() => {
    setOwnerUnlocked(isAdmin);
  }, [isAdmin]);

  React.useEffect(() => {
    return subscribeRahatDirectory(() => {
      setInternalList(loadRahatBusinesses());
    });
  }, []);

  const businesses = propBusinesses ?? internalList;
  const activeBiz =
    businesses.find((b) => b.id === selectedId) ?? businesses[0] ?? null;

  const commitList = (nextList: RahatBusiness[], msg?: string) => {
    setInternalList(nextList);
    saveRahatBusinesses(nextList);
    if (onSaveBusinesses) {
      onSaveBusinesses(nextList);
    }
    if (msg) {
      setStatusMessage(msg);
      window.setTimeout(() => setStatusMessage(''), 2500);
    }
  };

  const updateActive = (patch: Partial<RahatBusiness>) => {
    if (!activeBiz) return;
    const next = businesses.map((item) =>
      item.id === activeBiz.id ? { ...item, ...patch } : item
    );
    commitList(next, 'تم حفظ التعديلات بنجاح');
  };

  const handleAddShop = () => {
    const newShop: RahatBusiness = {
      id: `biz-${Date.now()}`,
      name: 'محل جديد في رهط',
      category: RAHAT_CATEGORIES[1] || 'تسوق وتموين',
      neighborhood: RAHAT_NEIGHBORHOODS[1] || 'المركز التجاري - السوق البلدي',
      logoUrl: '',
      brandColor: '#059669',
      isOpen: true,
      isVip: false,
      showOnHome: true,
      dailyOffer: '',
      phone: '08-9900000',
      whatsapp: '972500000000',
      hours: '09:00 - 21:00',
      description: 'وصف المحل والخدمات المقدمة لأهل رهط والمنطقة.',
      mapUrl: 'https://maps.google.com/?q=Rahat',
      ownerPin: '1234',
    };
    const next = [newShop, ...businesses];
    setSelectedId(newShop.id);
    commitList(next, 'تمت إضافة المحل الجديد إلى الدليل');
  };

  const handleDeleteShop = () => {
    if (!activeBiz || businesses.length <= 1) return;
    const next = businesses.filter((b) => b.id !== activeBiz.id);
    setSelectedId(next[0]?.id || '');
    commitList(next, 'تم حذف المحل من الدليل');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeBiz) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = activeBiz.brandColor || '#059669';
          ctx.fillRect(0, 0, size, size);
          const scale = Math.max(size / img.width, size / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
          updateActive({ logoUrl: canvas.toDataURL('image/webp', 0.85) });
        } else {
          updateActive({ logoUrl: reader.result as string });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleVerifyPin = () => {
    if (!activeBiz) return;
    if (pinInput.trim() === (activeBiz.ownerPin || '1234')) {
      setOwnerUnlocked(true);
      setStatusMessage('تم الدخول إلى لوحة تحكم المحل');
    } else {
      setStatusMessage('رمز الدخول غير صحيح');
    }
  };

  if (!activeBiz) return null;

  return (
    <div
      dir="rtl"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            لوحة تحكم دليل محلات وخدمات رهط (مربعات الشعارات)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تحديث الشعار، حالة المحل، العرض اليومي، والظهور في مربعات الواجهة الرئيسية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeBiz.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              if (!isAdmin) setOwnerUnlocked(false);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.category})
              </option>
            ))}
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={handleAddShop}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
            >
              + إضافة محل
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
          {statusMessage}
        </div>
      )}

      {!isAdmin && !ownerUnlocked ? (
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center gap-3">
          <span className="text-sm font-bold">أدخل رمز صاحب المحل للتعديل:</span>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="رمز الدخول (افتراضي 1234)"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
          <button
            type="button"
            onClick={handleVerifyPin}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-bold"
          >
            دخول
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
            <span className="text-xs font-bold text-slate-500 mb-3">
              معاينة مربع الشعار في الرئيسية
            </span>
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
                  <img
                    src={activeBiz.logoUrl}
                    alt={activeBiz.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white font-black text-xl">
                    {activeBiz.name.slice(0, 2)}
                  </span>
                )}
              </div>
              <span className="mt-2 text-xs font-bold text-slate-800 dark:text-white line-clamp-1">
                {activeBiz.name}
              </span>
            </div>

            {activeBiz.logoUrl && (
              <button
                type="button"
                onClick={() => updateActive({ logoUrl: '' })}
                className="mt-3 text-xs text-rose-600 font-bold hover:underline"
              >
                إزالة صورة الشعار
              </button>
            )}
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">اسم المحل</label>
              <input
                type="text"
                value={activeBiz.name}
                onChange={(e) => updateActive({ name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">التصنيف</label>
              <select
                value={activeBiz.category}
                onChange={(e) => updateActive({ category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {RAHAT_CATEGORIES.filter((c) => c !== 'الكل').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">الحي / المنطقة في رهط</label>
              <select
                value={activeBiz.neighborhood}
                onChange={(e) => updateActive({ neighborhood: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {RAHAT_NEIGHBORHOODS.filter((n) => n !== 'كل المناطق').map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رفع شعار المحل (Logo)</label>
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
                onClick={() => updateActive({ isOpen: !activeBiz.isOpen })}
                className={`w-full py-2 px-3 rounded-xl text-sm font-bold transition ${
                  activeBiz.isOpen
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border border-rose-300'
                }`}
              >
                {activeBiz.isOpen ? 'مفتوح الآن (اضغط للإغلاق)' : 'مغلق حالياً (اضغط للفتح)'}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">لون هوية المربع</label>
              <input
                type="color"
                value={activeBiz.brandColor}
                onChange={(e) => updateActive({ brandColor: e.target.value })}
                className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رقم الهاتف</label>
              <input
                type="text"
                value={activeBiz.phone}
                onChange={(e) => updateActive({ phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">واتساب (دولي بدون +)</label>
              <input
                type="text"
                value={activeBiz.whatsapp}
                onChange={(e) => updateActive({ whatsapp: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">ساعات العمل</label>
              <input
                type="text"
                value={activeBiz.hours}
                onChange={(e) => updateActive({ hours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">رمز صاحب المحل (PIN)</label>
              <input
                type="text"
                value={activeBiz.ownerPin}
                onChange={(e) => updateActive({ ownerPin: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">العرض اليومي البارز</label>
              <input
                type="text"
                value={activeBiz.dailyOffer}
                placeholder="مثال: خصم 20% اليوم فقط..."
                onChange={(e) => updateActive({ dailyOffer: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1">وصف المحل والخدمات</label>
              <textarea
                rows={2}
                value={activeBiz.description}
                onChange={(e) => updateActive({ description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            {isAdmin && (
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeBiz.showOnHome}
                      onChange={(e) => updateActive({ showOnHome: e.target.checked })}
                      className="rounded text-emerald-600"
                    />
                    إظهار في مربعات الواجهة الرئيسية
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeBiz.isVip}
                      onChange={(e) => updateActive({ isVip: e.target.checked })}
                      className="rounded text-amber-500"
                    />
                    تمييز المحل بشارة VIP
                  </label>
                </div>

                {businesses.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDeleteShop}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition"
                  >
                    حذف المحل
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DirectoryDashboardControl;
