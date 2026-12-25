import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface MatrixOverlayProps {
  isOpen: boolean;
  reduceMotion: boolean;
  onClose: () => void;
}

const CHARS = '01アイウエオカキクケコサシスセソDG$%#{}[]<>/*+=';

export function MatrixOverlay({
  isOpen,
  reduceMotion,
  onClose,
}: MatrixOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const fontSize = 16;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const columns = Math.max(1, Math.floor(canvas.width / fontSize));
    const drops = Array.from({ length: columns }, () =>
      Math.floor(Math.random() * Math.max(10, Math.floor(canvas.height / fontSize))),
    );

    const drawStaticSnapshot = () => {
      ctx.fillStyle = '#040a07';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      for (let x = 0; x < columns; x += 1) {
        const len = 8 + Math.floor(Math.random() * 14);
        const startY = Math.floor(Math.random() * (canvas.height / fontSize));
        for (let k = 0; k < len; k += 1) {
          const y = (startY - k) * fontSize;
          if (y < 0 || y > canvas.height) continue;
          const alpha = Math.max(0.08, 1 - k / len);
          ctx.fillStyle =
            k === 0
              ? `rgba(210, 255, 224, ${alpha})`
              : `rgba(52, 211, 153, ${alpha * 0.85})`;
          const ch = CHARS[Math.floor(Math.random() * CHARS.length)];
          ctx.fillText(ch, x * fontSize, y);
        }
      }
    };

    if (reduceMotion) {
      drawStaticSnapshot();
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    ctx.fillStyle = '#040a07';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let lastStep = 0;
    const render = (ts: number) => {
      if (ts - lastStep >= 42) {
        lastStep = ts;
        ctx.fillStyle = 'rgba(4, 10, 7, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;

        for (let i = 0; i < drops.length; i += 1) {
          const ch = CHARS[Math.floor(Math.random() * CHARS.length)];
          ctx.fillStyle = Math.random() > 0.92 ? '#dcfce7' : '#34d399';
          ctx.fillText(ch, i * fontSize, drops[i] * fontSize);

          if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i] += 1;
        }
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen, reduceMotion]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Matrix digital rain"
      data-no-context-menu="true"
      onClick={onClose}
      className="fixed inset-0 z-[1090] cursor-pointer bg-[#040a07]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none fixed inset-x-0 bottom-8 flex justify-center">
        <span className="rounded-full border border-emerald-400/30 bg-black/70 px-4 py-1.5 font-mono text-xs text-emerald-300">
          Click anywhere or press Esc to exit
        </span>
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        aria-label="Close Matrix overlay"
        className="fixed top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/35 bg-black/70 text-emerald-200 transition-colors hover:bg-emerald-500/25"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
