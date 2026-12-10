import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { RotateCw } from 'lucide-react';
import { CONTENT } from '../config/content';
import { fireWishConfetti } from '../effects/confettiHelper';
import { playChime, playPop } from '../effects/sfx';
import FlowerSVG from './FlowerSVG';
import FlowerWreath from './FlowerWreath';

/**
 * Tính chính xác tuổi hiện tại và số ngày còn lại đến sinh nhật kế tiếp (đúng cả năm nhuận).
 */
function calculateBirthdayStats(isoBirthDate) {
  const [bYear, bMonth, bDay] = isoBirthDate.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let age = today.getFullYear() - bYear;
  const thisYearBday = createSafeDate(today.getFullYear(), bMonth, bDay);
  if (today < thisYearBday) {
    age -= 1;
  }

  let nextBday = thisYearBday;
  if (today > thisYearBday) {
    nextBday = createSafeDate(today.getFullYear() + 1, bMonth, bDay);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysLeft = Math.round((nextBday.getTime() - today.getTime()) / msPerDay);

  return { age, daysLeft };
}

// Xử lý an toàn cho cả trường hợp sinh ngày 29/02 ở năm không nhuận
function createSafeDate(year, month, day) {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const safeDay = month === 2 && day === 29 && !isLeap ? 28 : day;
  return new Date(year, month - 1, safeDay);
}

// SVG Bánh kem nhỏ có ngọn nến lung linh — chạm vào thì nến tắt kèm khói mảnh & confetti
function MiniBirthdayCake({ lit = true, onBlow, label }) {
  return (
    <button
      type="button"
      data-no-burst
      onClick={onBlow}
      aria-label={label}
      className="group relative mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-full border border-rose-200/80 bg-white/85 px-4 py-1.5 text-xs font-medium text-rose-700 shadow-2xs transition-transform active:scale-95"
      style={{ WebkitTapHighlightColor: 'transparent' }}
    >
      <svg viewBox="0 0 48 48" className="h-7 w-7 overflow-visible">
        {/* Đĩa & Thân bánh kem */}
        <rect x="8" y="38" width="32" height="3.5" rx="1.75" fill="#f3c6d3" />
        <rect x="11" y="25" width="26" height="13" rx="4" fill="#fce4ec" stroke="#ec6b8e" strokeWidth="1.5" />
        {/* Lớp kem phủ lượn sóng */}
        <path
          d="M11 29 C15 33, 19 26, 24 30 C29 33, 33 26, 37 29"
          fill="none"
          stroke="#ec5b86"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Thân nến */}
        <rect x="22" y="15" width="4" height="10" rx="1.5" fill="#f48fb1" />
        {/* Ngọn lửa hoặc làn khói nhẹ sau khi ước */}
        {lit ? (
          <path
            d="M24 6 C21 10, 21.5 14, 24 14.5 C26.5 14, 27 10, 24 6 Z"
            fill="#ffb74d"
            className="candle-flame"
          />
        ) : (
          <path
            d="M24 14 C22 11, 26 9, 24 5"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="opacity-70"
          />
        )}
      </svg>
      <span>{lit ? CONTENT.birthdays.cakeHint : 'Đã gửi điều ước ✨'}</span>
    </button>
  );
}

function BirthdayFlipCard({ person, quality = 'high', reducedMotion = false }) {
  const [flipped, setFlipped] = useState(false);
  const [candleLit, setCandleLit] = useState(true);

  const stats = useMemo(
    () => calculateBirthdayStats(person.birthday),
    [person.birthday]
  );

  const handleFlip = () => {
    setFlipped((f) => !f);
    playPop();
  };

  const handleBlowCandle = (e) => {
    e.stopPropagation();
    if (!candleLit) {
      setCandleLit(true);
      return;
    }
    setCandleLit(false);
    playChime();
    const rect = e.currentTarget.getBoundingClientRect();
    const ox = (rect.left + rect.width / 2) / Math.max(1, window.innerWidth);
    const oy = (rect.top + rect.height / 2) / Math.max(1, window.innerHeight);
    fireWishConfetti(ox, oy);
    if (navigator.vibrate) {
      navigator.vibrate(25);
    }
  };

  const glassSurface =
    quality === 'low'
      ? 'bg-white/96 border border-rose-100'
      : 'bg-white/76 backdrop-blur-md border border-white/85';

  return (
    <div className="relative h-[310px] w-full [perspective:1100px] sm:h-[320px]">
      {/* Vòng hoa SVG xoay chậm bao quanh thẻ, nở bung ra khi thẻ lật mặt sau (Phụ lục A5) */}
      {quality !== 'low' && (
        <FlowerWreath
          count={14}
          radius={96}
          size={340}
          speed={42}
          active={flipped}
          reducedMotion={reducedMotion}
          className="absolute top-1/2 left-1/2 -z-10 -translate-x-1/2 -translate-y-1/2"
        />
      )}

      <div
        role="button"
        tabIndex={0}
        data-no-burst
        onClick={handleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFlip();
          }
        }}
        aria-label={`Thẻ sinh nhật ${person.name} – chạm để lật`}
        className="relative h-full w-full cursor-pointer transition-transform duration-700 [transform-style:preserve-3d] focus:outline-none"
        style={{
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* MẶT TRƯỚC: Tên + Ngày sinh + Hoa riêng + Bánh kem ước */}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-between rounded-[30px] p-6 text-center shadow-sm [backface-visibility:hidden] [-webkit-backface-visibility:hidden] ${glassSurface}`}
        >
          <div className="flex w-full items-center justify-between">
            <span className="rounded-full bg-rose-100/80 px-3 py-1 text-[11px] font-semibold text-rose-600">
              Sinh nhật
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-rose-500/80">
              <RotateCw className="h-3.5 w-3.5" />
              Lật thẻ
            </span>
          </div>

          <div className="flex flex-col items-center">
            <FlowerSVG variant={person.flower} size={62} />
            <h3 className="font-display mt-2 text-2xl font-bold text-rose-950 sm:text-3xl">
              {person.name}
            </h3>
            <p className="mt-1 text-sm font-medium tracking-[0.14em] text-rose-600">
              {person.birthdayDisplay}
            </p>
          </div>

          <div>
            <MiniBirthdayCake
              lit={candleLit}
              onBlow={handleBlowCandle}
              label={`Thổi nến sinh nhật ${person.name}`}
            />
            {!candleLit && (
              <p className="mt-1.5 text-[11px] text-rose-600/85">
                {person.wishDone}
              </p>
            )}
          </div>
        </div>

        {/* MẶT SAU: Lời nhắn + Tuổi hiện tại + Đếm ngày tới sinh nhật kế tiếp */}
        <div
          className={`absolute inset-0 flex flex-col items-center justify-between rounded-[30px] p-6 text-center shadow-sm [backface-visibility:hidden] [-webkit-backface-visibility:hidden] ${glassSurface}`}
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className="flex w-full items-center justify-between">
            <span className="rounded-full bg-pink-100/90 px-3 py-1 text-[11px] font-semibold text-rose-700">
              {person.name} · {person.birthdayDisplay}
            </span>
            <FlowerSVG variant={person.flower} size={34} sway={false} />
          </div>

          <p className="font-hand px-2 text-2xl leading-relaxed text-rose-900 sm:text-[26px]">
            “{person.backMessage}”
          </p>

          <div className="grid w-full grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-rose-50/85 py-2.5">
              <span className="font-display block text-xl font-bold text-rose-900 tabular-nums">
                {stats.age}
              </span>
              <span className="text-[11px] text-rose-600/80">Tuổi hiện tại</span>
            </div>
            <div className="rounded-2xl bg-rose-50/85 py-2.5">
              <span className="font-display block text-xl font-bold text-rose-900 tabular-nums">
                {stats.daysLeft === 0 ? 'Hôm nay 🎉' : `${stats.daysLeft} ngày`}
              </span>
              <span className="text-[11px] text-rose-600/80">
                Tới sinh nhật kế tiếp
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Birthdays({
  quality = 'high',
  reducedMotion = false,
  inViewRef,
}) {
  return (
    <section
      id="birthdays"
      ref={(el) => {
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-4xl px-5 py-20 sm:py-28"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.birthdays.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.birthdays.title}
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-xs text-rose-800/75 sm:text-sm">
          {CONTENT.birthdays.subtitle}
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.7 }}
        className="mt-11 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8"
      >
        <BirthdayFlipCard
          person={CONTENT.couple.boy}
          quality={quality}
          reducedMotion={reducedMotion}
        />
        <BirthdayFlipCard
          person={CONTENT.couple.girl}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      </motion.div>
    </section>
  );
}
