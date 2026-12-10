import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useMagnetic } from '../hooks/useMagnetic';

/**
 * Nút bật/tắt nhạc cố định ở góc phải trên (chừa safe-area iPhone),
 * có equalizer mini nhấp nhô mượt bằng transform scaleY khi đang phát.
 */
export default function MusicToggle({
  isPlaying,
  isMuted,
  onToggle,
  isTouch = false,
  quality = 'high',
}) {
  const { ref, magneticProps } = useMagnetic({
    disabled: isTouch || quality === 'low',
    strength: 0.25,
  });

  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      {...magneticProps}
      aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
      title={isMuted ? 'Bật nhạc nền' : 'Tắt nhạc nền'}
      className={`fixed z-50 flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-rose-200/80 px-3.5 py-2 text-rose-700 shadow-sm transition-transform duration-200 active:scale-95 ${
        quality === 'low'
          ? 'bg-white/95'
          : 'bg-white/75 backdrop-blur-md'
      }`}
      style={{
        top: 'calc(env(safe-area-inset-top, 0px) + 14px)',
        right: 'calc(env(safe-area-inset-right, 0px) + 14px)',
      }}
    >
      {isMuted ? (
        <VolumeX className="h-4 w-4 text-rose-400" />
      ) : (
        <Volume2 className="h-4 w-4 text-rose-600" />
      )}

      {/* Equalizer 4 cột nhấp nhô bằng scaleY */}
      <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden="true">
        {[0, 1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`w-[2.5px] rounded-full bg-rose-500 transition-transform duration-300 ${
              isPlaying && !isMuted ? `eq-bar eq-bar-${bar + 1}` : 'h-1.5 opacity-40'
            }`}
            style={{
              height: '13px',
              transformOrigin: 'bottom',
              transform: isPlaying && !isMuted ? undefined : 'scaleY(0.3)',
            }}
          />
        ))}
      </span>
    </button>
  );
}
