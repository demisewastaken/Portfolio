export type ThemePreference = 'light' | 'dark' | 'auto';

export type AccentColorKey =
  | 'blue'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'slate';

export type GlassIntensity = 'clear' | 'frosted' | 'solid';

export type WallpaperChoice =
  | 'custom-light'
  | 'custom-dark'
  | 'midnight-mesh'
  | 'mist-gradient';

export type DockSize = 'small' | 'medium' | 'large';

export type DockMagnificationLevel = 'subtle' | 'normal' | 'large';

/**
 * Default order for the 10 reorderable Dock entries.
 * `desktop` (Show Desktop) always stays pinned at slot 0 ahead of the divider.
 */
export const DEFAULT_DOCK_ORDER: readonly string[] = [
  'about',
  'gallery',
  'projects',
  'hobbies',
  'academics',
  'contact',
  'terminal',
  'dichess',
  'gharkhoj',
  'settings',
];

export interface DockSettingsSlice {
  dockAutoHide: boolean;
  dockSize: DockSize;
  dockMagnification: boolean;
  dockMagnificationLevel: DockMagnificationLevel;
  dockShowIndicators: boolean;
  dockShowTooltips: boolean;
  dockOrder: string[];
}

export interface OsSettings extends DockSettingsSlice {
  themeMode: ThemePreference;
  accent: AccentColorKey;
  wallpaperChoice: WallpaperChoice;
  wallpaperDim: number;
  glassIntensity: GlassIntensity;
  reduceMotion: boolean;
  showFolderLabels: boolean;
  showFocusWidget: boolean;
}

export const DEFAULT_DOCK_SETTINGS: DockSettingsSlice = {
  dockAutoHide: false,
  dockSize: 'medium',
  dockMagnification: true,
  dockMagnificationLevel: 'normal',
  dockShowIndicators: true,
  dockShowTooltips: true,
  dockOrder: [...DEFAULT_DOCK_ORDER],
};

export const DEFAULT_OS_SETTINGS: OsSettings = {
  themeMode: 'light',
  accent: 'blue',
  wallpaperChoice: 'custom-light',
  wallpaperDim: 0,
  glassIntensity: 'frosted',
  reduceMotion: false,
  showFolderLabels: true,
  showFocusWidget: true,
  ...DEFAULT_DOCK_SETTINGS,
};

/**
 * Normalizes a persisted Dock order against the known reorderable defaults:
 * - drops unknown, removed, or duplicate IDs (including pinned `desktop`)
 * - appends any newly introduced default IDs missing from older localStorage
 */
export function normalizeDockOrder(
  saved: unknown,
  defaults: readonly string[] = DEFAULT_DOCK_ORDER,
): string[] {
  const allowed = new Set(defaults);
  const seen = new Set<string>();
  const result: string[] = [];

  if (Array.isArray(saved)) {
    for (const item of saved) {
      if (typeof item === 'string' && allowed.has(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
  }

  for (const id of defaults) {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }

  return result;
}

/**
 * Resolves the time-aware theme based on Bengaluru / India Standard Time (Asia/Kolkata).
 * 06:00–17:59 IST -> 'light', 18:00–05:59 IST -> 'dark'.
 */
export function resolveThemeForIST(date: Date = new Date()): 'light' | 'dark' {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    hour12: false,
  }).format(date);
  const hour = Number.parseInt(hourStr, 10) % 24;
  return hour >= 6 && hour < 18 ? 'light' : 'dark';
}

export const ACCENT_SWATCHES: Array<{
  key: AccentColorKey;
  label: string;
  swatch: string;
}> = [
  { key: 'blue', label: 'Blue', swatch: '#0284c7' },
  { key: 'indigo', label: 'Indigo', swatch: '#4f46e5' },
  { key: 'emerald', label: 'Emerald', swatch: '#059669' },
  { key: 'amber', label: 'Amber', swatch: '#d97706' },
  { key: 'rose', label: 'Rose', swatch: '#e11d48' },
  { key: 'slate', label: 'Slate', swatch: '#475569' },
];
