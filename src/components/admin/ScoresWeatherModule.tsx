import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  CloudSun,
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Tv,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  BUILTIN_LEAGUES,
  adminRefreshMatchesNow,
  adminSaveMatchesSettings,
  type CustomMatch,
  type LeagueConfig,
} from "@/lib/news/matches";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type { AdminLeagueItem, LiveMatchCardItem, ScoresAndWeatherConfig } from "./types";

/**
 * Ready-to-add Arab, European & International leagues with verified live ESPN / TheSportsDB codes!
 */
const EXTRA_LEAGUE_CATALOG: AdminLeagueItem[] = [
  {
    id: "tur.1",
    nameAr: "الدوري التركي الممتاز (سوبر ليغ)",
    shortAr: "الدوري التركي",
    countryAr: "تركيا",
    badge: "🇹🇷",
    enabled: true,
    builtin: false,
  },
  {
    id: "qat.1",
    nameAr: "دوري نجوم قطر",
    shortAr: "الدوري القطري",
    countryAr: "قطر",
    badge: "🇶🇦",
    enabled: true,
    builtin: false,
  },
  {
    id: "uae.1",
    nameAr: "الدوري الإماراتي للمحترفين",
    shortAr: "الدوري الإماراتي",
    countryAr: "الإمارات",
    badge: "🇦🇪",
    enabled: true,
    builtin: false,
  },
  {
    id: "mar.1",
    nameAr: "البطولة الاحترافية المغربية",
    shortAr: "الدوري المغربي",
    countryAr: "المغرب",
    badge: "🇲🇦",
    enabled: true,
    builtin: false,
  },
  {
    id: "ned.1",
    nameAr: "الدوري الهولندي الممتاز (إيرديفيزي)",
    shortAr: "الدوري الهولندي",
    countryAr: "هولندا",
    badge: "🇳🇱",
    enabled: true,
    builtin: false,
  },
  {
    id: "por.1",
    nameAr: "الدوري البرتغالي الممتاز",
    shortAr: "الدوري البرتغالي",
    countryAr: "البرتغال",
    badge: "🇵🇹",
    enabled: true,
    builtin: false,
  },
  {
    id: "tun.1",
    nameAr: "الرابطة التونسية المحترفة الأولى",
    shortAr: "الدوري التونسي",
    countryAr: "تونس",
    badge: "🇹🇳",
    enabled: true,
    builtin: false,
  },
  {
    id: "jor.1",
    nameAr: "الدوري الأردني للمحترفين",
    shortAr: "الدوري الأردني",
    countryAr: "الأردن",
    badge: "🇯🇴",
    enabled: true,
    builtin: false,
  },
  {
    id: "usa.1",
    nameAr: "الدوري الأمريكي للمحترفين (MLS)",
    shortAr: "الدوري الأمريكي",
    countryAr: "أمريكا",
    badge: "🇺🇸",
    enabled: true,
    builtin: false,
  },
  {
    id: "bra.1",
    nameAr: "الدوري البرازيلي الممتاز",
    shortAr: "الدوري البرازيلي",
    countryAr: "البرازيل",
    badge: "🇧🇷",
    enabled: true,
    builtin: false,
  },
  {
    id: "arg.1",
    nameAr: "الدوري الأرجنتيني الممتاز",
    shortAr: "الدوري الأرجنتيني",
    countryAr: "الأرجنتين",
    badge: "🇦🇷",
    enabled: true,
    builtin: false,
  },
  {
    id: "uefa.euro",
    nameAr: "كأس أمم أوروبا (يورو)",
    shortAr: "يورو أوروبا",
    countryAr: "أوروبا",
    badge: "🇪🇺",
    enabled: true,
    builtin: false,
  },
  {
    id: "uefa.nations",
    nameAr: "دوري الأمم الأوروبية",
    shortAr: "دوري الأمم",
    countryAr: "أوروبا",
    badge: "🇪🇺",
    enabled: true,
    builtin: false,
  },
  {
    id: "afc.asian.cup",
    nameAr: "كأس آسيا للمنتخبات",
    shortAr: "كأس آسيا",
    countryAr: "آسيا",
    badge: "🌏",
    enabled: true,
    builtin: false,
  },
  {
    id: "caf.nations",
    nameAr: "كأس أمم أفريقيا",
    shortAr: "أمم أفريقيا",
    countryAr: "أفريقيا",
    badge: "🌍",
    enabled: true,
    builtin: false,
  },
  {
    id: "conmebol.america",
    nameAr: "كوبا أمريكا للمنتخبات",
    shortAr: "كوبا أمريكا",
    countryAr: "أمريكا الجنوبية",
    badge: "🌎",
    enabled: true,
    builtin: false,
  },
  {
    id: "fifa.cwc",
    nameAr: "كأس العالم للأندية FIFA",
    shortAr: "مونديال الأندية",
    countryAr: "دولي",
    badge: "🏆",
    enabled: true,
    builtin: false,
  },
  {
    id: "ger.dfb_pokal",
    nameAr: "كأس ألمانيا (DFB-Pokal)",
    shortAr: "كأس ألمانيا",
    countryAr: "ألمانيا",
    badge: "🇩🇪",
    enabled: true,
    builtin: false,
  },
  {
    id: "ita.coppa_italia",
    nameAr: "كأس إيطاليا (Coppa Italia)",
    shortAr: "كأس إيطاليا",
    countryAr: "إيطاليا",
    badge: "🇮🇹",
    enabled: true,
    builtin: false,
  },
];

const QUICK_BADGES = ["🏆", "⚽", "🏟️", "🔥", "⭐", "🇸🇦", "🇪🇸", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "🇮🇹", "🇩🇪", "🇫🇷", "🇪🇬", "🇶🇦", "🇦🇪", "🇲🇦", "🇯🇴", "🇹🇷", "🇵🇸"];

function toCustomMatchesPayload(items: LiveMatchCardItem[], leagues: AdminLeagueItem[]): CustomMatch[] {
  return items.map((m) => {
    const matchedLg =
      leagues.find((l) => l.id === m.leagueId || l.shortAr === m.league || l.nameAr === m.league) ??
      leagues.find((l) => l.id === "local.rahat") ??
      leagues[0];
    return {
      id: String(m.id || `m-${Date.now()}`).replace(/^custom-/, "").slice(0, 24),
      leagueId: matchedLg?.id ?? "local.rahat",
      leagueNameAr: matchedLg?.shortAr || m.league || "مباريات اليوم",
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      homeScore: Number(m.homeScore) || 0,
      awayScore: Number(m.awayScore) || 0,
      kickoff: m.minuteOrTime || "20:00",
      dateOffset: m.dateOffset === -1 || m.dateOffset === 1 ? m.dateOffset : 0,
      status: m.status === "live" ? "in" : m.status === "finished" ? "post" : "pre",
      minute: m.status === "live" ? m.minuteOrTime : undefined,
      streamUrl: m.streamUrl?.trim() || undefined,
      channel: m.channel?.trim() || undefined,
    };
  });
}

export function ScoresWeatherModule({
  config,
  onChange,
}: {
  config: ScoresAndWeatherConfig;
  onChange: (next: ScoresAndWeatherConfig) => void;
}) {
  const leagues: AdminLeagueItem[] = useMemo(() => {
    if (Array.isArray(config.matches.leagues) && config.matches.leagues.length > 0) {
      return config.matches.leagues;
    }
    return structuredClone(BUILTIN_LEAGUES);
  }, [config.matches.leagues]);

  // Leagues Manager UI State
  const [leagueFilter, setLeagueFilter] = useState<"all" | "visible" | "hidden">("all");
  const [leagueQuery, setLeagueQuery] = useState("");
  const [addPanelOpen, setAddPanelOpen] = useState(false);
  const [addMode, setAddMode] = useState<"catalog" | "custom">("catalog");

  // Custom League Creator / Inline Editor State
  const [customNameAr, setCustomNameAr] = useState("");
  const [customShortAr, setCustomShortAr] = useState("");
  const [customCountryAr, setCustomCountryAr] = useState("دولي");
  const [customBadge, setCustomBadge] = useState("🏆");
  const [customEspnId, setCustomEspnId] = useState("");
  const [editingLeagueId, setEditingLeagueId] = useState<string | null>(null);

  // Instant Server Sync State
  const [syncingMatches, setSyncingMatches] = useState(false);
  const [syncBanner, setSyncBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Custom Match Creator State
  const [newHome, setNewHome] = useState("");
  const [newAway, setNewAway] = useState("");
  const [newLeagueId, setNewLeagueId] = useState<string>("local.rahat");
  const [newKickoff, setNewKickoff] = useState("20:30");
  const [newStreamUrl, setNewStreamUrl] = useState("");
  const [newChannel, setNewChannel] = useState("");

  const updateMatches = (patch: Partial<ScoresAndWeatherConfig["matches"]>) => {
    onChange({
      ...config,
      matches: {
        ...config.matches,
        leagues,
        ...patch,
      },
    });
  };

  const updateWeather = (patch: Partial<ScoresAndWeatherConfig["weather"]>) => {
    onChange({
      ...config,
      weather: { ...config.weather, ...patch },
    });
  };

  const enabledLeaguesCount = useMemo(
    () => leagues.filter((l) => l.enabled).length,
    [leagues],
  );
  const hiddenLeaguesCount = leagues.length - enabledLeaguesCount;

  const filteredLeagues = useMemo(() => {
    const q = leagueQuery.trim().toLowerCase();
    return leagues.filter((lg) => {
      if (leagueFilter === "visible" && !lg.enabled) return false;
      if (leagueFilter === "hidden" && lg.enabled) return false;
      if (
        q &&
        !`${lg.nameAr} ${lg.shortAr} ${lg.countryAr} ${lg.id}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [leagues, leagueFilter, leagueQuery]);

  // Catalog leagues that are either not yet added OR currently hidden
  const availableCatalogLeagues = useMemo(() => {
    const existingMap = new Map(leagues.map((l) => [l.id, l]));
    const list: Array<{ item: AdminLeagueItem; alreadyExists: boolean; isEnabled: boolean }> = [];

    // First include hidden built-in leagues for quick 1-tap activation
    for (const b of leagues) {
      if (!b.enabled) {
        list.push({ item: b, alreadyExists: true, isEnabled: false });
      }
    }
    // Then include all extra global & Arab leagues
    for (const ex of EXTRA_LEAGUE_CATALOG) {
      const found = existingMap.get(ex.id);
      if (!found) {
        list.push({ item: ex, alreadyExists: false, isEnabled: false });
      } else if (!found.enabled && !list.some((x) => x.item.id === ex.id)) {
        list.push({ item: found, alreadyExists: true, isEnabled: false });
      }
    }
    return list;
  }, [leagues]);

  const handleToggleLeague = (id: string, nextEnabled: boolean) => {
    // Prevent disabling every single league simultaneously if matches widget is active
    if (!nextEnabled && enabledLeaguesCount <= 1) {
      setSyncBanner({
        kind: "err",
        text: "يجب إبقاء دوري واحد ظاهر على الأقل، أو إيقاف عرض بطاقات المباريات بالرئيسية بالكامل.",
      });
      return;
    }
    const nextLeagues = leagues.map((l) => (l.id === id ? { ...l, enabled: nextEnabled } : l));
    const nextDefault =
      !nextEnabled && config.matches.defaultLeague === id ? "all" : config.matches.defaultLeague;
    updateMatches({ leagues: nextLeagues, defaultLeague: nextDefault });
    setSyncBanner(null);
  };

  const handleMoveLeague = (id: string, dir: -1 | 1) => {
    const idx = leagues.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= leagues.length) return;
    const copy = [...leagues];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateMatches({ leagues: copy });
  };

  const handleAddFromCatalog = (item: AdminLeagueItem) => {
    const exists = leagues.some((l) => l.id === item.id);
    const nextLeagues = exists
      ? leagues.map((l) => (l.id === item.id ? { ...l, enabled: true } : l))
      : [{ ...item, enabled: true }, ...leagues];
    updateMatches({ leagues: nextLeagues });
    setSyncBanner({
      kind: "ok",
      text: `تم تفعيل وإظهار «${item.nameAr}» في شريط الدوريات — اضغط حفظ لمزامنته مع الموقع والتطبيق.`,
    });
  };

  const handleSaveCustomOrEditedLeague = () => {
    const fullTitle = customNameAr.trim();
    if (!fullTitle) {
      setSyncBanner({ kind: "err", text: "يرجى إدخال اسم الدوري أو البطولة." });
      return;
    }
    const shortTitle = (customShortAr.trim() || fullTitle).slice(0, 28);
    const country = (customCountryAr.trim() || "دولي").slice(0, 28);
    const badge = (customBadge.trim() || "🏆").slice(0, 6);

    if (editingLeagueId) {
      const nextLeagues = leagues.map((l) =>
        l.id === editingLeagueId
          ? {
              ...l,
              nameAr: fullTitle.slice(0, 60),
              shortAr: shortTitle,
              countryAr: country,
              badge,
            }
          : l,
      );
      updateMatches({ leagues: nextLeagues });
      setEditingLeagueId(null);
      setCustomNameAr("");
      setCustomShortAr("");
      setCustomEspnId("");
      setAddPanelOpen(false);
      setSyncBanner({ kind: "ok", text: `تم تحديث بيانات «${fullTitle}» بنجاح.` });
      return;
    }

    const rawCode = customEspnId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "");
    const generatedId =
      rawCode && rawCode.length >= 3
        ? rawCode.slice(0, 36)
        : `custom.lg${Date.now().toString(36).slice(-6)}`;

    if (leagues.some((l) => l.id === generatedId)) {
      const nextLeagues = leagues.map((l) =>
        l.id === generatedId
          ? { ...l, nameAr: fullTitle, shortAr: shortTitle, countryAr: country, badge, enabled: true }
          : l,
      );
      updateMatches({ leagues: nextLeagues });
    } else {
      const newLg: AdminLeagueItem = {
        id: generatedId,
        nameAr: fullTitle.slice(0, 60),
        shortAr: shortTitle,
        countryAr: country,
        badge,
        enabled: true,
        builtin: false,
      };
      updateMatches({ leagues: [newLg, ...leagues] });
    }

    setCustomNameAr("");
    setCustomShortAr("");
    setCustomEspnId("");
    setAddPanelOpen(false);
    setSyncBanner({
      kind: "ok",
      text: `تمت إضافة «${fullTitle}» وإظهاره في شريط مباريات اليوم.`,
    });
  };

  const handleInstantSyncToServer = async () => {
    setSyncingMatches(true);
    setSyncBanner(null);
    try {
      const payload = {
        enabled: config.matches.enabled,
        showOnHome: config.matches.showOnHome,
        defaultLeague: config.matches.defaultLeague || "all",
        leagues: leagues as LeagueConfig[],
        customMatches: toCustomMatchesPayload(config.matches.featuredMatches, leagues),
      };
      const saveRes = await adminSaveMatchesSettings({ data: payload });
      if (!saveRes.ok) {
        setSyncBanner({
          kind: "err",
          text: saveRes.message || "تعذر الحفظ على الخادم — تأكد من تسجيل الدخول كمدير.",
        });
        return;
      }
      const refRes = await adminRefreshMatchesNow();
      setSyncBanner({
        kind: "ok",
        text: refRes.ok
          ? refRes.message
          : "تم حفظ الدوريات وإعدادات الإظهار والإخفاء بنجاح ✓",
      });
    } catch {
      setSyncBanner({ kind: "err", text: "حدث خطأ أثناء الاتصال بالخادم." });
    } finally {
      setSyncingMatches(false);
    }
  };

  const addCustomMatch = () => {
    if (!newHome.trim() || !newAway.trim()) return;
    const chosenLg =
      leagues.find((l) => l.id === newLeagueId) ??
      leagues.find((l) => l.enabled) ??
      leagues[0];
    const item: LiveMatchCardItem = {
      id: `match-${Date.now()}`,
      leagueId: chosenLg?.id ?? "local.rahat",
      league: chosenLg?.shortAr || "مباريات اليوم",
      homeTeam: newHome.trim(),
      awayTeam: newAway.trim(),
      homeScore: 0,
      awayScore: 0,
      minuteOrTime: newKickoff.trim() || "20:30",
      status: "upcoming",
      streamUrl: newStreamUrl.trim() || undefined,
      channel: newChannel.trim() || undefined,
    };
    updateMatches({ featuredMatches: [item, ...config.matches.featuredMatches] });
    setNewHome("");
    setNewAway("");
    setNewStreamUrl("");
    setNewChannel("");
  };

  return (
    <div dir="rtl" className="space-y-5">
      {/* =====================================================================
          1. FULL LEAGUES MANAGER: ADD, SHOW, HIDE, REORDER & DEFAULT LEAGUE
         ===================================================================== */}
      <SectionCard
        title="إدارة دوريات وبطولات مباريات اليوم (إضافة · إظهار · إخفاء)"
        subtitle="تحكم كامل بالدوريات الظاهرة في شريط التطبيق والموقع، مع إمكانية إخفاء أي دوري أو إضافة بطولات جديدة بضغطة زر"
        icon={<Globe className="size-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingLeagueId(null);
                setCustomNameAr("");
                setCustomShortAr("");
                setCustomEspnId("");
                setAddMode("catalog");
                setAddPanelOpen((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-extrabold text-[#FACC15] transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              <span>{addPanelOpen ? "إغلاق نافذة الإضافة" : "إضافة دوري جديد"}</span>
            </button>

            <button
              type="button"
              disabled={syncingMatches}
              onClick={() => void handleInstantSyncToServer()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-3.5 py-2 text-xs font-black text-[#0F172A] shadow-2xs transition hover:bg-[#EAB308] disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${syncingMatches ? "animate-spin" : ""}`} />
              <span>{syncingMatches ? "جاري التحديث…" : "حفظ وتحديث المباريات الآن"}</span>
            </button>
          </div>
        }
      >
        {syncBanner ? (
          <div
            className={`mb-4 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold ${
              syncBanner.kind === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <span>{syncBanner.text}</span>
            <button
              type="button"
              onClick={() => setSyncBanner(null)}
              className="rounded-lg p-1 opacity-70 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {/* Add / Edit League Drawer */}
        {addPanelOpen ? (
          <div className="mb-5 rounded-2xl border border-[#FACC15] bg-[#FEFCE8]/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {!editingLeagueId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAddMode("catalog")}
                      className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        addMode === "catalog"
                          ? "bg-[#0F172A] text-[#FACC15]"
                          : "bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      🌍 كتالوج الدوريات الجاهزة (جلب تلقائي)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddMode("custom")}
                      className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        addMode === "custom"
                          ? "bg-[#0F172A] text-[#FACC15]"
                          : "bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      ✨ إنشاء دوري أو بطولة مخصصة
                    </button>
                  </>
                ) : (
                  <span className="text-sm font-black text-[#0F172A]">
                    تعديل اسم وأيقونة الدوري
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setAddPanelOpen(false);
                  setEditingLeagueId(null);
                }}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/60"
              >
                <X className="size-4" />
              </button>
            </div>

            {addMode === "catalog" && !editingLeagueId ? (
              <div>
                <p className="mb-2.5 text-xs font-bold text-slate-600">
                  اضغط على أي دوري لإضافته وإظهاره فوراً في الموقع والتطبيق مع جلب مبارياته ونتائجه تلقائياً:
                </p>
                {availableCatalogLeagues.length === 0 ? (
                  <p className="rounded-xl bg-white p-4 text-center text-xs font-bold text-emerald-700">
                    جميع الدوريات العالمية والعربية في الكتالوج مضافة ومفعّلة حالياً ✓ — يمكنك إضافة بطولة مخصصة من التبويب المجاور.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {availableCatalogLeagues.map(({ item, alreadyExists }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAddFromCatalog(item)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-right transition hover:border-[#EAB308] hover:bg-[#FEF9C3]/40"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-base">
                            {item.badge}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-[#0F172A]">
                              {item.nameAr}
                            </p>
                            <p className="truncate text-[10px] font-bold text-slate-500">
                              {item.countryAr} · {alreadyExists ? "مخفي حالياً" : "دوري جديد"}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#FACC15] px-2 py-1 text-[10px] font-black text-[#0F172A]">
                          {alreadyExists ? "+ إظهار" : "+ إضافة"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl bg-white p-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      اسم الدوري / البطولة
                    </label>
                    <input
                      type="text"
                      value={customNameAr}
                      onChange={(e) => setCustomNameAr(e.target.value)}
                      placeholder="مثال: دوري نجوم قطر أو بطولة رهط"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      الاسم المختصر في شريط التطبيق
                    </label>
                    <input
                      type="text"
                      value={customShortAr}
                      onChange={(e) => setCustomShortAr(e.target.value)}
                      placeholder="مثال: الدوري القطري"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                      الدولة أو المنطقة
                    </label>
                    <input
                      type="text"
                      value={customCountryAr}
                      onChange={(e) => setCustomCountryAr(e.target.value)}
                      placeholder="قطر / رهط والنقب / أوروبا"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#0F172A]"
                    />
                  </div>

                  {!editingLeagueId ? (
                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                        كود ESPN للجلب التلقائي (اختياري)
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={customEspnId}
                        onChange={(e) => setCustomEspnId(e.target.value)}
                        placeholder="مثال: qat.1 أو اتركه فارغاً للمحلي"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0F172A]"
                      />
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-extrabold text-slate-700">
                    الأيقونة أو العلم
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={customBadge}
                      onChange={(e) => setCustomBadge(e.target.value)}
                      className="w-16 rounded-xl border border-slate-300 bg-[#F8FAFC] py-1.5 text-center text-sm"
                    />
                    {QUICK_BADGES.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setCustomBadge(em)}
                        className={`grid size-8 place-items-center rounded-lg border text-sm transition ${
                          customBadge === em
                            ? "border-[#EAB308] bg-[#FEF9C3]"
                            : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveCustomOrEditedLeague}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-black text-[#0F172A] hover:bg-[#EAB308]"
                  >
                    <Check className="size-4" />
                    <span>{editingLeagueId ? "حفظ تعديل الدوري" : "إضافة الدوري وإظهاره"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Top Controls Row: Filter Tabs + Search + Default League + Bulk Show/Hide */}
        <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 lg:grid-cols-12">
          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 lg:col-span-5">
            <button
              type="button"
              onClick={() => setLeagueFilter("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                leagueFilter === "all"
                  ? "bg-[#0F172A] text-[#FACC15]"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              الكل ({leagues.length})
            </button>
            <button
              type="button"
              onClick={() => setLeagueFilter("visible")}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                leagueFilter === "visible"
                  ? "bg-emerald-600 text-white"
                  : "bg-white text-emerald-700 hover:bg-emerald-50"
              }`}
            >
              <Eye className="size-3.5" />
              <span>الظاهرة ({enabledLeaguesCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setLeagueFilter("hidden")}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                leagueFilter === "hidden"
                  ? "bg-slate-700 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              <EyeOff className="size-3.5" />
              <span>المخفية ({hiddenLeaguesCount})</span>
            </button>
          </div>

          {/* Search Input */}
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={leagueQuery}
              onChange={(e) => setLeagueQuery(e.target.value)}
              placeholder="ابحث عن دوري أو بطولة…"
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pr-8 pl-3 text-xs font-bold text-[#0F172A]"
            />
          </div>

          {/* Default League Dropdown */}
          <div className="flex items-center gap-2 lg:col-span-3">
            <label className="shrink-0 text-[11px] font-extrabold text-slate-600">
              الافتراضي:
            </label>
            <select
              value={config.matches.defaultLeague || "all"}
              onChange={(e) => updateMatches({ defaultLeague: e.target.value })}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0F172A]"
            >
              <option value="all">⚽ كل الدوريات</option>
              {leagues
                .filter((l) => l.enabled)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.badge} {l.shortAr}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Quick Preset Buttons */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
          <span>
            ملاحظة: ترتيب الدوريات بالأسفل هو نفس ترتيب أزرار الفلترة الأفقية في التطبيق والصفحة الرئيسية.
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateMatches({
                  leagues: leagues.map((l) => ({ ...l, enabled: true })),
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-extrabold text-emerald-700 hover:bg-emerald-50"
            >
              إظهار كل الدوريات
            </button>
            <button
              type="button"
              onClick={() => {
                const topIds = new Set([
                  "uefa.champions",
                  "esp.1",
                  "eng.1",
                  "sau.1",
                  "isr.1",
                  "ita.1",
                ]);
                updateMatches({
                  leagues: leagues.map((l) => ({ ...l, enabled: topIds.has(l.id) })),
                  defaultLeague: "all",
                });
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-extrabold text-slate-700 hover:bg-slate-100"
            >
              إظهار الدوريات الكبرى فقط
            </button>
          </div>
        </div>

        {/* Leagues Grid / Rows with Show/Hide Switch + Up/Down Order + Edit/Delete */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {filteredLeagues.map((lg) => {
            const fullIdx = leagues.findIndex((x) => x.id === lg.id);
            return (
              <div
                key={lg.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                  lg.enabled
                    ? "border-slate-200 bg-white shadow-2xs"
                    : "border-slate-200/70 bg-slate-50/80 opacity-70"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200/80 bg-[#F8FAFC] text-lg">
                    {lg.badge}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-xs font-black text-[#0F172A] sm:text-sm">
                        {lg.nameAr}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          lg.enabled
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {lg.enabled ? "ظاهر" : "مخفي"}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500">
                      شريط التطبيق: <strong className="text-slate-700">{lg.shortAr}</strong> ·{" "}
                      {lg.countryAr}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {/* Show / Hide Toggle Switch */}
                  <ToggleSwitch
                    size="sm"
                    checked={lg.enabled}
                    onChange={(next) => handleToggleLeague(lg.id, next)}
                  />

                  {/* Reorder Up / Down */}
                  <button
                    type="button"
                    disabled={fullIdx <= 0}
                    onClick={() => handleMoveLeague(lg.id, -1)}
                    title="تقديم الدوري للأعلى"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-30"
                  >
                    <ArrowUp className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={fullIdx < 0 || fullIdx >= leagues.length - 1}
                    onClick={() => handleMoveLeague(lg.id, 1)}
                    title="تأخير الدوري للأسفل"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-30"
                  >
                    <ArrowDown className="size-3.5" />
                  </button>

                  {/* Edit League Name / Emoji */}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLeagueId(lg.id);
                      setCustomNameAr(lg.nameAr);
                      setCustomShortAr(lg.shortAr);
                      setCustomCountryAr(lg.countryAr);
                      setCustomBadge(lg.badge);
                      setAddMode("custom");
                      setAddPanelOpen(true);
                    }}
                    title="تعديل اسم وأيقونة الدوري"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0F172A]"
                  >
                    <Edit3 className="size-3.5" />
                  </button>

                  {/* Delete Custom League (Built-in leagues can be hidden anytime via toggle) */}
                  {!lg.builtin ? (
                    <button
                      type="button"
                      onClick={() => {
                        const nextLeagues = leagues.filter((x) => x.id !== lg.id);
                        updateMatches({
                          leagues: nextLeagues,
                          defaultLeague:
                            config.matches.defaultLeague === lg.id
                              ? "all"
                              : config.matches.defaultLeague,
                        });
                      }}
                      title="حذف الدوري المضاف"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* =====================================================================
          2. BOTTOM GRID: MATCHES DISPLAY & CUSTOM LIVE STREAM + WEATHER WIDGET
         ===================================================================== */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <SectionCard
          title="إعدادات عرض بطاقة مباريات اليوم وإضافة مباراة أو بث مباشر"
          subtitle="التحكم بظهور القسم في الرئيسية وإضافة مباريات مخصصة (مثل شباب رهط) مع رابط بث مباشر"
          icon={<Trophy className="size-5" />}
          className="xl:col-span-7"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <ToggleSwitch
                checked={config.matches.showOnHome}
                onChange={(next) => updateMatches({ showOnHome: next, enabled: next })}
                label="عرض بطاقة مباريات اليوم بالرئيسية"
                description="إظهار بطاقة الملعب الداكنة والمباريات القادمة"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <ToggleSwitch
                checked={config.matches.livePulseAnimation}
                onChange={(next) => updateMatches({ livePulseAnimation: next })}
                label="أنيميشن المباراة المباشرة والأهداف"
                description="توهج ذهبي وإشعار احتفالي لحظة تسجيل هدف"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:col-span-2">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="size-5 shrink-0 text-[#EAB308]" />
                <div className="flex-1">
                  <ToggleSwitch
                    checked={config.matches.enableFullWeekExpandButton}
                    onChange={(next) => updateMatches({ enableFullWeekExpandButton: next })}
                    label="تفعيل زر توسعة جدول المباريات الكامل"
                    description="يتيح للزائر استعراض مباريات الأمس واليوم والغد بتبويبات سريعة"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Custom / Featured Matches List */}
          <div className="mt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h4 className="text-xs font-black text-[#0F172A]">
                المباريات المخصصة والمبرزة (تظهر في مقدمة بطاقة الملعب الداكنة):
              </h4>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <Sparkles className="size-3.5" /> متزامن مع ESPN Live
              </span>
            </div>

            <div className="space-y-2.5">
              {config.matches.featuredMatches.map((m) => (
                <div
                  key={m.id}
                  className={`space-y-2 rounded-2xl border p-3 ${
                    m.status === "live"
                      ? "border-[#FACC15] bg-[#FEF9C3]/20"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold text-slate-500">{m.league}</span>
                      <div className="mt-0.5 flex items-center gap-2 text-xs font-black text-[#0F172A]">
                        <span>{m.homeTeam}</span>
                        <div className="flex items-center gap-1" dir="ltr">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={m.homeScore}
                            onChange={(e) =>
                              updateMatches({
                                featuredMatches: config.matches.featuredMatches.map((x) =>
                                  x.id === m.id
                                    ? { ...x, homeScore: Number(e.target.value) || 0 }
                                    : x,
                                ),
                              })
                            }
                            className="w-11 rounded-lg border border-slate-200 bg-[#F8FAFC] py-1 text-center font-mono text-xs font-black"
                          />
                          <span>-</span>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            value={m.awayScore}
                            onChange={(e) =>
                              updateMatches({
                                featuredMatches: config.matches.featuredMatches.map((x) =>
                                  x.id === m.id
                                    ? { ...x, awayScore: Number(e.target.value) || 0 }
                                    : x,
                                ),
                              })
                            }
                            className="w-11 rounded-lg border border-slate-200 bg-[#F8FAFC] py-1 text-center font-mono text-xs font-black"
                          />
                        </div>
                        <span>{m.awayTeam}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={m.status}
                        onChange={(e) =>
                          updateMatches({
                            featuredMatches: config.matches.featuredMatches.map((x) =>
                              x.id === m.id
                                ? { ...x, status: e.target.value as LiveMatchCardItem["status"] }
                                : x,
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-[11px] font-extrabold"
                      >
                        <option value="live">🔴 مباشر</option>
                        <option value="upcoming">🕒 قادمة</option>
                        <option value="finished">✓ انتهت</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          updateMatches({
                            featuredMatches: config.matches.featuredMatches.filter(
                              (x) => x.id !== m.id,
                            ),
                          })
                        }
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Stream URL & Channel Editor */}
                  <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-2 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5">
                      <Tv className="size-3.5 shrink-0 text-slate-400" />
                      <input
                        type="url"
                        dir="ltr"
                        value={m.streamUrl ?? ""}
                        onChange={(e) =>
                          updateMatches({
                            featuredMatches: config.matches.featuredMatches.map((x) =>
                              x.id === m.id ? { ...x, streamUrl: e.target.value } : x,
                            ),
                          })
                        }
                        placeholder="رابط البث المباشر (اختياري https://...)"
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-left text-[11px] font-semibold"
                      />
                    </div>
                    <input
                      type="text"
                      value={m.channel ?? ""}
                      onChange={(e) =>
                        updateMatches({
                          featuredMatches: config.matches.featuredMatches.map((x) =>
                            x.id === m.id ? { ...x, channel: e.target.value } : x,
                          ),
                        })
                      }
                      placeholder="القناة الناقلة (مثال: beIN / SSC)"
                      className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-[11px] font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Custom Match Form */}
            <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-extrabold text-[#0F172A]">
                إضافة مباراة مخصصة جديدة (محلية أو عالمية):
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={newHome}
                  onChange={(e) => setNewHome(e.target.value)}
                  placeholder="الفريق الأول (مثال: شباب رهط)"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold sm:col-span-4"
                />
                <input
                  type="text"
                  value={newAway}
                  onChange={(e) => setNewAway(e.target.value)}
                  placeholder="الفريق الثاني"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold sm:col-span-4"
                />
                <select
                  value={newLeagueId}
                  onChange={(e) => setNewLeagueId(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold sm:col-span-4"
                >
                  {leagues.map((lg) => (
                    <option key={lg.id} value={lg.id}>
                      {lg.badge} {lg.shortAr}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  dir="ltr"
                  value={newKickoff}
                  onChange={(e) => setNewKickoff(e.target.value)}
                  placeholder="20:30"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-center text-xs font-bold sm:col-span-2"
                />
                <input
                  type="url"
                  dir="ltr"
                  value={newStreamUrl}
                  onChange={(e) => setNewStreamUrl(e.target.value)}
                  placeholder="رابط البث المباشر (اختياري)"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs font-semibold sm:col-span-5"
                />
                <input
                  type="text"
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value)}
                  placeholder="القناة الناقلة"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={addCustomMatch}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] hover:bg-[#EAB308] sm:col-span-2"
                >
                  <Plus className="size-3.5" />
                  <span>إضافة</span>
                </button>
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Rahat Weather Widget Settings (Preserved 100%) */}
        <SectionCard
          title="إعدادات ودجت الطقس لمدينة رهط"
          subtitle="تحديث تلقائي عبر API الأرصاد أو بث تنبيهات جوية يدوية لأهالي رهط والنقب"
          icon={<CloudSun className="size-5" />}
          className="xl:col-span-5"
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              <ToggleSwitch
                checked={config.weather.autoApiSync}
                onChange={(next) => updateWeather({ autoApiSync: next })}
                label="تحديث تلقائي عبر API الطقس"
                description={`يجلب حرارة رهط كل ${config.weather.apiIntervalMinutes} دقيقة تلقائياً`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  درجة الحرارة الحالية (°C)
                </label>
                <input
                  type="number"
                  value={config.weather.currentTempC}
                  onChange={(e) => updateWeather({ currentTempC: Number(e.target.value) || 0 })}
                  disabled={config.weather.autoApiSync}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-sm font-black disabled:opacity-50"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                  فترة التحديث (دقائق)
                </label>
                <select
                  value={config.weather.apiIntervalMinutes}
                  onChange={(e) =>
                    updateWeather({ apiIntervalMinutes: Number(e.target.value) || 15 })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold"
                >
                  <option value={10}>كل 10 دقائق</option>
                  <option value={15}>كل 15 دقيقة</option>
                  <option value={30}>كل 30 دقيقة</option>
                  <option value={60}>كل ساعة</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                وصف الحالة الجوية
              </label>
              <input
                type="text"
                value={config.weather.conditionLabel}
                onChange={(e) => updateWeather({ conditionLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
              />
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
              <ToggleSwitch
                checked={config.weather.manualAlertActive}
                onChange={(next) => updateWeather({ manualAlertActive: next })}
                label="تفعيل تنبيه جوي يدوي عاجل (غبار / سيول / موجة حر)"
                description="يظهر أعلى قسم الطقس لتنبيه السائقين والأهالي في النقب"
              />

              {config.weather.manualAlertActive ? (
                <div className="mt-3 space-y-2">
                  <select
                    value={config.weather.manualAlertSeverity}
                    onChange={(e) =>
                      updateWeather({
                        manualAlertSeverity:
                          e.target.value as ScoresAndWeatherConfig["weather"]["manualAlertSeverity"],
                      })
                    }
                    className="w-full rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-extrabold"
                  >
                    <option value="info">تنبيه عادي (أزرق)</option>
                    <option value="warning">تحذير جوي متوسط (برتقالي)</option>
                    <option value="urgent">تحذير طوارئ شديد (أحمر)</option>
                  </select>
                  <textarea
                    rows={2}
                    value={config.weather.manualAlertText}
                    onChange={(e) => updateWeather({ manualAlertText: e.target.value })}
                    className="w-full rounded-xl border border-amber-300 bg-white p-2.5 text-xs font-bold"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
