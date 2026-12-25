import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AppWindow,
  Clock,
  CornerDownLeft,
  Download,
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Moon,
  Search,
  StickyNote,
  Sun,
  Terminal,
} from 'lucide-react';
import {
  galleryItems,
  hobbies,
  portfolio,
  projects,
  resolveAssetUrl,
  windowTitles,
  type ThemeMode,
} from '../data/portfolio';
import type { WindowId } from '../types/window';

interface SpotlightModalProps {
  isOpen: boolean;
  theme: ThemeMode;
  onClose: () => void;
  onOpenWindow: (id: WindowId) => void;
  onOpenProject: (projectId: string) => void;
  onOpenHobby: (hobbyId: string) => void;
  onToggleTheme: () => void;
  onEnableAutoTheme: () => void;
  onOpenMissionControl: () => void;
  onOpenSummary: () => void;
  onTidyDesktop: () => void;
  onNewStickyNote: () => void;
  onRunInTerminal: (command: string) => void;
  onShowToast?: (message: string) => void;
}

type SpotlightGroup =
  | 'Windows'
  | 'Projects'
  | 'Gallery'
  | 'Hobbies'
  | 'Resume'
  | 'Actions'
  | 'Terminal';

interface SpotlightEntry {
  id: string;
  group: SpotlightGroup;
  title: string;
  subtitle?: string;
  badge: string;
  icon: ReactNode;
  run: () => void;
}

const WINDOW_IDS: WindowId[] = [
  'about',
  'projects',
  'gallery',
  'hobbies',
  'academics',
  'contact',
  'terminal',
  'settings',
];

const WINDOW_KEYWORDS: Record<WindowId, string[]> = {
  about: ['about', 'me', 'bio', 'profile', 'skills', 'dikshit', 'amrita'],
  projects: ['projects', 'work', 'builds', 'dichess', 'gharkhoj', 'paytm', 'sweet 19', 'cashify'],
  gallery: ['gallery', 'photos', 'photography', 'events', 'certificates', 'icpc', 'hackathon'],
  hobbies: ['hobbies', 'chess', 'puzzles', 'hiking', 'movies', 'travelling', 'problem solving'],
  academics: ['academics', 'education', 'grades', 'cgpa', 'sgpa', 'transcript', 'btech', 'alevel', 'see'],
  contact: ['contact', 'email', 'mail', 'socials', 'github', 'linkedin', 'connect'],
  terminal: ['terminal', 'shell', 'cli', 'zsh', 'console', 'command'],
  settings: [
    'settings',
    'preferences',
    'appearance',
    'wallpaper',
    'accent',
    'theme',
    'auto',
    'dock',
    'auto-hide',
    'magnification',
    'reorder',
  ],
};

const KNOWN_TERMINAL_COMMANDS = [
  'help',
  'whoami',
  'resume',
  'cv',
  'projects',
  'academics',
  'skills',
  'hobbies',
  'contact',
  'theme',
  'clear',
];

export function SpotlightModal({
  isOpen,
  theme,
  onClose,
  onOpenWindow,
  onOpenProject,
  onOpenHobby,
  onToggleTheme,
  onEnableAutoTheme,
  onOpenMissionControl,
  onOpenSummary,
  onTidyDesktop,
  onNewStickyNote,
  onRunInTerminal,
  onShowToast,
}: SpotlightModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  const resumeUrl = portfolio.resumePath ? resolveAssetUrl(portfolio.resumePath) : null;

  const entries = useMemo<SpotlightEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SpotlightEntry[] = [];

    // Windows
    WINDOW_IDS.forEach((id) => {
      const title = windowTitles[id];
      const matches =
        !q ||
        title.toLowerCase().includes(q) ||
        WINDOW_KEYWORDS[id].some((kw) => kw.includes(q));
      if (matches) {
        results.push({
          id: `win-${id}`,
          group: 'Windows',
          title,
          subtitle: id === 'terminal' ? 'Interactive shell & Resume links' : undefined,
          badge: 'Open',
          icon: <AppWindow className="h-4 w-4" />,
          run: () => onOpenWindow(id),
        });
      }
    });

    // Projects
    const matchedProjects = q
      ? projects.filter(
          (project) =>
            project.title.toLowerCase().includes(q) ||
            project.tagline.toLowerCase().includes(q) ||
            project.category.toLowerCase().includes(q) ||
            project.techStack.some((t) => t.toLowerCase().includes(q)),
        )
      : projects;

    matchedProjects.slice(0, q ? 5 : 3).forEach((project) => {
      results.push({
        id: `proj-${project.id}`,
        group: 'Projects',
        title: project.title,
        subtitle: project.category,
        badge: 'Case Study',
        icon: <FolderKanban className="h-4 w-4" />,
        run: () => onOpenProject(project.id),
      });
    });

    // Gallery / Events / Certificates
    if (q) {
      galleryItems
        .filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q) ||
            item.caption.toLowerCase().includes(q) ||
            (item.location?.toLowerCase().includes(q) ?? false),
        )
        .slice(0, 4)
        .forEach((item) => {
          results.push({
            id: `gal-${item.id}`,
            group: 'Gallery',
            title: item.title,
            subtitle: item.category,
            badge: 'Gallery',
            icon: <ImageIcon className="h-4 w-4" />,
            run: () => onOpenWindow('gallery'),
          });
        });

      // Hobbies
      hobbies
        .filter(
          (hobby) =>
            hobby.title.toLowerCase().includes(q) ||
            hobby.tagline.toLowerCase().includes(q),
        )
        .slice(0, 3)
        .forEach((hobby) => {
          results.push({
            id: `hobby-${hobby.id}`,
            group: 'Hobbies',
            title: hobby.title,
            subtitle: hobby.tagline,
            badge: 'Hobby',
            icon: <AppWindow className="h-4 w-4" />,
            run: () => onOpenHobby(hobby.id),
          });
        });
    }

    // Resume
    const showResume =
      Boolean(resumeUrl) &&
      (!q || ['resume', 'cv', 'pdf', 'curriculum'].some((kw) => kw.includes(q) || q.includes(kw)));
    if (showResume && resumeUrl) {
      results.push({
        id: 'resume-view',
        group: 'Resume',
        title: 'View Resume (PDF)',
        subtitle: 'Open Resume.pdf in a new tab',
        badge: 'Open',
        icon: <ExternalLink className="h-4 w-4" />,
        run: () => {
          window.open(resumeUrl, '_blank', 'noopener,noreferrer');
        },
      });
      results.push({
        id: 'resume-download',
        group: 'Resume',
        title: 'Download Resume (PDF)',
        subtitle: portfolio.resumeDownloadName,
        badge: 'PDF',
        icon: <Download className="h-4 w-4" />,
        run: () => {
          const link = document.createElement('a');
          link.href = resumeUrl;
          link.download = portfolio.resumeDownloadName;
          document.body.appendChild(link);
          link.click();
          link.remove();
          onShowToast?.('Downloading Resume...');
        },
      });
    }

    // Actions
    const actions: SpotlightEntry[] = [
      {
        id: 'act-theme',
        group: 'Actions',
        title: theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode',
        subtitle: 'Toggle desktop appearance',
        badge: 'Action',
        icon: theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />,
        run: onToggleTheme,
      },
      {
        id: 'act-auto-theme',
        group: 'Actions',
        title: 'Enable Auto Theme (IST)',
        subtitle: 'Light 6 AM–6 PM · Dark 6 PM–6 AM IST',
        badge: 'IST',
        icon: <Clock className="h-4 w-4" />,
        run: onEnableAutoTheme,
      },
      {
        id: 'act-mission-control',
        group: 'Actions',
        title: 'Open Mission Control',
        subtitle: 'All-windows overview (F3 / Alt+M)',
        badge: 'Overview',
        icon: <Layers className="h-4 w-4" />,
        run: onOpenMissionControl,
      },
      {
        id: 'act-summary',
        group: 'Actions',
        title: 'Open Recruiter View',
        subtitle: 'Single-sheet summary (?view=summary)',
        badge: 'Summary',
        icon: <ExternalLink className="h-4 w-4" />,
        run: onOpenSummary,
      },
      {
        id: 'act-tidy',
        group: 'Actions',
        title: 'Tidy Up Desktop',
        subtitle: 'Reset moved folder positions',
        badge: 'Action',
        icon: <LayoutGrid className="h-4 w-4" />,
        run: onTidyDesktop,
      },
      {
        id: 'act-sticky',
        group: 'Actions',
        title: 'New Sticky Note',
        subtitle: 'Pin a draggable note on the desktop',
        badge: 'Note',
        icon: <StickyNote className="h-4 w-4" />,
        run: onNewStickyNote,
      },
    ];

    actions.forEach((action) => {
      if (
        !q ||
        action.title.toLowerCase().includes(q) ||
        (action.subtitle?.toLowerCase().includes(q) ?? false)
      ) {
        results.push(action);
      }
    });

    // Run in Terminal fallback row when query is present
    if (q) {
      const cmdPart = q.split(/\s+/)[0];
      const isKnown = KNOWN_TERMINAL_COMMANDS.includes(cmdPart) || cmdPart === 'open';
      results.push({
        id: 'run-terminal',
        group: 'Terminal',
        title: `Run "${query.trim()}" in Terminal`,
        subtitle: isKnown ? 'Executes command immediately' : 'Launch Terminal with this input',
        badge: 'Shell',
        icon: <Terminal className="h-4 w-4" />,
        run: () => onRunInTerminal(query.trim()),
      });
    }

    return results;
  }, [
    query,
    theme,
    resumeUrl,
    onOpenWindow,
    onOpenProject,
    onOpenHobby,
    onToggleTheme,
    onEnableAutoTheme,
    onOpenMissionControl,
    onOpenSummary,
    onTidyDesktop,
    onNewStickyNote,
    onRunInTerminal,
    onShowToast,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  // Capture Escape exclusively while Spotlight is open so fullscreen/Quick Look stay untouched.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === 'ArrowDown') {
        if (entries.length === 0) return;
        event.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % entries.length);
      } else if (event.key === 'ArrowUp') {
        if (entries.length === 0) return;
        event.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + entries.length) % entries.length);
      } else if (event.key === 'Enter') {
        const chosen = entries[selectedIndex];
        if (chosen) {
          event.preventDefault();
          onClose();
          chosen.run();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, entries, selectedIndex, onClose]);

  if (!isOpen) return null;

  const grouped: Array<{ group: SpotlightGroup; items: Array<{ entry: SpotlightEntry; flatIndex: number }> }> = [];
  entries.forEach((entry, flatIndex) => {
    const existing = grouped.find((bucket) => bucket.group === entry.group);
    if (existing) {
      existing.items.push({ entry, flatIndex });
    } else {
      grouped.push({ group: entry.group, items: [{ entry, flatIndex }] });
    }
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight search"
      data-no-context-menu="true"
      onClick={onClose}
      className="os-overlay-backdrop animate-overlay-in fixed inset-0 z-[1080] flex items-start justify-center px-3 pt-[12vh] sm:pt-[16vh]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="liquid-glass-popover flex w-full max-w-[580px] flex-col overflow-hidden rounded-2xl"
      >
        {/* Search bar */}
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-4 py-3.5 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search windows, projects, resume, actions..."
            aria-label="Spotlight query"
            className="w-full min-w-0 bg-transparent text-[15px] text-slate-950 placeholder-slate-500 outline-none dark:text-white dark:placeholder-slate-400"
          />
          <kbd className="hidden shrink-0 rounded-md border border-slate-900/12 bg-white/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 sm:inline-block dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-400">
            Esc
          </kbd>
        </div>

        {/* Grouped results */}
        <div className="os-scroll max-h-[min(56vh,410px)] overflow-y-auto p-2">
          {grouped.map(({ group, items }) => (
            <div key={group} className="mb-2 last:mb-0">
              <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold tracking-[0.15em] text-slate-500 uppercase dark:text-slate-400">
                {group}
              </p>
              <div className="space-y-0.5">
                {items.map(({ entry, flatIndex }) => {
                  const active = flatIndex === selectedIndex;
                  return (
                    <button
                      key={entry.id}
                      ref={(el) => {
                        itemRefs.current[flatIndex] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(flatIndex)}
                      onClick={() => {
                        onClose();
                        entry.run();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'bg-[var(--accent-soft)] text-slate-950 dark:bg-white/14 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                            active
                              ? 'border-[var(--accent-border)] bg-white/80 text-[var(--accent)] dark:bg-white/12'
                              : 'border-slate-900/8 bg-white/60 text-slate-500 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-400'
                          }`}
                        >
                          {entry.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium">
                            {entry.title}
                          </p>
                          {entry.subtitle && (
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {entry.subtitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <span className="flex shrink-0 items-center gap-1.5 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                        <span>{entry.badge}</span>
                        {active && <CornerDownLeft className="h-3 w-3 text-[var(--accent)]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between border-t border-slate-900/8 bg-white/40 px-4 py-2 text-[10.5px] text-slate-500 dark:border-white/8 dark:bg-white/[0.02] dark:text-slate-400">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span className="hidden sm:inline">⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
