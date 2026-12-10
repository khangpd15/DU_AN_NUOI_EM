import React, { useMemo } from 'react';

// Sắc độ nền Aurora đổi dịu nhẹ theo từng section đang xem
const SECTION_TINTS = {
  hero: {
    bg: '#fff8f9',
    b1: 'rgba(248, 187, 208, 0.52)',
    b2: 'rgba(230, 204, 245, 0.42)',
    b3: 'rgba(216, 240, 224, 0.40)',
  },
  counter: {
    bg: '#fff9f6',
    b1: 'rgba(251, 196, 212, 0.46)',
    b2: 'rgba(253, 226, 196, 0.44)',
    b3: 'rgba(225, 211, 248, 0.38)',
  },
  orbit: {
    bg: '#fff7fa',
    b1: 'rgba(248, 190, 214, 0.50)',
    b2: 'rgba(220, 242, 227, 0.42)',
    b3: 'rgba(233, 210, 248, 0.40)',
  },
  timeline: {
    bg: '#fdf9f7',
    b1: 'rgba(214, 238, 223, 0.48)',
    b2: 'rgba(249, 198, 215, 0.42)',
    b3: 'rgba(253, 232, 209, 0.40)',
  },
  gallery: {
    bg: '#fff8fa',
    b1: 'rgba(248, 190, 210, 0.48)',
    b2: 'rgba(232, 213, 248, 0.42)',
    b3: 'rgba(255, 229, 212, 0.44)',
  },
  monthly: {
    bg: '#f8fcf9',
    b1: 'rgba(206, 239, 217, 0.50)',
    b2: 'rgba(250, 200, 218, 0.42)',
    b3: 'rgba(254, 236, 204, 0.42)',
  },
  videos: {
    bg: '#fcf7fa',
    b1: 'rgba(232, 197, 238, 0.46)',
    b2: 'rgba(249, 192, 212, 0.44)',
    b3: 'rgba(213, 235, 226, 0.36)',
  },
  birthdays: {
    bg: '#fff9f5',
    b1: 'rgba(253, 221, 194, 0.48)',
    b2: 'rgba(248, 191, 213, 0.46)',
    b3: 'rgba(214, 240, 225, 0.40)',
  },
  letter: {
    bg: '#fdf7f2',
    b1: 'rgba(250, 212, 194, 0.50)',
    b2: 'rgba(247, 191, 210, 0.44)',
    b3: 'rgba(232, 209, 245, 0.38)',
  },
  dandelion: {
    bg: '#f9eef3',
    b1: 'rgba(246, 193, 212, 0.46)',
    b2: 'rgba(218, 196, 238, 0.44)',
    b3: 'rgba(252, 216, 188, 0.40)',
  },
  finale: {
    bg: '#0f172a',
    b1: 'rgba(88, 70, 148, 0.34)',
    b2: 'rgba(190, 88, 134, 0.24)',
    b3: 'rgba(38, 74, 128, 0.35)',
  },
};

/**
 * Nền Aurora gồm 3 blob radial-gradient mềm trôi chậm bằng CSS transform (không dùng filter blur nặng).
 * Tự dịu sắc ấm hơn một chút sau 19h tối.
 */
export default function AuroraBackground({
  activeSection = 'hero',
  quality = 'high',
  isEvening = false,
}) {
  const palette = useMemo(() => {
    const base = SECTION_TINTS[activeSection] || SECTION_TINTS.hero;
    if (activeSection === 'finale') return base;
    if (!isEvening) return base;
    // Sau 19h: sắc nền kem hồng trầm dịu mắt hơn một chút nhưng vẫn pastel ấm áp
    return {
      ...base,
      bg: '#faf1f4',
    };
  }, [activeSection, isEvening]);

  const animateClass = quality === 'low' ? '' : 'aurora-drift';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-1000"
      style={{ backgroundColor: palette.bg }}
    >
      <div
        className={`absolute -top-1/4 -left-1/4 h-[75vw] w-[75vw] max-h-[640px] max-w-[640px] rounded-full transition-opacity duration-1000 ${animateClass}`}
        style={{
          background: `radial-gradient(circle, ${palette.b1} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
      <div
        className={`absolute top-1/4 -right-1/4 h-[72vw] w-[72vw] max-h-[600px] max-w-[600px] rounded-full transition-opacity duration-1000 ${
          quality === 'low' ? '' : 'aurora-drift-reverse'
        }`}
        style={{
          background: `radial-gradient(circle, ${palette.b2} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
      <div
        className={`absolute -bottom-1/4 left-1/6 h-[78vw] w-[78vw] max-h-[650px] max-w-[650px] rounded-full transition-opacity duration-1000 ${
          quality === 'low' ? '' : 'aurora-drift-slow'
        }`}
        style={{
          background: `radial-gradient(circle, ${palette.b3} 0%, rgba(255,255,255,0) 70%)`,
        }}
      />
    </div>
  );
}
