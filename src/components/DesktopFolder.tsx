import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { type DesktopFolderConfig, type FolderIconBadge } from '../data/portfolio';
import type { WindowId } from '../types/window';

const DRAG_THRESHOLD_PX = 5;
export const DESKTOP_FOLDER_WIDTH = 86;
export const DESKTOP_FOLDER_HEIGHT = 96;
export const MAX_FOLDER_LABEL_LENGTH = 24;

interface DesktopFolderProps {
  folder: DesktopFolderConfig;
  /** Optional custom desktop display label (never mutates WindowId or Dock IDs). */
  displayLabel?: string;
  isSelected: boolean;
  showLabel?: boolean;
  /** True when the active wallpaper is bright/misty (independent of UI theme). */
  isWallpaperLight?: boolean;
  /** True when inline rename input is active for this folder. */
  isRenaming?: boolean;
  /** Viewport-absolute coordinates used when rendered in draggable desktop mode (`>= 768px`). */
  position?: { x: number; y: number };
  onSelect: (id: WindowId) => void;
  onOpen: (id: WindowId) => void;
  onMoveCommit?: (id: WindowId, next: { x: number; y: number }) => void;
  onContextMenu?: (payload: { folderId: WindowId; x: number; y: number }) => void;
  onRenameCommit?: (id: WindowId, nextLabel: string) => void;
  onRenameCancel?: () => void;
}

/**
 * Embossed monochrome category glyphs centered directly on the blue macOS folder face
 * (no separate corner badge).
 */
function renderEmbossedGlyph(badge: FolderIconBadge) {
  const strokeColor = 'rgba(12, 58, 128, 0.58)';
  const highlightColor = 'rgba(219, 240, 255, 0.52)';

  const glyphPaths = () => {
    switch (badge) {
      case 'image':
        return (
          <>
            <rect x="23" y="24" width="18" height="14" rx="2.5" strokeWidth="1.5" fill="none" />
            <circle cx="28" cy="29" r="1.4" stroke="none" fill="currentColor" />
            <path d="M24.5 36.2 29.2 31.6a1.1 1.1 0 0 1 1.6 0l2.2 2.2 2.1-2a1.1 1.1 0 0 1 1.5.1l2.9 4.3" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );
      case 'code':
        return (
          <>
            <path d="M27.8 27.2 23.6 31l4.2 3.8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M36.2 27.2 40.4 31l-4.2 3.8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M33.2 25.6 30.8 36.4" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          </>
        );
      case 'camera':
        return (
          <>
            <path d="M24.2 28.5c0-1.1.9-2 2-2h1.6l1.3-1.8h5.8l1.3 1.8h1.6c1.1 0 2 .9 2 2v7.2c0 1.1-.9 2-2 2H26.2c-1.1 0-2-.9-2-2v-7.2Z" strokeWidth="1.45" strokeLinejoin="round" fill="none" />
            <circle cx="32" cy="32" r="3" strokeWidth="1.45" fill="none" />
          </>
        );
      case 'terminal':
        return (
          <>
            <path
              d="M24.8 27.6 29.4 31l-4.6 3.4"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M31.6 34.6h6.4"
              strokeWidth="1.75"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );
      case 'mail':
        return (
          <>
            <rect x="23" y="25.2" width="18" height="12.6" rx="2.3" strokeWidth="1.45" fill="none" />
            <path d="M24.2 26.8 31.1 31.9c.55.4 1.25.4 1.8 0l6.9-5.1" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );
    }
  };

  return (
    <g aria-hidden="true" transform="translate(-2, 1.0)">
      <g
        transform="translate(0 0.7)"
        stroke={highlightColor}
        fill={highlightColor}
        style={{ color: highlightColor }}
      >
        {glyphPaths()}
      </g>
      <g
        stroke={strokeColor}
        fill={strokeColor}
        style={{ color: strokeColor }}
      >
        {glyphPaths()}
      </g>
    </g>
  );
}

/** Reusable layered blue macOS folder SVG with embossed glyph (unique IDs via `useId`). */
export function MacFolderIcon({
  badge,
  className = 'h-[45px] w-[50px] drop-shadow-[0_8px_14px_rgba(20,58,118,0.28)] sm:h-[50px] sm:w-[56px] md:h-[56px] md:w-[62px] dark:drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]',
}: {
  badge: FolderIconBadge;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const backGradId = `mac-folder-back-${uid}`;
  const frontGradId = `mac-folder-front-${uid}`;
  const rimGradId = `mac-folder-rim-${uid}`;
  const shadowGradId = `mac-folder-crease-${uid}`;

  return (
    <svg
      viewBox="0 0 60 54"
      shapeRendering="geometricPrecision"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={backGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#48a5fb" />
          <stop offset="45%" stopColor="#2782e2" />
          <stop offset="100%" stopColor="#165eb3" />
        </linearGradient>
        <linearGradient id={frontGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#79c8ff" />
          <stop offset="32%" stopColor="#4eaefb" />
          <stop offset="72%" stopColor="#3799f7" />
          <stop offset="100%" stopColor="#1b72d6" />
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.78)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.45)" />
        </linearGradient>
        <linearGradient id={shadowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(12, 54, 118, 0.24)" />
          <stop offset="100%" stopColor="rgba(12, 54, 118, 0)" />
        </linearGradient>
      </defs>

      <path
        d="M4 9.2C4 6.33 6.33 4 9.2 4H20.8c1.55 0 3.02.7 4.02 1.9l2 2.42c.58.7 1.44 1.1 2.35 1.1H50.8c2.87 0 5.2 2.33 5.2 5.2V44c0 3.31-2.69 6-6 6H10c-3.31 0-6-2.69-6-6V9.2Z"
        fill={`url(#${backGradId})`}
      />
      <path
        d="M9.2 4.75H20.8c1.32 0 2.57.58 3.43 1.6l2 2.42c.73.88 1.81 1.38 2.95 1.38H50.8c2.45 0 4.45 2 4.45 4.45"
        fill="none"
        stroke="rgba(225, 244, 255, 0.48)"
        strokeWidth="0.9"
      />
      <rect
        x="6.5"
        y="12.4"
        width="47"
        height="8"
        rx="2.4"
        fill="rgba(224, 242, 255, 0.58)"
      />
      <rect
        x="4"
        y="14.5"
        width="52"
        height="35.5"
        rx="5.6"
        fill={`url(#${frontGradId})`}
      />
      <rect
        x="4"
        y="14.5"
        width="52"
        height="5.5"
        rx="3"
        fill={`url(#${shadowGradId})`}
      />
      <path
        d="M9.5 15.25H50.5"
        stroke={`url(#${rimGradId})`}
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M8.5 49.1H51.5"
        stroke="rgba(10, 44, 102, 0.36)"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <rect
        x="4.4"
        y="14.9"
        width="51.2"
        height="34.7"
        rx="5.2"
        fill="none"
        stroke="rgba(18, 76, 152, 0.16)"
        strokeWidth="0.8"
      />

      {renderEmbossedGlyph(badge)}
    </svg>
  );
}

export function clampFolderPosition(
  pos: { x: number; y: number },
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const minX = 8;
  const maxX = Math.max(minX, viewportWidth - DESKTOP_FOLDER_WIDTH - 8);
  const minY = 40; // Clear of 32px Menu Bar + breathing room
  const maxY = Math.max(minY, viewportHeight - DESKTOP_FOLDER_HEIGHT - 102); // Clear of floating Dock
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, pos.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, pos.y))),
  };
}

export function DesktopFolder({
  folder,
  displayLabel,
  isSelected,
  showLabel = true,
  isWallpaperLight = false,
  isRenaming = false,
  position,
  onSelect,
  onOpen,
  onMoveCommit,
  onContextMenu,
  onRenameCommit,
  onRenameCancel,
}: DesktopFolderProps) {
  const label = displayLabel ?? folder.label;
  const btnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusRafRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    didDrag: boolean;
    lastX: number;
    lastY: number;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [draftLabel, setDraftLabel] = useState(label);

  const isDraggable = Boolean(position && onMoveCommit);

  useEffect(() => {
    if (!isRenaming) return;
    doneRef.current = false;
    setDraftLabel(label);
    focusRafRef.current = requestAnimationFrame(() => {
      focusRafRef.current = null;
      const input = inputRef.current;
      if (input) {
        input.focus();
        input.select();
      }
    });
    return () => {
      if (focusRafRef.current !== null) {
        cancelAnimationFrame(focusRafRef.current);
        focusRafRef.current = null;
      }
    };
  }, [isRenaming, label]);

  const commitRename = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    const trimmed = draftLabel.trim().slice(0, MAX_FOLDER_LABEL_LENGTH);
    onRenameCommit?.(folder.id, trimmed);
  };

  const cancelRename = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onRenameCancel?.();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggable || !position || isRenaming || event.button !== 0) return;

    event.stopPropagation();
    const clamped = clampFolderPosition(position, window.innerWidth, window.innerHeight);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: clamped.x,
      originY: clamped.y,
      didDrag: false,
      lastX: clamped.x,
      lastY: clamped.y,
    };
    suppressClickRef.current = false;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic event environments without pointer capture.
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.didDrag) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      drag.didDrag = true;
      setIsDragging(true);
      onSelect(folder.id);
    }

    const clamped = clampFolderPosition(
      { x: drag.originX + dx, y: drag.originY + dy },
      window.innerWidth,
      window.innerHeight,
    );
    drag.lastX = clamped.x;
    drag.lastY = clamped.y;

    if (btnRef.current) {
      btnRef.current.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`;
    }
  };

  const finishDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }

    if (drag.didDrag) {
      suppressClickRef.current = true;
      setIsDragging(false);
      onMoveCommit?.(folder.id, { x: drag.lastX, y: drag.lastY });
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    onSelect(folder.id);

    // On touch/narrow screens, single tap opens directly for natural mobile ergonomics.
    if (
      !isDraggable &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768)
    ) {
      onOpen(folder.id);
    }
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onOpen(folder.id);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      onOpen(folder.id);
    }
  };

  const handleContextMenu = (
    event: React.MouseEvent<HTMLButtonElement | HTMLDivElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (isRenaming) return;
    onSelect(folder.id);
    onContextMenu?.({
      folderId: folder.id,
      x: event.clientX,
      y: event.clientY,
    });
  };

  const style: CSSProperties | undefined = position
    ? {
        position: 'fixed',
        left: 0,
        top: 0,
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        zIndex: isRenaming ? 20 : isDragging ? 15 : 10,
      }
    : undefined;

  const iconBox = (
    <div
      className={`relative flex h-[51px] w-[56px] items-center justify-center rounded-xl transition-colors duration-150 sm:h-[58px] sm:w-[64px] md:h-[64px] md:w-[70px] ${
        isSelected
          ? 'accent-pill-active ring-1 ring-[var(--accent-border)]'
          : 'group-hover:bg-slate-900/[0.08] dark:group-hover:bg-white/[0.08]'
      }`}
    >
      <MacFolderIcon
        badge={folder.iconBadge}
        className="h-[45px] w-[50px] drop-shadow-[0_8px_14px_rgba(20,58,118,0.28)] transition-transform duration-150 group-hover:-translate-y-0.5 sm:h-[50px] sm:w-[56px] md:h-[56px] md:w-[62px] dark:drop-shadow-[0_10px_18px_rgba(0,0,0,0.48)]"
      />
    </div>
  );

  // Render a non-button wrapper during inline rename so <input> is never nested inside <button>.
  if (isRenaming) {
    return (
      <div
        role="group"
        aria-label={`Rename ${label}`}
        onContextMenu={handleContextMenu}
        onClick={(event) => event.stopPropagation()}
        style={style}
        className="group flex w-[68px] shrink-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1 outline-none select-none sm:w-[76px] sm:gap-1.5 sm:px-1 md:w-[86px]"
      >
        {iconBox}
        <input
          ref={inputRef}
          type="text"
          value={draftLabel}
          maxLength={MAX_FOLDER_LABEL_LENGTH}
          aria-label="Folder name"
          onChange={(event) => setDraftLabel(event.target.value)}
          onBlur={commitRename}
          onPointerDown={(event) => event.stopPropagation()}
          onMouseDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
          onContextMenu={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'Enter') {
              event.preventDefault();
              commitRename();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              cancelRename();
            }
          }}
          className="w-[92px] max-w-[104px] rounded-md border border-[var(--accent)] bg-white/95 px-1.5 py-0.5 text-center text-[11px] leading-tight font-medium text-slate-900 shadow-[0_2px_8px_rgba(0,0,0,0.22)] ring-2 ring-[var(--accent-soft)] outline-none md:text-xs dark:bg-slate-900/95 dark:text-white"
        />
      </div>
    );
  }

  return (
    <button
      ref={btnRef}
      type="button"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onKeyDown={handleKeyDown}
      aria-label={`Open ${label}`}
      aria-pressed={isSelected}
      style={style}
      className={`group flex w-[68px] shrink-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1 outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:w-[76px] sm:gap-1.5 sm:px-1 md:w-[86px] ${
        isDraggable ? 'touch-none md:cursor-grab md:active:cursor-grabbing' : 'active:scale-[0.96]'
      } ${isDragging ? 'opacity-95' : ''}`}
    >
      {iconBox}

      {showLabel && (
        <span
          className={`max-w-full truncate rounded-md px-2 py-0.5 text-center text-[11px] leading-tight font-medium md:line-clamp-2 md:max-w-[96px] md:whitespace-normal md:break-words md:text-xs ${
            isSelected
              ? 'accent-btn shadow-[0_2px_6px_rgba(0,0,0,0.28)]'
              : isWallpaperLight
                ? 'folder-label-on-light'
                : 'folder-label-on-dark'
          }`}
        >
          {label}
        </span>
      )}
    </button>
  );
}
