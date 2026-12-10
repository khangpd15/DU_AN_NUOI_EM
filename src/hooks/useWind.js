import { useEffect, useRef } from 'react';
import { getScrollState } from './useLenis';

/**
 * Hook gió dùng chung theo vận tốc cuộn Lenis (useWind):
 * - Cấp giá trị gió làm mượt qua ref và callback trong rAF (không setState mỗi frame).
 * - Tự dừng vòng lặp khi section ngoài màn hình, tab ẩn, hoặc lightbox đang mở.
 */
export function useWind({
  active = true,
  paused = false,
  quality = 'high',
  reducedMotion = false,
  onWindFrame,
} = {}) {
  const windRef = useRef({ strength: 0, sway: 0, angle: 0 });
  const cbRef = useRef(onWindFrame);
  cbRef.current = onWindFrame;

  useEffect(() => {
    if (!active || paused || quality === 'low' || reducedMotion) {
      windRef.current = { strength: 0, sway: 0, angle: 0 };
      return;
    }

    let rafId = 0;
    let smoothVel = 0;
    let tabHidden = document.hidden;

    const onVis = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const tick = (now) => {
      if (tabHidden) {
        rafId = 0;
        return;
      }

      const rawVel = getScrollState().velocity || 0;
      smoothVel += (rawVel - smoothVel) * 0.08;

      const t = now * 0.001;
      const ambientBreeze = Math.sin(t * 1.35) * 2.2 + Math.cos(t * 0.72) * 1.1;
      const gustFromScroll = Math.max(-11, Math.min(11, smoothVel * 0.55));
      const angle = ambientBreeze + gustFromScroll;

      windRef.current.strength = Math.abs(gustFromScroll);
      windRef.current.sway = ambientBreeze;
      windRef.current.angle = angle;

      if (cbRef.current) {
        cbRef.current(windRef.current, t);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [active, paused, quality, reducedMotion]);

  return windRef;
}
