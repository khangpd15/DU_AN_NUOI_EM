import React, { useMemo } from 'react';

// Tạo ảnh PNG noise tĩnh 64x64 đúng 1 lần (tránh hoàn toàn bộ lọc SVG <feTurbulence> gây lag nặng trên Safari)
let cachedNoiseUrl = null;
function getStaticNoiseDataUrl() {
  if (cachedNoiseUrl) return cachedNoiseUrl;
  if (typeof document === 'undefined') return '';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.createImageData(64, 64);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    cachedNoiseUrl = `url(${canvas.toDataURL('image/png')})`;
    return cachedNoiseUrl;
  } catch {
    return '';
  }
}

export default function GrainOverlay({ quality = 'high', isTouch = false }) {
  // Chỉ bật trên Desktop tầng high để tiết kiệm 1 lớp composite toàn màn hình trên điện thoại
  const bgImage = useMemo(() => {
    if (quality !== 'high' || isTouch) return '';
    return getStaticNoiseDataUrl();
  }, [quality, isTouch]);

  if (quality !== 'high' || isTouch || !bgImage) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 opacity-[0.032]"
      style={{
        backgroundImage: bgImage,
        backgroundRepeat: 'repeat',
        backgroundSize: '96px 96px',
      }}
    />
  );
}
