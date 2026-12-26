import { useCallback, useEffect, useRef, useState } from "react";
import { AdminErrorBoundary } from "@/components/admin/AdminErrorBoundary";
import {
  DashboardSkeleton,
  FloatingSaveBar,
  ToastStack,
} from "@/components/admin/AdminPrimitives";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminTopbar } from "@/components/admin/AdminTopbar";
import { AdsModule } from "@/components/admin/AdsModule";
import { SocialPostsModule } from "@/components/admin/SocialPostsModule";
import { AffiliateModule } from "@/components/admin/AffiliateModule";
import { ArticlesModule } from "@/components/admin/ArticlesModule";
import { BuilderModule } from "@/components/admin/BuilderModule";
import { BusesModule } from "@/components/admin/BusesModule";
import { DirectoryModule } from "@/components/admin/DirectoryModule";
import { FeedsModule } from "@/components/admin/FeedsModule";
import { AnalyticsModule } from "@/components/admin/AnalyticsModule";
import { OverviewModule } from "@/components/admin/OverviewModule";
import type { AnalyticsRangeKey, LiveAnalyticsSnapshot } from "@/lib/analytics/live-types";
import { ScoresWeatherModule } from "@/components/admin/ScoresWeatherModule";
import { SettingsModule } from "@/components/admin/SettingsModule";
import type {
  AdminDashboardState,
  AdminTabId,
  AdminUserRole,
  Article,
  BreakingNewsBarConfig,
  BusinessItem,
  MerchantEditRequest,
  ToastMessage,
} from "@/components/admin/types";
import { INITIAL_ADMIN_DATA } from "@/data/mockData";
import {
  checkServerConnection,
  fetchLiveAnalyticsSnapshot,
  deleteArticleFromServer,
  loadAdminDashboardState,
  persistArticleToServer,
  publishInstantBreakingNews,
  saveAdminDashboardState,
  syncMerchantDecisionToServer,
} from "@/services/api";

export function AdminDashboard({ onLogout }: { onLogout?: () => void }) {
  const [state, setState] = useState<AdminDashboardState>(INITIAL_ADMIN_DATA);
  const [cleanSnapshot, setCleanSnapshot] = useState<AdminDashboardState>(INITIAL_ADMIN_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [searchHint, setSearchHint] = useState<string>("");
  const [adsSubTabHint, setAdsSubTabHint] = useState<"popups" | "adsense" | "admob" | "local" | undefined>(undefined);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [currentRole, setCurrentRole] = useState<AdminUserRole>("super_admin");

  const [dirty, setDirty] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [autoSave, setAutoSave] = useState<boolean>(false);
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [latencyMs, setLatencyMs] = useState<number>(28);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [liveAnalytics, setLiveAnalytics] = useState<LiveAnalyticsSnapshot | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRangeKey>("today");
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(false);
  const [analyticsAutoRefresh, setAnalyticsAutoRefresh] = useState<boolean>(true);

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushToast = useCallback(
    (title: string, description?: string, type: "success" | "error" | "info" = "success") => {
      const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const appendAudit = useCallback(
    (current: AdminDashboardState, moduleName: string, actionText: string): AdminDashboardState => {
      const actor =
        currentRole === "super_admin"
          ? "المدير العام"
          : currentRole === "editor"
            ? "محرر الأخبار"
            : "صاحب المتجر";
      return {
        ...current,
        system: {
          ...current.system,
          auditLog: [
            {
              id: `log-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor,
              role: currentRole,
              module: moduleName,
              action: actionText,
            },
            ...current.system.auditLog.slice(0, 39),
          ],
        },
      };
    },
    [currentRole],
  );

  const refreshLiveAnalytics = useCallback(
    async (overrideRange?: AnalyticsRangeKey) => {
      const targetRange = overrideRange ?? analyticsRange;
      setAnalyticsLoading(true);
      try {
        const snap = await fetchLiveAnalyticsSnapshot(targetRange);
        if (snap) {
          setLiveAnalytics(snap);
          setState((prev) => ({
            ...prev,
            kpis: {
              ...prev.kpis,
              visitorsToday: snap.today.visitors,
              visitorsTrendPct: snap.today.trendPct ?? 0,
              activeNow: snap.realtime.activeNow,
              publishedArticlesCount: snap.internal
                ? snap.internal.staffNews + snap.internal.readerNews
                : prev.kpis.publishedArticlesCount,
            },
            articles: prev.articles.map((art) => ({
              ...art,
              views:
                snap.articleViewsMap[art.id] ??
                snap.articleViewsMap[`rp-${art.id}`] ??
                art.views,
            })),
          }));
        }
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [analyticsRange],
  );

  useEffect(() => {
    void refreshLiveAnalytics(analyticsRange);
  }, [analyticsRange, refreshLiveAnalytics]);

  useEffect(() => {
    if (!analyticsAutoRefresh) return;
    if (activeTab !== "overview" && activeTab !== "analytics") return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshLiveAnalytics();
      }
    }, 15_000);
    return () => window.clearInterval(id);
  }, [activeTab, analyticsAutoRefresh, refreshLiveAnalytics]);

  // Initial load + server health ping
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [{ state: loaded, source }, health] = await Promise.all([
          loadAdminDashboardState(),
          checkServerConnection(),
        ]);
        if (!alive) return;
        setState(loaded);
        setCleanSnapshot(structuredClone(loaded));
        setServerOnline(source === "server" || health.online);
        if (health.latencyMs > 0) setLatencyMs(health.latencyMs);
      } catch {
        if (alive) setServerOnline(false);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleSaveAll = useCallback(
    async (targetState?: AdminDashboardState) => {
      const toSave = targetState ?? state;
      setSaving(true);
      try {
        const res = await saveAdminDashboardState(toSave);
        setCleanSnapshot(structuredClone(toSave));
        setDirty(false);
        setServerOnline(res.syncedServer || serverOnline);
        pushToast("تم حفظ التغييرات بنجاح", res.message, "success");
      } catch {
        pushToast("تعذّر الحفظ على الخادم", "تم الاحتفاظ بنسخة محلية آمنة", "error");
      } finally {
        setSaving(false);
      }
    },
    [state, serverOnline, pushToast],
  );

  const updateDashboard = useCallback(
    (updater: (prev: AdminDashboardState) => AdminDashboardState) => {
      setState((prev) => {
        const next = updater(prev);
        setDirty(true);
        if (autoSave) {
          if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
          autoSaveTimerRef.current = setTimeout(() => {
            void handleSaveAll(next);
          }, 1400);
        }
        return next;
      });
    },
    [autoSave, handleSaveAll],
  );

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSaveAll();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSaveAll]);

  // Switch activeTab automatically if merchant role selected
  const handleRoleChange = (nextRole: AdminUserRole) => {
    setCurrentRole(nextRole);
    if (nextRole === "merchant") {
      setActiveTab("directory");
      pushToast("تم التبديل لواجهة صاحب المتجر", "يمكنك الآن تجربة تعديل بيانات المحل وإرسالها للموافقة", "info");
    } else if (nextRole === "editor" && (activeTab === "builder" || activeTab === "ads" || activeTab === "settings")) {
      setActiveTab("overview");
    }
  };

  const pendingMerchantCount = state.merchantRequests.filter((r) => r.status === "pending").length;

  return (
    <AdminErrorBoundary sectionTitle="لوحة تحكم رهط بوست">
      <div dir="rtl" className="min-h-screen bg-[#F8FAFC] font-sans text-[#0F172A]">
        {/* Fixed Right Collapsible Sidebar */}
        <AdminSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setSearchHint("");
            setActiveTab(tab);
          }}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          currentRole={currentRole}
          onChangeRole={handleRoleChange}
          pendingMerchantCount={pendingMerchantCount}
          activeVisitorsCount={liveAnalytics?.realtime.activeNow ?? 0}
          siteName={state.system.appearance.siteName}
        />

        {/* Main Content Area shifted left of Right Sidebar on Desktop */}
        <div
          className={`flex min-h-screen flex-col transition-all duration-200 ${
            sidebarCollapsed ? "lg:mr-20" : "lg:mr-64"
          }`}
        >
          <AdminTopbar
            state={state}
            onNavigateTab={(tab, hint) => {
              setSearchHint(hint ?? "");
              setActiveTab(tab);
            }}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            serverOnline={serverOnline}
            latencyMs={latencyMs}
            autoSave={autoSave}
            onToggleAutoSave={(next) => {
              setAutoSave(next);
              pushToast(
                next ? "تم تفعيل الحفظ التلقائي" : "تم إيقاف الحفظ التلقائي",
                next ? "سيتم حفظ أي تغيير تلقائياً" : "استخدم زر حفظ التغييرات العائم",
                "info",
              );
            }}
            onManualSave={() => void handleSaveAll()}
            saving={saving}
            onLogout={onLogout}
          />

          <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24">
            {loading ? (
              <DashboardSkeleton />
            ) : (
              <AdminErrorBoundary
                key={activeTab}
                sectionTitle="القسم الحالي"
                onReset={() => setActiveTab("overview")}
              >
                {activeTab === "overview" ? (
                  <OverviewModule
                    state={state}
                    liveAnalytics={liveAnalytics}
                    analyticsLoading={analyticsLoading}
                    onRefreshAnalytics={() => void refreshLiveAnalytics()}
                    onNavigateTab={setActiveTab}
                    onPublishBreaking={async (nextBreaking: BreakingNewsBarConfig) => {
                      const nextState = appendAudit(
                        { ...state, breakingNews: nextBreaking },
                        "الأخبار العاجلة",
                        nextBreaking.enabled
                          ? `نشر عاجل: ${nextBreaking.text.slice(0, 60)}`
                          : "إيقاف شريط الأخبار العاجلة مؤقتاً",
                      );
                      setState(nextState);
                      setCleanSnapshot(structuredClone(nextState));
                      setDirty(false);
                      const res = await publishInstantBreakingNews(nextBreaking, nextState);
                      pushToast(res.message);
                    }}
                    onToggleLiveService={(srvId, online) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            kpis: {
                              ...prev.kpis,
                              services: prev.kpis.services.map((s) =>
                                s.id === srvId ? { ...s, online } : s,
                              ),
                            },
                            buses:
                              srvId === "buses"
                                ? { ...prev.buses, liveMapEnabled: online }
                                : prev.buses,
                            scoresWeather:
                              srvId === "matches"
                                ? {
                                    ...prev.scoresWeather,
                                    matches: { ...prev.scoresWeather.matches, enabled: online },
                                  }
                                : srvId === "weather"
                                  ? {
                                      ...prev.scoresWeather,
                                      weather: { ...prev.scoresWeather.weather, enabled: online },
                                    }
                                  : prev.scoresWeather,
                          },
                          "الخدمات المباشرة",
                          `${online ? "تفعيل" : "إيقاف"} خدمة ${srvId}`,
                        ),
                      );
                      pushToast(online ? "تم تفعيل الخدمة المباشرة" : "تم إيقاف الخدمة مؤقتاً");
                    }}
                  />
                ) : null}

                {activeTab === "analytics" ? (
                  <AnalyticsModule
                    snapshot={liveAnalytics}
                    range={analyticsRange}
                    loading={analyticsLoading}
                    autoRefresh={analyticsAutoRefresh}
                    onChangeRange={(r) => setAnalyticsRange(r)}
                    onToggleAutoRefresh={(next) => setAnalyticsAutoRefresh(next)}
                    onRefreshNow={() => void refreshLiveAnalytics()}
                    onNotify={(title, desc, type) => pushToast(title, desc, type ?? "success")}
                  />
                ) : null}

                {activeTab === "articles" ? (
                  <ArticlesModule
                    articles={state.articles}
                    initialSearch={searchHint}
                    onSaveArticle={async (article: Article, isNew: boolean) => {
                      await persistArticleToServer(article);
                      updateDashboard((prev) => {
                        const list = isNew
                          ? [article, ...prev.articles]
                          : prev.articles.map((a) => (a.id === article.id ? article : a));
                        return appendAudit(
                          {
                            ...prev,
                            articles: article.pinnedAsHero
                              ? list.map((a) =>
                                  a.id === article.id ? a : { ...a, pinnedAsHero: false },
                                )
                              : list,
                          },
                          "الأخبار والمقالات",
                          `${isNew ? "إضافة" : "تحديث"} مقال: ${article.title.slice(0, 50)}`,
                        );
                      });
                      pushToast(
                        isNew ? "تم نشر المقال بنجاح" : "تم حفظ تعديلات المقال",
                        article.sendPushNotification
                          ? "تم إرسال إشعار Push لمستخدمي التطبيق"
                          : undefined,
                      );
                    }}
                    onDeleteArticle={async (id: string) => {
                      await deleteArticleFromServer(id);
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, articles: prev.articles.filter((a) => a.id !== id) },
                          "الأخبار والمقالات",
                          "حذف مقال من القائمة",
                        ),
                      );
                      pushToast("تم حذف المقال", undefined, "info");
                    }}
                    onTogglePinHero={(id, pinned) => {
                      updateDashboard((prev) => ({
                        ...prev,
                        articles: prev.articles.map((a) => ({
                          ...a,
                          pinnedAsHero: a.id === id ? pinned : pinned ? false : a.pinnedAsHero,
                        })),
                      }));
                      pushToast(pinned ? "تم تثبيت الخبر كخبر رئيسي" : "تم إلغاء التثبيت");
                    }}
                  />
                ) : null}

                {activeTab === "feeds" ? (
                  <FeedsModule
                    onNotify={(title, desc, type) => pushToast(title, desc, type ?? "success")}
                  />
                ) : null}

                {activeTab === "builder" ? (
                  <BuilderModule
                    sections={state.homeSections}
                    navbarLinks={state.navbarLinks}
                    betweenAds={state.ads.admob.betweenSectionSlots ?? []}
                    defaultAndroidUnitId={state.ads.admob.android.bannerId}
                    defaultIosUnitId={state.ads.admob.ios.bannerId}
                    onChangeSections={(nextSecs) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, homeSections: nextSecs },
                          "باني الرئيسية",
                          "تحديث ترتيب وإظهار أقسام الواجهة الرئيسية",
                        ),
                      );
                    }}
                    onChangeNavbar={(nextNav) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, navbarLinks: nextNav },
                          "القائمة العلوية",
                          "تعديل روابط القائمة العلوية والأقسام الفرعية",
                        ),
                      );
                    }}
                    onChangeBetweenAds={(nextBetween) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            ads: {
                              ...prev.ads,
                              admob: { ...prev.ads.admob, betweenSectionSlots: nextBetween },
                            },
                          },
                          "إعلانات AdMob بين الأقسام",
                          "تحديث مواضع إعلانات AdMob بين أقسام الواجهة الرئيسية",
                        ),
                      );
                      pushToast("تم تحديث مواضع إعلانات AdMob بين الأقسام");
                    }}
                    onJumpToAdMobTab={() => {
                      setAdsSubTabHint("admob");
                      setActiveTab("ads");
                    }}
                  />
                ) : null}

                {activeTab === "buses" ? (
                  <BusesModule
                    config={state.buses}
                    initialSearch={searchHint}
                    onChange={(nextBuses) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, buses: nextBuses },
                          "حافلات رهط",
                          "تحديث إعدادات خطوط الحافلات والخريطة المباشرة",
                        ),
                      );
                    }}
                    onSyncMobileNow={() => {
                      updateDashboard((prev) => ({
                        ...prev,
                        buses: {
                          ...prev.buses,
                          lastMobileSyncAt: new Date().toISOString(),
                        },
                      }));
                      pushToast(
                        "تمت مزامنة خطوط الحافلات مع تطبيقي iOS وAndroid",
                        `${state.buses.lines.length} خطاً نشطاً محدّثاً`,
                      );
                    }}
                  />
                ) : null}

                {activeTab === "directory" ? (
                  <DirectoryModule
                    businesses={state.businesses}
                    merchantRequests={state.merchantRequests}
                    currentRole={currentRole}
                    initialSearch={searchHint}
                    onSaveBusiness={(biz: BusinessItem, isNew: boolean) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            businesses: isNew
                              ? [biz, ...prev.businesses]
                              : prev.businesses.map((b) => (b.id === biz.id ? biz : b)),
                          },
                          "دليل المحلات",
                          `${isNew ? "إضافة" : "تحديث"} مصلحة تجارية: ${biz.name}`,
                        ),
                      );
                      pushToast(isNew ? "تمت إضافة المحل للدليل" : "تم تحديث بيانات المحل");
                    }}
                    onDeleteBusiness={(id) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            businesses: prev.businesses.filter((b) => b.id !== id),
                          },
                          "دليل المحلات",
                          "إزالة محل من الدليل",
                        ),
                      );
                      pushToast("تم حذف المحل من الدليل", undefined, "info");
                    }}
                    onSubmitMerchantEdit={(req: MerchantEditRequest) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            merchantRequests: [req, ...prev.merchantRequests],
                          },
                          "بوابة المتاجر",
                          `طلب تعديل جديد لمتجر: ${req.businessName}`,
                        ),
                      );
                      pushToast(
                        "تم إرسال التعديلات لموافقة الإدارة",
                        "ستظهر للزوار فور اعتمادها من مدير الموقع",
                      );
                    }}
                    onDecideMerchantEdit={(reqId, decision) => {
                      const target = state.merchantRequests.find((r) => r.id === reqId);
                      if (target) void syncMerchantDecisionToServer(target, decision);

                      updateDashboard((prev) => {
                        const req = prev.merchantRequests.find((r) => r.id === reqId);
                        let updatedBusinesses = prev.businesses;
                        if (req && decision === "approved") {
                          const exists = prev.businesses.some((b) => b.id === req.businessId);
                          updatedBusinesses = exists
                            ? prev.businesses.map((b) =>
                                b.id === req.businessId
                                  ? {
                                      ...b,
                                      logoUrl: req.proposed.logoUrl || b.logoUrl,
                                      workingHours: req.proposed.workingHours,
                                      phone: req.proposed.phone,
                                      currentOffer: req.proposed.currentOffer,
                                    }
                                  : b,
                              )
                            : [
                                {
                                  id: req.businessId,
                                  name: req.businessName,
                                  category: "خدمات",
                                  logoUrl: req.proposed.logoUrl,
                                  neighborhood: "رهط",
                                  phone: req.proposed.phone,
                                  workingHours: req.proposed.workingHours,
                                  currentOffer: req.proposed.currentOffer,
                                  verified: true,
                                  featuredOnHome: true,
                                  status: "approved",
                                },
                                ...prev.businesses,
                              ];
                        }
                        return appendAudit(
                          {
                            ...prev,
                            businesses: updatedBusinesses,
                            merchantRequests: prev.merchantRequests.map((r) =>
                              r.id === reqId ? { ...r, status: decision } : r,
                            ),
                          },
                          "دليل المحلات",
                          `${decision === "approved" ? "اعتماد" : "رفض"} تعديل متجر ${req?.businessName ?? ""}`,
                        );
                      });

                      pushToast(
                        decision === "approved"
                          ? "تمت الموافقة ونشر تحديثات المتجر فوراً"
                          : "تم رفض طلب التعديل",
                        undefined,
                        decision === "approved" ? "success" : "info",
                      );
                    }}
                  />
                ) : null}

                {activeTab === "scores_weather" ? (
                  <ScoresWeatherModule
                    config={state.scoresWeather}
                    onChange={(nextSW) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, scoresWeather: nextSW },
                          "المباريات والطقس",
                          "تحديث إعدادات المباريات المباشرة وطقس رهط",
                        ),
                      );
                    }}
                  />
                ) : null}

                {activeTab === "affiliate" ? (
                  <AffiliateModule
                    store={state.affiliate}
                    initialSearch={searchHint}
                    onChange={(nextAff) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            affiliate: nextAff,
                            homeSections: prev.homeSections.map((sec) =>
                              sec.siteSectionKey === "deals"
                                ? {
                                    ...sec,
                                    title: nextAff.settings.sectionTitle,
                                    visible:
                                      nextAff.settings.enabled && nextAff.settings.showOnHome,
                                  }
                                : sec,
                            ),
                          },
                          "التسويق بالعمولة",
                          "تحديث منتجات وإعدادات عروض شي إن وعلي إكسبريس",
                        ),
                      );
                    }}
                    onInstantToggleMaster={async (nextEnabled, nextAff) => {
                      const nextState = appendAudit(
                        {
                          ...state,
                          affiliate: nextAff,
                          homeSections: state.homeSections.map((sec) =>
                            sec.siteSectionKey === "deals"
                              ? {
                                  ...sec,
                                  title: nextAff.settings.sectionTitle,
                                  visible: nextEnabled && nextAff.settings.showOnHome,
                                }
                              : sec,
                          ),
                        },
                        "التسويق بالعمولة",
                        nextEnabled
                          ? "تشغيل وإظهار قسم عروض شي إن وعلي إكسبريس للزوار"
                          : "إخفاء قسم عروض شي إن وعلي إكسبريس عن الزوار",
                      );
                      setState(nextState);
                      await handleSaveAll(nextState);
                      pushToast(
                        nextEnabled
                          ? "تم تشغيل القسم وإظهاره في الموقع والتطبيق فوراً"
                          : "تم إخفاء القسم عن الزوار بنجاح",
                        nextEnabled
                          ? "يمكن للزوار الآن تصفح العروض والشراء عبر روابط عمولتك"
                          : "يبقى القسم متاحاً لك في لوحة التحكم والمعاينة الخاصة",
                        "success",
                      );
                    }}
                    onNotify={(title, desc, type) => pushToast(title, desc, type ?? "success")}
                  />
                ) : null}

                {activeTab === "social_posts" ? (
                  <SocialPostsModule
                    store={state.socialPosts}
                    onChange={(nextSocial) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          {
                            ...prev,
                            socialPosts: nextSocial,
                            homeSections: prev.homeSections.map((sec) =>
                              sec.siteSectionKey === "fbxposts"
                                ? {
                                    ...sec,
                                    title: nextSocial.settings.sectionTitle,
                                    visible:
                                      nextSocial.settings.enabled && nextSocial.settings.showOnHome,
                                  }
                                : sec,
                            ),
                          },
                          "منشورات فيسبوك و X",
                          "تحديث الحسابات المرتبطة وإعدادات سلايدر المنشورات المربع",
                        ),
                      );
                    }}
                    onInstantToggleMaster={async (nextEnabled, nextSocial) => {
                      const nextState = appendAudit(
                        {
                          ...state,
                          socialPosts: nextSocial,
                          homeSections: state.homeSections.map((sec) =>
                            sec.siteSectionKey === "fbxposts"
                              ? {
                                  ...sec,
                                  title: nextSocial.settings.sectionTitle,
                                  visible: nextEnabled && nextSocial.settings.showOnHome,
                                }
                              : sec,
                          ),
                        },
                        "منشورات فيسبوك و X",
                        nextEnabled
                          ? "تشغيل وإظهار سلايدر منشورات فيسبوك و X في الصفحة الرئيسية"
                          : "إخفاء سلايدر منشورات فيسبوك و X عن الزوار",
                      );
                      setState(nextState);
                      await handleSaveAll(nextState);
                      pushToast(
                        nextEnabled
                          ? "تم تشغيل سلايدر منشورات فيسبوك و X في الموقع فوراً"
                          : "تم إخفاء السلايدر عن الزوار بنجاح",
                        nextEnabled
                          ? "يظهر السلايدر المربع الآن في الصفحة الرئيسية ويتحدث تلقائياً"
                          : "يبقى السلايدر متاحاً لك في لوحة التحكم والمعاينة الخاصة",
                        "success",
                      );
                    }}
                    onNotify={(title, desc, type) => pushToast(title, desc, type ?? "success")}
                  />
                ) : null}

                {activeTab === "ads" ? (
                  <AdsModule
                    config={state.ads}
                    homeSections={state.homeSections}
                    initialSubTab={adsSubTabHint}
                    onChange={(nextAds) => {
                      updateDashboard((prev) =>
                        appendAudit(
                          { ...prev, ads: nextAds },
                          "إدارة الإعلانات",
                          "تحديث إعدادات البنرات وAdSense وAdMob",
                        ),
                      );
                    }}
                    onNotify={(title, desc) => pushToast(title, desc, "success")}
                  />
                ) : null}

                {activeTab === "settings" ? (
                  <SettingsModule
                    config={state.system}
                    onChange={(nextSys) => {
                      updateDashboard((prev) => ({ ...prev, system: nextSys }));
                    }}
                    onNotify={(title, desc, type) => pushToast(title, desc, type ?? "success")}
                  />
                ) : null}
              </AdminErrorBoundary>
            )}
          </main>
        </div>

        {/* Floating Save Changes Bar */}
        <FloatingSaveBar
          dirty={dirty}
          saving={saving}
          autoSave={autoSave}
          onSave={() => void handleSaveAll()}
          onDiscard={() => {
            setState(structuredClone(cleanSnapshot));
            setDirty(false);
            pushToast("تم التراجع عن التعديلات غير المحفوظة", undefined, "info");
          }}
        />

        {/* Instant Toast Notifications */}
        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </div>
    </AdminErrorBoundary>
  );
}

export default AdminDashboard;
