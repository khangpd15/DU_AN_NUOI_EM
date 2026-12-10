import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';
import { emitPetalBurst } from '../effects/EffectsEngine';
import { playChime, playPop } from '../effects/sfx';
import { useInView } from '../hooks/useInView';
import FlowerSVG from './FlowerSVG';

// Ma trận hình trái tim chuẩn 9 cột x 8 hàng (46 mảnh ghép Polaroid mini)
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

// Tạo độ lệch bay vào & góc nghiêng Polaroid tự nhiên cho từng mảnh ảnh
function seededScatter(seed) {
  const s1 = Math.sin(seed * 12.9898) * 43758.5453;
  const s2 = Math.cos(seed * 78.233) * 29432.1234;
  const rx = (s1 - Math.floor(s1)) * 2 - 1;
  const ry = (s2 - Math.floor(s2)) * 2 - 1;
  return {
    x: Math.round(rx * 120),
    y: Math.round(ry * 105),
    scatterRot: Math.round(rx * 36),
    restRot: Number((rx * 4.2).toFixed(1)), // Góc nghiêng nhẹ kiểu Polaroid (-4.2° .. +4.2°)
  };
}

/**
 * TRÁI TIM GHÉP TỪ NHỮNG BỨC ẢNH (HeartMosaic):
 * - LUÔN HIỂN THỊ trên mọi điện thoại & mọi tầng chất lượng (high, medium, low).
 * - Tối ưu GPU 100%: dùng CSS transform3d + opacity + ảnh thumbnail 200x200 (~8-15KB),
 *   không dùng scroll-scrub nặng gây khựng cuộn trên điện thoại.
 * - Khi cuộn tới (hoặc bấm nút "Ghép lại nhịp tim 💗"), 46 bức ảnh mini bay từ xung quanh
 *   về ghép thành hình trái tim hoàn chỉnh rồi đập nhịp nhàng, có ánh sáng luân phiên tôn từng tấm ảnh.
 */
export default function HeartMosaic({
  quality = 'high',
  reducedMotion = false,
  onSelectPhoto,
}) {
  const [sectionRef, isInView] = useInView({ threshold: 0.16, once: false });
  const [assembled, setAssembled] = useState(false);
  const [spotlightTile, setSpotlightTile] = useState(0);
  const stageRef = useRef(null);
  const hasAutoPlayedRef = useRef(false);

  const { cells, activeTiles } = useMemo(() => {
    if (PHOTOS.length === 0) return { cells: [], activeTiles: [] };
    const gridCells = [];
    const tilesOnly = [];
    let tileIdx = 0;

    HEART_MASK.forEach((row, rIdx) => {
      row.forEach((isHeartCell, cIdx) => {
        if (isHeartCell) {
          const photo = PHOTOS[tileIdx % PHOTOS.length];
          const distFromCenter = Math.hypot(cIdx - 4, rIdx - 3);
          const item = {
            key: `${rIdx}-${cIdx}`,
            tileIdx,
            row: rIdx,
            col: cIdx,
            photo,
            delayMs: Math.round(distFromCenter * 55 + (tileIdx % 5) * 18),
            scatter: seededScatter(tileIdx + 1),
          };
          gridCells.push(item);
          tilesOnly.push(item);
          tileIdx += 1;
        } else {
          gridCells.push({
            key: `${rIdx}-${cIdx}`,
            empty: true,
          });
        }
      });
    });

    return { cells: gridCells, activeTiles: tilesOnly };
  }, []);

  // Tự động bay về ghép thành trái tim ngay lần đầu cuộn tới
  useEffect(() => {
    if (isInView && !hasAutoPlayedRef.current) {
      hasAutoPlayedRef.current = true;
      setAssembled(true);
    }
  }, [isInView]);

  // Ánh sáng dịu luân phiên điểm qua từng mảnh ảnh trong trái tim khi đang ở trên màn hình
  useEffect(() => {
    if (!isInView || !assembled || activeTiles.length === 0 || reducedMotion) {
      return;
    }
    const id = setInterval(() => {
      setSpotlightTile((prev) => (prev + 7) % activeTiles.length);
    }, 2600);
    return () => clearInterval(id);
  }, [isInView, assembled, activeTiles.length, reducedMotion]);

  // Nút bấm cho phép người xem trên điện thoại xem lại cảnh 46 bức ảnh bung ra rồi bay về ghép thành trái tim
  const handleReplayHeart = useCallback(() => {
    playChime();
    if (navigator.vibrate) {
      navigator.vibrate([18, 30, 24]);
    }
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      emitPetalBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
    }
    setAssembled(false);
    setTimeout(() => {
      setAssembled(true);
    }, 420);
  }, []);

  if (PHOTOS.length === 0) return null;

  const currentFeatured = activeTiles[spotlightTile]?.photo || PHOTOS[0];

  return (
    <section
      id="photo-heart"
      ref={sectionRef}
      className="relative mx-auto max-w-3xl overflow-hidden px-3 py-16 sm:px-6 sm:py-24"
    >
      {/* Tiêu đề phần Trái tim ảnh */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
          <span>{CONTENT.heartMosaic.eyebrow}</span>
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.heartMosaic.title}
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-xs text-rose-800/75 sm:text-sm">
          {CONTENT.heartMosaic.subtitle}
        </p>
      </div>

      {/* KHUNG TRÁI TIM GHÉP TỪ 46 BỨC ẢNH */}
      <div
        ref={stageRef}
        className="relative mx-auto mt-10 flex max-w-[380px] flex-col items-center justify-center sm:max-w-[520px]"
      >
        {/* Hào quang hồng phấn & Đường viền trái tim SVG tôn dáng rõ nét trên màn hình điện thoại */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-5 -z-10 flex items-center justify-center"
        >
          <div
            className="h-[88%] w-[92%] rounded-full opacity-70"
            style={{
              background:
                'radial-gradient(circle, rgba(244, 143, 177, 0.36) 0%, rgba(252, 228, 236, 0.16) 52%, transparent 74%)',
            }}
          />
          <svg
            viewBox="0 0 220 200"
            className="absolute inset-0 h-full w-full overflow-visible opacity-55"
          >
            <path
              d="M110 186 C110 186 14 132 14 64 C14 31 40 12 68 12 C88 12 103 24 110 38 C117 24 132 12 152 12 C180 12 206 31 206 64 C206 132 110 186 110 186 Z"
              fill="rgba(255, 240, 245, 0.45)"
              stroke="#f48fb1"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          </svg>
        </div>

        {/* Hoa trang trí 2 bên vai trái tim */}
        <FlowerSVG
          variant="sakura"
          size={40}
          sway={false}
          className="pointer-events-none absolute -top-3 left-2 opacity-80 sm:left-4"
        />
        <FlowerSVG
          variant="cosmos"
          size={38}
          sway={false}
          className="pointer-events-none absolute -top-3 right-2 opacity-80 sm:right-4"
        />

        {/* Lưới 9 cột x 8 hàng tạo khối Trái Tim bằng các tấm Polaroid mini */}
        <div
          className={`grid w-full grid-cols-9 gap-1 p-1.5 sm:gap-1.5 sm:p-2 ${
            assembled && !reducedMotion ? 'heart-mosaic-beat' : ''
          }`}
        >
          {cells.map((cell) => {
            if (cell.empty) {
              return (
                <div key={cell.key} className="aspect-square" aria-hidden="true" />
              );
            }

            const isSpotlit =
              assembled && cell.tileIdx === spotlightTile && !reducedMotion;
            const { x, y, scatterRot, restRot } = cell.scatter;

            const tileTransform =
              assembled || reducedMotion
                ? `translate3d(0px, 0px, 0) rotate(${restRot}deg) scale(${
                    isSpotlit ? 1.16 : 1
                  })`
                : `translate3d(${x}px, ${y}px, 0) rotate(${scatterRot}deg) scale(0.35)`;

            return (
              <button
                key={cell.key}
                type="button"
                data-cursor="photo"
                data-no-burst
                onClick={() => {
                  playPop();
                  setSpotlightTile(cell.tileIdx);
                  onSelectPhoto?.(cell.photo);
                }}
                aria-label={`Mảnh ghép trái tim: ${cell.photo.caption}`}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-[9px] border-[2px] bg-rose-100 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:rounded-xl sm:border-[2.5px] ${
                  isSpotlit
                    ? 'z-20 border-rose-400 shadow-md'
                    : 'z-10 border-white'
                }`}
                style={{
                  transform: tileTransform,
                  opacity: assembled || reducedMotion ? 1 : 0,
                  transition: reducedMotion
                    ? 'none'
                    : `transform 760ms cubic-bezier(0.22, 1, 0.36, 1) ${cell.delayMs}ms, opacity 520ms ease ${cell.delayMs}ms`,
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <img
                  src={cell.photo.thumbSrc || cell.photo.src}
                  alt={cell.photo.caption}
                  width="120"
                  height="120"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Thanh xem nhanh tấm ảnh đang sáng trong trái tim & nút Ghép lại nhịp tim */}
      <div className="mt-7 flex flex-col items-center gap-3">
        {currentFeatured && (
          <button
            type="button"
            data-no-burst
            onClick={() => onSelectPhoto?.(currentFeatured)}
            className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-rose-200/80 bg-white/88 px-3.5 py-1.5 text-left shadow-2xs transition active:scale-95"
          >
            <img
              src={currentFeatured.thumbSrc || currentFeatured.src}
              alt={currentFeatured.caption}
              width="32"
              height="32"
              loading="lazy"
              decoding="async"
              className="h-8 w-8 rounded-full border border-rose-200 object-cover"
            />
            <span className="font-hand pr-1 text-lg text-rose-800 sm:text-xl">
              “{currentFeatured.caption}”
            </span>
          </button>
        )}

        {!reducedMotion && (
          <button
            type="button"
            data-no-burst
            onClick={handleReplayHeart}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/90 px-4 py-2 text-xs font-semibold text-rose-700 shadow-2xs transition hover:bg-rose-100 active:scale-95"
            style={{ WebkitTapHighlightColor: 'transparent' }}
          >
            <Sparkles className="h-3.5 w-3.5 text-rose-500" />
            <span>{CONTENT.heartMosaic.replayButton}</span>
          </button>
        )}
      </div>
    </section>
  );
}
