import React, { useEffect, useRef } from 'react';
import { CONTENT } from '../config/content';
import { getScrollState } from '../hooks/useLenis';
import { useInView } from '../hooks/useInView';

/**
 * Dải chữ đa ngôn ngữ chạy ngang vô tận, nghiêng nhẹ:
 * - Đổi hướng mượt khi cuộn ngược lên.
 * - Tốc độ tăng theo vận tốc cuộn (Lenis velocity) rồi giảm dần về nhịp thở êm.
 */
export default function Marquee({ reducedMotion = false }) {
  const [wrapRef, isInView] = useInView({ threshold: 0.05 });
  const trackRef = useRef(null);

  const ribbonText = CONTENT.marquee.phrases.join('  ·  ') + '  ·  ';

  useEffect(() => {
    if (reducedMotion || !isInView) return;

    let rafId = 0;
    let xPercent = 0;
    let currentDir = -1;
    let boost = 0;

    const tick = () => {
      const { velocity, direction } = getScrollState();
      if (direction === -1) currentDir = 1;
      else if (direction === 1) currentDir = -1;

      const targetBoost = Math.min(0.32, Math.abs(velocity) * 0.035);
      boost += (targetBoost - boost) * 0.1;

      const baseSpeed = 0.022;
      xPercent += currentDir * (baseSpeed + boost);

      if (xPercent <= -50) xPercent += 50;
      if (xPercent > 0) xPercent -= 50;

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${xPercent.toFixed(3)}%, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, reducedMotion]);

  return (
    <div
      ref={wrapRef}
      aria-label="Anh yêu em đa ngôn ngữ"
      className="relative my-8 -rotate-1 overflow-hidden border-y border-rose-200/60 bg-white/55 py-4"
    >
      <div
        ref={trackRef}
        className="flex w-max whitespace-nowrap"
        style={{ willChange: 'transform' }}
      >
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0 items-center">
            {[0, 1, 2].map((rep) => (
              <span
                key={`${half}-${rep}`}
                className="font-display px-3 text-lg font-medium tracking-wider text-rose-500/85 italic sm:text-2xl"
              >
                {ribbonText}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
