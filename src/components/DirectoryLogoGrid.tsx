import React, { useState } from 'react';
import { RahatBusiness } from '../data/rahatDirectoryData';

interface DirectoryLogoGridProps {
  businesses: RahatBusiness[];
  onSelectBusiness: (businessId: string) => void;
  onViewAllDirectory?: () => void;
  isHomeWidget?: boolean;
}

export const DirectoryLogoGrid: React.FC<DirectoryLogoGridProps> = ({
  businesses,
  onSelectBusiness,
  onViewAllDirectory,
  isHomeWidget = true,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const categories = ['الكل', ...Array.from(new Set(businesses.map((b) => b.category)))];

  const visibleBusinesses = businesses.filter((b) => {
    if (isHomeWidget && !b.showOnHome) return false;
    if (selectedCategory !== 'الكل' && b.category !== selectedCategory) return false;
    return true;
  });

  return (
    <section dir="rtl" className="w-full py-6 px-4 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="w-2.5 h-7 bg-emerald-600 rounded-full inline-block"></span>
            دليل محلات وخدمات رهط
          </h2>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            اضغط على شعار المحل للانتقال مباشرة إلى صفحته في الدليل
          </p>
        </div>

        {isHomeWidget && onViewAllDirectory && (
          <button
            onClick={onViewAllDirectory}
            className="text-sm font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-4 py-2 rounded-xl transition"
          >
            عرض الدليل الكامل ←
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
              selectedCategory === cat
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Modern Square Logos Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3 md:gap-4">
        {visibleBusinesses.map((biz) => (
          <button
            key={biz.id}
            onClick={() => onSelectBusiness(biz.id)}
            className="group relative aspect-square rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col items-center justify-center p-2.5 overflow-hidden text-center"
            title={`${biz.name} - ${biz.category}`}
          >
            {/* Open/Closed Pulse Dot */}
            <span
              className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                biz.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'
              }`}
            />

            {/* VIP or Offer Badge */}
            {biz.isVip ? (
              <span className="absolute top-2 left-2 bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded-md shadow-xs">
                VIP
              </span>
            ) : biz.dailyOffer ? (
              <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                عرض
              </span>
            ) : null}

            {/* Square Logo Container */}
            <div
              className="w-14 h-14 md:w-16 md:h-16 rounded-xl flex items-center justify-center overflow-hidden shadow-xs group-hover:scale-105 transition-transform"
              style={{ backgroundColor: biz.brandColor || '#059669' }}
            >
              {biz.logoUrl ? (
                <img
                  src={biz.logoUrl}
                  alt={biz.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : null}
              <span className="text-white font-black text-lg select-none">
                {biz.name.slice(0, 2)}
              </span>
            </div>

            {/* Business Short Name */}
            <span className="mt-2 text-[11px] md:text-xs font-bold text-slate-800 dark:text-slate-100 line-clamp-1 w-full">
              {biz.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};
