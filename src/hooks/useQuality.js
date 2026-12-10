import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

const TIERS = ['low', 'medium', 'high'];

function getForcedTier() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('q') || params.get('quality') || '').toLowerCase();
  return TIERS.includes(q) ? q : null;
}

function getInitialTier(reducedMotion) {
  const forced = getForcedTier();
  if (forced) return forced;
  if (reducedMotion) return 'low';
  if (typeof navigator === 'undefined') return 'high';

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn?.saveData) return 'low';

  const mem = navigator.deviceMemory; // Safari không có -> undefined
  const cores = navigator.hardwareConcurrency;

  if ((mem && mem <= 2) || (cores && cores <= 2)) return 'low';
  if ((mem && mem <= 4) || (cores && cores <= 4)) return 'medium';

  return 'high';
}

/**
 * Hệ thống tầng chất lượng tự động:
 * - Khởi tạo từ URL (?q=low|medium|high), prefers-reduced-motion, saveData, RAM/CPU.
 * - Đo FPS 1.5s ngay sau khi mở Intro để chốt bậc phù hợp.
 * - Giám sát liên tục: nếu FPS trung bình < 45 trong 2 giây liên tục thì tự hạ 1 bậc êm ái.
 */
export function useQuality(introOpened = false) {
  const reducedMotion = useReducedMotion();
  const forcedRef = useRef(getForcedTier());
  const [quality, setQuality] = useState(() => getInitialTier(reducedMotion));

  useEffect(() => {
    if (forcedRef.current) return;
    if (reducedMotion) {
      setQuality('low');
    }
  }, [reducedMotion]);

  useEffect(() => {
    // Nếu người dùng ép tầng qua ?q=... hoặc chưa mở Intro thì chưa cần đo FPS cuộn thực tế
    if (forcedRef.current || !introOpened || reducedMotion) return;

    let rafId = 0;
    let paused = document.hidden;

    // Giai đoạn 1: Đo nhanh 1.5 giây đầu ngay sau khi mở Intro
    let initialStart = performance.now();
    let initialFrames = 0;
    let initialChecked = false;

    // Giai đoạn 2: Cửa sổ 1 giây, nếu 2 cửa sổ liên tiếp (2s) có FPS < 45 -> hạ 1 bậc
    let windowStart = performance.now();
    let windowFrames = 0;
    let lowFpsStreak = 0;

    const stepDown = () => {
      setQuality((prev) => {
        if (prev === 'high') return 'medium';
        if (prev === 'medium') return 'low';
        return 'low';
      });
    };

    const onVisChange = () => {
      paused = document.hidden;
      const now = performance.now();
      initialStart = now;
      initialFrames = 0;
      windowStart = now;
      windowFrames = 0;
      lowFpsStreak = 0;
    };

    document.addEventListener('visibilitychange', onVisChange);

    const tick = (now) => {
      if (!paused) {
        if (!initialChecked) {
          initialFrames += 1;
          const elapsed = now - initialStart;
          if (elapsed >= 1500) {
            const fps = (initialFrames * 1000) / elapsed;
            initialChecked = true;
            if (fps < 34) {
              setQuality('low');
            } else if (fps < 48) {
              stepDown();
            }
            windowStart = now;
            windowFrames = 0;
          }
        } else {
          windowFrames += 1;
          const wElapsed = now - windowStart;
          if (wElapsed >= 1000) {
            const fps = (windowFrames * 1000) / wElapsed;
            if (fps < 45) {
              lowFpsStreak += 1;
              if (lowFpsStreak >= 2) {
                stepDown();
                lowFpsStreak = 0;
              }
            } else {
              lowFpsStreak = 0;
            }
            windowStart = now;
            windowFrames = 0;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [introOpened, reducedMotion]);

  const saveData =
    typeof navigator !== 'undefined' &&
    Boolean(
      (navigator.connection || navigator.mozConnection || navigator.webkitConnection)?.saveData
    );

  return { quality, saveData, reducedMotion };
}
