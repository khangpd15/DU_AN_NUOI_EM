import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useMotionValueEvent } from 'motion/react';
import { CONTENT } from '../config/content';
import ButterflyLayer from '../effects/ButterflyLayer';
import { useInView } from '../hooks/useInView';
import FlowerSVG from './FlowerSVG';
import FlowerWreath from './FlowerWreath';

/**
 * Thư gửi My:
 * - Phong bì 3D mở nắp khi cuộn tới, bức thư giấy kem trượt lên, dấu sáp đỏ hồng "K♥M" đóng dấu nảy.
 * - Dòng chào "My thương," hiện kiểu máy đánh chữ (typewriter).
 * - Nội dung tối đa 6 dòng tô sáng từng từ theo tiến độ cuộn (từ mờ 0.26 -> rõ 1.0).
 */
export default function Letter({
  quality = 'high',
  reducedMotion = false,
  lightboxOpen = false,
  inViewRef,
}) {
  const sectionRef = useRef(null);
  const [liveRef, isLiveInView] = useInView({ threshold: 0.15, once: false });
  const [envelopeRef, isOpened] = useInView({ threshold: 0.28, once: true });
  const [typedGreeting, setTypedGreeting] = useState(
    reducedMotion ? CONTENT.letter.greeting : ''
  );
  const [activeWordIndex, setActiveWordIndex] = useState(
    reducedMotion ? 9999 : 0
  );

  // Tách 6 dòng thư thành mảng từ để tô sáng mượt theo cuộn
  const { linesWithWordIndex, totalWords } = useMemo(() => {
    let counter = 0;
    const mapped = CONTENT.letter.lines.slice(0, 6).map((line) => {
      const words = line.split(' ').map((word) => {
        const idx = counter;
        counter += 1;
        return { word, idx };
      });
      return words;
    });
    return { linesWithWordIndex: mapped, totalWords: counter };
  }, []);

  // Máy đánh chữ cho dòng mở đầu "My thương," khi phong bì vừa mở
  useEffect(() => {
    if (reducedMotion) {
      setTypedGreeting(CONTENT.letter.greeting);
      return;
    }
    if (!isOpened) return;

    const full = CONTENT.letter.greeting;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTypedGreeting(full.slice(0, i));
      if (i >= full.length) clearInterval(timer);
    }, 75);

    return () => clearInterval(timer);
  }, [isOpened, reducedMotion]);

  // Theo dõi cuộn qua bức thư để tô sáng từng từ
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 65%', 'end 72%'],
  });

  const lastWordRef = useRef(reducedMotion ? 9999 : 0);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (reducedMotion) return;
    const count = Math.round(latest * (totalWords + 6));
    if (count !== lastWordRef.current) {
      lastWordRef.current = count;
      setActiveWordIndex(count);
    }
  });

  return (
    <section
      id="letter"
      ref={(el) => {
        sectionRef.current = el;
        liveRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-3xl px-5 py-24 sm:py-32"
    >
      {/* 1 chú bướm bay dịu quanh lá thư gửi My (Phụ lục A6) */}
      <ButterflyLayer
        count={1}
        quality={quality}
        active={isLiveInView}
        paused={lightboxOpen}
        reducedMotion={reducedMotion}
      />
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.letter.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.letter.title}
        </h2>
      </div>

      {/* Khu vực Phong bì 3D + Giấy thư trượt lên */}
      <div ref={envelopeRef} className="relative mx-auto mt-14 max-w-xl">
        {/* Thân sau phong bì */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 bottom-0 h-44 rounded-b-[28px] bg-gradient-to-b from-rose-200/80 to-rose-300/85 shadow-md sm:inset-x-4"
        />

        {/* Nắp phong bì 3D mở ra phía trên khi cuộn tới */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative mx-2 h-16 [perspective:900px] sm:mx-4"
        >
          <div
            className="h-full w-full origin-bottom transition-transform duration-1000 ease-out"
            style={{
              transform: isOpened ? 'rotateX(180deg)' : 'rotateX(0deg)',
              clipPath: 'polygon(0% 100%, 50% 0%, 100% 100%)',
              background: 'linear-gradient(180deg, #f49bb8 0%, #f9c5d5 100%)',
            }}
          />
        </div>

        {/* Tờ giấy thư màu kem viền hoa trượt ra khỏi phong bì */}
        <motion.article
          initial={{ y: 42, opacity: 0 }}
          animate={
            isOpened || reducedMotion
              ? { y: 0, opacity: 1 }
              : { y: 42, opacity: 0 }
          }
          transition={{ duration: 0.9, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 overflow-hidden rounded-[28px] border border-amber-200/80 bg-[#fffcf5] p-6 shadow-lg sm:p-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at top right, rgba(252, 228, 236, 0.5), transparent 55%), radial-gradient(circle at bottom left, rgba(254, 243, 199, 0.45), transparent 55%)',
          }}
        >
          {/* Viền hoa nhỏ ở hai góc tờ thư */}
          <FlowerSVG
            variant="sakura"
            size={44}
            className="pointer-events-none absolute top-4 right-4 opacity-75"
          />
          <FlowerSVG
            variant="daffodil"
            size={42}
            className="pointer-events-none absolute bottom-4 left-4 opacity-75"
          />

          {/* Lời mở đầu gõ kiểu máy đánh chữ */}
          <p className="font-hand min-h-[38px] text-3xl text-rose-700 sm:text-4xl">
            {typedGreeting}
            {isOpened && typedGreeting.length < CONTENT.letter.greeting.length && (
              <span className="ml-0.5 inline-block h-6 w-0.5 animate-pulse bg-rose-400 align-middle" />
            )}
          </p>

          {/* 6 dòng thư tô sáng từng từ theo cuộn */}
          <div className="mt-5 space-y-3.5 text-[15px] leading-relaxed text-rose-950 sm:text-[17px]">
            {linesWithWordIndex.map((lineWords, lineIdx) => (
              <p key={lineIdx}>
                {lineWords.map(({ word, idx }) => {
                  const lit = idx <= activeWordIndex;
                  return (
                    <span
                      key={idx}
                      className="transition-opacity duration-300"
                      style={{ opacity: lit ? 1 : 0.26 }}
                    >
                      {word}{' '}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>

          {/* Chữ ký & Con dấu sáp đỏ hồng "K♥M" đóng dấu nảy */}
          <div className="mt-8 flex items-end justify-between gap-4 border-t border-rose-200/50 pt-5">
            <div>
              <p className="text-xs text-rose-800/70">{CONTENT.letter.closing}</p>
              <p className="font-hand mt-1 text-2xl text-rose-700 sm:text-3xl">
                {CONTENT.letter.signature}
              </p>
            </div>

            {/* Vòng hoa nhỏ FlowerWreath ôm quanh Dấu sáp K♥M đóng xuống (Phụ lục A5) */}
            <div className="relative flex items-center justify-center">
              {quality !== 'low' && (
                <FlowerWreath
                  count={10}
                  radius={74}
                  size={98}
                  speed={34}
                  active={isOpened || reducedMotion}
                  reducedMotion={reducedMotion}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                />
              )}
              <motion.div
                initial={{ scale: 1.8, opacity: 0, rotate: -18 }}
                animate={
                  isOpened || reducedMotion
                    ? { scale: 1, opacity: 1, rotate: -6 }
                    : { scale: 1.8, opacity: 0, rotate: -18 }
                }
                transition={{
                  type: 'spring',
                  stiffness: 260,
                  damping: 16,
                  delay: 0.65,
                }}
                aria-label={`Dấu sáp ${CONTENT.couple.monogram}`}
                className="relative z-10 flex h-15 w-15 shrink-0 items-center justify-center rounded-full border-2 border-rose-300/60 bg-gradient-to-br from-rose-500 via-rose-600 to-pink-800 text-amber-100 shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-200/50">
                  <span className="font-display text-xs font-bold tracking-wider">
                    {CONTENT.couple.monogram}
                  </span>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
