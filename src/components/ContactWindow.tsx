import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCopy,
  Copy,
  Mail,
  MapPin,
  Send,
} from 'lucide-react';
import { portfolio, profilePhotoFocus, resolveAssetUrl } from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface ContactWindowProps {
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
  onCopyEmail: () => void;
  onShowToast: (message: string) => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactWindow({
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
  onCopyEmail,
  onShowToast,
}: ContactWindowProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [preparedMailto, setPreparedMailto] = useState<string | null>(null);

  const avatarUrl =
    portfolio.profileImage && !avatarFailed
      ? resolveAssetUrl(portfolio.profileImage)
      : null;

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!senderName.trim()) {
      next.name = 'Please enter your name.';
    }
    if (!senderEmail.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!EMAIL_PATTERN.test(senderEmail.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!subject.trim()) {
      next.subject = 'Please add a short subject.';
    }
    if (message.trim().length < 8) {
      next.message = 'Please write at least a brief message (8+ characters).';
    }
    return next;
  };

  const buildFormattedBody = () => {
    return [
      `Hi ${portfolio.name.split(' ')[0]},`,
      '',
      message.trim(),
      '',
      '—',
      `From: ${senderName.trim()}`,
      `Reply-to: ${senderEmail.trim()}`,
    ].join('\n');
  };

  const buildMailtoUrl = () => {
    const encodedSubject = encodeURIComponent(subject.trim());
    const encodedBody = encodeURIComponent(buildFormattedBody());
    return `mailto:${portfolio.email}?subject=${encodedSubject}&body=${encodedBody}`;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setPreparedMailto(null);
      return;
    }

    const mailtoUrl = buildMailtoUrl();
    setPreparedMailto(mailtoUrl);

    const anchor = document.createElement('a');
    anchor.href = mailtoUrl;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleCopyMessage = async () => {
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setPreparedMailto(null);
      return;
    }

    const formatted = [
      `To: ${portfolio.email}`,
      `From: ${senderName.trim()} <${senderEmail.trim()}>`,
      `Subject: ${subject.trim()}`,
      '',
      message.trim(),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(formatted);
      onShowToast('Message copied to clipboard.');
    } catch {
      onShowToast('Could not access clipboard automatically.');
    }
  };

  const clearFieldError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (preparedMailto) {
      setPreparedMailto(null);
    }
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
      maxWidthClass="max-w-[840px]"
      heightClass="md:h-[min(600px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto md:overflow-hidden"
    >
      <div className="mx-auto grid w-full max-w-[920px] flex-1 grid-cols-1 md:min-h-0 md:grid-cols-[276px_1fr]">
        {/* Left info column */}
        <aside className="flex flex-col gap-5 border-b border-slate-900/10 bg-slate-900/[0.02] p-5 md:overflow-y-auto md:border-r md:border-b-0 md:p-6 dark:border-white/10 dark:bg-white/[0.02]">
          {/* Creator header */}
          <div className="flex flex-col items-start gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/80 bg-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_8px_18px_rgba(24,52,98,0.12)] dark:border-white/16 dark:bg-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={portfolio.profileImageAlt}
                    onError={() => setAvatarFailed(true)}
                    className={`h-full w-full ${profilePhotoFocus.avatar}`}
                  />
                ) : (
                  <span className="text-sm font-semibold tracking-wider text-slate-800 dark:text-slate-100">
                    {portfolio.shortMonogram}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-semibold text-slate-900 dark:text-white">
                  {portfolio.name}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{portfolio.location}</span>
                </p>
              </div>
            </div>

            <p className="text-[11.5px] leading-snug text-slate-600 dark:text-slate-300/85">
              {portfolio.institution} · {portfolio.location}
            </p>

            {/* Editable availability pill */}
            <div className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] dark:bg-emerald-400" />
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                {portfolio.availability}
              </span>
            </div>
          </div>

          {/* Direct Email card */}
          <div className="rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:border-white/10 dark:bg-white/[0.045] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                <Mail className="h-3 w-3" />
                Direct Email
              </span>
            </div>
            <p className="truncate text-[12.5px] font-medium text-slate-900 dark:text-slate-100">
              {portfolio.email}
            </p>
            <button
              type="button"
              onClick={onCopyEmail}
              className="liquid-glass-pill mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-white/85 dark:text-slate-100 dark:hover:bg-white/14"
            >
              <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
              <span>Copy Email</span>
            </button>
          </div>

          {/* Social profile links */}
          <div className="space-y-2">
            <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
              Profiles
            </p>
            <div className="flex flex-col gap-1.5">
              {portfolio.socials.map((social) => {
                const monogram = social.label
                  .split(/\s+|\/+/)
                  .filter(Boolean)
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                const logoFailed = Boolean(failedLogos[social.label]);

                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-2.5 rounded-xl border border-slate-900/10 bg-white/55 px-3 py-2 text-xs text-slate-800 transition-colors hover:border-[var(--accent-border)] hover:bg-white/85 dark:border-white/10 dark:bg-white/[0.045] dark:text-slate-100 dark:hover:border-white/24 dark:hover:bg-white/[0.1]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {logoFailed ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-900/10 bg-white/80 text-[10px] font-semibold text-slate-700 dark:border-white/15 dark:bg-white/10 dark:text-slate-100">
                          {monogram}
                        </span>
                      ) : social.lightBacking ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 p-[3px] dark:bg-transparent dark:p-0">
                          <img
                            src={resolveAssetUrl(social.iconPath)}
                            alt={`${social.label} logo`}
                            draggable={false}
                            onError={() =>
                              setFailedLogos((prev) => ({
                                ...prev,
                                [social.label]: true,
                              }))
                            }
                            className="h-5 w-5 shrink-0 object-contain"
                          />
                        </span>
                      ) : (
                        <img
                          src={resolveAssetUrl(social.iconPath)}
                          alt={`${social.label} logo`}
                          draggable={false}
                          onError={() =>
                            setFailedLogos((prev) => ({
                              ...prev,
                              [social.label]: true,
                            }))
                          }
                          className={`h-5 w-5 shrink-0 object-contain ${
                            social.darkInvert ? 'social-logo-invert' : ''
                          } ${
                            social.darkRing
                              ? 'rounded-[5px] dark:ring-1 dark:ring-white/18'
                              : ''
                          }`}
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{social.label}</p>
                        <p className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                          {social.handle}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-800 dark:text-slate-400 dark:group-hover:text-white" />
                  </a>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Mail Compose pane */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col p-5 md:overflow-y-auto md:p-6"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase dark:text-slate-400">
                New Message
              </p>
              <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
                Send a note.
              </h3>
            </div>
            <Send className="h-4 w-4 text-slate-400" />
          </div>

          {/* macOS Mail header rows */}
          <div className="mb-3 divide-y divide-slate-900/10 rounded-2xl border border-slate-900/10 bg-white/55 dark:divide-white/10 dark:border-white/12 dark:bg-white/[0.035]">
            <div className="flex items-center gap-3 px-3.5 py-2 text-xs">
              <span className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400">
                To:
              </span>
              <span className="truncate rounded-full border border-sky-500/20 bg-sky-500/10 px-2.5 py-0.5 font-medium text-sky-900 dark:border-sky-400/25 dark:bg-sky-400/14 dark:text-sky-200">
                {portfolio.email}
              </span>
            </div>

            <div className="px-3.5 py-2">
              <div className="flex items-center gap-3 text-xs">
                <label
                  htmlFor="contact-name"
                  className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400"
                >
                  Name:
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={senderName}
                  onChange={(event) => {
                    setSenderName(event.target.value);
                    clearFieldError('name');
                  }}
                  placeholder="Your name"
                  className="w-full min-w-0 bg-transparent text-[13px] text-slate-900 placeholder-slate-500 outline-none dark:text-white dark:placeholder-slate-400"
                />
              </div>
              {errors.name && (
                <p className="mt-1 pl-[76px] text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="px-3.5 py-2">
              <div className="flex items-center gap-3 text-xs">
                <label
                  htmlFor="contact-email"
                  className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400"
                >
                  From:
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={senderEmail}
                  onChange={(event) => {
                    setSenderEmail(event.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="you@domain.com"
                  className="w-full min-w-0 bg-transparent text-[13px] text-slate-900 placeholder-slate-500 outline-none dark:text-white dark:placeholder-slate-400"
                />
              </div>
              {errors.email && (
                <p className="mt-1 pl-[76px] text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="px-3.5 py-2">
              <div className="flex items-center gap-3 text-xs">
                <label
                  htmlFor="contact-subject"
                  className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400"
                >
                  Subject:
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(event) => {
                    setSubject(event.target.value);
                    clearFieldError('subject');
                  }}
                  placeholder="Internship, collab, hello..."
                  className="w-full min-w-0 bg-transparent text-[13px] text-slate-900 placeholder-slate-500 outline-none dark:text-white dark:placeholder-slate-400"
                />
              </div>
              {errors.subject && (
                <p className="mt-1 pl-[76px] text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {errors.subject}
                </p>
              )}
            </div>
          </div>

          {/* Message textarea */}
          <div className="flex min-h-[150px] flex-1 flex-col">
            <label htmlFor="contact-message" className="sr-only">
              Message
            </label>
            <textarea
              id="contact-message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                clearFieldError('message');
              }}
              placeholder="Write your message here..."
              className="min-h-[150px] w-full flex-1 resize-none rounded-2xl border border-slate-900/10 bg-white/60 p-3.5 text-[13.5px] leading-relaxed text-slate-900 placeholder-slate-500 outline-none focus:border-sky-500/55 dark:border-white/12 dark:bg-white/[0.04] dark:text-white dark:placeholder-slate-400 dark:focus:border-sky-400/55"
            />
            {errors.message && (
              <p className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {errors.message}
              </p>
            )}
          </div>

          {/* Prepared mailto confirmation notice (no fake server submission) */}
          {preparedMailto && (
            <div
              role="status"
              className="mt-3 flex flex-col gap-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Draft prepared for your mail app.</span>
              </div>
              <p className="leading-relaxed text-emerald-900/85 dark:text-emerald-200/85">
                Static site — nothing is sent to a server. If your mail app did not open
                automatically,{' '}
                <a
                  href={preparedMailto}
                  data-testid="mailto-preview-link"
                  className="font-semibold underline underline-offset-2 hover:opacity-80"
                >
                  click here to open the pre-filled email
                </a>{' '}
                or use Copy Message.
              </p>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="liquid-glass-pill inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 dark:text-slate-100 dark:hover:bg-white/14"
            >
              <ClipboardCopy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-300" />
              <span>Copy Message</span>
            </button>

            <button
              type="submit"
              className="accent-btn inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_20px_rgba(15,23,42,0.14)] transition-transform duration-150 active:scale-[0.985]"
            >
              <span>Open in Mail App</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </WindowFrame>
  );
}
