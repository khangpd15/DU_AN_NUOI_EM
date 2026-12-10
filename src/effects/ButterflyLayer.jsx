import React, { useEffect, useMemo, useRef } from 'react';

const BUTTERFLY_PALETTES = [
  { wing: '#f48fb1', inner: '#fce4ec', body: '#883955' },
  { wing: '#ce93d8', inner: '#f3e5f5', body: '#6a3b75' },
  { wing: '#ffcc80', inner: '#fff8e1', body: '#8d5b2b' },
  { wing: '#f8bbd0', inner: '#fff1f5', body: '#9c4163' },
];

function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return uuu * p0 + 3 * uu * t * p1 + 3 * u * tt * p2 + ttt * p3;
}

function randomPoint(w, h, pad = 36) {
  return {
    x: pad + Math.random() * Math.max(40, w - pad * 2),
    y: pad + Math.random() * Math.max(40, h - pad * 2),
  };
}

/**
 * PHỤ LỤC A6: Lớp bướm bay quỹ đạo Bezier tái sử dụng (ButterflyLayer).
 * - SVG 2 cánh vỗ bằng CSS transform, thỉnh thoảng đậu vài giây (vỗ cánh chậm) rồi bay tiếp.
 * - Bay lượn quanh điểm chạm vùng trống gần nhất, hoặc né nhẹ khi người dùng chạm sát bên.
 * - Cập nhật tọa độ trực tiếp qua ref trong rAF, dừng hoàn toàn khi khuất màn hình / mở lightbox.
 */
export default function ButterflyLayer({
  count = 1,
  quality = 'high',
  active = true,
  paused = false,
  reducedMotion = false,
  fleeOnNearTap = false,
  perchTargetsRef = null, // Tùy chọn: mảng tọa độ {x, y} các bông hoa để bướm đậu lên
  className = '',
}) {
  const containerRef = useRef(null);
  const itemRefs = useRef([]);
  const wingRefs = useRef([]);

  const actualCount = useMemo(() => {
    if (quality === 'low' || reducedMotion || count <= 0) return 0;
    if (quality === 'medium') return Math.max(1, Math.ceil(count * 0.5));
    return count;
  }, [count, quality, reducedMotion]);

  useEffect(() => {
    if (actualCount === 0 || !active || paused) return;
    const wrap = containerRef.current;
    if (!wrap) return;

    let w = wrap.clientWidth || 360;
    let h = wrap.clientHeight || 360;

    const onResize = () => {
      if (!wrap) return;
      w = wrap.clientWidth || 360;
      h = wrap.clientHeight || 360;
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Khởi tạo trạng thái từng chú bướm
    const agents = Array.from({ length: actualCount }, (_, i) => {
      const start = randomPoint(w, h);
      const end = randomPoint(w, h);
      return {
        idx: i,
        x: start.x,
        y: start.y,
        angle: 0,
        p0: start,
        p1: randomPoint(w, h),
        p2: randomPoint(w, h),
        p3: end,
        t: Math.random() * 0.5,
        speed: 0.0024 + Math.random() * 0.0016,
        perchUntil: 0,
        isPerched: false,
      };
    });

    const pickNextCurve = (agent, targetPoint = null, fast = false) => {
      const p0 = { x: agent.x, y: agent.y };
      const dest = targetPoint || randomPoint(w, h);
      agent.p0 = p0;
      agent.p1 = {
        x: p0.x + (Math.random() - 0.5) * 180,
        y: p0.y + (Math.random() - 0.5) * 160,
      };
      agent.p2 = {
        x: dest.x + (Math.random() - 0.5) * 160,
        y: dest.y + (Math.random() - 0.5) * 140,
      };
      agent.p3 = dest;
      agent.t = 0;
      agent.speed = fast
        ? 0.0065 + Math.random() * 0.002
        : 0.0022 + Math.random() * 0.0016;
    };

    // Phản hồi khi người dùng chạm vào vùng trống hoặc chạm gần bướm
    const onPointerDown = (e) => {
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      if (
        e.clientY < rect.top ||
        e.clientY > rect.bottom ||
        e.clientX < rect.left ||
        e.clientX > rect.right
      ) {
        return;
      }

      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const isInteractive = Boolean(
        e.target?.closest?.('button, a, [role="button"], [data-no-burst]')
      );

      agents.forEach((ag) => {
        const dist = Math.hypot(ag.x - localX, ag.y - localY);
        if (fleeOnNearTap && dist < 110) {
          // Né nhanh sang hướng ngược lại khi chạm sát
          ag.perchUntil = 0;
          const awayX = Math.max(
            30,
            Math.min(w - 30, ag.x + (ag.x - localX) * 1.8 + (Math.random() - 0.5) * 80)
          );
          const awayY = Math.max(
            30,
            Math.min(h - 30, ag.y + (ag.y - localY) * 1.8 - 40)
          );
          pickNextCurve(ag, { x: awayX, y: awayY }, true);
        } else if (!isInteractive) {
          // Vùng trống: bay lượn nhẹ về quanh điểm vừa chạm
          ag.perchUntil = 0;
          pickNextCurve(
            ag,
            {
              x: Math.max(24, Math.min(w - 24, localX + (Math.random() - 0.5) * 70)),
              y: Math.max(24, Math.min(h - 24, localY + (Math.random() - 0.5) * 70)),
            },
            false
          );
        }
      });
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let tabHidden = document.hidden;
    const onVis = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    const tick = (now) => {
      if (tabHidden) {
        rafId = 0;
        return;
      }

      agents.forEach((ag, idx) => {
        const el = itemRefs.current[idx];
        const wingEl = wingRefs.current[idx];
        if (!el) return;

        if (now < ag.perchUntil) {
          if (!ag.isPerched) {
            ag.isPerched = true;
            wingEl?.classList.add('butterfly-wings-slow');
          }
          return;
        }

        if (ag.isPerched) {
          ag.isPerched = false;
          wingEl?.classList.remove('butterfly-wings-slow');
          pickNextCurve(ag);
        }

        ag.t += ag.speed;
        if (ag.t >= 1) {
          // Thỉnh thoảng đậu nghỉ 2.2 - 3.8 giây (ưu tiên đậu lên bông hoa nếu có perchTargetsRef)
          if (Math.random() < 0.42) {
            ag.perchUntil = now + 2200 + Math.random() * 1600;
          } else {
            const perches = perchTargetsRef?.current;
            const flowerSpot =
              Array.isArray(perches) && perches.length > 0 && Math.random() < 0.55
                ? perches[Math.floor(Math.random() * perches.length)]
                : null;
            pickNextCurve(ag, flowerSpot);
          }
          return;
        }

        const nx = cubicBezier(ag.p0.x, ag.p1.x, ag.p2.x, ag.p3.x, ag.t);
        const ny = cubicBezier(ag.p0.y, ag.p1.y, ag.p2.y, ag.p3.y, ag.t);
        const dx = nx - ag.x;
        const dy = ny - ag.y;

        if (Math.abs(dx) + Math.abs(dy) > 0.05) {
          const targetDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          // Làm mượt góc xoay
          let diff = targetDeg - ag.angle;
          while (diff > 180) diff -= 360;
          while (diff < -180) diff += 360;
          ag.angle += diff * 0.14;
        }

        ag.x = nx;
        ag.y = ny;

        el.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(
          1
        )}px, 0) rotate(${ag.angle.toFixed(1)}deg)`;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [actualCount, active, paused, fleeOnNearTap, perchTargetsRef]);

  if (actualCount === 0) return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${className}`}
    >
      {Array.from({ length: actualCount }, (_, i) => {
        const pal = BUTTERFLY_PALETTES[i % BUTTERFLY_PALETTES.length];
        return (
          <div
            key={i}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            className="absolute top-0 left-0 -ml-3.5 -mt-3.5 h-7 w-7"
            style={{ willChange: active && !paused ? 'transform' : undefined }}
          >
            <svg
              ref={(el) => {
                wingRefs.current[i] = el;
              }}
              viewBox="0 0 32 32"
              className="butterfly-wings h-full w-full overflow-visible drop-shadow-2xs"
            >
              {/* Cánh trái */}
              <path
                d="M16 15 C10 5, 2 7, 4 15 C2 21, 9 25, 16 18 Z"
                fill={pal.wing}
                opacity="0.9"
              />
              <circle cx="9" cy="13" r="2.2" fill={pal.inner} opacity="0.75" />
              {/* Cánh phải */}
              <path
                d="M16 15 C22 5, 30 7, 28 15 C30 21, 23 25, 16 18 Z"
                fill={pal.wing}
                opacity="0.9"
              />
              <circle cx="23" cy="13" r="2.2" fill={pal.inner} opacity="0.75" />
              {/* Thân nhỏ */}
              <rect x="15.1" y="11" width="1.8" height="10" rx="0.9" fill={pal.body} />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
