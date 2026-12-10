import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';
import ButterflyLayer from '../effects/ButterflyLayer';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playPop } from '../effects/sfx';
import { useInView } from '../hooks/useInView';
import { useOrbit } from '../hooks/useOrbit';

const FLOWER_TYPES = ['sakura', 'daffodil', 'cosmos', 'rose'];

// Hoa phẳng nhẹ hướng thẳng về người xem (không méo theo elip)
function MiniOrbitFlower({ type = 'sakura', large = false }) {
  const s = large ? 38 : 26;
  if (type === 'daffodil') {
    return (
      <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <ellipse
            key={d}
            cx="20"
            cy="9.5"
            rx="4.2"
            ry="8"
            transform={`rotate(${d} 20 20)`}
            fill="#fff9eb"
            stroke="#f2c46d"
            strokeWidth="0.9"
          />
        ))}
        <circle cx="20" cy="20" r="5.5" fill="#ffd166" stroke="#f0a85a" strokeWidth="1" />
      </svg>
    );
  }
  if (type === 'cosmos') {
    return (
      <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
          <ellipse
            key={d}
            cx="20"
            cy="9.5"
            rx="3.2"
            ry="8"
            transform={`rotate(${d} 20 20)`}
            fill="#f8bbd0"
            stroke="#ec6b8e"
            strokeWidth="0.8"
          />
        ))}
        <circle cx="20" cy="20" r="4.2" fill="#fbbf24" />
      </svg>
    );
  }
  if (type === 'rose') {
    return (
      <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="13" fill="#fbcfe8" stroke="#ec6b8e" strokeWidth="1" />
        <circle cx="19.5" cy="19.5" r="9" fill="#f48fb1" />
        <path
          d="M15 19.5 C16 15, 24 15, 24 20 C24 24, 17 24.5, 17 20"
          fill="none"
          stroke="#fff5f8"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
      {[0, 72, 144, 216, 288].map((d) => (
        <circle
          key={d}
          cx="20"
          cy="11"
          r="5.5"
          transform={`rotate(${d} 20 20)`}
          fill="#fce0e8"
          stroke="#f18eb0"
          strokeWidth="0.9"
        />
      ))}
      <circle cx="20" cy="20" r="3.6" fill="#fde68a" />
    </svg>
  );
}

/**
 * PHỤ LỤC A2: OrbitGarden — "Quanh em là cả một vườn hoa"
 * - Tâm: Trái tim kính mờ nhịp thở chứa ảnh 01 tròn (hoặc K♥M) viền hoa nhỏ.
 * - 3 vòng xoay elip nghiêng giả 3D (ry ≈ 0.38 * rx):
 *   + Vòng trong: 6 hoa nhỏ, xoay thuận, nhanh.
 *   + Vòng giữa: 8–10 huy chương ảnh tròn viền trắng, xoay NGƯỢC chiều, chạm mở Lightbox.
 *   + Vòng ngoài: 12 hoa lớn xen cánh hoa, xoay thuận, chậm + 2 bướm (tầng high).
 * - Cập nhật transform/opacity/z-index trực tiếp qua ref trong MỘT vòng rAF của useOrbit.
 */
export default function OrbitGarden({
  quality = 'high',
  reducedMotion = false,
  lightboxOpen = false,
  onSelectPhoto,
  inViewRef,
}) {
  const [viewRef, isInView] = useInView({ threshold: 0.12, once: false });
  const [hasEntered, setHasEntered] = useState(false);
  const stageRef = useRef(null);
  const itemNodesRef = useRef([]);
  const stageSizeRef = useRef({ w: 360, h: 320 });
  const lastShedRef = useRef(0);

  useEffect(() => {
    if (isInView && !hasEntered) {
      setHasEntered(true);
    }
  }, [isInView, hasEntered]);

  // Đo kích thước khung để bán kính elip thích ứng mượt giữa iPhone và Desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      stageSizeRef.current = {
        w: el.clientWidth || 360,
        h: el.clientHeight || 320,
      };
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Xây dựng cấu trúc các phần tử trên các vòng theo tầng chất lượng
  const orbitItems = useMemo(() => {
    const list = [];
    const medalCount =
      PHOTOS.length > 0
        ? Math.min(quality === 'low' ? 8 : 10, Math.max(6, PHOTOS.length))
        : 8;

    if (quality === 'low') {
      // Tầng low: 1 vòng 8 phần tử nhẹ nhàng
      for (let i = 0; i < medalCount; i += 1) {
        const photo = PHOTOS.length > 0 ? PHOTOS[i % PHOTOS.length] : null;
        list.push({
          id: `low-${i}`,
          ring: 1,
          ringScaleRatio: 0.78,
          dir: -1,
          speedMul: 0.7,
          baseTheta: (Math.PI * 2 * i) / medalCount,
          kind: photo ? 'medal' : 'flower',
          photo,
          flowerType: FLOWER_TYPES[i % FLOWER_TYPES.length],
        });
      }
      return list;
    }

    // Vòng trong (ring 0): 6 bông hoa nhỏ, xoay thuận, nhanh
    for (let i = 0; i < 6; i += 1) {
      list.push({
        id: `inner-${i}`,
        ring: 0,
        ringScaleRatio: 0.44,
        dir: 1,
        speedMul: 1.55,
        baseTheta: (Math.PI * 2 * i) / 6,
        kind: 'flower-small',
        flowerType: FLOWER_TYPES[i % FLOWER_TYPES.length],
      });
    }

    // Vòng giữa (ring 1): 8-10 huy chương ảnh tròn viền trắng, xoay NGƯỢC chiều
    for (let i = 0; i < medalCount; i += 1) {
      const photo = PHOTOS.length > 0 ? PHOTOS[i % PHOTOS.length] : null;
      list.push({
        id: `mid-${i}`,
        ring: 1,
        ringScaleRatio: 0.72,
        dir: -1,
        speedMul: 1.0,
        baseTheta: (Math.PI * 2 * i) / medalCount,
        kind: photo ? 'medal' : 'flower-large',
        photo,
        flowerType: FLOWER_TYPES[i % FLOWER_TYPES.length],
      });
    }

    // Vòng ngoài (ring 2 - chỉ tầng high): 12 bông hoa lớn xen cánh hoa, xoay thuận, chậm
    if (quality === 'high') {
      for (let i = 0; i < 12; i += 1) {
        list.push({
          id: `outer-${i}`,
          ring: 2,
          ringScaleRatio: 0.96,
          dir: 1,
          speedMul: 0.62,
          baseTheta: (Math.PI * 2 * i) / 12,
          kind: i % 3 === 2 ? 'petal-cluster' : 'flower-large',
          flowerType: FLOWER_TYPES[i % FLOWER_TYPES.length],
        });
      }
    }

    return list;
  }, [quality]);

  // Hàm vẽ mỗi frame của useOrbit: tính x = R*cos(θ), y = r*sin(θ) (r ≈ 0.38*R) và chiều sâu giả 3D
  const handleOrbitFrame = useCallback(
    (orbitState, now) => {
      const { w } = stageSizeRef.current;
      const maxRx = Math.min(w * 0.44, 290);
      const tiltRatio = Math.max(0.28, Math.min(0.48, 0.38 + orbitState.tiltY * 0.06));
      const gyroShiftX = orbitState.tiltX * 10;

      orbitItems.forEach((item, idx) => {
        const el = itemNodesRef.current[idx];
        if (!el) return;

        const rx = maxRx * item.ringScaleRatio;
        const ry = rx * tiltRatio;
        const theta = item.baseTheta + orbitState.angle * item.dir * item.speedMul;

        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta); // > 0 là nửa phía trước mặt người xem, < 0 là phía sau tâm

        const x = rx * cosT + gyroShiftX * (item.ring + 1) * 0.35;
        const y = ry * sinT;

        // Chiều sâu giả 3D: phía trước to hơn, rõ hơn, z-index cao hơn trái tim trung tâm (z=25)
        const depth01 = (sinT + 1) * 0.5; // 0 (xa nhất) -> 1 (gần nhất)
        const scale = 0.68 + depth01 * 0.42;
        const opacity = 0.38 + depth01 * 0.62;
        const zIndex = sinT >= 0 ? 30 + Math.round(sinT * 20) : 5 + Math.round((sinT + 1) * 18);

        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
          1
        )}px, 0) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = String(zIndex);

        // Thỉnh thoảng thả 1-2 cánh hoa rơi từ vòng ngoài vào Canvas hạt chung
        if (
          quality === 'high' &&
          item.ring === 2 &&
          idx === orbitItems.length - 1 &&
          now - lastShedRef.current > 2400 &&
          stageRef.current
        ) {
          lastShedRef.current = now;
          const rect = stageRef.current.getBoundingClientRect();
          emitPetalBurst(rect.left + rect.width / 2 + x, rect.top + rect.height / 2 + y, 2);
        }
      });
    },
    [orbitItems, quality]
  );

  const { orbitHandlers } = useOrbit({
    active: isInView,
    paused: lightboxOpen,
    quality,
    reducedMotion,
    onFrame: handleOrbitFrame,
  });

  const centerPhoto = PHOTOS[0] || null;

  return (
    <section
      id="orbit-garden"
      ref={(el) => {
        viewRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-5xl overflow-hidden px-4 py-20 sm:py-28 select-none"
    >
      {/* Lớp 2 chú bướm lượn quanh vườn xoay ở tầng high */}
      {quality === 'high' && (
        <ButterflyLayer
          count={2}
          quality={quality}
          active={isInView}
          paused={lightboxOpen}
          reducedMotion={reducedMotion}
        />
      )}

      <div className="relative z-10 text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.orbitGarden.eyebrow}
        </span>
        <h2 className="font-hand mt-2 text-4xl text-rose-800 sm:text-5xl">
          {CONTENT.orbitGarden.title}
        </h2>
        <p className="mt-2 text-xs text-rose-700/75 sm:text-sm">
          {CONTENT.orbitGarden.hint}
        </p>
      </div>

      {/* Sân khấu Quỹ đạo Elip 3D giả */}
      <div
        ref={stageRef}
        data-no-burst
        {...orbitHandlers}
        className="relative mx-auto mt-8 flex h-[340px] w-full max-w-[660px] cursor-grab items-center justify-center active:cursor-grabbing sm:h-[400px]"
        style={{ touchAction: 'pan-y' }}
      >
        {/* Vệt quỹ đạo elip mảnh trang trí */}
        <svg
          viewBox="0 0 600 260"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-auto h-auto w-[90%] opacity-40"
        >
          <ellipse
            cx="300"
            cy="130"
            rx="275"
            ry="104"
            fill="none"
            stroke="#f48fb1"
            strokeWidth="1"
            strokeDasharray="4 7"
          />
          <ellipse
            cx="300"
            cy="130"
            rx="202"
            ry="77"
            fill="none"
            stroke="#ec6b8e"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
        </svg>

        {/* TRUNG TÂM (zIndex = 25): Trái tim kính mờ nhịp thở + Ảnh 01 tròn hoặc chữ K♥M */}
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={hasEntered ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          style={{ zIndex: 25 }}
          className="relative flex items-center justify-center"
        >
          <div
            className={`hug-btn-breathe relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/90 shadow-lg sm:h-32 sm:w-32 ${
              quality === 'low'
                ? 'bg-rose-50'
                : 'bg-white/65 backdrop-blur-md'
            }`}
          >
            {/* Hào quang hồng sau tâm */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 -z-10 rounded-full bg-rose-300/30"
            />

            {centerPhoto ? (
              <div className="relative h-21 w-21 overflow-hidden rounded-full border-2 border-rose-200 shadow-inner sm:h-24 sm:w-24">
                <img
                  src={centerPhoto.thumbSrc || centerPhoto.src}
                  alt={CONTENT.couple.monogram}
                  width="96"
                  height="96"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 bg-rose-950/45 py-0.5 text-center text-[10px] font-semibold tracking-wider text-white">
                  {CONTENT.couple.monogram}
                </span>
              </div>
            ) : (
              <span className="font-display text-xl font-bold text-rose-700">
                {CONTENT.couple.monogram}
              </span>
            )}

            {/* 4 bông hoa nhỏ đính viền trái tim trung tâm */}
            <span className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2">
              <MiniOrbitFlower type="sakura" />
            </span>
            <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2">
              <MiniOrbitFlower type="daffodil" />
            </span>
          </div>
        </motion.div>

        {/* CÁC PHẦN TỬ QUAY TRÊN 3 VÒNG QUỸ ĐẠO (bung stagger từ tâm ra khi vào màn hình) */}
        {orbitItems.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              itemNodesRef.current[idx] = el;
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{
              willChange: isInView && !lightboxOpen ? 'transform, opacity' : undefined,
            }}
          >
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={
                hasEntered ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }
              }
              transition={{
                duration: 0.65,
                delay: item.ring * 0.16 + (idx % 6) * 0.03,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {item.kind === 'medal' && item.photo ? (
                <button
                  type="button"
                  data-orbit-medal
                  data-cursor="photo"
                  onClick={() => {
                    playPop();
                    onSelectPhoto?.(item.photo);
                  }}
                  aria-label={`Mở ảnh kỷ niệm: ${item.photo.caption}`}
                  className="group block h-14 w-14 cursor-pointer overflow-hidden rounded-full border-[3px] border-white bg-rose-100 shadow-md transition-transform duration-200 hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:h-16 sm:w-16"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <img
                    src={item.photo.thumbSrc || item.photo.src}
                    alt={item.photo.caption}
                    width="64"
                    height="64"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                </button>
              ) : item.kind === 'petal-cluster' ? (
                <div className="pointer-events-none flex h-7 w-7 items-center justify-center">
                  <span className="block h-3.5 w-2.5 rotate-45 rounded-full bg-rose-300/90" />
                  <span className="-ml-1 block h-2.5 w-2 -rotate-12 rounded-full bg-pink-200/90" />
                </div>
              ) : (
                <div className="pointer-events-none">
                  <MiniOrbitFlower
                    type={item.flowerType}
                    large={item.kind === 'flower-large'}
                  />
                </div>
              )}
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  );
}
