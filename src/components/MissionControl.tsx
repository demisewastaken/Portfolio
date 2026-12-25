import { useEffect } from 'react';
import {
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  Mail,
  NotebookText,
  SlidersHorizontal,
  Terminal,
  User,
  X,
} from 'lucide-react';
import type { WindowId, WindowMap } from '../types/window';

interface MissionControlProps {
  isOpen: boolean;
  windows: WindowMap;
  activeWindowId: WindowId | null;
  onClose: () => void;
  onSelectWindow: (id: WindowId) => void;
  onCloseWindow: (id: WindowId) => void;
}

function getWindowIcon(id: WindowId) {
  switch (id) {
    case 'about':
      return <User className="h-4 w-4" />;
    case 'projects':
      return <FolderKanban className="h-4 w-4" />;
    case 'gallery':
      return <ImageIcon className="h-4 w-4" />;
    case 'hobbies':
      return <NotebookText className="h-4 w-4" />;
    case 'academics':
      return <GraduationCap className="h-4 w-4" />;
    case 'contact':
      return <Mail className="h-4 w-4" />;
    case 'terminal':
      return <Terminal className="h-4 w-4" />;
    case 'settings':
      return <SlidersHorizontal className="h-4 w-4" />;
  }
}

function getPreviewHint(id: WindowId): string {
  switch (id) {
    case 'about':
      return 'Portrait · Bio · Categorized Skills · Resume';
    case 'projects':
      return '5 Real Builds · Case Studies · Live & GitHub';
    case 'gallery':
      return 'Certificates · Photography · Events';
    case 'hobbies':
      return '6 Interests · Chess.com · Logic Teasers';
    case 'academics':
      return 'B.Tech CSE (9.83 CGPA) · A Level · SEE';
    case 'contact':
      return 'Direct Email · 6 Social Profiles · Compose';
    case 'terminal':
      return 'dikshit@portfolio — zsh · Interactive Shell';
    case 'settings':
      return 'Appearance · Auto (IST) · Glass · Desktop';
  }
}

export function MissionControl({
  isOpen,
  windows,
  activeWindowId,
  onClose,
  onSelectWindow,
  onCloseWindow,
}: MissionControlProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const allOpen = (Object.keys(windows) as WindowId[])
    .map((id) => windows[id])
    .filter((win) => win.isOpen && !win.isClosing)
    .sort((a, b) => b.zIndex - a.zIndex);

  const visibleWindows = allOpen.filter((win) => !win.isMinimized);
  const minimizedWindows = allOpen.filter((win) => win.isMinimized);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mission Control"
      data-no-context-menu="true"
      onClick={onClose}
      className="os-overlay-backdrop animate-overlay-in fixed inset-0 z-[1060] flex flex-col justify-between overflow-y-auto px-5 pt-14 pb-10 sm:px-8"
    >
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-6">
        {/* Header */}
        <div
          onClick={(event) => event.stopPropagation()}
          className="flex items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)]">
              Mission Control
            </h2>
            <p className="mt-0.5 text-xs text-white/75">
              Click a window to focus it, or press Esc to return.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mission Control"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Open visible windows tiled grid */}
        {visibleWindows.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleWindows.map((win) => {
              const isFocused = win.id === activeWindowId;
              const statusLabel = win.isMaximized
                ? 'Fullscreen'
                : isFocused
                  ? 'Active'
                  : 'Open';

              return (
                <div
                  key={win.id}
                  onClick={(event) => event.stopPropagation()}
                  className="group relative"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWindow(win.id);
                      onClose();
                    }}
                    className={`flex w-full flex-col overflow-hidden rounded-2xl border p-3 text-left transition-transform duration-150 hover:-translate-y-0.5 ${
                      isFocused
                        ? 'liquid-glass-popover border-[var(--accent-border)] ring-2 ring-[var(--accent)]/60'
                        : 'liquid-glass-popover border-white/25'
                    }`}
                  >
                    {/* Snapshot title strip */}
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                          {getWindowIcon(win.id)}
                        </span>
                        <span className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                          {win.title}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isFocused
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'bg-slate-900/8 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {/* Lightweight abstract window preview block */}
                    <div className="flex h-28 flex-col justify-between rounded-xl border border-slate-900/8 bg-slate-900/[0.04] p-3 dark:border-white/10 dark:bg-white/[0.04]">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-rose-400/80" />
                        <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                        <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-2 w-3/4 rounded-full bg-slate-900/12 dark:bg-white/14" />
                        <div className="h-2 w-1/2 rounded-full bg-slate-900/8 dark:bg-white/10" />
                      </div>
                      <p className="truncate text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                        {getPreviewHint(win.id)}
                      </p>
                    </div>
                  </button>

                  {/* Hover close button */}
                  <button
                    type="button"
                    onClick={() => onCloseWindow(win.id)}
                    aria-label={`Close ${win.title}`}
                    className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border border-white/40 bg-slate-900/85 text-white opacity-100 shadow-md transition-opacity hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            onClick={(event) => event.stopPropagation()}
            className="liquid-glass-popover mx-auto flex w-full max-w-[420px] flex-col items-center gap-3 rounded-2xl p-8 text-center"
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No active windows open
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Launch a window to start exploring the desktop.
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSelectWindow('about');
                  onClose();
                }}
                className="accent-btn rounded-lg border px-3.5 py-1.5 text-xs font-semibold"
              >
                Open About Me
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectWindow('projects');
                  onClose();
                }}
                className="liquid-glass-pill rounded-lg px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                Open Projects
              </button>
            </div>
          </div>
        )}

        {/* Minimized windows compact row */}
        {minimizedWindows.length > 0 && (
          <div
            onClick={(event) => event.stopPropagation()}
            className="space-y-2 border-t border-white/15 pt-4"
          >
            <p className="text-[10.5px] font-semibold tracking-[0.16em] text-white/75 uppercase">
              Minimized
            </p>
            <div className="flex flex-wrap gap-2">
              {minimizedWindows.map((win) => (
                <div key={win.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectWindow(win.id);
                      onClose();
                    }}
                    className="liquid-glass-popover inline-flex items-center gap-2 rounded-xl px-3 py-2 pr-7 text-xs font-medium text-slate-800 transition-transform duration-150 hover:-translate-y-0.5 dark:text-slate-100"
                  >
                    <span className="text-[var(--accent)]">{getWindowIcon(win.id)}</span>
                    <span>{win.title}</span>
                    <span className="rounded bg-slate-900/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400">
                      Minimized
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseWindow(win.id)}
                    aria-label={`Close ${win.title}`}
                    className="absolute right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-md text-slate-500 hover:bg-rose-500/15 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-300"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
