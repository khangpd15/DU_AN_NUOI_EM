import { useCallback, useRef } from 'react';

/**
 * Hiệu ứng nút từ tính (magnetic) mượt bằng transform3d, tự động tắt trên cảm ứng / tầng low.
 */
export function useMagnetic({ strength = 0.28, disabled = false } = {}) {
  const ref = useRef(null);

  const onPointerMove = useCallback(
    (e) => {
      if (disabled || e.pointerType === 'touch') return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) * strength;
      const dy = (e.clientY - cy) * strength;
      el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    },
    [strength, disabled]
  );

  const onPointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0px, 0px, 0)';
  }, []);

  return {
    ref,
    magneticProps: disabled
      ? {}
      : {
          onPointerMove,
          onPointerLeave,
        },
  };
}
