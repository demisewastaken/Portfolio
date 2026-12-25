import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  dockApps,
  dockShortcuts,
  resolveAssetUrl,
  type DockAppConfig,
  type ExternalDockItem,
} from '../data/portfolio';
import {
  DEFAULT_DOCK_ORDER,
  normalizeDockOrder,
  type DockMagnificationLevel,
  type DockSize,
} from '../types/settings';
import type { WindowId, WindowMap } from '../types/window';

type DockEntry =
  | { kind: 'app'; item: DockAppConfig }
  | ExternalDockItem;

type DragPhase = 'idle' | 'dragging' | 'settling';

const PINNED_DESKTOP_APP = dockApps.find((item) => item.id === 'desktop') ?? dockApps[0];

const REORDERABLE_ENTRY_MAP = new Map<string, DockEntry>();
for (const item of dockApps) {
  if (item.id !== PINNED_DESKTOP_APP.id) {
    REORDERABLE_ENTRY_MAP.set(item.id, { kind: 'app', item });
  }
}
for (const shortcut of dockShortcuts) {
  REORDERABLE_ENTRY_MAP.set(shortcut.id, shortcut);
}

interface DockProps {
  windows: WindowMap;
  activeWindowId: WindowId | null;
  hasVisibleWindows?: boolean;
  isHidden?: boolean;
  isOverFullscreen?: boolean;
  magnificationEnabled?: boolean;
  magnificationLevel?: DockMagnificationLevel;
  showIndicators?: boolean;
  showTooltips?: boolean;
  reduceMotion?: boolean;
  dockSize?: DockSize;
  dockOrder?: readonly string[];
  onDockAppClick: (linkedWindowId: WindowId | null) => void;
  onReorderDock?: (nextOrder: string[]) => void;
  onDraggingChange?: (dragging: boolean) => void;
  onHoverChange?: (hovered: boolean) => void;
}

const MAGNIFICATION_PEAKS: Record<
  DockMagnificationLevel,
  { scale: number; lift: number }
> = {
  subtle: { scale: 1.18, lift: 8 },
  normal: { scale: 1.36, lift: 14 },
  large: { scale: 1.54, lift: 19 },
};

const INFLUENCE_RADIUS_PX = 120;
const LERP_FACTOR = 0.24;
const SETTLE_EPSILON = 0.0015;
const DRAG_THRESHOLD_PX = 6;
const DRAG_EDGE_OVERSHOOT_PX = 12;
const SIBLING_GLIDE_TRANSITION = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
const SETTLE_TRANSITION =
  'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), filter 200ms cubic-bezier(0.22, 1, 0.36, 1)';
const FLIP_TRANSITION = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
const SETTLE_COMMIT_MS = 210;
const FLIP_CLEANUP_MS = 290;

const DESKTOP_SIZE_CLASSES: Record<
  DockSize,
  { slot: string; btn: string; img: string; divider: string }
> = {
  small: {
    slot: 'md:w-[40px]',
    btn: 'md:h-[38px] md:w-[38px]',
    img: 'md:h-[34px] md:w-[34px]',
    divider: 'md:h-7',
  },
  medium: {
    slot: 'md:w-[48px]',
    btn: 'md:h-[46px] md:w-[46px]',
    img: 'md:h-[42px] md:w-[42px]',
    divider: 'md:h-8',
  },
  large: {
    slot: 'md:w-[56px]',
    btn: 'md:h-[54px] md:w-[54px]',
    img: 'md:h-[50px] md:w-[50px]',
    divider: 'md:h-10',
  },
};

function DockIconFallback({
  label,
  imgClass,
  sizeTransitionClass,
}: {
  label: string;
  imgClass: string;
  sizeTransitionClass: string;
}) {
  const monogram = label
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`flex h-[25px] w-[25px] items-center justify-center rounded-lg border border-slate-900/10 bg-white/75 text-[9px] font-semibold text-slate-700 shadow-sm sm:h-8 sm:w-8 dark:border-white/20 dark:bg-slate-800/80 dark:text-slate-100 ${sizeTransitionClass} ${imgClass}`}
    >
      {monogram}
    </div>
  );
}

interface ActiveDragSnapshot {
  id: string;
  startIndex: number;
  dropIndex: number;
  startClientX: number;
  currentDeltaX: number;
  slotCenters: number[];
  stepPitch: number;
  minDeltaX: number;
  maxDeltaX: number;
  currentOrder: string[];
}

export function Dock({
  windows,
  activeWindowId,
  hasVisibleWindows = true,
  isHidden = false,
  isOverFullscreen = false,
  magnificationEnabled = true,
  magnificationLevel = 'normal',
  showIndicators = true,
  showTooltips = true,
  reduceMotion = false,
  dockSize = 'medium',
  dockOrder = DEFAULT_DOCK_ORDER,
  onDockAppClick,
  onReorderDock,
  onDraggingChange,
  onHoverChange,
}: DockProps) {
  const [failedIcons, setFailedIcons] = useState<Record<string, boolean>>({});
  const [dragPhase, setDragPhase] = useState<DragPhase>('idle');

  const orderedEntries = useMemo<DockEntry[]>(() => {
    const normalized = normalizeDockOrder(dockOrder, DEFAULT_DOCK_ORDER);
    const items: DockEntry[] = [{ kind: 'app', item: PINNED_DESKTOP_APP }];
    for (const id of normalized) {
      const entry = REORDERABLE_ENTRY_MAP.get(id);
      if (entry) items.push(entry);
    }
    return items;
  }, [dockOrder]);

  const reorderableIds = useMemo(
    () =>
      orderedEntries
        .slice(1)
        .map((entry) => (entry.kind === 'external' ? entry.id : entry.item.id)),
    [orderedEntries],
  );

  // Ref-driven animation & drag state — zero React re-renders during pointer movement.
  const navRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  // Outer slot wrappers own ONLY reorder displacement (translate3d) & drag lift scale.
  const slotWrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  // Inner icon containers inside <button>/<a> own ONLY rAF hover magnification.
  const iconWrapRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const pointerXRef = useRef<number | null>(null);
  const currentScalesRef = useRef<number[]>([]);
  const currentLiftsRef = useRef<number[]>([]);
  const magRafIdRef = useRef<number | null>(null);
  const prefersReducedMotionRef = useRef(false);
  const reduceMotionPropRef = useRef(reduceMotion);
  const magDisabledRef = useRef(false);
  const peakRef = useRef(MAGNIFICATION_PEAKS[magnificationLevel]);
  const entryCountRef = useRef(orderedEntries.length);

  // 3-phase drag refs ('idle' | 'dragging' | 'settling')
  const dragPhaseRef = useRef<DragPhase>('idle');
  const activeDragRef = useRef<ActiveDragSnapshot | null>(null);
  const dragRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const postSettleRafRef = useRef<number | null>(null);
  const justDraggedRef = useRef(false);
  const clickGuardTimerRef = useRef<number | null>(null);
  const cleanupDragListenersRef = useRef<(() => void) | null>(null);

  // FLIP state for external reordering (Settings ↑/↓ or Reset Order)
  const prevPositionsRef = useRef<Map<string, number>>(new Map());
  const prevDockSizeRef = useRef<DockSize>(dockSize);
  const skipNextFlipRef = useRef(false);
  const flipRafRef = useRef<number | null>(null);
  const flipCleanupTimerRef = useRef<number | null>(null);
  const flipTransitionClearRafRef = useRef<number | null>(null);

  const reorderableIdsRef = useRef<string[]>(reorderableIds);
  const onReorderDockRef = useRef(onReorderDock);
  const onDraggingChangeRef = useRef(onDraggingChange);

  const sizeCfg = DESKTOP_SIZE_CLASSES[dockSize];

  const isReducedMotion = useCallback(
    () => prefersReducedMotionRef.current || reduceMotionPropRef.current,
    [],
  );

  useEffect(() => {
    peakRef.current = MAGNIFICATION_PEAKS[magnificationLevel];
  }, [magnificationLevel]);

  useEffect(() => {
    reduceMotionPropRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    entryCountRef.current = orderedEntries.length;
    reorderableIdsRef.current = reorderableIds;
  }, [orderedEntries.length, reorderableIds]);

  useEffect(() => {
    onReorderDockRef.current = onReorderDock;
  }, [onReorderDock]);

  useEffect(() => {
    onDraggingChangeRef.current = onDraggingChange;
  }, [onDraggingChange]);

  const clearReorderStyles = useCallback((disableTransitionTemporarily: boolean) => {
    const count = Math.max(entryCountRef.current, slotWrapRefs.current.length);
    for (let i = 1; i < count; i += 1) {
      const el = slotWrapRefs.current[i];
      if (!el) continue;
      el.style.transition = disableTransitionTemporarily ? 'none' : '';
      el.style.transform = '';
      el.style.zIndex = '';
      el.style.willChange = '';
      el.style.filter = '';
    }
  }, []);

  const resetTransformsImmediately = useCallback(() => {
    pointerXRef.current = null;
    if (magRafIdRef.current !== null) {
      cancelAnimationFrame(magRafIdRef.current);
      magRafIdRef.current = null;
    }
    const count = Math.max(entryCountRef.current, iconWrapRefs.current.length);
    for (let i = 0; i < count; i += 1) {
      currentScalesRef.current[i] = 1;
      currentLiftsRef.current[i] = 0;
      const el = iconWrapRefs.current[i];
      if (el) el.style.transform = '';
    }
  }, []);

  // Reset inline hover transforms when order changes so no stale scale lingers on swapped slots.
  useEffect(() => {
    resetTransformsImmediately();
  }, [orderedEntries, resetTransformsImmediately]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      prefersReducedMotionRef.current = mq.matches;
      magDisabledRef.current = mq.matches || reduceMotion || !magnificationEnabled;
      if (magDisabledRef.current) {
        resetTransformsImmediately();
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      if (magRafIdRef.current !== null) {
        cancelAnimationFrame(magRafIdRef.current);
        magRafIdRef.current = null;
      }
    };
  }, [magnificationEnabled, reduceMotion, resetTransformsImmediately]);

  // Clean up every listener, timer, and animation frame on unmount.
  useEffect(() => {
    return () => {
      cleanupDragListenersRef.current?.();
      cleanupDragListenersRef.current = null;
      if (magRafIdRef.current !== null) {
        cancelAnimationFrame(magRafIdRef.current);
        magRafIdRef.current = null;
      }
      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
      if (postSettleRafRef.current !== null) {
        cancelAnimationFrame(postSettleRafRef.current);
        postSettleRafRef.current = null;
      }
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      if (flipTransitionClearRafRef.current !== null) {
        cancelAnimationFrame(flipTransitionClearRafRef.current);
        flipTransitionClearRafRef.current = null;
      }
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      if (flipCleanupTimerRef.current !== null) {
        window.clearTimeout(flipCleanupTimerRef.current);
        flipCleanupTimerRef.current = null;
      }
      if (clickGuardTimerRef.current !== null) {
        window.clearTimeout(clickGuardTimerRef.current);
        clickGuardTimerRef.current = null;
      }
    };
  }, []);

  // FLIP animation for external reorders (Settings ↑/↓ or Reset Order) + atomic zero-snap post-drop commit.
  useLayoutEffect(() => {
    const railEl = railRef.current;
    if (!railEl) return;

    const railRect = railEl.getBoundingClientRect();
    const nextPositions = new Map<string, number>();
    for (let i = 0; i < reorderableIds.length; i += 1) {
      const slotEl = slotWrapRefs.current[i + 1];
      if (slotEl) {
        nextPositions.set(reorderableIds[i], slotEl.getBoundingClientRect().left - railRect.left);
      }
    }

    // Cancel any running FLIP pass before applying a new one.
    if (flipRafRef.current !== null) {
      cancelAnimationFrame(flipRafRef.current);
      flipRafRef.current = null;
    }
    if (flipCleanupTimerRef.current !== null) {
      window.clearTimeout(flipCleanupTimerRef.current);
      flipCleanupTimerRef.current = null;
    }
    if (flipTransitionClearRafRef.current !== null) {
      cancelAnimationFrame(flipTransitionClearRafRef.current);
      flipTransitionClearRafRef.current = null;
    }

    // Post-drag settle commit: clear inline transform/transition atomically with React DOM reorder.
    if (skipNextFlipRef.current) {
      skipNextFlipRef.current = false;
      clearReorderStyles(true);
      prevPositionsRef.current = nextPositions;
      prevDockSizeRef.current = dockSize;
      flipTransitionClearRafRef.current = requestAnimationFrame(() => {
        flipTransitionClearRafRef.current = null;
        clearReorderStyles(false);
      });
      return;
    }

    // Skip FLIP on initial mount or when Dock icon size changed.
    if (prevPositionsRef.current.size === 0 || prevDockSizeRef.current !== dockSize) {
      prevPositionsRef.current = nextPositions;
      prevDockSizeRef.current = dockSize;
      return;
    }

    // If reduced motion is active, commit cleanly with zero animation/timers.
    if (isReducedMotion()) {
      clearReorderStyles(false);
      prevPositionsRef.current = nextPositions;
      return;
    }

    // Compute deltas for each moved slot.
    const moved: Array<{ el: HTMLDivElement; dx: number }> = [];
    for (let i = 0; i < reorderableIds.length; i += 1) {
      const id = reorderableIds[i];
      const slotEl = slotWrapRefs.current[i + 1];
      const prevLeft = prevPositionsRef.current.get(id);
      const nextLeft = nextPositions.get(id);
      if (slotEl && prevLeft !== undefined && nextLeft !== undefined) {
        const dx = prevLeft - nextLeft;
        if (Math.abs(dx) >= 0.5) {
          moved.push({ el: slotEl, dx });
        }
      }
    }

    prevPositionsRef.current = nextPositions;

    if (moved.length === 0) {
      return;
    }

    // Invert: snap to previous visual offsets before first paint.
    for (const { el, dx } of moved) {
      el.style.transition = 'none';
      el.style.willChange = 'transform';
      el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
    }
    // Commit inverted styles synchronously before playing.
    railEl.getBoundingClientRect();

    // Play: glide smoothly to new layout positions.
    flipRafRef.current = requestAnimationFrame(() => {
      flipRafRef.current = null;
      for (const { el } of moved) {
        el.style.transition = FLIP_TRANSITION;
        el.style.transform = 'translate3d(0, 0, 0)';
      }
    });

    flipCleanupTimerRef.current = window.setTimeout(() => {
      flipCleanupTimerRef.current = null;
      for (const { el } of moved) {
        el.style.transition = '';
        el.style.transform = '';
        el.style.willChange = '';
      }
    }, FLIP_CLEANUP_MS);
  }, [reorderableIds, dockSize, clearReorderStyles, isReducedMotion]);

  const stepAnimation = useCallback(() => {
    const pointerX = dragPhaseRef.current === 'idle' ? pointerXRef.current : null;
    const { scale: maxScale, lift: maxLift } = peakRef.current;
    const count = entryCountRef.current;
    let stillMoving = false;

    for (let i = 0; i < count; i += 1) {
      const el = iconWrapRefs.current[i];
      if (!el) continue;

      let targetScale = 1;
      let targetLift = 0;

      if (pointerX !== null && !magDisabledRef.current) {
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.5;
        const distance = Math.abs(pointerX - centerX);

        if (distance < INFLUENCE_RADIUS_PX) {
          const t = Math.cos((distance / INFLUENCE_RADIUS_PX) * (Math.PI * 0.5));
          const ease = t * t;
          targetScale = 1 + (maxScale - 1) * ease;
          targetLift = maxLift * ease;
        }
      }

      const prevScale = currentScalesRef.current[i] ?? 1;
      const prevLift = currentLiftsRef.current[i] ?? 0;
      const nextScale = prevScale + (targetScale - prevScale) * LERP_FACTOR;
      const nextLift = prevLift + (targetLift - prevLift) * LERP_FACTOR;

      if (
        Math.abs(targetScale - nextScale) > SETTLE_EPSILON ||
        Math.abs(targetLift - nextLift) > 0.08
      ) {
        currentScalesRef.current[i] = nextScale;
        currentLiftsRef.current[i] = nextLift;
        stillMoving = true;
      } else {
        currentScalesRef.current[i] = targetScale;
        currentLiftsRef.current[i] = targetLift;
      }

      const s = currentScalesRef.current[i];
      const y = currentLiftsRef.current[i];
      if (s === 1 && y === 0) {
        el.style.transform = '';
      } else {
        el.style.transform = `translate3d(0, ${(-y).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      }
    }

    if (stillMoving || pointerX !== null) {
      if (!stillMoving && pointerX !== null) {
        magRafIdRef.current = null;
        return;
      }
      magRafIdRef.current = requestAnimationFrame(stepAnimation);
    } else {
      magRafIdRef.current = null;
    }
  }, []);

  const ensureLoop = useCallback(() => {
    if (magRafIdRef.current === null) {
      magRafIdRef.current = requestAnimationFrame(stepAnimation);
    }
  }, [stepAnimation]);

  const applySiblingDisplacements = useCallback(
    (startIndex: number, dropIndex: number, stepPitch: number, count: number) => {
      const transition = isReducedMotion() ? 'none' : SIBLING_GLIDE_TRANSITION;
      for (let i = 0; i < count; i += 1) {
        if (i === startIndex) continue;
        const el = slotWrapRefs.current[i + 1];
        if (!el) continue;
        let offsetX = 0;
        if (dropIndex > startIndex && i > startIndex && i <= dropIndex) {
          offsetX = -stepPitch;
        } else if (dropIndex < startIndex && i >= dropIndex && i < startIndex) {
          offsetX = stepPitch;
        }
        el.style.willChange = 'transform';
        el.style.transition = transition;
        el.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0)`;
      }
    },
    [isReducedMotion],
  );

  const handlePointerEnter = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && window.innerWidth >= 768) {
      onHoverChange?.(true);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (
      dragPhaseRef.current !== 'idle' ||
      magDisabledRef.current ||
      event.pointerType !== 'mouse' ||
      window.innerWidth < 768
    ) {
      return;
    }
    pointerXRef.current = event.clientX;
    ensureLoop();
  };

  const handlePointerLeave = () => {
    onHoverChange?.(false);
    pointerXRef.current = null;
    if (!magDisabledRef.current) {
      ensureLoop();
    }
  };

  const handleSlotPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
    id: string,
  ) => {
    if (
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      window.innerWidth < 768 ||
      !onReorderDockRef.current ||
      dragPhaseRef.current !== 'idle'
    ) {
      return;
    }

    if (clickGuardTimerRef.current !== null) {
      window.clearTimeout(clickGuardTimerRef.current);
      clickGuardTimerRef.current = null;
    }
    justDraggedRef.current = false;

    cleanupDragListenersRef.current?.();

    const startClientX = event.clientX;
    let activated = false;

    const armClickGuard = () => {
      justDraggedRef.current = true;
      clickGuardTimerRef.current = window.setTimeout(() => {
        justDraggedRef.current = false;
        clickGuardTimerRef.current = null;
      }, 140);
    };

    const flushFlipBeforeDrag = () => {
      if (flipRafRef.current !== null) {
        cancelAnimationFrame(flipRafRef.current);
        flipRafRef.current = null;
      }
      if (flipCleanupTimerRef.current !== null) {
        window.clearTimeout(flipCleanupTimerRef.current);
        flipCleanupTimerRef.current = null;
      }
      if (flipTransitionClearRafRef.current !== null) {
        cancelAnimationFrame(flipTransitionClearRafRef.current);
        flipTransitionClearRafRef.current = null;
      }
      clearReorderStyles(false);
    };

    const beginDrag = () => {
      flushFlipBeforeDrag();
      const ids = reorderableIdsRef.current;
      const startIndex = ids.indexOf(id);
      if (startIndex === -1) return false;

      const rects: DOMRect[] = [];
      for (let i = 0; i < ids.length; i += 1) {
        const el = slotWrapRefs.current[i + 1];
        if (!el) return false;
        rects.push(el.getBoundingClientRect());
      }

      const stepPitch =
        rects.length >= 2 ? rects[1].left - rects[0].left : rects[0].width;
      const slotCenters = rects.map((r) => r.left + r.width * 0.5);
      const startCenter = slotCenters[startIndex];
      const minDeltaX = slotCenters[0] - startCenter - DRAG_EDGE_OVERSHOOT_PX;
      const maxDeltaX =
        slotCenters[slotCenters.length - 1] - startCenter + DRAG_EDGE_OVERSHOOT_PX;

      activeDragRef.current = {
        id,
        startIndex,
        dropIndex: startIndex,
        startClientX,
        currentDeltaX: 0,
        slotCenters,
        stepPitch,
        minDeltaX,
        maxDeltaX,
        currentOrder: [...ids],
      };

      dragPhaseRef.current = 'dragging';
      setDragPhase('dragging');
      onDraggingChangeRef.current?.(true);

      // Smoothly relax any active hover magnification back to 1x.
      pointerXRef.current = null;
      if (!isReducedMotion()) {
        ensureLoop();
      } else {
        resetTransformsImmediately();
      }

      const draggedEl = slotWrapRefs.current[startIndex + 1];
      if (draggedEl) {
        draggedEl.style.zIndex = '30';
        draggedEl.style.willChange = 'transform';
        draggedEl.style.transition = 'none';
        draggedEl.style.filter = 'drop-shadow(0 12px 20px rgba(0, 0, 0, 0.34))';
      }

      applySiblingDisplacements(startIndex, startIndex, stepPitch, ids.length);
      return true;
    };

    const scheduleDragFrame = () => {
      if (dragRafRef.current !== null) return;
      dragRafRef.current = requestAnimationFrame(() => {
        dragRafRef.current = null;
        const snap = activeDragRef.current;
        if (!snap || dragPhaseRef.current !== 'dragging') return;

        const draggedEl = slotWrapRefs.current[snap.startIndex + 1];
        if (draggedEl) {
          draggedEl.style.transform = `translate3d(${snap.currentDeltaX.toFixed(2)}px, -6px, 0) scale(1.14)`;
        }

        const dragCenter = snap.slotCenters[snap.startIndex] + snap.currentDeltaX;
        let shiftRight = 0;
        let shiftLeft = 0;
        for (let i = snap.startIndex + 1; i < snap.slotCenters.length; i += 1) {
          if (dragCenter >= snap.slotCenters[i]) shiftRight += 1;
        }
        for (let i = snap.startIndex - 1; i >= 0; i -= 1) {
          if (dragCenter <= snap.slotCenters[i]) shiftLeft += 1;
        }
        const nextDropIndex = Math.max(
          0,
          Math.min(
            snap.slotCenters.length - 1,
            snap.startIndex + shiftRight - shiftLeft,
          ),
        );

        if (nextDropIndex !== snap.dropIndex) {
          snap.dropIndex = nextDropIndex;
          applySiblingDisplacements(
            snap.startIndex,
            nextDropIndex,
            snap.stepPitch,
            snap.slotCenters.length,
          );
        }
      });
    };

    const finishDrag = (commit: boolean) => {
      cleanupDragListenersRef.current?.();
      cleanupDragListenersRef.current = null;

      if (dragRafRef.current !== null) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }

      const snap = activeDragRef.current;
      activeDragRef.current = null;

      if (!activated || !snap) {
        return;
      }

      if (commit) {
        armClickGuard();
      }

      const orderChanged = commit && snap.dropIndex !== snap.startIndex;
      const nextOrder = [...snap.currentOrder];
      if (orderChanged) {
        const [moved] = nextOrder.splice(snap.startIndex, 1);
        nextOrder.splice(snap.dropIndex, 0, moved);
      }

      // Immediate zero-timer path under reduced motion.
      if (isReducedMotion()) {
        if (orderChanged) {
          skipNextFlipRef.current = true;
          clearReorderStyles(true);
          onReorderDockRef.current?.(nextOrder);
        } else {
          clearReorderStyles(false);
        }
        dragPhaseRef.current = 'idle';
        setDragPhase('idle');
        onDraggingChangeRef.current?.(false);
        return;
      }

      // Enter 'settling' phase so the icon glides seamlessly onto its landing pixel.
      dragPhaseRef.current = 'settling';
      setDragPhase('settling');

      if (commit) {
        const landingOffset = (snap.dropIndex - snap.startIndex) * snap.stepPitch;
        const draggedEl = slotWrapRefs.current[snap.startIndex + 1];
        if (draggedEl) {
          draggedEl.style.transition = SETTLE_TRANSITION;
          draggedEl.style.filter = '';
          draggedEl.style.transform = `translate3d(${landingOffset.toFixed(2)}px, 0, 0) scale(1)`;
        }
      } else {
        // Cancel / window blur: smoothly glide every icon back to 0px without mutating order.
        for (let i = 0; i < snap.slotCenters.length; i += 1) {
          const el = slotWrapRefs.current[i + 1];
          if (!el) continue;
          el.style.transition = SETTLE_TRANSITION;
          el.style.filter = '';
          el.style.transform = 'translate3d(0, 0, 0) scale(1)';
        }
      }

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }

      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        if (orderChanged) {
          // Keep skip flag armed so useLayoutEffect atomically swaps DOM order & clears transforms.
          skipNextFlipRef.current = true;
          onReorderDockRef.current?.(nextOrder);
        } else {
          clearReorderStyles(false);
        }
        dragPhaseRef.current = 'idle';
        setDragPhase('idle');
        onDraggingChangeRef.current?.(false);
        postSettleRafRef.current = requestAnimationFrame(() => {
          postSettleRafRef.current = null;
          if (!orderChanged) {
            clearReorderStyles(false);
          }
        });
      }, SETTLE_COMMIT_MS);
    };

    const handleWindowMove = (ev: PointerEvent) => {
      if (!activated) {
        if (Math.abs(ev.clientX - startClientX) < DRAG_THRESHOLD_PX) {
          return;
        }
        if (!beginDrag()) {
          cleanupDragListenersRef.current?.();
          cleanupDragListenersRef.current = null;
          return;
        }
        activated = true;
      }

      const snap = activeDragRef.current;
      if (!snap || dragPhaseRef.current !== 'dragging') return;
      const rawDelta = ev.clientX - snap.startClientX;
      snap.currentDeltaX = Math.max(
        snap.minDeltaX,
        Math.min(snap.maxDeltaX, rawDelta),
      );
      scheduleDragFrame();
    };

    const handleWindowUp = () => finishDrag(true);
    const handleWindowCancel = () => finishDrag(false);
    const handleWindowBlur = () => finishDrag(false);

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowCancel);
    window.addEventListener('blur', handleWindowBlur);

    cleanupDragListenersRef.current = () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
      window.removeEventListener('blur', handleWindowBlur);
    };
  };

  const handleNavClickCapture = (event: React.MouseEvent<HTMLElement>) => {
    if (justDraggedRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const markIconFailed = (id: string) => {
    setFailedIcons((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const isPhaseIdle = dragPhase === 'idle';
  const sizeSlotTransitionClass = isPhaseIdle
    ? 'transition-[width] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
    : '';
  const sizeBoxTransitionClass = isPhaseIdle
    ? 'transition-[width,height] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
    : '';

  const renderIcon = (item: {
    id: string;
    label: string;
    iconPath: string;
    darkInvert?: boolean;
    darkContrastHalo?: boolean;
    roundedTile?: boolean;
  }) => {
    if (failedIcons[item.id]) {
      return (
        <DockIconFallback
          label={item.label}
          imgClass={sizeCfg.img}
          sizeTransitionClass={sizeBoxTransitionClass}
        />
      );
    }

    const iconUrl = resolveAssetUrl(item.iconPath);
    return (
      <img
        src={iconUrl}
        alt=""
        loading="eager"
        decoding="sync"
        draggable={false}
        onError={() => markIconFailed(item.id)}
        className={`dock-icon-img h-[25px] w-[25px] object-contain select-none sm:h-8 sm:w-8 ${sizeBoxTransitionClass} ${sizeCfg.img} ${
          item.roundedTile ? 'rounded-[22%]' : ''
        } ${
          item.darkInvert
            ? 'dock-icon-invert'
            : item.darkContrastHalo
              ? 'dock-icon-halo'
              : ''
        }`}
      />
    );
  };

  const renderEntrySlot = (entry: DockEntry, index: number, isPinned: boolean) => {
    const isExternal = entry.kind === 'external';
    const app = isExternal ? null : entry.item;
    const id = isExternal ? entry.id : entry.item.id;
    const linked = app?.linkedWindowId ? windows[app.linkedWindowId] : null;
    const isOpen = linked?.isOpen ?? false;
    const isActive =
      app !== null &&
      app.linkedWindowId !== null &&
      activeWindowId === app.linkedWindowId &&
      linked?.isOpen &&
      !linked.isMinimized;

    const displayLabel = isExternal
      ? `${entry.label} ↗`
      : entry.item.linkedWindowId === null
        ? hasVisibleWindows
          ? 'Show Desktop'
          : 'Open About Me'
        : entry.item.label;

    return (
      <div
        key={id}
        ref={(el) => {
          slotWrapRefs.current[index] = el;
        }}
        onPointerDown={
          !isPinned ? (event) => handleSlotPointerDown(event, id) : undefined
        }
        className={`relative z-10 flex shrink-0 items-end ${
          !isPinned ? 'md:cursor-grab md:active:cursor-grabbing' : ''
        }`}
      >
        {/* Fixed-width layout slot so Dock capsule never resizes during hover (11 × 29px fits 375px & 390px) */}
        <div
          className={`group/dock relative flex w-[29px] shrink-0 flex-col items-center sm:w-[38px] ${sizeSlotTransitionClass} ${sizeCfg.slot}`}
        >
          {/* Pure CSS GPU-only tooltip (hidden while dragging or settling) */}
          {showTooltips && isPhaseIdle && (
            <span
              aria-hidden="true"
              className="liquid-glass-popover pointer-events-none absolute -top-11 hidden translate-y-1 rounded-lg px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-slate-800 opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover/dock:-translate-y-1 group-hover/dock:opacity-100 group-focus-within/dock:-translate-y-1 group-focus-within/dock:opacity-100 md:block dark:text-slate-100"
            >
              {displayLabel}
            </span>
          )}

          {isExternal ? (
            <a
              href={entry.href}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              onClick={() => {
                if (!justDraggedRef.current && dragPhaseRef.current === 'idle') {
                  resetTransformsImmediately();
                }
              }}
              aria-label={`Open ${entry.label} in a new tab`}
              className={`relative flex h-[29px] w-[29px] items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:h-[38px] sm:w-[38px] ${sizeBoxTransitionClass} ${sizeCfg.btn}`}
            >
              {/* Inner icon container owns ONLY rAF hover magnification */}
              <span
                ref={(el) => {
                  iconWrapRefs.current[index] = el;
                }}
                className="flex h-full w-full origin-bottom items-center justify-center will-change-transform"
              >
                {renderIcon(entry)}
              </span>
            </a>
          ) : (
            <button
              data-dock-id={entry.item.linkedWindowId ?? 'desktop'}
              type="button"
              onClick={() => {
                if (justDraggedRef.current || dragPhaseRef.current !== 'idle') return;
                resetTransformsImmediately();
                onDockAppClick(entry.item.linkedWindowId);
              }}
              aria-label={displayLabel}
              className={`relative flex h-[29px] w-[29px] items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:h-[38px] sm:w-[38px] ${sizeBoxTransitionClass} ${sizeCfg.btn}`}
            >
              {/* Inner icon container owns ONLY rAF hover magnification */}
              <span
                ref={(el) => {
                  iconWrapRefs.current[index] = el;
                }}
                className="flex h-full w-full origin-bottom items-center justify-center will-change-transform"
              >
                {renderIcon(entry.item)}
              </span>
            </button>
          )}

          {/* Open-window indicator dot (transparent spacer for external shortcuts or when indicators are hidden) */}
          <span
            aria-hidden="true"
            style={
              showIndicators && !isExternal && isActive
                ? { backgroundColor: 'var(--dock-dot-active)' }
                : showIndicators && !isExternal && isOpen
                  ? { backgroundColor: 'var(--dock-dot-open)' }
                  : undefined
            }
            className={`mt-1 h-1 w-1 rounded-full ${
              showIndicators && !isExternal && isActive
                ? 'scale-110 shadow-[0_0_6px_rgba(255,255,255,0.85)]'
                : showIndicators && !isExternal && isOpen
                  ? ''
                  : 'bg-transparent'
            }`}
          />
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        transform: isHidden
          ? 'translate3d(-50%, calc(100% + 28px), 0)'
          : 'translate3d(-50%, 0, 0)',
        opacity: isHidden ? 0 : 1,
      }}
      className={`fixed bottom-3 left-1/2 z-[950] max-w-[calc(100vw-0.5rem)] overflow-visible transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isHidden ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
    >
      <nav
        ref={navRef}
        aria-label="Application Dock"
        data-over-fullscreen={isOverFullscreen ? 'true' : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClickCapture={handleNavClickCapture}
        className={`liquid-glass-dock relative flex items-end gap-[2px] overflow-visible rounded-[20px] px-1.5 pt-1.5 pb-1 sm:gap-1.5 sm:rounded-[24px] sm:px-3 md:gap-2 md:px-4 md:pt-2.5 md:pb-2 lg:gap-3 lg:px-5 ${
          dragPhase !== 'idle' ? 'cursor-grabbing select-none' : ''
        }`}
      >
        {/* Subtle top specular sheen (strictly non-interactive) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent opacity-60 dark:via-white/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[20px] sm:rounded-[24px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.01) 42%, transparent 100%)',
          }}
        />

        {/* Pinned Show Desktop slot (index 0) */}
        {renderEntrySlot(orderedEntries[0], 0, true)}

        {/* Single crisp divider separating pinned `desktop` from the 10 reorderable items */}
        <span
          aria-hidden="true"
          className={`relative z-10 mb-2.5 hidden w-px shrink-0 bg-white/24 transition-[height] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:block dark:bg-white/20 ${sizeCfg.divider}`}
        />

        {/* Reorder rail (slots 1..10) — isolated container for drag bounds & FLIP left measurements */}
        <div
          ref={railRef}
          className="relative z-10 flex items-end gap-[2px] sm:gap-1.5 md:gap-2 lg:gap-3"
        >
          {orderedEntries.slice(1).map((entry, idx) => renderEntrySlot(entry, idx + 1, false))}
        </div>
      </nav>
    </div>
  );
}
