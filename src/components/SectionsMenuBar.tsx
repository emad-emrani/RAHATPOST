import React, { useEffect, useMemo, useState } from 'react';
import {
  loadRahatDashboardState,
  subscribeRahatAppearance,
  type RahatAppearanceSettings,
  type SectionMenuItem,
  type SectionsMenuStyle,
} from '../data/rahatAppearanceEngine';

export interface SectionsMenuBarProps {
  overrideStyle?: SectionsMenuStyle;
  overrideAppearance?: RahatAppearanceSettings;
  overrideItems?: SectionMenuItem[];
  activeSectionId?: string;
  onSelectSection?: (item: SectionMenuItem) => void;
  isPreview?: boolean;
  [key: string]: unknown;
}

export const SectionsMenuBar: React.FC<SectionsMenuBarProps> = ({
  overrideStyle,
  overrideAppearance,
  overrideItems,
  activeSectionId: propActiveId,
  onSelectSection,
  isPreview = false,
}) => {
  const [dashState, setDashState] = useState(() => loadRahatDashboardState());
  const [internalActiveId, setInternalActiveId] = useState<string>('sec-home');

  useEffect(() => {
    return subscribeRahatAppearance((next) => {
      setDashState(next);
    });
  }, []);

  // Detect active route on initial mount
  useEffect(() => {
    if (isPreview || typeof window === 'undefined') return;
    const currentPath = window.location.pathname || '/';
    const matched = dashState.sectionsMenu.find(
      (s) => s.enabled && s.path === currentPath
    );
    if (matched) {
      setInternalActiveId(matched.id);
    }
  }, [dashState.sectionsMenu, isPreview]);

  const appearance = overrideAppearance ?? dashState.appearance;
  const menuStyle: SectionsMenuStyle =
    overrideStyle ?? appearance.sectionsMenuStyle ?? 'pills';

  const sectionsBlockEnabled = useMemo(() => {
    if (isPreview) return true;
    const blk = dashState.homeBlocks.find((b) => b.id === 'block-sections-menu');
    return blk ? blk.enabled : true;
  }, [dashState.homeBlocks, isPreview]);

  const visibleItems = useMemo(() => {
    const source = overrideItems ?? dashState.sectionsMenu;
    return [...source]
      .filter((item) => item.enabled)
      .sort((a, b) => a.order - b.order);
  }, [dashState.sectionsMenu, overrideItems]);

  if (!sectionsBlockEnabled || visibleItems.length === 0) {
    return null;
  }

  const activeId = propActiveId ?? internalActiveId;
  const primary = appearance.primaryColor || '#ECC94B';
  const secondary = appearance.secondaryColor || '#1E293B';
  const showIcons = appearance.showSectionIcons !== false;
  const showBadges = appearance.showSectionBadges !== false;
  const size = appearance.sectionsMenuSize || 'md';

  const handleItemClick = (item: SectionMenuItem) => {
    setInternalActiveId(item.id);
    if (onSelectSection) {
      onSelectSection(item);
      return;
    }
    if (isPreview || typeof window === 'undefined') return;

    // Try matching existing bottom/top SPA navigation buttons first
    const navElements = Array.from(document.querySelectorAll('nav button, nav a, header a'));
    const matchingNav = navElements.find((el) => {
      const txt = (el.textContent || '').trim();
      return (
        (item.path === '/' && txt === 'الرئيسية') ||
        (item.path.includes('match') && (txt.includes('مباريات') || txt.includes('رياضة'))) ||
        (item.path.includes('director') && txt.includes('الدليل')) ||
        (item.path.includes('bus') && txt.includes('باصات')) ||
        (item.path.includes('news') && txt.includes('الأخبار')) ||
        (item.path.includes('today') && txt.includes('اليوم'))
      );
    });

    if (matchingNav && matchingNav instanceof HTMLElement) {
      matchingNav.click();
      return;
    }

    if (window.location.hash.startsWith('#/')) {
      window.location.hash = `#${item.path}`;
      return;
    }

    window.history.pushState({}, '', item.path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const stickyClass =
    !isPreview && appearance.stickySectionsMenu
      ? 'sticky top-2 z-30'
      : '';

  // --------------------------------------------------------------------------
  // STYLE 1: SQUARES (مربعات أيقونات عصرية مثل الدليل)
  // --------------------------------------------------------------------------
  if (menuStyle === 'squares') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-3.5 sm:p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 sm:gap-3">
            {visibleItems.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  style={
                    isActive
                      ? {
                          borderColor: primary,
                          boxShadow: `0 0 0 2px ${primary}40`,
                        }
                      : undefined
                  }
                  className={`group relative aspect-square rounded-2xl p-2 flex flex-col items-center justify-center text-center transition-all duration-200 hover:-translate-y-0.5 border ${
                    isActive
                      ? 'bg-amber-50/70 dark:bg-slate-800'
                      : 'bg-slate-50/90 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  {showBadges && item.badge && (
                    <span
                      style={{
                        backgroundColor:
                          item.badge === 'مباشر' ? '#E11D48' : primary,
                        color: item.badge === 'مباشر' ? '#FFFFFF' : '#0F172A',
                      }}
                      className="absolute top-1.5 left-1.5 text-[9px] font-black px-1.5 py-0.5 rounded-md leading-none shadow-2xs"
                    >
                      {item.badge}
                    </span>
                  )}

                  <div
                    style={{
                      backgroundColor: isActive
                        ? primary
                        : `${item.accentColor || secondary}18`,
                    }}
                    className={`${
                      size === 'lg'
                        ? 'w-12 h-12 text-2xl'
                        : size === 'sm'
                        ? 'w-9 h-9 text-base'
                        : 'w-11 h-11 text-xl'
                    } rounded-xl flex items-center justify-center transition-transform group-hover:scale-105`}
                  >
                    <span>{showIcons ? item.icon : item.label.slice(0, 2)}</span>
                  </div>

                  <span className="mt-1.5 text-[11px] sm:text-xs font-extrabold text-slate-800 dark:text-slate-100 line-clamp-1 w-full">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 2: CIRCLES (دوائر القصص السريعة - Stories Ring)
  // --------------------------------------------------------------------------
  if (menuStyle === 'circles') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="bg-white dark:bg-slate-900 rounded-3xl py-3.5 px-4 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-start gap-3.5 sm:gap-5 overflow-x-auto pb-1">
            {visibleItems.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className="group flex flex-col items-center text-center shrink-0 min-w-[64px]"
                >
                  <div
                    style={{
                      background: isActive
                        ? `linear-gradient(135deg, ${primary}, #EF4444)`
                        : `linear-gradient(135deg, ${primary}99, ${secondary}55)`,
                    }}
                    className="relative p-[2.5px] rounded-full transition-transform duration-200 group-hover:scale-105"
                  >
                    <div
                      className={`${
                        size === 'lg'
                          ? 'w-16 h-16 text-2xl'
                          : size === 'sm'
                          ? 'w-12 h-12 text-lg'
                          : 'w-14 h-14 text-xl'
                      } rounded-full bg-white dark:bg-slate-900 flex items-center justify-center`}
                    >
                      <span>{showIcons ? item.icon : item.label.slice(0, 2)}</span>
                    </div>

                    {showBadges && item.badge && (
                      <span
                        style={{
                          backgroundColor:
                            item.badge === 'مباشر' ? '#E11D48' : primary,
                          color: item.badge === 'مباشر' ? '#FFFFFF' : '#0F172A',
                        }}
                        className="absolute -bottom-1 inset-x-1 mx-auto w-fit text-[9px] font-black px-1.5 py-0.5 rounded-full leading-none shadow-xs"
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-2 text-[11px] sm:text-xs font-extrabold line-clamp-1 max-w-[76px] ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 3: TABS (شريط تبويبات إخباري رسمي بخط سفلي)
  // --------------------------------------------------------------------------
  if (menuStyle === 'tabs') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="bg-white dark:bg-slate-900 rounded-2xl px-3 border-b-2 border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-x-auto">
          <div className="flex items-center gap-1 sm:gap-2">
            {visibleItems.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  style={
                    isActive
                      ? { borderBottomColor: primary }
                      : { borderBottomColor: 'transparent' }
                  }
                  className={`relative px-3.5 py-3 border-b-[3px] whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    size === 'lg' ? 'text-sm' : 'text-xs sm:text-sm'
                  } ${
                    isActive
                      ? 'font-black text-slate-950 dark:text-white'
                      : 'font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {showIcons && <span>{item.icon}</span>}
                  <span>{item.label}</span>
                  {showBadges && item.badge && (
                    <span
                      style={{
                        backgroundColor:
                          item.badge === 'مباشر' ? '#E11D48' : `${primary}35`,
                        color: item.badge === 'مباشر' ? '#FFFFFF' : '#0F172A',
                      }}
                      className="text-[10px] font-black px-1.5 py-0.5 rounded-md"
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 4: BENTO (بطاقات عريضة مزدوجة - Bento Cards)
  // --------------------------------------------------------------------------
  if (menuStyle === 'bento') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {visibleItems.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item)}
                style={
                  isActive
                    ? {
                        backgroundColor: secondary,
                        borderColor: primary,
                        color: '#FFFFFF',
                      }
                    : undefined
                }
                className={`group rounded-2xl p-2.5 sm:p-3 border text-right transition-all hover:-translate-y-0.5 flex items-center gap-2.5 shadow-2xs ${
                  isActive
                    ? ''
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-400 text-slate-800 dark:text-slate-100'
                }`}
              >
                {showIcons && (
                  <span
                    style={{
                      backgroundColor: isActive ? primary : '#F1F5F9',
                      color: '#0F172A',
                    }}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                  >
                    {item.icon}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-black truncate">{item.label}</div>
                  {showBadges && item.badge && (
                    <span
                      style={{
                        color: isActive ? primary : '#D97706',
                      }}
                      className="block text-[10px] font-extrabold truncate"
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 5: GLASS (شريط زجاجي عائم - Floating Glassmorphism)
  // --------------------------------------------------------------------------
  if (menuStyle === 'glass') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="backdrop-blur-md bg-white/75 dark:bg-slate-900/75 border border-white/80 dark:border-slate-700/80 shadow-md rounded-2xl p-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            {visibleItems.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  style={
                    isActive
                      ? { backgroundColor: secondary, color: primary }
                      : undefined
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'shadow-sm scale-[1.02]'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  {showIcons && <span>{item.icon}</span>}
                  <span>{item.label}</span>
                  {showBadges && item.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-rose-600 text-white font-black">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 6: MINIMAL (شريط نصي مضغوط وسريع)
  // --------------------------------------------------------------------------
  if (menuStyle === 'minimal') {
    return (
      <nav
        dir="rtl"
        aria-label="قائمة أقسام الموقع"
        className={`w-full ${stickyClass}`}
      >
        <div className="bg-slate-100/90 dark:bg-slate-800/80 rounded-xl px-2.5 py-1.5 overflow-x-auto border border-slate-200/60 dark:border-slate-700">
          <div className="flex items-center gap-1">
            {visibleItems.map((item) => {
              const isActive = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  style={
                    isActive
                      ? { backgroundColor: primary, color: '#0F172A' }
                      : undefined
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-extrabold whitespace-nowrap transition ${
                    isActive
                      ? 'shadow-2xs font-black'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {showIcons ? `${item.icon} ` : ''}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    );
  }

  // --------------------------------------------------------------------------
  // STYLE 7 (DEFAULT): PILLS (كبسولات رهط بوست الذهبية والكحلية)
  // --------------------------------------------------------------------------
  const pillPadding =
    size === 'lg'
      ? 'px-5 py-2.5 text-sm'
      : size === 'sm'
      ? 'px-3 py-1.5 text-xs'
      : 'px-4 py-2 text-xs sm:text-sm';

  return (
    <nav
      dir="rtl"
      aria-label="قائمة أقسام الموقع"
      className={`w-full ${stickyClass}`}
    >
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {visibleItems.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleItemClick(item)}
              style={
                isActive
                  ? { backgroundColor: primary, color: '#0F172A' }
                  : undefined
              }
              className={`${pillPadding} rounded-full font-black whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-800 hover:border-amber-400'
              }`}
            >
              {showIcons && <span>{item.icon}</span>}
              <span>{item.label}</span>
              {showBadges && item.badge && (
                <span
                  style={{
                    backgroundColor:
                      item.badge === 'مباشر'
                        ? '#E11D48'
                        : isActive
                        ? secondary
                        : `${primary}45`,
                    color:
                      item.badge === 'مباشر'
                        ? '#FFFFFF'
                        : isActive
                        ? primary
                        : '#0F172A',
                  }}
                  className="text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none"
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default SectionsMenuBar;
