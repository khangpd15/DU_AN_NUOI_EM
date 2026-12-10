import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

const TIERS = ['low', 'medium', 'high'];

function getForcedTier() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('q') || params.get('quality') || '').toLowerCase();
  return TIERS.includes(q) ? q : null;
}

function isMobileTouchDevice() {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches
  );
}

function getInitialTier(reducedMotion) {
  const forced = getForcedTier();
  if (forced) return forced;
  if (reducedMotion) return 'low';
  if (typeof navigator === 'undefined') return 'high';

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn?.saveData) return 'low';

  const mem = navigator.deviceMemory;
  const cores = navigator.hardwareConcurrency;

  if ((mem && mem <= 2) || (cores && cores <= 2)) return 'low';

  // Điện thoại cảm ứng mặc định dùng tầng "medium" đã được tinh chỉnh riêng:
  // hiển thị ĐẦY ĐỦ mọi khu vườn, trái tim ảnh, mandala, bồ công anh nhưng tắt WebGL/grain nặng để mượt 60fps.
  if (isMobileTouchDevice()) return 'medium';

  if ((mem && mem <= 4) || (cores && cores <= 4)) return 'medium';
  return 'high';
}

/**
 * Hệ thống tầng chất lượng thông minh:
 * - Chờ qua giai đoạn chuyển cảnh mở Intro (2.2 giây) rồi mới đo FPS thực tế để tránh hạ cấp nhầm.
 * - Chỉ tự hạ bậc khi FPS thực sự thấp (< 34 FPS) trong 3 giây liên tiếp.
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
    if (forcedRef.current || !introOpened || reducedMotion) return;

    let rafId = 0;
    let startTimer = 0;
    let paused = document.hidden;
    let windowStart = 0;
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
      windowStart = performance.now();
      windowFrames = 0;
      lowFpsStreak = 0;
    };

    document.addEventListener('visibilitychange', onVisChange);

    const tick = (now) => {
      if (!paused) {
        windowFrames += 1;
        const elapsed = now - windowStart;
        if (elapsed >= 1000) {
          const fps = (windowFrames * 1000) / elapsed;
          if (fps < 34) {
            lowFpsStreak += 1;
            if (lowFpsStreak >= 3) {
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
      rafId = requestAnimationFrame(tick);
    };

    // Đợi hiệu ứng mở thiệp Intro hoàn tất ổn định (2.2s) rồi mới bắt đầu giám sát FPS
    startTimer = window.setTimeout(() => {
      windowStart = performance.now();
      windowFrames = 0;
      rafId = requestAnimationFrame(tick);
    }, 2200);

    return () => {
      clearTimeout(startTimer);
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
