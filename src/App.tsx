import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { AboutWindow } from './components/AboutWindow';
import { TerminalWindow } from './components/TerminalWindow';
import { ContactWindow } from './components/ContactWindow';
import { DesktopContextMenu } from './components/DesktopContextMenu';
import {
  DESKTOP_FOLDER_WIDTH,
  DesktopFolder,
  MAX_FOLDER_LABEL_LENGTH,
  clampFolderPosition,
} from './components/DesktopFolder';
import type { FolderContextTarget } from './components/FolderContextMenu';

const FolderContextMenu = lazy(() =>
  import('./components/FolderContextMenu').then((m) => ({ default: m.FolderContextMenu })),
);
const FolderPropertiesModal = lazy(() =>
  import('./components/FolderPropertiesModal').then((m) => ({
    default: m.FolderPropertiesModal,
  })),
);
import { Dock } from './components/Dock';
import { FocusWidget } from './components/FocusWidget';
import { GalleryWindow } from './components/GalleryWindow';
import { HobbiesWindow } from './components/HobbiesWindow';
import { MenuBar } from './components/MenuBar';
import { MissionControl } from './components/MissionControl';
import { ProjectsWindow } from './components/ProjectsWindow';
import { SpotlightModal } from './components/SpotlightModal';
import type { PowerState } from './components/SystemPowerOverlay';
import {
  StickyNoteWidget,
  clampStickyNotePosition,
  type StickyNoteItem,
} from './components/StickyNoteWidget';
import { Wallpaper } from './components/Wallpaper';

const AcademicsWindow = lazy(() =>
  import('./components/AcademicsWindow').then((m) => ({ default: m.AcademicsWindow })),
);
const SettingsWindow = lazy(() =>
  import('./components/SettingsWindow').then((m) => ({ default: m.SettingsWindow })),
);
const SystemPowerOverlay = lazy(() =>
  import('./components/SystemPowerOverlay').then((m) => ({ default: m.SystemPowerOverlay })),
);
const RecruiterView = lazy(() =>
  import('./components/RecruiterView').then((m) => ({ default: m.RecruiterView })),
);
const MatrixOverlay = lazy(() =>
  import('./components/MatrixOverlay').then((m) => ({ default: m.MatrixOverlay })),
);
import {
  desktopFolders,
  portfolio,
  resolveAssetUrl,
  windowTitles,
  type ThemeMode,
} from './data/portfolio';
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_OS_SETTINGS,
  normalizeDockOrder,
  resolveThemeForIST,
  type DockMagnificationLevel,
  type DockSize,
  type OsSettings,
  type ThemePreference,
  type WallpaperChoice,
} from './types/settings';
import type { WindowId, WindowMap } from './types/window';

const THEME_STORAGE_KEY = 'portfolio-theme';
const SETTINGS_STORAGE_KEY = 'portfolio-settings';
const FOLDER_POS_STORAGE_KEY = 'portfolio-folder-positions';
const FOLDER_LABELS_STORAGE_KEY = 'portfolio-folder-labels';
const STICKY_NOTES_STORAGE_KEY = 'portfolio-sticky-notes';
const MAX_STICKY_NOTES = 4;

const WALLPAPER_CYCLE: WallpaperChoice[] = [
  'custom-light',
  'custom-dark',
  'midnight-mesh',
  'mist-gradient',
];

const WALLPAPER_LABELS: Record<WallpaperChoice, string> = {
  'custom-light': 'Forest Mist',
  'custom-dark': 'Dark Cubes',
  'midnight-mesh': 'Midnight Mesh',
  'mist-gradient': 'Mist Gradient',
};
const EDGE_REVEAL_PX = 10;
const TOP_KEEP_PX = 44;
const BOTTOM_KEEP_PX = 96;
const CHROME_HIDE_DELAY_MS = 260;

type FolderPositionsMap = Partial<Record<WindowId, { x: number; y: number }>>;
type FolderLabelsMap = Partial<Record<WindowId, string>>;

const DESKTOP_FOLDER_MAP = new Map(desktopFolders.map((folder) => [folder.id, folder]));

function readInitialFolderLabels(): FolderLabelsMap {
  try {
    const raw = localStorage.getItem(FOLDER_LABELS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const next: FolderLabelsMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      const folder = DESKTOP_FOLDER_MAP.get(key as WindowId);
      if (!folder || typeof value !== 'string') continue;
      const cleaned = value.trim().slice(0, MAX_FOLDER_LABEL_LENGTH);
      if (cleaned.length > 0 && cleaned !== folder.label) {
        next[folder.id] = cleaned;
      }
    }
    return next;
  } catch {
    return {};
  }
}

const DEFAULT_OFFSETS: Record<WindowId, { x: number; y: number }> = {
  about: { x: 0, y: 0 },
  projects: { x: 14, y: -6 },
  gallery: { x: -14, y: 10 },
  hobbies: { x: 38, y: 24 },
  academics: { x: -24, y: 18 },
  terminal: { x: -34, y: -18 },
  contact: { x: 16, y: 12 },
  settings: { x: 28, y: -12 },
};

function getDefaultFolderPositions(
  viewportWidth: number,
  viewportHeight: number,
): Record<WindowId, { x: number; y: number }> {
  const leftX = 24;
  const rightX = Math.max(24, viewportWidth - 24 - DESKTOP_FOLDER_WIDTH);
  const startY = 56;
  const stepY = 112;

  const raw: Record<WindowId, { x: number; y: number }> = {
    gallery: { x: leftX, y: startY },
    projects: { x: leftX, y: startY + stepY },
    hobbies: { x: leftX, y: startY + stepY * 2 },
    terminal: { x: leftX, y: startY + stepY * 3 },
    contact: { x: rightX, y: startY },
    about: { x: rightX, y: startY + stepY },
    academics: { x: rightX, y: startY + stepY * 2 },
    settings: { x: rightX, y: startY + stepY * 3 },
  };

  (Object.keys(raw) as WindowId[]).forEach((id) => {
    raw[id] = clampFolderPosition(raw[id], viewportWidth, viewportHeight);
  });

  return raw;
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialSettings(): OsSettings {
  const fallbackTheme = readInitialTheme();
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_OS_SETTINGS,
        themeMode: fallbackTheme,
        wallpaperChoice: fallbackTheme === 'dark' ? 'custom-dark' : 'custom-light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<Omit<OsSettings, 'wallpaperChoice' | 'dockSize'>> & {
      wallpaperChoice?: WallpaperChoice | 'default';
      dockSize?: DockSize | 'compact' | 'default';
    };
    const validThemeMode: ThemePreference =
      parsed.themeMode === 'light' ||
      parsed.themeMode === 'dark' ||
      parsed.themeMode === 'auto'
        ? parsed.themeMode
        : fallbackTheme;
    const resolvedInitialTheme: ThemeMode =
      validThemeMode === 'auto' ? resolveThemeForIST() : validThemeMode;
    // One-time migration away from legacy 'default' wallpaper indirection to explicit values.
    const validWallpaper: WallpaperChoice =
      parsed.wallpaperChoice === 'custom-light' ||
      parsed.wallpaperChoice === 'custom-dark' ||
      parsed.wallpaperChoice === 'midnight-mesh' ||
      parsed.wallpaperChoice === 'mist-gradient'
        ? parsed.wallpaperChoice
        : resolvedInitialTheme === 'dark'
          ? 'custom-dark'
          : 'custom-light';
    // Migrate legacy dockSize values ('compact' -> 'small', 'default' -> 'medium').
    const validDockSize: DockSize =
      parsed.dockSize === 'small' || parsed.dockSize === 'compact'
        ? 'small'
        : parsed.dockSize === 'large'
          ? 'large'
          : 'medium';
    const validMagLevel: DockMagnificationLevel =
      parsed.dockMagnificationLevel === 'subtle' ||
      parsed.dockMagnificationLevel === 'normal' ||
      parsed.dockMagnificationLevel === 'large'
        ? parsed.dockMagnificationLevel
        : DEFAULT_OS_SETTINGS.dockMagnificationLevel;
    return {
      ...DEFAULT_OS_SETTINGS,
      ...parsed,
      themeMode: validThemeMode,
      wallpaperChoice: validWallpaper,
      dockSize: validDockSize,
      dockMagnificationLevel: validMagLevel,
      dockAutoHide:
        typeof parsed.dockAutoHide === 'boolean'
          ? parsed.dockAutoHide
          : DEFAULT_OS_SETTINGS.dockAutoHide,
      dockMagnification:
        typeof parsed.dockMagnification === 'boolean'
          ? parsed.dockMagnification
          : DEFAULT_OS_SETTINGS.dockMagnification,
      dockShowIndicators:
        typeof parsed.dockShowIndicators === 'boolean'
          ? parsed.dockShowIndicators
          : DEFAULT_OS_SETTINGS.dockShowIndicators,
      dockShowTooltips:
        typeof parsed.dockShowTooltips === 'boolean'
          ? parsed.dockShowTooltips
          : DEFAULT_OS_SETTINGS.dockShowTooltips,
      dockOrder: normalizeDockOrder(parsed.dockOrder, DEFAULT_DOCK_ORDER),
      wallpaperDim:
        typeof parsed.wallpaperDim === 'number'
          ? Math.max(0, Math.min(45, parsed.wallpaperDim))
          : DEFAULT_OS_SETTINGS.wallpaperDim,
    };
  } catch {
    return {
      ...DEFAULT_OS_SETTINGS,
      themeMode: fallbackTheme,
      wallpaperChoice: fallbackTheme === 'dark' ? 'custom-dark' : 'custom-light',
    };
  }
}

function readInitialStickyNotes(): StickyNoteItem[] {
  try {
    const raw = localStorage.getItem(STICKY_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    return parsed
      .slice(0, MAX_STICKY_NOTES)
      .filter(
        (n): n is StickyNoteItem =>
          Boolean(n) &&
          typeof n.id === 'string' &&
          typeof n.text === 'string' &&
          typeof n.x === 'number' &&
          typeof n.y === 'number' &&
          Number.isFinite(n.x) &&
          Number.isFinite(n.y),
      )
      .map((n) => ({
        ...n,
        ...clampStickyNotePosition({ x: n.x, y: n.y }, vw, vh),
      }));
  } catch {
    return [];
  }
}

function readInitialFolderPositions(): Record<WindowId, { x: number; y: number }> {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const defaults = getDefaultFolderPositions(vw, vh);

  try {
    const raw = localStorage.getItem(FOLDER_POS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as FolderPositionsMap & {
      archive?: { x: number; y: number };
    };
    const migrated: FolderPositionsMap = { ...parsed };
    // Migrate previously saved 'archive' coordinate to 'terminal' cleanly.
    if (parsed.archive && !migrated.terminal) {
      migrated.terminal = parsed.archive;
    }
    const next = { ...defaults };

    (Object.keys(defaults) as WindowId[]).forEach((id) => {
      const point = migrated[id];
      if (
        point &&
        typeof point.x === 'number' &&
        typeof point.y === 'number' &&
        Number.isFinite(point.x) &&
        Number.isFinite(point.y)
      ) {
        next[id] = clampFolderPosition(point, vw, vh);
      }
    });
    return next;
  } catch {
    return defaults;
  }
}

function createInitialWindows(): WindowMap {
  return {
    about: {
      id: 'about',
      title: windowTitles.about,
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10,
    },
    projects: {
      id: 'projects',
      title: windowTitles.projects,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    gallery: {
      id: 'gallery',
      title: windowTitles.gallery,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    hobbies: {
      id: 'hobbies',
      title: windowTitles.hobbies,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    academics: {
      id: 'academics',
      title: windowTitles.academics,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    terminal: {
      id: 'terminal',
      title: windowTitles.terminal,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    contact: {
      id: 'contact',
      title: windowTitles.contact,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
    settings: {
      id: 'settings',
      title: windowTitles.settings,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 1,
    },
  };
}

export function App() {
  const [settings, setSettings] = useState<OsSettings>(readInitialSettings);
  const [autoResolvedTheme, setAutoResolvedTheme] = useState<ThemeMode>(() =>
    resolveThemeForIST(),
  );
  const theme: ThemeMode =
    settings.themeMode === 'auto' ? autoResolvedTheme : settings.themeMode;

  const [folderPositions, setFolderPositions] = useState<
    Record<WindowId, { x: number; y: number }>
  >(readInitialFolderPositions);
  const [folderLabels, setFolderLabels] = useState<FolderLabelsMap>(
    readInitialFolderLabels,
  );
  const [folderContextTarget, setFolderContextTarget] =
    useState<FolderContextTarget | null>(null);
  const [renamingFolderId, setRenamingFolderId] = useState<WindowId | null>(null);
  const [folderPropertiesId, setFolderPropertiesId] = useState<WindowId | null>(null);
  const [stickyNotes, setStickyNotes] = useState<StickyNoteItem[]>(
    readInitialStickyNotes,
  );
  const [windows, setWindows] = useState<WindowMap>(createInitialWindows);
  const [offsets, setOffsets] = useState<Record<WindowId, { x: number; y: number }>>(
    DEFAULT_OFFSETS,
  );
  const [selectedFolderId, setSelectedFolderId] = useState<WindowId | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedHobbyId, setSelectedHobbyId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Overlays: Context menu, Spotlight (⌘K / Ctrl+K), Mission Control (F3 / Alt+M), Matrix, Recruiter View, Power
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [missionControlOpen, setMissionControlOpen] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [powerState, setPowerState] = useState<PowerState>('active');
  const [shouldPlayBootChime, setShouldPlayBootChime] = useState(false);
  const [recruiterOpen, setRecruiterOpen] = useState<boolean>(() => {
    try {
      return (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('view') === 'summary'
      );
    } catch {
      return false;
    }
  });
  const [pendingTerminalCommand, setPendingTerminalCommand] = useState<{
    id: number;
    command: string;
  } | null>(null);

  // Desktop fullscreen auto-hide state
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true,
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuBarRevealed, setMenuBarRevealed] = useState(false);
  const [dockRevealed, setDockRevealed] = useState(false);
  const [dockDragging, setDockDragging] = useState(false);
  const [dockHovered, setDockHovered] = useState(false);

  const zCounterRef = useRef(10);
  const terminalCmdIdRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);
  const topHideTimerRef = useRef<number | null>(null);
  const bottomHideTimerRef = useRef<number | null>(null);
  const isMenuOpenRef = useRef(false);
  const spotlightOpenRef = useRef(false);
  const missionControlOpenRef = useRef(false);
  const contextMenuOpenRef = useRef(false);
  const folderContextOpenRef = useRef(false);
  const folderPropsOpenRef = useRef(false);
  const renamingFolderRef = useRef(false);
  const matrixOpenRef = useRef(false);
  const recruiterOpenRef = useRef(false);
  const powerStateRef = useRef<PowerState>('active');
  const shutdownTimerRef = useRef<number | null>(null);
  const menuBarRevealedRef = useRef(false);
  const dockRevealedRef = useRef(false);
  const dockDraggingRef = useRef(false);
  const dockHoveredRef = useRef(false);
  const lastPointerYRef = useRef<number | null>(null);
  const autoMaximizedProjectsRef = useRef(false);

  useEffect(() => {
    isMenuOpenRef.current = isMenuOpen;
  }, [isMenuOpen]);

  useEffect(() => {
    spotlightOpenRef.current = spotlightOpen;
  }, [spotlightOpen]);

  useEffect(() => {
    missionControlOpenRef.current = missionControlOpen;
  }, [missionControlOpen]);

  useEffect(() => {
    contextMenuOpenRef.current = contextMenuPos !== null;
  }, [contextMenuPos]);

  useEffect(() => {
    folderContextOpenRef.current = folderContextTarget !== null;
  }, [folderContextTarget]);

  useEffect(() => {
    folderPropsOpenRef.current = folderPropertiesId !== null;
  }, [folderPropertiesId]);

  useEffect(() => {
    renamingFolderRef.current = renamingFolderId !== null;
  }, [renamingFolderId]);

  // Persist custom folder display labels cleanly in localStorage.
  useEffect(() => {
    try {
      if (Object.keys(folderLabels).length === 0) {
        localStorage.removeItem(FOLDER_LABELS_STORAGE_KEY);
      } else {
        localStorage.setItem(FOLDER_LABELS_STORAGE_KEY, JSON.stringify(folderLabels));
      }
    } catch {
      // Ignore storage failures.
    }
  }, [folderLabels]);

  useEffect(() => {
    matrixOpenRef.current = matrixOpen;
  }, [matrixOpen]);

  useEffect(() => {
    recruiterOpenRef.current = recruiterOpen;
  }, [recruiterOpen]);

  useEffect(() => {
    powerStateRef.current = powerState;
  }, [powerState]);

  useEffect(() => {
    return () => {
      if (shutdownTimerRef.current !== null) {
        window.clearTimeout(shutdownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    menuBarRevealedRef.current = menuBarRevealed;
  }, [menuBarRevealed]);

  useEffect(() => {
    dockRevealedRef.current = dockRevealed;
  }, [dockRevealed]);

  useEffect(() => {
    dockDraggingRef.current = dockDragging;
  }, [dockDragging]);

  useEffect(() => {
    dockHoveredRef.current = dockHovered;
  }, [dockHovered]);

  useEffect(() => {
    document.title = `${portfolio.name} • Portfolio`;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Apply theme tokens, Tailwind dark class, browser theme-color, and persist to localStorage.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#060911' : '#dce8f6');
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, [theme]);

  // Apply persisted OS settings tokens (accent, glass intensity, reduceMotion).
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', settings.accent);
    document.documentElement.setAttribute('data-glass', settings.glassIntensity);
    document.documentElement.setAttribute(
      'data-reduce-motion',
      settings.reduceMotion ? 'true' : 'false',
    );
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage failures in restricted browsing modes.
    }
  }, [settings]);

  // Re-evaluate IST auto theme every 60s and when tab regains visibility.
  useEffect(() => {
    if (settings.themeMode !== 'auto') return;

    const refresh = () => setAutoResolvedTheme(resolveThemeForIST());
    refresh();
    const interval = window.setInterval(refresh, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [settings.themeMode]);

  // Persist sticky notes cleanly in localStorage.
  useEffect(() => {
    try {
      if (stickyNotes.length === 0) {
        localStorage.removeItem(STICKY_NOTES_STORAGE_KEY);
      } else {
        localStorage.setItem(STICKY_NOTES_STORAGE_KEY, JSON.stringify(stickyNotes));
      }
    } catch {
      // Ignore storage failures.
    }
  }, [stickyNotes]);

  // Global keyboard shortcuts: Spotlight (⌘K / Ctrl+K) and Mission Control (F3 / Alt+M).
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (powerStateRef.current !== 'active') return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setContextMenuPos(null);
        setFolderContextTarget(null);
        setFolderPropertiesId(null);
        setRenamingFolderId(null);
        setMissionControlOpen(false);
        setMatrixOpen(false);
        setSpotlightOpen((prev) => !prev);
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      if (event.key === 'F3' || (event.altKey && event.key.toLowerCase() === 'm')) {
        event.preventDefault();
        setContextMenuPos(null);
        setFolderContextTarget(null);
        setFolderPropertiesId(null);
        setRenamingFolderId(null);
        setSpotlightOpen(false);
        setMatrixOpen(false);
        setMissionControlOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Re-clamp persisted folder & sticky note positions smoothly when viewport resizes.
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) return;
      setFolderPositions((prev) => {
        const next = { ...prev };
        let changed = false;
        desktopFolders.forEach((folder) => {
          const clamped = clampFolderPosition(
            prev[folder.id],
            window.innerWidth,
            window.innerHeight,
          );
          if (clamped.x !== prev[folder.id].x || clamped.y !== prev[folder.id].y) {
            next[folder.id] = clamped;
            changed = true;
          }
        });
        return changed ? next : prev;
      });
      setStickyNotes((prev) => {
        if (prev.length === 0) return prev;
        let changed = false;
        const next = prev.map((note) => {
          const clamped = clampStickyNotePosition(
            { x: note.x, y: note.y },
            window.innerWidth,
            window.innerHeight,
          );
          if (clamped.x !== note.x || clamped.y !== note.y) {
            changed = true;
            return { ...note, ...clamped };
          }
          return note;
        });
        return changed ? next : prev;
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (topHideTimerRef.current !== null) window.clearTimeout(topHideTimerRef.current);
      if (bottomHideTimerRef.current !== null) window.clearTimeout(bottomHideTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setSettings((prev) => ({
      ...prev,
      themeMode: next,
    }));
    showToast(`Switched to ${next === 'light' ? 'Light' : 'Dark'} Mode.`);
  }, [theme, showToast]);

  const setThemeMode = useCallback(
    (mode: ThemePreference) => {
      if (mode === 'auto') {
        const resolved = resolveThemeForIST();
        setAutoResolvedTheme(resolved);
        setSettings((prev) => ({
          ...prev,
          themeMode: 'auto',
        }));
        showToast(
          `Auto theme (IST) enabled · Currently ${resolved === 'light' ? 'Light' : 'Dark'}.`,
        );
      } else {
        setSettings((prev) => ({
          ...prev,
          themeMode: mode,
        }));
        showToast(`Switched to ${mode === 'light' ? 'Light' : 'Dark'} Mode.`);
      }
    },
    [showToast],
  );

  const enableAutoTheme = useCallback(() => setThemeMode('auto'), [setThemeMode]);

  const nextZIndex = useCallback(() => {
    zCounterRef.current += 1;
    return zCounterRef.current;
  }, []);

  const activeWindowId = useMemo<WindowId | null>(() => {
    let highestId: WindowId | null = null;
    let highestZ = -1;

    (Object.keys(windows) as WindowId[]).forEach((id) => {
      const win = windows[id];
      if (
        win.isOpen &&
        !win.isMinimized &&
        !win.isMinimizing &&
        !win.isClosing &&
        win.zIndex > highestZ
      ) {
        highestZ = win.zIndex;
        highestId = id;
      }
    });

    return highestId;
  }, [windows]);

  const isFullscreenActive = useMemo(() => {
    if (!isDesktop || !activeWindowId) return false;
    const active = windows[activeWindowId];
    return (
      active.isOpen &&
      !active.isMinimized &&
      !active.isMinimizing &&
      !active.isClosing &&
      active.isMaximized
    );
  }, [isDesktop, activeWindowId, windows]);

  const shouldAutoHideMenuBar = isFullscreenActive;
  const shouldAutoHideDock = isDesktop && (isFullscreenActive || settings.dockAutoHide);

  // Unified auto-hide / edge-hover reveal logic for Menu Bar (fullscreen) and Dock (fullscreen or Dock Auto-hide).
  useEffect(() => {
    const clearTopTimer = () => {
      if (topHideTimerRef.current !== null) {
        window.clearTimeout(topHideTimerRef.current);
        topHideTimerRef.current = null;
      }
    };
    const clearBottomTimer = () => {
      if (bottomHideTimerRef.current !== null) {
        window.clearTimeout(bottomHideTimerRef.current);
        bottomHideTimerRef.current = null;
      }
    };

    if (!shouldAutoHideMenuBar) {
      clearTopTimer();
      setMenuBarRevealed(false);
    }
    if (!shouldAutoHideDock) {
      clearBottomTimer();
      setDockRevealed(false);
    }
    if (!shouldAutoHideMenuBar && !shouldAutoHideDock) {
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const y = event.clientY;
      lastPointerYRef.current = y;

      // Top edge -> Menu Bar reveal / hide (fullscreen only)
      if (shouldAutoHideMenuBar) {
        if (y <= EDGE_REVEAL_PX) {
          clearTopTimer();
          if (!menuBarRevealedRef.current) {
            setMenuBarRevealed(true);
          }
        } else if (menuBarRevealedRef.current) {
          if (y <= TOP_KEEP_PX || isMenuOpenRef.current) {
            clearTopTimer();
          } else if (topHideTimerRef.current === null) {
            topHideTimerRef.current = window.setTimeout(() => {
              topHideTimerRef.current = null;
              if (!isMenuOpenRef.current) {
                setMenuBarRevealed(false);
              }
            }, CHROME_HIDE_DELAY_MS);
          }
        }
      }

      // Bottom edge -> Dock reveal / hide (fullscreen or Dock Auto-hide on desktop)
      if (shouldAutoHideDock) {
        const vh = window.innerHeight;
        if (y >= vh - EDGE_REVEAL_PX || dockHoveredRef.current || dockDraggingRef.current) {
          clearBottomTimer();
          if (!dockRevealedRef.current) {
            setDockRevealed(true);
          }
        } else if (dockRevealedRef.current) {
          if (y >= vh - BOTTOM_KEEP_PX) {
            clearBottomTimer();
          } else if (bottomHideTimerRef.current === null) {
            bottomHideTimerRef.current = window.setTimeout(() => {
              bottomHideTimerRef.current = null;
              if (!dockHoveredRef.current && !dockDraggingRef.current) {
                setDockRevealed(false);
              }
            }, CHROME_HIDE_DELAY_MS);
          }
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      clearTopTimer();
      clearBottomTimer();
    };
  }, [shouldAutoHideMenuBar, shouldAutoHideDock]);

  // Keep Dock revealed while hovering/dragging; re-schedule hide once released outside bottom strip.
  useEffect(() => {
    if (!shouldAutoHideDock) return;
    if (dockHovered || dockDragging) {
      if (bottomHideTimerRef.current !== null) {
        window.clearTimeout(bottomHideTimerRef.current);
        bottomHideTimerRef.current = null;
      }
      if (!dockRevealed) {
        setDockRevealed(true);
      }
      return;
    }
    if (!dockRevealed) return;
    const lastY = lastPointerYRef.current;
    if (lastY === null || lastY < window.innerHeight - BOTTOM_KEEP_PX) {
      if (bottomHideTimerRef.current !== null) {
        window.clearTimeout(bottomHideTimerRef.current);
      }
      bottomHideTimerRef.current = window.setTimeout(() => {
        bottomHideTimerRef.current = null;
        if (!dockHoveredRef.current && !dockDraggingRef.current) {
          setDockRevealed(false);
        }
      }, CHROME_HIDE_DELAY_MS);
    }
  }, [shouldAutoHideDock, dockHovered, dockDragging, dockRevealed]);

  // If a Menu Bar dropdown closes while pointer is already outside top strip, hide Menu Bar cleanly.
  useEffect(() => {
    if (!isFullscreenActive || isMenuOpen || !menuBarRevealed) return;
    const lastY = lastPointerYRef.current;
    if (lastY === null || lastY > TOP_KEEP_PX) {
      if (topHideTimerRef.current !== null) {
        window.clearTimeout(topHideTimerRef.current);
      }
      topHideTimerRef.current = window.setTimeout(() => {
        topHideTimerRef.current = null;
        if (!isMenuOpenRef.current) {
          setMenuBarRevealed(false);
        }
      }, CHROME_HIDE_DELAY_MS);
    }
  }, [isFullscreenActive, isMenuOpen, menuBarRevealed]);

  const backToProjectsList = useCallback(() => {
    setSelectedProjectId(null);
    if (autoMaximizedProjectsRef.current) {
      autoMaximizedProjectsRef.current = false;
      setWindows((prev) => ({
        ...prev,
        projects: {
          ...prev.projects,
          isMaximized: false,
        },
      }));
    }
  }, []);

  // Exit Case Study (first Escape) or fullscreen (second Escape) ONLY when no lightbox/popover/dropdown consumed it.
  useEffect(() => {
    if (!isFullscreenActive || !activeWindowId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== 'Escape') return;
      if (
        isMenuOpenRef.current ||
        spotlightOpenRef.current ||
        missionControlOpenRef.current ||
        contextMenuOpenRef.current ||
        folderContextOpenRef.current ||
        folderPropsOpenRef.current ||
        renamingFolderRef.current ||
        matrixOpenRef.current ||
        recruiterOpenRef.current ||
        powerStateRef.current !== 'active'
      ) {
        return;
      }

      if (activeWindowId === 'projects' && selectedProjectId !== null) {
        backToProjectsList();
        return;
      }

      if (activeWindowId === 'projects') {
        autoMaximizedProjectsRef.current = false;
      }

      setWindows((prev) => ({
        ...prev,
        [activeWindowId]: {
          ...prev[activeWindowId],
          isMaximized: false,
        },
      }));
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreenActive, activeWindowId, selectedProjectId, backToProjectsList]);

  const openOrFocusWindow = useCallback(
    (id: WindowId) => {
      const z = nextZIndex();
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isOpen: true,
          isMinimized: false,
          isMinimizing: false,
          isClosing: false,
          zIndex: z,
        },
      }));
    },
    [nextZIndex],
  );

  const openProjectCaseStudy = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      const z = nextZIndex();
      setWindows((prev) => {
        const shouldAutoMaximize = isDesktop && !prev.projects.isMaximized;
        if (shouldAutoMaximize) {
          autoMaximizedProjectsRef.current = true;
        }
        return {
          ...prev,
          projects: {
            ...prev.projects,
            isOpen: true,
            isMinimized: false,
            isMinimizing: false,
            isClosing: false,
            isMaximized: isDesktop ? true : prev.projects.isMaximized,
            zIndex: z,
          },
        };
      });
    },
    [isDesktop, nextZIndex],
  );

  const openHobbyEntry = useCallback(
    (hobbyId: string) => {
      setSelectedHobbyId(hobbyId);
      openOrFocusWindow('hobbies');
    },
    [openOrFocusWindow],
  );

  const focusWindow = useCallback(
    (id: WindowId) => {
      setWindows((prev) => {
        const target = prev[id];
        if (
          !target.isOpen ||
          target.isMinimized ||
          target.isMinimizing ||
          target.isClosing ||
          activeWindowId === id
        ) {
          return prev;
        }
        return {
          ...prev,
          [id]: {
            ...prev[id],
            zIndex: nextZIndex(),
          },
        };
      });
    },
    [activeWindowId, nextZIndex],
  );

  const requestCloseWindow = useCallback((id: WindowId) => {
    if (id === 'projects') {
      autoMaximizedProjectsRef.current = false;
    }
    setWindows((prev) => {
      const target = prev[id];
      if (!target.isOpen || target.isClosing) return prev;
      if (target.isMinimized) {
        return {
          ...prev,
          [id]: {
            ...target,
            isOpen: false,
            isMinimized: false,
            isMaximized: false,
            isMinimizing: false,
            isClosing: false,
          },
        };
      }
      return {
        ...prev,
        [id]: {
          ...target,
          isClosing: true,
          isMinimizing: false,
        },
      };
    });
  }, []);

  const commitCloseWindow = useCallback((id: WindowId) => {
    setWindows((prev) => {
      const target = prev[id];
      if (!target.isClosing) return prev;
      return {
        ...prev,
        [id]: {
          ...target,
          isOpen: false,
          isMinimized: false,
          isMaximized: false,
          isMinimizing: false,
          isClosing: false,
        },
      };
    });
  }, []);

  const requestMinimizeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => {
      const target = prev[id];
      if (!target.isOpen || target.isMinimized || target.isMinimizing || target.isClosing) {
        return prev;
      }
      return {
        ...prev,
        [id]: {
          ...target,
          isMinimizing: true,
        },
      };
    });
  }, []);

  const commitMinimizeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => {
      const target = prev[id];
      if (!target.isMinimizing) return prev;
      return {
        ...prev,
        [id]: {
          ...target,
          isMinimized: true,
          isMinimizing: false,
        },
      };
    });
  }, []);

  const toggleMaximizeWindow = useCallback(
    (id: WindowId) => {
      if (id === 'projects') {
        autoMaximizedProjectsRef.current = false;
      }
      const z = nextZIndex();
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isMaximized: !prev[id].isMaximized,
          zIndex: z,
        },
      }));
    },
    [nextZIndex],
  );

  const updateWindowOffset = useCallback(
    (id: WindowId, next: { x: number; y: number }) => {
      setOffsets((prev) => ({
        ...prev,
        [id]: next,
      }));
    },
    [],
  );

  const hasVisibleWindows = useMemo(
    () =>
      (Object.keys(windows) as WindowId[]).some(
        (id) =>
          windows[id].isOpen &&
          !windows[id].isMinimized &&
          !windows[id].isMinimizing &&
          !windows[id].isClosing,
      ),
    [windows],
  );

  const minimizeAllWindows = useCallback(() => {
    setWindows((prev) => {
      const next = { ...prev };
      (Object.keys(next) as WindowId[]).forEach((id) => {
        if (
          next[id].isOpen &&
          !next[id].isMinimized &&
          !next[id].isMinimizing &&
          !next[id].isClosing
        ) {
          next[id] = { ...next[id], isMinimizing: true };
        }
      });
      return next;
    });
  }, []);

  const restoreAllWindows = useCallback(() => {
    setWindows((prev) => {
      const next = { ...prev };
      let hasAnyOpen = false;
      (Object.keys(next) as WindowId[]).forEach((id) => {
        if (next[id].isOpen) {
          hasAnyOpen = true;
          next[id] = {
            ...next[id],
            isMinimized: false,
            isMinimizing: false,
            isClosing: false,
          };
        }
      });

      if (!hasAnyOpen) {
        next.about = {
          ...next.about,
          isOpen: true,
          isMinimized: false,
          isMinimizing: false,
          isClosing: false,
          zIndex: nextZIndex(),
        };
      }
      return next;
    });
  }, [nextZIndex]);

  const resetLayout = useCallback(() => {
    setOffsets(DEFAULT_OFFSETS);
    setWindows((prev) => {
      const next = { ...prev };
      (Object.keys(next) as WindowId[]).forEach((id) => {
        next[id] = { ...next[id], isMaximized: false };
      });
      return next;
    });
    showToast('Window positions reset.');
  }, [showToast]);

  const handleDockAppClick = useCallback(
    (linkedWindowId: WindowId | null) => {
      setSelectedFolderId(null);

      // Desktop dock icon: minimize all visible windows, or if none are visible, open/restore ONLY About Me.
      if (linkedWindowId === null) {
        if (hasVisibleWindows) {
          minimizeAllWindows();
        } else {
          openOrFocusWindow('about');
        }
        return;
      }

      const target = windows[linkedWindowId];
      if (
        !target.isOpen ||
        target.isMinimized ||
        target.isMinimizing ||
        target.isClosing ||
        activeWindowId !== linkedWindowId
      ) {
        openOrFocusWindow(linkedWindowId);
      } else {
        requestMinimizeWindow(linkedWindowId);
      }
    },
    [
      activeWindowId,
      hasVisibleWindows,
      minimizeAllWindows,
      openOrFocusWindow,
      requestMinimizeWindow,
      windows,
    ],
  );

  const handleDownloadCV = useCallback(() => {
    if (!portfolio.resumePath) {
      showToast('No resume path configured in src/data/portfolio.ts.');
      return;
    }

    const resumeUrl = resolveAssetUrl(portfolio.resumePath);
    const link = document.createElement('a');
    link.href = resumeUrl;
    link.download = portfolio.resumeDownloadName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Downloading Resume...');
  }, [showToast]);

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(portfolio.email);
      showToast(`Copied ${portfolio.email}`);
    } catch {
      showToast(`Email: ${portfolio.email}`);
    }
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<OsSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReorderDock = useCallback((nextOrder: string[]) => {
    setSettings((prev) => ({
      ...prev,
      dockOrder: normalizeDockOrder(nextOrder, DEFAULT_DOCK_ORDER),
    }));
  }, []);

  const handleDockDraggingChange = useCallback((dragging: boolean) => {
    setDockDragging(dragging);
  }, []);

  const handleDockHoverChange = useCallback((hovered: boolean) => {
    setDockHovered(hovered);
  }, []);

  const handleFolderMoveCommit = useCallback(
    (id: WindowId, nextPos: { x: number; y: number }) => {
      setFolderPositions((prev) => {
        const clamped = clampFolderPosition(
          nextPos,
          window.innerWidth,
          window.innerHeight,
        );
        const updated = { ...prev, [id]: clamped };
        try {
          const persistMap: FolderPositionsMap = {};
          desktopFolders.forEach((folder) => {
            persistMap[folder.id] = updated[folder.id];
          });
          localStorage.setItem(FOLDER_POS_STORAGE_KEY, JSON.stringify(persistMap));
        } catch {
          // Ignore storage failures.
        }
        return updated;
      });
    },
    [],
  );

  const resetFolderPositions = useCallback(() => {
    const defaults = getDefaultFolderPositions(window.innerWidth, window.innerHeight);
    setFolderPositions(defaults);
    try {
      localStorage.removeItem(FOLDER_POS_STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
    showToast('Desktop folder positions reset.');
  }, [showToast]);

  const handleResetSingleFolderPosition = useCallback(
    (id: WindowId) => {
      const defaults = getDefaultFolderPositions(window.innerWidth, window.innerHeight);
      setFolderPositions((prev) => {
        const updated = { ...prev, [id]: defaults[id] };
        try {
          const persistMap: FolderPositionsMap = {};
          desktopFolders.forEach((folder) => {
            persistMap[folder.id] = updated[folder.id];
          });
          localStorage.setItem(FOLDER_POS_STORAGE_KEY, JSON.stringify(persistMap));
        } catch {
          // Ignore storage failures.
        }
        return updated;
      });
      showToast('Reset position');
    },
    [showToast],
  );

  const handleFolderContextMenu = useCallback(
    (payload: FolderContextTarget) => {
      setContextMenuPos(null);
      setRenamingFolderId(null);
      setFolderContextTarget(payload);
    },
    [],
  );

  const handleStartFolderRename = useCallback((id: WindowId) => {
    setFolderContextTarget(null);
    setContextMenuPos(null);
    setSelectedFolderId(id);
    setRenamingFolderId(id);
  }, []);

  const handleFolderRenameCommit = useCallback(
    (id: WindowId, rawNextLabel: string) => {
      setRenamingFolderId(null);
      const folder = DESKTOP_FOLDER_MAP.get(id);
      if (!folder) return;
      const cleaned = rawNextLabel.trim().slice(0, MAX_FOLDER_LABEL_LENGTH);
      if (!cleaned) return;
      const current = folderLabels[id] ?? folder.label;
      if (cleaned === current) return;

      if (cleaned === folder.label) {
        setFolderLabels((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        showToast(`Restored "${folder.label}"`);
        return;
      }

      setFolderLabels((prev) => ({ ...prev, [id]: cleaned }));
      showToast(`Renamed to "${cleaned}"`);
    },
    [folderLabels, showToast],
  );

  const handleResetFolderName = useCallback(
    (id: WindowId) => {
      const folder = DESKTOP_FOLDER_MAP.get(id);
      if (!folder) return;
      setFolderLabels((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      showToast(`Restored "${folder.label}"`);
    },
    [showToast],
  );

  const handleCopyFolderPath = useCallback(
    async (_id: WindowId, displayLabel: string) => {
      const folderPath = `~/Desktop/${displayLabel}`;
      try {
        await navigator.clipboard.writeText(folderPath);
        showToast('Copied path');
      } catch {
        showToast(`Path: ${folderPath}`);
      }
    },
    [showToast],
  );

  const handleOpenFolderProperties = useCallback((id: WindowId) => {
    if (powerStateRef.current !== 'active') return;
    setFolderContextTarget(null);
    setContextMenuPos(null);
    setFolderPropertiesId(id);
  }, []);

  const resetAllSettings = useCallback(() => {
    setSettings(DEFAULT_OS_SETTINGS);
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    } catch {
      // Ignore storage failures.
    }
    showToast('Settings restored to defaults.');
  }, [showToast]);

  const cycleWallpaper = useCallback(() => {
    setSettings((prev) => {
      const idx = WALLPAPER_CYCLE.indexOf(prev.wallpaperChoice);
      const next =
        WALLPAPER_CYCLE[(idx === -1 ? 0 : idx + 1) % WALLPAPER_CYCLE.length];
      showToast(`Wallpaper: ${WALLPAPER_LABELS[next]}`);
      return { ...prev, wallpaperChoice: next };
    });
  }, [showToast]);

  const addStickyNote = useCallback(
    (anchor?: { x: number; y: number }) => {
      setStickyNotes((prev) => {
        if (prev.length >= MAX_STICKY_NOTES) {
          showToast(`Maximum of ${MAX_STICKY_NOTES} sticky notes reached.`);
          return prev;
        }
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const baseX = anchor ? anchor.x : vw - 226 - prev.length * 16;
        const baseY = anchor ? anchor.y : 180 + prev.length * 24;
        const pos = clampStickyNotePosition({ x: baseX, y: baseY }, vw, vh);
        return [
          ...prev,
          {
            id: `note-${Date.now()}-${prev.length}`,
            text: '',
            x: pos.x,
            y: pos.y,
          },
        ];
      });
    },
    [showToast],
  );

  const updateStickyNoteText = useCallback((id: string, text: string) => {
    setStickyNotes((prev) =>
      prev.map((note) => (note.id === id ? { ...note, text } : note)),
    );
  }, []);

  const moveStickyNoteCommit = useCallback(
    (id: string, next: { x: number; y: number }) => {
      setStickyNotes((prev) =>
        prev.map((note) => (note.id === id ? { ...note, ...next } : note)),
      );
    },
    [],
  );

  const deleteStickyNote = useCallback((id: string) => {
    setStickyNotes((prev) => prev.filter((note) => note.id !== id));
  }, []);

  const runInTerminal = useCallback(
    (command: string) => {
      const id = terminalCmdIdRef.current++;
      setPendingTerminalCommand({ id, command });
      openOrFocusWindow('terminal');
    },
    [openOrFocusWindow],
  );

  const openRecruiterView = useCallback(() => {
    setContextMenuPos(null);
    setSpotlightOpen(false);
    setMissionControlOpen(false);
    setRecruiterOpen(true);
  }, []);

  const closeRecruiterView = useCallback(() => {
    setRecruiterOpen(false);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('view') === 'summary') {
        url.searchParams.delete('view');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      // Ignore restricted history APIs.
    }
  }, []);

  const resetDesktopWindows = useCallback(() => {
    autoMaximizedProjectsRef.current = false;
    setContextMenuPos(null);
    setSpotlightOpen(false);
    setMissionControlOpen(false);
    setMatrixOpen(false);
    setRecruiterOpen(false);
    setSelectedFolderId(null);
    setSelectedProjectId(null);
    setSelectedHobbyId(null);
    setOffsets(DEFAULT_OFFSETS);
    setWindows(() => {
      const next = createInitialWindows();
      (Object.keys(next) as WindowId[]).forEach((id) => {
        next[id] = {
          ...next[id],
          isOpen: false,
          isMinimized: false,
          isMaximized: false,
          isMinimizing: false,
          isClosing: false,
          zIndex: 1,
        };
      });
      return next;
    });
  }, []);

  const handleForceQuitActive = useCallback(() => {
    if (!activeWindowId) return;
    const closedTitle = windowTitles[activeWindowId];
    if (activeWindowId === 'projects') {
      autoMaximizedProjectsRef.current = false;
    }
    setWindows((prev) => ({
      ...prev,
      [activeWindowId]: {
        ...prev[activeWindowId],
        isOpen: false,
        isMinimized: false,
        isMaximized: false,
        isMinimizing: false,
        isClosing: false,
      },
    }));
    showToast(`Closed ${closedTitle}`);
  }, [activeWindowId, showToast]);

  const handleRequestPower = useCallback(
    (next: Extract<PowerState, 'confirm-sleep' | 'confirm-restart' | 'confirm-shutdown'>) => {
      setContextMenuPos(null);
      setFolderContextTarget(null);
      setFolderPropertiesId(null);
      setRenamingFolderId(null);
      setSpotlightOpen(false);
      setMissionControlOpen(false);
      setMatrixOpen(false);
      setPowerState(next);
    },
    [],
  );

  const handleConfirmSleep = useCallback(() => {
    setPowerState('sleeping');
  }, []);

  const handleConfirmRestart = useCallback(() => {
    resetDesktopWindows();
    setShouldPlayBootChime(true);
    setPowerState('booting');
  }, [resetDesktopWindows]);

  const handleConfirmShutDown = useCallback(() => {
    resetDesktopWindows();
    setPowerState('shutting-down');
    if (shutdownTimerRef.current !== null) {
      window.clearTimeout(shutdownTimerRef.current);
    }
    shutdownTimerRef.current = window.setTimeout(() => {
      shutdownTimerRef.current = null;
      setPowerState('shutdown');
    }, 450);
  }, [resetDesktopWindows]);

  const handleTurnOnFromShutDown = useCallback(() => {
    setShouldPlayBootChime(true);
    setPowerState('booting');
  }, []);

  const handleBootComplete = useCallback(() => {
    setPowerState('active');
  }, []);

  const handleDesktopContextMenu = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!isDesktop) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'main, header, nav, button, a, input, textarea, [data-sticky-note], [data-no-context-menu], [role="dialog"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      setFolderContextTarget(null);
      setContextMenuPos({ x: event.clientX, y: event.clientY });
    },
    [isDesktop],
  );

  const hideMenuBar = shouldAutoHideMenuBar && !menuBarRevealed;
  const hideDock = shouldAutoHideDock && !dockRevealed;
  const isResolvedWallpaperDark =
    settings.wallpaperChoice === 'custom-dark' ||
    settings.wallpaperChoice === 'midnight-mesh';
  const isWallpaperLight = !isResolvedWallpaperDark;
  const forceLightMenuBarInk = theme === 'light' && isResolvedWallpaperDark;

  const contextFolder = folderContextTarget
    ? (DESKTOP_FOLDER_MAP.get(folderContextTarget.folderId) ?? null)
    : null;
  const propertiesFolder = folderPropertiesId
    ? (DESKTOP_FOLDER_MAP.get(folderPropertiesId) ?? null)
    : null;

  return (
    <div
      onClick={() => {
        setSelectedFolderId(null);
        setContextMenuPos(null);
        setFolderContextTarget(null);
      }}
      onContextMenu={handleDesktopContextMenu}
      className="relative h-[100dvh] min-h-[100dvh] w-screen overflow-hidden text-slate-900 dark:text-slate-100"
    >
      {/* Decoupled wallpaper layer (changes strictly via wallpaper selector / Change Wallpaper) */}
      <Wallpaper
        wallpaperChoice={settings.wallpaperChoice}
        wallpaperDim={settings.wallpaperDim}
      />

      {/* Desktop draggable folders (persisted across refreshes via localStorage) */}
      <div
        aria-label="Desktop folders"
        className="pointer-events-none fixed inset-0 z-10 hidden md:block"
      >
        {desktopFolders.map((folder) => (
          <div key={folder.id} className="pointer-events-auto">
            <DesktopFolder
              folder={folder}
              displayLabel={folderLabels[folder.id] ?? folder.label}
              isSelected={selectedFolderId === folder.id}
              showLabel={settings.showFolderLabels}
              isWallpaperLight={isWallpaperLight}
              isRenaming={renamingFolderId === folder.id}
              position={folderPositions[folder.id]}
              onSelect={setSelectedFolderId}
              onOpen={openOrFocusWindow}
              onMoveCommit={handleFolderMoveCommit}
              onContextMenu={handleFolderContextMenu}
              onRenameCommit={handleFolderRenameCommit}
              onRenameCancel={() => setRenamingFolderId(null)}
            />
          </div>
        ))}
      </div>

      {/* Mobile / tablet compact non-draggable folder row */}
      <div
        aria-label="Desktop folders"
        className="no-scrollbar fixed inset-x-0 top-9 z-10 flex items-start justify-between gap-0.5 overflow-x-auto px-2 py-1 sm:justify-center sm:gap-2 md:hidden"
      >
        {desktopFolders.map((folder) => (
          <DesktopFolder
            key={folder.id}
            folder={folder}
            displayLabel={folderLabels[folder.id] ?? folder.label}
            isSelected={selectedFolderId === folder.id}
            showLabel={settings.showFolderLabels}
            isWallpaperLight={isWallpaperLight}
            isRenaming={renamingFolderId === folder.id}
            onSelect={setSelectedFolderId}
            onOpen={openOrFocusWindow}
            onContextMenu={handleFolderContextMenu}
            onRenameCommit={handleFolderRenameCommit}
            onRenameCancel={() => setRenamingFolderId(null)}
          />
        ))}
      </div>

      {/* Optional desktop sticky notes (starts empty until user creates one) */}
      {stickyNotes.length > 0 && (
        <div
          aria-label="Desktop sticky notes"
          className="pointer-events-none fixed inset-0 z-[15] hidden md:block"
        >
          {stickyNotes.map((note) => (
            <StickyNoteWidget
              key={note.id}
              note={note}
              onChangeText={updateStickyNoteText}
              onMoveCommit={moveStickyNoteCommit}
              onDelete={deleteStickyNote}
            />
          ))}
        </div>
      )}

      {/* Isolated stacking context so no window zIndex can cover revealed Menu Bar / Dock */}
      <main className="relative z-20">
        <AboutWindow
          windowState={windows.about}
          isActive={activeWindowId === 'about'}
          offset={offsets.about}
          onFocus={() => focusWindow('about')}
          onClose={() => requestCloseWindow('about')}
          onCommitClose={() => commitCloseWindow('about')}
          onMinimize={() => requestMinimizeWindow('about')}
          onCommitMinimize={() => commitMinimizeWindow('about')}
          onToggleMaximize={() => toggleMaximizeWindow('about')}
          onMoveOffset={(next) => updateWindowOffset('about', next)}
          onShowToast={showToast}
          onOpenContact={() => openOrFocusWindow('contact')}
        />

        <ProjectsWindow
          windowState={windows.projects}
          isActive={activeWindowId === 'projects'}
          offset={offsets.projects}
          selectedProjectId={selectedProjectId}
          onOpenProjectCaseStudy={openProjectCaseStudy}
          onBackToProjects={backToProjectsList}
          onSwitchProject={setSelectedProjectId}
          onFocus={() => focusWindow('projects')}
          onClose={() => requestCloseWindow('projects')}
          onCommitClose={() => commitCloseWindow('projects')}
          onMinimize={() => requestMinimizeWindow('projects')}
          onCommitMinimize={() => commitMinimizeWindow('projects')}
          onToggleMaximize={() => toggleMaximizeWindow('projects')}
          onMoveOffset={(next) => updateWindowOffset('projects', next)}
        />

        <GalleryWindow
          windowState={windows.gallery}
          isActive={activeWindowId === 'gallery'}
          offset={offsets.gallery}
          onFocus={() => focusWindow('gallery')}
          onClose={() => requestCloseWindow('gallery')}
          onCommitClose={() => commitCloseWindow('gallery')}
          onMinimize={() => requestMinimizeWindow('gallery')}
          onCommitMinimize={() => commitMinimizeWindow('gallery')}
          onToggleMaximize={() => toggleMaximizeWindow('gallery')}
          onMoveOffset={(next) => updateWindowOffset('gallery', next)}
        />

        <HobbiesWindow
          windowState={windows.hobbies}
          isActive={activeWindowId === 'hobbies'}
          offset={offsets.hobbies}
          selectedHobbyId={selectedHobbyId}
          onSelectHobby={setSelectedHobbyId}
          onFocus={() => focusWindow('hobbies')}
          onClose={() => requestCloseWindow('hobbies')}
          onCommitClose={() => commitCloseWindow('hobbies')}
          onMinimize={() => requestMinimizeWindow('hobbies')}
          onCommitMinimize={() => commitMinimizeWindow('hobbies')}
          onToggleMaximize={() => toggleMaximizeWindow('hobbies')}
          onMoveOffset={(next) => updateWindowOffset('hobbies', next)}
        />

        <Suspense fallback={null}>
          <AcademicsWindow
            windowState={windows.academics}
            isActive={activeWindowId === 'academics'}
            offset={offsets.academics}
            onFocus={() => focusWindow('academics')}
            onClose={() => requestCloseWindow('academics')}
            onCommitClose={() => commitCloseWindow('academics')}
            onMinimize={() => requestMinimizeWindow('academics')}
            onCommitMinimize={() => commitMinimizeWindow('academics')}
            onToggleMaximize={() => toggleMaximizeWindow('academics')}
            onMoveOffset={(next) => updateWindowOffset('academics', next)}
          />
        </Suspense>

        <TerminalWindow
          windowState={windows.terminal}
          isActive={activeWindowId === 'terminal'}
          offset={offsets.terminal}
          theme={theme}
          reduceMotion={settings.reduceMotion}
          onToggleTheme={toggleTheme}
          onOpenWindow={openOrFocusWindow}
          onOpenMatrix={() => setMatrixOpen(true)}
          onOpenSummary={openRecruiterView}
          onShowToast={showToast}
          pendingCommand={pendingTerminalCommand}
          onConsumePendingCommand={() => setPendingTerminalCommand(null)}
          onFocus={() => focusWindow('terminal')}
          onClose={() => requestCloseWindow('terminal')}
          onCommitClose={() => commitCloseWindow('terminal')}
          onMinimize={() => requestMinimizeWindow('terminal')}
          onCommitMinimize={() => commitMinimizeWindow('terminal')}
          onToggleMaximize={() => toggleMaximizeWindow('terminal')}
          onMoveOffset={(next) => updateWindowOffset('terminal', next)}
        />

        <ContactWindow
          windowState={windows.contact}
          isActive={activeWindowId === 'contact'}
          offset={offsets.contact}
          onFocus={() => focusWindow('contact')}
          onClose={() => requestCloseWindow('contact')}
          onCommitClose={() => commitCloseWindow('contact')}
          onMinimize={() => requestMinimizeWindow('contact')}
          onCommitMinimize={() => commitMinimizeWindow('contact')}
          onToggleMaximize={() => toggleMaximizeWindow('contact')}
          onMoveOffset={(next) => updateWindowOffset('contact', next)}
          onCopyEmail={handleCopyEmail}
          onShowToast={showToast}
        />

        <Suspense fallback={null}>
          <SettingsWindow
            windowState={windows.settings}
            isActive={activeWindowId === 'settings'}
            offset={offsets.settings}
            theme={theme}
            isMuted={isMuted}
            settings={settings}
            onChangeThemeMode={setThemeMode}
            onToggleMute={() => {
              const next = !isMuted;
              setIsMuted(next);
              showToast(next ? 'Audio muted.' : 'Audio enabled.');
            }}
            onUpdateSettings={updateSettings}
            onResetFolderPositions={resetFolderPositions}
            onResetAllSettings={resetAllSettings}
            onShowToast={showToast}
            onFocus={() => focusWindow('settings')}
            onClose={() => requestCloseWindow('settings')}
            onCommitClose={() => commitCloseWindow('settings')}
            onMinimize={() => requestMinimizeWindow('settings')}
            onCommitMinimize={() => commitMinimizeWindow('settings')}
            onToggleMaximize={() => toggleMaximizeWindow('settings')}
            onMoveOffset={(next) => updateWindowOffset('settings', next)}
          />
        </Suspense>
      </main>

      {/* Top Liquid Glass menu bar (auto-hides during desktop fullscreen) */}
      <MenuBar
        theme={theme}
        themeMode={settings.themeMode}
        forceLightInk={forceLightMenuBarInk}
        onToggleTheme={toggleTheme}
        onEnableAutoTheme={enableAutoTheme}
        onOpenSpotlight={() => {
          setContextMenuPos(null);
          setMissionControlOpen(false);
          setSpotlightOpen(true);
        }}
        onOpenMissionControl={() => {
          setContextMenuPos(null);
          setSpotlightOpen(false);
          setMissionControlOpen((prev) => !prev);
        }}
        onOpenSummary={openRecruiterView}
        activeWindowId={activeWindowId}
        isHidden={hideMenuBar}
        onMenuOpenChange={setIsMenuOpen}
        isMuted={isMuted}
        onToggleMute={() => {
          const next = !isMuted;
          setIsMuted(next);
          showToast(next ? 'Audio muted.' : 'Audio enabled.');
        }}
        onOpenWindow={openOrFocusWindow}
        onCloseActiveWindow={() => {
          if (activeWindowId) requestCloseWindow(activeWindowId);
        }}
        onMinimizeAll={minimizeAllWindows}
        onRestoreAll={restoreAllWindows}
        onResetLayout={resetLayout}
        onResetFolderPositions={resetFolderPositions}
        onDownloadCV={handleDownloadCV}
        onCopyEmail={handleCopyEmail}
        onForceQuitActive={handleForceQuitActive}
        onRequestPower={handleRequestPower}
        onShowToast={showToast}
      />

      {/* Right-click Desktop Context Menu (>= 768px) */}
      {isDesktop && (
        <DesktopContextMenu
          position={contextMenuPos}
          theme={theme}
          onClose={() => setContextMenuPos(null)}
          onToggleTheme={toggleTheme}
          onCycleWallpaper={cycleWallpaper}
          onNewStickyNote={() => addStickyNote(contextMenuPos ?? undefined)}
          onTidyDesktop={resetFolderPositions}
          onOpenTerminal={() => openOrFocusWindow('terminal')}
          onShowToast={showToast}
        />
      )}

      {/* Right-click Desktop Folder Context Menu */}
      {folderContextTarget && (
        <Suspense fallback={null}>
          <FolderContextMenu
            target={folderContextTarget}
            displayLabel={
              contextFolder ? (folderLabels[contextFolder.id] ?? contextFolder.label) : ''
            }
            isRenamed={Boolean(contextFolder && folderLabels[contextFolder.id])}
            onClose={() => setFolderContextTarget(null)}
            onOpen={openOrFocusWindow}
            onRename={handleStartFolderRename}
            onResetName={handleResetFolderName}
            onGetInfo={handleOpenFolderProperties}
            onCopyPath={(id, label) => {
              void handleCopyFolderPath(id, label);
            }}
            onResetPosition={handleResetSingleFolderPosition}
          />
        </Suspense>
      )}

      {/* Centered Get Info / Properties Modal */}
      {powerState === 'active' && propertiesFolder && (
        <Suspense fallback={null}>
          <FolderPropertiesModal
            folder={propertiesFolder}
            displayLabel={folderLabels[propertiesFolder.id] ?? propertiesFolder.label}
            isRenamed={Boolean(folderLabels[propertiesFolder.id])}
            onClose={() => setFolderPropertiesId(null)}
            onOpen={openOrFocusWindow}
            onRename={handleStartFolderRename}
            onResetName={handleResetFolderName}
          />
        </Suspense>
      )}

      {/* Focus Timer & Synthesized Ambient Sound desktop widget */}
      <FocusWidget
        isMuted={isMuted}
        isHidden={
          isFullscreenActive ||
          !settings.showFocusWidget ||
          recruiterOpen ||
          missionControlOpen ||
          matrixOpen
        }
        onShowToast={showToast}
      />

      {/* Floating ⌘K / Ctrl+K Spotlight Modal */}
      <SpotlightModal
        isOpen={spotlightOpen}
        theme={theme}
        onClose={() => setSpotlightOpen(false)}
        onOpenWindow={openOrFocusWindow}
        onOpenProject={openProjectCaseStudy}
        onOpenHobby={openHobbyEntry}
        onToggleTheme={toggleTheme}
        onEnableAutoTheme={enableAutoTheme}
        onOpenMissionControl={() => setMissionControlOpen(true)}
        onOpenSummary={openRecruiterView}
        onTidyDesktop={resetFolderPositions}
        onNewStickyNote={() => addStickyNote()}
        onRunInTerminal={runInTerminal}
        onShowToast={showToast}
      />

      {/* Mission Control all-windows overview (F3 / Alt+M / Menu Bar icon) */}
      <MissionControl
        isOpen={missionControlOpen}
        windows={windows}
        activeWindowId={activeWindowId}
        onClose={() => setMissionControlOpen(false)}
        onSelectWindow={openOrFocusWindow}
        onCloseWindow={requestCloseWindow}
      />

      {/* Recruiter View single-sheet summary (?view=summary / Summary pill) */}
      <Suspense fallback={null}>
        <RecruiterView
          isOpen={recruiterOpen}
          onClose={closeRecruiterView}
          onOpenProject={(projectId) => {
            closeRecruiterView();
            openProjectCaseStudy(projectId);
          }}
          onCopyEmail={handleCopyEmail}
          onShowToast={showToast}
        />

        {/* Terminal Matrix rain overlay */}
        <MatrixOverlay
          isOpen={matrixOpen}
          reduceMotion={settings.reduceMotion}
          onClose={() => setMatrixOpen(false)}
        />
      </Suspense>

      {/* System Power dialogs, Sleep / Shut Down screens & Boot sequence */}
      {powerState !== 'active' && (
        <Suspense fallback={null}>
          <SystemPowerOverlay
            powerState={powerState}
            isMuted={isMuted}
            reduceMotion={settings.reduceMotion}
            shouldPlayBootChime={shouldPlayBootChime}
            onBootChimeConsumed={() => setShouldPlayBootChime(false)}
            onCancel={() => setPowerState('active')}
            onConfirmSleep={handleConfirmSleep}
            onConfirmRestart={handleConfirmRestart}
            onConfirmShutDown={handleConfirmShutDown}
            onWakeFromSleep={() => setPowerState('active')}
            onTurnOnFromShutDown={handleTurnOnFromShutDown}
            onBootComplete={handleBootComplete}
          />
        </Suspense>
      )}

      {/* Lightweight Liquid Glass toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="liquid-glass-popover animate-toast-enter fixed bottom-28 left-1/2 z-[1100] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
        >
          <Info className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* Thin bottom-edge reveal zone for desktop Dock auto-hide / fullscreen */}
      {shouldAutoHideDock && hideDock && (
        <div
          aria-hidden="true"
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') {
              if (bottomHideTimerRef.current !== null) {
                window.clearTimeout(bottomHideTimerRef.current);
                bottomHideTimerRef.current = null;
              }
              setDockRevealed(true);
            }
          }}
          className="fixed right-0 bottom-0 left-0 z-[940] h-3"
        />
      )}

      {/* Floating Liquid Glass bottom dock (auto-hides on desktop fullscreen or Dock Auto-hide) */}
      <Dock
        windows={windows}
        activeWindowId={activeWindowId}
        hasVisibleWindows={hasVisibleWindows}
        isHidden={hideDock}
        isOverFullscreen={isFullscreenActive}
        magnificationEnabled={settings.dockMagnification}
        magnificationLevel={settings.dockMagnificationLevel}
        showIndicators={settings.dockShowIndicators}
        showTooltips={settings.dockShowTooltips}
        reduceMotion={settings.reduceMotion}
        dockSize={settings.dockSize}
        dockOrder={settings.dockOrder}
        onDockAppClick={handleDockAppClick}
        onReorderDock={handleReorderDock}
        onDraggingChange={handleDockDraggingChange}
        onHoverChange={handleDockHoverChange}
      />
    </div>
  );
}
