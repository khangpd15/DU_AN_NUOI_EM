import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useInView } from '../hooks/useInView';

// Độ nghiêng nhẹ cố định theo chỉ số để tự nhiên như ảnh Polaroid bày trên bàn
const TILTS = [-2.4, 1.8, -1.5, 2.5, -0.9, 2.1, -2.2, 1.4, -1.8, 2.3];

/**
 * Thẻ ảnh Polaroid:
 * - Hiệu ứng "tráng phim" mượt trên iPhone: dùng lớp phủ kem-sepia giảm opacity dần thay vì animate filter.
 * - Nghiêng 3D (tilt) theo vị trí con trỏ/ngón tay kèm vệt sáng bóng (glare) lướt qua.
 * - Hỗ trợ shared layoutId để mở mượt vào MediaLightbox.
 */
export default function PolaroidCard({
  photo,
  featured = false,
  onOpen,
  quality = 'high',
  isTouch = false,
  reducedMotion = false,
}) {
  const [cardRef, developed] = useInView({ threshold: 0.18, once: true });
  const innerRef = useRef(null);
  const glareRef = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);

  const baseRotate = TILTS[photo.index % TILTS.length];
  // Chỉ bật nghiêng 3D theo con trỏ trên Desktop để thao tác vuốt cuộn trên điện thoại mượt 100%
  const enable3D = !isTouch && quality !== 'low' && !reducedMotion;

  const handlePointerMove = (e) => {
    if (!enable3D || !innerRef.current) return;
    const rect = innerRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);

    const rotY = (px - 0.5) * 11;
    const rotX = (0.5 - py) * 11;

    innerRef.current.style.transform = `perspective(800px) rotateX(${rotX.toFixed(
      2
    )}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${(baseRotate * 0.4).toFixed(
      2
    )}deg) scale3d(1.02, 1.02, 1.02)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = '0.38';
      glareRef.current.style.transform = `translate3d(${((px - 0.5) * 70).toFixed(
        1
      )}%, ${((py - 0.5) * 70).toFixed(1)}%, 0)`;
    }
  };

  const resetTilt = () => {
    if (!innerRef.current) return;
    innerRef.current.style.transform = `perspective(800px) rotateX(0deg) rotateY(0deg) rotateZ(${baseRotate}deg) scale3d(1, 1, 1)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className={featured ? 'col-span-2' : 'col-span-1'}
    >
      <button
        type="button"
        data-cursor="photo"
        data-no-burst
        onClick={() => onOpen?.(photo)}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerUp={resetTilt}
        aria-label={`Xem ảnh: ${photo.caption}`}
        className="block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        <div
          ref={innerRef}
          className="relative rounded-2xl border border-rose-100/90 bg-white p-2.5 pb-4 shadow-sm transition-transform duration-300 ease-out sm:rounded-3xl sm:p-3.5 sm:pb-5"
          style={{
            transform: `rotateZ(${baseRotate}deg)`,
            willChange: enable3D ? 'transform' : undefined,
          }}
        >
          {/* Khung ảnh bên trong */}
          <div
            className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-br from-rose-100 via-pink-50 to-amber-50 sm:rounded-2xl ${
              featured ? 'aspect-[16/11] sm:aspect-[16/10]' : 'aspect-[4/5]'
            }`}
          >
            {!imgFailed ? (
              <img
                src={photo.src}
                alt={photo.caption}
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover transition-opacity duration-1000 ${
                  developed ? 'opacity-100' : 'opacity-35'
                }`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center p-4 text-center text-xs text-rose-400">
                Kỷ niệm ngọt ngào ♡
              </div>
            )}

            {/* Lớp phủ "tráng phim" sepia ấm mờ dần bằng opacity (nhẹ cho iPhone Safari) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out"
              style={{
                background:
                  'linear-gradient(135deg, rgba(244, 224, 198, 0.88) 0%, rgba(226, 196, 182, 0.82) 100%)',
                opacity: developed || reducedMotion ? 0 : 0.88,
              }}
            />

            {/* Vệt sáng bóng (glare) khi nghiêng 3D */}
            {enable3D && (
              <div
                ref={glareRef}
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1/2 opacity-0 transition-opacity duration-300"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 58%)',
                }}
              />
            )}
          </div>

          {/* Dòng chú thích chữ viết tay dưới chân Polaroid */}
          <p className="font-hand mt-3 px-1 text-center text-lg leading-snug text-rose-900/90 sm:text-xl">
            {photo.caption}
          </p>
        </div>
      </button>
    </motion.div>
  );
}
