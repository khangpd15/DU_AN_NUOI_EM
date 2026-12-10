import React, { useEffect, useId, useMemo, useRef } from 'react';

// Góc vàng Phyllotaxis 137.507764° đổi sang radian
const GOLDEN_ANGLE = 137.507764 * (Math.PI / 180);
const MANDALA_COLORS = ['#f48fb1', '#f8bbd0', '#ce93d8', '#fbcfe8', '#fde68a'];

/**
 * PHỤ LỤC A4: Mandala hoa xếp theo góc vàng 137.5° phía sau chữ "Khang ♥ My" ở Hero.
 * - high: Canvas 2D (~120 cánh hoa & trái tim nhỏ, 3 lớp đồng tâm xoay ngược chiều nhau, nở dần từ tâm).
 * - medium: SVG nhẹ (~30 cánh <use> chia 2 lớp xoay ngược chiều bằng CSS transform).
 * - low: Tắt hoàn toàn.
 */
export default function Mandala({
  quality = 'high',
  active = true,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const uid = useId().replace(/:/g, '');

  // Dữ liệu 30 cánh SVG cho tầng medium & low
  const svgPetals = useMemo(() => {
    if (quality === 'high') return { inner: [], outer: [] };
    const inner = [];
    const outer = [];
    for (let i = 1; i <= 30; i += 1) {
      const theta = i * GOLDEN_ANGLE;
      const r = 18 * Math.sqrt(i) + 14;
      const x = 160 + r * Math.cos(theta);
      const y = 160 + r * Math.sin(theta);
      const deg = (theta * 180) / Math.PI + 90;
      const item = {
        i,
        x,
        y,
        deg,
        scale: 0.72 + (i / 30) * 0.48,
        color: MANDALA_COLORS[i % MANDALA_COLORS.length],
      };
      if (i <= 14) inner.push(item);
      else outer.push(item);
    }
    return { inner, outer };
  }, [quality]);

  // Vòng lặp Canvas 2D ~120 phần tử cho tầng high
  useEffect(() => {
    if (quality !== 'high') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const size = 380;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodes = Array.from({ length: 120 }, (_, idx) => {
      const n = idx + 1;
      const baseTheta = n * GOLDEN_ANGLE;
      const radius = 14.2 * Math.sqrt(n) + 10;
      const layer = n < 36 ? 0 : n < 80 ? 1 : 2;
      return {
        n,
        baseTheta,
        radius,
        layer,
        dir: layer % 2 === 0 ? 1 : -1,
        speed: layer === 0 ? 0.16 : layer === 1 ? 0.11 : 0.075,
        size: 4.8 + (n / 120) * 5.6,
        isHeart: n % 5 === 0,
        color: MANDALA_COLORS[n % MANDALA_COLORS.length],
      };
    });

    let rafId = 0;
    let tabHidden = document.hidden;
    const startTime = performance.now();

    const onVis = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !rafId && active) {
        rafId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const drawFrame = (now) => {
      ctx.clearRect(0, 0, size, size);
      const elapsed = (now - startTime) * 0.001;
      const cx = size / 2;
      const cy = size / 2;

      for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        // Hiệu ứng nở dần từ tâm ra ngoài khi mới vào trang
        const bloomDelay = node.n * 0.011;
        const bloomProgress = reducedMotion
          ? 1
          : Math.max(0, Math.min(1, (elapsed - bloomDelay) / 0.75));
        if (bloomProgress <= 0) continue;

        const eased = 1 - Math.pow(1 - bloomProgress, 3);
        const rotOffset = reducedMotion ? 0 : elapsed * node.speed * node.dir;
        const theta = node.baseTheta + rotOffset;
        const r = node.radius * eased;

        const x = cx + r * Math.cos(theta);
        const y = cy + r * Math.sin(theta);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(theta + Math.PI / 2);
        ctx.scale(eased, eased);
        ctx.globalAlpha = 0.82 * eased;
        ctx.fillStyle = node.color;

        const s = node.size;
        ctx.beginPath();
        if (node.isHeart) {
          const hs = s * 0.55;
          ctx.moveTo(0, hs);
          ctx.bezierCurveTo(-hs * 1.5, -hs * 0.2, -hs * 0.75, -hs * 1.4, 0, -hs * 0.5);
          ctx.bezierCurveTo(hs * 0.75, -hs * 1.4, hs * 1.5, -hs * 0.2, 0, hs);
        } else {
          ctx.moveTo(0, -s);
          ctx.bezierCurveTo(s * 0.72, -s * 0.5, s * 0.72, s * 0.5, 0, s);
          ctx.bezierCurveTo(-s * 0.72, s * 0.5, -s * 0.72, -s * 0.5, 0, -s);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const draw = (now) => {
      if (tabHidden || !active) {
        rafId = 0;
        return;
      }
      drawFrame(now);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    if (active) {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [quality, active, reducedMotion]);

  if (quality === 'low' || quality === 'medium') {
    const petalSym = `md-petal-${uid}`;
    const spinActive = !reducedMotion && active && quality !== 'low';
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 opacity-28 sm:h-[360px] sm:w-[360px]"
      >
        <svg viewBox="0 0 320 320" className="h-full w-full overflow-visible">
          <defs>
            <symbol id={petalSym} viewBox="-10 -14 20 28">
              <path
                d="M0 -12 C7 -6, 7 6, 0 12 C-7 6, -7 -6, 0 -12 Z"
                fill="currentColor"
              />
            </symbol>
          </defs>

          <g
            className={spinActive ? 'wreath-spin' : ''}
            style={{ transformOrigin: '160px 160px', animationDuration: '54s' }}
          >
            {svgPetals.inner.map((p) => (
              <use
                key={p.i}
                href={`#${petalSym}`}
                x="-10"
                y="-14"
                width="20"
                height="28"
                style={{ color: p.color }}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(
                  1
                )}) rotate(${p.deg.toFixed(1)}) scale(${p.scale.toFixed(2)})`}
              />
            ))}
          </g>

          <g
            className={spinActive ? 'wreath-spin-reverse' : ''}
            style={{ transformOrigin: '160px 160px', animationDuration: '70s' }}
          >
            {svgPetals.outer.map((p) => (
              <use
                key={p.i}
                href={`#${petalSym}`}
                x="-10"
                y="-14"
                width="20"
                height="28"
                style={{ color: p.color }}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(
                  1
                )}) rotate(${p.deg.toFixed(1)}) scale(${p.scale.toFixed(2)})`}
              />
            ))}
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 opacity-30 sm:h-[380px] sm:w-[380px]"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
