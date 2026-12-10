import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CONTENT } from '../config/content';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { requestMotionSensorsPermission } from '../effects/GyroParallax';
import { getAudioContext, playChime } from '../effects/sfx';
import FlowerSVG from './FlowerSVG';

const HOLD_DURATION_MS = 1000;

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return CONTENT.intro.greetings.morning;
  if (hour >= 12 && hour < 18) return CONTENT.intro.greetings.afternoon;
  return CONTENT.intro.greetings.evening;
}

/**
 * Màn hình Intro "Chạm giữ để mở":
 * - Giữ khoảng 1 giây để tim hồng đầy dần + vòng tiến độ SVG.
 * - Chạm quá nhanh -> tim rung nhẹ và nhắc "Giữ lâu hơn một chút nhé ♡".
 * - Hỗ trợ nhấn giữ phím Enter / Space cho bàn phím.
 * - Ngay trong sự kiện chạm: kích hoạt nhạc nền, chuông gió và xin quyền Gyro iOS Safari.
 * - Khi đầy: hoa bung nở rồi mở trang chính bằng clip-path hình tròn từ đúng tọa độ chạm.
 */
export default function Intro({
  onStartReveal,
  onOpened,
  onUnlockAudio,
  reducedMotion = false,
}) {
  const [progress, setProgress] = useState(0); // 0 -> 1
  const [isHolding, setIsHolding] = useState(false);
  const [showQuickTapHint, setShowQuickTapHint] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [blooming, setBlooming] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [touchOrigin, setTouchOrigin] = useState({ x: 50, y: 50 }); // % viewport

  const holdStartRef = useRef(0);
  const rafRef = useRef(0);
  const completedRef = useRef(false);
  const sensorAskedRef = useRef(false);
  const buttonRef = useRef(null);

  const greeting = useMemo(() => getTimeGreeting(), []);

  const triggerComplete = useCallback(
    (originPx) => {
      if (completedRef.current) return;
      completedRef.current = true;
      cancelAnimationFrame(rafRef.current);

      setProgress(1);
      setIsHolding(false);
      setBlooming(true);

      if (navigator.vibrate) {
        navigator.vibrate([25, 35, 45]);
      }

      // Bật nhạc nền + tiếng chuông ngay lúc hoàn thành thao tác giữ
      onUnlockAudio?.();
      playChime();

      const cx = originPx?.x ?? window.innerWidth / 2;
      const cy = originPx?.y ?? window.innerHeight / 2;
      const originPct = {
        x: Math.round((cx / Math.max(1, window.innerWidth)) * 100),
        y: Math.round((cy / Math.max(1, window.innerHeight)) * 100),
      };
      setTouchOrigin(originPct);
      emitPetalBurst(cx, cy, 18);

      // Mở clip-path hình tròn từ đúng điểm chạm để lộ trang chính
      setTimeout(
        () => {
          setRevealing(true);
          onStartReveal?.(originPct);
        },
        reducedMotion ? 60 : 340
      );

      setTimeout(
        () => {
          onOpened?.();
        },
        reducedMotion ? 300 : 1180
      );
    },
    [onOpened, onUnlockAudio, reducedMotion]
  );

  const startHold = useCallback(
    (clientX, clientY) => {
      if (completedRef.current) return;

      // Đánh thức AudioContext và xin quyền Gyro iOS NGAY TRONG cử chỉ chạm đầu tiên
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (!sensorAskedRef.current) {
        sensorAskedRef.current = true;
        requestMotionSensorsPermission();
      }

      const px = clientX ?? window.innerWidth / 2;
      const py = clientY ?? window.innerHeight / 2;
      setTouchOrigin({
        x: Math.round((px / Math.max(1, window.innerWidth)) * 100),
        y: Math.round((py / Math.max(1, window.innerHeight)) * 100),
      });

      setIsHolding(true);
      setShowQuickTapHint(false);
      holdStartRef.current = performance.now();

      if (navigator.vibrate) {
        navigator.vibrate(12);
      }

      const tick = (now) => {
        if (completedRef.current) return;
        const elapsed = now - holdStartRef.current;
        const nextP = Math.min(1, elapsed / HOLD_DURATION_MS);
        setProgress(nextP);

        if (nextP >= 1) {
          triggerComplete({ x: px, y: py });
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [triggerComplete]
  );

  const cancelHold = useCallback(() => {
    if (completedRef.current || !isHolding) return;
    cancelAnimationFrame(rafRef.current);
    setIsHolding(false);

    // Nếu thả tay trước khi đầy -> tim rung nhẹ và nhắc giữ lâu hơn
    if (progress < 0.98) {
      setProgress(0);
      setShowQuickTapHint(true);
      setShakeTick((t) => t + 1);
      if (navigator.vibrate) {
        navigator.vibrate(18);
      }
    }
  }, [isHolding, progress]);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Hỗ trợ nhấn giữ phím Enter hoặc Space
  const handleKeyDown = (e) => {
    if (e.repeat) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const rect = buttonRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      startHold(cx, cy);
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      // Đảm bảo bật nhạc ngay trong keyup nếu vừa hoàn thành
      if (completedRef.current) {
        onUnlockAudio?.();
      } else {
        cancelHold();
      }
    }
  };

  const circumference = 2 * Math.PI * 66;
  const dashOffset = circumference * (1 - progress);

  // Clip-path đảo: khi revealing = true, lớp Intro thu về hoặc mở lỗ tròn?
  // Để lỗ tròn mở rộng từ điểm chạm lộ trang chính bên dưới, ta bọc trang chính hoặc dùng mask/clip-path!
  // Cách siêu mượt trên iOS Safari (chỉ GPU): lớp Intro dùng SVG/CSS mask hoặc trang chính đã nằm dưới,
  // ta cho Intro fade + scale nở hoa HOẶC dùng clipPath circle thu từ 150% -> 0% hay trang chính mở circle(0% -> 150%)!
  // Thực hiện đúng yêu cầu: "chuyển cảnh bằng clip-path hình tròn mở rộng từ đúng điểm chạm để lộ trang chính":
  // Ta đặt mask radial / clip-path trực tiếp qua biến CSS lên wrapper trang hoặc dùng SVG mask lỗ tròn mở rộng từ (touchOrigin.x%, touchOrigin.y%)!
  // Hãy thông báo tọa độ điểm chạm và trạng thái reveal lên App hoặc dùng mask lỗ tròn ngay trên Intro để lộ trực tiếp trang chính phía dưới!

  return (
    <div
      data-no-burst
      className="fixed inset-0 z-[70] flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #fff7f9 0%, #fde8ef 52%, #f7dce8 100%)',
        opacity: revealing && reducedMotion ? 0 : 1,
        transition: reducedMotion ? 'opacity 240ms ease' : undefined,
        pointerEvents: completedRef.current ? 'none' : 'auto',
      }}
    >
      {/* Hoa nhỏ trang trí nhẹ hai góc */}
      <FlowerSVG
        variant="sakura"
        size={48}
        className="pointer-events-none absolute top-10 left-7 opacity-75"
      />
      <FlowerSVG
        variant="daffodil"
        size={46}
        bloomDelay={0.15}
        className="pointer-events-none absolute right-8 bottom-12 opacity-75"
      />

      {/* Lời chào thông minh theo khung giờ máy */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="font-hand mb-1.5 text-3xl text-rose-500 sm:text-4xl"
      >
        {greeting}
      </motion.p>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.12 }}
        className="mb-10 max-w-xs text-sm text-rose-900/70 sm:text-base"
      >
        {CONTENT.intro.subtitle}
      </motion.p>

      {/* Nút trái tim lớn chạm giữ */}
      <motion.div
        key={shakeTick}
        animate={
          shakeTick > 0
            ? { x: [0, -8, 8, -5, 5, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.38 }}
        className="relative flex items-center justify-center"
      >
        {/* Vòng sáng nhịp thở quanh tim */}
        <span
          aria-hidden="true"
          className="intro-aura pointer-events-none absolute h-44 w-44 rounded-full bg-rose-300/35"
        />
        <span
          aria-hidden="true"
          className="intro-aura-delayed pointer-events-none absolute h-36 w-36 rounded-full bg-pink-300/35"
        />

        <button
          ref={buttonRef}
          type="button"
          aria-label={CONTENT.intro.holdPrompt}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            startHold(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            if (completedRef.current) {
              onUnlockAudio?.();
            } else {
              cancelHold();
            }
          }}
          onPointerCancel={cancelHold}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          className="relative flex h-40 w-40 cursor-pointer items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          style={{ WebkitTapHighlightColor: 'transparent', touchAction: 'none' }}
        >
          {/* Vòng tiến độ SVG bao quanh trái tim */}
          <svg
            viewBox="0 0 148 148"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="74"
              cy="74"
              r="66"
              fill="none"
              stroke="rgba(236, 107, 142, 0.22)"
              strokeWidth="3.5"
            />
            <circle
              cx="74"
              cy="74"
              r="66"
              fill="none"
              stroke="#ec5b86"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: isHolding ? 'none' : 'stroke-dashoffset 220ms ease' }}
            />
          </svg>

          {/* Trái tim SVG đầy dần màu hồng theo mức giữ */}
          <motion.svg
            viewBox="0 0 100 100"
            animate={
              blooming
                ? { scale: [1, 1.24, 0.9] }
                : isHolding
                  ? { scale: 1.08 }
                  : { scale: [1, 1.055, 1] }
            }
            transition={
              isHolding || blooming
                ? { duration: 0.3 }
                : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            }
            className="h-24 w-24 overflow-visible drop-shadow-sm"
          >
            <defs>
              <clipPath id="intro-heart-clip">
                <path d="M50 86 C50 86 12 62 12 34 C12 20 23 11 35 11 C43 11 48 16 50 21 C52 16 57 11 65 11 C77 11 88 20 88 34 C88 62 50 86 50 86 Z" />
              </clipPath>
              <linearGradient id="intro-heart-grad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#e64978" />
                <stop offset="100%" stopColor="#f89bb8" />
              </linearGradient>
            </defs>

            {/* Nền tim nhạt */}
            <path
              d="M50 86 C50 86 12 62 12 34 C12 20 23 11 35 11 C43 11 48 16 50 21 C52 16 57 11 65 11 C77 11 88 20 88 34 C88 62 50 86 50 86 Z"
              fill="#fbd5e1"
              stroke="#ec6b8e"
              strokeWidth="2.4"
            />

            {/* Mực nước hồng dâng lên khi chạm giữ */}
            <g clipPath="url(#intro-heart-clip)">
              <rect
                x="8"
                y={88 - progress * 80}
                width="84"
                height="84"
                fill="url(#intro-heart-grad)"
              />
            </g>
          </motion.svg>

          {/* Hoa SVG nở bung từ giữa tim khi giữ đầy */}
          {blooming && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <FlowerSVG variant="sakura" size={112} sway={false} />
            </div>
          )}
        </button>
      </motion.div>

      {/* Dòng hướng dẫn chạm giữ */}
      <div className="mt-7 min-h-[52px]">
        <p className="font-display text-lg font-medium tracking-wide text-rose-800">
          {showQuickTapHint ? CONTENT.intro.holdHint : CONTENT.intro.holdPrompt}
        </p>
        <p className="mt-1 text-xs text-rose-700/60">
          {CONTENT.intro.keyboardHint}
        </p>
      </div>
    </div>
  );
}
