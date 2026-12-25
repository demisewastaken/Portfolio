import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  Download,
  ExternalLink,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  academicsData,
  galleryItems,
  hobbies,
  portfolio,
  projects,
  resolveAssetUrl,
  skillGroups,
  type ThemeMode,
} from '../data/portfolio';
import type { WindowId, WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface TerminalWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  theme: ThemeMode;
  reduceMotion: boolean;
  onToggleTheme: () => void;
  onOpenWindow: (id: WindowId) => void;
  onOpenMatrix: () => void;
  onOpenSummary: () => void;
  onShowToast?: (message: string) => void;
  pendingCommand?: { id: number; command: string } | null;
  onConsumePendingCommand?: () => void;
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
}

interface TerminalLink {
  label: string;
  value: string;
  href: string;
  download?: string;
}

interface TerminalActionButton {
  label: string;
  href: string;
  kind: 'view' | 'download';
  download?: string;
}

interface TerminalProjectRow {
  index: number;
  title: string;
  category: string;
  year?: number;
  links: Array<{ label: string; href: string }>;
}

interface TerminalNeofetch {
  ascii: string[];
  rows: Array<{ label: string; value: string }>;
}

interface TerminalEntry {
  id: number;
  command: string;
  lines: string[];
  links?: TerminalLink[];
  actions?: TerminalActionButton[];
  projectRows?: TerminalProjectRow[];
  neofetch?: TerminalNeofetch;
  tone?: 'default' | 'accent' | 'error';
  isBanner?: boolean;
}

const ALL_COMMANDS = [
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
  'open',
  'clear',
  'ls',
  'cat',
  'neofetch',
  'matrix',
  'confetti',
  'chess',
  'history',
  'summary',
  'recruiter',
];

const EXPLORE_COMMANDS = [
  'whoami',
  'resume',
  'projects',
  'academics',
  'skills',
  'hobbies',
  'contact',
  'summary',
];

const FUN_COMMANDS = [
  'neofetch',
  'matrix',
  'confetti',
  'chess',
  'ls projects',
  'history',
];

const SYSTEM_COMMANDS = ['theme', 'help', 'clear'];

const LS_TARGETS = ['projects', 'skills', 'hobbies', 'gallery', 'resume'];
const CAT_TARGETS = ['resume', 'about'];

const OPEN_TARGETS: Exclude<WindowId, 'terminal'>[] = [
  'about',
  'projects',
  'gallery',
  'hobbies',
  'academics',
  'contact',
  'settings',
];

const DG_ASCII = [
  '██████╗   ██████╗ ',
  '██╔══██╗ ██╔════╝ ',
  '██║  ██║ ██║  ███╗',
  '██║  ██║ ██║   ██║',
  '██████╔╝ ╚██████╔╝',
  '╚═════╝   ╚═════╝ ',
];

function getCommonPrefix(values: string[]): string {
  if (values.length === 0) return '';
  let prefix = values[0];
  for (let i = 1; i < values.length; i += 1) {
    while (!values[i].startsWith(prefix) && prefix.length > 0) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

function createWelcomeEntries(): TerminalEntry[] {
  return [
    {
      id: 0,
      command: '',
      isBanner: true,
      tone: 'accent',
      lines: [
        "Portfolio OS Terminal · Type 'help' or click a command to explore.",
        'Tip: Press Tab to autocomplete and ↑/↓ to browse command history.',
      ],
    },
  ];
}

export function TerminalWindow({
  windowState,
  isActive,
  offset,
  theme,
  reduceMotion,
  onToggleTheme,
  onOpenWindow,
  onOpenMatrix,
  onOpenSummary,
  onShowToast,
  pendingCommand,
  onConsumePendingCommand,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
}: TerminalWindowProps) {
  const [entries, setEntries] = useState<TerminalEntry[]>(createWelcomeEntries);
  const [commandInput, setCommandInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [completions, setCompletions] = useState<string[]>([]);
  const [confettiActive, setConfettiActive] = useState(false);
  const entryIdRef = useRef(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const consoleBoxRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const terminalInputRef = useRef<HTMLInputElement>(null);

  const resumeUrl = portfolio.resumePath
    ? resolveAssetUrl(portfolio.resumePath)
    : null;

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries]);

  const lastConsumedCmdIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!pendingCommand || !windowState.isOpen) return;
    if (lastConsumedCmdIdRef.current === pendingCommand.id) return;
    lastConsumedCmdIdRef.current = pendingCommand.id;
    executeCommand(pendingCommand.command);
    onConsumePendingCommand?.();
    requestAnimationFrame(() => terminalInputRef.current?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCommand, windowState.isOpen]);

  const handleConsoleMouseUp = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button, input')) return;
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    terminalInputRef.current?.focus();
  };

  // Self-cleaning ~2.2s GPU-friendly confetti burst over Terminal console
  useEffect(() => {
    if (!confettiActive) return;
    const canvas = confettiCanvasRef.current;
    const box = consoleBoxRef.current;
    if (!canvas || !box) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = (canvas.width = box.clientWidth || 640);
    const height = (canvas.height = box.clientHeight || 420);
    const palette = ['#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#818cf8', '#a3e635'];

    const pieces = Array.from({ length: 68 }, () => ({
      x: width * (0.2 + Math.random() * 0.6),
      y: height * 0.25 + Math.random() * 20,
      vx: (Math.random() - 0.5) * 9,
      vy: -(4 + Math.random() * 7),
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.24,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const start = performance.now();
    const duration = 2200;
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      const fade = elapsed > duration - 500 ? Math.max(0, (duration - elapsed) / 500) : 1;

      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      });

      if (elapsed < duration) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
        setConfettiActive(false);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [confettiActive]);

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const lower = trimmed.toLowerCase();
    const parts = lower.split(/\s+/);
    const cmd = parts[0];
    const arg = parts.slice(1).join(' ');

    const nextHistory = [...commandHistory, trimmed];
    setCommandHistory(nextHistory);
    setHistoryCursor(-1);
    setCompletions([]);

    if (cmd === 'clear') {
      setEntries([]);
      return;
    }

    let lines: string[] = [];
    let links: TerminalLink[] | undefined;
    let actions: TerminalActionButton[] | undefined;
    let projectRows: TerminalProjectRow[] | undefined;
    let neofetch: TerminalNeofetch | undefined;
    let tone: TerminalEntry['tone'] = 'default';

    if (cmd === 'help') {
      lines = [
        'Available commands:',
        '  whoami             Identity, institution, and short bio',
        '  resume / cv        Education status with View & Download PDF links',
        '  projects           All 5 projects with Live & GitHub links',
        '  academics          CGPA, Sem 1–3 SGPAs, A Level, AS Level & SEE',
        '  skills             Categorized technical skills',
        '  hobbies            Personal interests & Chess.com profile',
        '  contact            Direct email and all 6 social profiles',
        '  summary / recruiter Open Recruiter View (?view=summary)',
        '  ls [dir]           List: projects | skills | hobbies | gallery | resume',
        '  cat <file>         Print text summary: resume | about',
        '  neofetch           Portfolio OS system summary & ASCII emblem',
        '  matrix             Digital rain overlay (Esc/click to exit)',
        '  confetti           Launch celebratory burst',
        '  chess              Chess.com profile & tactical prompt',
        '  history            Show commands run in this session',
        '  theme              Toggle Light ↔ Dark Mode',
        `  open <window>      Open: ${OPEN_TARGETS.join(' | ')}`,
        '  clear              Clear terminal output',
      ];
      tone = 'accent';
    } else if (cmd === 'whoami') {
      lines = [
        `${portfolio.name} — ${portfolio.roleBadge}`,
        `${portfolio.institution}, ${portfolio.location} · ${academicsData.btech.programStatus}`,
        portfolio.bio,
      ];
    } else if (cmd === 'skills') {
      lines = skillGroups.map(
        (group) => `${group.category.padEnd(18)} ${group.items.join(' · ')}`,
      );
    } else if (cmd === 'academics') {
      lines = [
        `${academicsData.btech.degree} — ${academicsData.btech.institution}`,
        `Current CGPA: ${academicsData.btech.currentCgpa} / ${academicsData.btech.maxCgpa}`,
        ...academicsData.btech.semesters
          .slice()
          .reverse()
          .map(
            (sem) =>
              `  ${sem.shortLabel} (${sem.term}): SGPA ${sem.sgpa}${
                sem.id === 'sem-3' ? '  [Latest]' : ''
              }`,
          ),
        `Class 12 · A Level (${academicsData.class12.examSeries}): ${academicsData.class12.summaryBadge}`,
        `Class 11 · AS Level (${academicsData.class11.examSeries}): ${academicsData.class11.summaryBadge}`,
        `Class 10 · SEE (${academicsData.class10.examYear}): GPA ${academicsData.class10.gpa} / ${academicsData.class10.maxGpa}`,
        "Tip: run 'open academics' to view full transcript tables.",
      ];
    } else if (cmd === 'projects') {
      projectRows = projects.map((project, idx) => {
        const repoLinks =
          project.repoLinks && project.repoLinks.length > 0
            ? project.repoLinks.map((repo) => ({
                label:
                  project.repoLinks && project.repoLinks.length > 1
                    ? `GitHub (${repo.label})`
                    : 'GitHub',
                href: repo.url,
              }))
            : project.repoUrl
              ? [{ label: 'GitHub', href: project.repoUrl }]
              : [];

        return {
          index: idx + 1,
          title: project.title,
          category: project.category,
          year: project.year,
          links: [
            ...(project.liveUrl
              ? [{ label: 'Live', href: project.liveUrl }]
              : []),
            ...repoLinks,
          ],
        };
      });
      lines = ["Tip: run 'open projects' for full case studies and previews."];
    } else if (cmd === 'hobbies') {
      lines = hobbies.map((hobby) => `• ${hobby.title} — ${hobby.tagline}`);
      const chessProfile = hobbies.find((hobby) => hobby.profileLink)?.profileLink;
      if (chessProfile) {
        links = [
          {
            label: chessProfile.label,
            value: `${chessProfile.handle} (${chessProfile.href})`,
            href: chessProfile.href,
          },
        ];
      }
    } else if (cmd === 'contact') {
      links = [
        {
          label: 'Email',
          value: portfolio.email,
          href: `mailto:${portfolio.email}`,
        },
        ...portfolio.socials.map((social) => ({
          label: social.label,
          value: social.href,
          href: social.href,
        })),
      ];
      lines = ["Tip: run 'open contact' to compose a message."];
    } else if (cmd === 'resume' || cmd === 'cv') {
      lines = [
        `${portfolio.name} — ${academicsData.btech.degree}`,
        `${academicsData.btech.institution} · ${academicsData.btech.programStatus}`,
        `CGPA: ${academicsData.btech.currentCgpa} / ${academicsData.btech.maxCgpa} · ${portfolio.availability}`,
      ];
      if (resumeUrl) {
        actions = [
          {
            label: 'View PDF',
            href: resumeUrl,
            kind: 'view',
          },
          {
            label: 'Download PDF',
            href: resumeUrl,
            kind: 'download',
            download: portfolio.resumeDownloadName,
          },
        ];
      } else {
        lines.push('Resume PDF path is not configured in portfolio.ts.');
        tone = 'error';
      }
    } else if (cmd === 'theme') {
      const nextMode: ThemeMode = theme === 'light' ? 'dark' : 'light';
      onToggleTheme();
      lines = [
        `Switched appearance to ${nextMode === 'light' ? 'Light' : 'Dark'} Mode.`,
      ];
      tone = 'accent';
    } else if (cmd === 'neofetch') {
      const sem3 = academicsData.btech.semesters.find((s) => s.id === 'sem-3');
      neofetch = {
        ascii: DG_ASCII,
        rows: [
          { label: 'User', value: 'dikshit@portfolio' },
          { label: 'OS', value: 'Portfolio OS' },
          { label: 'Role', value: portfolio.roleBadge },
          { label: 'Institution', value: portfolio.institution },
          {
            label: 'CGPA',
            value: `${academicsData.btech.currentCgpa} / ${academicsData.btech.maxCgpa}`,
          },
          { label: 'Latest SGPA', value: sem3?.sgpa ?? '—' },
          { label: 'Projects', value: `${projects.length} shipped` },
          { label: 'Theme', value: theme === 'light' ? 'Light' : 'Dark' },
          {
            label: 'Viewport',
            value: `${window.innerWidth}×${window.innerHeight}`,
          },
          { label: 'Shell', value: 'zsh' },
        ],
      };
      tone = 'accent';
    } else if (cmd === 'matrix') {
      onOpenMatrix();
      lines = ['Launching Matrix rain overlay... (click or press Esc to exit)'];
      tone = 'accent';
    } else if (cmd === 'confetti') {
      if (reduceMotion) {
        onShowToast?.('Confetti burst! (Reduced motion enabled)');
        lines = ['* Celebrate! * (static mode — Reduce Motion is active)'];
      } else {
        setConfettiActive(false);
        requestAnimationFrame(() => setConfettiActive(true));
        lines = ['Launched confetti burst!'];
      }
      tone = 'accent';
    } else if (cmd === 'ls') {
      if (!arg) {
        lines = ['projects/   skills/   hobbies/   gallery/   resume/   about.txt'];
      } else if (arg === 'projects') {
        lines = projects.map((p, idx) => `${idx + 1}. ${p.title} (${p.status})`);
      } else if (arg === 'skills') {
        lines = skillGroups.map((g) => `${g.category}/  ->  ${g.items.join(', ')}`);
      } else if (arg === 'hobbies') {
        lines = hobbies.map((h) => `${h.id}/  —  ${h.title}`);
      } else if (arg === 'gallery') {
        lines = ['Certificates/   Photography/   Events/'];
        const counts = ['Certificates', 'Photography', 'Events'].map(
          (cat) => `${cat}: ${galleryItems.filter((g) => g.category === cat).length}`,
        );
        lines.push(counts.join('  ·  '));
      } else if (arg === 'resume') {
        lines = ['Resume.pdf  (run "cat resume" or "resume" to view/download)'];
      } else {
        lines = [`ls: ${arg}: No such directory. Try: ${LS_TARGETS.join(', ')}`];
        tone = 'error';
      }
    } else if (cmd === 'cat') {
      if (arg === 'resume') {
        lines = [
          `${portfolio.name} — ${academicsData.btech.degree}`,
          `${academicsData.btech.institution}, ${portfolio.location}`,
          `Status: ${academicsData.btech.programStatus} · CGPA ${academicsData.btech.currentCgpa} / ${academicsData.btech.maxCgpa}`,
          `A Level: ${academicsData.class12.summaryBadge} · SEE: ${academicsData.class10.gpa} / 4.0`,
          `Availability: ${portfolio.availability}`,
        ];
        if (resumeUrl) {
          actions = [
            { label: 'View PDF', href: resumeUrl, kind: 'view' },
            {
              label: 'Download PDF',
              href: resumeUrl,
              kind: 'download',
              download: portfolio.resumeDownloadName,
            },
          ];
        }
      } else if (arg === 'about') {
        lines = [portfolio.greeting, portfolio.bio];
      } else {
        lines = [`cat: ${arg || '(missing file)'}: Try 'cat resume' or 'cat about'.`];
        tone = 'error';
      }
    } else if (cmd === 'chess') {
      const chessHobby = hobbies.find((h) => h.id === 'chess');
      if (chessHobby?.profileLink) {
        links = [
          {
            label: chessHobby.profileLink.label,
            value: `${chessHobby.profileLink.handle} (${chessHobby.profileLink.href})`,
            href: chessHobby.profileLink.href,
          },
        ];
      }
      lines = [
        'Tactical tip: Before committing to a forcing move, scan all checks, captures, and threats for both sides.',
        chessHobby?.teaser
          ? `Quick prompt: ${chessHobby.teaser.prompt}`
          : 'Open Hobbies → Chess for the teaser & profile card.',
      ];
      tone = 'accent';
    } else if (cmd === 'history') {
      lines = nextHistory.map((item, idx) => `  ${String(idx + 1).padStart(2, ' ')}  ${item}`);
    } else if (cmd === 'summary' || cmd === 'recruiter') {
      onOpenSummary();
      lines = ['Opened Recruiter View (?view=summary).'];
      tone = 'accent';
    } else if (cmd === 'open') {
      if (!arg) {
        lines = [
          'Usage: open <window>',
          `Available: ${OPEN_TARGETS.join(', ')}`,
        ];
        tone = 'error';
      } else if (arg === 'terminal') {
        lines = ['Terminal is already open.'];
        tone = 'accent';
      } else if (OPEN_TARGETS.includes(arg as Exclude<WindowId, 'terminal'>)) {
        onOpenWindow(arg as WindowId);
        lines = [`Opened ${arg} window.`];
        tone = 'accent';
      } else {
        lines = [
          `Unknown window '${arg}'.`,
          `Available: ${OPEN_TARGETS.join(', ')}`,
        ];
        tone = 'error';
      }
    } else {
      lines = [
        `Command not found: '${trimmed}'. Type 'help' or click a command chip.`,
      ];
      tone = 'error';
    }

    const id = entryIdRef.current++;
    setEntries((prev) => [
      ...prev,
      { id, command: trimmed, lines, links, actions, projectRows, neofetch, tone },
    ]);
  };

  const handleTabComplete = () => {
    const rawLower = commandInput.toLowerCase();

    const subComplete = (prefixCmd: string, pool: string[]) => {
      const partial = rawLower.slice(prefixCmd.length).trimStart();
      const matches = pool.filter((target) => target.startsWith(partial));
      if (matches.length === 1) {
        setCommandInput(`${prefixCmd}${matches[0]}`);
        setCompletions([]);
      } else if (matches.length > 1) {
        setCommandInput(`${prefixCmd}${getCommonPrefix(matches)}`);
        setCompletions(matches);
      }
    };

    if (rawLower.startsWith('open ')) {
      subComplete('open ', OPEN_TARGETS);
      return;
    }
    if (rawLower.startsWith('ls ')) {
      subComplete('ls ', LS_TARGETS);
      return;
    }
    if (rawLower.startsWith('cat ')) {
      subComplete('cat ', CAT_TARGETS);
      return;
    }

    const partial = rawLower.trimStart();
    if (!partial) return;

    const matches = ALL_COMMANDS.filter((cmd) => cmd.startsWith(partial));
    if (matches.length === 1) {
      const m = matches[0];
      setCommandInput(m === 'open' || m === 'cat' ? `${m} ` : m);
      setCompletions([]);
    } else if (matches.length > 1) {
      setCommandInput(getCommonPrefix(matches));
      setCompletions(matches);
    }
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      handleTabComplete();
      return;
    }

    if (event.key === 'Escape' && commandInput.length > 0) {
      // Only intercept Escape when clearing non-empty input so fullscreen Escape bubbles naturally.
      event.preventDefault();
      event.stopPropagation();
      setCommandInput('');
      setCompletions([]);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (commandHistory.length === 0) return;
      const nextCursor =
        historyCursor === -1
          ? commandHistory.length - 1
          : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextCursor);
      setCommandInput(commandHistory[nextCursor]);
      setCompletions([]);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyCursor === -1) return;
      const nextCursor = historyCursor + 1;
      if (nextCursor >= commandHistory.length) {
        setHistoryCursor(-1);
        setCommandInput('');
      } else {
        setHistoryCursor(nextCursor);
        setCommandInput(commandHistory[nextCursor]);
      }
      setCompletions([]);
    }
  };

  const handleTerminalSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    executeCommand(commandInput);
    setCommandInput('');
  };

  const runQuickCommand = (cmd: string) => {
    executeCommand(cmd);
    terminalInputRef.current?.focus();
  };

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
      maxWidthClass="max-w-[920px]"
      heightClass="md:h-[min(600px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Subtle console header bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/10 bg-white/50 px-4 py-2 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex min-w-0 items-center gap-2 font-mono text-[11.5px] font-medium text-slate-700 dark:text-slate-200">
          <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate">dikshit@portfolio — zsh</span>
          <span className="hidden rounded-full border border-slate-900/10 bg-white/65 px-2 py-0.5 font-sans text-[10px] font-medium text-slate-500 sm:inline-flex dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-400">
            {theme === 'light' ? 'Light' : 'Dark'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => runQuickCommand('clear')}
          className="liquid-glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-white/85 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/14 dark:hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Clear</span>
        </button>
      </div>

      {/* Main split: Terminal console + desktop cheat-sheet sidebar */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Interactive shell pane */}
        <div
          ref={consoleBoxRef}
          onMouseUp={handleConsoleMouseUp}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#eef3fa]/85 font-mono text-[12.5px] text-slate-800 dark:bg-[#090f1d]/92 dark:text-slate-200"
        >
          {/* Confetti overlay canvas */}
          <canvas
            ref={confettiCanvasRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${
              confettiActive ? 'block' : 'hidden'
            }`}
          />
          {/* Scrollable output log */}
          <div
            ref={scrollContainerRef}
            className="os-scroll min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5"
          >
            {entries.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terminal cleared. Type &apos;help&apos; or click a command to begin.
              </p>
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="space-y-1.5">
                  {!entry.isBanner && (
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[var(--accent)]">
                        dikshit@portfolio ~ %
                      </span>
                      <span className="text-slate-950 dark:text-slate-100">
                        {entry.command}
                      </span>
                    </div>
                  )}

                  <div
                    className={`space-y-1 leading-relaxed break-words ${
                      entry.isBanner ? 'pl-0' : 'pl-2'
                    } ${
                      entry.tone === 'error'
                        ? 'text-rose-700 dark:text-rose-300'
                        : entry.tone === 'accent'
                          ? 'text-slate-800 dark:text-slate-200'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {entry.isBanner && (
                      <div className="mb-1 rounded-xl border border-slate-900/10 bg-white/65 px-3.5 py-2.5 font-sans text-[12.5px] text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {entry.lines[0]}
                        </p>
                        {entry.lines[1] && (
                          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                            {entry.lines[1]}
                          </p>
                        )}
                      </div>
                    )}

                    {!entry.isBanner &&
                      entry.lines.map((line, index) => (
                        <p key={index} className="whitespace-pre-wrap">
                          {line}
                        </p>
                      ))}

                    {entry.neofetch && (
                      <div className="my-1 flex flex-col gap-3 rounded-xl border border-slate-900/10 bg-white/65 p-3.5 sm:flex-row sm:items-center sm:gap-5 dark:border-white/10 dark:bg-white/[0.04]">
                        <pre className="shrink-0 text-[9.5px] leading-[1.15] font-bold text-[var(--accent)] select-none sm:text-[10.5px]">
                          {entry.neofetch.ascii.join('\n')}
                        </pre>
                        <div className="min-w-0 space-y-0.5 text-[11.5px]">
                          {entry.neofetch.rows.map((row) => (
                            <p key={row.label} className="truncate">
                              <span className="font-semibold text-[var(--accent)]">
                                {row.label}:
                              </span>{' '}
                              <span className="text-slate-800 dark:text-slate-200">
                                {row.value}
                              </span>
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {entry.projectRows && (
                      <div className="mt-1.5 space-y-2">
                        {entry.projectRows.map((row) => (
                          <div
                            key={row.index}
                            className="rounded-lg border border-slate-900/8 bg-white/60 px-3 py-2 dark:border-white/10 dark:bg-white/[0.035]"
                          >
                            <p className="text-[12px] font-semibold text-slate-900 dark:text-white">
                              {row.index}. {row.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                              <span className="text-slate-500 dark:text-slate-400">
                                {row.category}
                                {row.year ? ` · ${row.year}` : ''}
                              </span>
                              {row.links.map((link) => (
                                <a
                                  key={link.label}
                                  href={link.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-[var(--accent)] underline underline-offset-2 hover:opacity-80"
                                >
                                  <span>{link.label}</span>
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {entry.links &&
                      entry.links.map((link) => (
                        <p key={link.label}>
                          <span className="text-slate-500 dark:text-slate-400">
                            {link.label}:{' '}
                          </span>
                          <a
                            href={link.href}
                            download={link.download}
                            target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                            rel={
                              link.href.startsWith('mailto:')
                                ? undefined
                                : 'noopener noreferrer'
                            }
                            className="text-[var(--accent)] underline underline-offset-2 hover:opacity-80"
                          >
                            {link.value}
                          </a>
                        </p>
                      ))}

                    {entry.actions && (
                      <div className="flex flex-wrap gap-2 pt-2 font-sans">
                        {entry.actions.map((action) => (
                          <a
                            key={action.label}
                            href={action.href}
                            download={action.download}
                            target={action.kind === 'view' ? '_blank' : undefined}
                            rel={
                              action.kind === 'view'
                                ? 'noopener noreferrer'
                                : undefined
                            }
                            className={
                              action.kind === 'download'
                                ? 'accent-btn inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors'
                                : 'liquid-glass-pill inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/90 dark:text-slate-100 dark:hover:bg-white/14'
                            }
                          >
                            <span>{action.label}</span>
                            {action.kind === 'download' ? (
                              <Download className="h-3.5 w-3.5" />
                            ) : (
                              <ExternalLink className="h-3.5 w-3.5" />
                            )}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Mobile quick-command strip */}
          <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-slate-900/10 bg-white/55 px-3 py-2 md:hidden dark:border-white/10 dark:bg-white/[0.03]">
            {[...EXPLORE_COMMANDS, ...FUN_COMMANDS, ...SYSTEM_COMMANDS].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runQuickCommand(cmd)}
                className="shrink-0 rounded-md border border-slate-900/12 bg-white/85 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-slate-700 transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-[var(--accent-border)] dark:hover:text-[var(--accent)]"
              >
                {cmd}
              </button>
            ))}
          </div>

          {/* Ephemeral Tab-completion hint row */}
          {completions.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-slate-900/8 bg-white/55 px-4 py-1.5 text-[11px] text-slate-600 dark:border-white/8 dark:bg-white/[0.03] dark:text-slate-400">
              <span className="font-sans text-[10px] font-semibold tracking-[0.12em] uppercase">
                Matches:
              </span>
              {completions.map((match) => (
                <button
                  key={match}
                  type="button"
                  onClick={() => {
                    const lower = commandInput.toLowerCase();
                    if (lower.startsWith('open ')) {
                      setCommandInput(`open ${match}`);
                    } else if (lower.startsWith('ls ')) {
                      setCommandInput(`ls ${match}`);
                    } else if (lower.startsWith('cat ')) {
                      setCommandInput(`cat ${match}`);
                    } else {
                      setCommandInput(match);
                    }
                    setCompletions([]);
                    terminalInputRef.current?.focus();
                  }}
                  className="rounded px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  {match}
                </button>
              ))}
            </div>
          )}

          {/* Interactive prompt input bar */}
          <form
            onSubmit={handleTerminalSubmit}
            className="flex shrink-0 items-center gap-2 border-t border-slate-900/10 bg-white/75 px-4 py-2.5 dark:border-white/10 dark:bg-[#0c1424]/92"
          >
            <span className="shrink-0 font-semibold text-[var(--accent)]">
              <span className="hidden sm:inline">dikshit@portfolio ~ %</span>
              <span className="sm:hidden">~ %</span>
            </span>
            <input
              ref={terminalInputRef}
              type="text"
              value={commandInput}
              onChange={(event) => {
                setCommandInput(event.target.value);
                if (completions.length > 0) setCompletions([]);
              }}
              onKeyDown={handleInputKeyDown}
              placeholder="Type a command (help, resume, projects)..."
              aria-label="Terminal command input"
              autoComplete="off"
              spellCheck={false}
              className="w-full min-w-0 bg-transparent text-[12.5px] text-slate-950 placeholder-slate-500 outline-none dark:text-slate-100 dark:placeholder-slate-400"
            />
          </form>
        </div>

        {/* Desktop clickable command cheat sheet */}
        <aside className="os-scroll hidden w-[210px] shrink-0 flex-col gap-4 overflow-y-auto border-l border-slate-900/10 bg-white/45 p-3.5 md:flex dark:border-white/10 dark:bg-white/[0.02]">
          <div>
            <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Commands
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EXPLORE_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runQuickCommand(cmd)}
                  className="rounded-lg border border-slate-900/10 bg-white/75 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-[var(--accent-border)] dark:hover:bg-[var(--accent-soft)] dark:hover:text-[var(--accent)]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-900/8 dark:bg-white/8" />

          <div>
            <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Fun
            </p>
            <div className="flex flex-wrap gap-1.5">
              {FUN_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runQuickCommand(cmd)}
                  className="rounded-lg border border-slate-900/10 bg-white/75 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-[var(--accent-border)] dark:hover:bg-[var(--accent-soft)] dark:hover:text-[var(--accent)]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-900/8 dark:bg-white/8" />

          <div>
            <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              System
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SYSTEM_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runQuickCommand(cmd)}
                  className="rounded-lg border border-slate-900/10 bg-white/75 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:border-[var(--accent-border)] dark:hover:bg-[var(--accent-soft)] dark:hover:text-[var(--accent)]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-900/8 dark:bg-white/8" />

          <div>
            <p className="mb-2 px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Open Window
            </p>
            <div className="flex flex-col gap-1">
              {OPEN_TARGETS.map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => runQuickCommand(`open ${target}`)}
                  className="flex items-center justify-between rounded-lg px-2 py-1 text-left font-mono text-[11px] text-slate-700 transition-colors hover:bg-slate-900/6 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  <span>open {target}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </WindowFrame>
  );
}
