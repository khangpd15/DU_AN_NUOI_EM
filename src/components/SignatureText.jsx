import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CONTENT } from '../config/content';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playSparkleSound } from '../effects/sfx';

/**
 * Chữ viết tay "Khang ♥ My" dạng SVG text:
 * - Nét viền tự VẼ ra (stroke-dasharray / stroke-dashoffset) rồi tô đầy màu hồng rượu ấm.
 * - Tích hợp Easter Egg: chạm 5 lần liên tiếp hiện lời nhắn bí mật kèm mưa hoa.
 */
export default function SignatureText({ started = true }) {
  const [tapCount, setTapCount] = useState(0);
  const [secretMsg, setSecretMsg] = useState(null);
  const msgIdxRef = useRef(0);
  const resetTimerRef = useRef(null);

  const handleTap = (e) => {
    clearTimeout(resetTimerRef.current);
    const next = tapCount + 1;

    if (next >= 5) {
      setTapCount(0);
      const list = CONTENT.easterEggs.secretMessages;
      const msg = list[msgIdxRef.current % list.length];
      msgIdxRef.current += 1;
      setSecretMsg(msg);
      playSparkleSound();

      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      emitPetalBurst(cx, cy, 20);
      emitPetalBurst(cx - 70, cy - 20, 12);
      emitPetalBurst(cx + 70, cy - 20, 12);

      if (navigator.vibrate) {
        navigator.vibrate([20, 30, 20]);
      }

      setTimeout(() => {
        setSecretMsg(null);
      }, 4600);
    } else {
      setTapCount(next);
      resetTimerRef.current = setTimeout(() => setTapCount(0), 2200);
    }
  };

  return (
    <div className="relative inline-flex flex-col items-center">
      <button
        type="button"
        data-no-burst
        onClick={handleTap}
        aria-label={CONTENT.hero.title}
        className="group cursor-pointer focus:outline-none"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        <svg
          viewBox="0 0 540 130"
          className="h-auto w-[min(88vw,470px)] overflow-visible"
        >
          <defs>
            <linearGradient id="sig-fill-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9f2b52" />
              <stop offset="50%" stopColor="#d94876" />
              <stop offset="100%" stopColor="#9f2b52" />
            </linearGradient>
          </defs>

          <text
            x="50%"
            y="72%"
            textAnchor="middle"
            className={`font-hand text-[76px] sm:text-[84px] ${
              started ? 'signature-svg-draw' : 'opacity-0'
            }`}
            fill="url(#sig-fill-grad)"
            stroke="#b8335e"
            strokeWidth="1.8"
          >
            {CONTENT.hero.title}
          </text>
        </svg>
      </button>

      {/* Lời nhắn bí mật bay lên khi chạm đủ 5 lần */}
      <AnimatePresence>
        {secretMsg && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: -8, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 max-w-xs rounded-2xl border border-rose-200 bg-white/90 px-4 py-2.5 text-center text-xs font-medium text-rose-800 shadow-md sm:max-w-sm sm:text-sm"
          >
            {secretMsg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
