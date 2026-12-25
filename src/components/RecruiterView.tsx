import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Copy,
  Download,
  ExternalLink,
  Globe,
  MapPin,
  Printer,
} from 'lucide-react';
import {
  academicsData,
  galleryItems,
  portfolio,
  profilePhotoFocus,
  projects,
  resolveAssetUrl,
  skillGroups,
} from '../data/portfolio';

interface RecruiterViewProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenProject: (projectId: string) => void;
  onCopyEmail: () => void;
  onShowToast?: (message: string) => void;
}

export function RecruiterView({
  isOpen,
  onClose,
  onOpenProject,
  onCopyEmail,
  onShowToast,
}: RecruiterViewProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [githubLogoFailed, setGithubLogoFailed] = useState(false);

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

  const avatarUrl =
    portfolio.profileImage && !avatarFailed
      ? resolveAssetUrl(portfolio.profileImage)
      : null;
  const resumeUrl = portfolio.resumePath ? resolveAssetUrl(portfolio.resumePath) : null;
  const githubLogoUrl = resolveAssetUrl('images/logos/github.png');

  const topProjects = projects.slice(0, 3);
  const eventHighlights = galleryItems.filter((item) => item.category === 'Events');
  const sem3 = academicsData.btech.semesters.find((s) => s.id === 'sem-3');

  const kpis = [
    {
      label: 'B.Tech CGPA',
      value: `${academicsData.btech.currentCgpa} / ${academicsData.btech.maxCgpa}`,
      sub: 'Amrita Bengaluru',
    },
    {
      label: 'Latest SGPA',
      value: sem3?.sgpa ?? '—',
      sub: sem3?.shortLabel ?? 'Sem 3',
    },
    {
      label: 'A Level (CAIE)',
      value: '2 A* · 2 A',
      sub: academicsData.class12.examSeries,
    },
    {
      label: 'Class 10 SEE',
      value: `${academicsData.class10.gpa} / 4.0`,
      sub: 'NEB Nepal',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recruiter summary view"
      data-no-context-menu="true"
      className="recruiter-print-root os-overlay-backdrop animate-overlay-in fixed inset-0 z-[1070] overflow-y-auto px-3 py-4 sm:px-6 sm:py-6"
    >
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Sticky Action Bar */}
        <div className="no-print liquid-glass-popover sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 sm:px-4">
          <button
            type="button"
            onClick={onClose}
            className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/90 dark:text-slate-100 dark:hover:bg-white/14"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Desktop OS</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/90 dark:text-slate-100 dark:hover:bg-white/14"
            >
              <Printer className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            {resumeUrl && (
              <>
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/90 dark:text-slate-100 dark:hover:bg-white/14"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>View Resume (PDF)</span>
                </a>
                <a
                  href={resumeUrl}
                  download={portfolio.resumeDownloadName}
                  onClick={() => onShowToast?.('Downloading Resume...')}
                  className="accent-btn inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Resume</span>
                </a>
              </>
            )}
          </div>
        </div>

        {/* Main Single-Sheet Summary */}
        <article className="recruiter-print-sheet liquid-glass-popover space-y-6 rounded-3xl p-5 sm:p-8">
          {/* Profile Header */}
          <header className="flex flex-col gap-5 border-b border-slate-900/10 pb-6 sm:flex-row sm:items-center dark:border-white/10">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-900/12 bg-slate-100 shadow-sm dark:border-white/15 dark:bg-white/[0.08]">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={portfolio.profileImageAlt}
                  onError={() => setAvatarFailed(true)}
                  className={`h-full w-full ${profilePhotoFocus.avatar}`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-700 dark:text-slate-100">
                  {portfolio.shortMonogram}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-slate-700 uppercase dark:text-slate-200">
                  <span className="accent-dot h-1.5 w-1.5 rounded-full" />
                  {portfolio.roleBadge}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {portfolio.location}
                </span>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                {portfolio.name}
              </h1>

              <p className="max-w-[68ch] text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                {portfolio.bio}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`mailto:${portfolio.email}`}
                  className="text-xs font-semibold text-[var(--accent)] underline underline-offset-2 hover:opacity-80"
                >
                  {portfolio.email}
                </a>
                <button
                  type="button"
                  onClick={onCopyEmail}
                  className="no-print liquid-glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-white/90 dark:text-slate-200 dark:hover:bg-white/14"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </header>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                  {kpi.label}
                </p>
                <p className="mt-1 text-xl font-semibold tracking-tight text-slate-950 tabular-nums dark:text-white">
                  {kpi.value}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {kpi.sub}
                </p>
              </div>
            ))}
          </section>

          {/* Top 3 Featured Projects */}
          <section className="space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Featured Projects
            </h2>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {topProjects.map((project) => {
                const coverUrl = project.coverImage
                  ? resolveAssetUrl(project.coverImage)
                  : null;
                const repos =
                  project.repoLinks && project.repoLinks.length > 0
                    ? project.repoLinks
                    : project.repoUrl
                      ? [{ label: 'GitHub', url: project.repoUrl }]
                      : [];

                return (
                  <div
                    key={project.id}
                    className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-900/10 bg-white/60 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900/5 dark:bg-black/30">
                      {coverUrl && (
                        <>
                          <img
                            src={coverUrl}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl select-none dark:opacity-28"
                          />
                          <img
                            src={coverUrl}
                            alt={project.title}
                            loading="lazy"
                            className="relative z-10 h-full w-full object-contain"
                          />
                        </>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                      <div>
                        <h3 className="text-[13.5px] leading-snug font-semibold text-slate-950 dark:text-white">
                          {project.title.split(' — ')[0]}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300/90">
                          {project.tagline}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {project.techStack.slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-full border border-slate-900/10 bg-white/75 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className="no-print mt-auto space-y-1.5 pt-2">
                        <div className="flex flex-wrap gap-1.5">
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-600/20 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-200"
                            >
                              <Globe className="h-3 w-3" />
                              <span>Live</span>
                            </a>
                          )}
                          {repos.map((repo) => (
                            <a
                              key={repo.url}
                              href={repo.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-200 dark:border-white/20 dark:bg-white/10 dark:text-slate-100 dark:hover:bg-white/18"
                            >
                              {!githubLogoFailed ? (
                                <img
                                  src={githubLogoUrl}
                                  alt=""
                                  aria-hidden="true"
                                  draggable={false}
                                  onError={() => setGithubLogoFailed(true)}
                                  className="social-logo-invert h-3 w-3 shrink-0 object-contain"
                                />
                              ) : (
                                <ExternalLink className="h-3 w-3" />
                              )}
                              <span>{repos.length > 1 ? repo.label : 'GitHub'}</span>
                            </a>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenProject(project.id)}
                          className="accent-btn inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-semibold"
                        >
                          <span>Open Case Study</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Categorized Skills */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Technical Skills
            </h2>
            <div className="space-y-2 rounded-2xl border border-slate-900/10 bg-white/55 p-4 dark:border-white/10 dark:bg-white/[0.035]">
              {skillGroups.map((group) => (
                <div
                  key={group.category}
                  className="grid grid-cols-1 gap-1.5 sm:grid-cols-[140px_1fr] sm:items-center"
                >
                  <p className="text-[11px] font-semibold tracking-[0.1em] text-slate-500 uppercase dark:text-slate-400">
                    {group.category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-slate-900/10 bg-white/80 px-2.5 py-0.5 text-[11.5px] font-medium text-slate-800 dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Events / Achievements */}
          {eventHighlights.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                Events &amp; Achievements
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {eventHighlights.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-slate-900/10 bg-white/55 p-3.5 dark:border-white/10 dark:bg-white/[0.035]"
                  >
                    <h3 className="text-[12.5px] font-semibold text-slate-950 dark:text-white">
                      {ev.title}
                    </h3>
                    {ev.date && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                        <Calendar className="h-3 w-3" />
                        <span>{ev.date}</span>
                      </p>
                    )}
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300/90">
                      {ev.caption}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* All 6 Social Links */}
          <section className="space-y-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
              Profiles &amp; Links
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {portfolio.socials.map((social) => {
                const failed = failedLogos[social.label];
                const backingClass = social.lightBacking
                  ? 'rounded-md bg-slate-900 p-1 dark:bg-transparent dark:p-0'
                  : social.darkRing
                    ? 'rounded-md dark:ring-1 dark:ring-white/25'
                    : '';

                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-xl border border-slate-900/10 bg-white/60 px-3 py-2 text-slate-800 transition-colors hover:border-[var(--accent-border)] hover:bg-white/90 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-100 dark:hover:bg-white/[0.09]"
                  >
                    {failed ? (
                      <ExternalLink className="h-4 w-4 shrink-0 text-slate-500" />
                    ) : (
                      <img
                        src={resolveAssetUrl(social.iconPath)}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        onError={() =>
                          setFailedLogos((prev) => ({ ...prev, [social.label]: true }))
                        }
                        className={`h-5 w-5 shrink-0 object-contain ${backingClass} ${
                          social.darkInvert ? 'social-logo-invert' : ''
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold">{social.label}</p>
                      <p className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                        {social.handle}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
