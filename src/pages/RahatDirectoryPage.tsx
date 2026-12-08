import React from 'react';
import {
  RAHAT_CATEGORIES,
  RAHAT_NEIGHBORHOODS,
  loadRahatBusinesses,
  subscribeRahatDirectory,
  type RahatBusiness,
} from '../data/rahatDirectoryData';
import { DirectoryLogoGrid } from '../components/DirectoryLogoGrid';
import { DirectoryDashboardControl } from '../components/DirectoryDashboardControl';

export const RahatDirectoryPage: React.FC = () => {
  const [businesses, setBusinesses] = React.useState<RahatBusiness[]>(() =>
    loadRahatBusinesses()
  );
  const [selectedShopId, setSelectedShopId] = React.useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return params.get('shop') || '';
  });
  const [searchQuery, setSearchQuery] = React.useState<string>('');
  const [category, setCategory] = React.useState<string>('الكل');
  const [neighborhood, setNeighborhood] = React.useState<string>('كل المناطق');
  const [showOwnerPanel, setShowOwnerPanel] = React.useState<boolean>(false);

  React.useEffect(() => {
    return subscribeRahatDirectory(() => {
      setBusinesses(loadRahatBusinesses());
    });
  }, []);

  const selectedShop = React.useMemo(
    () => businesses.find((b) => b.id === selectedShopId) ?? null,
    [businesses, selectedShopId]
  );

  const filteredBusinesses = React.useMemo(() => {
    return businesses
      .filter((b) => {
        if (category !== 'الكل' && b.category !== category) return false;
        if (neighborhood !== 'كل المناطق' && b.neighborhood !== neighborhood) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          return (
            b.name.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.neighborhood.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => Number(b.isVip) - Number(a.isVip));
  }, [businesses, category, neighborhood, searchQuery]);

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 dark:bg-slate-950 py-6 px-4 md:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-gradient-to-l from-emerald-700 to-teal-800 rounded-3xl p-6 md:p-8 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block bg-white/15 text-xs font-bold px-3 py-1 rounded-full mb-2">
              رهط بوست • الدليل التجاري والخدمي
            </span>
            <h1 className="text-2xl md:text-3xl font-black">
              دليل محلات وخدمات رهط
            </h1>
            <p className="text-sm text-emerald-100 mt-1">
              تصفح المحلات عبر مربعات الشعارات وتواصل مباشرة مع أصحاب المصالح في رهط
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowOwnerPanel((prev) => !prev)}
            className="px-4 py-2.5 rounded-2xl bg-white text-emerald-900 font-extrabold text-xs md:text-sm shadow hover:bg-emerald-50 transition"
          >
            {showOwnerPanel ? 'إغلاق لوحة صاحب المحل' : 'تحكم بصفحة محلك'}
          </button>
        </div>

        {showOwnerPanel && (
          <DirectoryDashboardControl isAdmin={false} />
        )}

        {selectedShop && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-6 border-2 border-emerald-500 shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center overflow-hidden shadow"
                  style={{ backgroundColor: selectedShop.brandColor }}
                >
                  {selectedShop.logoUrl ? (
                    <img
                      src={selectedShop.logoUrl}
                      alt={selectedShop.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-black text-2xl">
                      {selectedShop.name.slice(0, 2)}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                      {selectedShop.name}
                    </h2>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        selectedShop.isOpen
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {selectedShop.isOpen ? 'مفتوح الآن' : 'مغلق حالياً'}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-slate-500 mt-1">
                    {selectedShop.category} • {selectedShop.neighborhood} • ساعات العمل: {selectedShop.hours}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedShopId('')}
                className="text-xs font-bold text-slate-400 hover:text-slate-600"
              >
                إغلاق البطاقة ✕
              </button>
            </div>

            <p className="mt-4 text-sm text-slate-700 dark:text-slate-300">
              {selectedShop.description}
            </p>

            {selectedShop.dailyOffer && (
              <div className="mt-4 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold">
                عرض اليوم: {selectedShop.dailyOffer}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`tel:${selectedShop.phone}`}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                اتصال مباشر ({selectedShop.phone})
              </a>
              <a
                href={`https://wa.me/${selectedShop.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold"
              >
                محادثة واتساب
              </a>
              <a
                href={selectedShop.mapUrl || 'https://maps.google.com/?q=Rahat'}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold"
              >
                الموقع على الخريطة
              </a>
            </div>
          </section>
        )}

        <DirectoryLogoGrid
          businesses={businesses}
          isHomeWidget={false}
          onSelectBusiness={(id) => setSelectedShopId(id)}
        />

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن اسم المحل أو الخدمة في رهط..."
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
          >
            {RAHAT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
          >
            {RAHAT_NEIGHBORHOODS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBusinesses.map((biz) => (
            <div
              key={biz.id}
              onClick={() => setSelectedShopId(biz.id)}
              className="cursor-pointer bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 shadow-sm transition space-y-3"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                  style={{ backgroundColor: biz.brandColor }}
                >
                  {biz.logoUrl ? (
                    <img src={biz.logoUrl} alt={biz.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white font-black text-lg">{biz.name.slice(0, 2)}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-extrabold text-slate-900 dark:text-white truncate">
                    {biz.name}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">
                    {biz.category} • {biz.neighborhood}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                {biz.description}
              </p>

              {biz.dailyOffer && (
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-lg">
                  {biz.dailyOffer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </main>
  );
};

export default RahatDirectoryPage;
