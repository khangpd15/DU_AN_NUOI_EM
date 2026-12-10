import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';
import { subscribeGyro } from '../effects/GyroParallax';
import ButterflyLayer from '../effects/ButterflyLayer';
import HeroWaterShader from '../effects/HeroWaterShader';
import FlowerSVG from './FlowerSVG';
import Mandala from './Mandala';
import SignatureText from './SignatureText';

/**
 * Phần mở đầu HERO:
 * - Ảnh 01 làm nền (có gradient dự phòng nếu thiếu ảnh), parallax theo cuộn + gyro/chuột.
 * - [TÙY CHỌN] Shader gợn nước WebGL (ogl) chỉ bật khi quality === "high".
 * - Chữ ký tự vẽ "Khang ♥ My", dòng phụ "1 năm yêu nhau" hiện từng chữ, ngày trượt lên.
 * - Hoa góc nở ra và đung đưa nhẹ theo gió.
 */
export default function Hero({
  started = false,
  quality = 'high',
  isTouch = false,
  reducedMotion = false,
  lightboxOpen = false,
  inViewRef,
  isActive = true,
}) {
  const sectionRef = useRef(null);
  const parallaxLayerRef = useRef(null);
  const flowerLayerRef = useRef(null);
  const [imgError, setImgError] = useState(false);

  const heroPhoto = PHOTOS[0]?.src || null;

  // Parallax nhẹ theo cuộn dọc (tắt ở tầng low / reducedMotion)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgScrollY = useTransform(
    scrollYProgress,
    [0, 1],
    quality === 'low' || reducedMotion ? ['0%', '0%'] : ['0%', '16%']
  );

  // Parallax theo nghiêng điện thoại (Gyro) hoặc di chuột trên desktop
  useEffect(() => {
    if (quality === 'low' || reducedMotion) return;

    const applyShift = (nx, ny) => {
      if (parallaxLayerRef.current) {
        parallaxLayerRef.current.style.transform = `translate3d(${(nx * -12).toFixed(
          1
        )}px, ${(ny * -12).toFixed(1)}px, 0) scale(1.06)`;
      }
      if (flowerLayerRef.current) {
        flowerLayerRef.current.style.transform = `translate3d(${(nx * 10).toFixed(
          1
        )}px, ${(ny * 10).toFixed(1)}px, 0)`;
      }
    };

    const unsubGyro = subscribeGyro((gx, gy) => {
      applyShift(gx, gy);
    });

    const onMouseMove = (e) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      applyShift(nx * 0.7, ny * 0.7);
    };

    window.addEventListener('pointermove', onMouseMove, { passive: true });
    return () => {
      unsubGyro();
      window.removeEventListener('pointermove', onMouseMove);
    };
  }, [quality, reducedMotion]);

  const subtitleChars = Array.from(CONTENT.hero.subtitle);

  return (
    <section
      ref={(el) => {
        sectionRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      id="hero"
      className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-5 pt-20 pb-14"
    >
      {/* Khung nền ảnh 01 + Parallax + Shader gợn nước tùy chọn */}
      <motion.div
        style={{ y: bgScrollY }}
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          ref={parallaxLayerRef}
          className="relative h-full w-full transition-transform duration-300 ease-out"
          style={{
            transform: 'scale(1.06)',
            background:
              'linear-gradient(145deg, #fde4ec 0%, #fff5f7 48%, #e9eef9 100%)',
          }}
        >
          {heroPhoto && !imgError && (
            <img
              src={heroPhoto}
              alt={CONTENT.hero.title}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-center opacity-78"
              fetchPriority="high"
            />
          )}

          {!isTouch && quality === 'high' && heroPhoto && !imgError && !reducedMotion && (
            <HeroWaterShader src={heroPhoto} active={isActive && started} />
          )}
        </div>

        {/* Lớp phủ kem hồng dịu để chữ luôn nổi bật, dễ đọc trên mọi ảnh */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(255, 248, 250, 0.62) 0%, rgba(255, 243, 247, 0.84) 65%, rgba(255, 248, 249, 0.95) 100%)',
          }}
        />
      </motion.div>

      {/* Hoa SVG ở các góc nở ra và đung đưa nhẹ */}
      <div
        ref={flowerLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-transform duration-300 ease-out"
      >
        {started && (
          <>
            <FlowerSVG
              variant="sakura"
              size={64}
              bloomDelay={0.2}
              className="absolute top-16 left-4 opacity-85 sm:top-20 sm:left-10"
            />
            <FlowerSVG
              variant="daffodil"
              size={58}
              bloomDelay={0.4}
              className="absolute top-24 right-5 opacity-85 sm:right-12"
            />
            <FlowerSVG
              variant="cosmos"
              size={60}
              bloomDelay={0.55}
              className="absolute bottom-20 left-6 opacity-80 sm:left-14"
            />
            <FlowerSVG
              variant="rose"
              size={52}
              bloomDelay={0.7}
              className="absolute right-7 bottom-24 opacity-80 sm:right-14"
            />
          </>
        )}
      </div>

      {/* 1 chú bướm bay nhẹ nhàng ở Hero (Phụ lục A6) */}
      <ButterflyLayer
        count={1}
        quality={quality}
        active={isActive && started}
        paused={lightboxOpen}
        reducedMotion={reducedMotion}
      />

      {/* Nội dung trung tâm */}
      <div className="relative z-20 mx-auto flex max-w-2xl flex-col items-center text-center">
        {/* Mandala góc vàng 137.5° xoay chậm phía sau chữ "Khang ♥ My" (trên điện thoại dùng bản SVG siêu nhẹ để lột tả trọn vẹn mà không tốn GPU) */}
        <Mandala
          quality={isTouch && quality === 'high' ? 'medium' : quality}
          active={isActive && started && !lightboxOpen}
          reducedMotion={reducedMotion}
        />
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="mb-3 inline-flex items-center gap-2 rounded-full border border-rose-200/90 bg-white/75 px-4 py-1.5 text-xs font-medium tracking-widest text-rose-600 uppercase shadow-xs"
        >
          <span>Kỷ niệm ngày thương</span>
        </motion.span>

        {/* Chữ viết tay tự vẽ "Khang ♥ My" */}
        <SignatureText started={started} />

        {/* Dòng phụ "1 năm yêu nhau" hiện từng chữ mềm mại */}
        <h1
          aria-label={CONTENT.hero.subtitle}
          className="font-display mt-1 flex flex-wrap justify-center text-2xl font-semibold tracking-wide text-rose-950 sm:text-4xl"
        >
          {subtitleChars.map((ch, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: 0.55,
                delay: started ? 0.55 + idx * 0.038 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={ch === ' ' ? 'w-2 sm:w-2.5' : 'inline-block'}
            >
              {ch}
            </motion.span>
          ))}
        </h1>

        {/* Ngày "11.12.2025 → 11.12.2026" trượt lên */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.7, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 rounded-full bg-rose-500/10 px-5 py-1.5 text-sm font-medium tracking-[0.18em] text-rose-700 sm:text-base"
        >
          {CONTENT.hero.dateText}
        </motion.p>

        {/* Câu yêu thương mở đầu */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={started ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.8, delay: 1.38 }}
          className="mt-6 max-w-md text-base leading-relaxed text-rose-900/80 italic sm:text-lg"
        >
          “{CONTENT.hero.quote}”
        </motion.p>
      </div>

      {/* Mũi tên gợi ý cuộn xuống nhảy nhẹ */}
      <motion.a
        href="#love-counter"
        aria-label={CONTENT.hero.scrollHint}
        initial={{ opacity: 0 }}
        animate={started ? { opacity: 0.85, y: [0, 7, 0] } : { opacity: 0 }}
        transition={{
          opacity: { delay: 1.7, duration: 0.6 },
          y: { repeat: Infinity, duration: 1.9, ease: 'easeInOut' },
        }}
        className="absolute bottom-6 left-1/2 z-20 flex min-h-[44px] min-w-[44px] -translate-x-1/2 flex-col items-center justify-center gap-1 text-xs text-rose-700/75"
      >
        <span>{CONTENT.hero.scrollHint}</span>
        <ChevronDown className="h-4 w-4 text-rose-500" />
      </motion.a>
    </section>
  );
}
