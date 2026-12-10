import React, { useEffect, useRef } from 'react';
import { subscribeScroll } from '../hooks/useLenis';

/**
 * Thanh tiến độ cuộn mảnh màu hồng ở trên cùng màn hình,
 * có trái tim nhỏ chạy dọc ở đúng đầu mút thanh tiến độ.
 */
export default function ScrollProgressBar() {
  const barRef = useRef(null);
  const heartRef = useRef(null);

  useEffect(() => {
    const update = ({ progress }) => {
      const p = Math.max(0, Math.min(1, progress || 0));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
      if (heartRef.current) {
        heartRef.current.style.transform = `translate3d(${(p * 100).toFixed(2)}vw, 0, 0)`;
      }
    };

    return subscribeScroll(update);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[3px] bg-rose-200/30"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-pink-300 via-rose-400 to-rose-500"
        style={{ transform: 'scaleX(0)', willChange: 'transform' }}
      />
      <div
        ref={heartRef}
        className="absolute -top-[5px] -left-2 text-[11px] leading-none text-rose-500 select-none"
        style={{ transform: 'translate3d(0vw, 0, 0)', willChange: 'transform' }}
      >
        ♥
      </div>
    </div>
  );
}
