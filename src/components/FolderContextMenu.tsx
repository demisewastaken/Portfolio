import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Copy,
  FolderOpen,
  Info,
  LocateFixed,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import type { WindowId } from '../types/window';

export interface FolderContextTarget {
  folderId: WindowId;
  x: number;
  y: number;
}

interface FolderContextMenuProps {
  target: FolderContextTarget | null;
  displayLabel: string;
  isRenamed: boolean;
  onClose: () => void;
  onOpen: (id: WindowId) => void;
  onRename: (id: WindowId) => void;
  onResetName: (id: WindowId) => void;
  onGetInfo: (id: WindowId) => void;
  onCopyPath: (id: WindowId, displayLabel: string) => void;
  onResetPosition: (id: WindowId) => void;
}

const ESTIMATED_MENU_WIDTH = 216;
const ESTIMATED_MENU_HEIGHT = 236;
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

export function FolderContextMenu({
  target,
  displayLabel,
  isRenamed,
  onClose,
  onOpen,
  onRename,
  onResetName,
  onGetInfo,
  onCopyPath,
  onResetPosition,
}: FolderContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [measuredSize, setMeasuredSize] = useState<{ w: number; h: number }>({
    w: ESTIMATED_MENU_WIDTH,
    h: ESTIMATED_MENU_HEIGHT,
  });

  useLayoutEffect(() => {
    if (!target || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const nextW = Math.ceil(rect.width);
      const nextH = Math.ceil(rect.height);
      setMeasuredSize((prev) =>
        prev.w === nextW && prev.h === nextH ? prev : { w: nextW, h: nextH },
      );
    }
  }, [target, isRenamed]);

  useEffect(() => {
    if (!target) return;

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
  }, [target, onClose]);

  if (!target || typeof document === 'undefined') return null;

  const clamped = clampMenuPosition(
    target.x,
    target.y,
    measuredSize.w,
    measuredSize.h,
  );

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
        key={`${target.folderId}-${target.x}-${target.y}`}
        role="menu"
        aria-label={`${displayLabel} folder actions`}
        className="liquid-glass-popover animate-overlay-in origin-top-left rounded-xl p-1.5"
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpen(target.folderId);
          }}
          className={itemClass}
        >
          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>Open</span>
        </button>

        <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onRename(target.folderId);
          }}
          className={itemClass}
        >
          <Pencil className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Rename</span>
        </button>

        {isRenamed && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClose();
              onResetName(target.folderId);
            }}
            className={itemClass}
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
            <span>Reset Name</span>
          </button>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onGetInfo(target.folderId);
          }}
          className={itemClass}
        >
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span className="flex-1">Get Info</span>
          <span className="text-[10.5px] font-normal text-slate-400 dark:text-slate-500">
            ⌘I
          </span>
        </button>

        <div className="my-1 h-px bg-slate-900/10 dark:bg-white/10" />

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onCopyPath(target.folderId, displayLabel);
          }}
          className={itemClass}
        >
          <Copy className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Copy Path</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onResetPosition(target.folderId);
          }}
          className={itemClass}
        >
          <LocateFixed className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <span>Reset Position</span>
        </button>
      </div>
    </div>,
    document.body,
  );
}
