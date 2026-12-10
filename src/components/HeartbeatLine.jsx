import React from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';

/**
 * Đường điện tâm đồ (ECG) SVG chạy ngang đồng bộ nhịp giây,
 * kèm Easter Egg: chạm vào trái tim để tim đập nhanh, ECG quét nhanh & rung nhẹ.
 */
export default function HeartbeatLine({
  secondTick = 0,
  fastMode = false,
  onHeartTap,
  hint,
}) {
  return (
    <div className="mx-auto mt-7 flex w-full max-w-md flex-col items-center">
      <div className="flex w-full items-center gap-3 px-2">
        {/* Đường sóng điện tâm đồ bên trái */}
        <div className="relative h-10 flex-1 overflow-hidden">
          <svg
            viewBox="0 0 260 44"
            className="h-full w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <path
              d="M0 22 L52 22 L64 15 L74 28 L86 4 L98 40 L110 18 L122 22 L180 22 L192 14 L202 32 L214 8 L226 26 L236 22 L260 22"
              fill="none"
              stroke="rgba(236, 91, 134, 0.22)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              key={fastMode ? 'fast' : secondTick}
              d="M0 22 L52 22 L64 15 L74 28 L86 4 L98 40 L110 18 L122 22 L180 22 L192 14 L202 32 L214 8 L226 26 L236 22 L260 22"
              fill="none"
              stroke="#ec5b86"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={fastMode ? 'ecg-pulse-fast' : 'ecg-pulse-normal'}
            />
          </svg>
        </div>

        {/* Nút trái tim trung tâm (Easter Egg chạm đập nhanh) */}
        <motion.button
          type="button"
          data-no-burst
          onClick={onHeartTap}
          aria-label="Chạm vào trái tim"
          animate={
            fastMode
              ? { scale: [1, 1.32, 0.94, 1.28, 1] }
              : { scale: secondTick % 2 === 0 ? [1, 1.16, 1] : [1, 1.12, 1] }
          }
          transition={
            fastMode
              ? { duration: 0.42, repeat: 5, ease: 'easeInOut' }
              : { duration: 0.48, ease: 'easeOut' }
          }
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-500 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
        </motion.button>

        {/* Đường sóng điện tâm đồ bên phải */}
        <div className="relative h-10 flex-1 overflow-hidden">
          <svg
            viewBox="0 0 260 44"
            className="h-full w-full overflow-visible"
            preserveAspectRatio="none"
          >
            <path
              d="M0 22 L38 22 L50 14 L62 31 L74 6 L86 38 L98 19 L112 22 L172 22 L184 15 L196 30 L208 10 L220 25 L232 22 L260 22"
              fill="none"
              stroke="rgba(236, 91, 134, 0.22)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              key={fastMode ? 'fast-r' : `r-${secondTick}`}
              d="M0 22 L38 22 L50 14 L62 31 L74 6 L86 38 L98 19 L112 22 L172 22 L184 15 L196 30 L208 10 L220 25 L232 22 L260 22"
              fill="none"
              stroke="#ec5b86"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={fastMode ? 'ecg-pulse-fast' : 'ecg-pulse-normal'}
            />
          </svg>
        </div>
      </div>

      {hint && (
        <p className="mt-1.5 text-[11px] text-rose-700/55">{hint}</p>
      )}
    </div>
  );
}
