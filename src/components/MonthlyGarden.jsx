import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Image as ImageIcon, Sparkles, X } from 'lucide-react';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';
import ButterflyLayer from '../effects/ButterflyLayer';
import { fireWishConfetti } from '../effects/confettiHelper';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playChime } from '../effects/sfx';
import { useInView } from '../hooks/useInView';
import {
  getMonthlyMilestoneMs,
  useAnniversaryReached,
  useLoveTimer,
} from '../hooks/useLoveTimer';
import { useWind } from '../hooks/useWind';

gsap.registerPlugin(ScrollTrigger);

const SPECIES = ['sakura', 'daffodil', 'cosmos', 'rose'];

// Chiều cao thân & độ lệch ngang tự nhiên cho 12 bông hoa trong luống
const STEM_LAYOUT = [
  { h: 128, dx: -6, phase: 0.2 },
  { h: 152, dx: 5, phase: 1.1 },
  { h: 118, dx: -4, phase: 2.3 },
  { h: 144, dx: 7, phase: 0.7 },
  { h: 160, dx: -5, phase: 1.8 },
  { h: 126, dx: 6, phase: 2.9 },
  { h: 148, dx: -7, phase: 0.5 },
  { h: 134, dx: 4, phase: 1.5 },
  { h: 156, dx: -3, phase: 2.6 },
  { h: 124, dx: 6, phase: 0.9 },
  { h: 146, dx: -5, phase: 2.0 },
  { h: 170, dx: 0, phase: 1.3 }, // Bông thứ 12 cao & nổi bật nhất vườn
];

// Vẽ cánh hoa bao quanh tấm ảnh tròn ở nhụy hoa
function GardenFlowerPetals({ species = 'sakura', isTwelfth = false }) {
  if (species === 'daffodil') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <ellipse
            key={d}
            cx="50"
            cy="19"
            rx="12.5"
            ry="21"
            transform={`rotate(${d} 50 50)`}
            fill="#fff8e1"
            stroke="#f2c166"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    );
  }
  if (species === 'cosmos') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
          <path
            key={d}
            d="M50 50 C41 31, 40 10, 50 6 C60 10, 59 31, 50 50 Z"
            transform={`rotate(${d} 50 50)`}
            fill={isTwelfth ? '#f48fb1' : '#f8bbd0'}
            stroke="#e86896"
            strokeWidth="1.4"
          />
        ))}
      </svg>
    );
  }
  if (species === 'rose') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
        {[0, 51, 102, 153, 204, 255, 306].map((d) => (
          <circle
            key={d}
            cx="50"
            cy="24"
            r="17.5"
            transform={`rotate(${d} 50 50)`}
            fill={isTwelfth ? '#f48fb1' : '#fbcfe8'}
            stroke="#ec6b8e"
            strokeWidth="1.4"
          />
        ))}
      </svg>
    );
  }
  // Sakura
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
      {[0, 72, 144, 216, 288].map((d) => (
        <path
          key={d}
          d="M50 48 C36 33, 33 11, 45 6 L50 12 L55 6 C67 11, 64 33, 50 48 Z"
          transform={`rotate(${d} 50 50)`}
          fill="#fce0e8"
          stroke="#f082a8"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

// Nụ hoa khép kín phát sáng nhịp đập dành cho bông thứ 12 trước mốc 11/12/2026 00:00
function GlowingClosedBud() {
  return (
    <div className="hug-btn-breathe relative flex h-18 w-18 items-center justify-center">
      <span
        aria-hidden="true"
        className="intro-aura pointer-events-none absolute inset-0 rounded-full bg-rose-300/45"
      />
      <svg viewBox="0 0 80 80" className="h-16 w-16 overflow-visible drop-shadow-xs">
        {/* Đài lá xanh ôm nụ */}
        <path
          d="M40 66 C27 60, 24 44, 32 32 C35 44, 38 54, 40 66 Z"
          fill="#7bc496"
        />
        <path
          d="M40 66 C53 60, 56 44, 48 32 C45 44, 42 54, 40 66 Z"
          fill="#67b384"
        />
        {/* Búp hoa hồng khép chúm chím */}
        <path
          d="M40 14 C25 26, 24 50, 40 62 C56 50, 55 26, 40 14 Z"
          fill="#f48fb1"
          stroke="#e05282"
          strokeWidth="1.8"
        />
        <path
          d="M40 17 C33 29, 34 48, 40 60"
          fill="none"
          stroke="#ffe4ec"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * PHỤ LỤC A3: MonthlyGarden — "Vườn hoa 12 tháng"
 * - 12 bông hoa = 12 ngày 11 tròn tháng (11/01/2026 .. 11/12/2026), tâm mỗi bông là ảnh tròn 200px.
 * - Thân mọc từ dưới lên bằng scaleY (scrub GSAP), nụ nở thành hoa.
 * - Đung đưa theo gió cuộn (useWind) + bật nảy lò xo khi chạm gần.
 * - Bông thứ 12 đồng bộ trực tiếp với useLoveTimer (Asia/Ho_Chi_Minh):
 *   trước 11/12/2026 00:00 là nụ hoa khép phát sáng "Sắp nở rồi...", đúng mốc thì nở bung to nhất vườn!
 * - Có 3–4 bướm Bezier đậu lên hoa, 2 chú ong bay hình số 8 (tầng high) và phấn hoa vàng lơ lửng.
 */
// Nhãn đếm ngược nhỏ gọn chỉ mount khi người dùng mở thẻ của nụ hoa T12 (tránh re-render cả khu vườn mỗi giây)
function BudCountdownBadge() {
  const timer = useLoveTimer();
  return (
    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-medium text-rose-600">
      <Sparkles className="h-3.5 w-3.5" />
      <span>
        Còn {timer.remaining.totalHours} giờ {timer.remaining.minutes} phút nữa nụ hoa sẽ nở bung
      </span>
    </p>
  );
}

export default function MonthlyGarden({
  quality = 'high',
  isTouch = false,
  isEvening = false,
  reducedMotion = false,
  lightboxOpen = false,
  onSelectPhoto,
  inViewRef,
}) {
  const sectionRef = useRef(null);
  const gardenStageRef = useRef(null);
  const [viewRef, isInView] = useInView({ threshold: 0.12, once: false });
  const [hasGrown, setHasGrown] = useState(false);

  const isReachedOneYear = useAnniversaryReached();
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [celebrateCheer, setCelebrateCheer] = useState(false);

  const stemSwayRefs = useRef([]);
  const stemGrowRefs = useRef([]);
  const bloomHeadRefs = useRef([]);
  const flowerPerchSpotsRef = useRef([]);
  const touchImpulsesRef = useRef(new Array(12).fill(0));
  const beeRefs = useRef([]);
  const beeAvoidRef = useRef([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);

  const prevReachedRef = useRef(isReachedOneYear);
  const initialBurstDoneRef = useRef(false);

  useEffect(() => {
    if (isInView && !hasGrown) {
      setHasGrown(true);
    }
  }, [isInView, hasGrown]);

  // Ghép 12 tháng với 12 ảnh đầu tiên (lặp lại mượt nếu dưới 12 ảnh)
  const flowers = useMemo(() => {
    return CONTENT.monthlyGarden.months.map((m, idx) => {
      const photo = PHOTOS.length > 0 ? PHOTOS[idx % PHOTOS.length] : null;
      const layout = STEM_LAYOUT[idx % STEM_LAYOUT.length];
      const milestoneMs = getMonthlyMilestoneMs(m.month);
      return {
        ...m,
        idx,
        photo,
        species: SPECIES[idx % SPECIES.length],
        stemHeight: layout.h,
        offsetX: layout.dx,
        phase: layout.phase,
        milestoneMs,
      };
    });
  }, []);

  // Khi đồng hồ chạm đúng mốc 11/12/2026 00:00 (hoặc mở trang sau mốc & cuộn tới vườn)
  useEffect(() => {
    const justCrossedLive = !prevReachedRef.current && isReachedOneYear;
    prevReachedRef.current = isReachedOneYear;

    if (
      isReachedOneYear &&
      isInView &&
      (justCrossedLive || !initialBurstDoneRef.current)
    ) {
      initialBurstDoneRef.current = true;
      setCelebrateCheer(true);
      playChime();
      if (!reducedMotion) {
        fireWishConfetti(0.5, 0.55);
      }
      setTimeout(() => setCelebrateCheer(false), 2200);
    }
  }, [isReachedOneYear, isInView, reducedMotion]);

  // Tính tọa độ đầu bông hoa để đàn bướm thỉnh thoảng bay tới đậu lên
  const updatePerchCoordinates = useCallback(() => {
    const stage = gardenStageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    const spots = [];
    bloomHeadRefs.current.forEach((el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      spots.push({
        x: r.left - stageRect.left + r.width / 2,
        y: r.top - stageRect.top + r.height / 2,
      });
    });
    flowerPerchSpotsRef.current = spots;
  }, []);

  useEffect(() => {
    if (!isInView) return;
    updatePerchCoordinates();
    window.addEventListener('resize', updatePerchCoordinates, { passive: true });
    return () => window.removeEventListener('resize', updatePerchCoordinates);
  }, [isInView, updatePerchCoordinates]);

  // Trên Desktop: GSAP scrub mượt; trên Mobile cảm ứng: nở mượt bằng CSS GPU transition khi vào khung hình để không khựng cuộn
  useEffect(() => {
    if (reducedMotion || isTouch || !gardenStageRef.current) return;

    const ctx = gsap.context(() => {
      const stems = stemGrowRefs.current.filter(Boolean);
      const heads = bloomHeadRefs.current.filter(Boolean);

      gsap.fromTo(
        stems,
        { scaleY: 0.08 },
        {
          scaleY: 1,
          stagger: 0.04,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: gardenStageRef.current,
            start: 'top 84%',
            end: 'center 56%',
            scrub: 0.6,
          },
        }
      );

      gsap.fromTo(
        heads,
        { scale: 0.15, rotation: -24, opacity: 0.15 },
        {
          scale: 1,
          rotation: 0,
          opacity: 1,
          stagger: 0.05,
          ease: 'back.out(1.5)',
          scrollTrigger: {
            trigger: gardenStageRef.current,
            start: 'top 78%',
            end: 'center 50%',
            scrub: 0.65,
          },
        }
      );
    }, gardenStageRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Gió đung đưa lệch pha + lò xo bật lại khi chạm gần + 2 chú ong bay hình số 8 (tầng high)
  useWind({
    active: isInView,
    paused: lightboxOpen,
    quality,
    reducedMotion,
    onWindFrame: (wind, t) => {
      const simpleWind = quality === 'medium';

      for (let i = 0; i < 12; i += 1) {
        const el = stemSwayRefs.current[i];
        if (!el) continue;

        const phase = STEM_LAYOUT[i].phase;
        // Lò xo hồi phục khi ngón tay lướt qua
        touchImpulsesRef.current[i] *= 0.9;
        if (Math.abs(touchImpulsesRef.current[i]) < 0.05) {
          touchImpulsesRef.current[i] = 0;
        }

        const localWave = simpleWind
          ? Math.sin(t * 1.4 + phase) * 2.2
          : Math.sin(t * 1.65 + phase) * 3.2 + Math.cos(t * 0.9 + phase) * 1.4;

        const deg = Math.max(
          -18,
          Math.min(18, localWave + wind.angle * 0.65 + touchImpulsesRef.current[i])
        );

        el.style.transform = `rotate(${deg.toFixed(2)}deg)`;
      }

      // Chuyển động hình số 8 (lemniscate) cho 2 chú ong nhỏ ở tầng high
      if (quality === 'high' && gardenStageRef.current) {
        const w = gardenStageRef.current.clientWidth || 360;
        const h = gardenStageRef.current.clientHeight || 420;

        [0, 1].forEach((bIdx) => {
          const beeEl = beeRefs.current[bIdx];
          if (!beeEl) return;

          const avoid = beeAvoidRef.current[bIdx];
          avoid.x *= 0.93;
          avoid.y *= 0.93;

          const bt = t * (bIdx === 0 ? 1.15 : 0.92) + bIdx * 2.4;
          const cx = w * (bIdx === 0 ? 0.32 : 0.68);
          const cy = h * (bIdx === 0 ? 0.36 : 0.52);
          const rx = Math.min(95, w * 0.22);
          const ry = 42;

          // Đường cong số 8: x = rx * sin(bt), y = ry * sin(bt) * cos(bt)
          const bx = cx + rx * Math.sin(bt) + avoid.x;
          const by = cy + ry * Math.sin(bt) * Math.cos(bt) + avoid.y;
          const vx = Math.cos(bt);

          beeEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(
            1
          )}px, 0) scaleX(${vx >= 0 ? 1 : -1})`;
        });
      }
    },
  });

  // Nghiêng thân hoa và làm ong né nhẹ khi ngón tay/chuột chạm gần
  const handleGardenPointerMove = (e) => {
    if (quality === 'low' || reducedMotion) return;
    const px = e.clientX;
    const py = e.clientY;

    bloomHeadRefs.current.forEach((headEl, idx) => {
      if (!headEl) return;
      const r = headEl.getBoundingClientRect();
      const hx = r.left + r.width / 2;
      const hy = r.top + r.height / 2;
      const dist = Math.hypot(px - hx, py - hy);
      if (dist < 95) {
        const push = ((hx - px) / 95) * 12;
        touchImpulsesRef.current[idx] = push;
      }
    });

    if (quality === 'high' && gardenStageRef.current) {
      const sRect = gardenStageRef.current.getBoundingClientRect();
      const lx = px - sRect.left;
      const ly = py - sRect.top;
      [0, 1].forEach((bIdx) => {
        const beeEl = beeRefs.current[bIdx];
        if (!beeEl) return;
        const br = beeEl.getBoundingClientRect();
        const bx = br.left - sRect.left;
        const by = br.top - sRect.top;
        if (Math.hypot(bx - lx, by - ly) < 90) {
          beeAvoidRef.current[bIdx] = {
            x: (bx - lx) * 0.9,
            y: (by - ly) * 0.9 - 25,
          };
        }
      });
    }
  };

  // Parallax nhẹ cho 3 lớp đồi cỏ SVG phía sau
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const hillBackY = useTransform(
    scrollYProgress,
    [0, 1],
    quality === 'low' || reducedMotion ? ['0px', '0px'] : ['-10px', '18px']
  );
  const hillMidY = useTransform(
    scrollYProgress,
    [0, 1],
    quality === 'low' || reducedMotion ? ['0px', '0px'] : ['6px', '-12px']
  );

  const handleSelectFlower = (e, flower) => {
    e.stopPropagation();
    setSelectedMonth((curr) => (curr?.month === flower.month ? null : flower));
    playChime();
    const rect = e.currentTarget.getBoundingClientRect();
    emitPetalBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 7);
  };

  const skyGradient = isEvening
    ? 'linear-gradient(180deg, #f7e3ec 0%, #fbeee8 52%, #e4f3e8 100%)'
    : 'linear-gradient(180deg, #fdf0f5 0%, #fff7ef 52%, #e6f6ea 100%)';

  const activeFlower = selectedMonth;
  const isActiveTwelfthBud =
    activeFlower?.month === 12 && !isReachedOneYear;

  return (
    <section
      id="monthly-garden"
      ref={(el) => {
        sectionRef.current = el;
        viewRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      onClick={() => setSelectedMonth(null)}
      onPointerMove={handleGardenPointerMove}
      className="relative mx-auto my-8 max-w-5xl px-3 py-12 sm:px-6 sm:py-20"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.monthlyGarden.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.monthlyGarden.title}
        </h2>
        <p className="mx-auto mt-2.5 max-w-lg text-xs text-rose-800/75 sm:text-sm">
          {CONTENT.monthlyGarden.subtitle}
        </p>
      </div>

      {/* KHUNG CẢNH KHU VƯỜN: Bầu trời pastel, mây trôi, 3 tầng đồi cỏ & 12 bông hoa */}
      <div
        ref={gardenStageRef}
        className="relative mt-10 overflow-hidden rounded-[36px] border border-white/85 pt-12 pb-10 shadow-md sm:pt-16 sm:pb-14"
        style={{ background: skyGradient }}
      >
        {/* 2-3 Đám mây SVG trôi chậm bằng CSS transform */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-4 overflow-hidden opacity-75"
        >
          <svg
            viewBox="0 0 120 44"
            className={`h-10 w-28 fill-white/85 ${
              quality === 'low' || reducedMotion ? '' : 'garden-cloud-slow'
            }`}
          >
            <circle cx="34" cy="26" r="14" />
            <circle cx="54" cy="20" r="17" />
            <circle cx="76" cy="25" r="13" />
            <rect x="30" y="24" width="50" height="16" rx="8" />
          </svg>
          <svg
            viewBox="0 0 120 44"
            className={`ml-auto mr-10 -mt-4 h-9 w-24 fill-white/75 ${
              quality === 'low' || reducedMotion ? '' : 'garden-cloud-reverse'
            }`}
          >
            <circle cx="34" cy="26" r="13" />
            <circle cx="55" cy="21" r="16" />
            <circle cx="75" cy="26" r="12" />
            <rect x="30" y="24" width="48" height="15" rx="7.5" />
          </svg>
        </div>

        {/* Phấn hoa vàng lấp lánh bay lơ lửng (chỉ bật ở medium/high) */}
        {quality !== 'low' && !reducedMotion && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {[12, 26, 41, 58, 73, 86].map((leftPct, idx) => (
              <span
                key={leftPct}
                className="pollen-float absolute h-1.5 w-1.5 rounded-full bg-amber-300/80"
                style={{
                  left: `${leftPct}%`,
                  top: `${24 + (idx % 3) * 20}%`,
                  animationDelay: `${idx * 0.7}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Sinh vật trong vườn: 3-4 bướm Bezier (high: 4, medium: 2) + 2 chú ong số 8 (high) */}
        <ButterflyLayer
          count={quality === 'high' ? 4 : quality === 'medium' ? 2 : 0}
          quality={quality}
          active={isInView}
          paused={lightboxOpen}
          reducedMotion={reducedMotion}
          fleeOnNearTap
          perchTargetsRef={flowerPerchSpotsRef}
        />

        {quality === 'high' && !reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {[0, 1].map((bIdx) => (
              <div
                key={bIdx}
                ref={(el) => {
                  beeRefs.current[bIdx] = el;
                }}
                className="absolute top-0 left-0 -ml-2.5 -mt-2.5 h-5 w-5"
                style={{ willChange: isInView && !lightboxOpen ? 'transform' : undefined }}
              >
                <svg viewBox="0 0 24 24" className="h-full w-full overflow-visible">
                  <ellipse
                    cx="11"
                    cy="8"
                    rx="4"
                    ry="2.6"
                    fill="#ffffff"
                    opacity="0.85"
                    className="bee-wing"
                  />
                  <ellipse cx="12" cy="13" rx="5.5" ry="4" fill="#fbbf24" />
                  <path
                    d="M10 9.5 L10 16.5 M13.5 9.5 L13.5 16.5"
                    stroke="#451a03"
                    strokeWidth="1.6"
                  />
                </svg>
              </div>
            ))}
          </div>
        )}

        {/* 3 Lớp đồi cỏ SVG phía dưới có parallax nhẹ */}
        <motion.svg
          style={{ y: hillBackY }}
          viewBox="0 0 800 180"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-16 h-40 w-full"
        >
          <path
            d="M0 78 Q210 12 430 68 T800 54 L800 180 L0 180 Z"
            fill="#d4eedb"
          />
        </motion.svg>

        <motion.svg
          style={{ y: hillMidY }}
          viewBox="0 0 800 170"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 h-36 w-full"
        >
          <path
            d="M0 64 Q260 112 520 48 T800 72 L800 170 L0 170 Z"
            fill="#bfe6ca"
          />
        </motion.svg>

        <svg
          viewBox="0 0 800 120"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full"
        >
          <path
            d="M0 44 Q190 12 410 42 T800 32 L800 120 L0 120 Z"
            fill="#a7dbb8"
          />
        </svg>

        {/* LUỐNG 12 BÔNG HOA: Mobile 3 cột x 4 hàng, Desktop 4 cột x 3 hàng */}
        <div className="relative z-10 mx-auto grid max-w-3xl grid-cols-3 gap-x-2 gap-y-8 px-3 sm:px-8 md:grid-cols-4 md:gap-x-6 md:gap-y-10">
          {flowers.map((flower, i) => {
            const isTwelfth = flower.month === 12;
            const isPendingBud = isTwelfth && !isReachedOneYear;
            const isSelected = selectedMonth?.month === flower.month;
            const mobileBloomStyle = isTouch && !reducedMotion
              ? {
                  transform: hasGrown ? 'scale(1)' : 'scale(0.2)',
                  opacity: hasGrown ? 1 : 0,
                  transition: `transform 680ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 38}ms, opacity 520ms ease ${i * 38}ms`,
                }
              : undefined;
            const mobileStemStyle = isTouch && !reducedMotion
              ? {
                  height: `${flower.stemHeight * 0.68}px`,
                  transform: hasGrown ? 'scaleY(1)' : 'scaleY(0.1)',
                  transition: `transform 650ms cubic-bezier(0.22, 1, 0.36, 1) ${i * 32}ms`,
                }
              : { height: `${flower.stemHeight * 0.68}px` };

            return (
              <div
                key={flower.month}
                className="flex flex-col items-center justify-end"
                style={{
                  transform: `translate3d(${flower.offsetX}px, 0, 0)`,
                }}
              >
                {/* Khối đung đưa theo gió tính từ gốc thân hoa */}
                <div
                  ref={(el) => {
                    stemSwayRefs.current[i] = el;
                  }}
                  className={`relative flex flex-col items-center origin-bottom ${
                    celebrateCheer && !isTwelfth ? 'flower-cheer-wiggle' : ''
                  }`}
                  style={{
                    willChange:
                      isInView && quality !== 'low' ? 'transform' : undefined,
                  }}
                >
                  {/* ĐẦU BÔNG HOA (hoặc NỤ HOA KHÉP cho T12 trước mốc 11/12/2026 00:00) */}
                  <button
                    ref={(el) => {
                      bloomHeadRefs.current[i] = el;
                    }}
                    type="button"
                    data-no-burst
                    data-cursor="photo"
                    onClick={(e) => handleSelectFlower(e, flower)}
                    aria-label={`Tháng thứ ${flower.month} - ${flower.date}`}
                    className={`group relative z-10 -mb-2 flex cursor-pointer items-center justify-center rounded-full transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                      isSelected
                        ? 'scale-115'
                        : isTwelfth && isReachedOneYear
                          ? 'scale-115 hover:scale-120'
                          : 'hover:scale-108'
                    }`}
                    style={{
                      width: isTwelfth && isReachedOneYear ? 92 : 80,
                      height: isTwelfth && isReachedOneYear ? 92 : 80,
                      WebkitTapHighlightColor: 'transparent',
                      ...mobileBloomStyle,
                    }}
                  >
                    {isPendingBud ? (
                      <GlowingClosedBud />
                    ) : (
                      <>
                        <GardenFlowerPetals
                          species={flower.species}
                          isTwelfth={isTwelfth}
                        />
                        {/* Tâm hoa: Tấm ảnh tròn 200px siêu nhẹ */}
                        <span className="absolute h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-rose-100 shadow-xs sm:h-11 sm:w-11">
                          {flower.photo ? (
                            <img
                              src={flower.photo.thumbSrc || flower.photo.src}
                              alt={flower.photo.caption}
                              width="44"
                              height="44"
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-rose-500">
                              T{flower.month}
                            </span>
                          )}
                        </span>
                      </>
                    )}
                  </button>

                  {/* THÂN HOA mọc từ dưới lên bằng scaleY (không animate height) */}
                  <div
                    ref={(el) => {
                      stemGrowRefs.current[i] = el;
                    }}
                    aria-hidden="true"
                    className="relative w-1.5 origin-bottom rounded-full bg-gradient-to-t from-[#5da87b] to-[#82c99b]"
                    style={mobileStemStyle}
                  >
                    {/* Hai chiếc lá non hai bên thân */}
                    <span className="absolute top-1/2 -left-3.5 h-2.5 w-4 -rotate-25 rounded-full bg-[#73bb8f]" />
                    <span className="absolute top-1/3 -right-3.5 h-2.5 w-4 rotate-25 rounded-full bg-[#7ec498]" />
                  </div>
                </div>

                {/* Cỏ nhỏ đung đưa lệch pha dưới gốc + Nhãn T1 ... T12 */}
                <div className="mt-1 flex flex-col items-center">
                  <svg
                    viewBox="0 0 36 14"
                    aria-hidden="true"
                    className={`-mt-2 h-3.5 w-8 overflow-visible ${
                      quality === 'low' || reducedMotion ? '' : 'grass-blade-sway'
                    }`}
                    style={{ animationDelay: `${(i * 0.35).toFixed(2)}s` }}
                  >
                    <path
                      d="M8 14 Q6 5 3 2 M18 14 Q18 4 20 1 M28 14 Q30 6 33 3"
                      fill="none"
                      stroke="#5aa477"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>

                  <span
                    className={`mt-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-2xs ${
                      isTwelfth
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/85 text-rose-800'
                    }`}
                  >
                    T{flower.month}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* THẺ KÍNH NHỎ HIỆN LÊN KHI CHẠM VÀO MỘT BÔNG HOA */}
        <AnimatePresence>
          {activeFlower && (
            <motion.div
              key={activeFlower.month}
              data-no-burst
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className={`relative z-30 mx-auto mt-8 max-w-sm rounded-3xl p-5 text-center shadow-lg ${
                quality === 'low'
                  ? 'border border-rose-200 bg-white'
                  : 'border border-white/90 bg-white/84 backdrop-blur-md'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedMonth(null)}
                aria-label="Đóng thẻ hoa"
                className="absolute top-3 right-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-rose-100/70 text-rose-600 hover:bg-rose-100"
              >
                <X className="h-4 w-4" />
              </button>

              <p className="text-xs font-semibold tracking-wider text-rose-500 uppercase">
                Tháng thứ {activeFlower.month} · {activeFlower.date}
              </p>

              <p className="font-hand mt-2 text-2xl leading-snug text-rose-900">
                {isActiveTwelfthBud
                  ? CONTENT.monthlyGarden.budPendingText
                  : `“${activeFlower.note}”`}
              </p>

              {isActiveTwelfthBud ? (
                <BudCountdownBadge />
              ) : (
                activeFlower.photo && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPhoto?.(activeFlower.photo);
                    }}
                    className="mt-3.5 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-600 active:scale-95"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{CONTENT.monthlyGarden.viewPhotoButton}</span>
                  </button>
                )
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
