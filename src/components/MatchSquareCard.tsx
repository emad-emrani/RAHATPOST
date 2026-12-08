import React, { useState } from 'react';
import type { RahatMatch } from '../data/rahatMatchesService';

export const LiveMatchKeyframes: React.FC = () => (
  <React.Fragment>
    <style>{`
      @keyframes rpLiveBorderGlow {
        0%, 100% {
          box-shadow: 0 0 0 1.5px rgba(236, 201, 75, 0.65), 0 8px 20px -6px rgba(236, 201, 75, 0.35);
          border-color: #ECC94B;
        }
        50% {
          box-shadow: 0 0 0 2.5px rgba(30, 41, 59, 0.55), 0 10px 24px -4px rgba(236, 201, 75, 0.55);
          border-color: #F59E0B;
        }
      }
      @keyframes rpLiveRibbonSlide {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }
      @keyframes rpEqBounce1 {
        0%, 100% { transform: scaleY(0.35); }
        50% { transform: scaleY(1); }
      }
      @keyframes rpEqBounce2 {
        0%, 100% { transform: scaleY(0.95); }
        50% { transform: scaleY(0.3); }
      }
      @keyframes rpEqBounce3 {
        0%, 100% { transform: scaleY(0.5); }
        40% { transform: scaleY(1); }
        80% { transform: scaleY(0.35); }
      }
      @keyframes rpBlinkTick {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }
      @keyframes rpPitchShimmer {
        0% { transform: translateX(100%); }
        100% { transform: translateX(-220%); }
      }
      @keyframes rpScoreBreath {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.04); }
      }
      .rp-live-card {
        animation: rpLiveBorderGlow 2.4s ease-in-out infinite;
      }
      .rp-live-ribbon {
        background: linear-gradient(90deg, #1E293B, #ECC94B, #FACC15, #ECC94B, #1E293B);
        background-size: 200% 100%;
        animation: rpLiveRibbonSlide 3.2s linear infinite;
      }
      .rp-eq-bar-1 { animation: rpEqBounce1 0.85s ease-in-out infinite; transform-origin: bottom; }
      .rp-eq-bar-2 { animation: rpEqBounce2 0.70s ease-in-out infinite; transform-origin: bottom; }
      .rp-eq-bar-3 { animation: rpEqBounce3 0.95s ease-in-out infinite; transform-origin: bottom; }
      .rp-blink-tick { animation: rpBlinkTick 1s steps(1) infinite; }
      .rp-pitch-shimmer { animation: rpPitchShimmer 2.1s ease-in-out infinite; }
      .rp-score-breath { animation: rpScoreBreath 2.4s ease-in-out infinite; }
    `}</style>
  </React.Fragment>
);

export interface TeamCrestSquareProps {
  name: string;
  shortText: string;
  logoUrl: string;
  isLive?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const TeamCrestSquare: React.FC<TeamCrestSquareProps> = ({
  name,
  shortText,
  logoUrl,
  isLive = false,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl'
      : size === 'sm'
      ? 'w-11 h-11 sm:w-12 sm:h-12 rounded-xl'
      : 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl';

  const showImg = Boolean(logoUrl) && !imgFailed;

  return (
    <React.Fragment>
      <div
        className={`relative ${dims} flex items-center justify-center overflow-hidden shrink-0 transition-transform duration-200 group-hover:scale-105 ${
          showImg
            ? 'bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 p-1.5 shadow-2xs'
            : 'bg-[#FEF3C7] dark:bg-amber-950/70 border border-[#ECC94B] text-slate-900 dark:text-[#ECC94B] shadow-2xs'
        } ${isLive ? 'ring-2 ring-[#ECC94B]' : ''}`}
      >
        {showImg ? (
          <img
            src={logoUrl}
            alt={name}
            loading="lazy"
            className="w-full h-full object-contain"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span
            className={`font-black select-none tracking-tight ${
              size === 'lg' ? 'text-xl' : 'text-sm sm:text-base'
            }`}
          >
            {shortText}
          </span>
        )}
      </div>
    </React.Fragment>
  );
};

export interface MatchSquareCardProps {
  match: RahatMatch;
  isSelected?: boolean;
  compact?: boolean;
  onSelect?: (match: RahatMatch) => void;
}

export const MatchSquareCard: React.FC<MatchSquareCardProps> = ({
  match,
  isSelected = false,
  compact = false,
  onSelect,
}) => {
  const isLive = match.status === 'live';
  const isHT = match.status === 'ht';
  const isActiveLive = isLive || isHT;
  const isFT = match.status === 'ft';

  const totalCards =
    match.homeYellowCards +
    match.awayYellowCards +
    match.homeRedCards +
    match.awayRedCards;

  return (
    <React.Fragment>
      <button
        type="button"
        dir="rtl"
        onClick={() => onSelect && onSelect(match)}
        className={`group relative w-full text-right rounded-2xl transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between overflow-hidden ${
          compact ? 'p-3 min-h-[168px]' : 'p-3.5 sm:p-4 min-h-[188px]'
        } ${
          isActiveLive
            ? 'rp-live-card bg-gradient-to-b from-[#FEFCE8] via-white to-[#FEF9C3]/60 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/25 border-2'
            : isSelected
            ? 'bg-white dark:bg-slate-900 border-2 border-[#ECC94B] ring-2 ring-[#ECC94B]/30 shadow-md'
            : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 hover:border-[#ECC94B] hover:shadow-md shadow-2xs'
        }`}
      >
        {/* Top Animated Yellow & Dark Live Ribbon */}
        {isActiveLive && (
          <span className="rp-live-ribbon absolute top-0 inset-x-0 h-1.5" />
        )}

        {/* 1. Top Header: League Pill & Live/Status Badge */}
        <div className="w-full flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg truncate max-w-[56%]">
            <span>{match.leagueIcon}</span>
            <span className="truncate">{match.leagueShort}</span>
          </span>

          {isLive ? (
            <span className="inline-flex items-center gap-1.5 bg-[#ECC94B] text-slate-950 border border-amber-500/40 text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full shadow-2xs shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-950" />
              </span>
              <span>مباشر</span>
              {match.liveMinute && match.liveMinute !== 'مباشر' && (
                <span className="tabular-nums font-black">
                  {match.liveMinute}
                  <span className="rp-blink-tick">&apos;</span>
                </span>
              )}
              <span className="inline-flex items-end gap-[1.5px] h-2.5 ml-0.5">
                <span className="w-[2px] h-full bg-slate-950 rounded-full rp-eq-bar-1" />
                <span className="w-[2px] h-full bg-slate-950 rounded-full rp-eq-bar-2" />
                <span className="w-[2px] h-full bg-slate-950 rounded-full rp-eq-bar-3" />
              </span>
            </span>
          ) : isHT ? (
            <span className="inline-flex items-center gap-1 bg-[#ECC94B] text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse shrink-0">
              استراحة • HT
            </span>
          ) : isFT ? (
            <span className="inline-flex items-center bg-slate-200/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0">
              انتهت
            </span>
          ) : (
            <span className="inline-flex items-center bg-[#FEF3C7] dark:bg-amber-950/60 text-slate-900 dark:text-[#ECC94B] border border-[#ECC94B]/60 text-[10px] sm:text-[11px] font-black tabular-nums px-2 py-0.5 rounded-lg shrink-0">
              {match.kickoffTime}
            </span>
          )}
        </div>

        {/* 2. Center Square Focus: Dual Team Logos + Score/Time */}
        <div className="w-full grid grid-cols-3 items-center gap-1.5 my-2.5">
          <div className="flex flex-col items-center text-center min-w-0">
            <TeamCrestSquare
              name={match.homeName}
              shortText={match.homeShort}
              logoUrl={match.homeLogo}
              isLive={isActiveLive}
              size={compact ? 'sm' : 'md'}
            />
            <span className="mt-1.5 text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white leading-tight line-clamp-2 w-full">
              {match.homeName}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center text-center">
            {isActiveLive ? (
              <div className="rp-score-breath px-2.5 py-1.5 rounded-xl bg-[#1E293B] text-[#ECC94B] shadow-sm border border-[#ECC94B] flex items-center gap-1.5 font-black text-base sm:text-lg tabular-nums leading-none">
                <span>{match.homeScore}</span>
                <span className="text-white animate-pulse">:</span>
                <span>{match.awayScore}</span>
              </div>
            ) : isFT ? (
              <div className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white flex items-center gap-1.5 font-black text-base sm:text-lg tabular-nums leading-none">
                <span>{match.homeScore}</span>
                <span className="text-slate-400">-</span>
                <span>{match.awayScore}</span>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <span className="w-8 h-8 rounded-xl bg-[#ECC94B] text-slate-950 text-[10px] font-black flex items-center justify-center shadow-2xs">
                  VS
                </span>
                <span className="mt-1 text-[11px] font-black tabular-nums text-slate-600 dark:text-slate-300">
                  {match.kickoffTime}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-center text-center min-w-0">
            <TeamCrestSquare
              name={match.awayName}
              shortText={match.awayShort}
              logoUrl={match.awayLogo}
              isLive={isActiveLive}
              size={compact ? 'sm' : 'md'}
            />
            <span className="mt-1.5 text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white leading-tight line-clamp-2 w-full">
              {match.awayName}
            </span>
          </div>
        </div>

        {/* 3. Bottom Strip: Animated Yellow/Dark Pitch Progress Bar OR Channel & Cards */}
        {isActiveLive ? (
          <div className="w-full space-y-1.5 pt-1.5 border-t border-[#FDE68A] dark:border-slate-800">
            <div className="relative w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="relative h-full rounded-full bg-gradient-to-l from-[#1E293B] via-[#ECC94B] to-[#F59E0B] transition-all duration-500 overflow-hidden"
                style={{ width: `${match.progressPercent}%` }}
              >
                <span className="rp-pitch-shimmer absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/90 to-transparent" />
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-300">
              <span className="text-slate-950 dark:text-[#ECC94B] font-black flex items-center gap-1">
                <span>⚽ جارية الآن</span>
              </span>
              {match.channel && (
                <span className="bg-[#FEF3C7] dark:bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-extrabold text-slate-900 dark:text-[#ECC94B] truncate max-w-[7rem]">
                  {match.channel} 📡
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            <span className="truncate">{match.dateLabel || 'بتوقيت رهط'}</span>

            <div className="flex items-center gap-1.5 shrink-0">
              {totalCards > 0 && (
                <span className="inline-flex items-center gap-0.5 bg-[#FEF3C7] dark:bg-amber-950/50 text-slate-900 dark:text-amber-300 px-1.5 py-0.5 rounded font-extrabold">
                  <span className="inline-block w-2 h-2.5 rounded-[2px] bg-[#ECC94B]" />
                  <span>{match.homeYellowCards + match.awayYellowCards}</span>
                </span>
              )}
              {match.channel && (
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded font-extrabold truncate max-w-[5.8rem]">
                  {match.channel} 📡
                </span>
              )}
            </div>
          </div>
        )}
      </button>
    </React.Fragment>
  );
};

export default MatchSquareCard;
