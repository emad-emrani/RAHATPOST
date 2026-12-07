import React, { useMemo } from 'react';

export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'storm';
export type DayPeriod = 'morning' | 'noon' | 'sunset' | 'night';

export interface WeatherPrayerProps {
  temp: number;
  conditionText: string;
  condition?: WeatherCondition;
  prayerName: string;
  prayerTime: string;
  remainingText: string;
  sunriseHour?: number;
  sunsetHour?: number;
}

export const WeatherPrayerBar: React.FC<WeatherPrayerProps> = ({
  temp,
  conditionText,
  condition = 'cloudy',
  prayerName,
  prayerTime,
  remainingText,
  sunriseHour = 6.5,
  sunsetHour = 16.75,
}) => {
  const period: DayPeriod = useMemo(() => {
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    if (currentHour >= sunriseHour - 0.5 && currentHour < sunriseHour + 2) return 'morning';
    if (currentHour >= sunsetHour - 0.75 && currentHour <= sunsetHour + 0.5) return 'sunset';
    if (currentHour > sunsetHour + 0.5 || currentHour < sunriseHour - 0.5) return 'night';
    return 'noon';
  }, [sunriseHour, sunsetHour]);

  const themeStyles: Record<DayPeriod, string> = {
    morning: 'linear-gradient(135deg, #FFEFBA 0%, #FFFFFF 50%, #E0F7FA 100%)',
    noon: 'linear-gradient(135deg, #EBF8FF 0%, #FFFFFF 100%)',
    sunset: 'linear-gradient(135deg, #FF9A9E 0%, #FECFEF 55%, #F6D365 100%)',
    night: 'linear-gradient(135deg, #0F2027 0%, #203A43 50%, #2C5364 100%)',
  };

  const isDark = period === 'night';

  return (
    <div dir="rtl" className="rp-status-row">
      <div
        className={`rp-pill ${isDark ? 'rp-dark' : 'rp-light'}`}
        style={{ background: themeStyles[period] }}
      >
        <div className="rp-anim-bg">
          {period === 'night' && <span className="rp-stars" />}
          {condition === 'rain' && <span className="rp-rain-layer" />}
        </div>

        <div className="rp-weather-icon">
          {period === 'night' ? (
            <svg viewBox="0 0 32 32" className="rp-svg" aria-hidden="true">
              <path
                className="rp-moon-pulse"
                fill="#F6E05E"
                d="M21.8 19.6c-4.5 0-8.2-3.7-8.2-8.2 0-1.9.6-3.6 1.7-5-4.3.7-7.6 4.4-7.6 8.9 0 5 4 9 9 9 3.8 0 7.1-2.4 8.4-5.8-1 .7-2.1 1.1-3.3 1.1z"
              />
              {condition !== 'clear' && (
                <path
                  className="rp-cloud-drift"
                  fill="rgba(255,255,255,0.85)"
                  d="M23.5 23H11.2c-2.3 0-4.2-1.9-4.2-4.2 0-2.1 1.5-3.8 3.5-4.1.8-2.4 3.1-4.2 5.8-4.2 3.4 0 6.1 2.7 6.1 6.1 0 .2 0 .4-.1.6 1.7.4 3 1.9 3 3.7 0 1.2-.8 2.1-1.8 2.1z"
                />
              )}
            </svg>
          ) : (
            <svg viewBox="0 0 32 32" className="rp-svg" aria-hidden="true">
              <circle
                cx="14"
                cy={period === 'sunset' ? '19' : '13'}
                r="5.5"
                fill={period === 'sunset' ? '#ED8936' : '#ECC94B'}
                className={period === 'sunset' ? 'rp-sunset-sink' : 'rp-sun-pulse'}
              />
              {condition !== 'clear' && (
                <path
                  className="rp-cloud-drift"
                  fill={isDark ? '#CBD5E0' : '#A0AEC0'}
                  d="M24 23.5H11c-2.5 0-4.5-2-4.5-4.5 0-2.2 1.6-4.1 3.8-4.4.9-2.6 3.3-4.4 6.2-4.4 3.6 0 6.5 2.9 6.5 6.5 1.8.4 3.2 2 3.2 3.9 0 1.6-1 2.9-2.2 2.9z"
                />
              )}
            </svg>
          )}
        </div>

        <span className="rp-text-bold">{temp}°</span>
        <span className="rp-text-sub">{conditionText}</span>
      </div>

      <div
        className={`rp-pill rp-pill-prayer ${isDark ? 'rp-dark' : 'rp-light'}`}
        style={{ background: themeStyles[period] }}
      >
        <span className="rp-crescent-icon">
          {period === 'sunset' ? '🌅' : isDark ? '🌙' : '🕌'}
        </span>
        <span className="rp-text-bold">
          {prayerName} {prayerTime}
        </span>
        <span className="rp-countdown-badge">{remainingText}</span>
      </div>

      <style>{`
        .rp-status-row {
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: space-between;
          padding: 6px 12px;
          width: 100%;
          box-sizing: border-box;
        }
        .rp-pill {
          position: relative;
          overflow: hidden;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 999px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
          border: 1px solid rgba(0, 0, 0, 0.06);
          transition: background 0.6s ease, color 0.4s ease;
          -webkit-backface-visibility: hidden;
          transform: translateZ(0);
        }
        .rp-pill-prayer {
          flex: 1;
          justify-content: center;
        }
        .rp-light { color: #1A202C; }
        .rp-dark {
          color: #F7FAFC;
          border-color: rgba(255, 255, 255, 0.14);
        }
        .rp-svg { width: 26px; height: 26px; display: block; }
        .rp-text-bold { font-weight: 700; font-size: 0.92rem; z-index: 1; }
        .rp-text-sub { font-size: 0.85rem; opacity: 0.85; z-index: 1; }
        .rp-countdown-badge {
          font-size: 0.78rem;
          padding: 2px 8px;
          border-radius: 999px;
          background: rgba(214, 158, 46, 0.18);
          color: inherit;
          font-weight: 600;
          z-index: 1;
        }
        .rp-cloud-drift { animation: rpCloudDrift 4.5s ease-in-out infinite alternate; }
        .rp-moon-pulse, .rp-sun-pulse {
          animation: rpPulse 3.5s ease-in-out infinite alternate;
          transform-origin: center;
        }
        .rp-sunset-sink { animation: rpSunsetSink 4s ease-in-out infinite alternate; }
        .rp-stars {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(1.5px 1.5px at 20% 35%, #fff, transparent),
                            radial-gradient(1px 1px at 70% 25%, #FEFCBF, transparent),
                            radial-gradient(1.5px 1.5px at 85% 65%, #fff, transparent);
          animation: rpTwinkle 3s ease-in-out infinite alternate;
          pointer-events: none;
        }
        .rp-rain-layer {
          position: absolute;
          inset: -10px 0 0 0;
          background-image: linear-gradient(to bottom, rgba(99,179,237,0) 0%, rgba(99,179,237,0.55) 100%);
          background-size: 2px 10px;
          animation: rpRainDrop 0.7s linear infinite;
          opacity: 0.45;
          pointer-events: none;
        }
        @keyframes rpCloudDrift {
          0% { transform: translateX(-2px); }
          100% { transform: translateX(2.5px); }
        }
        @keyframes rpPulse {
          0% { opacity: 0.85; transform: scale(0.96); }
          100% { opacity: 1; transform: scale(1.04); }
        }
        @keyframes rpSunsetSink {
          0% { transform: translateY(-1.5px); fill: #F6AD55; }
          100% { transform: translateY(2px); fill: #DD6B20; }
        }
        @keyframes rpTwinkle {
          0% { opacity: 0.35; }
          100% { opacity: 0.95; }
        }
        @keyframes rpRainDrop {
          0% { transform: translateY(-6px); }
          100% { transform: translateY(6px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .rp-cloud-drift, .rp-moon-pulse, .rp-sun-pulse, .rp-sunset-sink, .rp-stars, .rp-rain-layer {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
};

export default WeatherPrayerBar;
