import React, { useId, useMemo } from 'react';

const DEFAULT_PALETTE = ['#f8bbd0', '#fce4ec', '#f48fb1', '#fde68a', '#e1bee7'];

/**
 * PHỤ LỤC A5: Vòng hoa SVG xoay chậm tái sử dụng (FlowerWreath).
 * Sử dụng <symbol> + <use> để giảm tối đa số node DOM, chỉ xoay bằng CSS transform.
 */
export default function FlowerWreath({
  count = 12,
  radius = 84,
  size = 210,
  speed = 38,
  palette = DEFAULT_PALETTE,
  active = true,
  reverse = false,
  reducedMotion = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const sakuraId = `wr-sakura-${uid}`;
  const cosmosId = `wr-cosmos-${uid}`;
  const leafId = `wr-leaf-${uid}`;

  const items = useMemo(() => {
    const cx = 110;
    const cy = 110;
    return Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count;
      const x = cx + radius * Math.cos(angle);
      const y = cy + radius * Math.sin(angle);
      const deg = (angle * 180) / Math.PI + 90;
      const color = palette[i % palette.length];
      const isSakura = i % 2 === 0;
      return { i, x, y, deg, color, isSakura };
    });
  }, [count, radius, palette]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none transition-all duration-700 ${
        active ? 'scale-100 opacity-100' : 'scale-75 opacity-0'
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 220 220"
        className={`h-full w-full overflow-visible ${
          !reducedMotion && active
            ? reverse
              ? 'wreath-spin-reverse'
              : 'wreath-spin'
            : ''
        }`}
        style={{
          animationDuration: `${speed}s`,
        }}
      >
        <defs>
          {/* Symbol hoa 5 cánh nhỏ */}
          <symbol id={sakuraId} viewBox="-12 -12 24 24">
            <circle cx="0" cy="-5.5" r="4" fill="currentColor" />
            <circle cx="5.2" cy="-1.7" r="4" fill="currentColor" />
            <circle cx="3.2" cy="4.5" r="4" fill="currentColor" />
            <circle cx="-3.2" cy="4.5" r="4" fill="currentColor" />
            <circle cx="-5.2" cy="-1.7" r="4" fill="currentColor" />
            <circle cx="0" cy="0" r="2.5" fill="#fde68a" />
          </symbol>

          {/* Symbol hoa 6 cánh mảnh */}
          <symbol id={cosmosId} viewBox="-12 -12 24 24">
            <ellipse cx="0" cy="-5.2" rx="2.4" ry="4.8" fill="currentColor" />
            <ellipse cx="0" cy="5.2" rx="2.4" ry="4.8" fill="currentColor" />
            <ellipse
              cx="0"
              cy="-5.2"
              rx="2.4"
              ry="4.8"
              transform="rotate(60)"
              fill="currentColor"
            />
            <ellipse
              cx="0"
              cy="5.2"
              rx="2.4"
              ry="4.8"
              transform="rotate(60)"
              fill="currentColor"
            />
            <ellipse
              cx="0"
              cy="-5.2"
              rx="2.4"
              ry="4.8"
              transform="rotate(120)"
              fill="currentColor"
            />
            <ellipse
              cx="0"
              cy="5.2"
              rx="2.4"
              ry="4.8"
              transform="rotate(120)"
              fill="currentColor"
            />
            <circle cx="0" cy="0" r="2.3" fill="#fbbf24" />
          </symbol>

          {/* Symbol đôi chiếc lá non xen kẽ */}
          <symbol id={leafId} viewBox="-10 -10 20 20">
            <path
              d="M0 0 C-3 -6, -8 -5, -7 0 C-5 3, -2 2, 0 0 Z"
              fill="#a7dbb8"
            />
            <path
              d="M0 0 C3 -6, 8 -5, 7 0 C5 3, 2 2, 0 0 Z"
              fill="#86cfa0"
            />
          </symbol>
        </defs>

        {/* Vòng dây leo mảnh nối các bông hoa */}
        <circle
          cx="110"
          cy="110"
          r={radius}
          fill="none"
          stroke="rgba(167, 219, 184, 0.55)"
          strokeWidth="1.4"
          strokeDasharray="4 5"
        />

        {items.map((it) => (
          <g
            key={it.i}
            transform={`translate(${it.x.toFixed(1)} ${it.y.toFixed(
              1
            )}) rotate(${it.deg.toFixed(1)})`}
            style={{ color: it.color }}
          >
            <use href={`#${leafId}`} x="-9" y="-11" width="18" height="18" />
            <use
              href={`#${it.isSakura ? sakuraId : cosmosId}`}
              x="-10"
              y="-10"
              width="20"
              height="20"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
