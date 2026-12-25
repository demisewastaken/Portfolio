import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  MapPin,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  galleryItems,
  resolveAssetUrl,
  type GalleryCategory,
  type GalleryItem,
} from '../data/portfolio';
import type { WindowState } from '../types/window';
import { WindowFrame } from './WindowFrame';

interface GalleryWindowProps {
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
}

type GalleryTab = 'All Photos' | GalleryCategory;

const GALLERY_TABS: GalleryTab[] = [
  'All Photos',
  'Certificates',
  'Photography',
  'Events',
];

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

function formatIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

function clampZoom(value: number): number {
  return Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value)) * 100) / 100;
}

export function GalleryWindow({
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
}: GalleryWindowProps) {
  const [selectedTab, setSelectedTab] = useState<GalleryTab>('All Photos');
  const [lightboxItemId, setLightboxItemId] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showInfoPanel, setShowInfoPanel] = useState(true);

  // Quick Look zoom & pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const zoomRef = useRef(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  zoomRef.current = zoom;
  panRef.current = pan;

  const filteredItems = useMemo<GalleryItem[]>(() => {
    if (selectedTab === 'All Photos') return galleryItems;
    return galleryItems.filter((item) => item.category === selectedTab);
  }, [selectedTab]);

  const lightboxIndex = useMemo(() => {
    if (!lightboxItemId) return -1;
    return filteredItems.findIndex((item) => item.id === lightboxItemId);
  }, [filteredItems, lightboxItemId]);

  const activeLightboxItem =
    lightboxIndex >= 0 ? filteredItems[lightboxIndex] : null;

  const clampPan = useCallback(
    (nextPan: { x: number; y: number }, targetZoom: number) => {
      if (targetZoom <= 1) return { x: 0, y: 0 };
      const stage = stageRef.current;
      const img = imgRef.current;
      if (!stage || !img) return { x: 0, y: 0 };

      const stageRect = stage.getBoundingClientRect();
      const baseW = img.offsetWidth;
      const baseH = img.offsetHeight;
      const scaledW = baseW * targetZoom;
      const scaledH = baseH * targetZoom;

      const maxX =
        scaledW > stageRect.width
          ? (scaledW - stageRect.width) / 2 + 24
          : 0;
      const maxY =
        scaledH > stageRect.height
          ? (scaledH - stageRect.height) / 2 + 24
          : 0;

      return {
        x: Math.max(-maxX, Math.min(maxX, nextPan.x)),
        y: Math.max(-maxY, Math.min(maxY, nextPan.y)),
      };
    },
    [],
  );

  const resetView = useCallback(() => {
    panDragRef.current = null;
    setIsPanning(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZoom = clampZoom(nextZoomRaw);
      setZoom(nextZoom);
      if (nextZoom <= 1) {
        setPan({ x: 0, y: 0 });
        setIsPanning(false);
      } else {
        setPan((prev) => clampPan(prev, nextZoom));
      }
    },
    [clampPan],
  );

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const handleCloseLightbox = useCallback(() => {
    resetView();
    setLightboxItemId(null);
  }, [resetView]);

  const handlePrev = useCallback(() => {
    if (filteredItems.length <= 1 || lightboxIndex < 0) return;
    resetView();
    const prevIdx = (lightboxIndex - 1 + filteredItems.length) % filteredItems.length;
    setLightboxItemId(filteredItems[prevIdx].id);
  }, [filteredItems, lightboxIndex, resetView]);

  const handleNext = useCallback(() => {
    if (filteredItems.length <= 1 || lightboxIndex < 0) return;
    resetView();
    const nextIdx = (lightboxIndex + 1) % filteredItems.length;
    setLightboxItemId(filteredItems[nextIdx].id);
  }, [filteredItems, lightboxIndex, resetView]);

  useEffect(() => {
    if (lightboxItemId && lightboxIndex === -1) {
      resetView();
      setLightboxItemId(null);
    }
  }, [lightboxItemId, lightboxIndex, resetView]);

  // Reset zoom & pan cleanly whenever switching item or closing Quick Look.
  useEffect(() => {
    resetView();
  }, [lightboxItemId, resetView]);

  // Re-clamp pan if window/fullscreen size or sidebar width changes while zoomed.
  useEffect(() => {
    if (zoom <= 1) return;
    const id = requestAnimationFrame(() => {
      setPan((prev) => clampPan(prev, zoom));
    });
    return () => cancelAnimationFrame(id);
  }, [windowState.isMaximized, showInfoPanel, zoom, clampPan]);

  // Non-passive wheel listener for smooth zoom over Quick Look stage.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !activeLightboxItem) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.deltaY < 0 ? 0.25 : -0.25;
      const magnitude = Math.min(0.6, Math.max(0.15, Math.abs(event.deltaY) / 260));
      const step = delta > 0 ? magnitude : -magnitude;
      const nextZoom = clampZoom(zoomRef.current + step);
      setZoom(nextZoom);
      if (nextZoom <= 1) {
        setPan({ x: 0, y: 0 });
      } else {
        setPan(clampPan(panRef.current, nextZoom));
      }
    };

    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [activeLightboxItem, clampPan]);

  // Keyboard navigation & zoom shortcuts while Quick Look is open.
  useEffect(() => {
    if (!windowState.isOpen || windowState.isMinimized || !activeLightboxItem) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isFormControl =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        handleCloseLightbox();
        return;
      }

      if (isFormControl) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        handleNext();
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        event.stopPropagation();
        applyZoom(zoomRef.current + ZOOM_STEP);
      } else if (event.key === '-') {
        event.preventDefault();
        event.stopPropagation();
        applyZoom(zoomRef.current - ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        event.stopPropagation();
        resetView();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [
    windowState.isOpen,
    windowState.isMinimized,
    activeLightboxItem,
    handleCloseLightbox,
    handlePrev,
    handleNext,
    applyZoom,
    resetView,
  ]);

  const handleStagePointerDown = (event: React.PointerEvent<HTMLImageElement>) => {
    if (zoomRef.current <= 1 || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    panDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: panRef.current.x,
      originY: panRef.current.y,
    };
    setIsPanning(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic environments.
    }
  };

  const handleStagePointerMove = (event: React.PointerEvent<HTMLImageElement>) => {
    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setPan(clampPan({ x: drag.originX + dx, y: drag.originY + dy }, zoomRef.current));
  };

  const handleStagePointerEnd = (event: React.PointerEvent<HTMLImageElement>) => {
    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    panDragRef.current = null;
    setIsPanning(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
  };

  const handleImageDoubleClick = (event: React.MouseEvent<HTMLImageElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (zoomRef.current > 1) {
      resetView();
    } else {
      applyZoom(2);
    }
  };

  const renderFallback = (item: GalleryItem) => (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-900/5 p-4 text-center text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
      <ImageOff className="h-6 w-6 opacity-65" />
      <p className="text-xs font-medium">{item.title}</p>
      <p className="text-[10.5px] opacity-75">Image unavailable</p>
    </div>
  );

  const renderCardImage = (item: GalleryItem) => {
    if (failedImages[item.id]) return renderFallback(item);

    const imgUrl = resolveAssetUrl(item.image);
    const isContain = item.fit === 'contain' || item.category === 'Certificates';

    if (isContain) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-slate-900/[0.06] dark:bg-white/[0.04]">
          {/* Subtle ambient blur removes stark white/blank pillarbox bars on portrait badges */}
          <img
            src={imgUrl}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl select-none dark:opacity-24"
          />
          <img
            src={imgUrl}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onError={() => markImageFailed(item.id)}
            className="relative z-10 h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
      );
    }

    return (
      <img
        src={imgUrl}
        alt={item.title}
        loading="lazy"
        decoding="async"
        onError={() => markImageFailed(item.id)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    );
  };

  const activeImgUrl = activeLightboxItem
    ? resolveAssetUrl(activeLightboxItem.image)
    : null;
  const activeCaption = activeLightboxItem?.caption.trim() ?? '';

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
      maxWidthClass="max-w-[940px]"
      heightClass="md:h-[min(640px,100%)]"
      bodyClassName="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Top category tab bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/10 bg-white/28 px-3.5 py-2.5 md:px-5 dark:border-white/10 dark:bg-white/[0.02]">
        <div
          role="tablist"
          aria-label="Gallery categories"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto"
        >
          {GALLERY_TABS.map((tab) => {
            const selected = selectedTab === tab;
            const count =
              tab === 'All Photos'
                ? galleryItems.length
                : galleryItems.filter((item) => item.category === tab).length;
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setSelectedTab(tab)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  selected
                    ? 'accent-pill-active shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]'
                    : 'border-transparent bg-white/45 text-slate-600 hover:border-slate-900/12 hover:bg-white/75 hover:text-slate-900 dark:bg-white/[0.05] dark:text-slate-300/90 dark:hover:border-white/14 dark:hover:bg-white/[0.1] dark:hover:text-white'
                }`}
              >
                <span>{tab}</span>
                <span className="text-[10.5px] opacity-70 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden shrink-0 text-[11px] font-medium text-slate-500 tabular-nums sm:inline dark:text-slate-400">
          {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Main grid or Events empty state */}
      <div className="os-scroll min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
        {filteredItems.length === 0 ? (
          <div className="flex h-full min-h-[280px] items-center justify-center p-4">
            <div className="liquid-glass-pill flex max-w-sm flex-col items-center rounded-2xl px-6 py-8 text-center">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-900/10 bg-white/75 text-slate-600 dark:border-white/14 dark:bg-white/[0.07] dark:text-slate-300">
                <CalendarDays className="h-5 w-5" />
              </span>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                No event photos yet
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Add photos under{' '}
                <code className="rounded border border-slate-900/10 bg-white/70 px-1 py-0.5 text-[10.5px] text-slate-800 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200">
                  public/images/events/
                </code>{' '}
                and register them in{' '}
                <code className="rounded border border-slate-900/10 bg-white/70 px-1 py-0.5 text-[10.5px] text-slate-800 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200">
                  portfolio.ts
                </code>
                .
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const isCertificate =
                item.fit === 'contain' || item.category === 'Certificates';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxItemId(item.id)}
                  aria-label={`Inspect ${item.title}`}
                  className={`group relative overflow-hidden rounded-xl border text-left shadow-[0_8px_20px_rgba(20,42,82,0.1)] transition-colors focus-visible:ring-2 focus-visible:outline-none dark:shadow-none ${
                    isCertificate
                      ? 'border-slate-900/10 bg-black/5 hover:border-slate-900/25 dark:border-white/12 dark:bg-white/[0.04] dark:hover:border-white/28'
                      : 'border-slate-900/10 bg-slate-900 hover:border-slate-900/25 dark:border-white/10 dark:hover:border-white/25'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden">
                    {renderCardImage(item)}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end bg-gradient-to-t from-[#05080f]/86 via-[#05080f]/42 to-transparent p-3 pt-10 opacity-100 transition-opacity duration-200 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
                      <p className="truncate text-[13px] font-semibold tracking-tight text-white">
                        {item.title}
                      </p>
                      <p className="mt-0.5 truncate text-[10.5px] text-slate-300/90 tabular-nums">
                        {item.category}
                        {item.date ? ` · ${item.date}` : item.year ? ` · ${item.year}` : ''}
                      </p>
                    </div>

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 rounded-xl ring-1 ring-inset ring-black/6 dark:ring-white/10"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* In-window Quick Look / Lightbox overlay */}
      {activeLightboxItem && activeImgUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick Look: ${activeLightboxItem.title}`}
          className="animate-overlay-in absolute inset-0 z-30 flex flex-col bg-[#eef4fc]/[0.99] md:flex-row dark:bg-[#070b14]/[0.99]"
        >
          {/* Top-right controls: Info toggle + Close */}
          <div
            data-no-drag="true"
            className="absolute top-3 right-3 z-40 flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setShowInfoPanel((prev) => !prev)}
              aria-label={showInfoPanel ? 'Hide info sidebar' : 'Show info sidebar'}
              title={showInfoPanel ? 'Hide Info' : 'Show Info'}
              className="liquid-glass-pill flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-white hover:text-slate-950 dark:bg-[#0f172a] dark:text-slate-200 dark:hover:border-white/30 dark:hover:bg-white/15 dark:hover:text-white"
            >
              {showInfoPanel ? (
                <PanelRightClose className="h-3.5 w-3.5" />
              ) : (
                <PanelRightOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{showInfoPanel ? 'Hide Info' : 'Info'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseLightbox}
              aria-label="Close Quick Look"
              title="Close (Esc)"
              className="liquid-glass-pill flex h-8 w-8 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-white hover:text-slate-950 dark:bg-[#0f172a] dark:text-slate-200 dark:hover:border-white/30 dark:hover:bg-white/15 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Main artwork stage with ambient blurred backdrop (zero harsh pillarbox bars) */}
          <div
            ref={stageRef}
            className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-slate-900/[0.04] p-4 pt-14 pb-16 md:p-6 md:pb-16 dark:bg-black/40"
          >
            {/* Ambient blurred backdrop clipped cleanly inside stage */}
            {!failedImages[activeLightboxItem.id] && (
              <img
                src={activeImgUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.18] blur-3xl select-none dark:opacity-[0.22]"
              />
            )}

            {/* Previous button */}
            <button
              type="button"
              data-no-drag="true"
              onClick={handlePrev}
              disabled={filteredItems.length <= 1}
              aria-label="Previous item"
              title="Previous (←)"
              className="liquid-glass-pill absolute left-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full text-slate-800 transition-colors hover:bg-white hover:text-slate-950 disabled:opacity-30 md:left-4 dark:bg-[#0f172a]/90 dark:text-slate-100 dark:hover:border-white/30 dark:hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Unboxed natural-aspect image with smooth zoom & pan */}
            <div className="relative z-10 flex h-full w-full items-center justify-center">
              {failedImages[activeLightboxItem.id] ? (
                <div className="h-60 w-72 overflow-hidden rounded-xl">
                  {renderFallback(activeLightboxItem)}
                </div>
              ) : (
                <img
                  ref={imgRef}
                  src={activeImgUrl}
                  alt={activeLightboxItem.title}
                  decoding="async"
                  draggable={false}
                  onError={() => markImageFailed(activeLightboxItem.id)}
                  onDoubleClick={handleImageDoubleClick}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerEnd}
                  onPointerCancel={handleStagePointerEnd}
                  style={{
                    transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom})`,
                  }}
                  className={`h-auto max-h-full w-auto max-w-full rounded-xl object-contain shadow-[0_18px_48px_rgba(0,0,0,0.28)] select-none ${
                    zoom > 1
                      ? isPanning
                        ? 'touch-none cursor-grabbing transition-none'
                        : 'touch-none cursor-grab transition-transform duration-150 ease-out'
                      : 'cursor-zoom-in transition-transform duration-200 ease-out'
                  }`}
                />
              )}
            </div>

            {/* Next button */}
            <button
              type="button"
              data-no-drag="true"
              onClick={handleNext}
              disabled={filteredItems.length <= 1}
              aria-label="Next item"
              title="Next (→)"
              className="liquid-glass-pill absolute right-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full text-slate-800 transition-colors hover:bg-white hover:text-slate-950 disabled:opacity-30 md:right-4 dark:bg-[#0f172a]/90 dark:text-slate-100 dark:hover:border-white/30 dark:hover:bg-white/15"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Floating Liquid Glass zoom toolbar */}
            <div
              data-no-drag="true"
              className="liquid-glass-popover absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full px-1.5 py-1 text-slate-800 dark:text-slate-100"
            >
              <button
                type="button"
                onClick={() => applyZoom(zoom - ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                title="Zoom out (−)"
                className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-slate-900/8 disabled:opacity-35 dark:hover:bg-white/14"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={resetView}
                title="Reset zoom to 100% (0)"
                aria-label="Reset zoom"
                className="min-w-[50px] rounded-full px-2 py-1 text-[11px] font-semibold tabular-nums transition-colors hover:bg-slate-900/8 dark:hover:bg-white/14"
              >
                {Math.round(zoom * 100)}%
              </button>

              <button
                type="button"
                onClick={() => applyZoom(zoom + ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                title="Zoom in (+)"
                className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-slate-900/8 disabled:opacity-35 dark:hover:bg-white/14"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>

              <div className="mx-0.5 h-4 w-px bg-slate-900/12 dark:bg-white/15" />

              <button
                type="button"
                onClick={resetView}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Fit to stage"
                title="Fit (0)"
                className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-slate-900/8 disabled:opacity-35 dark:hover:bg-white/14"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Collapsible details sidebar */}
          {showInfoPanel && (
            <aside className="os-scroll flex max-h-[38%] shrink-0 flex-col justify-between gap-3 overflow-y-auto border-t border-slate-900/10 bg-[#f7faff] p-4 md:max-h-none md:w-[276px] md:gap-4 md:border-t-0 md:border-l md:p-5 md:pt-14 dark:border-white/10 dark:bg-[#0b1220]">
              <div className="space-y-2.5 md:space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-slate-900/10 bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-slate-700 dark:border-white/15 dark:bg-white/[0.07] dark:text-slate-200">
                    {activeLightboxItem.category}
                  </span>
                  {activeLightboxItem.year && (
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      {activeLightboxItem.year}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-lg font-semibold tracking-tight text-slate-900 md:text-xl dark:text-white">
                    {activeLightboxItem.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-600 md:mt-1.5 dark:text-slate-300/85">
                    {activeLightboxItem.medium}
                  </p>
                  {(activeLightboxItem.date || activeLightboxItem.location) && (
                    <div className="mt-2.5 flex flex-col gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {activeLightboxItem.date && (
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-3.5 w-3.5 shrink-0 opacity-80" />
                          <span>{activeLightboxItem.date}</span>
                        </span>
                      )}
                      {activeLightboxItem.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-80" />
                          <span>{activeLightboxItem.location}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {activeCaption && (
                  <p className="text-xs leading-relaxed text-slate-600 md:text-sm dark:text-slate-300/90">
                    {activeCaption}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 border-t border-slate-900/10 pt-3 text-[11px] text-slate-500 md:pt-4 dark:border-white/10 dark:text-slate-400">
                <span className="font-semibold tracking-[0.14em] text-slate-800 tabular-nums dark:text-slate-200">
                  {formatIndex(lightboxIndex)} / {String(filteredItems.length).padStart(2, '0')}
                </span>
                <span className="hidden md:inline">
                  ← → switch · +/−/scroll zoom · double-click · Esc
                </span>
              </div>
            </aside>
          )}
        </div>
      )}
    </WindowFrame>
  );
}
