import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import type { WindowId, WindowState } from '../types/window';

interface WindowFrameProps {
  windowState: WindowState;
  isActive: boolean;
  offset: { x: number; y: number };
  onFocus: () => void;
  onClose: () => void;
  onCommitClose?: () => void;
  onMinimize: () => void;
  onCommitMinimize?: () => void;
  onToggleMaximize: () => void;
  onMoveOffset: (next: { x: number; y: number }) => void;
  maxWidthClass?: string;
  heightClass?: string;
  bodyClassName?: string;
  children: ReactNode;
}

const GENIE_MINIMIZE_DURATION_MS = 500;
const GENIE_RESTORE_DURATION_MS = 440;
const GENIE_SIDE_SAMPLES = 8; // 2 top + 8 right + 2 bottom + 8 left = 20 vertices per frame

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    document.documentElement.dataset.reduceMotion === 'true' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getDockIconCenter(id: WindowId): { x: number; y: number; width: number } {
  const btn = document.querySelector<HTMLElement>(`[data-dock-id="${id}"]`);
  if (btn) {
    const rect = btn.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const clampedY = Math.min(rect.top + rect.height / 2, window.innerHeight - 38);
      return {
        x: rect.left + rect.width / 2,
        y: clampedY,
        width: rect.width,
      };
    }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight - 38, width: 46 };
}

function pulseDockIcon(id: WindowId) {
  if (prefersReducedMotion()) return;
  const img = document.querySelector<HTMLElement>(`[data-dock-id="${id}"] img`);
  const fallback = document.querySelector<HTMLElement>(`[data-dock-id="${id}"] > div`);
  const target = img ?? fallback;
  if (!target || typeof target.animate !== 'function') return;

  target.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(0.86)', offset: 0.34 },
      { transform: 'scale(1.08)', offset: 0.7 },
      { transform: 'scale(1)' },
    ],
    {
      duration: 240,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  );
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Generates synchronized classic macOS Genie keyframes (20-vertex curved polygon +
 * curved X-arc translate3d + skewX + subtle rotate + scale) pulling the window
 * asymmetrically sideways and funneling smoothly into the target Dock icon.
 */
function buildGenieKeyframes(
  winRect: DOMRect,
  dock: { x: number; y: number; width: number },
  baseX: number,
  baseY: number,
): Keyframe[] {
  const winCenterX = winRect.left + winRect.width / 2;
  const winBottomY = winRect.bottom;
  const footDX = dock.x - winCenterX;
  const footDY = dock.y - winBottomY;

  // Guarantee a graceful sideways swing (subtle right-leaning S-curve when nearly centered).
  const swingDir = Math.abs(footDX) < 38 ? 1 : Math.sign(footDX);
  const bowAmp = clamp(Math.abs(footDX) * 0.2 + 48, 48, 92);

  // Target neck width in % of the window's own width (~44–48px matching Dock icon width).
  const neckHalfPct = clamp(((dock.width * 0.92) / Math.max(winRect.width, 1)) * 50, 3, 26);
  const sideMaxShiftPct = clamp((footDX / Math.max(winRect.width, 1)) * 42, -32, 32);

  const stops = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.82, 0.92, 1];

  return stops.map((p) => {
    // Phase 1 (0 -> 0.42): upper edge stays high & broad while lower sides pinch & swing.
    // Phase 2 (0.42 -> 1): upper body accelerates swiftly down along the curved funnel.
    const topDropProgress =
      p <= 0.42
        ? smoothstep(p / 0.42) * 0.12
        : 0.12 + Math.pow((p - 0.42) / 0.58, 1.38) * 0.86;

    const neckPinch = smoothstep(p / 0.48);
    const topPinch = p <= 0.3 ? 0 : smoothstep((p - 0.3) / 0.7);

    const topY = topDropProgress * 96; // 0% -> 96%
    const botY = 100;

    // Half-widths at top and bottom of the funnel (% of window width).
    const topHalf = lerp(50, Math.max(neckHalfPct * 1.15, 10), topPinch * 0.92);
    const botHalf = lerp(50, neckHalfPct, neckPinch);

    // Sideways swing curve (S-bow peaking mid-flight and converging at exact Dock center).
    const arcEnv = Math.sin(Math.PI * p) * (1 - p * 0.38);
    const topCenterX = 50 - swingDir * arcEnv * 6 * (1 - p);
    const botCenterX =
      50 +
      sideMaxShiftPct * Math.sin(Math.PI * p * 0.92) +
      swingDir * (1 - p) * neckPinch * 7;

    // Build 20-vertex closed polygon (2 top + 8 right + 2 bottom + 8 left).
    const topL = clamp(topCenterX - topHalf, 0, 100);
    const topR = clamp(topCenterX + topHalf, 0, 100);
    const botL = clamp(botCenterX - botHalf, 0, 100);
    const botR = clamp(botCenterX + botHalf, 0, 100);

    const points: string[] = [
      `${topL.toFixed(2)}% ${topY.toFixed(2)}%`,
      `${topR.toFixed(2)}% ${topY.toFixed(2)}%`,
    ];

    // Right side flowing down with concave cubic curve into the narrow funnel neck.
    for (let i = 1; i <= GENIE_SIDE_SAMPLES; i += 1) {
      const s = i / (GENIE_SIDE_SAMPLES + 1);
      const y = lerp(topY, botY, s);
      // Fast early pinch into a slender waist for unmistakable Genie bell-curve silhouette.
      const waist = Math.pow(s, 0.72);
      const c = smoothstep(waist);
      const bow = Math.sin(Math.PI * s) * swingDir * neckPinch * 5.2;
      const x = clamp(lerp(topR, botR, c) + bow, 0, 100);
      points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }

    points.push(`${botR.toFixed(2)}% ${botY.toFixed(2)}%`);
    points.push(`${botL.toFixed(2)}% ${botY.toFixed(2)}%`);

    // Left side flowing back up with matching concave S-curve.
    for (let i = GENIE_SIDE_SAMPLES; i >= 1; i -= 1) {
      const s = i / (GENIE_SIDE_SAMPLES + 1);
      const y = lerp(topY, botY, s);
      const waist = Math.pow(s, 0.72);
      const c = smoothstep(waist);
      const bow = Math.sin(Math.PI * s) * swingDir * neckPinch * 5.2;
      const x = clamp(lerp(topL, botL, c) + bow, 0, 100);
      points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
    }

    // Curved 2D foot trajectory pulling bottom-center straight into the Dock icon center.
    const footT = smoothstep(clamp(p / 0.84, 0, 1));
    const tx = baseX + footDX * Math.pow(p, 1.18) + swingDir * bowAmp * arcEnv;
    const ty = baseY + footDY * footT;

    // Visible content lean/bend synchronized with the funnel arc.
    const skewDeg = -swingDir * Math.sin(Math.PI * p) * 10.5;
    const rotDeg = swingDir * Math.sin(Math.PI * p) * 2.8;
    const scaleX = lerp(1, 0.14, Math.pow(p, 1.25));
    const scaleY = lerp(1, 0.12, Math.pow(p, 1.15));

    // Hold solid opacity through ~80% travel so the sideways Genie arc reads vividly.
    const opacity =
      p <= 0.8
        ? lerp(1, 0.9, p / 0.8)
        : lerp(0.9, 0, (p - 0.8) / 0.2);

    return {
      offset: p,
      clipPath: `polygon(${points.join(', ')})`,
      transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) skewX(${skewDeg.toFixed(2)}deg) rotate(${rotDeg.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
      opacity: Number(opacity.toFixed(3)),
    };
  });
}

export function WindowFrame({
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
  maxWidthClass = 'max-w-[780px]',
  heightClass = '',
  bodyClassName = 'os-scroll relative z-10 min-h-0 flex-1 overflow-y-auto',
  children,
}: WindowFrameProps) {
  const animShellRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const activeAnimRef = useRef<Animation | null>(null);
  const genieAnimRef = useRef<Animation | null>(null);
  const flipAnimRef = useRef<Animation | null>(null);
  const animGenRef = useRef(0);
  const isDraggingRef = useRef(false);

  const prevOpenRef = useRef(windowState.isOpen);
  const prevMinRef = useRef(windowState.isMinimized);
  const prevMinimizingRef = useRef(Boolean(windowState.isMinimizing));
  const prevClosingRef = useRef(Boolean(windowState.isClosing));
  const prevMaximizedRef = useRef(windowState.isMaximized);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;

  const preFullscreenRectRef = useRef<{
    left: number;
    top: number;
    width: number;
    height: number;
    radius: string;
  } | null>(null);

  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const onCommitMinimizeRef = useRef(onCommitMinimize);
  const onCommitCloseRef = useRef(onCommitClose);
  onCommitMinimizeRef.current = onCommitMinimize;
  onCommitCloseRef.current = onCommitClose;

  const isVisible = windowState.isOpen && !windowState.isMinimized;
  const isExiting = Boolean(windowState.isMinimizing || windowState.isClosing);

  const clearGenieStyles = () => {
    const shell = animShellRef.current;
    if (shell) {
      shell.style.willChange = '';
    }
    const section = sectionRef.current;
    if (section) {
      section.classList.remove('window-genie-active');
      section.style.transformOrigin = '';
      section.style.clipPath = '';
      section.style.willChange = '';
    }
  };

  const cancelRunningAnims = () => {
    animGenRef.current += 1;
    if (activeAnimRef.current) {
      activeAnimRef.current.cancel();
      activeAnimRef.current = null;
    }
    if (genieAnimRef.current) {
      genieAnimRef.current.cancel();
      genieAnimRef.current = null;
    }
    if (flipAnimRef.current) {
      flipAnimRef.current.cancel();
      flipAnimRef.current = null;
    }
    clearGenieStyles();
  };

  useEffect(() => {
    return () => cancelRunningAnims();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Capture live floating rect while visible & not maximized so Escape fullscreen exit FLIPs cleanly too.
  useEffect(() => {
    if (!isVisible || isExiting || windowState.isMaximized) return;
    const id = requestAnimationFrame(() => {
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        preFullscreenRectRef.current = {
          left: r.left,
          top: r.top,
          width: r.width,
          height: r.height,
          radius: '20px',
        };
      }
    });
    return () => cancelAnimationFrame(id);
  }, [isVisible, isExiting, windowState.isMaximized, offset.x, offset.y]);

  const getBaseTranslate = (isMax: boolean) => {
    if (isMax || window.innerWidth < 768) {
      return { baseX: 0, baseY: 0 };
    }
    return { baseX: offsetRef.current.x, baseY: offsetRef.current.y };
  };

  // Smooth open, in-place close, classic macOS Genie minimize, and reverse Genie restore.
  useLayoutEffect(() => {
    const wasOpen = prevOpenRef.current;
    const wasMin = prevMinRef.current;
    const wasMinimizing = prevMinimizingRef.current;
    const wasClosing = prevClosingRef.current;

    prevOpenRef.current = windowState.isOpen;
    prevMinRef.current = windowState.isMinimized;
    prevMinimizingRef.current = Boolean(windowState.isMinimizing);
    prevClosingRef.current = Boolean(windowState.isClosing);

    const shell = animShellRef.current;
    const section = sectionRef.current;
    const reduced = prefersReducedMotion();

    // 1. Minimize started -> macOS Genie curved funnel into matching Dock icon.
    if (!wasMinimizing && windowState.isMinimizing && isVisible) {
      cancelRunningAnims();
      if (reduced || !section || typeof section.animate !== 'function') {
        pulseDockIcon(windowState.id);
        onCommitMinimizeRef.current?.();
        return;
      }

      const gen = animGenRef.current;
      const winRect = section.getBoundingClientRect();
      const dock = getDockIconCenter(windowState.id);
      const { baseX, baseY } = getBaseTranslate(windowState.isMaximized);

      // Temporary solid backing avoids Chromium/WebKit live backdrop-filter flicker under clip-path.
      section.classList.add('window-genie-active');
      section.style.transformOrigin = '50% 100%';
      section.style.willChange = 'transform, clip-path, opacity';

      const keyframes = buildGenieKeyframes(winRect, dock, baseX, baseY);
      const anim = section.animate(keyframes, {
        duration: GENIE_MINIMIZE_DURATION_MS,
        easing: 'linear',
        fill: 'forwards',
      });
      genieAnimRef.current = anim;

      anim.onfinish = () => {
        if (animGenRef.current !== gen) return;
        pulseDockIcon(windowState.id);
        onCommitMinimizeRef.current?.();
      };
      return;
    }

    // 2. Close started -> distinct gentle in-place fade + scale down (NO Genie curve).
    if (!wasClosing && windowState.isClosing && isVisible) {
      cancelRunningAnims();
      if (reduced || !shell || !section || typeof shell.animate !== 'function') {
        onCommitCloseRef.current?.();
        return;
      }

      const gen = animGenRef.current;
      const shellRect = shell.getBoundingClientRect();
      const winRect = section.getBoundingClientRect();
      shell.style.transformOrigin = `${(winRect.left + winRect.width / 2 - shellRect.left).toFixed(1)}px ${(winRect.top + winRect.height / 2 - shellRect.top).toFixed(1)}px`;
      shell.style.willChange = 'transform, opacity';

      const anim = shell.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          { transform: 'translate3d(0, 4px, 0) scale(0.94)', opacity: 0 },
        ],
        {
          duration: 180,
          easing: 'cubic-bezier(0.4, 0, 1, 1)',
          fill: 'forwards',
        },
      );
      activeAnimRef.current = anim;

      anim.onfinish = () => {
        if (animGenRef.current !== gen) return;
        shell.style.willChange = '';
        activeAnimRef.current = null;
        onCommitCloseRef.current?.();
      };
      return;
    }

    // 3. Cancel mid-flight minimize/close if user re-clicked Dock icon to restore.
    if ((wasMinimizing && !windowState.isMinimizing) || (wasClosing && !windowState.isClosing)) {
      if (isVisible && !windowState.isMinimized) {
        cancelRunningAnims();
        if (shell) {
          shell.style.transform = '';
          shell.style.opacity = '';
        }
      }
    }

    // 4. Restore from minimized -> exact reverse Genie unfurl pouring out of the matching Dock icon.
    if (windowState.isOpen && wasMin && !windowState.isMinimized && !windowState.isMinimizing) {
      cancelRunningAnims();
      if (reduced || !section || typeof section.animate !== 'function') return;

      const gen = animGenRef.current;
      const winRect = section.getBoundingClientRect();
      const dock = getDockIconCenter(windowState.id);
      const { baseX, baseY } = getBaseTranslate(windowState.isMaximized);

      section.classList.add('window-genie-active');
      section.style.transformOrigin = '50% 100%';
      section.style.willChange = 'transform, clip-path, opacity';

      const reverseKeyframes = buildGenieKeyframes(winRect, dock, baseX, baseY)
        .slice()
        .reverse()
        .map((frame) => ({
          ...frame,
          offset: frame.offset !== null && frame.offset !== undefined ? 1 - frame.offset : undefined,
        }));

      const anim = section.animate(reverseKeyframes, {
        duration: GENIE_RESTORE_DURATION_MS,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      });
      genieAnimRef.current = anim;

      anim.onfinish = () => {
        if (animGenRef.current !== gen) return;
        genieAnimRef.current = null;
        clearGenieStyles();
      };
      return;
    }

    // 5. Open from closed -> crisp subtle scale-in fade.
    if (!wasOpen && windowState.isOpen && !windowState.isMinimized) {
      cancelRunningAnims();
      if (reduced || !shell || !section || typeof shell.animate !== 'function') return;

      const gen = animGenRef.current;
      const shellRect = shell.getBoundingClientRect();
      const winRect = section.getBoundingClientRect();
      shell.style.transformOrigin = `${(winRect.left + winRect.width / 2 - shellRect.left).toFixed(1)}px ${(winRect.top + winRect.height / 2 - shellRect.top).toFixed(1)}px`;
      shell.style.willChange = 'transform, opacity';

      const anim = shell.animate(
        [
          { transform: 'translate3d(0, 12px, 0) scale(0.94)', opacity: 0 },
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
        ],
        {
          duration: 220,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      );
      activeAnimRef.current = anim;

      anim.onfinish = () => {
        if (animGenRef.current !== gen) return;
        shell.style.willChange = '';
        activeAnimRef.current = null;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    windowState.isOpen,
    windowState.isMinimized,
    windowState.isMinimizing,
    windowState.isClosing,
    windowState.id,
    isVisible,
  ]);

  // Smooth GPU FLIP transition when toggling desktop true edge-to-edge fullscreen.
  useLayoutEffect(() => {
    const wasMax = prevMaximizedRef.current;
    prevMaximizedRef.current = windowState.isMaximized;

    if (wasMax === windowState.isMaximized || !isVisible || isExiting) return;
    if (window.innerWidth < 768 || prefersReducedMotion()) return;

    const shell = animShellRef.current;
    const section = sectionRef.current;
    if (!shell || !section || typeof shell.animate !== 'function') return;

    const nextRect = section.getBoundingClientRect();
    if (nextRect.width === 0 || nextRect.height === 0) return;

    const prevRect = windowState.isMaximized
      ? preFullscreenRectRef.current
      : {
          left: 0,
          top: 0,
          width: window.innerWidth,
          height: window.innerHeight,
          radius: '0px',
        };

    if (!prevRect || prevRect.width === 0 || prevRect.height === 0) return;

    if (flipAnimRef.current) {
      flipAnimRef.current.cancel();
      flipAnimRef.current = null;
    }

    const shellRect = shell.getBoundingClientRect();
    const tx = prevRect.left - nextRect.left;
    const ty = prevRect.top - nextRect.top;
    const sx = prevRect.width / nextRect.width;
    const sy = prevRect.height / nextRect.height;

    shell.style.transformOrigin = `${(nextRect.left - shellRect.left).toFixed(1)}px ${(nextRect.top - shellRect.top).toFixed(1)}px`;
    shell.style.willChange = 'transform';

    const flip = shell.animate(
      [
        {
          transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        },
        {
          transform: 'translate3d(0, 0, 0) scale(1, 1)',
        },
      ],
      {
        duration: 320,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    );
    flipAnimRef.current = flip;
    flip.onfinish = () => {
      if (flipAnimRef.current === flip) {
        shell.style.willChange = '';
        flipAnimRef.current = null;
      }
    };
  }, [windowState.isMaximized, isVisible, isExiting]);

  // Dragging (disabled on mobile and while fullscreened)
  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      const maxX = Math.max(120, window.innerWidth * 0.36);
      const maxY = Math.max(80, window.innerHeight * 0.28);

      onMoveOffset({
        x: Math.max(-maxX, Math.min(maxX, drag.originX + deltaX)),
        y: Math.max(-maxY, Math.min(maxY, drag.originY + deltaY)),
      });
    };

    const handlePointerUp = () => {
      if (dragStateRef.current) {
        dragStateRef.current = null;
        isDraggingRef.current = false;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [onMoveOffset]);

  if (!isVisible) {
    return null;
  }

  const triggerToggleFullscreen = () => {
    if (!windowState.isMaximized && sectionRef.current) {
      const r = sectionRef.current.getBoundingClientRect();
      preFullscreenRectRef.current = {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
        radius: '20px',
      };
    }
    onToggleMaximize();
  };

  const handleTitleBarPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      (event.target as HTMLElement).closest(
        'button, a, input, select, textarea, [data-no-drag]',
      )
    ) {
      return;
    }

    onFocus();
    if (windowState.isMaximized || window.innerWidth < 768) return;

    dragStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    isDraggingRef.current = true;
  };

  const handleWindowMouseDown = (event: React.MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('[data-window-control]')) {
      return;
    }
    onFocus();
  };

  const maximized = windowState.isMaximized;

  const positionStyle = maximized
    ? undefined
    : ({
        '--win-x': `${offset.x}px`,
        '--win-y': `${offset.y}px`,
      } as CSSProperties);

  return (
    <div
      style={{ zIndex: windowState.zIndex }}
      className={
        maximized
          ? 'pointer-events-none fixed inset-x-3 top-10 bottom-24 flex items-stretch justify-center md:inset-0 md:p-0'
          : 'pointer-events-none fixed inset-x-3 top-34 bottom-24 flex items-center justify-center md:inset-x-6 md:top-12 md:bottom-24'
      }
    >
      {/* GPU animation shell — keep idle without will-change so child backdrop-filter blurs siblings/wallpaper */}
      <div
        ref={animShellRef}
        className="pointer-events-none flex h-full max-h-full w-full items-center justify-center"
      >
        <section
          ref={sectionRef}
          role="dialog"
          aria-label={windowState.title}
          onMouseDown={handleWindowMouseDown}
          style={positionStyle}
          className={`liquid-glass-window caret-transparent relative flex w-full flex-col overflow-hidden ${
            isExiting ? 'pointer-events-none' : 'pointer-events-auto'
          } ${
            maximized
              ? 'liquid-glass-window-fullscreen h-full max-w-none rounded-[20px] md:h-[100dvh] md:w-screen'
              : `${maxWidthClass} ${heightClass} max-h-full rounded-[20px] md:[transform:translate3d(var(--win-x),var(--win-y),0)]`
          } ${isActive || maximized ? '' : 'liquid-glass-window-inactive'}`}
        >
          {/* Subtle top specular hairline (no uneven angled glare strip across reading surface) */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent opacity-80 dark:via-white/40 ${
              maximized ? 'md:hidden' : ''
            }`}
          />

          {/* 3-column title bar: traffic lights | centered title | spacer */}
          <div
            onPointerDown={handleTitleBarPointerDown}
            onDoubleClick={(event) => {
              if (
                (event.target as HTMLElement).closest(
                  'button, a, input, select, textarea, [data-no-drag]',
                )
              ) {
                return;
              }
              triggerToggleFullscreen();
            }}
            className={`relative z-20 grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-slate-900/8 bg-white/25 px-3 select-none dark:border-white/10 dark:bg-white/[0.03] ${
              !maximized ? 'md:cursor-grab md:active:cursor-grabbing' : ''
            }`}
          >
            {/* Traffic-light controls with generous 20x22 clickable hit targets */}
            <div
              data-no-drag="true"
              data-window-control="true"
              className="group/lights flex items-center justify-self-start"
            >
              <button
                type="button"
                data-no-drag="true"
                data-window-control="true"
                onPointerDown={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${windowState.title}`}
                title="Close"
                className="flex h-[22px] w-[20px] items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70"
              >
                <span
                  className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                    isActive
                      ? 'border-[#e0443e]/70 bg-[#ff5f57] shadow-[inset_0_1px_0_rgba(255,255,255,0.42)]'
                      : 'border-slate-900/15 bg-slate-900/18 group-hover/lights:border-[#e0443e]/70 group-hover/lights:bg-[#ff5f57] dark:border-white/10 dark:bg-white/22'
                  }`}
                >
                  <X
                    className="h-2 w-2 text-[#4c0002] opacity-0 transition-opacity duration-100 group-hover/lights:opacity-100"
                    strokeWidth={3}
                  />
                </span>
              </button>

              <button
                type="button"
                data-no-drag="true"
                data-window-control="true"
                onPointerDown={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onMinimize();
                }}
                aria-label={`Minimize ${windowState.title}`}
                title="Minimize"
                className="flex h-[22px] w-[20px] items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
              >
                <span
                  className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                    isActive
                      ? 'border-[#dea123]/70 bg-[#febc2e] shadow-[inset_0_1px_0_rgba(255,255,255,0.48)]'
                      : 'border-slate-900/15 bg-slate-900/18 group-hover/lights:border-[#dea123]/70 group-hover/lights:bg-[#febc2e] dark:border-white/10 dark:bg-white/22'
                  }`}
                >
                  <Minus
                    className="h-2 w-2 text-[#5c3c00] opacity-0 transition-opacity duration-100 group-hover/lights:opacity-100"
                    strokeWidth={3}
                  />
                </span>
              </button>

              <button
                type="button"
                data-no-drag="true"
                data-window-control="true"
                onPointerDown={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  triggerToggleFullscreen();
                }}
                aria-label={
                  maximized
                    ? `Exit fullscreen ${windowState.title}`
                    : `Enter fullscreen ${windowState.title}`
                }
                title={maximized ? 'Exit Fullscreen (Esc)' : 'Fullscreen'}
                className="flex h-[22px] w-[20px] items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
              >
                <span
                  className={`flex h-3 w-3 items-center justify-center rounded-full border ${
                    isActive
                      ? 'border-[#1aab29]/70 bg-[#28c840] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
                      : 'border-slate-900/15 bg-slate-900/18 group-hover/lights:border-[#1aab29]/70 group-hover/lights:bg-[#28c840] dark:border-white/10 dark:bg-white/22'
                  }`}
                >
                  {maximized ? (
                    <Minimize2
                      className="h-1.5 w-1.5 text-[#004d0c] opacity-0 transition-opacity duration-100 group-hover/lights:opacity-100"
                      strokeWidth={3}
                    />
                  ) : (
                    <Maximize2
                      className="h-1.5 w-1.5 text-[#004d0c] opacity-0 transition-opacity duration-100 group-hover/lights:opacity-100"
                      strokeWidth={3}
                    />
                  )}
                </span>
              </button>
            </div>

            {/* Centered title (never blocks traffic-light clicks) */}
            <h2 className="pointer-events-none min-w-0 truncate px-3 text-center text-[13px] font-semibold tracking-wide text-slate-700/90 dark:text-slate-200/88">
              {windowState.title}
            </h2>

            {/* Balancing right column */}
            <div className="pointer-events-none" aria-hidden="true" />
          </div>

          {/* Window body */}
          <div className={bodyClassName}>{children}</div>
        </section>
      </div>
    </div>
  );
}
