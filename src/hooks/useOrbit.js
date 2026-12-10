import { useCallback, useEffect, useRef } from 'react';
import { subscribeGyro } from '../effects/GyroParallax';
import { getScrollState } from './useLenis';

/**
 * Vòng lặp xoay 3D giả elip có quán tính & ma sát (useOrbit):
 * - Chỉ dùng DUY NHẤT 1 requestAnimationFrame, cập nhật transform trực tiếp qua ref, KHÔNG setState.
 * - Góc tăng đều + cộng vận tốc cuộn Lenis + kéo/vuốt quán tính + nghiêng nhẹ theo Gyro.
 * - Dừng hoàn toàn khi section ra khỏi màn hình, tab ẩn, hoặc lightbox đang mở.
 */
export function useOrbit({
  active = true,
  paused = false,
  quality = 'high',
  reducedMotion = false,
  onFrame,
}) {
  const stateRef = useRef({
    angle: 0,
    dragVelocity: 0,
    isDragging: false,
    lastPointerX: 0,
    tiltX: 0,
    tiltY: 0,
  });

  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  // Lắng nghe nghiêng điện thoại (Gyro) nếu đã được cấp quyền ở Intro
  useEffect(() => {
    if (quality === 'low' || reducedMotion) return;
    return subscribeGyro((gx, gy) => {
      stateRef.current.tiltX = gx;
      stateRef.current.tiltY = gy;
    });
  }, [quality, reducedMotion]);

  useEffect(() => {
    if (!active || paused || reducedMotion) return;

    let rafId = 0;
    let tabHidden = document.hidden;
    let lastTime = performance.now();

    const onVis = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const baseSpeed = quality === 'low' ? 0.0022 : 0.0046;

    const loop = (now) => {
      if (tabHidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min(2.2, Math.max(0.5, (now - lastTime) / 16.67));
      lastTime = now;

      const s = stateRef.current;
      const scrollVel = quality === 'low' ? 0 : (getScrollState().velocity || 0) * 0.0014;

      if (!s.isDragging) {
        // Ma sát giảm dần vận tốc kéo về 0 mượt mà
        if (quality === 'low') {
          s.dragVelocity = 0;
        } else {
          s.dragVelocity *= Math.pow(0.94, dt);
          if (Math.abs(s.dragVelocity) < 0.00005) s.dragVelocity = 0;
        }
        s.angle += (baseSpeed + scrollVel + s.dragVelocity) * dt;
      } else {
        s.angle += s.dragVelocity * dt;
      }

      onFrameRef.current?.(s, now);
      rafId = requestAnimationFrame(loop);
    };

    // Vẽ ngay 1 frame đầu để định vị phần tử ngay cả trước khi tương tác
    onFrameRef.current?.(stateRef.current, performance.now());
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [active, paused, quality, reducedMotion]);

  // Nếu reducedMotion bật, vẫn định vị tĩnh 1 lần trên elip
  useEffect(() => {
    if (reducedMotion) {
      onFrameRef.current?.(stateRef.current, performance.now());
    }
  }, [reducedMotion]);

  const onPointerDown = useCallback(
    (e) => {
      if (reducedMotion || quality === 'low') return;
      // Không chặn click vào huy chương ảnh bên trong
      if (e.target?.closest?.('[data-orbit-medal]')) return;
      stateRef.current.isDragging = true;
      stateRef.current.lastPointerX = e.clientX;
      stateRef.current.dragVelocity = 0;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    [quality, reducedMotion]
  );

  const onPointerMove = useCallback(
    (e) => {
      const s = stateRef.current;
      if (!s.isDragging) return;
      const dx = e.clientX - s.lastPointerX;
      s.lastPointerX = e.clientX;
      s.dragVelocity = dx * 0.0042;
    },
    []
  );

  const onPointerUp = useCallback(() => {
    stateRef.current.isDragging = false;
  }, []);

  return {
    orbitHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}
