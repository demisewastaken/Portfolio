import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Cpu,
  Crown,
  ExternalLink,
  Eye,
  Film,
  Globe,
  LayoutGrid,
  Lightbulb,
  Mountain,
  Puzzle,
  Sparkles,
} from 'lucide-react';
import {
  hobbies,
  resolveAssetUrl,
  type HobbyIconKey,
  type HobbyItem,
} from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface HobbiesWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  selectedHobbyId: string | null;
  onSelectHobby: (id: string | null) => void;
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
}

function HobbyGlyph({
  icon,
  className = 'h-4 w-4',
}: {
  icon: HobbyIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'mountain':
      return <Mountain className={className} />;
    case 'puzzle':
      return <Puzzle className={className} />;
    case 'crown':
      return <Crown className={className} />;
  }
}

function HobbyLogo({
  hobby,
  hasError,
  onError,
  className,
  fallbackClassName,
}: {
  hobby: HobbyItem;
  hasError: boolean;
  onError: (id: string) => void;
  className: string;
  fallbackClassName?: string;
}) {
  if (hasError) {
    return (
      <HobbyGlyph
        icon={hobby.icon}
        className={fallbackClassName ?? className}
      />
    );
  }

  return (
    <img
      src={resolveAssetUrl(hobby.iconPath)}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => onError(hobby.id)}
      className={`${className} shrink-0 object-contain select-none ${
        hobby.darkInvert ? 'social-logo-invert' : ''
      }`}
    />
  );
}

function HobbyEntryView({
  hobby,
  iconFailed,
  onIconError,
  onBackToOverview,
}: {
  hobby: HobbyItem;
  iconFailed: boolean;
  onIconError: (id: string) => void;
  onBackToOverview: () => void;
}) {
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [profileLogoFailed, setProfileLogoFailed] = useState(false);

  useEffect(() => {
    setShowHint(false);
    setShowAnswer(false);
    setProfileLogoFailed(false);
  }, [hobby.id]);

  return (
    <div
      key={hobby.id}
      className="animate-overlay-in mx-auto flex w-full max-w-[720px] flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToOverview}
          className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-white/80 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-white/14 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Overview</span>
        </button>

        <span className="text-[11px] font-medium tracking-[0.12em] text-slate-500 uppercase dark:text-slate-400">
          Interest Note
        </span>
      </div>

      {/* Entry header */}
      <div className="flex items-start gap-4 border-b border-slate-900/10 pb-5 dark:border-white/10">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-900/10 bg-white/75 text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <HobbyLogo
            hobby={hobby}
            hasError={iconFailed}
            onError={onIconError}
            className="h-9 w-9"
            fallbackClassName="h-6 w-6"
          />
        </div>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {hobby.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300/85">
            {hobby.tagline}
          </p>
        </div>
      </div>

      {/* Description */}
      <p className="text-[14px] leading-relaxed text-slate-700 dark:text-slate-300/95">
        {hobby.summary}
      </p>

      {/* Optional profile link card (e.g. Chess.com) */}
      {hobby.profileLink && (
        <a
          href={hobby.profileLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex flex-col gap-3 rounded-2xl border border-slate-900/10 bg-white/65 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-colors hover:border-[#81B64C]/65 hover:bg-white/85 sm:flex-row sm:items-center sm:justify-between dark:border-white/12 dark:bg-white/[0.05] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:border-[#81B64C]/60 dark:hover:bg-white/[0.08]"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white/95 px-3 py-2 shadow-xs dark:border-white/25 dark:bg-white/95">
              {profileLogoFailed ? (
                <Globe className="h-5 w-5 text-[#5D9948]" />
              ) : (
                <img
                  src={resolveAssetUrl(hobby.profileLink.iconPath)}
                  alt={hobby.profileLink.label}
                  draggable={false}
                  onError={() => setProfileLogoFailed(true)}
                  className="h-6 w-auto shrink-0 object-contain select-none"
                />
              )}
            </span>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-semibold text-slate-900 dark:text-white">
                  {hobby.profileLink.label}
                </span>
                <span className="rounded-full border border-[#5D9948]/25 bg-[#81B64C]/14 px-2 py-0.5 text-[11px] font-medium text-[#3f6f2e] dark:border-[#81B64C]/30 dark:bg-[#81B64C]/18 dark:text-[#b2e068]">
                  {hobby.profileLink.handle}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                chess.com/member/demise64
              </p>
            </div>
          </div>

          <span className="accent-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold shadow-xs transition-colors">
            <span>View Profile</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </span>
        </a>
      )}

      {/* Optional lightweight interactive teaser */}
      {hobby.teaser && (
        <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] dark:border-white/12 dark:bg-white/[0.045] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="mb-2 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
            <span className="text-[11px] font-semibold tracking-[0.14em] text-slate-700 uppercase dark:text-slate-200">
              {hobby.teaser.label}
            </span>
          </div>
          <p className="text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
            {hobby.teaser.prompt}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-white/14"
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
              <span>{showHint ? 'Hide hint' : 'Reveal hint'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAnswer((prev) => !prev)}
              className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-white/14"
            >
              <Eye className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" />
              <span>{showAnswer ? 'Hide answer' : 'Reveal answer'}</span>
            </button>
          </div>

          {showHint && (
            <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200">
              <strong className="font-semibold">Hint:</strong> {hobby.teaser.hint}
            </p>
          )}
          {showAnswer && (
            <p className="mt-2 rounded-xl border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-xs leading-relaxed text-sky-950 dark:border-sky-400/20 dark:bg-sky-400/10 dark:text-sky-200">
              <strong className="font-semibold">Answer:</strong> {hobby.teaser.answer}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function HobbiesWindow({
  windowState,
  isActive,
  offset,
  selectedHobbyId,
  onSelectHobby,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
}: HobbiesWindowProps) {
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});

  const markIconFailed = (id: string) => {
    setFailedIcons((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const activeHobby = selectedHobbyId
    ? hobbies.find((item) => item.id === selectedHobbyId) ?? null
    : null;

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
      maxWidthClass="max-w-[880px]"
      heightClass="md:h-[min(600px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Desktop Notes Sidebar */}
        <aside className="hidden w-[224px] shrink-0 flex-col border-r border-slate-900/10 bg-slate-900/[0.025] p-3 md:flex dark:border-white/10 dark:bg-white/[0.02]">
          <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
            Beyond the Screen
          </p>

          <button
            type="button"
            onClick={() => onSelectHobby(null)}
            className={`mb-2 flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors ${
              activeHobby === null
                ? 'bg-sky-500/15 text-sky-900 dark:bg-white/14 dark:text-white'
                : 'text-slate-700 hover:bg-slate-900/6 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-900/10 bg-white/75 text-slate-700 dark:border-white/12 dark:bg-white/[0.08] dark:text-slate-200">
                <LayoutGrid className="h-3.5 w-3.5" />
              </span>
              Overview
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
              {hobbies.length}
            </span>
          </button>

          <div className="my-1.5 h-px bg-slate-900/8 dark:bg-white/8" />

          <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
            {hobbies.map((hobby) => {
              const selected = activeHobby?.id === hobby.id;
              return (
                <button
                  key={hobby.id}
                  type="button"
                  onClick={() => onSelectHobby(hobby.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'bg-sky-500/15 text-sky-950 dark:bg-white/14 dark:text-white'
                      : 'text-slate-700 hover:bg-slate-900/6 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-900/8 bg-white/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                    <HobbyLogo
                      hobby={hobby}
                      hasError={Boolean(failedIcons[hobby.id])}
                      onError={markIconFailed}
                      className="h-5 w-5"
                      fallbackClassName="h-3.5 w-3.5"
                    />
                  </span>
                  <span className="truncate text-[12.5px] font-medium">
                    {hobby.title}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Mobile horizontal tab strip */}
        <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-900/10 px-3 py-2.5 md:hidden dark:border-white/10">
          <button
            type="button"
            onClick={() => onSelectHobby(null)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              activeHobby === null
                ? 'border-sky-600/30 bg-white/95 text-slate-950 shadow-xs dark:border-white/25 dark:bg-white/18 dark:text-white'
                : 'border-slate-900/12 bg-white/60 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300'
            }`}
          >
            Overview
          </button>
          {hobbies.map((hobby) => {
            const selected = activeHobby?.id === hobby.id;
            return (
              <button
                key={hobby.id}
                type="button"
                onClick={() => onSelectHobby(hobby.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'border-sky-600/30 bg-white/95 text-slate-950 shadow-xs dark:border-white/25 dark:bg-white/18 dark:text-white'
                    : 'border-slate-900/12 bg-white/60 text-slate-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-300'
                }`}
              >
                <HobbyLogo
                  hobby={hobby}
                  hasError={Boolean(failedIcons[hobby.id])}
                  onError={markIconFailed}
                  className="h-5 w-5"
                  fallbackClassName="h-3.5 w-3.5"
                />
                <span>{hobby.title}</span>
              </button>
            );
          })}
        </div>

        {/* Main reading / overview pane */}
        <div className="os-scroll min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 md:p-7">
          {activeHobby ? (
            <HobbyEntryView
              hobby={activeHobby}
              iconFailed={Boolean(failedIcons[activeHobby.id])}
              onIconError={markIconFailed}
              onBackToOverview={() => onSelectHobby(null)}
            />
          ) : (
            <div className="animate-overlay-in mx-auto flex w-full max-w-[780px] flex-col gap-5">
              <div className="flex flex-col gap-1">
                <p className="text-[10.5px] font-semibold tracking-[0.16em] text-slate-500 uppercase dark:text-slate-400">
                  Journal &amp; Interests
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                  Outside the terminal.
                </h2>
                <p className="max-w-[56ch] text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300/85">
                  Six things I keep coming back to when I step away from building systems.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {hobbies.map((hobby) => (
                  <div key={hobby.id} className="relative h-full">
                    <button
                      type="button"
                      onClick={() => onSelectHobby(hobby.id)}
                      className="group flex h-full w-full flex-col items-start rounded-2xl border border-slate-900/10 bg-white/55 p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] transition-colors hover:border-sky-500/35 hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.04] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:border-white/24 dark:hover:bg-white/[0.08]"
                    >
                      <div className="mb-3 flex w-full items-center justify-between gap-2">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white/75 text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                          <HobbyLogo
                            hobby={hobby}
                            hasError={Boolean(failedIcons[hobby.id])}
                            onError={markIconFailed}
                            className="h-7 w-7"
                            fallbackClassName="h-5 w-5"
                          />
                        </span>
                        {hobby.teaser && !hobby.profileLink && (
                          <span className="rounded-full border border-slate-900/10 bg-white/70 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:border-white/12 dark:bg-white/[0.07] dark:text-slate-300">
                            Teaser
                          </span>
                        )}
                      </div>
                      <h3 className="text-[14.5px] font-semibold text-slate-900 dark:text-white">
                        {hobby.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {hobby.tagline}
                      </p>
                    </button>

                    {hobby.profileLink && (
                      <a
                        href={hobby.profileLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full border border-[#5D9948]/25 bg-[#81B64C]/14 px-2 py-0.5 text-[10px] font-semibold text-[#3f6f2e] transition-colors hover:bg-[#81B64C]/25 dark:border-[#81B64C]/35 dark:bg-[#81B64C]/18 dark:text-[#b2e068] dark:hover:bg-[#81B64C]/28"
                      >
                        <span>{hobby.profileLink.label}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </WindowFrame>
  );
}
