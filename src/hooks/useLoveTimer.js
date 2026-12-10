import { useEffect, useState } from 'react';
import { CONTENT } from '../config/content';

// Toàn bộ mốc thời gian khóa cứng theo múi giờ Việt Nam Asia/Ho_Chi_Minh (+07:00)
export const START_MS = new Date(CONTENT.dates.startISO).getTime();
export const ANNIVERSARY_MS = new Date(CONTENT.dates.anniversaryISO).getTime();
const TARGET_DAYS = CONTENT.dates.targetDays || 365;

/**
 * Tạo mốc ISO chuẩn múi giờ Asia/Ho_Chi_Minh (+07:00) cho ngày 11 mỗi tháng (T1..T12 năm 2026).
 */
export function getMonthlyMilestoneMs(month1To12) {
  const mm = String(month1To12).padStart(2, '0');
  return new Date(`2026-${mm}-11T00:00:00+07:00`).getTime();
}

/**
 * Hàm dùng chung duy nhất giữa LoveCounter và MonthlyGarden để kiểm tra mốc 1 năm
 * và các mốc tròn tháng theo đúng múi giờ Asia/Ho_Chi_Minh.
 */
export function computeTimerState(nowMs = Date.now()) {
  const diff = Math.max(0, nowMs - START_MS);
  const totalSeconds = Math.floor(diff / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const totalWeeks = Math.floor(days / 7);

  const hours = totalHours % 24;
  const minutes = totalMinutes % 60;
  const seconds = totalSeconds % 60;

  const remainingMs = Math.max(0, ANNIVERSARY_MS - nowMs);
  const isReachedOneYear = nowMs >= ANNIVERSARY_MS;

  const remTotalMinutes = Math.ceil(remainingMs / 60000);
  const remDays = Math.floor(remTotalMinutes / (60 * 24));
  const remHours = Math.floor((remTotalMinutes % (60 * 24)) / 60);
  const remMinutes = remTotalMinutes % 60;
  const remSeconds = Math.floor((remainingMs % 60000) / 1000);

  const progressRatio = Math.min(1, Math.max(0, days / TARGET_DAYS));

  return {
    nowMs,
    days,
    hours,
    minutes,
    seconds,
    totalWeeks,
    totalHours,
    totalMinutes,
    totalSeconds,
    progressRatio,
    targetDays: TARGET_DAYS,
    isReachedOneYear,
    remaining: {
      totalHours: Math.floor(remainingMs / 3600000),
      days: remDays,
      hours: remHours,
      minutes: remMinutes,
      seconds: remSeconds,
    },
  };
}

export function useLoveTimer() {
  const [timer, setTimer] = useState(() => computeTimerState(Date.now()));

  useEffect(() => {
    const tick = () => setTimer(computeTimerState(Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return timer;
}

/**
 * Hook siêu nhẹ cho MonthlyGarden: KHÔNG gây re-render mỗi giây,
 * chỉ đổi state đúng 1 lần duy nhất khi đồng hồ chạm mốc 11/12/2026 00:00 (+07:00).
 */
export function useAnniversaryReached() {
  const [reached, setReached] = useState(() => Date.now() >= ANNIVERSARY_MS);

  useEffect(() => {
    if (reached) return;
    const id = setInterval(() => {
      if (Date.now() >= ANNIVERSARY_MS) {
        setReached(true);
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [reached]);

  return reached;
}
