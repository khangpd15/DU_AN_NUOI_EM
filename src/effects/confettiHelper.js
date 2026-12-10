import confetti from 'canvas-confetti';

let cachedShapes = null;

function getEmojiShapes() {
  if (cachedShapes) return cachedShapes;
  try {
    if (typeof confetti.shapeFromText === 'function') {
      cachedShapes = [
        confetti.shapeFromText({ text: '🌸', scalar: 2 }),
        confetti.shapeFromText({ text: '💗', scalar: 2 }),
        confetti.shapeFromText({ text: '✨', scalar: 2 }),
      ];
      return cachedShapes;
    }
  } catch {
    // Fallback nếu trình duyệt cũ không hỗ trợ shapeFromText
  }
  return ['circle', 'star'];
}

// Pháo hoa kỷ niệm tròn 1 năm (bắn 1 lần khi chạm mốc 11/12/2026 00:00)
export function fireAnniversaryConfetti() {
  const emojiShapes = getEmojiShapes();

  confetti({
    particleCount: 45,
    spread: 72,
    origin: { y: 0.62 },
    colors: ['#f48fb1', '#f8bbd0', '#ce93d8', '#ffe082', '#ef5350'],
    shapes: ['circle', 'star'],
  });

  setTimeout(() => {
    confetti({
      particleCount: 22,
      spread: 85,
      scalar: 1.75,
      origin: { y: 0.58 },
      shapes: emojiShapes,
    });
  }, 180);
}

// Pháo hoa nhỏ dịu dàng khi thổi nến ước sinh nhật
export function fireWishConfetti(originX = 0.5, originY = 0.6) {
  const emojiShapes = getEmojiShapes();
  confetti({
    particleCount: 24,
    spread: 58,
    startVelocity: 24,
    origin: { x: originX, y: originY },
    colors: ['#f8bbd0', '#ffe082', '#ce93d8', '#a5d6a7'],
    shapes: ['circle', 'star', ...emojiShapes.slice(0, 1)],
  });
}

// Mưa pháo hoa & emoji hai bên cho nút kết "Gửi một cái ôm 🤍"
export function fireFinaleHugConfetti() {
  const emojiShapes = getEmojiShapes();
  const colors = ['#f48fb1', '#fce4ec', '#e1bee7', '#ffe082', '#ff80ab'];

  const shootSide = (delay, count) => {
    setTimeout(() => {
      confetti({
        particleCount: count,
        angle: 60,
        spread: 58,
        origin: { x: 0.04, y: 0.72 },
        colors,
        shapes: ['circle', 'star'],
      });
      confetti({
        particleCount: count,
        angle: 120,
        spread: 58,
        origin: { x: 0.96, y: 0.72 },
        colors,
        shapes: ['circle', 'star'],
      });
      confetti({
        particleCount: Math.max(10, Math.round(count * 0.55)),
        spread: 95,
        scalar: 1.85,
        startVelocity: 32,
        origin: { x: 0.5, y: 0.65 },
        shapes: emojiShapes,
      });
    }, delay);
  };

  shootSide(0, 32);
  shootSide(420, 26);
  shootSide(900, 24);
}
