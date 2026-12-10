import React, { useMemo } from 'react';

const SECTION_TINTS = {
  hero: {
    bg: '#fff8f9',
    b1: 'rgba(248, 187, 208, 0.48)',
    b2: 'rgba(230, 204, 245, 0.38)',
    b3: 'rgba(216, 240, 224, 0.36)',
  },
  counter: {
    bg: '#fff9f6',
    b1: 'rgba(251, 196, 212, 0.44)',
    b2: 'rgba(253, 226, 196, 0.40)',
    b3: 'rgba(225, 211, 248, 0.35)',
  },
  orbit: {
    bg: '#fff7fa',
    b1: 'rgba(248, 190, 214, 0.46)',
    b2: 'rgba(220, 242, 227, 0.38)',
    b3: 'rgba(233, 210, 248, 0.36)',
  },
  timeline: {
    bg: '#fdf9f7',
    b1: 'rgba(214, 238, 223, 0.44)',
    b2: 'rgba(249, 198, 215, 0.40)',
    b3: 'rgba(253, 232, 209, 0.38)',
  },
  gallery: {
    bg: '#fff8fa',
    b1: 'rgba(248, 190, 210, 0.45)',
    b2: 'rgba(232, 213, 248, 0.38)',
    b3: 'rgba(255, 229, 212, 0.40)',
  },
  monthly: {
    bg: '#f8fcf9',
    b1: 'rgba(206, 239, 217, 0.46)',
    b2: 'rgba(250, 200, 218, 0.38)',
    b3: 'rgba(254, 236, 204, 0.38)',
  },
  videos: {
    bg: '#fcf7fa',
    b1: 'rgba(232, 197, 238, 0.42)',
    b2: 'rgba(249, 192, 212, 0.40)',
    b3: 'rgba(213, 235, 226, 0.34)',
  },
  birthdays: {
    bg: '#fff9f5',
    b1: 'rgba(253, 221, 194, 0.45)',
    b2: 'rgba(248, 191, 213, 0.42)',
    b3: 'rgba(214, 240, 225, 0.38)',
  },
  letter: {
    bg: '#fdf7f2',
    b1: 'rgba(250, 212, 194, 0.46)',
    b2: 'rgba(247, 191, 210, 0.40)',
    b3: 'rgba(232, 209, 245, 0.35)',
  },
  dandelion: {
    bg: '#f9eef3',
    b1: 'rgba(246, 193, 212, 0.44)',
    b2: 'rgba(218, 196, 238, 0.42)',
    b3: 'rgba(252, 216, 188, 0.38)',
  },
  finale: {
    bg: '#0f172a',
    b1: 'rgba(88, 70, 148, 0.32)',
    b2: 'rgba(190, 88, 134, 0.22)',
    b3: 'rgba(38, 74, 128, 0.32)',
  },
};

/**
 * Nền Aurora pastel:
 * - Trên điện thoại (isTouch) hoặc tầng low: gộp 3 quầng sáng vào duy nhất 1 lớp nền tĩnh đa gradient,
 *   giúp tiết kiệm 3 lớp GPU composite khổng lồ khi cuộn mà sắc màu vẫn y hệt!
 * - Trên Desktop: 3 blob trôi chậm bằng transform3d.
 */
export default function AuroraBackground({
  activeSection = 'hero',
  quality = 'high',
  isTouch = false,
  isEvening = false,
}) {
  const palette = useMemo(() => {
    const base = SECTION_TINTS[activeSection] || SECTION_TINTS.hero;
    if (activeSection === 'finale') return base;
    if (!isEvening) return base;
    return {
      ...base,
      bg: '#faf1f4',
    };
  }, [activeSection, isEvening]);

  if (isTouch || quality === 'low') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 transition-colors duration-700"
        style={{
          backgroundColor: palette.bg,
          backgroundImage: `
            radial-gradient(circle at 16% 18%, ${palette.b1} 0%, transparent 56%),
            radial-gradient(circle at 86% 32%, ${palette.b2} 0%, transparent 54%),
            radial-gradient(circle at 28% 84%, ${palette.b3} 0%, transparent 58%)
          `,
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: palette.bg }}
    >
      <div
        className="aurora-drift absolute -top-1/4 -left-1/4 h-[70vw] w-[70vw] max-h-[620px] max-w-[620px] rounded-full"
        style={{
          background: `radial-gradient(circle, ${palette.b1} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
      <div
        className="aurora-drift-reverse absolute top-1/4 -right-1/4 h-[68vw] w-[68vw] max-h-[580px] max-w-[580px] rounded-full"
        style={{
          background: `radial-gradient(circle, ${palette.b2} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
      <div
        className="aurora-drift-slow absolute -bottom-1/4 left-1/6 h-[72vw] w-[72vw] max-h-[620px] max-w-[620px] rounded-full"
        style={{
          background: `radial-gradient(circle, ${palette.b3} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
    </div>
  );
}
