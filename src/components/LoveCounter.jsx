import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { CONTENT } from '../config/content';
import { fireAnniversaryConfetti } from '../effects/confettiHelper';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playHeartbeatSound } from '../effects/sfx';
import { useCountUp } from '../hooks/useCountUp';
import { useInView } from '../hooks/useInView';
import { useLoveTimer } from '../hooks/useLoveTimer';
import HeartbeatLine from './HeartbeatLine';

// Từng chữ số có animation trượt/lật mượt riêng biệt bằng transform + opacity
function AnimatedDigits({ value, pad = 2 }) {
  const str = String(value).padStart(pad, '0');
  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      {Array.from(str).map((digit, idx) => (
        <span
          key={idx}
          className="relative inline-flex h-[1.15em] w-[0.64em] items-center justify-center overflow-hidden"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${idx}-${digit}`}
              initial={{ y: '68%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-68%', opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {digit}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export default function LoveCounter({
  quality = 'high',
  reducedMotion = false,
  introOpened = false,
  inViewRef,
}) {
  const [localRef, isInView] = useInView({ threshold: 0.25, once: false });
  const timer = useLoveTimer();
  const countedDays = useCountUp(timer.days, {
    active: isInView,
    duration: 1450,
    reducedMotion,
  });

  const [fastHeart, setFastHeart] = useState(false);
  const fastTimerRef = useRef(null);
  const confettiFiredRef = useRef(false);

  // Ngay khi đồng hồ chạm mốc 11/12/2026 00:00 (hoặc mở trang sau mốc & cuộn tới) -> bắn pháo hoa 1 lần
  useEffect(() => {
    if (
      timer.isReachedOneYear &&
      introOpened &&
      isInView &&
      !confettiFiredRef.current &&
      !reducedMotion
    ) {
      confettiFiredRef.current = true;
      fireAnniversaryConfetti();
    }
  }, [timer.isReachedOneYear, introOpened, isInView, reducedMotion]);

  useEffect(() => {
    return () => clearTimeout(fastTimerRef.current);
  }, []);

  const handleHeartTap = (e) => {
    clearTimeout(fastTimerRef.current);
    setFastHeart(true);
    playHeartbeatSound();
    if (navigator.vibrate) {
      navigator.vibrate([28, 45, 28, 45, 35]);
    }
    const rect = e.currentTarget.getBoundingClientRect();
    emitPetalBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);

    fastTimerRef.current = setTimeout(() => {
      setFastHeart(false);
    }, 2400);
  };

  // Vòng tiến độ SVG quanh số ngày (X / 365)
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, countedDays / timer.targetDays);
  const strokeDashoffset = circumference * (1 - ratio);

  const glassCardClass =
    quality === 'low'
      ? 'bg-white/95 border border-rose-100'
      : 'bg-white/72 backdrop-blur-md border border-white/80';

  const formatCountdownText = () => {
    const { totalHours, minutes, seconds } = timer.remaining;
    return `${CONTENT.counter.countdownPrefix} ${totalHours} giờ ${minutes} phút ${seconds} giây ${CONTENT.counter.countdownSuffix}`;
  };

  return (
    <section
      id="love-counter"
      ref={(el) => {
        localRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-4xl px-5 py-20 sm:py-28"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.counter.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {timer.isReachedOneYear
            ? CONTENT.counter.titleReached
            : CONTENT.counter.titleBefore}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-rose-900/75 italic sm:text-base">
          “{CONTENT.counter.quote}”
        </p>
      </div>

      {/* Khung chính bộ đếm */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={`mt-10 rounded-[32px] p-6 shadow-sm sm:p-10 ${glassCardClass}`}
      >
        {/* Vòng tròn tiến độ X / 365 ngày */}
        <div className="flex flex-col items-center">
          <div className="relative flex h-48 w-48 items-center justify-center sm:h-52 sm:w-52">
            {/* Hào quang nhịp phát sáng nhẹ mỗi giây */}
            <motion.span
              key={timer.seconds}
              aria-hidden="true"
              initial={{ opacity: 0.45, scale: 0.96 }}
              animate={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-2 rounded-full bg-rose-300/35"
            />

            <svg
              viewBox="0 0 196 196"
              className="h-full w-full -rotate-90 overflow-visible"
            >
              <circle
                cx="98"
                cy="98"
                r={radius}
                fill="none"
                stroke="rgba(236, 107, 142, 0.16)"
                strokeWidth="7"
              />
              <circle
                cx="98"
                cy="98"
                r={radius}
                fill="none"
                stroke="url(#days-ring-grad)"
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
              <defs>
                <linearGradient id="days-ring-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f48fb1" />
                  <stop offset="50%" stopColor="#ec5b86" />
                  <stop offset="100%" stopColor="#ce93d8" />
                </linearGradient>
              </defs>
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-5xl font-bold text-rose-900 tabular-nums sm:text-6xl">
                {countedDays}
              </span>
              <span className="mt-1 text-xs font-medium tracking-widest text-rose-500 uppercase">
                / {timer.targetDays} ngày
              </span>
            </div>
          </div>

          {/* Hàng giờ · phút · giây lật từng chữ số */}
          <div className="mt-6 grid w-full max-w-md grid-cols-3 gap-3 sm:gap-4">
            {[
              { label: 'Giờ', val: timer.hours },
              { label: 'Phút', val: timer.minutes },
              { label: 'Giây', val: timer.seconds },
            ].map((unit) => (
              <div
                key={unit.label}
                className="flex flex-col items-center rounded-2xl border border-rose-100/90 bg-rose-50/55 py-3.5"
              >
                <span className="font-display text-2xl font-semibold text-rose-900 sm:text-3xl">
                  <AnimatedDigits value={unit.val} pad={2} />
                </span>
                <span className="mt-0.5 text-[11px] font-medium tracking-wider text-rose-600/75 uppercase">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          {/* Chế độ đếm ngược trước mốc 11/12/2026 00:00 hoặc huy hiệu tròn 1 năm */}
          <div className="mt-6">
            {!timer.isReachedOneYear ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-gradient-to-r from-rose-50 via-pink-50 to-purple-50 px-4 py-2 text-xs font-medium text-rose-700 shadow-2xs sm:text-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-rose-500" />
                <span>{formatCountdownText()}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-gradient-to-r from-rose-100/80 via-pink-100/80 to-amber-50 px-5 py-2 text-xs font-semibold text-rose-800 shadow-2xs sm:text-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-rose-500" />
                <span>Chúc mừng tròn 1 năm của Khang & My ♡</span>
              </div>
            )}
          </div>

          {/* Đường điện tâm đồ & trái tim tương tác */}
          <HeartbeatLine
            secondTick={timer.seconds}
            fastMode={fastHeart}
            onHeartTap={handleHeartTap}
            hint={CONTENT.counter.heartTapHint}
          />

          {/* Chip cột mốc tổng số tuần, giờ, phút đã bên nhau */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <span className="rounded-full border border-rose-100 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-rose-800">
              🌸 {timer.totalWeeks.toLocaleString('vi-VN')} tuần bên nhau
            </span>
            <span className="rounded-full border border-rose-100 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-rose-800">
              ☀️ {timer.totalHours.toLocaleString('vi-VN')} giờ thương nhớ
            </span>
            <span className="rounded-full border border-rose-100 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-rose-800">
              💗 {timer.totalMinutes.toLocaleString('vi-VN')} phút dịu dàng
            </span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
