import React, { useEffect, useRef, useState } from 'react';
import { emitCursorSparkle } from './EffectsEngine';

/**
 * Con trỏ tùy biến chỉ dành cho desktop (tự động tắt trên thiết bị cảm ứng & tầng low):
 * - Chấm nhỏ + vòng tròn đi theo có độ trễ mượt.
 * - Biến thành bông hoa khi hover ảnh ([data-cursor="photo"]).
 * - Hiện chữ "Xem" khi hover video ([data-cursor="video"]).
 * - Để lại vệt sparkle ngắn khi di chuyển.
 */
export default function CustomCursor({ isTouch = false, quality = 'high' }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [mode, setMode] = useState('default'); // 'default' | 'photo' | 'video' | 'button'
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isTouch || quality === 'low') return;

    const target = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    let lastSparkle = 0;
    let rafId = 0;

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!visible) setVisible(true);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0)`;
      }

      const now = performance.now();
      if (now - lastSparkle > 55) {
        lastSparkle = now;
        emitCursorSparkle(target.x, target.y);
      }

      const el = e.target;
      const cursorAttr = el?.closest?.('[data-cursor]')?.getAttribute('data-cursor');
      if (cursorAttr === 'photo') {
        setMode('photo');
      } else if (cursorAttr === 'video') {
        setMode('video');
      } else if (el?.closest?.('button, a, [role="button"]')) {
        setMode('button');
      } else {
        setMode('default');
      }
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      ringPos.x += (target.x - ringPos.x) * 0.18;
      ringPos.y += (target.y - ringPos.y) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.x.toFixed(1)}px, ${ringPos.y.toFixed(1)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [isTouch, quality, visible]);

  if (isTouch || quality === 'low') return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[90] hidden md:block transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Chấm trung tâm */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 h-2 w-2 rounded-full bg-rose-500"
        style={{ willChange: 'transform' }}
      />

      {/* Vòng trễ theo sau */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 flex items-center justify-center"
        style={{ willChange: 'transform' }}
      >
        <div
          className={`flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-200 ${
            mode === 'video'
              ? 'h-14 w-14 scale-105 bg-rose-500/90 text-xs font-medium text-white shadow-sm'
              : mode === 'photo'
                ? 'h-12 w-12 scale-105 bg-pink-100/85 text-rose-500 shadow-sm'
                : mode === 'button'
                  ? 'h-11 w-11 scale-105 border border-rose-400/80 bg-rose-200/25'
                  : 'h-8 w-8 border border-rose-400/60 bg-rose-100/15'
          }`}
        >
          {mode === 'video' && <span>Xem</span>}
          {mode === 'photo' && (
            <svg viewBox="0 0 32 32" className="h-6 w-6 fill-rose-400">
              <circle cx="16" cy="9" r="4.5" />
              <circle cx="22.5" cy="13.8" r="4.5" />
              <circle cx="20" cy="21.5" r="4.5" />
              <circle cx="12" cy="21.5" r="4.5" />
              <circle cx="9.5" cy="13.8" r="4.5" />
              <circle cx="16" cy="16" r="3.2" className="fill-amber-200" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
