import React, { useEffect, useRef, useState } from 'react';
import { emitPetalBurst } from './EffectsEngine';
import { playPop } from './sfx';

const INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, video, label, [role="button"], [data-no-burst]';

/**
 * Chạm vào vùng trống để nở 6–8 cánh hoa/trái tim kèm vòng sóng mềm (mobile + desktop).
 */
export default function TapBurst({ disabled = false, quality = 'high' }) {
  const [ripples, setRipples] = useState([]);
  const lastTapRef = useRef(0);

  useEffect(() => {
    if (disabled) return;

    const handlePointerDown = (e) => {
      if (e.button && e.button !== 0) return;
      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) return;

      const now = performance.now();
      if (now - lastTapRef.current < 220) return;
      lastTapRef.current = now;

      const x = e.clientX;
      const y = e.clientY;
      const count = quality === 'low' ? 5 : 8;

      emitPetalBurst(x, y, count);
      playPop();

      const id = `${now}-${Math.random()}`;
      setRipples((prev) => [...prev.slice(-3), { id, x, y }]);

      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [disabled, quality]);

  if (disabled || ripples.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="tap-ripple absolute block h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-rose-400/60"
          style={{ left: r.x, top: r.y }}
        />
      ))}
    </div>
  );
}
