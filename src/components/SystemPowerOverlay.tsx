import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { portfolio, resolveAssetUrl } from '../data/portfolio';

export type PowerState =
  | 'active'
  | 'confirm-sleep'
  | 'confirm-restart'
  | 'confirm-shutdown'
  | 'sleeping'
  | 'shutting-down'
  | 'shutdown'
  | 'booting';

interface SystemPowerOverlayProps {
  powerState: PowerState;
  isMuted: boolean;
  reduceMotion: boolean;
  shouldPlayBootChime: boolean;
  onBootChimeConsumed: () => void;
  onCancel: () => void;
  onConfirmSleep: () => void;
  onConfirmRestart: () => void;
  onConfirmShutDown: () => void;
  onWakeFromSleep: () => void;
  onTurnOnFromShutDown: () => void;
  onBootComplete: () => void;
}

const ARM_DELAY_MS = 250;
const BOOT_DURATION_MS = 2200;
const BOOT_DURATION_REDUCED_MS = 400;
const FADE_OUT_MS = 350;

function LogoBadge({
  sizeClass,
  roundedClass,
  darkRing = false,
}: {
  sizeClass: string;
  roundedClass: string;
  darkRing?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} flex items-center justify-center border border-white/25 bg-slate-900 font-semibold tracking-wider text-white shadow-sm`}
      >
        {portfolio.shortMonogram}
      </div>
    );
  }

  return (
    <img
      src={resolveAssetUrl('images/logo.png')}
      alt={portfolio.name}
      draggable={false}
      onError={() => setFailed(true)}
      className={`${sizeClass} ${roundedClass} object-contain select-none ${
        darkRing
          ? 'ring-1 ring-white/25 shadow-[0_0_40px_rgba(255,255,255,0.12)]'
          : 'ring-1 ring-slate-900/12 dark:ring-white/25'
      }`}
    />
  );
}

const CONFIRM_COPY: Record<
  'confirm-sleep' | 'confirm-restart' | 'confirm-shutdown',
  { title: string; body: string; confirmLabel: string }
> = {
  'confirm-sleep': {
    title: 'Put this portfolio to sleep?',
    body: 'The screen will go blank until you press any key or click.',
    confirmLabel: 'Sleep',
  },
  'confirm-restart': {
    title: 'Are you sure you want to restart?',
    body: 'Open windows will close and the portfolio will reboot.',
    confirmLabel: 'Restart',
  },
  'confirm-shutdown': {
    title: 'Are you sure you want to shut down?',
    body: 'The screen will power off until you press any key or click.',
    confirmLabel: 'Shut Down',
  },
};

export function SystemPowerOverlay({
  powerState,
  isMuted,
  reduceMotion,
  shouldPlayBootChime,
  onBootChimeConsumed,
  onCancel,
  onConfirmSleep,
  onConfirmRestart,
  onConfirmShutDown,
  onWakeFromSleep,
  onTurnOnFromShutDown,
  onBootComplete,
}: SystemPowerOverlayProps) {
  const [bootProgress, setBootProgress] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isScreenVisible, setIsScreenVisible] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const closeAudioTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const onBootCompleteRef = useRef(onBootComplete);
  const onWakeFromSleepRef = useRef(onWakeFromSleep);
  const onTurnOnFromShutDownRef = useRef(onTurnOnFromShutDown);
  onBootCompleteRef.current = onBootComplete;
  onWakeFromSleepRef.current = onWakeFromSleep;
  onTurnOnFromShutDownRef.current = onTurnOnFromShutDown;

  const closeAudioContext = useCallback(() => {
    if (closeAudioTimerRef.current !== null) {
      window.clearTimeout(closeAudioTimerRef.current);
      closeAudioTimerRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close();
    }
    audioCtxRef.current = null;
  }, []);

  const playStartupChime = useCallback(() => {
    if (isMuted) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      closeAudioContext();
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.08, now + 0.09);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      master.connect(ctx.destination);

      // Soft warm macOS-inspired F-major chord (F3, C4, F4, A4)
      const freqs = [174.61, 261.63, 349.23, 440];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        oscGain.gain.value = idx === 0 ? 0.34 : 0.22;
        osc.connect(oscGain);
        oscGain.connect(master);
        osc.start(now);
        osc.stop(now + 1.4);
      });

      closeAudioTimerRef.current = window.setTimeout(() => {
        closeAudioContext();
      }, 1550);
    } catch {
      // Silently ignore autoplay / Web Audio restrictions.
    }
  }, [closeAudioContext, isMuted]);

  useEffect(() => {
    return () => {
      closeAudioContext();
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [closeAudioContext]);

  const isConfirmState =
    powerState === 'confirm-sleep' ||
    powerState === 'confirm-restart' ||
    powerState === 'confirm-shutdown';

  // Confirm modal keyboard shortcuts (capture phase so Escape/Enter never leak behind modal)
  useEffect(() => {
    if (!isConfirmState) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        if (powerState === 'confirm-sleep') onConfirmSleep();
        else if (powerState === 'confirm-restart') onConfirmRestart();
        else if (powerState === 'confirm-shutdown') onConfirmShutDown();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [
    isConfirmState,
    powerState,
    onCancel,
    onConfirmSleep,
    onConfirmRestart,
    onConfirmShutDown,
  ]);

  // Smooth fade-in on entering fullscreen black power screens
  useEffect(() => {
    if (
      powerState === 'sleeping' ||
      powerState === 'shutting-down' ||
      powerState === 'shutdown' ||
      powerState === 'booting'
    ) {
      setIsFadingOut(false);
      if (reduceMotion) {
        setIsScreenVisible(true);
        return;
      }
      const raf = window.requestAnimationFrame(() => setIsScreenVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }
    setIsScreenVisible(false);
    setIsFadingOut(false);
    return undefined;
  }, [powerState, reduceMotion]);

  // Sleep & Shut Down wake-on-any-key/click listener with 250ms arming delay
  useEffect(() => {
    if (powerState !== 'sleeping' && powerState !== 'shutdown') return;

    let armed = false;
    let triggered = false;
    const armTimer = window.setTimeout(() => {
      armed = true;
    }, ARM_DELAY_MS);

    const handleWake = (event: KeyboardEvent | PointerEvent) => {
      if (!armed || triggered) return;
      event.preventDefault();
      event.stopPropagation();
      triggered = true;

      if (powerState === 'sleeping') {
        if (reduceMotion) {
          onWakeFromSleepRef.current();
          return;
        }
        setIsFadingOut(true);
        fadeTimerRef.current = window.setTimeout(() => {
          fadeTimerRef.current = null;
          onWakeFromSleepRef.current();
        }, 260);
      } else {
        onTurnOnFromShutDownRef.current();
      }
    };

    window.addEventListener('keydown', handleWake, true);
    window.addEventListener('pointerdown', handleWake, true);

    return () => {
      window.clearTimeout(armTimer);
      window.removeEventListener('keydown', handleWake, true);
      window.removeEventListener('pointerdown', handleWake, true);
    };
  }, [powerState, reduceMotion]);

  // Separate effect for boot startup chime so consuming the flag never restarts the progress rAF.
  useEffect(() => {
    if (powerState === 'booting' && shouldPlayBootChime) {
      playStartupChime();
      onBootChimeConsumed();
    }
  }, [powerState, shouldPlayBootChime, playStartupChime, onBootChimeConsumed]);

  // Boot sequence progress animation (realistic two-stage pacing: 0 -> 0.62 -> 1.0)
  useEffect(() => {
    if (powerState !== 'booting') {
      setBootProgress(0);
      return;
    }

    const duration = reduceMotion ? BOOT_DURATION_REDUCED_MS : BOOT_DURATION_MS;
    const start = performance.now();
    let rafId = 0;
    let finished = false;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      let progress: number;
      if (reduceMotion) {
        progress = 1;
      } else if (t < 0.56) {
        // Stage 1: smooth rise to 0.62
        const local = t / 0.56;
        progress = 0.62 * (1 - Math.pow(1 - local, 2));
      } else if (t < 0.68) {
        // Stage 1->2: subtle authentic macOS pause near 62–66%
        const local = (t - 0.56) / 0.12;
        progress = 0.62 + local * 0.04;
      } else {
        // Stage 2: brisk completion to 1.0
        const local = (t - 0.68) / 0.32;
        progress = 0.66 + 0.34 * (1 - Math.pow(1 - local, 2));
      }

      setBootProgress(Math.min(1, progress));

      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!finished) {
        finished = true;
        if (reduceMotion) {
          onBootCompleteRef.current();
        } else {
          setIsFadingOut(true);
          fadeTimerRef.current = window.setTimeout(() => {
            fadeTimerRef.current = null;
            onBootCompleteRef.current();
          }, FADE_OUT_MS);
        }
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [powerState, reduceMotion]);

  if (powerState === 'active' || typeof document === 'undefined') {
    return null;
  }

  // 1. Confirmation modals (Sleep / Restart / Shut Down)
  if (isConfirmState) {
    const copy = CONFIRM_COPY[powerState];
    const handleConfirm =
      powerState === 'confirm-sleep'
        ? onConfirmSleep
        : powerState === 'confirm-restart'
          ? onConfirmRestart
          : onConfirmShutDown;

    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="power-confirm-title"
        data-no-context-menu="true"
        onClick={onCancel}
        className="os-overlay-backdrop animate-overlay-in fixed inset-0 z-[1150] flex items-center justify-center p-3 select-none"
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="liquid-glass-popover flex w-[320px] max-w-[calc(100vw-24px)] flex-col items-center rounded-2xl p-6 text-center sm:w-[344px]"
        >
          <LogoBadge sizeClass="h-12 w-12" roundedClass="rounded-xl" />

          <h2
            id="power-confirm-title"
            className="mt-4 text-[15px] font-semibold tracking-tight text-slate-950 dark:text-white"
          >
            {copy.title}
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
            {copy.body}
          </p>

          <div className="mt-5 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="liquid-glass-pill rounded-xl px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 transition-colors hover:bg-white/95 dark:text-slate-100 dark:hover:bg-white/14"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="accent-btn rounded-xl border px-3.5 py-2 text-[12.5px] font-semibold shadow-xs transition-opacity hover:opacity-92"
            >
              {copy.confirmLabel}
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  // 2. Fullscreen black power screens (sleeping / shutting-down / shutdown / booting)
  const opacityClass = isFadingOut || !isScreenVisible ? 'opacity-0' : 'opacity-100';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        powerState === 'sleeping'
          ? 'Portfolio is sleeping'
          : powerState === 'booting'
            ? 'Portfolio is restarting'
            : 'Portfolio is shut down'
      }
      data-no-context-menu="true"
      className={`fixed inset-0 z-[1200] flex flex-col items-center justify-center bg-black select-none transition-opacity ${
        powerState === 'booting' ? 'duration-[350ms]' : 'duration-[280ms]'
      } ${reduceMotion ? 'transition-none' : ''} ${
        powerState === 'sleeping' || powerState === 'shutdown' ? 'cursor-pointer' : ''
      } ${opacityClass}`}
    >
      {powerState === 'sleeping' && (
        <p className="power-breathe px-4 text-center text-xs tracking-wide text-white/55 sm:text-sm">
          Press any key or click to wake
        </p>
      )}

      {powerState === 'shutting-down' && (
        <div className="flex flex-col items-center gap-5">
          <div className="opacity-55">
            <LogoBadge sizeClass="h-14 w-14" roundedClass="rounded-2xl" darkRing />
          </div>
          <span
            aria-hidden="true"
            className={`h-5 w-5 rounded-full border-2 border-white/20 border-t-white/75 ${
              reduceMotion ? '' : 'animate-spin'
            }`}
          />
        </div>
      )}

      {powerState === 'shutdown' && (
        <p className="power-breathe px-4 text-center text-xs tracking-wide text-white/50 sm:text-sm">
          Press any key or click to turn on
        </p>
      )}

      {powerState === 'booting' && (
        <div className="flex flex-col items-center">
          <LogoBadge
            sizeClass="h-16 w-16 sm:h-20 sm:w-20"
            roundedClass="rounded-2xl"
            darkRing
          />
          <div
            role="progressbar"
            aria-label="Boot progress"
            aria-valuenow={Math.round(bootProgress * 100)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-8 h-[5px] w-44 overflow-hidden rounded-full bg-white/20 sm:w-52"
          >
            <div
              style={{ transform: `scaleX(${bootProgress.toFixed(4)})` }}
              className="h-full w-full origin-left rounded-full bg-white/90"
            />
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
