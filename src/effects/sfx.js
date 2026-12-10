// ============================================================================
// TỔNG HỢP ÂM THANH HIỆU ỨNG BẰNG WEB AUDIO API (KHÔNG CẦN FILE ÂM THANH RỜI)
// Âm lượng dịu nhẹ, tuân theo nút tắt tiếng chung của trang.
// ============================================================================

let audioCtx = null;
let sfxMuted = false;

export function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  return audioCtx;
}

export function setSfxMuted(muted) {
  sfxMuted = Boolean(muted);
}

export function isSfxMuted() {
  return sfxMuted;
}

function ensureRunning() {
  if (sfxMuted) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

// Tiếng chuông gió pha lê dịu nhẹ khi mở thiệp Intro hoặc ước sinh nhật
export function playChime() {
  const ctx = ensureRunning();
  if (!ctx) return;

  const notes = [587.33, 739.99, 880, 1174.66]; // D5 - F#5 - A5 - D6
  const now = ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + i * 0.085;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.075, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 1.2);
  });
}

// Tiếng "pop" mềm như cánh hoa bung nở khi chạm màn hình hoặc lật thẻ
export function playPop() {
  const ctx = ensureRunning();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.065);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.12);
}

// Tiếng nhịp tim trầm ấm khi chạm vào trái tim ở bộ đếm
export function playHeartbeatSound() {
  const ctx = ensureRunning();
  if (!ctx) return;

  const now = ctx.currentTime;
  [0, 0.16].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + offset;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(idx === 0 ? 95 : 82, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(idx === 0 ? 0.09 : 0.065, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  });
}

// Tiếng lấp lánh nhẹ cho Easter Egg & nút Gửi một cái ôm
export function playSparkleSound() {
  const ctx = ensureRunning();
  if (!ctx) return;

  const freqs = [880, 1108.73, 1318.51, 1760];
  const now = ctx.currentTime;

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + idx * 0.055;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.045, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.48);
  });
}

// Tiếng gió thổi nhẹ mềm mại cho bông bồ công anh (DandelionWish)
export function playBreeze() {
  const ctx = ensureRunning();
  if (!ctx) return;

  const duration = 1.35;
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Tạo pink-ish noise êm tai thay vì white noise gắt
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2) * 0.45;
  }

  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(380, now);
  filter.frequency.exponentialRampToValueAtTime(760, now + 0.55);
  filter.frequency.exponentialRampToValueAtTime(320, now + duration);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.085, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + duration + 0.05);
}
