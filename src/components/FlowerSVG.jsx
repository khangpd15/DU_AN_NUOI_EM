import React from 'react';
import { motion } from 'motion/react';

/**
 * Hoa trang trí SVG tự vẽ tay:
 * - "sakura" (hoa anh đào 5 cánh khuyết)
 * - "cosmos" (hoa cúc cánh bướm 8 cánh - đại diện Khang)
 * - "daffodil" (hoa thủy tiên 6 cánh đài vàng hồng - đại diện My)
 * - "rose" (hoa hồng nhỏ xoắn dịu)
 */
export default function FlowerSVG({
  variant = 'sakura',
  size = 56,
  className = '',
  sway = true,
  bloomDelay = 0,
}) {
  const renderPetals = () => {
    if (variant === 'daffodil') {
      // Hoa thủy tiên (My - tháng 3)
      return (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="25"
              rx="10.5"
              ry="20"
              transform={`rotate(${deg} 50 50)`}
              fill="#fff8e7"
              stroke="#f3c677"
              strokeWidth="1.5"
            />
          ))}
          <circle
            cx="50"
            cy="50"
            r="13"
            fill="#ffd685"
            stroke="#f0a85a"
            strokeWidth="2"
          />
          <circle cx="50" cy="50" r="6" fill="#f7b267" />
        </g>
      );
    }

    if (variant === 'cosmos') {
      // Hoa cúc cosmos (Khang - tháng 10)
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M50 50 C43 34, 42 15, 50 11 C58 15, 57 34, 50 50 Z"
              transform={`rotate(${deg} 50 50)`}
              fill="#f8bbd0"
              stroke="#ec7ca3"
              strokeWidth="1.4"
            />
          ))}
          <circle cx="50" cy="50" r="9.5" fill="#fbd38d" stroke="#ed8936" strokeWidth="1.4" />
        </g>
      );
    }

    if (variant === 'rose') {
      // Hoa hồng nhỏ pastel
      return (
        <g>
          <circle cx="50" cy="50" r="32" fill="#fbd0de" stroke="#eb7c9f" strokeWidth="1.5" />
          <circle cx="48" cy="48" r="23" fill="#f7a8c2" stroke="#e3648e" strokeWidth="1.4" />
          <path
            d="M36 48 C38 35, 62 35, 62 49 C62 61, 41 62, 41 50 C41 42, 55 41, 55 49"
            fill="none"
            stroke="#fff5f8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      );
    }

    // Mặc định: Hoa anh đào (sakura)
    return (
      <g>
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            d="M50 48 C39 35, 36 16, 46 11 L50 16 L54 11 C64 16, 61 35, 50 48 Z"
            transform={`rotate(${deg} 50 50)`}
            fill="#fce0e8"
            stroke="#f18eb0"
            strokeWidth="1.5"
          />
        ))}
        <circle cx="50" cy="50" r="7" fill="#fde68a" />
        {[0, 72, 144, 216, 288].map((deg) => (
          <circle
            key={`s-${deg}`}
            cx="50"
            cy="37"
            r="1.7"
            transform={`rotate(${deg + 36} 50 50)`}
            fill="#ec6b8e"
          />
        ))}
      </g>
    );
  };

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      initial={{ scale: 0.25, opacity: 0, rotate: -22 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{
        duration: 0.9,
        delay: bloomDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`${sway ? 'flower-sway' : ''} ${className}`}
    >
      {renderPetals()}
    </motion.svg>
  );
}
