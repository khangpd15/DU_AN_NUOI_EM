import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Wind } from 'lucide-react';
import { CONTENT } from '../config/content';
import { playBreeze } from '../effects/sfx';
import { useInView } from '../hooks/useInView';

// Vẽ một hạt bồ công anh có chùm lông tơ trắng mảnh trên Canvas 2D
function drawDandelionSeed(ctx, s) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, s.alpha);
  ctx.translate(s.x, s.y);
  ctx.rotate(s.rot);

  // Thân hạt nhỏ bên dưới
  ctx.strokeStyle = 'rgba(255, 244, 232, 0.92)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -6);
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(0, 9, 1.4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tán lông tơ tỏa ra phía trên
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = 0.85;
  const rays = 7;
  for (let i = 0; i < rays; i += 1) {
    const a = -Math.PI * 0.85 + (Math.PI * 0.7 * i) / (rays - 1);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(Math.cos(a) * 8.5, -6 + Math.sin(a) * 8.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * PHỤ LỤC A7: DandelionWish [TÙY CHỌN - chỉ bật ở tầng medium trở lên]
 * - Nằm giữa Letter và Finale trên nền hoàng hôn dịu.
 * - Chạm hoặc vuốt qua bông bồ công anh SVG lớn -> ~40 hạt có lông bay theo đường cong gió,
 *   kèm các câu ước ngắn hiện mờ rồi tan và tiếng gió Web Audio.
 * - Khi hạt bay hết, bông bồ công anh mọc lại từ từ để có thể ước tiếp.
 */
export default function DandelionWish({
  quality = 'high',
  reducedMotion = false,
  lightboxOpen = false,
  inViewRef,
}) {
  const [viewRef, isInView] = useInView({ threshold: 0.15, once: false });
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const seedsRef = useRef([]);

  const [headState, setHeadState] = useState('full'); // 'full' | 'blown' | 'regrowing'
  const [floatingWishes, setFloatingWishes] = useState([]);
  const swipeStartRef = useRef(null);
  const wishCursorRef = useRef(0);
  const regrowTimerRef = useRef(null);

  // Tọa độ tĩnh các tia lông trên đầu bông bồ công anh SVG khi chưa thổi
  const puffRays = useMemo(() => {
    const list = [];
    const total = 32;
    for (let i = 0; i < total; i += 1) {
      const angle = (Math.PI * 2 * i) / total;
      const r = i % 2 === 0 ? 48 : 36;
      list.push({
        i,
        x2: 100 + Math.cos(angle) * r,
        y2: 88 + Math.sin(angle) * r,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    return () => clearTimeout(regrowTimerRef.current);
  }, []);

  // Vòng lặp Canvas 2D vẽ ~40 hạt bồ công anh bay theo đường cong gió
  useEffect(() => {
    if (quality === 'low' || !isInView || lightboxOpen) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = stage.clientWidth || 360;
    let h = stage.clientHeight || 420;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!stage) return;
      w = stage.clientWidth || 360;
      h = stage.clientHeight || 420;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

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

      ctx.clearRect(0, 0, w, h);
      const seeds = seedsRef.current;

      for (let i = seeds.length - 1; i >= 0; i -= 1) {
        const s = seeds[i];
        s.age += 1;
        // Quỹ đạo cong mềm theo làn gió lượn sóng
        const wave = Math.sin(now * 0.0022 + s.phase) * 0.42;
        s.vx += s.windAcc;
        s.vy += -0.012 + wave * 0.03;
        s.x += s.vx;
        s.y += s.vy + wave;
        s.rot += s.rotSpeed;
        s.alpha -= s.decay;

        if (s.alpha <= 0 || s.x < -60 || s.x > w + 60 || s.y < -60) {
          seeds.splice(i, 1);
          continue;
        }
        drawDandelionSeed(ctx, s);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [quality, isInView, lightboxOpen]);

  // Thổi tung ~40 hạt có lông + hiện lời ước bay lên rồi mọc lại bông mới
  const blowDandelion = useCallback(
    (dirX = 1) => {
      if (headState !== 'full') return;
      const stage = stageRef.current;
      if (!stage) return;

      setHeadState('blown');
      playBreeze();
      if (navigator.vibrate) {
        navigator.vibrate(18);
      }

      const w = stage.clientWidth || 360;
      const h = stage.clientHeight || 420;
      const originX = w / 2;
      const originY = h * 0.56;
      const sign = dirX >= 0 ? 1 : -1;

      const seedCount = quality === 'medium' ? 28 : 40;
      for (let i = 0; i < seedCount; i += 1) {
        const spreadAngle = (Math.random() - 0.5) * 1.4;
        const speed = 1.1 + Math.random() * 2.4;
        seedsRef.current.push({
          x: originX + (Math.random() - 0.5) * 34,
          y: originY + (Math.random() - 0.5) * 34,
          vx: sign * (Math.cos(spreadAngle) * speed + 0.7),
          vy: -0.6 - Math.random() * 1.6 + Math.sin(spreadAngle) * 0.6,
          windAcc: sign * (0.012 + Math.random() * 0.015),
          rot: (Math.random() - 0.5) * 0.8 + sign * 0.35,
          rotSpeed: (Math.random() - 0.5) * 0.016,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.96,
          decay: 0.0048 + Math.random() * 0.0032,
          age: 0,
        });
      }

      // Hiện 3 câu ước ngắn bay theo làn gió rồi tan nhẹ
      const wishesPool = CONTENT.dandelionWish.wishes;
      const spawned = [0, 1, 2].map((offset) => {
        const text =
          wishesPool[(wishCursorRef.current + offset) % wishesPool.length];
        return {
          id: `${Date.now()}-${offset}`,
          text,
          driftX: sign * (55 + offset * 34),
          driftY: -65 - offset * 38,
          delay: offset * 0.28,
        };
      });
      wishCursorRef.current += 3;
      setFloatingWishes(spawned);

      // Sau khi hạt bay hết (~3.9s), bông hoa mọc lại từ từ
      clearTimeout(regrowTimerRef.current);
      regrowTimerRef.current = setTimeout(() => {
        setFloatingWishes([]);
        setHeadState('regrowing');
        regrowTimerRef.current = setTimeout(() => {
          setHeadState('full');
        }, 900);
      }, 3900);
    },
    [headState, quality]
  );

  if (quality === 'low') return null;

  return (
    <section
      id="dandelion-wish"
      ref={(el) => {
        viewRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative w-full overflow-hidden px-5 py-20 text-center select-none sm:py-28"
      style={{
        background:
          'linear-gradient(180deg, rgba(253, 247, 242, 0) 0%, #f9dce6 28%, #e4cbe8 64%, #2c2e59 100%)',
      }}
    >
      <div className="relative z-10 mx-auto max-w-2xl">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-600 uppercase">
          {CONTENT.dandelionWish.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.dandelionWish.title}
        </h2>
        <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/65 px-4 py-1.5 text-xs font-medium text-rose-800 shadow-2xs sm:text-sm">
          <Wind className="h-3.5 w-3.5 text-rose-500" />
          <span>
            {headState === 'blown'
              ? CONTENT.dandelionWish.regrowHint
              : CONTENT.dandelionWish.prompt}
          </span>
        </p>
      </div>

      {/* Khung tương tác chạm hoặc vuốt để thổi bồ công anh */}
      <div
        ref={stageRef}
        data-no-burst
        role="button"
        tabIndex={0}
        aria-label={CONTENT.dandelionWish.prompt}
        onClick={() => blowDandelion(1)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            blowDandelion(1);
          }
        }}
        onPointerDown={(e) => {
          swipeStartRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (swipeStartRef.current == null) return;
          const dx = e.clientX - swipeStartRef.current;
          if (Math.abs(dx) > 28) {
            swipeStartRef.current = null;
            blowDandelion(dx >= 0 ? 1 : -1);
          }
        }}
        onPointerUp={() => {
          swipeStartRef.current = null;
        }}
        className="relative mx-auto mt-6 flex h-[340px] w-full max-w-3xl cursor-pointer items-end justify-center focus:outline-none sm:h-[380px]"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        {/* Canvas hạt bồ công anh bay đi */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
        />

        {/* Các dòng điều ước bay mờ theo hạt rồi tan dần */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
        >
          <AnimatePresence>
            {floatingWishes.map((wItem) => (
              <motion.span
                key={wItem.id}
                initial={{ opacity: 0, x: 0, y: 12, scale: 0.92 }}
                animate={{
                  opacity: [0, 0.95, 0.88, 0],
                  x: wItem.driftX,
                  y: wItem.driftY,
                  scale: 1,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 3.4,
                  delay: wItem.delay,
                  ease: 'easeOut',
                }}
                className="font-hand absolute rounded-full bg-white/80 px-4 py-1 text-xl whitespace-nowrap text-rose-800 shadow-xs sm:text-2xl"
              >
                ✨ {wItem.text}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        {/* Cây bồ công anh SVG lớn ở chính giữa */}
        <svg
          viewBox="0 0 200 260"
          className={`relative z-10 h-68 w-52 overflow-visible sm:h-76 sm:w-58 ${
            !reducedMotion ? 'flower-sway' : ''
          }`}
        >
          {/* Cuống bồ công anh cong thanh mảnh */}
          <path
            d="M96 256 Q103 175 100 94"
            fill="none"
            stroke="#6aa684"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Đài hoa nhỏ ở đầu cuống */}
          <ellipse cx="100" cy="90" rx="8.5" ry="6" fill="#7cb392" />

          {/* Quả cầu lông tơ trắng mịn (biến mất khi vừa thổi và mọc lại từ từ) */}
          <g
            style={{
              transformOrigin: '100px 88px',
              transform:
                headState === 'blown'
                  ? 'scale(0.05)'
                  : 'scale(1)',
              opacity: headState === 'blown' ? 0 : 1,
              transition:
                headState === 'blown'
                  ? 'transform 420ms ease-out, opacity 320ms ease-out'
                  : 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1), opacity 800ms ease-out',
            }}
          >
            <circle
              cx="100"
              cy="88"
              r="52"
              fill="rgba(255, 255, 255, 0.22)"
            />
            {puffRays.map((ray) => (
              <g key={ray.i}>
                <line
                  x1="100"
                  y1="88"
                  x2={ray.x2}
                  y2={ray.y2}
                  stroke="rgba(255, 255, 255, 0.88)"
                  strokeWidth="1.2"
                />
                <circle
                  cx={ray.x2}
                  cy={ray.y2}
                  r="2.4"
                  fill="#ffffff"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>
    </section>
  );
}
