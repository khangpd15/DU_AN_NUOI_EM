import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Play, Volume2 } from 'lucide-react';

/**
 * Thẻ video tỷ lệ 9:16 khung điện thoại:
 * - Tự phát câm (muted, playsInline, loop, preload="metadata", #t=0.1) khi là thẻ active.
 * - Viền conic-gradient xoay mượt bằng transform quanh thẻ đang phát.
 * - Nghiêng 3D nhẹ theo ngón tay/con trỏ.
 * - Tắt tự phát khi saveData hoặc prefers-reduced-motion.
 */
export default function VideoCard({
  video,
  isActive = false,
  canAutoplay = true,
  onVisibilityRatio,
  onOpen,
  quality = 'high',
  reducedMotion = false,
}) {
  const cardRef = useRef(null);
  const tiltRef = useRef(null);
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasError, setHasError] = useState(false);

  // Theo dõi tỷ lệ hiển thị với ngưỡng quanh 0.6 để báo cho VideoMoments chọn đúng 1 video chạy
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        onVisibilityRatio?.(
          video.id,
          entry.isIntersecting ? entry.intersectionRatio : 0
        );
      },
      { threshold: [0, 0.35, 0.6, 0.85] }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      onVisibilityRatio?.(video.id, 0);
    };
  }, [video.id, onVisibilityRatio]);

  // Điều khiển play / pause theo cờ isActive (mỗi lúc chỉ 1 video được phép chạy)
  useEffect(() => {
    const v = videoRef.current;
    if (!v || hasError) return;

    const tryPlay = async () => {
      try {
        v.muted = true;
        const p = v.play();
        if (p && typeof p.then === 'function') {
          await p;
        }
        setIsPlaying(true);
      } catch {
        // Bị trình duyệt chặn tự phát (Chế độ nguồn điện thấp iOS...) -> hiện nút Play êm ái
        setIsPlaying(false);
      }
    };

    if (isActive && canAutoplay) {
      tryPlay();
    } else {
      v.pause();
      setIsPlaying(false);
    }
  }, [isActive, canAutoplay, hasError]);

  // Tạm dừng và giải phóng tài nguyên khi unmount
  useEffect(() => {
    const v = videoRef.current;
    return () => {
      if (v) {
        try {
          v.pause();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const enable3D = quality !== 'low' && !reducedMotion;

  const handlePointerMove = (e) => {
    if (!enable3D || !tiltRef.current) return;
    const rect = tiltRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    const rotY = (px - 0.5) * 9;
    const rotX = (0.5 - py) * 9;
    tiltRef.current.style.transform = `perspective(900px) rotateX(${rotX.toFixed(
      2
    )}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
  };

  const resetTilt = () => {
    if (!tiltRef.current) return;
    tiltRef.current.style.transform =
      'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress(Math.min(1, v.currentTime / v.duration));
  };

  const videoSrcWithTime = video.src.includes('#')
    ? video.src
    : `${video.src}#t=0.1`;

  return (
    <div
      ref={cardRef}
      className="w-[78vw] max-w-[295px] shrink-0 snap-center md:w-[270px] lg:w-[285px]"
    >
      <button
        type="button"
        data-cursor="video"
        data-no-burst
        onClick={() => onOpen?.(video)}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onPointerUp={resetTilt}
        aria-label={`Phát video có tiếng: ${video.caption}`}
        className="group block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        <div
          ref={tiltRef}
          className="relative rounded-[34px] p-[3px] transition-transform duration-300 ease-out"
          style={{ willChange: enable3D ? 'transform' : undefined }}
        >
          {/* Viền conic-gradient xoay chậm phát sáng quanh thẻ đang phát */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[34px] transition-opacity duration-500 ${
              isPlaying ? 'opacity-100' : 'opacity-35'
            }`}
          >
            <div
              className={`absolute -inset-[55%] ${
                isPlaying && !reducedMotion ? 'conic-ring-spin' : ''
              }`}
              style={{
                background:
                  'conic-gradient(from 0deg, #f8bbd0, #ec5b86, #ce93d8, #fde68a, #f8bbd0)',
              }}
            />
          </div>

          {/* Khung kiểu điện thoại tỷ lệ 9:16 cố định để không nhảy layout */}
          <motion.div
            layoutId={quality === 'low' ? undefined : `media-${video.id}`}
            className="relative aspect-[9/16] w-full overflow-hidden rounded-[31px] border-[4px] border-white bg-gradient-to-br from-rose-200 via-pink-100 to-purple-100 shadow-md"
          >
            {/* Rãnh loa nhỏ kiểu điện thoại ở cạnh trên */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-1/2 z-20 h-1.5 w-14 -translate-x-1/2 rounded-full bg-black/30"
            />

            {!hasError ? (
              <video
                ref={videoRef}
                muted
                playsInline
                loop
                preload="metadata"
                poster={video.poster || undefined}
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onError={() => setHasError(true)}
                className="h-full w-full object-cover"
              >
                <source src={videoSrcWithTime} type="video/mp4" />
              </video>
            ) : (
              <div className="flex h-full w-full items-center justify-center p-6 text-center text-xs text-rose-700">
                Chạm để mở khoảnh khắc này ♡
              </div>
            )}

            {/* Phủ gradient nhẹ ở đáy thẻ để đọc rõ caption và thanh tiến độ */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 via-black/20 to-transparent"
            />

            {/* Nút Play nổi ở giữa khi đang dừng hoặc nhắc mở tiếng */}
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div
                className={`flex h-13 w-13 items-center justify-center rounded-full border border-white/70 bg-black/35 text-white transition-all duration-300 ${
                  isPlaying
                    ? 'scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-95'
                    : 'scale-100 opacity-95'
                }`}
              >
                <Play className="ml-0.5 h-5 w-5 fill-white" />
              </div>
            </div>

            {/* Nhãn nhỏ góc phải báo chạm để nghe tiếng */}
            <div className="pointer-events-none absolute top-3.5 right-3.5 z-20 flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[10px] font-medium text-white/90">
              <Volume2 className="h-3 w-3" />
              <span>Chạm nghe</span>
            </div>

            {/* Caption + Thanh tiến độ mảnh dưới đáy khung */}
            <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-20">
              <p className="font-hand text-xl leading-snug text-white drop-shadow-xs">
                {video.caption}
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full origin-left rounded-full bg-rose-300"
                  style={{
                    transform: `scaleX(${progress.toFixed(3)})`,
                    willChange: 'transform',
                  }}
                />
              </div>
            </div>
          </motion.div>
        </div>
      </button>
    </div>
  );
}
