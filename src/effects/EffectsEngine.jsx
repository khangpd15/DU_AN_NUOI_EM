import React, { useEffect, useRef } from 'react';
import { getScrollState } from '../hooks/useLenis';

// ============================================================================
// EFFECTS ENGINE: DUY NHẤT 1 CANVAS 2D & 1 VÒNG LẶP rAF DÙNG CHUNG TOÀN TRANG
// Quản lý: (a) cánh hoa rơi 3D giả + gió theo vận tốc cuộn,
//          (b) đom đóm/bokeh nhấp nháy,
//          (c) trái tim nhỏ bay lên chậm,
//          (d) burst cánh hoa/tim khi chạm & bão hoa khi lắc điện thoại.
// ============================================================================

const engineBus = {
  burstQueue: [],
  stormActiveUntil: 0,
  sparkleQueue: [],
};

export function emitPetalBurst(x, y, count = 8) {
  engineBus.burstQueue.push({ x, y, count });
}

export function emitCursorSparkle(x, y) {
  if (engineBus.sparkleQueue.length < 24) {
    engineBus.sparkleQueue.push({ x, y });
  }
}

export function emitPetalStorm(durationMs = 2800) {
  engineBus.stormActiveUntil = performance.now() + durationMs;
}

const PETAL_COLORS = [
  '#f8b4c8',
  '#fbd0de',
  '#f497b6',
  '#ffe3ec',
  '#e9b8f5',
];

const SECTION_PROFILES = {
  hero: { petals: 0.9, fireflies: 0.2, hearts: 0.2 },
  counter: { petals: 0.55, fireflies: 0.35, hearts: 0.4 },
  orbit: { petals: 0.25, fireflies: 0.2, hearts: 0.15 }, // Giữ tổng phần tử động <= ~40 (A10)
  timeline: { petals: 0.5, fireflies: 0.4, hearts: 0.3 },
  gallery: { petals: 0.45, fireflies: 0.35, hearts: 0.3 },
  monthly: { petals: 0.25, fireflies: 0.3, hearts: 0.15 }, // Nhường ngân sách GPU cho 12 hoa & bướm
  videos: { petals: 0.25, fireflies: 0.25, hearts: 0.15 },
  birthdays: { petals: 0.45, fireflies: 0.4, hearts: 0.35 },
  letter: { petals: 0.3, fireflies: 0.95, hearts: 0.3 },
  dandelion: { petals: 0.2, fireflies: 0.55, hearts: 0.2 },
  finale: { petals: 0.4, fireflies: 0.85, hearts: 0.7 },
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function createAmbientParticle(kind, w, h, initialRandomY = false) {
  if (kind === 'firefly') {
    return {
      kind: 'firefly',
      x: Math.random() * w,
      y: Math.random() * h,
      vx: randomBetween(-0.22, 0.22),
      vy: randomBetween(-0.28, -0.05),
      size: randomBetween(2.2, 4.8),
      phase: Math.random() * Math.PI * 2,
      speed: randomBetween(0.018, 0.042),
      color: Math.random() > 0.35 ? '255, 226, 168' : '255, 192, 218',
    };
  }

  if (kind === 'heart') {
    return {
      kind: 'heart',
      x: Math.random() * w,
      y: initialRandomY ? Math.random() * h : h + randomBetween(10, 80),
      vx: randomBetween(-0.2, 0.2),
      vy: randomBetween(-0.55, -0.25),
      size: randomBetween(5, 8.5),
      phase: Math.random() * Math.PI * 2,
      alpha: randomBetween(0.28, 0.58),
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    };
  }

  // Mặc định: cánh hoa anh đào rơi
  return {
    kind: 'petal',
    x: Math.random() * w,
    y: initialRandomY ? Math.random() * h : randomBetween(-90, -12),
    vx: randomBetween(-0.35, 0.55),
    vy: randomBetween(0.65, 1.45),
    size: randomBetween(6.5, 12.5),
    rot: Math.random() * Math.PI * 2,
    rotSpeed: randomBetween(-0.024, 0.024),
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: randomBetween(0.022, 0.052),
    alpha: randomBetween(0.55, 0.88),
    color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
  };
}

function drawPetal(ctx, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.85, -size * 0.75, size * 0.9, size * 0.45, 0, size);
  ctx.bezierCurveTo(-size * 0.9, size * 0.45, -size * 0.85, -size * 0.75, 0, -size);
  ctx.closePath();
  ctx.fill();
}

function drawMiniHeart(ctx, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size * 0.55;
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.8, -s * 1.5, 0, -s * 0.55);
  ctx.bezierCurveTo(s * 0.8, -s * 1.5, s * 1.6, -s * 0.2, 0, s * 0.9);
  ctx.closePath();
  ctx.fill();
}

export default function EffectsEngine({
  quality = 'high',
  activeSection = 'hero',
  paused = false,
  reducedMotion = false,
}) {
  const canvasRef = useRef(null);
  const sectionRef = useRef(activeSection);
  sectionRef.current = activeSection;

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    // Giới hạn DPR: tối đa 2 (tầng low: 1) để tiết kiệm fill-rate trên iPhone Retina
    const maxDpr = quality === 'low' ? 1 : 2;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    // Tính số lượng hạt nền theo tầng chất lượng
    const maxPetals = quality === 'high' ? 24 : quality === 'medium' ? 12 : 10;
    const maxFireflies = quality === 'high' ? 16 : quality === 'medium' ? 8 : 0;
    const maxHearts = quality === 'high' ? 8 : quality === 'medium' ? 4 : 0;

    const petals = Array.from({ length: maxPetals }, () =>
      createAmbientParticle('petal', width, height, true)
    );
    const fireflies = Array.from({ length: maxFireflies }, () =>
      createAmbientParticle('firefly', width, height, true)
    );
    const hearts = Array.from({ length: maxHearts }, () =>
      createAmbientParticle('heart', width, height, true)
    );

    const transients = []; // Hạt burst khi chạm, sparkle chuột, hoặc bão hoa

    let rafId = 0;
    let tabHidden = document.hidden;

    const onVisibility = () => {
      tabHidden = document.hidden;
      if (!tabHidden && !rafId) {
        rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let smoothWind = 0;

    const loop = (now) => {
      if (tabHidden) {
        rafId = 0;
        return;
      }

      // Khi MediaLightbox mở -> tạm dừng vẽ hạt để dành toàn bộ GPU cho video/ảnh
      if (pausedRef.current) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const profile =
        SECTION_PROFILES[sectionRef.current] || SECTION_PROFILES.hero;
      const scrollVelocity = getScrollState().velocity || 0;
      smoothWind += (scrollVelocity * 0.14 - smoothWind) * 0.08;
      const windX = Math.max(-3.5, Math.min(3.5, smoothWind));

      // 1. Nạp hạt từ hàng đợi chạm nở hoa (TapBurst / Intro / Finale)
      while (engineBus.burstQueue.length > 0) {
        const { x, y, count } = engineBus.burstQueue.shift();
        const actualCount = quality === 'low' ? Math.min(5, count) : count;
        for (let i = 0; i < actualCount; i += 1) {
          const angle = (Math.PI * 2 * i) / actualCount + randomBetween(-0.25, 0.25);
          const speed = randomBetween(1.4, 3.8);
          transients.push({
            kind: i % 2 === 0 ? 'burst-petal' : 'burst-heart',
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            size: randomBetween(5.5, 9.5),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: randomBetween(-0.08, 0.08),
            life: 1,
            decay: randomBetween(0.016, 0.026),
            color: PETAL_COLORS[i % PETAL_COLORS.length],
          });
        }
      }

      // 2. Nạp vệt sparkle con trỏ (chỉ desktop)
      while (engineBus.sparkleQueue.length > 0) {
        const { x, y } = engineBus.sparkleQueue.shift();
        if (quality !== 'low' && transients.length < 110) {
          transients.push({
            kind: 'sparkle',
            x: x + randomBetween(-4, 4),
            y: y + randomBetween(-4, 4),
            vx: randomBetween(-0.35, 0.35),
            vy: randomBetween(-0.5, 0.25),
            size: randomBetween(2, 3.8),
            life: 1,
            decay: 0.042,
            color: '#f48fb1',
          });
        }
      }

      // 3. Easter egg lắc điện thoại -> bão cánh hoa bay ngang màn hình
      if (now < engineBus.stormActiveUntil && transients.length < 130) {
        const spawnPerFrame = quality === 'low' ? 1 : 3;
        for (let s = 0; s < spawnPerFrame; s += 1) {
          transients.push({
            kind: 'burst-petal',
            x: -16,
            y: Math.random() * height,
            vx: randomBetween(4.5, 8.8),
            vy: randomBetween(-1.1, 1.8),
            size: randomBetween(7, 12.5),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: randomBetween(-0.1, 0.1),
            life: 1,
            decay: 0.0075,
            color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
          });
        }
      }

      // 4. Vẽ cánh hoa rơi nền (số lượng hoạt động tỷ lệ theo section)
      const activePetalCount =
        quality === 'low'
          ? Math.min(12, petals.length)
          : Math.max(4, Math.round(petals.length * profile.petals));

      for (let i = 0; i < activePetalCount; i += 1) {
        const p = petals[i];
        p.flipPhase += p.flipSpeed;
        p.rot += p.rotSpeed + windX * 0.005;
        p.x += p.vx + Math.sin(p.flipPhase * 0.7) * 0.45 + windX * 0.65;
        p.y += p.vy + Math.abs(windX) * 0.22;

        if (p.y > height + 24) {
          p.y = -18;
          p.x = Math.random() * width;
        }
        if (p.x > width + 24) p.x = -18;
        if (p.x < -24) p.x = width + 18;

        const scaleX = Math.max(0.22, Math.abs(Math.cos(p.flipPhase)));
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(scaleX, 1);
        drawPetal(ctx, p.size, p.color);
        ctx.restore();
      }

      // 5. Vẽ đom đóm / bokeh lấp lánh (nhiều nhất ở phần Thư & Bầu trời đêm)
      const activeFireflyCount = Math.round(fireflies.length * profile.fireflies);
      for (let i = 0; i < activeFireflyCount; i += 1) {
        const f = fireflies[i];
        f.phase += f.speed;
        f.x += f.vx + Math.sin(f.phase) * 0.18;
        f.y += f.vy;

        if (f.y < -15) {
          f.y = height + 12;
          f.x = Math.random() * width;
        }
        if (f.x < -15) f.x = width + 12;
        if (f.x > width + 15) f.x = -12;

        const twinkle = 0.2 + ((Math.sin(f.phase) + 1) * 0.5) * 0.65;
        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size * 2.6);
        grad.addColorStop(0, `rgba(${f.color}, ${twinkle.toFixed(2)})`);
        grad.addColorStop(1, `rgba(${f.color}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Vẽ trái tim nhỏ bay lên chậm
      const activeHeartCount = Math.round(hearts.length * profile.hearts);
      for (let i = 0; i < activeHeartCount; i += 1) {
        const hItem = hearts[i];
        hItem.phase += 0.025;
        hItem.x += hItem.vx + Math.sin(hItem.phase) * 0.25;
        hItem.y += hItem.vy;

        if (hItem.y < -20) {
          hItem.y = height + 20;
          hItem.x = Math.random() * width;
        }

        ctx.save();
        ctx.globalAlpha = hItem.alpha;
        ctx.translate(hItem.x, hItem.y);
        drawMiniHeart(ctx, hItem.size, hItem.color);
        ctx.restore();
      }

      // 7. Vẽ hạt burst tạm thời (chạm nở hoa, sparkle, bão hoa)
      for (let i = transients.length - 1; i >= 0; i -= 1) {
        const t = transients[i];
        t.x += t.vx;
        t.y += t.vy;
        t.vy += t.kind === 'sparkle' ? 0.01 : 0.045;
        t.vx *= 0.985;
        t.life -= t.decay;

        if (t.life <= 0 || t.x > width + 60 || t.y > height + 60) {
          transients.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, t.life);
        ctx.translate(t.x, t.y);
        if (t.kind === 'sparkle') {
          ctx.fillStyle = t.color;
          ctx.beginPath();
          ctx.arc(0, 0, t.size * t.life, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.kind === 'burst-heart') {
          drawMiniHeart(ctx, t.size * (0.65 + t.life * 0.4), t.color);
        } else {
          t.rot += t.rotSpeed;
          ctx.rotate(t.rot);
          drawPetal(ctx, t.size * (0.7 + t.life * 0.3), t.color);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [quality, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
}
