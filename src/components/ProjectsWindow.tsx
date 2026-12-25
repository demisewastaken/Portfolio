import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderSearch,
  Globe,
  LayoutGrid,
  List,
  Search,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import {
  projects,
  resolveAssetUrl,
  type ProjectCategory,
  type ProjectItem,
  type ProjectRepoLink,
  type ProjectStatus,
} from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

function ProjectArtwork({
  title,
  category,
  accentGradient,
  compact = false,
}: {
  title: string;
  category: ProjectCategory;
  accentGradient: [string, string];
  compact?: boolean;
}) {
  const [fromColor, toColor] = accentGradient;
  const uid = useId().replace(/:/g, '');

  const pattern = () => {
    switch (category) {
      case 'Web & UI':
        return (
          <>
            <rect x="52" y="34" width="216" height="132" rx="12" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.2)" />
            <line x1="52" y1="58" x2="268" y2="58" stroke="rgba(255,255,255,0.12)" />
            <circle cx="66" cy="46" r="3" fill="rgba(255,255,255,0.35)" />
            <circle cx="76" cy="46" r="3" fill="rgba(255,255,255,0.2)" />
          </>
        );
      case 'Systems & Full-Stack':
        return (
          <>
            <rect x="44" y="42" width="102" height="116" rx="12" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" />
            <rect x="174" y="42" width="102" height="50" rx="10" fill="rgba(125,211,252,0.16)" stroke="rgba(186,230,253,0.32)" />
            <rect x="174" y="108" width="102" height="50" rx="10" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.18)" />
          </>
        );
      case 'AI & Fintech':
        return (
          <>
            {[28, 52, 76].map((r) => (
              <circle
                key={r}
                cx="160"
                cy="100"
                r={r}
                fill="none"
                stroke="rgba(165,243,252,0.32)"
                strokeWidth="1.2"
              />
            ))}
          </>
        );
    }
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{
        background: `radial-gradient(110% 95% at 72% 18%, ${fromColor} 0%, ${toColor} 78%)`,
      }}
    >
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-95"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${uid}-glow`} cx="74%" cy="22%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="200" fill={`url(#${uid}-glow)`} />
        {pattern()}
      </svg>
      {!compact && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-2.5 text-[10px] font-medium tracking-[0.18em] text-white/45 uppercase"
        >
          {title.split(' ')[0]}
        </span>
      )}
    </div>
  );
}

interface ProjectsWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  selectedProjectId: string | null;
  /** Opens a Case Study and auto-enters fullscreen when floating. */
  onOpenProjectCaseStudy: (id: string) => void;
  /** Returns to the All Projects listing (and restores floating if auto-maximized). */
  onBackToProjects: () => void;
  /** Switches directly between Case Studies while preserving fullscreen state. */
  onSwitchProject: (id: string) => void;
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
}

type SortOption = 'featured' | 'newest' | 'az';
type ViewMode = 'grid' | 'list';

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'featured', label: 'Featured / Default' },
  { value: 'newest', label: 'Newest' },
  { value: 'az', label: 'A–Z' },
];

const STATUS_STYLES: Record<ProjectStatus, string> = {
  Live: 'border-emerald-600/25 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/12 dark:text-emerald-200',
  Hackathon:
    'border-amber-600/25 bg-amber-500/12 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/12 dark:text-amber-200',
  Experiment:
    'border-sky-600/25 bg-sky-500/12 text-sky-800 dark:border-sky-400/25 dark:bg-sky-400/12 dark:text-sky-200',
};

const STATUS_DOT_STYLES: Record<ProjectStatus, string> = {
  Live: 'bg-emerald-500 dark:bg-emerald-400',
  Hackathon: 'bg-amber-500 dark:bg-amber-400',
  Experiment: 'bg-sky-500 dark:bg-sky-400',
};

const LIVE_BTN_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-xs transition-colors hover:bg-emerald-600/20 active:scale-[0.98] dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/25';

const REPO_BTN_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-200 active:scale-[0.98] dark:border-white/20 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/[0.18]';

function GitHubOctocatFallback({
  className = 'h-3.5 w-3.5 shrink-0 fill-current',
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function GitHubIcon({
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <GitHubOctocatFallback className={`${className} fill-current`} />;
  }

  return (
    <img
      src={resolveAssetUrl('images/logos/github.png')}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className={`${className} social-logo-invert object-contain`}
    />
  );
}

function getRepoLinks(project: ProjectItem): ProjectRepoLink[] {
  if (project.repoLinks && project.repoLinks.length > 0) {
    return project.repoLinks;
  }
  if (project.repoUrl) {
    return [{ label: 'GitHub', url: project.repoUrl }];
  }
  return [];
}

function getShortTitle(title: string): string {
  return title.split(' — ')[0];
}

function ProjectThumbnail({
  project,
  compact = false,
  failedImages,
  onImageError,
}: {
  project: ProjectItem;
  compact?: boolean;
  failedImages: Record<string, boolean>;
  onImageError: (key: string) => void;
}) {
  const imageKey = `cover:${project.id}`;
  const coverUrl =
    project.coverImage && !failedImages[imageKey]
      ? resolveAssetUrl(project.coverImage)
      : null;

  if (coverUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-900/[0.06] dark:bg-[#090f1d]">
        {/* Subtle ambient blurred copy fills frame seamlessly with zero harsh bars */}
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          loading={compact ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.18] blur-2xl select-none dark:opacity-[0.26]"
        />
        <img
          src={coverUrl}
          alt={`${project.title} screenshot`}
          loading={compact ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => onImageError(imageKey)}
          className="relative z-10 h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <ProjectArtwork
      title={getShortTitle(project.title)}
      category={project.category}
      accentGradient={project.accentGradient}
      compact={compact}
    />
  );
}

function ProjectCaseStudyHero({
  project,
  failedImages,
  onImageError,
}: {
  project: ProjectItem;
  failedImages: Record<string, boolean>;
  onImageError: (key: string) => void;
}) {
  const imageKey = `hero:${project.id}`;
  const coverUrl =
    project.coverImage && !failedImages[imageKey]
      ? resolveAssetUrl(project.coverImage)
      : null;

  if (!coverUrl) {
    return (
      <div className="relative aspect-[16/9] max-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-900/10 bg-[#0b1020] shadow-[0_18px_40px_rgba(20,42,82,0.18)] dark:border-white/12 dark:shadow-[0_22px_50px_rgba(0,0,0,0.48)]">
        <ProjectArtwork
          title={getShortTitle(project.title)}
          category={project.category}
          accentGradient={project.accentGradient}
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/9] max-h-[480px] w-full overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-900/[0.06] shadow-[0_20px_48px_rgba(15,23,42,0.16)] dark:border-white/12 dark:bg-[#090f1d] dark:shadow-[0_24px_60px_rgba(0,0,0,0.52)]">
      {/* Subtle ambient backdrop keeps varied screenshot ratios framed cleanly with zero crop */}
      <img
        src={coverUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.18] blur-2xl select-none dark:opacity-[0.22]"
      />
      <img
        src={coverUrl}
        alt={`${project.title} screenshot`}
        decoding="async"
        onError={() => onImageError(imageKey)}
        className="relative z-10 h-full w-full object-contain p-2 sm:p-3"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-2xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
      />
    </div>
  );
}

export function ProjectsWindow({
  windowState,
  isActive,
  offset,
  selectedProjectId,
  onOpenProjectCaseStudy,
  onBackToProjects,
  onSwitchProject,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
}: ProjectsWindowProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const listScrollRef = useRef<HTMLDivElement>(null);
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const savedListScrollTopRef = useRef(0);

  useEffect(() => {
    if (!sortMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setSortMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSortMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortMenuOpen]);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ?? 'Featured / Default';

  const categories = useMemo<ProjectCategory[]>(() => {
    const seen = new Set<ProjectCategory>();
    projects.forEach((p) => seen.add(p.category));
    return Array.from(seen);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    projects.forEach((p) => {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    });
    return counts;
  }, []);

  const featuredCount = useMemo(
    () => projects.filter((p) => p.featured).length,
    [],
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = projects.filter((project) => {
      if (selectedCategory !== 'All' && project.category !== selectedCategory) {
        return false;
      }
      if (featuredOnly && !project.featured) {
        return false;
      }
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.tagline.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q) ||
        project.techStack.some((tech) => tech.toLowerCase().includes(q))
      );
    });

    const sorted = [...filtered];
    // 'featured' / default strictly preserves exact array order 1 -> 5.
    if (sortBy === 'newest') {
      sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    } else if (sortBy === 'az') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }, [selectedCategory, featuredOnly, searchQuery, sortBy]);

  const activeProjectIndex = useMemo(
    () => projects.findIndex((project) => project.id === selectedProjectId),
    [selectedProjectId],
  );
  const activeProject =
    activeProjectIndex >= 0 ? projects[activeProjectIndex] : null;
  const prevProject =
    activeProjectIndex >= 0
      ? projects[(activeProjectIndex - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    activeProjectIndex >= 0
      ? projects[(activeProjectIndex + 1) % projects.length]
      : null;

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const handleViewMore = (id: string) => {
    if (listScrollRef.current) {
      savedListScrollTopRef.current = listScrollRef.current.scrollTop;
    }
    onOpenProjectCaseStudy(id);
  };

  const handleBackToList = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onBackToProjects();
  };

  useEffect(() => {
    if (activeProject) {
      requestAnimationFrame(() => {
        if (detailScrollRef.current) {
          detailScrollRef.current.scrollTop = 0;
        }
      });
    } else {
      requestAnimationFrame(() => {
        if (listScrollRef.current) {
          listScrollRef.current.scrollTop = savedListScrollTopRef.current;
        }
      });
    }
  }, [activeProject]);

  const hasActiveFilters =
    selectedCategory !== 'All' || featuredOnly || searchQuery.trim().length > 0;

  const clearFilters = () => {
    setSelectedCategory('All');
    setFeaturedOnly(false);
    setSearchQuery('');
  };

  const activeRepos = activeProject ? getRepoLinks(activeProject) : [];
  const hasMetadataStrip = Boolean(
    activeProject &&
      (activeProject.year ||
        activeProject.role ||
        activeProject.timeline ||
        (activeProject.deliverables && activeProject.deliverables.length > 0) ||
        activeProject.apiUrl),
  );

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
      maxWidthClass="max-w-[960px]"
      heightClass="md:h-[min(650px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {activeProject ? (
        /* Fullscreen Editorial Case Study View */
        <div
          key={activeProject.id}
          className="animate-overlay-in flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          {/* Sticky frosted breadcrumb + quick actions bar */}
          <div
            data-no-drag="true"
            className="relative z-20 flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-slate-900/10 bg-white/75 px-4 py-2.5 md:px-6 dark:border-white/10 dark:bg-[#0e1524]/90"
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                data-no-drag="true"
                onClick={handleBackToList}
                className="liquid-glass-pill inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white hover:text-slate-950 dark:text-slate-100 dark:hover:border-white/25 dark:hover:bg-white/[0.14]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All Projects</span>
              </button>
              <span className="hidden truncate text-xs font-medium text-slate-600 sm:inline dark:text-slate-300">
                {getShortTitle(activeProject.title)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeProject.liveUrl && (
                <a
                  href={activeProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LIVE_BTN_CLASS}
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span>Live Demo</span>
                </a>
              )}
              {activeRepos.map((repo) => (
                <a
                  key={repo.url}
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={REPO_BTN_CLASS}
                >
                  <GitHubIcon />
                  <span>{repo.label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Scrollable Editorial Body */}
          <div
            ref={detailScrollRef}
            className="os-scroll min-h-0 flex-1 overflow-y-auto"
          >
            <article className="mx-auto flex w-full max-w-4xl flex-col gap-7 px-5 py-6 sm:px-7 md:gap-8 md:px-10 md:py-9">
              {/* Hero Screenshot Showcase */}
              <ProjectCaseStudyHero
                project={activeProject}
                failedImages={failedImages}
                onImageError={markImageFailed}
              />

              {/* Title & Badges */}
              <header className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[activeProject.status]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[activeProject.status]}`}
                    />
                    <span>{activeProject.status}</span>
                  </span>
                  <span className="liquid-glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                    {activeProject.category}
                  </span>
                  {activeProject.year && (
                    <span className="liquid-glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums dark:text-slate-300">
                      {activeProject.year}
                    </span>
                  )}
                  {activeProject.featured && (
                    <span className="accent-pill-active inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium">
                      <Sparkles className="h-3 w-3" />
                      Featured
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl md:text-4xl dark:text-white">
                    {activeProject.title}
                  </h2>
                  <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300/90">
                    {activeProject.tagline}
                  </p>
                </div>
              </header>

              {/* Optional metadata strip — only renders confirmed fields */}
              {hasMetadataStrip && (
                <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-2xl border border-slate-900/10 bg-white/55 px-5 py-4 dark:border-white/10 dark:bg-white/[0.04]">
                  {activeProject.role && (
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                        Role
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {activeProject.role}
                      </p>
                    </div>
                  )}
                  {activeProject.timeline && (
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                        Timeline
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {activeProject.timeline}
                      </p>
                    </div>
                  )}
                  {activeProject.year && (
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                        Year
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-900 tabular-nums dark:text-slate-100">
                        {activeProject.year}
                      </p>
                    </div>
                  )}
                  {activeProject.deliverables && activeProject.deliverables.length > 0 && (
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                        Deliverables
                      </p>
                      <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {activeProject.deliverables.join(', ')}
                      </p>
                    </div>
                  )}
                  {activeProject.apiUrl && (
                    <div>
                      <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                        Deployed API
                      </p>
                      <a
                        href={activeProject.apiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        <Server className="h-3 w-3" />
                        <span>{activeProject.apiUrl.replace(/^https?:\/\//, '')}</span>
                        <Globe className="h-3 w-3 opacity-80" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Overview */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Overview
                </h3>
                <p className="max-w-[72ch] text-[15px] leading-relaxed text-slate-700 dark:text-slate-200/95">
                  {activeProject.summary}
                </p>
              </section>

              {/* Editorial write-up sections from the .docx */}
              {activeProject.sections && activeProject.sections.length > 0 && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {activeProject.sections.map((section) => (
                    <section
                      key={section.title}
                      className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-white/55 p-5 dark:border-white/10 dark:bg-white/[0.035]"
                    >
                      <h3 className="text-[11px] font-semibold tracking-[0.15em] text-slate-600 uppercase dark:text-slate-300">
                        {section.title}
                      </h3>
                      <div className="space-y-3">
                        {section.paragraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300/92"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* Key Features & Highlights */}
              <section className="space-y-3">
                <h3 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Key Features &amp; Highlights
                </h3>
                <ul className="space-y-2.5">
                  {activeProject.highlights.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-3 rounded-xl border border-slate-900/8 bg-white/55 px-4 py-3 text-[13.5px] leading-relaxed text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200/92"
                    >
                      <span
                        aria-hidden="true"
                        className="accent-dot mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Tech Stack */}
              <section className="space-y-2.5">
                <h3 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Tech Stack
                </h3>
                <div className="flex flex-wrap gap-2">
                  {activeProject.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="liquid-glass-pill rounded-full px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </section>

              {/* Footer Actions + Prev/Next Project Traversal */}
              <footer className="space-y-5 border-t border-slate-900/10 pt-6 dark:border-white/10">
                <div className="flex flex-wrap gap-2.5">
                  {activeProject.liveUrl && (
                    <a
                      href={activeProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${LIVE_BTN_CLASS} px-4 py-2 text-sm`}
                    >
                      <Globe className="h-4 w-4 shrink-0" />
                      <span>Live Demo</span>
                    </a>
                  )}
                  {activeRepos.map((repo) => (
                    <a
                      key={repo.url}
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${REPO_BTN_CLASS} px-4 py-2 text-sm`}
                    >
                      <GitHubIcon className="h-4 w-4 shrink-0" />
                      <span>
                        {activeRepos.length > 1 ? `GitHub · ${repo.label}` : 'GitHub'}
                      </span>
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick={handleBackToList}
                    className="liquid-glass-pill inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-white dark:text-slate-200 dark:hover:bg-white/[0.12] sm:ml-auto"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to All Projects</span>
                  </button>
                </div>

                {/* Previous / Next Project links (order 1 -> 5) */}
                {prevProject && nextProject && projects.length > 1 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onSwitchProject(prevProject.id)}
                      className="group flex items-center gap-3 rounded-xl border border-slate-900/10 bg-white/45 px-4 py-3 text-left transition-colors hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.08]"
                    >
                      <ChevronLeft className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:-translate-x-0.5 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                          Previous Project
                        </p>
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {getShortTitle(prevProject.title)}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSwitchProject(nextProject.id)}
                      className="group flex items-center justify-end gap-3 rounded-xl border border-slate-900/10 bg-white/45 px-4 py-3 text-right transition-colors hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.08]"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                          Next Project
                        </p>
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {getShortTitle(nextProject.title)}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
                    </button>
                  </div>
                )}
              </footer>
            </article>
          </div>
        </div>
      ) : (
        /* Finder-inspired Projects Browser */
        <div className="animate-overlay-in flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          {/* Desktop Left Sidebar */}
          <aside className="hidden w-52 shrink-0 flex-col justify-between border-r border-slate-900/10 bg-white/30 p-3.5 md:flex dark:border-white/10 dark:bg-black/18">
            <div className="space-y-4">
              <div>
                <p className="mb-2 px-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Categories
                </p>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      selectedCategory === 'All'
                        ? 'accent-pill-active'
                        : 'border-transparent text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300/85 dark:hover:bg-white/[0.07] dark:hover:text-white'
                    }`}
                  >
                    <span>All Projects</span>
                    <span className="text-[11px] opacity-75 tabular-nums">
                      {categoryCounts.All}
                    </span>
                  </button>

                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                        selectedCategory === category
                          ? 'accent-pill-active'
                          : 'border-transparent text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300/85 dark:hover:bg-white/[0.07] dark:hover:text-white'
                      }`}
                    >
                      <span className="truncate">{category}</span>
                      <span className="text-[11px] opacity-75 tabular-nums">
                        {categoryCounts[category]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-slate-900/10 dark:bg-white/10" />

              <div>
                <p className="mb-2 px-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Filter
                </p>
                <button
                  type="button"
                  onClick={() => setFeaturedOnly((prev) => !prev)}
                  aria-pressed={featuredOnly}
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    featuredOnly
                      ? 'accent-pill-active'
                      : 'border-slate-900/10 bg-white/55 text-slate-700 hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Featured
                  </span>
                  <span className="text-[11px] opacity-75 tabular-nums">
                    {featuredCount}
                  </span>
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-slate-900/8 bg-white/45 px-2.5 py-2 text-[11px] text-slate-500 tabular-nums dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400">
              Showing {filteredProjects.length} of {projects.length} projects
            </div>
          </aside>

          {/* Right Pane: Mobile Chips + Toolbar + Content */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* Compact horizontal category strip for narrow screens */}
            <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-900/10 bg-white/30 px-3 py-2 md:hidden dark:border-white/10 dark:bg-black/15">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  selectedCategory === 'All'
                    ? 'accent-pill-active'
                    : 'border-slate-900/10 bg-white/55 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                }`}
              >
                All ({categoryCounts.All})
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    selectedCategory === category
                      ? 'accent-pill-active'
                      : 'border-slate-900/10 bg-white/55 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                  }`}
                >
                  {category} ({categoryCounts[category]})
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFeaturedOnly((prev) => !prev)}
                aria-pressed={featuredOnly}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  featuredOnly
                    ? 'accent-pill-active'
                    : 'border-slate-900/10 bg-white/55 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                Featured
              </button>
            </div>

            {/* Top Toolbar */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-900/10 bg-white/20 px-3.5 py-2.5 md:px-5 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="relative basis-full sm:min-w-[180px] sm:flex-1 sm:basis-auto">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search projects or tech..."
                  aria-label="Search projects"
                  className="w-full rounded-lg border border-slate-900/12 bg-white/65 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder-slate-500 outline-none transition-colors focus:border-[var(--accent)] focus:bg-white/90 dark:border-white/12 dark:bg-white/[0.05] dark:text-white dark:placeholder-slate-400 dark:focus:bg-white/[0.08]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:bg-slate-900/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Frosted sort dropdown */}
              <div ref={sortMenuRef} className="relative flex-1 shrink-0 sm:flex-none">
                <button
                  type="button"
                  onClick={() => setSortMenuOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={sortMenuOpen}
                  aria-label={`Sort projects: ${currentSortLabel}`}
                  className="liquid-glass-pill flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition-colors hover:bg-white/85 sm:w-[156px] dark:text-slate-200 dark:hover:bg-white/[0.1] dark:hover:text-white"
                >
                  <span className="truncate">{currentSortLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
                      sortMenuOpen ? 'rotate-180 text-slate-900 dark:text-slate-200' : ''
                    }`}
                  />
                </button>

                {sortMenuOpen && (
                  <div
                    role="listbox"
                    aria-label="Sort projects"
                    className="liquid-glass-popover animate-overlay-in absolute right-0 z-30 mt-1.5 w-44 rounded-xl p-1"
                  >
                    {SORT_OPTIONS.map((option) => {
                      const selected = option.value === sortBy;
                      return (
                        <button
                          key={option.value}
                          role="option"
                          type="button"
                          aria-selected={selected}
                          onClick={() => {
                            setSortBy(option.value);
                            setSortMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                            selected
                              ? 'accent-pill-active font-medium'
                              : 'text-slate-700 hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
                          }`}
                        >
                          <span>{option.label}</span>
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Grid vs List toggle */}
              <div
                className="liquid-glass-pill flex shrink-0 items-center rounded-lg p-0.5"
                role="group"
                aria-label="View layout"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`rounded-md p-1.5 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-white/18 dark:text-white dark:shadow-none'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`rounded-md p-1.5 transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-white/18 dark:text-white dark:shadow-none'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Project Listing */}
            <div
              ref={listScrollRef}
              className="os-scroll min-h-0 flex-1 overflow-y-auto p-3.5 md:p-5"
            >
              {filteredProjects.length === 0 ? (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 text-center">
                  <div className="liquid-glass-pill flex h-12 w-12 items-center justify-center rounded-2xl">
                    <FolderSearch className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      No matching projects
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Try adjusting your search or category filter.
                    </p>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="liquid-glass-pill rounded-lg px-3.5 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-white/90 dark:text-white dark:hover:bg-white/[0.15]"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filteredProjects.map((project) => {
                    const repos = getRepoLinks(project);
                    const overflowCount = Math.max(0, project.techStack.length - 3);

                    return (
                      <article
                        key={project.id}
                        onClick={() => handleViewMore(project.id)}
                        className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-900/10 bg-white/55 text-left shadow-[0_6px_18px_rgba(24,52,98,0.06)] transition-colors duration-200 hover:border-[var(--accent-border)] hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.04] dark:shadow-none dark:hover:border-white/25 dark:hover:bg-white/[0.07]"
                      >
                        {/* Uncropped 16:9 Screenshot Thumbnail with ambient blurred backdrop */}
                        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-900/8 bg-slate-900/[0.06] dark:border-white/[0.08] dark:bg-[#090f1d]">
                          <ProjectThumbnail
                            project={project}
                            failedImages={failedImages}
                            onImageError={markImageFailed}
                          />
                        </div>

                        {/* Key Card Body */}
                        <div className="flex flex-1 flex-col gap-2.5 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[project.status]}`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_STYLES[project.status]}`}
                                />
                                <span>{project.status}</span>
                              </span>
                              {project.featured && (
                                <span className="accent-pill-active inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  <span>Featured</span>
                                </span>
                              )}
                            </div>
                            <span className="text-[10.5px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                              {project.category}
                              {project.year ? ` · ${project.year}` : ''}
                            </span>
                          </div>

                          <div>
                            <h3 className="text-[14.5px] leading-snug font-semibold tracking-tight text-slate-900 dark:text-white">
                              {project.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300/85">
                              {project.tagline}
                            </p>
                          </div>

                          {/* Top 3 tech pills + +N overflow */}
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {project.techStack.slice(0, 3).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-full border border-slate-900/10 bg-white/70 px-2 py-0.5 text-[10.5px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
                              >
                                {tech}
                              </span>
                            ))}
                            {overflowCount > 0 && (
                              <span className="rounded-full border border-slate-900/8 bg-slate-900/[0.04] px-2 py-0.5 text-[10.5px] font-medium text-slate-500 tabular-nums dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                                +{overflowCount}
                              </span>
                            )}
                          </div>

                          {/* Two-row uniform footer for identical vertical alignment across all cards */}
                          <div className="mt-auto flex flex-col gap-2 border-t border-slate-900/10 pt-3 dark:border-white/10">
                            <div className="flex flex-wrap items-center gap-2">
                              {project.liveUrl && (
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(event) => event.stopPropagation()}
                                  className={LIVE_BTN_CLASS}
                                >
                                  <Globe className="h-3.5 w-3.5 shrink-0" />
                                  <span>Live Demo</span>
                                </a>
                              )}
                              {repos.map((repo) => (
                                <a
                                  key={repo.url}
                                  href={repo.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(event) => event.stopPropagation()}
                                  className={REPO_BTN_CLASS}
                                >
                                  <GitHubIcon />
                                  <span>{repo.label}</span>
                                </a>
                              ))}
                            </div>

                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleViewMore(project.id);
                              }}
                              className="accent-btn inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold shadow-sm transition-transform active:scale-[0.985]"
                            >
                              <span>View More</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                /* Finder-style List View */
                <div className="flex flex-col divide-y divide-slate-900/8 overflow-hidden rounded-xl border border-slate-900/10 bg-white/50 dark:divide-white/[0.07] dark:border-white/10 dark:bg-white/[0.03]">
                  {filteredProjects.map((project) => {
                    const repos = getRepoLinks(project);
                    return (
                      <div
                        key={project.id}
                        onClick={() => handleViewMore(project.id)}
                        className="group flex cursor-pointer flex-wrap items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-white/80 md:flex-nowrap md:gap-4 md:px-4 dark:hover:bg-white/[0.08]"
                      >
                        <div className="aspect-[16/9] w-16 shrink-0 overflow-hidden rounded-lg border border-slate-900/10 bg-slate-900/[0.06] sm:w-20 dark:border-white/12 dark:bg-[#090f1d]">
                          <ProjectThumbnail
                            project={project}
                            compact
                            failedImages={failedImages}
                            onImageError={markImageFailed}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {project.title}
                            </span>
                            {project.featured && (
                              <Sparkles
                                className="h-3 w-3 shrink-0 text-[var(--accent)]"
                                aria-label="Featured"
                              />
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {project.category} · {project.tagline}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              className={`${LIVE_BTN_CLASS} hidden sm:inline-flex`}
                            >
                              <Globe className="h-3.5 w-3.5 shrink-0" />
                              <span>Live</span>
                            </a>
                          )}
                          {repos.map((repo) => (
                            <a
                              key={repo.url}
                              href={repo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(event) => event.stopPropagation()}
                              className={`${REPO_BTN_CLASS} hidden lg:inline-flex`}
                            >
                              <GitHubIcon />
                              <span>{repo.label}</span>
                            </a>
                          ))}
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleViewMore(project.id);
                            }}
                            className="accent-btn inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-sm transition-transform active:scale-[0.97]"
                          >
                            <span>View More</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </WindowFrame>
  );
}
