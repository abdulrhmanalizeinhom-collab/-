import React, { useEffect, useState } from 'react';
import type { BackdropPresetId } from '../utils/tactileFeedback';
import type { CustomWallpaperConfig } from '../utils/themesAndWallpapers';

interface AnimatedBackdropProps {
  preset: BackdropPresetId;
  isDark: boolean;
  customWallpaper?: CustomWallpaperConfig | null;
}

const STAR_POINTS: { x: string; y: string; size: number; delay: string }[] = [
  { x: '12%', y: '14%', size: 3.5, delay: '0s' },
  { x: '28%', y: '22%', size: 2.5, delay: '1.2s' },
  { x: '46%', y: '10%', size: 3.5, delay: '2.1s' },
  { x: '68%', y: '19%', size: 3, delay: '0.7s' },
  { x: '84%', y: '13%', size: 3.5, delay: '1.8s' },
  { x: '19%', y: '44%', size: 2.5, delay: '2.8s' },
  { x: '76%', y: '38%', size: 3, delay: '1.5s' },
  { x: '89%', y: '56%', size: 2.5, delay: '0.4s' },
  { x: '34%', y: '68%', size: 3, delay: '2.4s' },
  { x: '62%', y: '74%', size: 3.5, delay: '1.1s' },
  { x: '14%', y: '82%', size: 2.5, delay: '3.2s' },
  { x: '82%', y: '86%', size: 3, delay: '0.9s' },
];

export const AnimatedBackdrop: React.FC<AnimatedBackdropProps> = ({
  preset,
  isDark,
  customWallpaper,
}) => {
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  useEffect(() => {
    setWallpaperFailed(false);
  }, [customWallpaper?.url]);

  if (customWallpaper?.url && !wallpaperFailed) {
    const safeOpacity = Math.max(0.1, Math.min(0.88, Number(customWallpaper.overlayOpacity) || 0.42));
    const safeBlur = Math.max(0, Math.min(16, Number(customWallpaper.blurPx) || 0));

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#042E25]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,#0D5D4C_0%,#05352B_48%,#021D17_100%)]" />
        <img
          src={customWallpaper.url}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setWallpaperFailed(true)}
          style={safeBlur > 0 ? { filter: `blur(${safeBlur}px)`, transform: 'scale(1.06)' } : undefined}
          className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-500"
        />
        <div
          style={{
            backgroundColor: isDark
              ? `rgba(3, 20, 16, ${safeOpacity})`
              : `rgba(247, 243, 234, ${Math.min(0.88, safeOpacity + 0.08)})`,
          }}
          className="absolute inset-0 transition-colors duration-300"
        />
      </div>
    );
  }

  if (preset === 'calm_solid') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <div
          className={`absolute inset-0 ${
            isDark
              ? 'bg-[radial-gradient(ellipse_at_top,#0F3F32_0%,#06211A_55%,#03130F_100%)]'
              : 'bg-[radial-gradient(ellipse_at_top,#FBF5E6_0%,#EFE6CE_58%,#E2D6B8_100%)]'
          }`}
        />
        <div
          className={`absolute -top-24 -right-20 w-[420px] h-[420px] rounded-full blur-3xl ${
            isDark ? 'bg-[#D4AF5A]/12' : 'bg-[#D4AF5A]/22'
          }`}
        />
        <div
          className={`absolute -bottom-24 -left-20 w-[400px] h-[400px] rounded-full blur-3xl ${
            isDark ? 'bg-[#1EC987]/12' : 'bg-[#0B5D47]/14'
          }`}
        />
      </div>
    );
  }

  // Photographic/painterly atmospheric sanctuary backdrops
  if (preset === 'royal_emerald' || preset === 'duha_warmth' || preset === 'makkah_night') {
    const bgSrc =
      preset === 'duha_warmth'
        ? '/assets/backgrounds/golden_dawn.jpg'
        : preset === 'makkah_night'
        ? '/assets/backgrounds/makkah_starlight.jpg'
        : '/assets/backgrounds/emerald_sanctuary.jpg';

    const fallbackGradient =
      preset === 'duha_warmth'
        ? 'bg-[radial-gradient(circle_at_50%_30%,#E5BE6C_0%,#2A4A3E_58%,#0B241C_100%)]'
        : preset === 'makkah_night'
        ? 'bg-[radial-gradient(circle_at_30%_20%,#1A4568_0%,#092235_55%,#05121B_100%)]'
        : 'bg-[radial-gradient(circle_at_50%_42%,#0D5D4C_0%,#05352B_48%,#021D17_100%)]';

    const overlayClass =
      preset === 'duha_warmth'
        ? isDark
          ? 'bg-gradient-to-b from-[#171207]/58 via-[#071B15]/48 to-[#04140F]/68'
          : 'bg-gradient-to-b from-[#FAF3E2]/42 via-[#FAF3E2]/26 to-[#EADAB8]/42'
        : preset === 'makkah_night'
        ? isDark
          ? 'bg-gradient-to-b from-[#04101C]/26 via-[#03121E]/18 to-[#0A0F0E]/42'
          : 'bg-gradient-to-b from-[#E8F1F6]/44 via-[#EEF4F1]/28 to-[#EDE2C6]/42'
        : isDark
        ? 'bg-gradient-to-b from-[#03211B]/26 via-[#03211B]/18 to-[#021712]/38'
        : 'bg-gradient-to-b from-[#FAF5E8]/44 via-[#F5EFE0]/28 to-[#E6DEC8]/46';

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-[#042E25]"
      >
        <div className={`absolute inset-0 ${fallbackGradient}`} />
        <img
          src={bgSrc}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02] transition-opacity duration-500"
        />
        <div
          className={`alhamdulillah-orb-c absolute top-[46%] left-[50%] w-[360px] h-[360px] sm:w-[540px] sm:h-[540px] rounded-full blur-3xl ${
            preset === 'makkah_night'
              ? isDark
                ? 'bg-[#6DB6E5]/12'
                : 'bg-[#F0D699]/22'
              : isDark
              ? 'bg-[#E5C97B]/16'
              : 'bg-[#F3DF9E]/24'
          }`}
        />
        <div className={`absolute inset-0 ${overlayClass}`} />
        {preset === 'makkah_night' &&
          STAR_POINTS.slice(0, 8).map((star, idx) => (
            <span
              key={idx}
              style={{
                left: star.x,
                top: star.y,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
              }}
              className={`alhamdulillah-star-twinkle absolute rounded-full ${
                isDark ? 'bg-[#F7E3A8]' : 'bg-[#B78428]/55'
              }`}
            />
          ))}
      </div>
    );
  }

  const isSacredGeometry = preset === 'sacred_geometry';
  const showGeometry = true;
  const showStars = isSacredGeometry;
  const showDawnRays = !isSacredGeometry;

  const ambientWashClass = isSacredGeometry
    ? isDark
      ? 'bg-gradient-to-tr from-[#09291E] via-[#04120D] to-[#1F1A0C]'
      : 'bg-gradient-to-tr from-[#C4E4D5] via-[#E8F3EE] to-[#EDE0BE]'
    : isDark
    ? 'bg-gradient-to-br from-[#0A2E22] via-[#05150F] to-[#1D1A0B]'
    : 'bg-gradient-to-br from-[#C5E6D6] via-[#E8F4EE] to-[#EFE1BE]';

  const orbPrimaryClass = isDark ? 'bg-[#1EC987]/36' : 'bg-[#0B5D47]/26';
  const orbSecondaryClass = isDark ? 'bg-[#D4AD5C]/30' : 'bg-[#D3A64F]/36';
  const orbAccentClass = isSacredGeometry
    ? isDark
      ? 'bg-[#2AD693]/28'
      : 'bg-[#0B5D47]/22'
    : isDark
    ? 'bg-[#2AD693]/26'
    : 'bg-[#21A672]/24';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Rich Base Atmospheric Wash */}
      <div className={`absolute inset-0 transition-colors duration-700 ${ambientWashClass}`} />

      {/* Subtle Arched Mehrab Ambient Canopy */}
      <div
        className={`absolute inset-x-0 top-0 h-[55vh] ${
          isDark
            ? 'bg-[radial-gradient(ellipse_at_50%_0%,rgba(42,214,147,0.18),transparent_72%)]'
            : 'bg-[radial-gradient(ellipse_at_50%_0%,rgba(11,93,71,0.16),transparent_72%)]'
        }`}
      />

      {/* Top-right luminous emerald/aurora orb */}
      <div
        className={`alhamdulillah-orb-a absolute -top-28 -right-24 w-[440px] h-[440px] sm:w-[640px] sm:h-[640px] rounded-full blur-3xl ${orbPrimaryClass}`}
      />

      {/* Bottom-left warm golden halo */}
      <div
        className={`alhamdulillah-orb-b absolute -bottom-32 -left-24 w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full blur-3xl ${orbSecondaryClass}`}
      />

      {/* Center soft breathing luminescence */}
      <div
        className={`alhamdulillah-orb-c absolute top-[42%] left-[48%] w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] rounded-full blur-3xl ${orbAccentClass}`}
      />

      {/* Gentle diagonal sunlit/dawn rays */}
      {showDawnRays && (
        <div
          className={`alhamdulillah-beam-sway absolute -top-32 left-[18%] w-[260px] sm:w-[440px] h-[140%] blur-2xl ${
            isDark
              ? 'bg-gradient-to-b from-[#E3BF73]/18 via-[#2AD693]/10 to-transparent'
              : 'bg-gradient-to-b from-[#D7A74C]/30 via-[#0B5D47]/12 to-transparent'
          }`}
        />
      )}

      {/* Celestial Crescent & Twinkling Starlight for Makkah Night & Geometry */}
      {showStars && (
        <div className="absolute inset-0">
          {STAR_POINTS.map((star, idx) => (
            <span
              key={idx}
              style={{
                left: star.x,
                top: star.y,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
              }}
              className={`alhamdulillah-star-twinkle absolute rounded-full ${
                isDark ? 'bg-[#F0D699]' : 'bg-[#9E6E1C]/75'
              }`}
            />
          ))}
        </div>
      )}

      {/* Slowly Rotating Sacred Islamic Rosette Medallion */}
      {showGeometry && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] sm:w-[780px] sm:h-[780px]">
          <svg
            viewBox="0 0 400 400"
            className={`alhamdulillah-geo-spin w-full h-full ${
              preset === 'sacred_geometry'
                ? isDark
                  ? 'opacity-[0.14]'
                  : 'opacity-[0.12]'
                : isDark
                ? 'opacity-[0.09]'
                : 'opacity-[0.085]'
            }`}
          >
            <g
              fill="none"
              stroke={isDark ? '#2AD693' : '#0B5D47'}
              strokeWidth="1.15"
            >
              <circle cx="200" cy="200" r="182" strokeDasharray="6 6" />
              <circle cx="200" cy="200" r="142" stroke={isDark ? '#E3BF73' : '#B78428'} strokeWidth="1.1" />
              <rect x="95" y="95" width="210" height="210" />
              <rect x="95" y="95" width="210" height="210" transform="rotate(45 200 200)" />
              <rect x="122" y="122" width="156" height="156" transform="rotate(22.5 200 200)" stroke={isDark ? '#E3BF73' : '#B78428'} />
              <rect x="122" y="122" width="156" height="156" transform="rotate(67.5 200 200)" stroke={isDark ? '#E3BF73' : '#B78428'} />
              <circle cx="200" cy="200" r="56" />
            </g>
          </svg>
        </div>
      )}

      {/* Crisp Islamic Geometric Octagonal Lattice */}
      {showGeometry && (
        <svg
          className={`absolute inset-0 w-full h-full ${
            preset === 'sacred_geometry'
              ? isDark
                ? 'opacity-[0.09]'
                : 'opacity-[0.075]'
              : isDark
              ? 'opacity-[0.055]'
              : 'opacity-[0.05]'
          }`}
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="islamic-octagram"
              width="96"
              height="96"
              patternUnits="userSpaceOnUse"
            >
              <g
                fill="none"
                stroke={isDark ? '#2AD693' : '#0B5D47'}
                strokeWidth="0.95"
              >
                <rect x="20" y="20" width="56" height="56" />
                <rect
                  x="20"
                  y="20"
                  width="56"
                  height="56"
                  transform="rotate(45 48 48)"
                />
                <circle cx="48" cy="48" r="14" stroke={isDark ? '#E3BF73' : '#B78428'} strokeWidth="0.85" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islamic-octagram)" />
        </svg>
      )}
    </div>
  );
};
