import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { CONTENT } from './config/content';
import { ALL_MEDIA } from './config/media';
import AuroraBackground from './effects/AuroraBackground';
import CustomCursor from './effects/CustomCursor';
import EffectsEngine, { emitPetalStorm } from './effects/EffectsEngine';
import GrainOverlay from './effects/GrainOverlay';
import { subscribeShake } from './effects/GyroParallax';
import { playSparkleSound } from './effects/sfx';
import TapBurst from './effects/TapBurst';
import Birthdays from './components/Birthdays';
import DandelionWish from './components/DandelionWish';
import Finale from './components/Finale';
import Gallery from './components/Gallery';
import HeartMosaic from './components/HeartMosaic';
import Hero from './components/Hero';
import Intro from './components/Intro';
import Letter from './components/Letter';
import LoveCounter from './components/LoveCounter';
import Marquee from './components/Marquee';
import MediaLightbox from './components/MediaLightbox';
import MonthlyGarden from './components/MonthlyGarden';
import MusicToggle from './components/MusicToggle';
import OrbitGarden from './components/OrbitGarden';
import ScrollProgressBar from './components/ScrollProgressBar';
import Timeline from './components/Timeline';
import VideoMoments from './components/VideoMoments';
import { useIsTouch } from './hooks/useIsTouch';
import { useLenis } from './hooks/useLenis';
import { useMusic } from './hooks/useMusic';
import { useQuality } from './hooks/useQuality';

// Thứ tự section mới theo PHỤ LỤC A1:
// 1 Intro -> 2 Hero -> 3 LoveCounter -> 4 OrbitGarden -> 5 Timeline -> 6 Marquee
// -> 7 Gallery -> 8 HeartMosaic -> 9 MonthlyGarden -> 10 VideoMoments
// -> 11 Birthdays -> 12 Letter -> 13 DandelionWish -> 14 Finale/StarrySky
const SECTION_KEYS = [
  'hero',
  'counter',
  'orbit',
  'timeline',
  'gallery',
  'monthly',
  'videos',
  'birthdays',
  'letter',
  'dandelion',
  'finale',
];

export default function App() {
  const [introOpened, setIntroOpened] = useState(false);
  const [revealState, setRevealState] = useState({
    active: false,
    expanded: false,
    x: 50,
    y: 50,
  });
  const [activeSection, setActiveSection] = useState('hero');
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(null);
  const [shakeToast, setShakeToast] = useState(false);

  const isTouch = useIsTouch();
  const { quality, saveData, reducedMotion } = useQuality(introOpened);
  const music = useMusic();

  const lightboxOpen = selectedMediaIndex !== null;

  // Smooth scroll Lenis đồng bộ GSAP; tự khóa cuộn khi chưa mở Intro hoặc khi đang mở Lightbox
  useLenis({
    enabled: quality !== 'low',
    locked: !introOpened || lightboxOpen,
    reducedMotion,
  });

  // Nhận diện sau 19h tối để nền Aurora & bầu trời khu vườn chuyển sắc dịu ấm hơn
  const isEvening = useMemo(() => {
    const h = new Date().getHours();
    return h >= 19 || h < 5;
  }, []);

  // Theo dõi section đang hiển thị chính trên màn hình để đổi sắc Aurora & mật độ hạt
  const sectionElsRef = useRef({});
  const registerSection = useCallback(
    (key) => (el) => {
      sectionElsRef.current[key] = el;
    },
    []
  );

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const ratios = {};
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const key = entry.target.getAttribute('data-section-key');
          if (key) {
            ratios[key] = entry.isIntersecting ? entry.intersectionRatio : 0;
          }
        });

        let topKey = null;
        let maxRatio = 0.12;
        for (const k of SECTION_KEYS) {
          if ((ratios[k] || 0) >= maxRatio) {
            maxRatio = ratios[k];
            topKey = k;
          }
        }
        if (topKey) {
          setActiveSection(topKey);
        }
      },
      { threshold: [0, 0.18, 0.4, 0.65] }
    );

    SECTION_KEYS.forEach((key) => {
      const el = sectionElsRef.current[key];
      if (el) {
        el.setAttribute('data-section-key', key);
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [quality]);

  // Easter Egg lắc điện thoại -> bão cánh hoa bay tràn qua màn hình
  useEffect(() => {
    if (reducedMotion) return;
    return subscribeShake(() => {
      emitPetalStorm(3000);
      playSparkleSound();
      if (navigator.vibrate) {
        navigator.vibrate([25, 40, 25]);
      }
      setShakeToast(true);
      setTimeout(() => setShakeToast(false), 3600);
    });
  }, [reducedMotion]);

  // Hiệu ứng clip-path hình tròn mở rộng từ đúng điểm chạm ở Intro
  const handleStartReveal = useCallback((originPct) => {
    setRevealState({
      active: true,
      expanded: false,
      x: originPct?.x ?? 50,
      y: originPct?.y ?? 50,
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setRevealState((prev) => ({ ...prev, expanded: true }));
      });
    });
  }, []);

  // Mở MediaLightbox đúng vị trí trong danh sách gộp ALL_MEDIA (ảnh trước, video sau)
  const openMediaItem = useCallback((item) => {
    const idx = ALL_MEDIA.findIndex((m) => m.id === item.id);
    if (idx !== -1) {
      setSelectedMediaIndex(idx);
    }
  }, []);

  return (
    <div className="relative min-h-[100dvh] w-full selection:bg-rose-200 selection:text-rose-950">
      {/* 1. Nền Aurora đổi sắc nhẹ theo section & giờ buổi tối */}
      <AuroraBackground
        activeSection={activeSection}
        quality={quality}
        isEvening={isEvening}
      />

      {/* 2. Một Canvas 2D hạt dùng chung duy nhất (tạm dừng khi mở Lightbox) */}
      <EffectsEngine
        quality={quality}
        activeSection={activeSection}
        paused={lightboxOpen}
        reducedMotion={reducedMotion}
      />

      {/* 3. Lớp Grain phim siêu nhẹ (chỉ bật ở tầng high) */}
      <GrainOverlay quality={quality} />

      {/* 4. Thanh tiến độ cuộn mảnh màu hồng có trái tim ở đầu thanh */}
      {introOpened && <ScrollProgressBar />}

      {/* 5. Con trỏ tùy biến trên Desktop */}
      <CustomCursor isTouch={isTouch} quality={quality} />

      {/* 6. Chạm vùng trống nở hoa */}
      <TapBurst disabled={!introOpened || lightboxOpen} quality={quality} />

      {/* 7. Nút bật/tắt nhạc kèm equalizer cố định ở góc phải trên */}
      <MusicToggle
        isPlaying={music.isPlaying}
        isMuted={music.isMuted}
        onToggle={music.toggleMute}
        isTouch={isTouch}
        quality={quality}
      />

      {/* Thông báo nhỏ dễ thương khi lắc điện thoại kích hoạt bão hoa */}
      <AnimatePresence>
        {shakeToast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="pointer-events-none fixed top-16 left-1/2 z-[65] -translate-x-1/2 rounded-full border border-rose-200 bg-white/92 px-4 py-2 text-xs font-medium text-rose-700 shadow-md"
          >
            {CONTENT.easterEggs.shakeMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. Màn hình Intro chạm giữ 1 giây để mở thiệp */}
      {!introOpened && (
        <Intro
          onUnlockAudio={music.unlockAndPlay}
          onStartReveal={handleStartReveal}
          onOpened={() => {
            setIntroOpened(true);
            setRevealState((prev) => ({ ...prev, active: false }));
          }}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Toàn bộ 13 section nội dung theo đúng thứ tự Phụ lục A1 */}
      <LayoutGroup>
        <main
          className={`relative ${
            revealState.active && !introOpened ? 'z-[75] bg-[#fff8f9]' : 'z-10'
          }`}
          style={
            revealState.active && !introOpened && !reducedMotion
              ? {
                  clipPath: revealState.expanded
                    ? `circle(150% at ${revealState.x}% ${revealState.y}%)`
                    : `circle(0% at ${revealState.x}% ${revealState.y}%)`,
                  WebkitClipPath: revealState.expanded
                    ? `circle(150% at ${revealState.x}% ${revealState.y}%)`
                    : `circle(0% at ${revealState.x}% ${revealState.y}%)`,
                  transition:
                    'clip-path 820ms cubic-bezier(0.22, 1, 0.36, 1), -webkit-clip-path 820ms cubic-bezier(0.22, 1, 0.36, 1)',
                }
              : undefined
          }
        >
          {/* 2. Hero (+ Mandala góc vàng 137.5° + Bướm) */}
          <Hero
            started={introOpened}
            quality={quality}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            inViewRef={registerSection('hero')}
            isActive={activeSection === 'hero'}
          />

          {/* 3. LoveCounter */}
          <LoveCounter
            quality={quality}
            reducedMotion={reducedMotion}
            introOpened={introOpened}
            inViewRef={registerSection('counter')}
          />

          {/* 4. OrbitGarden: "Quanh em là cả một vườn hoa" (MỚI) */}
          <OrbitGarden
            quality={quality}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            onSelectPhoto={openMediaItem}
            inViewRef={registerSection('orbit')}
          />

          {/* 5. Timeline */}
          <Timeline
            quality={quality}
            reducedMotion={reducedMotion}
            inViewRef={registerSection('timeline')}
          />

          {/* 6. Marquee */}
          <Marquee reducedMotion={reducedMotion} />

          {/* 7. Gallery Polaroid */}
          <Gallery
            onSelectPhoto={openMediaItem}
            quality={quality}
            reducedMotion={reducedMotion}
            inViewRef={registerSection('gallery')}
          />

          {/* 8. HeartMosaic [TÙY CHỌN - medium trở lên] */}
          <HeartMosaic
            quality={quality}
            reducedMotion={reducedMotion}
            onSelectPhoto={openMediaItem}
          />

          {/* 9. MonthlyGarden: "Vườn hoa 12 tháng" (MỚI) */}
          <MonthlyGarden
            quality={quality}
            isEvening={isEvening}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            onSelectPhoto={openMediaItem}
            inViewRef={registerSection('monthly')}
          />

          {/* 10. VideoMoments */}
          <VideoMoments
            onSelectVideo={openMediaItem}
            quality={quality}
            saveData={saveData}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            inViewRef={registerSection('videos')}
          />

          {/* 11. Birthdays (+ vòng hoa FlowerWreath nở khi lật thẻ) */}
          <Birthdays
            quality={quality}
            reducedMotion={reducedMotion}
            inViewRef={registerSection('birthdays')}
          />

          {/* 12. Letter (+ FlowerWreath quanh dấu sáp + Bướm) */}
          <Letter
            quality={quality}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            inViewRef={registerSection('letter')}
          />

          {/* 13. DandelionWish: "Điều ước bồ công anh" (MỚI) [TÙY CHỌN - medium trở lên] */}
          <DandelionWish
            quality={quality}
            reducedMotion={reducedMotion}
            lightboxOpen={lightboxOpen}
            inViewRef={registerSection('dandelion')}
          />

          {/* 14. Finale / StarrySky (+ FlowerWreath quanh nút ôm) */}
          <Finale
            quality={quality}
            isTouch={isTouch}
            reducedMotion={reducedMotion}
            inViewRef={registerSection('finale')}
          />
        </main>

        {/* Trình xem chung cho toàn bộ ảnh và video */}
        <MediaLightbox
          items={ALL_MEDIA}
          selectedIndex={selectedMediaIndex}
          onClose={() => setSelectedMediaIndex(null)}
          onVideoSoundActive={music.setDucked}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      </LayoutGroup>
    </div>
  );
}
