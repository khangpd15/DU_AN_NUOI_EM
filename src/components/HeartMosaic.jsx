import React, { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';

gsap.registerPlugin(ScrollTrigger);

// Ma trận hình trái tim 9 cột x 8 hàng (43 ô sáng = 1)
const HEART_MASK = [
  [0, 1, 1, 0, 0, 0, 1, 1, 0],
  [1, 1, 1, 1, 0, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 0, 1, 0, 0, 0, 0],
];

// Tạo độ lệch ban đầu xác định theo chỉ số ô để bay về đúng hình trái tim
function seededOffset(seed) {
  const s1 = Math.sin(seed * 12.9898) * 43758.5453;
  const s2 = Math.cos(seed * 78.233) * 29432.1234;
  const rx = (s1 - Math.floor(s1)) * 2 - 1;
  const ry = (s2 - Math.floor(s2)) * 2 - 1;
  return {
    x: rx * 135,
    y: ry * 115,
    rot: rx * 32,
  };
}

/**
 * [TÙY CHỌN] Trái tim ghép từ ~43 mảnh ảnh (HeartMosaic):
 * - Chỉ bật ở tầng medium trở lên và khi có ảnh.
 * - Khi cuộn tới, các mảnh bay từ vị trí ngẫu nhiên ghép thành trái tim (GSAP scrub),
 *   sau đó trái tim đập nhẹ. Chạm một mảnh mở MediaLightbox ngay ảnh đó.
 */
export default function HeartMosaic({
  quality = 'high',
  reducedMotion = false,
  onSelectPhoto,
}) {
  const sectionRef = useRef(null);
  const heartWrapRef = useRef(null);

  const cells = useMemo(() => {
    if (PHOTOS.length === 0) return [];
    const list = [];
    let count = 0;
    HEART_MASK.forEach((row, rIdx) => {
      row.forEach((active, cIdx) => {
        if (active) {
          const photo = PHOTOS[count % PHOTOS.length];
          list.push({
            key: `${rIdx}-${cIdx}`,
            row: rIdx,
            col: cIdx,
            photo,
            offset: seededOffset(count + 1),
          });
          count += 1;
        } else {
          list.push({
            key: `${rIdx}-${cIdx}`,
            empty: true,
          });
        }
      });
    });
    return list;
  }, []);

  useEffect(() => {
    if (
      quality === 'low' ||
      reducedMotion ||
      PHOTOS.length === 0 ||
      !sectionRef.current
    ) {
      return;
    }

    const ctx = gsap.context(() => {
      const tiles = gsap.utils.toArray('.mosaic-tile');
      gsap.fromTo(
        tiles,
        {
          x: (i) => seededOffset(i + 1).x,
          y: (i) => seededOffset(i + 1).y,
          rotation: (i) => seededOffset(i + 1).rot,
          scale: 0.55,
          opacity: 0.15,
        },
        {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          opacity: 1,
          stagger: {
            amount: 0.35,
            from: 'center',
          },
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            end: 'center 52%',
            scrub: 0.7,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [quality, reducedMotion]);

  if (quality === 'low' || PHOTOS.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative mx-auto max-w-3xl overflow-hidden px-4 py-16 sm:py-24"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.heartMosaic.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-2xl font-semibold text-rose-950 sm:text-3xl">
          {CONTENT.heartMosaic.title}
        </h2>
        <p className="mt-2 text-xs text-rose-800/70 sm:text-sm">
          {CONTENT.heartMosaic.subtitle}
        </p>
      </div>

      {/* Lưới 9 cột ghép hình trái tim, có nhịp đập nhẹ */}
      <div className="mt-10 flex justify-center">
        <div
          ref={heartWrapRef}
          className="heart-mosaic-beat grid w-full max-w-[430px] grid-cols-9 gap-1.5 sm:max-w-[500px] sm:gap-2"
        >
          {cells.map((cell) =>
            cell.empty ? (
              <div key={cell.key} className="aspect-square" aria-hidden="true" />
            ) : (
              <button
                key={cell.key}
                type="button"
                data-cursor="photo"
                data-no-burst
                onClick={() => onSelectPhoto?.(cell.photo)}
                aria-label={`Mảnh ghép: ${cell.photo.caption}`}
                className="mosaic-tile group relative aspect-square cursor-pointer overflow-hidden rounded-lg border border-white/90 bg-rose-100 shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:rounded-xl"
                style={{ willChange: 'transform, opacity' }}
              >
                <img
                  src={cell.photo.thumbSrc || cell.photo.src}
                  alt={cell.photo.caption}
                  width="200"
                  height="200"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </button>
            )
          )}
        </div>
      </div>
    </section>
  );
}
