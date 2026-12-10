// ============================================================================
// KHUYẾN NGHỊ CHUẨN VIDEO TỐI ƯU CHO IPHONE SAFARI:
// - Định dạng: MP4 (video codec H.264 + audio codec AAC, yuv420p, faststart)
// - Độ phân giải: tối đa 720p
// - Thời lượng: mỗi clip tối đa 20 giây
// - Dung lượng: mỗi file dưới 10MB
// ============================================================================

import React, { useCallback, useRef, useState } from 'react';
import { CONTENT } from '../config/content';
import { VIDEOS } from '../config/media';
import VideoCard from './VideoCard';

export default function VideoMoments({
  onSelectVideo,
  quality = 'high',
  isTouch = false,
  saveData = false,
  reducedMotion = false,
  lightboxOpen = false,
  inViewRef,
}) {
  const ratiosRef = useRef({});
  const [activeVideoId, setActiveVideoId] = useState(null);

  // Chọn duy nhất 1 thẻ có tỷ lệ hiển thị cao nhất và đạt ngưỡng >= 0.6 để phát
  const handleVisibilityRatio = useCallback((id, ratio) => {
    ratiosRef.current[id] = ratio;
    let bestId = null;
    let bestRatio = 0.58; // Ngưỡng ~0.6 theo yêu cầu

    for (const [vid, r] of Object.entries(ratiosRef.current)) {
      if (r >= bestRatio) {
        bestRatio = r;
        bestId = vid;
      }
    }
    setActiveVideoId(bestId);
  }, []);

  // Thư mục video trống thì ẩn toàn bộ section video, không báo lỗi
  if (VIDEOS.length === 0) return null;

  const canAutoplay = !saveData && !reducedMotion && !lightboxOpen;

  return (
    <section
      id="video-moments"
      ref={(el) => {
        if (typeof inViewRef === 'function') inViewRef(el);
        else if (inViewRef) inViewRef.current = el;
      }}
      className="relative mx-auto max-w-6xl py-20 sm:py-28"
    >
      <div className="px-5 text-center">
        <span className="text-xs font-semibold tracking-[0.2em] text-rose-500 uppercase">
          {CONTENT.videos.eyebrow}
        </span>
        <h2 className="font-hand mt-2 text-4xl text-rose-800 sm:text-5xl">
          {CONTENT.videos.title}
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-sm text-rose-900/75 sm:text-base">
          {CONTENT.videos.subtitle}
        </p>
      </div>

      {/* Mobile: dải cuộn ngang scroll-snap mỗi thẻ ~78vw lộ thẻ kế tiếp; Desktop: hàng ngang căn giữa */}
      <div className="no-scrollbar mt-11 flex snap-x snap-mandatory gap-5 overflow-x-auto px-[11vw] pb-4 md:justify-center md:gap-8 md:overflow-visible md:px-6">
        {VIDEOS.map((video) => (
          <VideoCard
            key={video.id}
            video={video}
            isActive={activeVideoId === video.id && !lightboxOpen}
            canAutoplay={canAutoplay}
            onVisibilityRatio={handleVisibilityRatio}
            onOpen={onSelectVideo}
            quality={quality}
            isTouch={isTouch}
            reducedMotion={reducedMotion}
          />
        ))}
      </div>
    </section>
  );
}
