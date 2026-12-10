import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Keyboard, Navigation } from 'swiper/modules';
import 'swiper/css';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

/**
 * Slide video trong MediaLightbox:
 * - Phát CÓ TIẾNG (do mở từ thao tác chạm của người dùng), object-fit: contain.
 * - Đầy đủ điều khiển riêng: Play/Pause, thanh tua (seek), Bật/Tắt tiếng.
 * - Tự dừng ngay khi vuốt sang mục khác hoặc đóng Lightbox.
 * - Khi video đang phát và không tắt tiếng -> báo onSoundStateChange(true) để fade nhạc nền về 0.
 */
function LightboxVideoSlide({ item, isActive, onSoundStateChange }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Bật phát có tiếng khi slide trở thành active, tạm dừng khi rời slide
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    if (isActive) {
      v.muted = muted;
      const p = v.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          setPlaying(true);
        }).catch(() => {
          setPlaying(false);
        });
      }
    } else {
      v.pause();
      v.currentTime = 0;
      setPlaying(false);
    }
  }, [isActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // Đồng bộ trạng thái âm thanh với nhạc nền (ducking)
  useEffect(() => {
    if (!isActive) return;
    onSoundStateChange?.(playing && !muted);
  }, [isActive, playing, muted, onSoundStateChange]);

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

  const togglePlay = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play()
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    const next = !muted;
    v.muted = next;
    setMuted(next);
  };

  const handleSeek = (e) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v || !duration) return;
    const nextTime = Number(e.target.value);
    v.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const srcWithFrame = item.src.includes('#') ? item.src : `${item.src}#t=0.1`;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center px-3 sm:px-10">
      <div className="relative flex max-h-[74dvh] w-full max-w-3xl items-center justify-center overflow-hidden rounded-2xl bg-black/60">
        <video
          ref={videoRef}
          playsInline
          preload="metadata"
          poster={item.poster || undefined}
          onClick={togglePlay}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            onSoundStateChange?.(false);
          }}
          className="max-h-[74dvh] w-auto max-w-full cursor-pointer object-contain"
        >
          <source src={srcWithFrame} type="video/mp4" />
        </video>
      </div>

      {/* Thanh điều khiển video tùy biến gọn đẹp, dễ chạm (>=44px) trên iPhone */}
      <div
        data-no-burst
        onClick={(e) => e.stopPropagation()}
        className="swiper-no-swiping mt-3 flex w-full max-w-md items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1.5 text-white"
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Tạm dừng' : 'Phát'}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
        >
          {playing ? (
            <Pause className="h-4 w-4 fill-white" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-white" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.05}
          value={Math.min(currentTime, duration || 1)}
          onChange={handleSeek}
          aria-label="Thanh tua video"
          className="h-1.5 flex-1 cursor-pointer accent-rose-400"
        />

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Bật tiếng video' : 'Tắt tiếng video'}
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-rose-200" />
          ) : (
            <Volume2 className="h-4 w-4 text-white" />
          )}
        </button>
      </div>
    </div>
  );
}

/**
 * MediaLightbox dùng chung cho toàn bộ ảnh và video (ảnh trước, video sau):
 * - Hỗ trợ vuốt trái/phải (Swiper), phím mũi tên, phím Esc, nút đóng lớn >=44px.
 * - Ảnh có hiệu ứng Ken Burns rất nhẹ + cross-fade/scale.
 * - Tự động hạ nhạc nền khi video có tiếng phát và khôi phục khi đóng/chuyển sang ảnh.
 */
export default function MediaLightbox({
  items = [],
  selectedIndex = null,
  onClose,
  onVideoSoundActive,
  quality = 'high',
  reducedMotion = false,
}) {
  const isOpen = selectedIndex !== null && items[selectedIndex] != null;
  const [currentIndex, setCurrentIndex] = useState(selectedIndex ?? 0);
  const swiperRef = useRef(null);

  useEffect(() => {
    if (selectedIndex !== null) {
      setCurrentIndex(selectedIndex);
    } else {
      onVideoSoundActive?.(false);
    }
  }, [selectedIndex, onVideoSoundActive]);

  // Đóng bằng phím Esc
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleSlideChange = useCallback(
    (swiper) => {
      const idx = swiper.activeIndex;
      setCurrentIndex(idx);
      const activeItem = items[idx];
      if (!activeItem || activeItem.type !== 'video') {
        onVideoSoundActive?.(false);
      }
    },
    [items, onVideoSoundActive]
  );

  const currentItem = items[currentIndex] || null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="media-lightbox"
          data-no-burst
          role="dialog"
          aria-modal="true"
          aria-label="Trình xem ảnh và video kỷ niệm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-[80] flex h-[100dvh] w-full flex-col justify-between bg-slate-950/94 text-white select-none"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)',
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
          }}
        >
          {/* Thanh đỉnh: số thứ tự (vd 3/18) + nút Đóng >= 44px */}
          <div className="relative z-20 flex items-center justify-between px-4 sm:px-7">
            <span className="rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-medium tracking-wider text-rose-100 tabular-nums">
              {currentIndex + 1} / {items.length}
            </span>

            <button
              type="button"
              onClick={() => {
                onVideoSoundActive?.(false);
                onClose?.();
              }}
              aria-label="Đóng trình xem"
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Khu vực vuốt Swiper ở giữa */}
          <div className="relative flex min-h-0 flex-1 items-center">
            <Swiper
              modules={[Keyboard, Navigation]}
              initialSlide={selectedIndex}
              keyboard={{ enabled: true }}
              spaceBetween={20}
              slidesPerView={1}
              onSwiper={(s) => {
                swiperRef.current = s;
              }}
              onSlideChange={handleSlideChange}
              className="h-full w-full"
            >
              {items.map((item, idx) => {
                const slideActive = idx === currentIndex;
                return (
                  <SwiperSlide
                    key={item.id}
                    className="flex h-full w-full items-center justify-center"
                  >
                    {item.type === 'photo' ? (
                      <div className="flex h-full w-full items-center justify-center px-4 sm:px-14">
                        <motion.div
                          layoutId={
                            slideActive && idx === selectedIndex && quality !== 'low'
                              ? `media-${item.id}`
                              : undefined
                          }
                          initial={{ opacity: 0.6, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.35 }}
                          className="overflow-hidden rounded-2xl shadow-2xl"
                        >
                          <img
                            src={item.src}
                            alt={item.caption}
                            className={`max-h-[75dvh] w-auto max-w-full object-contain ${
                              slideActive && !reducedMotion
                                ? 'lightbox-ken-burns'
                                : ''
                            }`}
                          />
                        </motion.div>
                      </div>
                    ) : (
                      <LightboxVideoSlide
                        item={item}
                        isActive={slideActive}
                        onSoundStateChange={onVideoSoundActive}
                      />
                    )}
                  </SwiperSlide>
                );
              })}
            </Swiper>

            {/* Nút điều hướng trái / phải trên màn hình lớn */}
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  aria-label="Mục trước"
                  className="absolute left-4 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/25 md:flex"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  aria-label="Mục tiếp theo"
                  className="absolute right-4 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/25 md:flex"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {/* Caption chữ viết tay bên dưới */}
          <div className="relative z-20 px-6 pt-2 text-center">
            <AnimatePresence mode="wait">
              <motion.p
                key={currentItem?.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="font-hand text-2xl text-rose-100 sm:text-3xl"
              >
                {currentItem?.caption}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
