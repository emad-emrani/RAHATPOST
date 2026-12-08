import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APPEARANCE_SETTINGS,
  RAHAT_THEME_PRESETS,
  applyAppearanceToDOM,
  generateAdsTxtContent,
  loadRahatDashboardState,
  saveRahatDashboardState,
  syncDashboardStateWithApi,
  type ArabicFontFamily,
  type BottomNavVisualStyle,
  type CardShadowPreset,
  type CornerRadiusPreset,
  type HeaderVisualStyle,
  type HomeBlockOrderItem,
  type NewsCardStyle,
  type RahatAdminNewsArticle,
  type RahatAppearanceSettings,
  type RahatFullDashboardState,
  type SectionMenuItem,
  type SectionsMenuStyle,
  type ThemeLightingMode,
  type TickerVisualStyle,
} from '../data/rahatAppearanceEngine';
import { SectionsMenuBar } from '../components/SectionsMenuBar';
import { DirectoryDashboardControl } from '../components/DirectoryDashboardControl';
import { BusesDashboardControl } from '../components/BusesDashboardControl';
import { MatchesDashboardControl } from '../components/MatchesDashboardControl';


type DashboardTabId =
  | 'appearance'
  | 'sections'
  | 'quick'
  | 'news'
  | 'services'
  | 'ads'
  | 'settings'
  | 'legacy';

const SECTIONS_MENU_STYLE_OPTIONS: Array<{
  id: SectionsMenuStyle;
  title: string;
  subtitle: string;
  icon: string;
}> = [
  {
    id: 'pills',
    title: 'كبسولات رهط بوست (Pills)',
    subtitle: 'أزرار دائرية ناعمة باللون الذهبي والكحلي',
    icon: '💊',
  },
  {
    id: 'squares',
    title: 'مربعات أيقونات (مثل الدليل)',
    subtitle: 'شبكة مربعات عصرية بأيقونة بارزة وشارة',
    icon: '🔲',
  },
  {
    id: 'circles',
    title: 'دوائر القصص (Stories)',
    subtitle: 'أيقونات دائرية بإطار متوهج سريع التصفح',
    icon: '⭕',
  },
  {
    id: 'tabs',
    title: 'شريط تبويبات رسمي (Tabs)',
    subtitle: 'تبويبات إخبارية كلاسيكية بخط سفلي نشط',
    icon: '📑',
  },
  {
    id: 'bento',
    title: 'بطاقات عريضة (Bento Grid)',
    subtitle: 'مستطيلات مزدوجة بأيقونة جانبية واضحة',
    icon: '🍱',
  },
  {
    id: 'glass',
    title: 'شريط زجاجي عائم (Glass)',
    subtitle: 'خلفية شفافة ضبابية عصرية عائمة',
    icon: '✨',
  },
  {
    id: 'minimal',
    title: 'شريط مضغوط سريع (Minimal)',
    subtitle: 'أقسام متجاورة خفيفة لعرض أكبر عدد بسطر واحد',
    icon: '➖',
  },
];

const NEWS_CARD_STYLE_OPTIONS: Array<{
  id: NewsCardStyle;
  title: string;
  desc: string;
}> = [
  {
    id: 'modern-cards',
    title: 'بطاقات مصورة عصرية',
    desc: 'صورة عريضة مع عنوان بارز وشارة القسم',
  },
  {
    id: 'square-grid',
    title: 'شبكة مربعات متناسقة',
    desc: 'بطاقات مربعة مزدوجة متناغمة مع الدليل والمباريات',
  },
  {
    id: 'compact-list',
    title: 'قائمة إخبارية سريعة',
    desc: 'صورة جانبية مصغرة وعناوين مكثفة سريعة القراءة',
  },
  {
    id: 'magazine-overlay',
    title: 'مجلة مصورة (Overlay)',
    desc: 'العنوان فوق الصورة مع تدرج داكن أنيق',
  },
];

export interface AdminDashboardProps {
  legacyAdminComponent?: React.ComponentType<Record<string, unknown>>;
  [key: string]: unknown;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  legacyAdminComponent: LegacyAdminComp,
}) => {
  const [state, setState] = useState<RahatFullDashboardState>(() =>
    loadRahatDashboardState()
  );
  const [activeTab, setActiveTab] = useState<DashboardTabId>('appearance');
  const [serviceSubTab, setServiceSubTab] = useState<'directory' | 'buses' | 'matches'>('directory');
  const [saving, setSaving] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>('');
  const [syncBadge, setSyncBadge] = useState<string>('متزامن وجاهز');

  // New Section Item Form State
  const [newSecLabel, setNewSecLabel] = useState<string>('');
  const [newSecIcon, setNewSecIcon] = useState<string>('📌');
  const [newSecPath, setNewSecPath] = useState<string>('/section');
  const [newSecBadge, setNewSecBadge] = useState<string>('');

  // New Article Form State
  const [articleTitle, setArticleTitle] = useState<string>('');
  const [articleCategory, setArticleCategory] = useState<string>('أخبار رهط والنقب');
  const [articleSummary, setArticleSummary] = useState<string>('');
  const [articleImage, setArticleImage] = useState<string>('');
  const [articleBreaking, setArticleBreaking] = useState<boolean>(false);

  useEffect(() => {
    applyAppearanceToDOM(state.appearance);
  }, [state.appearance]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setToastMsg(''), 3200);
    }
  };

  const commitInstant = (nextState: RahatFullDashboardState, msg?: string) => {
    setState(nextState);
    saveRahatDashboardState(nextState);
    if (msg) showToast(msg);
  };

  const updateAppearance = (patch: Partial<RahatAppearanceSettings>) => {
    const next: RahatFullDashboardState = {
      ...state,
      appearance: {
        ...state.appearance,
        ...patch,
      },
    };
    commitInstant(next);
  };

  const handleSaveAndPublishAll = async () => {
    setSaving(true);
    const res = await syncDashboardStateWithApi(state);
    setSaving(false);
    setSyncBadge(res.mode === 'api' ? 'متصل بـ /api' : 'محفوظ ومفعل محلياً');
    showToast(res.message);
  };

  const handleResetDefaultAppearance = () => {
    const next: RahatFullDashboardState = {
      ...state,
      appearance: { ...DEFAULT_APPEARANCE_SETTINGS },
    };
    commitInstant(next, 'تمت استعادة مظهر وألوان رهط بوست الأصلية');
  };

  const handleMoveSectionItem = (id: string, dir: -1 | 1) => {
    const ordered = [...state.sectionsMenu].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((s) => s.id === id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
    const temp = ordered[idx];
    ordered[idx] = ordered[targetIdx];
    ordered[targetIdx] = temp;
    const normalized = ordered.map((item, i) => ({ ...item, order: i + 1 }));
    commitInstant({ ...state, sectionsMenu: normalized }, 'تم تحديث ترتيب قائمة الأقسام');
  };

  const handleToggleSectionItem = (id: string) => {
    const nextMenu = state.sectionsMenu.map((s) =>
      s.id === id ? { ...s, enabled: !s.enabled } : s
    );
    commitInstant({ ...state, sectionsMenu: nextMenu });
  };

  const handleAddSectionItem = () => {
    if (!newSecLabel.trim()) return;
    const created: SectionMenuItem = {
      id: `sec-${Date.now()}`,
      label: newSecLabel.trim(),
      icon: newSecIcon.trim() || '📌',
      path: newSecPath.trim() || '/',
      badge: newSecBadge.trim(),
      accentColor: state.appearance.primaryColor,
      enabled: true,
      order: state.sectionsMenu.length + 1,
    };
    setNewSecLabel('');
    setNewSecBadge('');
    commitInstant(
      { ...state, sectionsMenu: [...state.sectionsMenu, created] },
      'تمت إضافة القسم الجديد إلى قائمة الواجهة'
    );
  };

  const handleDeleteSectionItem = (id: string) => {
    if (state.sectionsMenu.length <= 1) return;
    const filtered = state.sectionsMenu
      .filter((s) => s.id !== id)
      .map((s, i) => ({ ...s, order: i + 1 }));
    commitInstant({ ...state, sectionsMenu: filtered }, 'تم حذف القسم من القائمة');
  };

  const handleMoveHomeBlock = (id: string, dir: -1 | 1) => {
    const ordered = [...state.homeBlocks].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((b) => b.id === id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
    const temp = ordered[idx];
    ordered[idx] = ordered[targetIdx];
    ordered[targetIdx] = temp;
    const normalized = ordered.map((b, i) => ({ ...b, order: i + 1 }));
    commitInstant({ ...state, homeBlocks: normalized }, 'تم تحديث ترتيب أقسام الصفحة الرئيسية');
  };

  const handleToggleHomeBlock = (id: string) => {
    const nextBlocks: HomeBlockOrderItem[] = state.homeBlocks.map((b) =>
      b.id === id ? { ...b, enabled: !b.enabled } : b
    );
    commitInstant({ ...state, homeBlocks: nextBlocks });
  };

  const handleAddArticle = () => {
    if (!articleTitle.trim()) return;
    const created: RahatAdminNewsArticle = {
      id: `art-${Date.now()}`,
      title: articleTitle.trim(),
      category: articleCategory,
      summary: articleSummary.trim() || articleTitle.trim(),
      imageUrl: articleImage.trim(),
      isBreaking: articleBreaking,
      isFeatured: true,
      publishedAt: 'الآن',
      views: 1,
    };
    setArticleTitle('');
    setArticleSummary('');
    setArticleImage('');
    setArticleBreaking(false);
    commitInstant(
      { ...state, newsArticles: [created, ...state.newsArticles] },
      'تم نشر الخبر بنجاح'
    );
  };

  const handleDeleteArticle = (id: string) => {
    commitInstant(
      {
        ...state,
        newsArticles: state.newsArticles.filter((a) => a.id !== id),
      },
      'تم حذف الخبر'
    );
  };

  const handleExportJsonBackup = () => {
    if (typeof window === 'undefined') return;
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rahatpost-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تحميل ملف النسخة الاحتياطية JSON');
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') return;
        const parsed = JSON.parse(reader.result) as Partial<RahatFullDashboardState>;
        const merged: RahatFullDashboardState = {
          ...state,
          ...(parsed.appearance ? { appearance: { ...state.appearance, ...parsed.appearance } } : {}),
          ...(Array.isArray(parsed.sectionsMenu) ? { sectionsMenu: parsed.sectionsMenu } : {}),
          ...(Array.isArray(parsed.homeBlocks) ? { homeBlocks: parsed.homeBlocks } : {}),
          ...(parsed.siteTexts ? { siteTexts: { ...state.siteTexts, ...parsed.siteTexts } } : {}),
        };
        commitInstant(merged, 'تم استيراد النسخة الاحتياطية وتطبيق المظهر بنجاح');
      } catch {
        showToast('ملف النسخة الاحتياطية غير صالح');
      }
    };
    reader.readAsText(file);
  };

  const handleRepairCache = () => {
    if (typeof window === 'undefined') return;
    saveRahatDashboardState(state);
    applyAppearanceToDOM(state.appearance);
    showToast('تم فحص وإصلاح بيانات المظهر والذاكرة المؤقتة بنجاح');
  };

  const orderedSectionsMenu = useMemo(
    () => [...state.sectionsMenu].sort((a, b) => a.order - b.order),
    [state.sectionsMenu]
  );

  const orderedHomeBlocks = useMemo(
    () => [...state.homeBlocks].sort((a, b) => a.order - b.order),
    [state.homeBlocks]
  );

  const adsTxtPreview = useMemo(
    () => generateAdsTxtContent(state.adsAndApi),
    [state.adsAndApi]
  );

  const navTabs: Array<{ id: DashboardTabId; label: string; icon: string; badge?: string }> = [
    { id: 'appearance', label: 'المظهر والستايلات', icon: '🎨', badge: 'محدّث' },
    { id: 'sections', label: 'قائمة الأقسام والواجهة', icon: '🗂️' },
    { id: 'quick', label: 'العاجل والنصوص', icon: '⚡' },
    { id: 'news', label: 'إدارة الأخبار', icon: '📰' },
    { id: 'services', label: 'الدليل والباصات والمباريات', icon: '🏪' },
    { id: 'ads', label: 'الإعلانات و ads.txt', icon: '📢' },
    { id: 'settings', label: 'الربط والنسخ الاحتياطي', icon: '⚙️' },
    ...(LegacyAdminComp
      ? [{ id: 'legacy' as DashboardTabId, label: 'أدوات النظام الأصلية (Admin Pro)', icon: '🧩' }]
      : []),
  ];

  const ap = state.appearance;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16"
    >
      {/* Top Sticky Control Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: ap.primaryColor }}
              className="w-11 h-11 rounded-2xl text-slate-950 font-black text-xl flex items-center justify-center shadow-xs"
            >
              ⚙️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black">
                  لوحة تحكم {state.siteTexts.siteName} الشاملة
                </h1>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {syncBadge}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تحكم فوري بالمظهر، شكل قائمة الأقسام، الستايلات، الأخبار، الدليل، الباصات والمباريات
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-amber-400 text-xs font-extrabold transition"
            >
              معاينة الواجهة ↗
            </a>
            <button
              type="button"
              onClick={() => void handleSaveAndPublishAll()}
              disabled={saving}
              style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black shadow-xs hover:opacity-95 transition"
            >
              {saving ? 'جاري الحفظ...' : '💾 حفظ ونشر التغييرات'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="max-w-7xl mx-auto mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={
                  isActive
                    ? { backgroundColor: ap.secondaryColor, color: '#FFFFFF' }
                    : undefined
                }
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                    className="text-[10px] font-black px-1.5 py-0.5 rounded-md"
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toastMsg && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4">
          <div className="px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs sm:text-sm font-black shadow-md flex items-center justify-between">
            <span>✅ {toastMsg}</span>
            <button
              type="button"
              onClick={() => setToastMsg('')}
              className="text-white/80 hover:text-white font-black"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* ====================================================================
            TAB 1: APPEARANCE & UI STYLES (قسم المظهر والستايلات الشامل)
        ==================================================================== */}
        {activeTab === 'appearance' && (
          <div className="space-y-6">
            {/* 1. Live Interactive Preview Box */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-amber-300/70 dark:border-amber-700/50 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-block text-[11px] font-black px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 mb-1">
                    معاينة حية ومباشرة
                  </span>
                  <h2 className="text-base sm:text-lg font-black">
                    معاينة شكل قائمة الأقسام ومظهر الواجهة قبل الزوار
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleResetDefaultAppearance}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-extrabold transition"
                >
                  ↺ استعادة المظهر الأصلي لرهط بوست
                </button>
              </div>

              {/* Simulated Mini Website Frame */}
              <div
                style={{ backgroundColor: ap.backgroundColor }}
                className="rounded-2xl p-3.5 sm:p-4 border border-slate-200 dark:border-slate-700 space-y-3 transition-all"
              >
                {/* Simulated Header */}
                <div
                  style={{
                    backgroundColor:
                      ap.headerStyle === 'dark-slate'
                        ? ap.secondaryColor
                        : ap.surfaceColor,
                    color:
                      ap.headerStyle === 'dark-slate' ? '#FFFFFF' : '#0F172A',
                    borderBottom:
                      ap.headerStyle === 'gold-accent'
                        ? `3px solid ${ap.primaryColor}`
                        : undefined,
                  }}
                  className="rounded-xl px-4 py-2.5 flex items-center justify-between shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                      className="w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center"
                    >
                      رهط
                    </span>
                    <div>
                      <div className="text-xs sm:text-sm font-black leading-tight">
                        {state.siteTexts.siteName}
                      </div>
                      <div className="text-[10px] opacity-70">
                        {state.siteTexts.regionalTagline}
                      </div>
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                    className="px-3 py-1 rounded-lg text-[11px] font-black"
                  >
                    + أضف
                  </span>
                </div>

                {/* Simulated Breaking Ticker */}
                {state.siteTexts.breakingEnabled && (
                  <div
                    style={{
                      backgroundColor:
                        ap.tickerStyle === 'dark-breaking'
                          ? ap.secondaryColor
                          : ap.tickerStyle === 'gold-ribbon'
                          ? `${ap.primaryColor}30`
                          : '#FFF1F2',
                      color:
                        ap.tickerStyle === 'dark-breaking' ? '#FFFFFF' : '#0F172A',
                    }}
                    className="rounded-xl px-3 py-2 border border-rose-200/60 dark:border-slate-700 flex items-center gap-2 text-xs font-bold"
                  >
                    <span
                      style={{
                        backgroundColor:
                          ap.tickerStyle === 'gold-ribbon'
                            ? ap.primaryColor
                            : '#E11D48',
                        color:
                          ap.tickerStyle === 'gold-ribbon' ? '#0F172A' : '#FFFFFF',
                      }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-black shrink-0"
                    >
                      {state.siteTexts.breakingLabel}
                    </span>
                    <span className="truncate">{state.siteTexts.breakingText}</span>
                  </div>
                )}

                {/* LIVE SECTIONS MENU BAR IN CHOSEN STYLE */}
                <SectionsMenuBar
                  overrideAppearance={ap}
                  overrideItems={orderedSectionsMenu}
                  isPreview={true}
                />
              </div>
            </section>

            {/* 2. Sections Menu Shape Picker (تغيير شكل قائمة الأقسام في الواجهة) */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  1. شكل قائمة الأقسام في الواجهة الرئيسية
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  اختر الشكل الذي تظهر به قائمة الأقسام للزوار في أعلى الواجهة الرئيسية (يطبق فوراً)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SECTIONS_MENU_STYLE_OPTIONS.map((opt) => {
                  const selected = ap.sectionsMenuStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateAppearance({ sectionsMenuStyle: opt.id })
                      }
                      style={
                        selected
                          ? {
                              borderColor: ap.primaryColor,
                              boxShadow: `0 0 0 2px ${ap.primaryColor}55`,
                            }
                          : undefined
                      }
                      className={`p-4 rounded-2xl border text-right transition-all flex items-start gap-3 ${
                        selected
                          ? 'bg-amber-50/50 dark:bg-slate-800'
                          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        style={{
                          backgroundColor: selected ? ap.primaryColor : '#E2E8F0',
                          color: '#0F172A',
                        }}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                      >
                        {opt.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black">
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                          {opt.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Extra Section Menu Toggles */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold text-slate-500">حجم القائمة:</span>
                  {(['sm', 'md', 'lg'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateAppearance({ sectionsMenuSize: sz })}
                      className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                        ap.sectionsMenuSize === sz
                          ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sz === 'sm' ? 'صغير' : sz === 'md' ? 'قياسي' : 'كبير'}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ap.showSectionIcons}
                    onChange={(e) =>
                      updateAppearance({ showSectionIcons: e.target.checked })
                    }
                    className="rounded"
                  />
                  إظهار أيقونات الأقسام
                </label>

                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ap.showSectionBadges}
                    onChange={(e) =>
                      updateAppearance({ showSectionBadges: e.target.checked })
                    }
                    className="rounded"
                  />
                  إظهار شارات (مباشر / جديد)
                </label>

                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ap.stickySectionsMenu}
                    onChange={(e) =>
                      updateAppearance({ stickySectionsMenu: e.target.checked })
                    }
                    className="rounded"
                  />
                  تثبيت قائمة الأقسام عند التمرير
                </label>
              </div>
            </section>

            {/* 3. Theme Color Presets & Custom Palette */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  2. قوالب الألوان وهوية الموقع والوضع الليلي
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  اختر ثيماً جاهزاً أو خصص ألوان الموقع بدقة مع الحفاظ على التباين والوضوح
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {RAHAT_THEME_PRESETS.map((preset) => {
                  const active = ap.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateAppearance({
                          presetId: preset.id,
                          primaryColor: preset.primaryColor,
                          secondaryColor: preset.secondaryColor,
                          backgroundColor: preset.backgroundColor,
                          surfaceColor: preset.surfaceColor,
                          themeMode: preset.themeMode,
                        })
                      }
                      className={`p-3 rounded-2xl border text-right transition ${
                        active
                          ? 'border-slate-900 dark:border-amber-400 ring-2 ring-amber-400/40 bg-amber-50/40 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-2">
                        <span
                          style={{ backgroundColor: preset.primaryColor }}
                          className="w-6 h-6 rounded-full border border-black/10"
                        />
                        <span
                          style={{ backgroundColor: preset.secondaryColor }}
                          className="w-6 h-6 rounded-full border border-white/20"
                        />
                        <span
                          style={{ backgroundColor: preset.backgroundColor }}
                          className="w-6 h-6 rounded-full border border-black/10"
                        />
                      </div>
                      <div className="text-xs font-black leading-snug">
                        {preset.name}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    اللون الرئيسي (الأزرار والتمييز)
                  </label>
                  <input
                    type="color"
                    value={ap.primaryColor}
                    onChange={(e) =>
                      updateAppearance({
                        presetId: 'custom',
                        primaryColor: e.target.value,
                      })
                    }
                    className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    اللون الكحلي / الثانوي
                  </label>
                  <input
                    type="color"
                    value={ap.secondaryColor}
                    onChange={(e) =>
                      updateAppearance({
                        presetId: 'custom',
                        secondaryColor: e.target.value,
                      })
                    }
                    className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    لون خلفية الواجهة
                  </label>
                  <input
                    type="color"
                    value={ap.backgroundColor}
                    onChange={(e) =>
                      updateAppearance({
                        presetId: 'custom',
                        backgroundColor: e.target.value,
                      })
                    }
                    className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    لون سطح البطاقات
                  </label>
                  <input
                    type="color"
                    value={ap.surfaceColor}
                    onChange={(e) =>
                      updateAppearance({
                        presetId: 'custom',
                        surfaceColor: e.target.value,
                      })
                    }
                    className="w-full h-10 rounded-xl cursor-pointer border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    وضع الإضاءة الافتراضي
                  </label>
                  <select
                    value={ap.themeMode}
                    onChange={(e) =>
                      updateAppearance({
                        themeMode: e.target.value as ThemeLightingMode,
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="light">☀️ نهاري فاتح</option>
                    <option value="dark">🌙 ليلي داكن</option>
                    <option value="system">🖥️ تلقائي حسب الجهاز</option>
                  </select>
                </div>
              </div>
            </section>

            {/* 4. News Cards, Header, Bottom Nav & Ticker Styles */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  3. ستايلات بطاقات الأخبار، الهيدر، شريط العاجل، والتنقل السفلي
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  تخصيص تفصيلي لكافة عناصر الواجهة وتجربة التصفح على الهاتف والحاسوب
                </p>
              </div>

              {/* News Card Style */}
              <div>
                <label className="block text-xs font-black mb-2">
                  شكل بطاقات الأخبار في الواجهة:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {NEWS_CARD_STYLE_OPTIONS.map((ncs) => {
                    const active = ap.newsCardStyle === ncs.id;
                    return (
                      <button
                        key={ncs.id}
                        type="button"
                        onClick={() =>
                          updateAppearance({ newsCardStyle: ncs.id })
                        }
                        className={`p-3.5 rounded-2xl border text-right transition ${
                          active
                            ? 'border-amber-500 bg-amber-50/50 dark:bg-slate-800 ring-2 ring-amber-400/30'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-black">
                          {ncs.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {ncs.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    ستايل الهيدر العلوي
                  </label>
                  <select
                    value={ap.headerStyle}
                    onChange={(e) =>
                      updateAppearance({
                        headerStyle: e.target.value as HeaderVisualStyle,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="classic-white">أبيض رسمي نظيف (رهط بوست)</option>
                    <option value="dark-slate">كحلي إخباري داكن</option>
                    <option value="gold-accent">أبيض بشريط ذهبي سفلي</option>
                    <option value="glass-sticky">زجاجي شفاف مثبت</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    شريط التنقل السفلي (للهاتف)
                  </label>
                  <select
                    value={ap.bottomNavStyle}
                    onChange={(e) =>
                      updateAppearance({
                        bottomNavStyle: e.target.value as BottomNavVisualStyle,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="classic-fixed">شريط كامل مثبت (الأصلي)</option>
                    <option value="floating-dock">كبسولة عائمة عصرية (Floating)</option>
                    <option value="minimal-icons">أيقونات مضغوطة أنيقة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    ستايل شريط الأخبار العاجلة
                  </label>
                  <select
                    value={ap.tickerStyle}
                    onChange={(e) =>
                      updateAppearance({
                        tickerStyle: e.target.value as TickerVisualStyle,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="red-alert">🔴 أحمر عاجل نابض</option>
                    <option value="gold-ribbon">🟡 شريط ذهبي رسمي</option>
                    <option value="dark-breaking">⚫ كحلي داكن بشارة حمراء</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    سرعة شريط العاجل
                  </label>
                  <select
                    value={ap.tickerSpeed}
                    onChange={(e) =>
                      updateAppearance({
                        tickerSpeed: e.target.value as 'slow' | 'normal' | 'fast',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="slow">هادئة ومريحة للقراءة</option>
                    <option value="normal">متوسطة (قياسية)</option>
                    <option value="fast">سريعة إخبارية</option>
                  </select>
                </div>
              </div>
            </section>

            {/* 5. Typography, Corner Radius, Shadows & Animations */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-black">
                  4. الخطوط العربية، استدارة الزوايا، الظلال، والأنيميشن
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  تحكم بنوع وحجم خط القراءة وشكل حواف المربعات والبطاقات في كل صفحات الموقع
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    نوع الخط العربي للموقع
                  </label>
                  <select
                    value={ap.fontFamily}
                    onChange={(e) =>
                      updateAppearance({
                        fontFamily: e.target.value as ArabicFontFamily,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="Cairo">خط القاهرة (Cairo - الرسمي)</option>
                    <option value="Tajawal">خط تجوّل (Tajawal - ناعم)</option>
                    <option value="Readex Pro">خط ريدكس (Readex Pro - حديث)</option>
                    <option value="IBM Plex Sans Arabic">خط IBM Plex العربي</option>
                    <option value="Almarai">خط المراعي (Almarai - صحفي واضح)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    حجم الخط العام ({ap.fontScale}%)
                  </label>
                  <select
                    value={ap.fontScale}
                    onChange={(e) =>
                      updateAppearance({ fontScale: Number(e.target.value) || 100 })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value={95}>مضغوط (95%)</option>
                    <option value={100}>قياسي متوازن (100%)</option>
                    <option value={106}>مريح وواضح (106%)</option>
                    <option value={112}>كبير للقراءة السهلة (112%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    استدارة حواف البطاقات والمربعات
                  </label>
                  <select
                    value={ap.borderRadius}
                    onChange={(e) =>
                      updateAppearance({
                        borderRadius: e.target.value as CornerRadiusPreset,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="sharp">زوايا رسمية شبه حادة (8px)</option>
                    <option value="medium">استدارة متوسطة (14px)</option>
                    <option value="modern">دائرية عصرية مثل الدليل (22px)</option>
                    <option value="ultra">فائقة الاستدارة (30px)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1">
                    بروز وظلال البطاقات
                  </label>
                  <select
                    value={ap.cardShadow}
                    onChange={(e) =>
                      updateAppearance({
                        cardShadow: e.target.value as CardShadowPreset,
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold"
                  >
                    <option value="flat">مسطح بإطار خفيف (Flat)</option>
                    <option value="soft">ظل ناعم متوازن (Soft)</option>
                    <option value="elevated">بارز ثلاثي الأبعاد (Elevated)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ap.enableAnimations}
                    onChange={(e) =>
                      updateAppearance({ enableAnimations: e.target.checked })
                    }
                    className="rounded"
                  />
                  تفعيل الحركات السلسة وأنيميشن البطاقات والمباشر
                </label>

                <button
                  type="button"
                  onClick={() => void handleSaveAndPublishAll()}
                  style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black shadow-xs"
                >
                  تطبيق وحفظ جميع إعدادات المظهر الآن ✓
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ====================================================================
            TAB 2: SECTIONS MENU ITEMS & HOME BLOCKS ORDER
        ==================================================================== */}
        {activeTab === 'sections' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Right: Sections Menu Items Manager */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-black">
                  عناصر قائمة الأقسام في الواجهة
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  أضف أو عدّل أو رتّب الأقسام التي تظهر داخل قائمة الأقسام في الواجهة الرئيسية
                </p>
              </div>

              {/* Add Section Form */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newSecLabel}
                  onChange={(e) => setNewSecLabel(e.target.value)}
                  placeholder="اسم القسم (مثلاً: رياضة)"
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                />
                <input
                  type="text"
                  value={newSecIcon}
                  onChange={(e) => setNewSecIcon(e.target.value)}
                  placeholder="الأيقونة ⚽"
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-center"
                />
                <input
                  type="text"
                  value={newSecBadge}
                  onChange={(e) => setNewSecBadge(e.target.value)}
                  placeholder="شارة (اختياري)"
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                />
                <input
                  type="text"
                  value={newSecPath}
                  onChange={(e) => setNewSecPath(e.target.value)}
                  placeholder="الرابط /sports"
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={handleAddSectionItem}
                  style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                  className="px-3 py-2 rounded-xl text-xs font-black"
                >
                  + إضافة قسم
                </button>
              </div>

              {/* Ordered Items List */}
              <div className="space-y-2">
                {orderedSectionsMenu.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition ${
                      sec.enabled
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-slate-800 flex items-center justify-center text-base shrink-0">
                        {sec.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black truncate flex items-center gap-1.5">
                          <span>{sec.label}</span>
                          {sec.badge && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-extrabold">
                              {sec.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {sec.path}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSectionItem(sec.id, -1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedSectionsMenu.length - 1}
                        onClick={() => handleMoveSectionItem(sec.id, 1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSectionItem(sec.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                          sec.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {sec.enabled ? 'ظاهر' : 'مخفي'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSectionItem(sec.id)}
                        className="px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-xs font-black"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Left: Home Page Sections Order */}
            <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-black">
                  ترتيب وإظهار بلوكات الواجهة الرئيسية
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  رتّب أقسام الصفحة الرئيسية أو أخفِ أي قسم بضغطة زر دون تعديل الكود
                </p>
              </div>

              <div className="space-y-2">
                {orderedHomeBlocks.map((blk, idx) => (
                  <div
                    key={blk.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-2 transition ${
                      blk.enabled
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/50 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-base shrink-0">
                        {blk.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-black truncate">
                          {idx + 1}. {blk.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {blk.description}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveHomeBlock(blk.id, -1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedHomeBlocks.length - 1}
                        onClick={() => handleMoveHomeBlock(blk.id, 1)}
                        className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black disabled:opacity-30"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleHomeBlock(blk.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                          blk.enabled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {blk.enabled ? 'مفعل' : 'معطل'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ====================================================================
            TAB 3: INSTANT BREAKING TICKER & SITE TEXTS
        ==================================================================== */}
        {activeTab === 'quick' && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base sm:text-lg font-black">
                  شريط التنبيه العاجل الفوري ونصوص المنصة
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تحكم مباشر بشريط العاجل، اسم الموقع، السطر الإقليمي، ونصوص الترحيب والتذييل
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  commitInstant(
                    {
                      ...state,
                      siteTexts: {
                        ...state.siteTexts,
                        breakingEnabled: !state.siteTexts.breakingEnabled,
                      },
                    },
                    state.siteTexts.breakingEnabled
                      ? 'تم إيقاف شريط العاجل'
                      : 'تم تفعيل شريط العاجل الفوري'
                  )
                }
                className={`px-4 py-2 rounded-xl text-xs font-black ${
                  state.siteTexts.breakingEnabled
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-200 text-slate-800'
                }`}
              >
                {state.siteTexts.breakingEnabled
                  ? '🔴 شريط العاجل مفعل (اضغط للإيقاف)'
                  : '⚪ شريط العاجل متوقف (اضغط للتفعيل)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold mb-1">
                  نص الخبر العاجل الظاهر في الشريط
                </label>
                <input
                  type="text"
                  value={state.siteTexts.breakingText}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      siteTexts: {
                        ...state.siteTexts,
                        breakingText: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">
                  اسم المنصة الرئيسي
                </label>
                <input
                  type="text"
                  value={state.siteTexts.siteName}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      siteTexts: { ...state.siteTexts, siteName: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">
                  السطر الإقليمي تحت الشعار
                </label>
                <input
                  type="text"
                  value={state.siteTexts.regionalTagline}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      siteTexts: {
                        ...state.siteTexts,
                        regionalTagline: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold mb-1">
                  الوصف الترحيبي للمنصة
                </label>
                <input
                  type="text"
                  value={state.siteTexts.welcomeHeadline}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      siteTexts: {
                        ...state.siteTexts,
                        welcomeHeadline: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold mb-1">
                  نص التذييل وحقوق النشر (Footer)
                </label>
                <input
                  type="text"
                  value={state.siteTexts.footerText}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      siteTexts: {
                        ...state.siteTexts,
                        footerText: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 4: NEWS & ARTICLES MANAGEMENT
        ==================================================================== */}
        {activeTab === 'news' && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-black">
                إدارة الأخبار والتقارير السريعة
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                انشر الأخبار المحلية والعاجلة مباشرة في واجهة رهط بوست
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold mb-1">عنوان الخبر</label>
                <input
                  type="text"
                  value={articleTitle}
                  onChange={(e) => setArticleTitle(e.target.value)}
                  placeholder="أدخل عنوان الخبر..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">القسم</label>
                <select
                  value={articleCategory}
                  onChange={(e) => setArticleCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                >
                  {orderedSectionsMenu.map((s) => (
                    <option key={s.id} value={s.label}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">رابط الصورة (اختياري)</label>
                <input
                  type="text"
                  value={articleImage}
                  onChange={(e) => setArticleImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-extrabold mb-1">ملخص الخبر</label>
                <textarea
                  rows={2}
                  value={articleSummary}
                  onChange={(e) => setArticleSummary(e.target.value)}
                  placeholder="تفاصيل مختصرة للخبر..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>

              <div className="sm:col-span-2 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={articleBreaking}
                    onChange={(e) => setArticleBreaking(e.target.checked)}
                    className="rounded"
                  />
                  تمييز كخبر عاجل 🔴
                </label>

                <button
                  type="button"
                  onClick={handleAddArticle}
                  style={{ backgroundColor: ap.primaryColor, color: '#0F172A' }}
                  className="px-5 py-2 rounded-xl text-xs font-black"
                >
                  + نشر الخبر الآن
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {state.newsArticles.map((art) => (
                <div
                  key={art.id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {art.isBreaking && (
                        <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                          عاجل
                        </span>
                      )}
                      <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400">
                        {art.category}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-black mt-0.5 truncate">
                      {art.title}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteArticle(art.id)}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-extrabold shrink-0"
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 5: UNIFIED SERVICES (الدليل • الباصات • المباريات)
        ==================================================================== */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setServiceSubTab('directory')}
                style={
                  serviceSubTab === 'directory'
                    ? { backgroundColor: ap.primaryColor, color: '#0F172A' }
                    : undefined
                }
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition"
              >
                🏪 إدارة دليل محلات رهط
              </button>
              <button
                type="button"
                onClick={() => setServiceSubTab('buses')}
                style={
                  serviceSubTab === 'buses'
                    ? { backgroundColor: ap.primaryColor, color: '#0F172A' }
                    : undefined
                }
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition"
              >
                🚌 إدارة وترتيب باصات رهط
              </button>
              <button
                type="button"
                onClick={() => setServiceSubTab('matches')}
                style={
                  serviceSubTab === 'matches'
                    ? { backgroundColor: ap.primaryColor, color: '#0F172A' }
                    : undefined
                }
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition"
              >
                🏆 إدارة مربعات المباريات
              </button>
            </div>

            {serviceSubTab === 'directory' && <DirectoryDashboardControl isAdmin={true} />}
            {serviceSubTab === 'buses' && <BusesDashboardControl />}
            {serviceSubTab === 'matches' && <MatchesDashboardControl />}
          </div>
        )}

        {/* ====================================================================
            TAB 6: ADS, ADSENSE, ADMOB & ADS.TXT
        ==================================================================== */}
        {activeTab === 'ads' && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-black">
                إدارة الإعلانات و Google AdSense / AdMob وملف ads.txt
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                إعداد وحدات الإعلانات للموقع والتطبيق وتوليد ملف ads.txt الرسمي
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  معرف ناشر Google AdSense
                </label>
                <input
                  type="text"
                  value={state.adsAndApi.adsensePublisherId}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      adsAndApi: {
                        ...state.adsAndApi,
                        adsensePublisherId: e.target.value,
                      },
                    })
                  }
                  placeholder="pub-XXXXXXXXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">
                  معرف تطبيق AdMob (iOS / Android)
                </label>
                <input
                  type="text"
                  value={state.adsAndApi.admobAppIdIos}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      adsAndApi: {
                        ...state.adsAndApi,
                        admobAppIdIos: e.target.value,
                      },
                    })
                  }
                  placeholder="ca-app-pub-XXXX~YYYY"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">
                  عنوان البنر المحلي
                </label>
                <input
                  type="text"
                  value={state.adsAndApi.localBannerTitle}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      adsAndApi: {
                        ...state.adsAndApi,
                        localBannerTitle: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                محتوى ملف public/ads.txt الجاهز:
              </label>
              <pre
                dir="ltr"
                className="p-3.5 rounded-2xl bg-slate-950 text-emerald-400 text-xs font-mono overflow-x-auto"
              >
                {adsTxtPreview}
              </pre>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 7: API SETTINGS, BACKUP & DIAGNOSTICS REPAIR
        ==================================================================== */}
        {activeTab === 'settings' && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-black">
                إعدادات الربط (/api)، فحص الأعطال، والنسخ الاحتياطي
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                مزامنة الإعدادات مع الخادم أو الحفظ الفوري وتصدير/استيراد إعدادات الموقع
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  نقطة اتصال الخادم (API Endpoint)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={state.adsAndApi.apiEndpoint}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      adsAndApi: {
                        ...state.adsAndApi,
                        apiEndpoint: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold mb-1">
                  معرف إحصائيات Google Analytics (GA4)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={state.adsAndApi.ga4MeasurementId}
                  onChange={(e) =>
                    commitInstant({
                      ...state,
                      adsAndApi: {
                        ...state.adsAndApi,
                        ga4MeasurementId: e.target.value,
                      },
                    })
                  }
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-mono"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportJsonBackup}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-slate-800 text-xs font-extrabold"
              >
                📥 تصدير نسخة احتياطية شاملة (JSON)
              </button>

              <label className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-extrabold cursor-pointer">
                📤 استيراد نسخة احتياطية
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportJsonBackup}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleRepairCache}
                className="px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold"
              >
                🛠️ فحص وإصلاح توافق المظهر والذاكرة المؤقتة
              </button>
            </div>
          </section>
        )}

        {activeTab === 'legacy' && LegacyAdminComp && (
          <section className="bg-white dark:bg-slate-900 rounded-3xl p-3 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <LegacyAdminComp />
          </section>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
