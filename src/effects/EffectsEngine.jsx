import React, { useEffect, useRef } from 'react';
import { getScrollState } from '../hooks/useLenis';

// ============================================================================
// EFFECTS ENGINE TỐI ƯU MOBILE 60FPS:
// - Duy nhất 1 Canvas 2D & 1 vòng rAF dùng chung toàn trang.
// - Vẽ sẵn sprite đom đóm ra offscreen canvas 1 lần (dùng drawImage thay vì
//   createRadialGradient mỗi frame -> nhanh hơn ~15 lần và 0 rác bộ nhớ GC).
// - Giới hạn DPR trên điện thoại = 1.5 (giảm 44% điểm ảnh cần tô so với DPR 2).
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
  if (engineBus.sparkleQueue.length < 20) {
    engineBus.sparkleQueue.push({ x, y });
  }
}

export function emitPetalStorm(durationMs = 2600) {
  engineBus.stormActiveUntil = performance.now() + durationMs;
}

const PETAL_COLORS = ['#f8b4c8', '#fbd0de', '#f497b6', '#ffe3ec', '#e9b8f5'];

const SECTION_PROFILES = {
  hero: { petals: 0.9, fireflies: 0.2, hearts: 0.2 },
  counter: { petals: 0.5, fireflies: 0.3, hearts: 0.35 },
  orbit: { petals: 0.22, fireflies: 0.18, hearts: 0.15 },
  timeline: { petals: 0.45, fireflies: 0.35, hearts: 0.25 },
  gallery: { petals: 0.38, fireflies: 0.3, hearts: 0.25 },
  monthly: { petals: 0.22, fireflies: 0.25, hearts: 0.15 },
  videos: { petals: 0.2, fireflies: 0.2, hearts: 0.15 },
  birthdays: { petals: 0.42, fireflies: 0.35, hearts: 0.3 },
  letter: { petals: 0.28, fireflies: 0.95, hearts: 0.28 },
  dandelion: { petals: 0.2, fireflies: 0.5, hearts: 0.2 },
  finale: { petals: 0.38, fireflies: 0.8, hearts: 0.65 },
};

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

// Tạo sẵn sprite phát sáng cho đom đóm đúng 1 lần duy nhất
function createGlowSprite(rgbString) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const gCtx = c.getContext('2d');
  const grad = gCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, `rgba(${rgbString}, 1)`);
  grad.addColorStop(0.45, `rgba(${rgbString}, 0.45)`);
  grad.addColorStop(1, `rgba(${rgbString}, 0)`);
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 32, 32);
  return c;
}

function createAmbientParticle(kind, w, h, initialRandomY = false) {
  if (kind === 'firefly') {
    return {
      kind: 'firefly',
      x: Math.random() * w,
      y: Math.random() * h,
      vx: randomBetween(-0.2, 0.2),
      vy: randomBetween(-0.26, -0.05),
      size: randomBetween(6, 13),
      phase: Math.random() * Math.PI * 2,
      speed: randomBetween(0.018, 0.04),
      warm: Math.random() > 0.35,
    };
  }

  if (kind === 'heart') {
    return {
      kind: 'heart',
      x: Math.random() * w,
      y: initialRandomY ? Math.random() * h : h + randomBetween(10, 80),
      vx: randomBetween(-0.18, 0.18),
      vy: randomBetween(-0.5, -0.24),
      size: randomBetween(5, 8),
      phase: Math.random() * Math.PI * 2,
      alpha: randomBetween(0.28, 0.55),
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
    };
  }

  return {
    kind: 'petal',
    x: Math.random() * w,
    y: initialRandomY ? Math.random() * h : randomBetween(-90, -12),
    vx: randomBetween(-0.32, 0.5),
    vy: randomBetween(0.65, 1.38),
    size: randomBetween(6.5, 11.5),
    rot: Math.random() * Math.PI * 2,
    rotSpeed: randomBetween(-0.022, 0.022),
    flipPhase: Math.random() * Math.PI * 2,
    flipSpeed: randomBetween(0.02, 0.048),
    alpha: randomBetween(0.55, 0.85),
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
  isTouch = false,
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

    const warmSprite = createGlowSprite('255, 224, 162');
    const pinkSprite = createGlowSprite('255, 186, 214');

    let width = window.innerWidth;
    let height = window.innerHeight;
    const maxDpr = quality === 'low' ? 1 : isTouch ? 1.5 : 2;
    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    const resize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      // Bỏ qua sự kiện co giãn nhỏ của thanh địa chỉ mobile (< 90px chiều dọc khi cùng chiều ngang)
      if (isTouch && nw === width && Math.abs(nh - height) < 90) return;
      width = nw;
      height = nh;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    window.addEventListener('resize', resize, { passive: true });

    const maxPetals =
      quality === 'high' ? (isTouch ? 15 : 22) : quality === 'medium' ? 11 : 8;
    const maxFireflies =
      quality === 'high' ? (isTouch ? 10 : 14) : quality === 'medium' ? 7 : 0;
    const maxHearts =
      quality === 'high' ? (isTouch ? 5 : 7) : quality === 'medium' ? 4 : 0;

    const petals = Array.from({ length: maxPetals }, () =>
      createAmbientParticle('petal', width, height, true)
    );
    const fireflies = Array.from({ length: maxFireflies }, () =>
      createAmbientParticle('firefly', width, height, true)
    );
    const hearts = Array.from({ length: maxHearts }, () =>
      createAmbientParticle('heart', width, height, true)
    );

    const transients = [];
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

      if (pausedRef.current) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const profile =
        SECTION_PROFILES[sectionRef.current] || SECTION_PROFILES.hero;
      const scrollVelocity = getScrollState().velocity || 0;
      smoothWind += (scrollVelocity * 0.14 - smoothWind) * 0.08;
      const windX = Math.max(-3.2, Math.min(3.2, smoothWind));

      // 1. Hạt nở hoa khi chạm
      while (engineBus.burstQueue.length > 0) {
        const { x, y, count } = engineBus.burstQueue.shift();
        const actualCount = isTouch || quality !== 'high' ? Math.min(6, count) : count;
        for (let i = 0; i < actualCount; i += 1) {
          const angle = (Math.PI * 2 * i) / actualCount + randomBetween(-0.25, 0.25);
          const speed = randomBetween(1.4, 3.6);
          transients.push({
            kind: i % 2 === 0 ? 'burst-petal' : 'burst-heart',
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.7,
            size: randomBetween(5.5, 9),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: randomBetween(-0.08, 0.08),
            life: 1,
            decay: randomBetween(0.02, 0.03),
            color: PETAL_COLORS[i % PETAL_COLORS.length],
          });
        }
      }

      // 2. Sparkle chuột desktop
      while (engineBus.sparkleQueue.length > 0) {
        const { x, y } = engineBus.sparkleQueue.shift();
        if (!isTouch && quality !== 'low' && transients.length < 80) {
          transients.push({
            kind: 'sparkle',
            x: x + randomBetween(-4, 4),
            y: y + randomBetween(-4, 4),
            vx: randomBetween(-0.3, 0.3),
            vy: randomBetween(-0.45, 0.2),
            size: randomBetween(2, 3.5),
            life: 1,
            decay: 0.048,
            color: '#f48fb1',
          });
        }
      }

      // 3. Bão hoa khi lắc điện thoại
      if (now < engineBus.stormActiveUntil && transients.length < 75) {
        const spawnPerFrame = isTouch ? 2 : 3;
        for (let s = 0; s < spawnPerFrame; s += 1) {
          transients.push({
            kind: 'burst-petal',
            x: -16,
            y: Math.random() * height,
            vx: randomBetween(4.5, 8.2),
            vy: randomBetween(-1.0, 1.6),
            size: randomBetween(7, 11.5),
            rot: Math.random() * Math.PI * 2,
            rotSpeed: randomBetween(-0.09, 0.09),
            life: 1,
            decay: 0.009,
            color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
          });
        }
      }

      // 4. Vẽ cánh hoa rơi nền
      const activePetalCount =
        quality === 'low'
          ? Math.min(8, petals.length)
          : Math.max(3, Math.round(petals.length * profile.petals));

      for (let i = 0; i < activePetalCount; i += 1) {
        const p = petals[i];
        p.flipPhase += p.flipSpeed;
        p.rot += p.rotSpeed + windX * 0.005;
        p.x += p.vx + Math.sin(p.flipPhase * 0.7) * 0.42 + windX * 0.6;
        p.y += p.vy + Math.abs(windX) * 0.2;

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

      // 5. Vẽ đom đóm bằng drawImage sprite đã nướng sẵn (siêu nhanh, 0 cấp phát bộ nhớ)
      const activeFireflyCount = Math.round(fireflies.length * profile.fireflies);
      for (let i = 0; i < activeFireflyCount; i += 1) {
        const f = fireflies[i];
        f.phase += f.speed;
        f.x += f.vx + Math.sin(f.phase) * 0.16;
        f.y += f.vy;

        if (f.y < -16) {
          f.y = height + 12;
          f.x = Math.random() * width;
        }
        if (f.x < -16) f.x = width + 12;
        if (f.x > width + 16) f.x = -12;

        const twinkle = 0.22 + ((Math.sin(f.phase) + 1) * 0.5) * 0.65;
        ctx.globalAlpha = twinkle;
        const d = f.size * 2;
        ctx.drawImage(
          f.warm ? warmSprite : pinkSprite,
          f.x - f.size,
          f.y - f.size,
          d,
          d
        );
      }
      ctx.globalAlpha = 1;

      // 6. Vẽ trái tim nhỏ bay lên
      const activeHeartCount = Math.round(hearts.length * profile.hearts);
      for (let i = 0; i < activeHeartCount; i += 1) {
        const hItem = hearts[i];
        hItem.phase += 0.024;
        hItem.x += hItem.vx + Math.sin(hItem.phase) * 0.22;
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

      // 7. Vẽ hạt burst tạm thời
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
  }, [quality, isTouch, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30"
    />
  );
}
