import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FolderOpen, Pencil, RotateCcw, X } from 'lucide-react';
import {
  galleryItems,
  hobbies,
  portfolio,
  projects,
  type DesktopFolderConfig,
} from '../data/portfolio';
import type { WindowId } from '../types/window';
import { MacFolderIcon } from './DesktopFolder';

interface FolderPropertiesModalProps {
  folder: DesktopFolderConfig | null;
  displayLabel: string;
  isRenamed: boolean;
  onClose: () => void;
  onOpen: (id: WindowId) => void;
  onRename: (id: WindowId) => void;
  onResetName: (id: WindowId) => void;
}

interface FolderMetadata {
  kind: string;
  itemsSummary: string;
  size: string;
  location: string;
  format: string;
  created: string;
  modified: string;
  permissions: string;
  comments: string;
}

// Verified exact distinct command count inside `TerminalWindow.tsx` (21 tokens incl. cv/recruiter aliases).
const TERMINAL_COMMAND_COUNT = 19;

function getFolderMetadata(id: WindowId): FolderMetadata {
  if (id === 'gallery') {
    const photos = galleryItems.filter((item) => item.category === 'Photography').length;
    const certs = galleryItems.filter((item) => item.category === 'Certificates').length;
    const events = galleryItems.filter((item) => item.category === 'Events').length;
    return {
      kind: 'Portfolio Folder',
      itemsSummary: `${galleryItems.length} items (${photos} photos · ${certs} certs · ${events} events)`,
      size: '14.8 MB',
      location: '~/Desktop',
      format: 'Liquid Glass Archive',
      created: 'Aug 18, 2025',
      modified: 'Dec 24, 2026',
      permissions: 'Read & Write (Label)',
      comments: 'Curated campus photography, hackathon events, and verified certificates.',
    };
  }
  if (id === 'projects') {
    return {
      kind: 'Portfolio Folder',
      itemsSummary: `${projects.length} shipped projects`,
      size: '42.6 MB',
      location: '~/Desktop',
      format: 'Interactive Case Studies',
      created: 'Aug 20, 2025',
      modified: 'Dec 24, 2026',
      permissions: 'Read & Write (Label)',
      comments: 'Full-stack systems, AI fintech builds, and frontend studies with live links.',
    };
  }
  if (id === 'hobbies') {
    return {
      kind: 'Portfolio Folder',
      itemsSummary: `${hobbies.length} interests`,
      size: '3.2 MB',
      location: '~/Desktop',
      format: 'Visual Shelf',
      created: 'Sep 02, 2025',
      modified: 'Dec 20, 2026',
      permissions: 'Read & Write (Label)',
      comments: 'Interests outside code — chess, puzzles, hiking, films, and travel.',
    };
  }
  if (id === 'terminal') {
    return {
      kind: 'Command Shell',
      itemsSummary: `${TERMINAL_COMMAND_COUNT} commands · zsh`,
      size: '128 KB',
      location: '~/Desktop',
      format: 'Interactive Shell',
      created: 'Sep 15, 2025',
      modified: 'Dec 24, 2026',
      permissions: 'Read & Execute',
      comments: 'Interactive zsh-style console for quick navigation, stats, and Resume.pdf.',
    };
  }
  return {
    kind: 'Portfolio Folder',
    itemsSummary: `Email + ${portfolio.socials.length} profiles`,
    size: '64 KB',
    location: '~/Desktop',
    format: 'Directory Card',
    created: 'Aug 18, 2025',
    modified: 'Dec 24, 2026',
    permissions: 'Read & Write (Label)',
    comments: 'Direct email composer, copy utilities, and social profiles.',
  };
}

export function FolderPropertiesModal({
  folder,
  displayLabel,
  isRenamed,
  onClose,
  onOpen,
  onRename,
  onResetName,
}: FolderPropertiesModalProps) {
  useEffect(() => {
    if (!folder) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [folder, onClose]);

  const metadata = useMemo(
    () => (folder ? getFolderMetadata(folder.id) : null),
    [folder],
  );

  if (!folder || !metadata || typeof document === 'undefined') return null;

  const rows: Array<{ label: string; value: string }> = [
    { label: 'Items', value: metadata.itemsSummary },
    { label: 'Size', value: metadata.size },
    { label: 'Where', value: metadata.location },
    { label: 'Format', value: metadata.format },
    { label: 'Created', value: metadata.created },
    { label: 'Modified', value: metadata.modified },
    { label: 'Permissions', value: metadata.permissions },
  ];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${displayLabel} Info`}
      data-no-context-menu="true"
      onClick={onClose}
      onContextMenu={(event) => event.preventDefault()}
      className="os-overlay-backdrop fixed inset-0 z-[1120] flex items-center justify-center p-3"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="liquid-glass-popover animate-overlay-in w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl text-slate-900 sm:w-[372px] dark:text-slate-100"
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-slate-900/10 px-4 pt-4 pb-3.5 dark:border-white/10">
          <MacFolderIcon
            badge={folder.iconBadge}
            className="h-12 w-12 shrink-0 drop-shadow-[0_6px_12px_rgba(20,58,118,0.28)] dark:drop-shadow-[0_8px_14px_rgba(0,0,0,0.48)]"
          />
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 className="truncate text-[15px] leading-snug font-semibold text-slate-950 dark:text-white">
              {displayLabel}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              {metadata.kind}
            </p>
            {isRenamed && (
              <p className="mt-1 inline-flex items-center rounded-md border border-slate-900/10 bg-slate-900/[0.05] px-1.5 py-0.5 text-[10.5px] font-medium text-slate-600 dark:border-white/12 dark:bg-white/[0.08] dark:text-slate-300">
                Original: {folder.label}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Get Info"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-900/8 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/12 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Two-column macOS Get Info metadata table */}
        <div className="space-y-3 px-4 py-3.5">
          <dl className="divide-y divide-slate-900/[0.07] text-[12px] dark:divide-white/[0.08]">
            {rows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[92px_minmax(0,1fr)] gap-2 py-1.5 first:pt-0 last:pb-0"
              >
                <dt className="text-right font-medium text-slate-500 dark:text-slate-400">
                  {row.label}:
                </dt>
                <dd className="text-slate-800 tabular-nums dark:text-slate-100">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="h-px bg-slate-900/10 dark:bg-white/10" />

          {/* Comments & Terminal shortcut */}
          <dl className="space-y-2 text-[12px]">
            <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-2">
              <dt className="text-right font-medium text-slate-500 dark:text-slate-400">
                Comments:
              </dt>
              <dd className="leading-relaxed text-slate-700 dark:text-slate-300">
                {metadata.comments}
              </dd>
            </div>
            <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
              <dt className="text-right font-medium text-slate-500 dark:text-slate-400">
                Terminal:
              </dt>
              <dd>
                <code className="inline-block rounded border border-slate-900/12 bg-white/75 px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200">
                  open {folder.id}
                </code>
              </dd>
            </div>
          </dl>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-900/10 bg-white/35 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
          {isRenamed && (
            <button
              type="button"
              onClick={() => {
                onResetName(folder.id);
              }}
              className="liquid-glass-pill mr-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-white/14"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Name</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const targetId = folder.id;
              onClose();
              onRename(targetId);
            }}
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium text-slate-800 transition-colors hover:bg-white/85 dark:text-slate-100 dark:hover:bg-white/14"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const targetId = folder.id;
              onClose();
              onOpen(targetId);
            }}
            className="accent-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition-opacity hover:opacity-92"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Open</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
