import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { CONTENT } from '../config/content';
import { fireFinaleHugConfetti } from '../effects/confettiHelper';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playSparkleSound } from '../effects/sfx';
import { useInView } from '../hooks/useInView';
import { useMagnetic } from '../hooks/useMagnetic';
import FlowerWreath from './FlowerWreath';
import StarrySky from './StarrySky';

/**
 * Phần kết "Bầu trời đêm" (Finale):
 * - Nền chuyển mượt từ pastel sang xanh đêm sâu theo tiến độ cuộn (scrub).
 * - Chòm sao trái tim K ♥ M tự vẽ đường nối.
 * - Câu chốt lớn hiện từng dòng.
 * - Nút "Gửi một cái ôm 🤍" từ tính + nhịp thở nhẹ -> bắn pháo hoa nhiều đợt, rung máy & hiện lời cảm ơn.
 */
export default function Finale({
  quality = 'high',
  isTouch = false,
  reducedMotion = false,
  inViewRef,
}) {
  const sectionRef = useRef(null);
  const [viewRef, isVisible] = useInView({ threshold: 0.3, once: true });
  const [hugSent, setHugSent] = useState(false);
  const [heartPulse, setHeartPulse] = useState(0);

  const { ref: magRef, magneticProps } = useMagnetic({
    disabled: isTouch || quality === 'low' || reducedMotion,
    strength: 0.3,
  });

  // Nền chuyển từ pastel sang xanh đêm sâu theo cuộn (scrub)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 85%', 'start 20%'],
  });

  const nightOpacity = useTransform(scrollYProgress, [0, 1], [0.15, 1]);

  const handleSendHug = (e) => {
    setHugSent(true);
    setHeartPulse((p) => p + 1);
    playSparkleSound();

    if (navigator.vibrate) {
      navigator.vibrate([35, 50, 65]);
    }

    const rect = e.currentTarget.getBoundingClientRect();
    emitPetalBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);

    if (!reducedMotion) {
      fireFinaleHugConfetti();
    }
  };

  return (
    <section
      id="finale"
      ref={(el) => {
        sectionRef.current = el;
        viewRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden px-5 py-24 text-center text-white"
    >
      {/* Lớp chuyển màu mượt sang xanh đêm sâu theo cuộn */}
      <motion.div
        aria-hidden="true"
        style={{
          opacity: reducedMotion ? 1 : nightOpacity,
          background:
            'radial-gradient(circle at 50% 32%, #1e2952 0%, #111833 58%, #090d1e 100%)',
        }}
        className="pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center">
        <motion.span
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mb-3 text-xs font-semibold tracking-[0.22em] text-rose-300 uppercase"
        >
          {CONTENT.finale.eyebrow}
        </motion.span>

        {/* Bầu trời sao & Chòm sao trái tim K - M */}
        <StarrySky
          quality={quality}
          isVisible={isVisible}
          heartPulse={heartPulse}
          reducedMotion={reducedMotion}
        />

        {/* Câu chốt lớn hiện từng dòng */}
        <div className="mt-4 space-y-2">
          {CONTENT.finale.quoteLines.map((line, idx) => (
            <motion.h2
              key={line}
              initial={{ opacity: 0, y: 18 }}
              animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{
                duration: 0.8,
                delay: 0.45 + idx * 0.28,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="font-display text-2xl font-semibold leading-snug text-rose-50 sm:text-4xl"
            >
              {line}
            </motion.h2>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={isVisible ? { opacity: 0.78 } : { opacity: 0 }}
          transition={{ duration: 0.8, delay: 1.05 }}
          className="mt-4 max-w-md text-sm text-rose-200/85 italic sm:text-base"
        >
          “{CONTENT.finale.subquote}”
        </motion.p>

        {/* Nút "Gửi một cái ôm 🤍" từ tính, nhịp thở nhẹ, có vòng hoa FlowerWreath bao quanh (Phụ lục A5) */}
        <div className="relative mt-11 flex items-center justify-center">
          {quality !== 'low' && (
            <FlowerWreath
              count={12}
              radius={88}
              size={224}
              speed={44}
              palette={['#fbcfe8', '#f472b6', '#e9d5ff', '#fde68a']}
              active={isVisible}
              reducedMotion={reducedMotion}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-80"
            />
          )}
          <button
            ref={magRef}
            type="button"
            data-no-burst
            onClick={handleSendHug}
            {...magneticProps}
            className="hug-btn-breathe relative z-10 min-h-[52px] cursor-pointer rounded-full border border-rose-300/60 bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 px-8 py-3.5 text-base font-semibold text-white shadow-lg transition-transform active:scale-95"
            style={{ WebkitTapHighlightColor: 'transparent' }}
          >
            {CONTENT.finale.hugButton}
          </button>
        </div>

        {/* Lời cảm ơn ấm áp hiện lên sau khi gửi cái ôm */}
        <div className="mt-6 min-h-[36px]">
          <AnimatePresence>
            {hugSent && (
              <motion.p
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="font-hand text-2xl text-rose-200 sm:text-3xl"
              >
                {CONTENT.finale.hugSuccess}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <p className="mt-12 text-[11px] tracking-widest text-rose-200/45 uppercase">
          {CONTENT.couple.signatureTitle} · {CONTENT.dates.rangeLabel}
        </p>
      </div>
    </section>
  );
}
