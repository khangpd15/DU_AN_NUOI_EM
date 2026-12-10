import React, { useEffect, useRef, useState } from 'react';
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';

const VERTEX = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uRipple;
  uniform vec2 uRes;
  uniform vec2 uImgRes;
  varying vec2 vUv;

  // Giữ tỷ lệ object-fit: cover cho texture ảnh
  vec2 coverUv(vec2 uv, vec2 screenSize, vec2 imgSize) {
    float sRatio = screenSize.x / max(screenSize.y, 1.0);
    float iRatio = imgSize.x / max(imgSize.y, 1.0);
    vec2 scale = sRatio > iRatio
      ? vec2(1.0, iRatio / sRatio)
      : vec2(sRatio / iRatio, 1.0);
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = coverUv(vUv, uRes, uImgRes);
    vec2 diff = vUv - uMouse;
    diff.x *= uRes.x / max(uRes.y, 1.0);
    float dist = length(diff);

    // Sóng gợn nước lan nhẹ quanh điểm chạm / chuột
    float wave = sin(dist * 34.0 - uTime * 5.2) * exp(-dist * 7.5) * uRipple;
    vec2 dir = dist > 0.0001 ? normalize(diff) : vec2(0.0);
    vec2 displacedUv = clamp(uv + dir * wave * 0.018, 0.002, 0.998);

    gl_FragColor = texture2D(tMap, displacedUv);
  }
`;

/**
 * [TÙY CHỌN] Hiệu ứng gợn nước WebGL siêu nhẹ bằng ogl cho ảnh nền Hero.
 * Chỉ bật ở tầng quality === "high", tự tạm dừng khi cuộn qua khỏi Hero hoặc ẩn tab.
 */
export default function HeroWaterShader({ src, active = true }) {
  const wrapRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!src || !wrapRef.current) return;

    let renderer;
    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 2),
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    const container = wrapRef.current;
    gl.canvas.style.width = '100%';
    gl.canvas.style.height = '100%';
    gl.canvas.style.display = 'block';
    container.appendChild(gl.canvas);

    const texture = new Texture(gl, {
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
    });

    const img = new Image();
    img.crossOrigin = 'anonymous';
    let imgW = 1200;
    let imgH = 1600;

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX,
      fragment: FRAGMENT,
      uniforms: {
        tMap: { value: texture },
        uMouse: { value: [0.5, 0.5] },
        uTime: { value: 0 },
        uRipple: { value: 0 },
        uRes: { value: [container.clientWidth || 1, container.clientHeight || 1] },
        uImgRes: { value: [imgW, imgH] },
      },
    });

    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      program.uniforms.uRes.value = [w, h];
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    let rippleStrength = 0;
    const pointer = { x: 0.5, y: 0.5 };

    const onPointer = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = 1.0 - (e.clientY - rect.top) / rect.height;
      program.uniforms.uMouse.value = [pointer.x, pointer.y];
      rippleStrength = Math.min(1, rippleStrength + 0.45);
    };

    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });

    let destroyed = false;
    img.onload = () => {
      if (destroyed) return;
      imgW = img.naturalWidth || 1200;
      imgH = img.naturalHeight || 1600;
      texture.image = img;
      program.uniforms.uImgRes.value = [imgW, imgH];
      setReady(true);
    };
    img.src = src;

    let rafId = 0;
    const start = performance.now();

    const update = (now) => {
      if (destroyed) return;
      if (!document.hidden && active) {
        program.uniforms.uTime.value = (now - start) * 0.001;
        rippleStrength *= 0.94;
        program.uniforms.uRipple.value = rippleStrength;
        renderer.render({ scene: mesh });
      }
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
      if (gl.canvas && gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [src, active]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
        ready ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
