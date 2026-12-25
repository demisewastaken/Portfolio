import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Info,
  Monitor,
  Moon,
  Palette,
  PanelBottom,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  dockApps,
  dockShortcuts,
  portfolio,
  profilePhotoFocus,
  resolveAssetUrl,
  type ThemeMode,
} from '../data/portfolio';
import {
  ACCENT_SWATCHES,
  DEFAULT_DOCK_ORDER,
  DEFAULT_DOCK_SETTINGS,
  normalizeDockOrder,
  type DockMagnificationLevel,
  type DockSize,
  type GlassIntensity,
  type OsSettings,
  type ThemePreference,
  type WallpaperChoice,
} from '../types/settings';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface SettingsWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  theme: ThemeMode;
  isMuted: boolean;
  settings: OsSettings;
  onChangeThemeMode: (mode: ThemePreference) => void;
  onToggleMute: () => void;
  onUpdateSettings: (patch: Partial<OsSettings>) => void;
  onResetFolderPositions: () => void;
  onResetAllSettings: () => void;
  onShowToast: (message: string) => void;
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
}

type SettingsTab = 'appearance' | 'glass' | 'dock' | 'desktop' | 'about';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Palette }> = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'glass', label: 'Glass & Motion', icon: Sparkles },
  { id: 'dock', label: 'Dock', icon: PanelBottom },
  { id: 'desktop', label: 'Desktop', icon: Monitor },
  { id: 'about', label: 'About OS', icon: Info },
];

const WALLPAPER_OPTIONS: Array<{
  key: WallpaperChoice;
  label: string;
  preview: string;
}> = [
  {
    key: 'custom-light',
    label: 'Forest Mist',
    preview: 'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 55%, #334155 100%)',
  },
  {
    key: 'custom-dark',
    label: 'Dark Cubes',
    preview: 'linear-gradient(135deg, #1e293b 0%, #0f172a 60%, #78350f 100%)',
  },
  {
    key: 'midnight-mesh',
    label: 'Midnight Mesh',
    preview: 'linear-gradient(135deg, #0ea5e9 0%, #4338ca 55%, #064e3b 100%)',
  },
  {
    key: 'mist-gradient',
    label: 'Mist Gradient',
    preview: 'linear-gradient(135deg, #bae6fd 0%, #ddd6fe 52%, #a7f3d0 100%)',
  },
];

const GLASS_OPTIONS: Array<{ key: GlassIntensity; label: string; desc: string }> = [
  { key: 'clear', label: 'Clear', desc: 'More depth & translucency' },
  { key: 'frosted', label: 'Frosted', desc: 'Balanced macOS sheet' },
  { key: 'solid', label: 'Solid', desc: 'Crisp matte, zero blur' },
];

const DOCK_SIZE_OPTIONS: Array<{ key: DockSize; label: string }> = [
  { key: 'small', label: 'Small' },
  { key: 'medium', label: 'Medium' },
  { key: 'large', label: 'Large' },
];

const DOCK_MAG_OPTIONS: Array<{ key: DockMagnificationLevel; label: string }> = [
  { key: 'subtle', label: 'Subtle' },
  { key: 'normal', label: 'Normal' },
  { key: 'large', label: 'Large' },
];

interface DockOrderMeta {
  id: string;
  label: string;
  iconPath: string;
  isExternal: boolean;
  darkInvert?: boolean;
  darkContrastHalo?: boolean;
  roundedTile?: boolean;
}

const DOCK_ORDER_META: Record<string, DockOrderMeta> = {};
for (const app of dockApps) {
  if (app.id !== 'desktop') {
    DOCK_ORDER_META[app.id] = {
      id: app.id,
      label: app.label,
      iconPath: app.iconPath,
      isExternal: false,
      darkInvert: app.darkInvert,
      darkContrastHalo: app.darkContrastHalo,
    };
  }
}
for (const shortcut of dockShortcuts) {
  DOCK_ORDER_META[shortcut.id] = {
    id: shortcut.id,
    label: shortcut.label,
    iconPath: shortcut.iconPath,
    isExternal: true,
    darkInvert: shortcut.darkInvert,
    darkContrastHalo: shortcut.darkContrastHalo,
    roundedTile: shortcut.roundedTile,
  };
}

function playTestChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio playback blocked or unavailable.
  }
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white/55 px-4 py-3 dark:border-white/10 dark:bg-white/[0.04]">
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
          {label}
        </p>
        <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onChange}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked
            ? 'accent-btn border-transparent'
            : 'border-slate-900/15 bg-slate-900/14 dark:border-white/16 dark:bg-white/14'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsWindow({
  windowState,
  isActive,
  offset,
  theme,
  isMuted,
  settings,
  onChangeThemeMode,
  onToggleMute,
  onUpdateSettings,
  onResetFolderPositions,
  onResetAllSettings,
  onShowToast,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
}: SettingsWindowProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [flashedDockIds, setFlashedDockIds] = useState<string[]>([]);

  const dockListRef = useRef<HTMLDivElement>(null);
  const dockRowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevDockRowTopsRef = useRef<Map<string, number>>(new Map());
  const rowFlashTimerRef = useRef<number | null>(null);
  const rowFlipRafRef = useRef<number | null>(null);
  const rowFlipCleanupTimerRef = useRef<number | null>(null);

  const orderedDockIds = useMemo(
    () => normalizeDockOrder(settings.dockOrder, DEFAULT_DOCK_ORDER),
    [settings.dockOrder],
  );

  useEffect(() => {
    return () => {
      if (rowFlashTimerRef.current !== null) {
        window.clearTimeout(rowFlashTimerRef.current);
      }
      if (rowFlipRafRef.current !== null) {
        cancelAnimationFrame(rowFlipRafRef.current);
      }
      if (rowFlipCleanupTimerRef.current !== null) {
        window.clearTimeout(rowFlipCleanupTimerRef.current);
      }
    };
  }, []);

  const flashDockRows = (ids: string[]) => {
    if (ids.length === 0) return;
    setFlashedDockIds(ids);
    if (rowFlashTimerRef.current !== null) {
      window.clearTimeout(rowFlashTimerRef.current);
    }
    rowFlashTimerRef.current = window.setTimeout(() => {
      rowFlashTimerRef.current = null;
      setFlashedDockIds([]);
    }, 350);
  };

  useLayoutEffect(() => {
    if (activeTab !== 'dock') {
      prevDockRowTopsRef.current = new Map();
      return;
    }
    const listEl = dockListRef.current;
    if (!listEl) return;

    const listRect = listEl.getBoundingClientRect();
    const nextTops = new Map<string, number>();
    for (const id of orderedDockIds) {
      const rowEl = dockRowRefs.current[id];
      if (rowEl) {
        nextTops.set(id, rowEl.getBoundingClientRect().top - listRect.top);
      }
    }

    if (rowFlipRafRef.current !== null) {
      cancelAnimationFrame(rowFlipRafRef.current);
      rowFlipRafRef.current = null;
    }
    if (rowFlipCleanupTimerRef.current !== null) {
      window.clearTimeout(rowFlipCleanupTimerRef.current);
      rowFlipCleanupTimerRef.current = null;
    }

    const prefersReduced =
      settings.reduceMotion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prevDockRowTopsRef.current.size === 0 || prefersReduced) {
      prevDockRowTopsRef.current = nextTops;
      if (prefersReduced) {
        for (const id of orderedDockIds) {
          const rowEl = dockRowRefs.current[id];
          if (rowEl) {
            rowEl.style.transition = '';
            rowEl.style.transform = '';
            rowEl.style.willChange = '';
          }
        }
      }
      return;
    }

    const moved: Array<{ el: HTMLDivElement; dy: number }> = [];
    for (const id of orderedDockIds) {
      const rowEl = dockRowRefs.current[id];
      const prevTop = prevDockRowTopsRef.current.get(id);
      const nextTop = nextTops.get(id);
      if (rowEl && prevTop !== undefined && nextTop !== undefined) {
        const dy = prevTop - nextTop;
        if (Math.abs(dy) >= 0.5) {
          moved.push({ el: rowEl, dy });
        }
      }
    }

    prevDockRowTopsRef.current = nextTops;
    if (moved.length === 0) return;

    for (const { el, dy } of moved) {
      el.style.transition = 'none';
      el.style.willChange = 'transform';
      el.style.transform = `translate3d(0, ${dy.toFixed(2)}px, 0)`;
    }
    listEl.getBoundingClientRect();

    rowFlipRafRef.current = requestAnimationFrame(() => {
      rowFlipRafRef.current = null;
      for (const { el } of moved) {
        el.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
      }
    });

    rowFlipCleanupTimerRef.current = window.setTimeout(() => {
      rowFlipCleanupTimerRef.current = null;
      for (const { el } of moved) {
        el.style.transition = '';
        el.style.transform = '';
        el.style.willChange = '';
      }
    }, 260);
  }, [activeTab, orderedDockIds, settings.reduceMotion]);

  const moveDockItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedDockIds.length) return;
    const next = [...orderedDockIds];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    flashDockRows([moved]);
    onUpdateSettings({ dockOrder: next });
  };

  const avatarUrl =
    portfolio.profileImage && !avatarFailed
      ? resolveAssetUrl(portfolio.profileImage)
      : null;

  return (
    <WindowFrame
      windowState={windowState}
      isActive={isActive}
      offset={offset}
      onFocus={onFocus}
      onClose={onClose}
      onCommitClose={onCommitClose}
      onMinimize={onMinimize}
      onCommitMinimize={onCommitMinimize}
      onToggleMaximize={onToggleMaximize}
      onMoveOffset={onMoveOffset}
      maxWidthClass="max-w-[840px]"
      heightClass="md:h-[min(600px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[212px] shrink-0 flex-col border-r border-slate-900/10 bg-slate-900/[0.025] p-3 md:flex dark:border-white/10 dark:bg-white/[0.02]">
          <div className="mb-3 flex items-center gap-2 px-2 pt-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
              System Settings
            </span>
          </div>
          <nav className="flex flex-col gap-0.5" aria-label="Settings sections">
            {TABS.map(({ id, label, icon: Icon }) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[12.5px] font-medium transition-colors ${
                    selected
                      ? 'accent-pill-active'
                      : 'border-transparent text-slate-700 hover:bg-slate-900/6 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Horizontal Tab Strip */}
        <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-900/10 px-3 py-2.5 md:hidden dark:border-white/10">
          {TABS.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'accent-pill-active'
                    : 'border-slate-900/10 bg-white/55 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Body Pane */}
        <div className="os-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === 'appearance' && (
            <div className="animate-overlay-in space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Appearance
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Changes apply immediately and persist in localStorage.
                </p>
              </div>

              {/* Light / Dark / Auto (IST) selector cards */}
              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => onChangeThemeMode('light')}
                    className={`flex flex-col gap-2 rounded-2xl border p-3 text-left transition-colors ${
                      settings.themeMode === 'light'
                        ? 'accent-pill-active'
                        : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300'
                    }`}
                  >
                    <div className="flex h-14 w-full items-center justify-center rounded-xl border border-slate-900/10 bg-gradient-to-br from-sky-100 via-white to-slate-200 text-slate-700">
                      <Sun className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold">Light Mode</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeThemeMode('dark')}
                    className={`flex flex-col gap-2 rounded-2xl border p-3 text-left transition-colors ${
                      settings.themeMode === 'dark'
                        ? 'accent-pill-active'
                        : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300'
                    }`}
                  >
                    <div className="flex h-14 w-full items-center justify-center rounded-xl border border-white/12 bg-gradient-to-br from-slate-800 via-[#0d1424] to-black text-sky-200">
                      <Moon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold">Dark Mode</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeThemeMode('auto')}
                    className={`flex flex-col gap-2 rounded-2xl border p-3 text-left transition-colors ${
                      settings.themeMode === 'auto'
                        ? 'accent-pill-active'
                        : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300'
                    }`}
                  >
                    <div className="flex h-14 w-full items-center justify-center rounded-xl border border-slate-900/10 bg-gradient-to-br from-sky-100 via-slate-300 to-[#0f172a] text-slate-900 dark:border-white/12">
                      <Clock className="h-5 w-5 drop-shadow-[0_1px_2px_rgba(255,255,255,0.65)]" />
                    </div>
                    <span className="text-xs font-semibold">Auto (IST)</span>
                  </button>
                </div>
                <p className="px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Light 6 AM–6 PM IST · Dark 6 PM–6 AM IST
                  {settings.themeMode === 'auto' &&
                    ` · Currently ${theme === 'light' ? 'Light' : 'Dark'}`}
                </p>
              </div>

              {/* Wallpaper picker */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  Wallpaper
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {WALLPAPER_OPTIONS.map((option) => {
                    const selected = settings.wallpaperChoice === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => onUpdateSettings({ wallpaperChoice: option.key })}
                        className={`flex flex-col gap-1.5 rounded-xl border p-2 text-left transition-colors ${
                          selected
                            ? 'accent-pill-active'
                            : 'border-slate-900/10 bg-white/45 text-slate-700 hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300'
                        }`}
                      >
                        <div
                          className="h-10 w-full rounded-lg border border-black/10 dark:border-white/12"
                          style={{ background: option.preview }}
                        />
                        <span className="truncate text-[11px] font-medium">
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Wallpaper Dim slider */}
              <div className="rounded-2xl border border-slate-900/10 bg-white/55 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Wallpaper Dim / Scrim
                  </span>
                  <span className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
                    {settings.wallpaperDim}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={5}
                  value={settings.wallpaperDim}
                  onChange={(event) =>
                    onUpdateSettings({ wallpaperDim: Number(event.target.value) })
                  }
                  aria-label="Wallpaper dim percentage"
                  className="w-full cursor-pointer accent-[var(--accent)]"
                />
              </div>

              {/* Accent swatches */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  Accent Color
                </p>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_SWATCHES.map((swatch) => {
                    const selected = settings.accent === swatch.key;
                    return (
                      <button
                        key={swatch.key}
                        type="button"
                        onClick={() => onUpdateSettings({ accent: swatch.key })}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'accent-pill-active'
                            : 'border-slate-900/10 bg-white/55 text-slate-700 hover:bg-white/80 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-300'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full ring-1 ring-black/15 dark:ring-white/25"
                          style={{ backgroundColor: swatch.swatch }}
                        />
                        <span>{swatch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'glass' && (
            <div className="animate-overlay-in space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Glass &amp; Motion
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Tune translucency and window animations.
                </p>
              </div>

              {/* Glass intensity */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  Glass Intensity
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {GLASS_OPTIONS.map((option) => {
                    const selected = settings.glassIntensity === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => onUpdateSettings({ glassIntensity: option.key })}
                        className={`flex flex-col gap-0.5 rounded-2xl border p-3 text-left transition-colors ${
                          selected
                            ? 'accent-pill-active'
                            : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                        }`}
                      >
                        <span className="text-xs font-semibold">{option.label}</span>
                        <span className="text-[10.5px] opacity-75">{option.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ToggleRow
                label="Reduce Motion"
                description="Disable Genie minimize swoop, Dock zoom, and crossfade animations."
                checked={settings.reduceMotion}
                onChange={() =>
                  onUpdateSettings({ reduceMotion: !settings.reduceMotion })
                }
              />
            </div>
          )}

          {activeTab === 'dock' && (
            <div className="animate-overlay-in space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Dock
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Adjust auto-hide, sizing, magnification, indicators, and app order.
                </p>
              </div>

              <ToggleRow
                label="Automatically hide and show the Dock"
                description="Slide the Dock away until you hover the bottom edge. Always visible on touch screens."
                checked={settings.dockAutoHide}
                onChange={() =>
                  onUpdateSettings({ dockAutoHide: !settings.dockAutoHide })
                }
              />

              {/* Dock Icon Size */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  Dock Icon Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DOCK_SIZE_OPTIONS.map((option) => {
                    const selected = settings.dockSize === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => onUpdateSettings({ dockSize: option.key })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          selected
                            ? 'accent-pill-active'
                            : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <ToggleRow
                  label="Magnification"
                  description={
                    settings.reduceMotion
                      ? 'Paused while Reduce Motion is enabled.'
                      : 'Smooth hover zoom across Dock icons on desktop.'
                  }
                  checked={settings.dockMagnification}
                  onChange={() =>
                    onUpdateSettings({
                      dockMagnification: !settings.dockMagnification,
                    })
                  }
                />

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                    Magnification Level
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {DOCK_MAG_OPTIONS.map((option) => {
                      const selected = settings.dockMagnificationLevel === option.key;
                      const disabled =
                        !settings.dockMagnification || settings.reduceMotion;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            onUpdateSettings({ dockMagnificationLevel: option.key })
                          }
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                            selected
                              ? 'accent-pill-active'
                              : 'border-slate-900/10 bg-white/50 text-slate-700 hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <ToggleRow
                label="Show Running Indicators"
                description="Display indicator dots under open and minimized apps."
                checked={settings.dockShowIndicators}
                onChange={() =>
                  onUpdateSettings({
                    dockShowIndicators: !settings.dockShowIndicators,
                  })
                }
              />

              <ToggleRow
                label="Show Hover Labels"
                description="Show floating tooltip pills above icons when hovering."
                checked={settings.dockShowTooltips}
                onChange={() =>
                  onUpdateSettings({
                    dockShowTooltips: !settings.dockShowTooltips,
                  })
                }
              />

              {/* Dock Order list */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                    Dock Order
                  </p>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Show Desktop stays pinned first
                  </span>
                </div>
                <div
                  ref={dockListRef}
                  className="divide-y divide-slate-900/8 overflow-hidden rounded-2xl border border-slate-900/10 bg-white/55 dark:divide-white/8 dark:border-white/10 dark:bg-white/[0.04]"
                >
                  {orderedDockIds.map((id, idx) => {
                    const meta = DOCK_ORDER_META[id];
                    if (!meta) return null;
                    const isFlashed = flashedDockIds.includes(id);
                    return (
                      <div
                        key={id}
                        ref={(el) => {
                          dockRowRefs.current[id] = el;
                        }}
                        className={`flex items-center justify-between gap-3 px-3 py-2 transition-colors duration-300 ${
                          isFlashed ? 'bg-[var(--accent-soft)]' : ''
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={resolveAssetUrl(meta.iconPath)}
                            alt=""
                            draggable={false}
                            className={`h-6 w-6 shrink-0 object-contain ${
                              meta.roundedTile ? 'rounded-[22%]' : ''
                            } ${
                              meta.darkInvert
                                ? 'dock-icon-invert'
                                : meta.darkContrastHalo
                                  ? 'dock-icon-halo'
                                  : ''
                            }`}
                          />
                          <span className="truncate text-[12.5px] font-medium text-slate-800 dark:text-slate-100">
                            {meta.label}
                          </span>
                          {meta.isExternal && (
                            <span
                              aria-label="External link"
                              className="rounded border border-slate-900/12 bg-white/70 px-1 py-0.5 text-[9.5px] leading-none font-semibold text-slate-600 dark:border-white/15 dark:bg-white/[0.08] dark:text-slate-300"
                            >
                              ↗
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveDockItem(idx, -1)}
                            aria-label={`Move ${meta.label} left in Dock`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10 bg-white/70 text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/14"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedDockIds.length - 1}
                            onClick={() => moveDockItem(idx, 1)}
                            aria-label={`Move ${meta.label} right in Dock`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10 bg-white/70 text-slate-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/14"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="px-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Tip: Drag Dock icons horizontally on desktop, or use the arrows above.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    const changed = DEFAULT_DOCK_ORDER.filter(
                      (id, idx) => orderedDockIds[idx] !== id,
                    );
                    flashDockRows(changed);
                    onUpdateSettings({ dockOrder: [...DEFAULT_DOCK_ORDER] });
                    onShowToast('Dock order reset to default.');
                  }}
                  className="liquid-glass-pill inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 dark:text-slate-100 dark:hover:bg-white/14"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({
                      ...DEFAULT_DOCK_SETTINGS,
                      dockOrder: [...DEFAULT_DOCK_ORDER],
                    });
                    onShowToast('Dock settings restored to defaults.');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/18 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200 dark:hover:bg-rose-400/18"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Dock Settings</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'desktop' && (
            <div className="animate-overlay-in space-y-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Desktop
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Drag any desktop folder on desktop viewports to reposition it; locations save automatically.
                </p>
              </div>

              <ToggleRow
                label="Show Folder Labels"
                description="Display text labels beneath the desktop folder icons."
                checked={settings.showFolderLabels}
                onChange={() =>
                  onUpdateSettings({ showFolderLabels: !settings.showFolderLabels })
                }
              />

              <ToggleRow
                label="Show Focus Widget"
                description="Show the compact Pomodoro timer & ambient sound pill on desktop."
                checked={settings.showFocusWidget}
                onChange={() =>
                  onUpdateSettings({ showFocusWidget: !settings.showFocusWidget })
                }
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/10 bg-white/55 px-4 py-3 dark:border-white/10 dark:bg-white/[0.04]">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-900/10 bg-white/75 text-slate-700 dark:border-white/12 dark:bg-white/[0.08] dark:text-slate-200">
                    {isMuted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-white">
                      Sound Effects
                    </p>
                    <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                      {isMuted ? 'Muted (synced with Menu Bar)' : 'Enabled (synced with Menu Bar)'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (isMuted) {
                        onShowToast('Unmute audio first to preview chime.');
                        return;
                      }
                      playTestChime();
                      onShowToast('Played subtle test chime.');
                    }}
                    className="liquid-glass-pill rounded-full px-3 py-1 text-xs font-medium text-slate-700 hover:bg-white/85 dark:text-slate-200 dark:hover:bg-white/14"
                  >
                    Test Chime
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className="liquid-glass-pill rounded-full px-3 py-1 text-xs font-semibold text-slate-800 hover:bg-white/85 dark:text-white dark:hover:bg-white/14"
                  >
                    {isMuted ? 'Unmute' : 'Mute'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onResetFolderPositions}
                  className="liquid-glass-pill inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 dark:text-slate-100 dark:hover:bg-white/14"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Folder Positions</span>
                </button>
                <button
                  type="button"
                  onClick={onResetAllSettings}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/18 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200 dark:hover:bg-rose-400/18"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset All Settings</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="animate-overlay-in space-y-5">
              <div className="flex items-center gap-4 rounded-2xl border border-slate-900/10 bg-white/55 p-4 dark:border-white/12 dark:bg-white/[0.04]">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/80 bg-white/75 shadow-sm dark:border-white/16 dark:bg-white/[0.08]">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={portfolio.profileImageAlt}
                      onError={() => setAvatarFailed(true)}
                      className={`h-full w-full ${profilePhotoFocus.avatar}`}
                    />
                  ) : (
                    <span className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                      {portfolio.shortMonogram}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                    About This System
                  </p>
                  <h3 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
                    {portfolio.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300/85">
                    Portfolio OS · React · TypeScript · Vite · Tailwind v4
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-900/10 bg-white/50 p-4 dark:border-white/10 dark:bg-white/[0.035]">
                <p className="mb-3 text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  Keyboard Shortcuts &amp; Terminal Tips
                </p>
                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center justify-between gap-3">
                    <span>Close Quick Look / exit desktop fullscreen</span>
                    <kbd className="rounded border border-slate-900/12 bg-white/80 px-2 py-0.5 font-mono text-[10.5px] text-slate-800 dark:border-white/14 dark:bg-white/[0.08] dark:text-slate-200">
                      Esc
                    </kbd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Navigate Gallery Quick Look</span>
                    <kbd className="rounded border border-slate-900/12 bg-white/80 px-2 py-0.5 font-mono text-[10.5px] text-slate-800 dark:border-white/14 dark:bg-white/[0.08] dark:text-slate-200">
                      ← / →
                    </kbd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Terminal console commands</span>
                    <code className="rounded border border-slate-900/12 bg-white/80 px-2 py-0.5 font-mono text-[10.5px] text-slate-800 dark:border-white/14 dark:bg-white/[0.08] dark:text-slate-200">
                      help · open settings · theme
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </WindowFrame>
  );
}
