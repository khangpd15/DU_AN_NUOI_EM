import { CONTENT } from './content';

// Nạp động toàn bộ ảnh gốc trong src/assets/photos (không lấy thư mục con thumbs)
const rawPhotos = import.meta.glob(
  '../assets/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { query: '?url', import: 'default', eager: true }
);

// Nạp động ảnh thumbnail ~200px (tùy chọn) cho huy chương OrbitGarden, tâm hoa MonthlyGarden & HeartMosaic
const rawPhotoThumbs = import.meta.glob(
  '../assets/photos/thumbs/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  { query: '?url', import: 'default', eager: true }
);

// Nạp động toàn bộ video và ảnh bìa tùy chọn trong src/assets/videos
const rawVideos = import.meta.glob(
  '../assets/videos/*.{mp4,webm,MP4,WEBM}',
  { query: '?url', import: 'default', eager: true }
);

const rawVideoPosters = import.meta.glob(
  '../assets/videos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { query: '?url', import: 'default', eager: true }
);

// Nạp nhạc nền tùy chọn trong src/assets/music
const rawMusic = import.meta.glob(
  '../assets/music/*.{mp3,m4a,ogg,wav,MP3,M4A,OGG,WAV}',
  { query: '?url', import: 'default', eager: true }
);

function getBaseName(path) {
  const file = path.split('/').pop() || path;
  return file.replace(/\.[^/.]+$/, '');
}

function getFileName(path) {
  return path.split('/').pop() || path;
}

const thumbByFileName = {};
for (const [path, url] of Object.entries(rawPhotoThumbs)) {
  thumbByFileName[getFileName(path).toLowerCase()] = url;
}

// Sắp xếp tự nhiên theo tên file (01.jpg, 02.jpg, ..., 15.jpg)
export const PHOTOS = Object.entries(rawPhotos)
  .sort(([a], [b]) =>
    getFileName(a).localeCompare(getFileName(b), undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  )
  .map(([path, url], index) => {
    const fileKey = getFileName(path).toLowerCase();
    return {
      id: `photo-${index + 1}`,
      type: 'photo',
      index,
      name: getBaseName(path),
      src: url,
      thumbSrc: thumbByFileName[fileKey] || url,
      caption:
        CONTENT.gallery.captions[index] || CONTENT.gallery.fallbackCaption,
    };
  });

const posterByBase = {};
for (const [path, url] of Object.entries(rawVideoPosters)) {
  posterByBase[getBaseName(path).toLowerCase()] = url;
}

export const VIDEOS = Object.entries(rawVideos)
  .sort(([a], [b]) =>
    getFileName(a).localeCompare(getFileName(b), undefined, {
      numeric: true,
      sensitivity: 'base',
    })
  )
  .map(([path, url], index) => {
    const base = getBaseName(path);
    return {
      id: `video-${index + 1}`,
      type: 'video',
      index,
      name: base,
      src: url,
      poster: posterByBase[base.toLowerCase()] || null,
      caption:
        CONTENT.videos.captions[index] || CONTENT.videos.fallbackCaption,
    };
  });

// Danh sách gộp dùng cho MediaLightbox (ảnh trước, video sau)
export const ALL_MEDIA = [...PHOTOS, ...VIDEOS];

const musicEntries = Object.entries(rawMusic).sort(([a], [b]) => {
  const aIsSong = /song\./i.test(a) ? -1 : 1;
  const bIsSong = /song\./i.test(b) ? -1 : 1;
  return aIsSong - bIsSong;
});

export const MUSIC_URL = musicEntries.length > 0 ? musicEntries[0][1] : null;
