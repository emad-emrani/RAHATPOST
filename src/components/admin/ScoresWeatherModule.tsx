import {
  AlertTriangle,
  CalendarDays,
  CloudSun,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { useState } from "react";
import { SectionCard, ToggleSwitch } from "./AdminPrimitives";
import type { LiveMatchCardItem, ScoresAndWeatherConfig } from "./types";

export function ScoresWeatherModule({
  config,
  onChange,
}: {
  config: ScoresAndWeatherConfig;
  onChange: (next: ScoresAndWeatherConfig) => void;
}) {
  const [newHome, setNewHome] = useState("");
  const [newAway, setNewAway] = useState("");
  const [newLeague, setNewLeague] = useState("الدوري الممتاز");

  const updateMatches = (patch: Partial<ScoresAndWeatherConfig["matches"]>) => {
    onChange({
      ...config,
      matches: { ...config.matches, ...patch },
    });
  };

  const updateWeather = (patch: Partial<ScoresAndWeatherConfig["weather"]>) => {
    onChange({
      ...config,
      weather: { ...config.weather, ...patch },
    });
  };

  const addCustomMatch = () => {
    if (!newHome.trim() || !newAway.trim()) return;
    const item: LiveMatchCardItem = {
      id: `match-${Date.now()}`,
      league: newLeague.trim() || "مباراة اليوم",
      homeTeam: newHome.trim(),
      awayTeam: newAway.trim(),
      homeScore: 0,
      awayScore: 0,
      minuteOrTime: "20:30",
      status: "live",
    };
    updateMatches({ featuredMatches: [item, ...config.matches.featuredMatches] });
    setNewHome("");
    setNewAway("");
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* 1. Live Match Scores & 7-Day Full Week Expansion Controls */}
      <SectionCard
        title="إدارة بطاقات نتائج المباريات المباشرة"
        subtitle="التحكم بأنيميشن الأهداف الحية وزر توسعة جدول مباريات الأسبوع الكامل (7 أيام)"
        icon={<Trophy className="size-5" />}
        className="xl:col-span-7"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <ToggleSwitch
              checked={config.matches.showOnHome}
              onChange={(next) => updateMatches({ showOnHome: next, enabled: next })}
              label="عرض بطاقات المباريات بالرئيسية"
              description="إظهار نتائج اليوم والبث المباشر"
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
                  label="تفعيل زر توسعة جدول مباريات الأسبوع الكامل (7 أيام)"
                  description="يتيح للزائر استعراض مباريات الأمس واليوم و5 أيام قادمة بتبويبات سريعة"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Live Match Cards Quick Scoreboard Editor */}
        <div className="mt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h4 className="text-xs font-black text-[#0F172A]">
              المباريات المبرزة حالياً (تعديل فوري للنتيجة والحالة):
            </h4>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <Sparkles className="size-3.5" /> متزامن مع ESPN Live
            </span>
          </div>

          <div className="space-y-2.5">
            {config.matches.featuredMatches.map((m) => (
              <div
                key={m.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3 ${
                  m.status === "live" && config.matches.livePulseAnimation
                    ? "border-[#FACC15] bg-[#FEF9C3]/20"
                    : "border-slate-200 bg-white"
                }`}
              >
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
                              x.id === m.id ? { ...x, homeScore: Number(e.target.value) || 0 } : x,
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
                              x.id === m.id ? { ...x, awayScore: Number(e.target.value) || 0 } : x,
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
                        featuredMatches: config.matches.featuredMatches.filter((x) => x.id !== m.id),
                      })
                    }
                    className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Custom Local/Featured Match (e.g., شباب رهط) */}
          <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:grid-cols-12">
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
            <input
              type="text"
              value={newLeague}
              onChange={(e) => setNewLeague(e.target.value)}
              placeholder="البطولة"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold sm:col-span-2"
            />
            <button
              type="button"
              onClick={addCustomMatch}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-black text-[#0F172A] sm:col-span-2"
            >
              <Plus className="size-3.5" />
              <span>إضافة</span>
            </button>
          </div>
        </div>
      </SectionCard>

      {/* 2. Rahat Weather Widget Settings */}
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
                dir="ltr"
                disabled={config.weather.autoApiSync}
                value={config.weather.currentTempC}
                onChange={(e) => updateWeather({ currentTempC: Number(e.target.value) || 20 })}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-right font-mono text-sm font-black disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
                دورة التحديث (بالدقائق)
              </label>
              <div className="relative">
                <RefreshCw className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  value={config.weather.apiIntervalMinutes}
                  onChange={(e) =>
                    updateWeather({ apiIntervalMinutes: Number(e.target.value) || 15 })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pr-8 pl-3 text-xs font-extrabold"
                >
                  <option value={10}>كل 10 دقائق</option>
                  <option value={15}>كل 15 دقيقة</option>
                  <option value={30}>كل 30 دقيقة</option>
                  <option value={60}>كل ساعة</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-[#0F172A]">
              وصف حالة الجو الظاهر للزوار
            </label>
            <input
              type="text"
              value={config.weather.conditionLabel}
              onChange={(e) => updateWeather({ conditionLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold"
            />
          </div>

          {/* Manual Weather Alert Override */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4.5 text-amber-600" />
              <div className="flex-1">
                <ToggleSwitch
                  checked={config.weather.manualAlertActive}
                  onChange={(next) => updateWeather({ manualAlertActive: next })}
                  label="تفعيل تنبيه جوي يدوي طارئ"
                  description="يظهر كشريط تحذير للسيول أو الغبار أو موجات الحر في النقب"
                  size="sm"
                />
              </div>
            </div>

            {config.weather.manualAlertActive ? (
              <div className="mt-3 space-y-2.5">
                <select
                  value={config.weather.manualAlertSeverity}
                  onChange={(e) =>
                    updateWeather({
                      manualAlertSeverity: e.target.value as "info" | "warning" | "urgent",
                    })
                  }
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-extrabold"
                >
                  <option value="info">تنبيه اعتيادي (أزرق)</option>
                  <option value="warning">تحذير جوي متوسط (أصفر)</option>
                  <option value="urgent">تحذير طارئ للسيول/العواصف (أحمر)</option>
                </select>
                <textarea
                  rows={2}
                  value={config.weather.manualAlertText}
                  onChange={(e) => updateWeather({ manualAlertText: e.target.value })}
                  placeholder="اكتب نص التنبيه الجوي لأهالي رهط والنقب..."
                  className="w-full rounded-xl border border-amber-200 bg-white p-2.5 text-xs font-bold text-[#0F172A]"
                />
              </div>
            ) : null}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
