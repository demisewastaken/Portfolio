import { useEffect, useId, useState } from 'react';
interface WallpaperProps {
  wallpaperChoice: WallpaperChoice;
  wallpaperDim?: number;
}

import { portfolio, resolveAssetUrl } from '../data/portfolio';
import type { WallpaperChoice } from '../types/settings';

function LightFallbackWallpaper() {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      className="h-full w-full"
      style={{
        background:
          'linear-gradient(155deg, #d7e9fc 0%, #e7eefb 34%, #cfe2fb 68%, #dfe4fb 100%)',
      }}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-wave-a`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6eb6ff" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#a9c8ff" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.62" />
          </linearGradient>
          <linearGradient id={`${uid}-wave-b`} x1="15%" y1="85%" x2="90%" y2="15%">
            <stop offset="0%" stopColor="#9ecbff" stopOpacity="0.46" />
            <stop offset="45%" stopColor="#c9d2ff" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.25" />
          </linearGradient>
          <filter id={`${uid}-blur`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        <path
          d="M-120,620 C160,380 460,720 790,420 C1080,155 1300,310 1580,110 L1580,960 L-120,960 Z"
          fill={`url(#${uid}-wave-a)`}
          filter={`url(#${uid}-blur)`}
        />
        <path
          d="M-140,210 C190,455 480,110 810,360 C1105,585 1320,305 1560,445 L1560,675 C1295,545 1065,755 755,545 C425,325 145,600 -140,405 Z"
          fill={`url(#${uid}-wave-b)`}
          filter={`url(#${uid}-blur)`}
        />
      </svg>
    </div>
  );
}

function DarkFallbackWallpaper() {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      className="h-full w-full"
      style={{
        background:
          'radial-gradient(110% 80% at 50% 18%, #101c34 0%, #09101f 48%, #060911 100%)',
      }}
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={`${uid}-deep`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.92" />
            <stop offset="45%" stopColor="#1e3158" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#060911" stopOpacity="0.1" />
          </linearGradient>
          <filter id={`${uid}-blur`} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        <path
          d="M-120,640 C140,420 420,760 760,470 C1060,215 1290,340 1580,140 L1580,960 L-120,960 Z"
          fill={`url(#${uid}-deep)`}
          filter={`url(#${uid}-blur)`}
        />
      </svg>
    </div>
  );
}

function MidnightMeshWallpaper() {
  return (
    <div
      className="h-full w-full"
      style={{
        background:
          'radial-gradient(75% 65% at 18% 20%, rgba(56, 189, 248, 0.28) 0%, transparent 60%), radial-gradient(70% 60% at 82% 24%, rgba(99, 102, 241, 0.34) 0%, transparent 62%), radial-gradient(80% 70% at 52% 88%, rgba(16, 185, 129, 0.16) 0%, transparent 58%), linear-gradient(160deg, #070d1d 0%, #0d1630 52%, #050812 100%)',
      }}
    />
  );
}

function MistGradientWallpaper() {
  return (
    <div
      className="h-full w-full"
      style={{
        background:
          'radial-gradient(80% 70% at 16% 18%, rgba(125, 211, 252, 0.42) 0%, transparent 58%), radial-gradient(72% 62% at 86% 24%, rgba(196, 181, 253, 0.36) 0%, transparent 62%), radial-gradient(75% 65% at 50% 88%, rgba(167, 243, 208, 0.32) 0%, transparent 58%), linear-gradient(165deg, #e7f1fd 0%, #dce7f7 52%, #cbd8ea 100%)',
      }}
    />
  );
}

export function Wallpaper({
  wallpaperChoice,
  wallpaperDim = 0,
}: WallpaperProps) {
  const [failedPaths, setFailedPaths] = useState<Record<string, boolean>>({});
  const [loadedPaths, setLoadedPaths] = useState<Record<string, boolean>>({});

  const lightRaw = portfolio.wallpapers.light;
  const darkRaw = portfolio.wallpapers.dark;

  const lightSrc = lightRaw && !failedPaths[lightRaw] ? resolveAssetUrl(lightRaw) : null;
  const darkSrc = darkRaw && !failedPaths[darkRaw] ? resolveAssetUrl(darkRaw) : null;

  useEffect(() => {
    const candidates = [lightRaw, darkRaw].filter(Boolean) as string[];
    candidates.forEach((rawPath) => {
      const url = resolveAssetUrl(rawPath);
      const preload = new Image();
      preload.decoding = 'async';
      preload.src = url;
      preload
        .decode()
        .then(() => {
          setLoadedPaths((prev) => (prev[rawPath] ? prev : { ...prev, [rawPath]: true }));
        })
        .catch(() => {
          // <img> onError/onLoad handles failure fallback cleanly.
        });
    });
  }, [lightRaw, darkRaw]);

  const markLoaded = (rawPath: string | null) => {
    if (!rawPath) return;
    setLoadedPaths((prev) => (prev[rawPath] ? prev : { ...prev, [rawPath]: true }));
  };

  const markFailed = (rawPath: string | null) => {
    if (!rawPath) return;
    setFailedPaths((prev) => (prev[rawPath] ? prev : { ...prev, [rawPath]: true }));
  };

  const showLightFallback = !lightSrc || !loadedPaths[lightRaw!];
  const showDarkFallback = !darkSrc || !loadedPaths[darkRaw!];
  const clampedDim = Math.max(0, Math.min(45, wallpaperDim));

  const showLightLayer = wallpaperChoice === 'custom-light';
  const showDarkLayer = wallpaperChoice === 'custom-dark';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full overflow-hidden select-none"
    >
      {/* Light wallpaper photo layer */}
      <div
        className={`wallpaper-layer absolute inset-0 h-full w-full ${
          showLightLayer ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {showLightFallback && !lightSrc && <LightFallbackWallpaper />}
        {lightSrc && (
          <img
            src={lightSrc}
            alt=""
            decoding="async"
            loading="eager"
            fetchPriority={showLightLayer ? 'high' : 'auto'}
            draggable={false}
            onLoad={() => markLoaded(lightRaw)}
            onError={() => markFailed(lightRaw)}
            className="h-full w-full object-cover object-center"
          />
        )}
        {lightSrc && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/18 via-transparent to-slate-950/15" />
        )}
      </div>

      {/* Dark wallpaper photo layer */}
      <div
        className={`wallpaper-layer absolute inset-0 h-full w-full ${
          showDarkLayer ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {showDarkFallback && !darkSrc && <DarkFallbackWallpaper />}
        {darkSrc && (
          <img
            src={darkSrc}
            alt=""
            decoding="async"
            loading="eager"
            fetchPriority={showDarkLayer ? 'high' : 'auto'}
            draggable={false}
            onLoad={() => markLoaded(darkRaw)}
            onError={() => markFailed(darkRaw)}
            className="h-full w-full object-cover object-center"
          />
        )}
        {darkSrc && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/20 via-transparent to-slate-950/25" />
        )}
      </div>

      {/* Alternate built-in ambient styles from Settings */}
      <div
        className={`wallpaper-layer absolute inset-0 h-full w-full ${
          wallpaperChoice === 'midnight-mesh' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <MidnightMeshWallpaper />
      </div>

      <div
        className={`wallpaper-layer absolute inset-0 h-full w-full ${
          wallpaperChoice === 'mist-gradient' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <MistGradientWallpaper />
      </div>

      {/* Configurable Wallpaper Dim / Scrim overlay (0%–45%) */}
      {clampedDim > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ backgroundColor: `rgba(5, 9, 18, ${(clampedDim / 100).toFixed(2)})` }}
        />
      )}
    </div>
  );
}
