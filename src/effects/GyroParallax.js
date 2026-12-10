// ============================================================================
// GYRO PARALLAX & LẮC ĐIỆN THOẠI (SHAKE EASTER EGG) CHO IPHONE SAFARI
// Lưu ý iOS 13+: requestPermission() PHẢI gọi trực tiếp trong sự kiện chạm của người dùng.
// ============================================================================

const gyroState = {
  x: 0, // -1 .. 1
  y: 0, // -1 .. 1
  active: false,
  listeners: new Set(),
  shakeListeners: new Set(),
};

let bound = false;
let lastShakeMs = 0;
let lastAcc = { x: null, y: null, z: null };

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function handleOrientation(e) {
  if (e.gamma == null || e.beta == null) return;
  // gamma: nghiêng trái/phải (-45..45), beta: nghiêng trước/sau (20..70 là tư thế cầm máy tự nhiên)
  const nx = clamp(e.gamma / 30, -1, 1);
  const ny = clamp((e.beta - 45) / 30, -1, 1);

  gyroState.x += (nx - gyroState.x) * 0.16;
  gyroState.y += (ny - gyroState.y) * 0.16;
  gyroState.active = true;

  gyroState.listeners.forEach((fn) => fn(gyroState.x, gyroState.y));
}

function handleMotion(e) {
  const acc = e.accelerationIncludingGravity || e.acceleration;
  if (!acc || acc.x == null) return;

  if (lastAcc.x !== null) {
    const dx = Math.abs(acc.x - lastAcc.x);
    const dy = Math.abs(acc.y - lastAcc.y);
    const dz = Math.abs(acc.z - lastAcc.z);

    if (dx + dy + dz > 27) {
      const now = Date.now();
      if (now - lastShakeMs > 3500) {
        lastShakeMs = now;
        gyroState.shakeListeners.forEach((fn) => fn());
      }
    }
  }

  lastAcc = { x: acc.x, y: acc.y, z: acc.z };
}

function attachSensorListeners() {
  if (bound || typeof window === 'undefined') return;
  bound = true;
  window.addEventListener('deviceorientation', handleOrientation, { passive: true });
  window.addEventListener('devicemotion', handleMotion, { passive: true });
}

/**
 * Gọi NGAY TRONG thao tác chạm ở Intro để xin quyền cảm biến trên iPhone Safari.
 * Nếu bị từ chối hoặc trình duyệt không hỗ trợ thì bỏ qua êm, tuyệt đối không báo lỗi.
 */
export async function requestMotionSensorsPermission() {
  if (typeof window === 'undefined') return false;

  try {
    let granted = true;

    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      const res = await DeviceOrientationEvent.requestPermission();
      granted = res === 'granted';
    }

    if (
      typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function'
    ) {
      try {
        await DeviceMotionEvent.requestPermission();
      } catch {
        // Bỏ qua êm nếu riêng devicemotion bị từ chối
      }
    }

    if (granted) {
      attachSensorListeners();
    }
    return granted;
  } catch {
    return false;
  }
}

export function subscribeGyro(fn) {
  // Trên Android / thiết bị không cần requestPermission, tự gắn listener nhẹ
  if (
    typeof window !== 'undefined' &&
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission !== 'function'
  ) {
    attachSensorListeners();
  }
  gyroState.listeners.add(fn);
  return () => gyroState.listeners.delete(fn);
}

export function subscribeShake(fn) {
  gyroState.shakeListeners.add(fn);
  return () => gyroState.shakeListeners.delete(fn);
}
