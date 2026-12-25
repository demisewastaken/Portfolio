import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { X } from 'lucide-react';

export interface StickyNoteItem {
  id: string;
  text: string;
  x: number;
  y: number;
}

export const STICKY_NOTE_WIDTH = 210;
export const STICKY_NOTE_HEIGHT = 176;

export function clampStickyNotePosition(
  pos: { x: number; y: number },
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const minX = 12;
  const maxX = Math.max(minX, viewportWidth - STICKY_NOTE_WIDTH - 12);
  const minY = 44;
  const maxY = Math.max(minY, viewportHeight - STICKY_NOTE_HEIGHT - 102);
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, pos.x))),
    y: Math.round(Math.max(minY, Math.min(maxY, pos.y))),
  };
}

interface StickyNoteWidgetProps {
  note: StickyNoteItem;
  onChangeText: (id: string, text: string) => void;
  onMoveCommit: (id: string, next: { x: number; y: number }) => void;
  onDelete: (id: string) => void;
}

export function StickyNoteWidget({
  note,
  onChangeText,
  onMoveCommit,
  onDelete,
}: StickyNoteWidgetProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    lastX: number;
    lastY: number;
    didDrag: boolean;
  } | null>(null);

  const handleHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;

    event.stopPropagation();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: note.x,
      originY: note.y,
      lastX: note.x,
      lastY: note.y,
      didDrag: false,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic environments.
    }
  };

  const handleHeaderPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const clamped = clampStickyNotePosition(
      {
        x: drag.originX + (event.clientX - drag.startX),
        y: drag.originY + (event.clientY - drag.startY),
      },
      window.innerWidth,
      window.innerHeight,
    );
    drag.lastX = clamped.x;
    drag.lastY = clamped.y;
    drag.didDrag = true;

    if (cardRef.current) {
      cardRef.current.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`;
    }
  };

  const finishHeaderDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }

    if (drag.didDrag) {
      onMoveCommit(note.id, { x: drag.lastX, y: drag.lastY });
    }
  };

  return (
    <div
      ref={cardRef}
      data-sticky-note="true"
      data-no-context-menu="true"
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.stopPropagation()}
      style={{
        width: `${STICKY_NOTE_WIDTH}px`,
        transform: `translate3d(${note.x}px, ${note.y}px, 0)`,
      }}
      className="sticky-note-glass pointer-events-auto fixed top-0 left-0 z-[15] flex flex-col overflow-hidden rounded-xl"
    >
      {/* Draggable amber header */}
      <div
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={finishHeaderDrag}
        onPointerCancel={finishHeaderDrag}
        className="flex cursor-grab touch-none items-center justify-between border-b border-amber-900/15 bg-amber-300/30 px-2.5 py-1.5 active:cursor-grabbing dark:border-amber-200/15 dark:bg-amber-300/12"
      >
        <span className="text-[10px] font-semibold tracking-[0.12em] text-amber-900/80 uppercase select-none dark:text-amber-200/90">
          Sticky Note
        </span>
        <button
          type="button"
          onClick={() => onDelete(note.id)}
          aria-label="Delete sticky note"
          className="flex h-4.5 w-4.5 items-center justify-center rounded-md text-amber-900/75 transition-colors hover:bg-amber-900/12 hover:text-amber-950 dark:text-amber-100/80 dark:hover:bg-white/15 dark:hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      <textarea
        value={note.text}
        onChange={(event) => onChangeText(note.id, event.target.value)}
        placeholder="Jot down a quick note..."
        aria-label="Sticky note text"
        rows={6}
        className="os-scroll h-[142px] w-full resize-none bg-transparent px-3 py-2 text-[12px] leading-relaxed text-amber-950 placeholder:text-amber-900/55 outline-none dark:text-amber-50 dark:placeholder:text-amber-100/55"
      />
    </div>
  );
}
