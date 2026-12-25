import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';

type TimerMode = 'focus' | 'short' | 'long';
type AmbientMode = 'off' | 'rain' | 'hum';

const MODE_CONFIG: Record<TimerMode, { label: string; seconds: number }> = {
  focus: { label: 'Focus', seconds: 25 * 60 },
  short: { label: 'Short', seconds: 5 * 60 },
  long: { label: 'Long', seconds: 15 * 60 },
};

interface FocusWidgetProps {
  isMuted: boolean;
  isHidden?: boolean;
  onShowToast?: (message: string) => void;
}

function formatMMSS(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FocusWidget({
  isMuted,
  isHidden = false,
  onShowToast,
}: FocusWidgetProps) {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<TimerMode>('focus');
  const [remaining, setRemaining] = useState(MODE_CONFIG.focus.seconds);
  const [running, setRunning] = useState(false);
  const [ambient, setAmbient] = useState<AmbientMode>('off');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const stopSourceRef = useRef<(() => void) | null>(null);

  const ensureAudioContext = useCallback(() => {
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = isMuted ? 0 : 0.25;
    gain.connect(ctx.destination);
    audioCtxRef.current = ctx;
    masterGainRef.current = gain;
    return ctx;
  }, [isMuted]);

  const stopAmbientNodes = useCallback(() => {
    if (stopSourceRef.current) {
      stopSourceRef.current();
      stopSourceRef.current = null;
    }
  }, []);

  const playCompletionChime = useCallback(() => {
    if (isMuted) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || !masterGainRef.current) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(masterGainRef.current);
      osc.start(now);
      osc.stop(now + 0.58);
    } catch {
      // Ignore Web Audio blocks.
    }
  }, [ensureAudioContext, isMuted]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          playCompletionChime();
          onShowToast?.(`${MODE_CONFIG[mode].label} session complete.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, playCompletionChime, onShowToast]);

  // Sync master gain with Menu Bar global mute
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        isMuted ? 0 : 0.25,
        audioCtxRef.current.currentTime,
        0.04,
      );
    }
  }, [isMuted]);

  // Close AudioContext cleanly on unmount
  useEffect(() => {
    return () => {
      stopAmbientNodes();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
      audioCtxRef.current = null;
      masterGainRef.current = null;
    };
  }, [stopAmbientNodes]);

  const selectAmbient = (next: AmbientMode) => {
    stopAmbientNodes();
    setAmbient(next);

    if (next === 'off') return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx || !masterGainRef.current) return;

      if (next === 'rain') {
        // Soft synthesized rain: filtered looping white-noise buffer
        const length = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.04 * white) / 1.04;
          data[i] = lastOut * 2.4;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 900;
        bandpass.Q.value = 0.65;

        const gain = ctx.createGain();
        gain.gain.value = 0.48;

        source.connect(bandpass);
        bandpass.connect(gain);
        gain.connect(masterGainRef.current);
        source.start();

        stopSourceRef.current = () => {
          try {
            source.stop();
            source.disconnect();
            bandpass.disconnect();
            gain.disconnect();
          } catch {
            // Already stopped.
          }
        };
      } else {
        // Gentle warm low-pass harmonic drone
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'triangle';
        osc1.frequency.value = 110;
        osc2.type = 'sine';
        osc2.frequency.value = 164.81;

        filter.type = 'lowpass';
        filter.frequency.value = 280;

        gain.gain.value = 0.14;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(masterGainRef.current);

        osc1.start();
        osc2.start();

        stopSourceRef.current = () => {
          try {
            osc1.stop();
            osc2.stop();
            osc1.disconnect();
            osc2.disconnect();
            filter.disconnect();
            gain.disconnect();
          } catch {
            // Already stopped.
          }
        };
      }
    } catch {
      setAmbient('off');
    }
  };

  const selectMode = (next: TimerMode) => {
    setMode(next);
    setRunning(false);
    setRemaining(MODE_CONFIG[next].seconds);
  };

  const toggleRunning = () => {
    if (remaining === 0) {
      setRemaining(MODE_CONFIG[mode].seconds);
    }
    if (!running) {
      // Unlock AudioContext on user gesture so completion chime works cleanly.
      ensureAudioContext();
    }
    setRunning((prev) => !prev);
  };

  const resetTimer = () => {
    setRunning(false);
    setRemaining(MODE_CONFIG[mode].seconds);
  };

  if (isHidden) return null;

  const total = MODE_CONFIG[mode].seconds;
  const progress = total > 0 ? Math.max(0, Math.min(1, 1 - remaining / total)) : 0;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      data-no-context-menu="true"
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.stopPropagation()}
      className="fixed right-6 bottom-[106px] z-[16] hidden md:block"
    >
      {!expanded ? (
        <div className="focus-widget-glass flex items-center gap-1.5 rounded-full py-1.5 pr-2 pl-2.5 text-slate-800 dark:text-slate-100">
          <button
            type="button"
            onClick={toggleRunning}
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
            className="accent-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full border shadow-xs transition-colors"
          >
            {running ? <Pause className="h-3 w-3" /> : <Play className="ml-0.5 h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex items-center gap-2 rounded-full px-1.5 py-0.5 text-left"
          >
            <span className="font-mono text-[12px] font-semibold tracking-tight tabular-nums">
              {formatMMSS(remaining)}
            </span>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {MODE_CONFIG[mode].label}
            </span>
            {ambient !== 'off' && !isMuted && (
              <Volume2 className="h-3 w-3 text-[var(--accent)]" />
            )}
            <ChevronUp className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
          </button>
        </div>
      ) : (
        <div className="focus-widget-glass animate-overlay-in w-[238px] rounded-2xl p-3.5 text-slate-900 dark:text-slate-100">
          {/* Header */}
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-600 uppercase dark:text-slate-400">
              Focus Timer
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse focus timer"
              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/8 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Mode selector pills */}
          <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-900/10 bg-white/45 p-0.5 dark:border-white/10 dark:bg-white/[0.04]">
            {(['focus', 'short', 'long'] as TimerMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectMode(m)}
                className={`rounded-[9px] py-1 text-[10.5px] font-semibold transition-colors ${
                  mode === m
                    ? 'bg-white text-slate-950 shadow-xs dark:bg-white/16 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {MODE_CONFIG[m].label}
              </button>
            ))}
          </div>

          {/* Progress ring + countdown */}
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center">
              <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.14"
                  strokeWidth="4"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span className="absolute font-mono text-[11px] font-semibold tabular-nums">
                {Math.round(progress * 100)}%
              </span>
            </div>

            <div className="flex flex-1 flex-col items-end gap-2">
              <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
                {formatMMSS(remaining)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reset timer"
                  className="liquid-glass-pill flex h-7 w-7 items-center justify-center rounded-lg text-slate-700 hover:bg-white/90 dark:text-slate-200 dark:hover:bg-white/14"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleRunning}
                  className="accent-btn inline-flex h-7 items-center gap-1.5 rounded-lg border px-3 text-[11.5px] font-semibold shadow-xs"
                >
                  {running ? (
                    <>
                      <Pause className="h-3 w-3" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      <span>Start</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Synthesized Ambient Sound */}
          <div className="border-t border-slate-900/10 pt-2.5 dark:border-white/10">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.12em] text-slate-600 uppercase dark:text-slate-400">
                {isMuted ? (
                  <VolumeX className="h-3 w-3" />
                ) : (
                  <Volume2 className="h-3 w-3" />
                )}
                Ambient
              </span>
              {isMuted && ambient !== 'off' && (
                <span className="text-[9.5px] font-medium text-amber-700 dark:text-amber-300">
                  Muted
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'off', label: 'Off' },
                  { id: 'rain', label: 'Rain' },
                  { id: 'hum', label: 'Hum' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectAmbient(opt.id)}
                  className={`rounded-lg border py-1 text-[10.5px] font-medium transition-colors ${
                    ambient === opt.id
                      ? 'accent-pill-active'
                      : 'border-slate-900/10 bg-white/50 text-slate-600 hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
