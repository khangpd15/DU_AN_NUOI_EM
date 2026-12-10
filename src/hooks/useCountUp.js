import { useEffect, useRef, useState } from 'react';

/**
 * Đếm mượt từ 0 lên target khi phần tử xuất hiện trên màn hình.
 */
export function useCountUp(target, { active = true, duration = 1400, reducedMotion = false } = {}) {
  const [value, setValue] = useState(reducedMotion ? target : 0);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setValue(target);
      return;
    }

    if (!active) return;

    // Nếu đã chạy hiệu ứng đếm lần đầu rồi thì các lần giây/ngày nhảy tiếp chỉ cập nhật trực tiếp
    if (hasAnimatedRef.current) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const endValue = Number(target) || 0;

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(endValue * eased));

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        hasAnimatedRef.current = true;
        setValue(endValue);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, active, duration, reducedMotion]);

  return value;
}
