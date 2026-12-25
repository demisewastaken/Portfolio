import { useState } from 'react';
import { ArrowDown, ArrowRight, ImagePlus } from 'lucide-react';
import {
  portfolio,
  profilePhotoFocus,
  resolveAssetUrl,
  skillGroups,
} from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface AboutWindowProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  onFocus: () => void;
  onClose: () => void;
  onCommitClose: () => void;
  onMinimize: () => void;
  onCommitMinimize: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
  onShowToast?: (message: string) => void;
  onOpenContact: () => void;
}

export function AboutWindow({
  windowState,
  isActive,
  offset,
  onFocus,
  onClose,
  onCommitClose,
  onMinimize,
  onCommitMinimize,
  onToggleMaximize,
  onMoveOffset,
  onShowToast,
  onOpenContact,
}: AboutWindowProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const photoUrl =
    portfolio.profileImage && !imgFailed
      ? resolveAssetUrl(portfolio.profileImage)
      : null;
  const resumeUrl = portfolio.resumePath
    ? resolveAssetUrl(portfolio.resumePath)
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
      maxWidthClass="max-w-[820px]"
    >
      <div className="mx-auto flex min-h-full w-full max-w-[860px] items-center">
        <div className="grid w-full grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-[232px_1fr] md:gap-7 md:p-7">
          {/* Left column: Portrait frame */}
          <div className="mx-auto w-full max-w-[216px] md:mx-0 md:max-w-none md:self-center">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-slate-900/10 bg-gradient-to-b from-sky-100/90 via-indigo-50/90 to-slate-100/90 shadow-[0_16px_38px_rgba(24,52,98,0.14)] dark:border-white/12 dark:bg-[#0d1424] dark:bg-none dark:shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={portfolio.profileImageAlt}
                  onError={() => setImgFailed(true)}
                  className={`h-full w-full ${profilePhotoFocus.portrait}`}
                />
              ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-between p-5 text-center dark:bg-[radial-gradient(95%_75%_at_50%_24%,rgba(71,98,148,0.4)_0%,rgba(20,30,52,0.92)_56%,rgba(9,13,24,1)_100%)]">
                  {/* Soft decorative studio rings */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[22%] left-1/2 h-40 w-40 -translate-x-1/2 rounded-full border border-sky-900/[0.07] dark:border-white/[0.06]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[18%] left-1/2 h-52 w-52 -translate-x-1/2 rounded-full border border-sky-900/[0.05] dark:border-white/[0.04]"
                  />

                  <span className="liquid-glass-pill relative z-10 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-slate-600 uppercase dark:text-slate-300/85">
                    <ImagePlus className="h-3 w-3 text-slate-500 dark:text-slate-300/80" />
                    Portrait
                  </span>

                  {/* Monogram centerpiece */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border border-white/80 bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_12px_28px_rgba(30,64,120,0.14)] dark:border-white/16 dark:bg-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_rgba(0,0,0,0.45)]">
                      <span className="text-2xl font-semibold tracking-wider text-slate-800 dark:text-slate-100/95">
                        {portfolio.shortMonogram}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Add your photo to
                      <br />
                      <code className="mt-0.5 inline-block rounded border border-slate-900/10 bg-white/70 px-1.5 py-0.5 text-[10px] text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-300/90">
                        public/images/profile.jpg
                      </code>
                    </p>
                  </div>

                  {/* Subtle bottom horizon accent */}
                  <div className="relative z-10 h-px w-16 bg-gradient-to-r from-transparent via-slate-400/50 to-transparent dark:via-white/25" />
                </div>
              )}

              {/* Inner soft rim overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/50 dark:ring-white/10"
              />
            </div>
          </div>

          {/* Right column: Identity, bio, categorized skills, CTAs */}
          <div className="flex min-w-0 flex-col justify-between gap-5">
            <div className="flex min-w-0 flex-col items-start">
              {/* Role badge */}
              <div className="liquid-glass-pill mb-3.5 inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1">
                <span className="accent-dot h-1.5 w-1.5 shrink-0 rounded-full" />
                <span className="text-[10px] leading-snug font-semibold tracking-[0.1em] text-slate-700 uppercase sm:text-[10.5px] sm:tracking-[0.12em] dark:text-slate-200/90">
                  {portfolio.roleBadge}
                </span>
              </div>

              {/* Greeting heading */}
              <h1 className="mb-2.5 text-[28px] leading-[1.12] font-semibold tracking-tight text-slate-900 sm:text-3xl md:text-[32px] dark:text-white">
                {portfolio.greeting}
              </h1>

              {/* Bio paragraph */}
              <p className="mb-4 max-w-[54ch] text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300/90">
                {portfolio.bio}
              </p>

              {/* Categorized Skills */}
              <div className="w-full space-y-2">
                {skillGroups.map((group) => (
                  <div
                    key={group.category}
                    className="grid grid-cols-1 gap-1.5 sm:grid-cols-[118px_1fr] sm:items-center sm:gap-2.5"
                  >
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                      {group.category}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <span
                          key={skill}
                          className="liquid-glass-pill rounded-full px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-white/80 dark:text-slate-200/95 dark:hover:border-white/25 dark:hover:bg-white/14"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
              {resumeUrl && (
                <a
                  href={resumeUrl}
                  download={portfolio.resumeDownloadName}
                  onClick={() => onShowToast?.('Downloading Resume...')}
                  className="group liquid-glass-pill inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_12px_rgba(20,48,96,0.06)] transition-transform duration-150 hover:bg-white/85 active:scale-[0.985] dark:text-slate-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:border-white/25 dark:hover:bg-white/[0.14]"
                >
                  <span>Download CV</span>
                  <ArrowDown className="h-4 w-4 text-slate-500 transition-transform duration-150 group-hover:translate-y-0.5 group-hover:text-slate-900 dark:text-slate-300 dark:group-hover:text-white" />
                </a>
              )}

              <button
                type="button"
                onClick={onOpenContact}
                className="group accent-btn inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_rgba(15,23,42,0.16)] transition-transform duration-150 active:scale-[0.985]"
              >
                <span>Let&apos;s Connect</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}
