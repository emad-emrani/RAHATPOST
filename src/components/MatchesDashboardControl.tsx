import React, { useState, useEffect } from 'react';
import {
  formatJerusalemDateKey,
  getTeamInitials,
  loadCustomRahatMatches,
  saveCustomRahatMatches,
  subscribeCustomMatches,
  type MatchStatusType,
  type RahatMatch,
} from '../data/rahatMatchesService';
import { LiveMatchKeyframes, MatchSquareCard } from './MatchSquareCard';

export const MatchesDashboardControl: React.FC = () => {
  const [customMatches, setCustomMatches] = useState<RahatMatch[]>(() =>
    loadCustomRahatMatches()
  );
  const [homeName, setHomeName] = useState('هبوعيل رهط');
  const [awayName, setAwayName] = useState('شباب النقب');
  const [leagueShort, setLeagueShort] = useState('مباريات رهط والنقب');
  const [status, setStatus] = useState<MatchStatusType>('live');
  const [liveMinute, setLiveMinute] = useState('65');
  const [homeScore, setHomeScore] = useState(2);
  const [awayScore, setAwayScore] = useState(1);
  const [kickoffTime, setKickoffTime] = useState('20:00');
  const [channel, setChannel] = useState('بث رهط بوست');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    return subscribeCustomMatches(() => {
      setCustomMatches(loadCustomRahatMatches());
    });
  }, []);

  const previewMatch: RahatMatch = {
    id: 'preview-admin',
    leagueSlug: 'isr.1',
    leagueName: leagueShort,
    leagueShort,
    leagueIcon: '⚽',
    status,
    liveMinute,
    progressPercent:
      status === 'live'
        ? Math.min(
            98,
            Math.max(8, Math.round(((parseInt(liveMinute, 10) || 45) / 90) * 100))
          )
        : status === 'ht'
        ? 50
        : status === 'ft'
        ? 100
        : 0,
    kickoffTime,
    dateLabel: 'اليوم',
    dateKey: formatJerusalemDateKey(0),
    isoDate: new Date().toISOString(),
    homeName,
    homeShort: getTeamInitials(homeName),
    homeLogo: '',
    homeScore,
    homeYellowCards: 0,
    homeRedCards: 0,
    awayName,
    awayShort: getTeamInitials(awayName),
    awayLogo: '',
    awayScore,
    awayYellowCards: 0,
    awayRedCards: 0,
    channel,
    venue: 'الملعب البلدي رهط',
    events: [],
    isPinnedOnHome: true,
    isCustomLocal: true,
  };

  const handleAddMatch = () => {
    const created: RahatMatch = {
      ...previewMatch,
      id: `local-${Date.now()}`,
    };
    const next = [created, ...customMatches];
    setCustomMatches(next);
    saveCustomRahatMatches(next);
    setNotice('تمت إضافة المباراة وتثبيتها في الواجهة وصفحة المباريات');
    window.setTimeout(() => setNotice(''), 2500);
  };

  const handleDelete = (id: string) => {
    const next = customMatches.filter((m) => m.id !== id);
    setCustomMatches(next);
    saveCustomRahatMatches(next);
  };

  return (
    <React.Fragment>
      <LiveMatchKeyframes />
      <div
        dir="rtl"
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#ECC94B] text-slate-950 flex items-center justify-center text-lg font-black">
              🏆
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                إدارة مربعات المباريات المحلية والمباشرة (رهط والنقب)
              </h3>
              <p className="text-xs text-slate-500">
                أضف مباريات فرق رهط والنقب أو ثبّت مباراة جارية مع أنيميشن المباشر في الواجهة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddMatch}
            className="px-4 py-2 rounded-xl bg-[#ECC94B] hover:bg-[#EAB308] text-slate-950 text-xs font-black transition"
          >
            + نشر مربع المباراة
          </button>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-extrabold">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          <div className="space-y-2">
            <span className="block text-xs font-extrabold text-slate-500">
              معاينة حية لمربع المباراة والأنيميشن:
            </span>
            <MatchSquareCard match={previewMatch} />
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold mb-1">الفريق الأول</label>
              <input
                type="text"
                value={homeName}
                onChange={(e) => setHomeName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">الفريق الثاني</label>
              <input
                type="text"
                value={awayName}
                onChange={(e) => setAwayName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">حالة المباراة والأنيميشن</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MatchStatusType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-extrabold"
              >
                <option value="live">🔴 جارية الآن (تفعيل أنيميشن المباشر)</option>
                <option value="ht">⏸️ استراحة الشوطين</option>
                <option value="upcoming">🕒 لم تبدأ بعد</option>
                <option value="ft">✅ انتهت المباراة</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">
                {status === 'live' ? 'الدقيقة الحالية' : 'وقت الانطلاق'}
              </label>
              <input
                type="text"
                value={status === 'live' ? liveMinute : kickoffTime}
                onChange={(e) =>
                  status === 'live'
                    ? setLiveMinute(e.target.value)
                    : setKickoffTime(e.target.value)
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">النتيجة (أول : ثاني)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={homeScore}
                  onChange={(e) => setHomeScore(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-black text-center"
                />
                <span className="font-black">:</span>
                <input
                  type="number"
                  min={0}
                  value={awayScore}
                  onChange={(e) => setAwayScore(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-black text-center"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold mb-1">اسم البطولة / القناة</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={leagueShort}
                  onChange={(e) => setLeagueShort(e.target.value)}
                  placeholder="البطولة"
                  className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-bold"
                />
                <input
                  type="text"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  placeholder="القناة"
                  className="w-1/2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {customMatches.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <span className="block text-xs font-extrabold text-slate-500">
              المباريات المحلية المثبتة ({customMatches.length}):
            </span>
            <div className="flex flex-wrap gap-2">
              {customMatches.map((cm) => (
                <div
                  key={cm.id}
                  className="inline-flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl text-xs font-bold"
                >
                  <span>
                    {cm.homeName} ({cm.homeScore} - {cm.awayScore}) {cm.awayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(cm.id)}
                    className="text-rose-600 font-black hover:underline"
                  >
                    حذف ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </React.Fragment>
  );
};

export default MatchesDashboardControl;
