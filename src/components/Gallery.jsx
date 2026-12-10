import React, { useEffect, useRef } from 'react';
import { CONTENT } from '../config/content';
import { PHOTOS } from '../config/media';
import { getScrollState } from '../hooks/useLenis';
import { useInView } from '../hooks/useInView';
import PolaroidCard from './PolaroidCard';

/**
 * Thư viện ảnh kiểu Polaroid so le:
 * - Tự thích ứng với mọi số lượng ảnh tìm thấy trong src/assets/photos.
 * - Cứ mỗi 5 ảnh có 1 ảnh lớn chiếm 2 cột nổi bật.
 * - Nghiêng-skew rất nhẹ theo vận tốc cuộn và tự hồi về mượt như lò xo.
 */
export default function Gallery({
  onSelectPhoto,
  quality = 'high',
  isTouch = false,
  reducedMotion = false,
  inViewRef,
}) {
  const [sectionViewRef, isInView] = useInView({ threshold: 0.05 });
  const gridRef = useRef(null);

  useEffect(() => {
    // Tắt biến dạng skewY toàn bộ lưới ảnh lớn trên điện thoại để cuộn cảm ứng siêu mượt
    if (isTouch || quality === 'low' || reducedMotion || !isInView) return;

    let rafId = 0;
    let currentSkew = 0;

    const tick = () => {
      const { velocity } = getScrollState();
      const targetSkew = Math.max(-2.6, Math.min(2.6, velocity * 0.16));
      currentSkew += (targetSkew - currentSkew) * 0.12;

      if (gridRef.current) {
        if (Math.abs(currentSkew) < 0.02) {
          gridRef.current.style.transform = 'skewY(0deg)';
        } else {
          gridRef.current.style.transform = `skewY(${currentSkew.toFixed(2)}deg)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (gridRef.current) {
        gridRef.current.style.transform = 'skewY(0deg)';
      }
    };
  }, [isInView, quality, reducedMotion]);

  return (
    <section
      id="gallery"
      ref={(el) => {
        sectionViewRef.current = el;
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28"
    >
      <div className="text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.gallery.eyebrow}
        </span>
        <h2 className="font-display mt-2 text-3xl font-semibold text-rose-950 sm:text-4xl">
          {CONTENT.gallery.title}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-rose-900/75 italic sm:text-base">
          “{CONTENT.gallery.quote}”
        </p>
      </div>

      {PHOTOS.length === 0 ? (
        <div className="mx-auto mt-12 max-w-md rounded-3xl border border-rose-200/80 bg-gradient-to-br from-rose-50 to-pink-50 p-10 text-center">
          <p className="font-hand text-2xl text-rose-600">
            Đang chờ những tấm hình đầu tiên của mình ♡
          </p>
          <p className="mt-2 text-xs text-rose-800/70">
            Hãy thêm ảnh vào thư mục <code>src/assets/photos/</code> nhé.
          </p>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="mt-12 grid grid-cols-2 gap-4 sm:gap-7 md:grid-cols-3"
          style={{ willChange: isTouch || quality === 'low' ? undefined : 'transform' }}
        >
          {PHOTOS.map((photo, idx) => {
            const featured = idx % 5 === 0;
            return (
              <PolaroidCard
                key={photo.id}
                photo={photo}
                featured={featured}
                onOpen={onSelectPhoto}
                quality={quality}
                isTouch={isTouch}
                reducedMotion={reducedMotion}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
