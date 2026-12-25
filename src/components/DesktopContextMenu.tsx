import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  StickyNote,
  Sun,
  Terminal,
} from 'lucide-react';
import { portfolio, resolveAssetUrl, type ThemeMode } from '../data/portfolio';

interface DesktopContextMenuProps {
  position: { x: number; y: number } | null;
  theme: ThemeMode;
  onClose: () => void;
  onToggleTheme: () => void;
  onCycleWallpaper: () => void;
  onNewStickyNote: () => void;
  onTidyDesktop: () => void;
  onOpenTerminal: () => void;
  onShowToast?: (message: string) => void;
}

const ESTIMATED_MENU_WIDTH = 228;
const ESTIMATED_MENU_HEIGHT = 248;
const MENU_BAR_BOTTOM_PX = 32;
const VIEWPORT_PADDING_PX = 8;

function clampMenuPosition(
  rawX: number,
  rawY: number,
  menuWidth: number,
  menuHeight: number,
): { x: number; y: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const left = Math.max(
    VIEWPORT_PADDING_PX,
    Math.min(rawX, vw - menuWidth - VIEWPORT_PADDING_PX),
  );
  const top = Math.max(
    MENU_BAR_BOTTOM_PX + 6,
    Math.min(rawY, vh - menuHeight - VIEWPORT_PADDING_PX),
  );
  return { x: Math.round(left), y: Math.round(top) };
}

export function DesktopContextMenu({
  position,
  theme,
  onClose,
  onToggleTheme,
  onCycleWallpaper,
  onNewStickyNote,
  onTidyDesktop,
  onOpenTerminal,
  onShowToast,
}: DesktopContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = useState<{ w: number; h: number }>({
    w: ESTIMATED_MENU_WIDTH,
    h: ESTIMATED_MENU_HEIGHT,
  });

  useLayoutEffect(() => {
    if (!position || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nextW = Math.ceil(rect.width);
      const nextH = Math.ceil(rect.height);
      setMeasuredSize((prev) =>
        prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH },
      );
    }
  }, [position, theme]);

  useEffect(() => {
    if (!position) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };

    const handleDismiss = () => onClose();

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('blur', handleDismiss);
    window.addEventListener('scroll', handleDismiss, true);
    window.addEventListener('resize', handleDismiss);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('blur', handleDismiss);
      window.removeEventListener('scroll', handleDismiss, true);
      window.removeEventListener('resize', handleDismiss);
    };
  }, [position, onClose]);

  if (!position || typeof document === 'undefined') return null;

  const clamped = clampMenuPosition(
    position.x,
    position.y,
    measuredSize.w,
    measuredSize.h,
  );
  const resumeUrl = portfolio.resumePath ? resolveAssetUrl(portfolio.resumePath) : null;

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium text-slate-800 transition-colors hover:bg-[var(--accent-soft)] hover:text-slate-950 dark:text-slate-100 dark:hover:bg-white/14 dark:hover:text-white';

  // Separate fixed left/top positioning (outer node) from animate-overlay-in transform (inner node)
  // so @keyframes overlay-fade-in (forwards) can never overwrite menu coordinates back to (0, 0).
  return createPortal(
    <div
      ref={menuRef}
      data-no-context-menu="true"
      onContextMenu={(event) => event.preventDefault()}
      style={{
        left: `${clamped.x}px`,
        top: `${clamped.y}px`,
        width: `${ESTIMATED_MENU_WIDTH}px`,
      }}
      className="pointer-events-auto fixed z-[1040] select-none"
    >
      <div
        key={`${position.x}-${position.y}`}
        role="menu"
        aria-label="Desktop actions"
        className="liquid-glass-popover animate-overlay-in origin-top-left rounded-xl p-1.5"
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onToggleTheme();
            onClose();
          }}
          className={itemClass}
        >
          {theme === 'light' ? (
            <Moon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          ) : (
            <Sun className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          )}
          <span>{theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onCycleWallpaper();
            onClose();
          }}
          className={itemClass}
        >
          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Change Wallpaper</span>
        </button>

        <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onNewStickyNote();
            onClose();
          }}
          className={itemClass}
        >
          <StickyNote className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
          <span>New Sticky Note</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onTidyDesktop();
            onClose();
          }}
          className={itemClass}
        >
          <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Tidy Up Desktop</span>
        </button>

        <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenTerminal();
            onClose();
          }}
          className={itemClass}
        >
          <Terminal className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Open Terminal</span>
        </button>

        {resumeUrl && (
          <a
            role="menuitem"
            href={resumeUrl}
            download={portfolio.resumeDownloadName}
            onClick={() => {
              onShowToast?.('Downloading Resume...');
              onClose();
            }}
            className={itemClass}
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span>Download Resume (PDF)</span>
          </a>
        )}
      </div>
    </div>,
    document.body,
  );
}
