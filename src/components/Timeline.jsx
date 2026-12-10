import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { CONTENT } from '../config/content';
import { playPop } from '../effects/sfx';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

/**
 * Hành trình 4 cột mốc dọc:
 * - Đường nối SVG uống lượn tự vẽ theo cuộn (GSAP ScrollTrigger scrub).
 * - Cánh bướm nhỏ bay dọc theo đúng đường SVG bằng MotionPathPlugin.
 * - Các mốc hiện lần lượt; chạm vào mốc thì nảy nhẹ vui mắt.
 */
export default function Timeline({
  quality = 'high',
  reducedMotion = false,
  inViewRef,
}) {
  const containerRef = useRef(null);
  const pathRef = useRef(null);
  const travelerRef = useRef(null);
  const [bouncedIdx, setBouncedIdx] = useState(null);

  useEffect(() => {
    if (reducedMotion || !containerRef.current || !pathRef.current) return;

    const ctx = gsap.context(() => {
      const path = pathRef.current;
      const length = path.getTotalLength();

      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length,
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 72%',
          end: 'bottom 68%',
          scrub: 0.65,
        },
      });

      tl.to(
        path,
        {
          strokeDashoffset: 0,
          ease: 'none',
        },
        0
      );

      if (travelerRef.current && quality !== 'low') {
        tl.to(
          travelerRef.current,
          {
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.5],
              autoRotate: true,
            },
            ease: 'none',
          },
          0
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [quality, reducedMotion]);

  const handleMilestoneTap = (idx) => {
    setBouncedIdx(idx);
    playPop();
    setTimeout(() => {
      setBouncedIdx((curr) => (curr === idx ? null : curr));
    }, 450);
  };

  return (
    <section
      id="timeline"
      ref={(el) => {
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-4xl px-5 py-20 sm:py-28"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.timeline.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.timeline.title}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-rose-900/75 italic sm:text-base">
          “{CONTENT.timeline.quote}”
        </p>
      </div>

      <div ref={containerRef} className="relative mt-14">
        {/* Đường SVG nối dọc + Cánh bướm bay theo đường dẫn */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2 bottom-2 left-5 w-12 sm:left-1/2 sm:-translate-x-1/2"
        >
          <svg
            viewBox="0 0 60 620"
            className="h-full w-full overflow-visible"
            preserveAspectRatio="none"
          >
            {/* Đường mờ làm nền */}
            <path
              d="M30 8 C56 110, 4 210, 30 310 C56 410, 8 510, 30 612"
              fill="none"
              stroke="rgba(236, 107, 142, 0.2)"
              strokeWidth="2"
              strokeDasharray="4 6"
            />

            {/* Đường chính tự vẽ theo cuộn */}
            <path
              ref={pathRef}
              d="M30 8 C56 110, 4 210, 30 310 C56 410, 8 510, 30 612"
              fill="none"
              stroke="#ec5b86"
              strokeWidth="2.6"
              strokeLinecap="round"
            />

            {/* Cánh bướm hồng nhỏ bay dọc đường dẫn bằng MotionPathPlugin */}
            {quality !== 'low' && !reducedMotion && (
              <g ref={travelerRef}>
                <path
                  d="M0 0 C-7 -10, -16 -6, -9 2 C-15 8, -6 12, 0 3 C6 12, 15 8, 9 2 C16 -6, 7 -10, 0 0 Z"
                  fill="#ec5b86"
                />
                <circle cx="0" cy="1" r="2" fill="#fff5f8" />
              </g>
            )}
          </svg>
        </div>

        {/* Danh sách 4 mốc kỷ niệm */}
        <div className="relative z-10 flex flex-col gap-9 sm:gap-12">
          {CONTENT.timeline.items.map((item, idx) => {
            const isLeft = idx % 2 === 0;
            const isBouncing = bouncedIdx === idx;

            return (
              <div
                key={item.title}
                className={`relative flex items-center pl-16 sm:pl-0 ${
                  isLeft ? 'sm:justify-start' : 'sm:justify-end'
                }`}
              >
                {/* Chấm mốc tròn */}
                <span
                  aria-hidden="true"
                  className="absolute left-[29px] flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full border-2 border-white bg-rose-400 shadow-xs sm:left-1/2"
                />

                <motion.div
                  role="button"
                  tabIndex={0}
                  data-no-burst
                  onClick={() => handleMilestoneTap(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleMilestoneTap(idx);
                    }
                  }}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  animate={
                    isBouncing
                      ? { scale: [1, 1.045, 0.98, 1.015, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className={`w-full cursor-pointer rounded-3xl border border-rose-100/90 p-5 shadow-xs select-none sm:w-[44%] sm:p-6 ${
                    quality === 'low'
                      ? 'bg-white/95'
                      : 'bg-white/80 backdrop-blur-sm'
                  }`}
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <span className="inline-block rounded-full bg-rose-100/80 px-3 py-0.5 text-xs font-semibold text-rose-600">
                    {item.date}
                  </span>
                  <h3 className="font-display mt-2 text-lg font-semibold text-rose-950 sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-rose-900/75">
                    {item.line}
                  </p>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
