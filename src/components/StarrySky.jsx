import React, { useMemo } from 'react';
import { motion } from 'motion/react';

// Tọa độ các ngôi sao tạo thành chòm sao hình trái tim ở trung tâm bầu trời đêm
const HEART_STARS = [
  { x: 200, y: 78 },
  { x: 162, y: 46 },
  { x: 118, y: 54 },
  { x: 96, y: 94 },
  { x: 112, y: 140 },
  { x: 152, y: 178 },
  { x: 200, y: 214 },
  { x: 248, y: 178 },
  { x: 288, y: 140 },
  { x: 304, y: 94 },
  { x: 282, y: 54 },
  { x: 238, y: 46 },
  { x: 200, y: 78 },
];

// Tạo nền sao lấp lánh xác định (không giật lại mỗi lần render)
function createBackgroundStars(count) {
  return Array.from({ length: count }, (_, i) => {
    const s1 = Math.abs(Math.sin((i + 1) * 19.13) * 10000);
    const s2 = Math.abs(Math.cos((i + 1) * 47.71) * 10000);
    return {
      id: i,
      left: `${((s1 - Math.floor(s1)) * 96 + 2).toFixed(1)}%`,
      top: `${((s2 - Math.floor(s2)) * 92 + 4).toFixed(1)}%`,
      size: (i % 3) + 1.5,
      delay: `${((i % 7) * 0.45).toFixed(2)}s`,
    };
  });
}

/**
 * Bầu trời đêm:
 * - Sao nhấp nháy + sao băng bay chéo thỉnh thoảng.
 * - Chòm sao nối dần thành hình trái tim có chữ "K" và "M" ở hai bên.
 */
export default function StarrySky({
  quality = 'high',
  isVisible = false,
  heartPulse = 0,
  reducedMotion = false,
}) {
  const starCount = quality === 'low' ? 24 : quality === 'medium' ? 38 : 56;
  const stars = useMemo(() => createBackgroundStars(starCount), [starCount]);

  const polylinePoints = HEART_STARS.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <>
      {/* Nền sao nhấp nháy & Sao băng */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {stars.map((s) => (
          <span
            key={s.id}
            className={reducedMotion ? ' absolute rounded-full bg-white/75' : 'star-twinkle absolute rounded-full bg-white'}
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
            }}
          />
        ))}

        {/* Sao băng thỉnh thoảng lướt nhẹ qua bầu trời đêm */}
        {!reducedMotion && quality !== 'low' && (
          <>
            <span className="shooting-star top-[16%] left-[18%]" />
            <span
              className="shooting-star top-[28%] left-[58%]"
              style={{ animationDelay: '4.5s' }}
            />
          </>
        )}
      </div>

      {/* Chòm sao hình trái tim với chữ K và M ở hai bên */}
      <motion.div
        key={heartPulse}
        animate={
          heartPulse > 0 ? { scale: [1, 1.12, 0.97, 1.05, 1] } : { scale: 1 }
        }
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="relative z-10 mx-auto w-full max-w-[360px] sm:max-w-[420px]"
      >
        <svg viewBox="0 0 400 250" className="h-auto w-full overflow-visible">
          <defs>
            <linearGradient id="constellation-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#ddd6fe" />
            </linearGradient>
          </defs>

          {/* Chữ K bên trái & chữ M bên phải chòm sao */}
          <motion.text
            x="44"
            y="138"
            textAnchor="middle"
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 0.9 } : { opacity: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="font-display fill-rose-200 text-[28px] font-semibold tracking-widest"
          >
            K
          </motion.text>

          <motion.text
            x="356"
            y="138"
            textAnchor="middle"
            initial={{ opacity: 0 }}
            animate={isVisible ? { opacity: 0.9 } : { opacity: 0 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="font-display fill-rose-200 text-[28px] font-semibold tracking-widest"
          >
            M
          </motion.text>

          {/* Đường nối chòm sao tự vẽ dần */}
          <polyline
            points={polylinePoints}
            fill="rgba(244, 114, 182, 0.06)"
            stroke="url(#constellation-grad)"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isVisible ? 'constellation-draw' : 'opacity-0'}
          />

          {/* Các ngôi sao nút của chòm sao trái tim */}
          {HEART_STARS.slice(0, -1).map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="5.5"
                fill="rgba(251, 207, 232, 0.24)"
              />
              <circle cx={pt.x} cy={pt.y} r="2.5" fill="#fff1f2" />
            </g>
          ))}
        </svg>
      </motion.div>
    </>
  );
}
