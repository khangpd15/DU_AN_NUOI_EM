import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Bus vận tốc cuộn toàn cục để các hiệu ứng đọc trực tiếp trong rAF mà không gây re-render React
const scrollStore = {
  velocity: 0,
  direction: 1,
  progress: 0,
  scroll: 0,
  lenis: null,
  listeners: new Set(),
};

export function getScrollState() {
  return scrollStore;
}

export function subscribeScroll(fn) {
  scrollStore.listeners.add(fn);
  return () => scrollStore.listeners.delete(fn);
}

/**
 * Khởi tạo Lenis smooth scroll, đồng bộ với GSAP ticker & ScrollTrigger.
 * Tắt tự động khi prefers-reduced-motion hoặc khi khóa cuộn (Intro chưa mở / Lightbox đang mở).
 */
export function useLenis({ enabled = true, locked = false, reducedMotion = false }) {
  const lenisRef = useRef(null);

  useEffect(() => {
    // Fallback cuộn gốc của trình duyệt khi tắt Lenis / reducedMotion
    if (!enabled || reducedMotion) {
      const onNativeScroll = () => {
        const y = window.scrollY || window.pageYOffset || 0;
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const dy = y - scrollStore.scroll;
        scrollStore.velocity = dy * 0.4;
        if (Math.abs(dy) > 0.5) {
          scrollStore.direction = dy > 0 ? 1 : -1;
        }
        scrollStore.scroll = y;
        scrollStore.progress = Math.min(1, Math.max(0, y / max));
        scrollStore.listeners.forEach((fn) => fn(scrollStore));
      };

      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => window.removeEventListener('scroll', onNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false, // Giữ cuộn cảm ứng gốc mượt tự nhiên trên iPhone Safari
      touchMultiplier: 1.0,
    });

    lenisRef.current = lenis;
    scrollStore.lenis = lenis;

    lenis.on('scroll', (e) => {
      scrollStore.velocity = e.velocity || 0;
      if (e.direction) scrollStore.direction = e.direction;
      scrollStore.scroll = e.scroll || 0;
      scrollStore.progress = e.progress || 0;
      ScrollTrigger.update();
      scrollStore.listeners.forEach((fn) => fn(scrollStore));
    });

    // Đồng bộ vòng lặp Lenis với GSAP ticker
    const updateTicker = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
      scrollStore.lenis = null;
    };
  }, [enabled, reducedMotion]);

  // Khóa / mở khóa cuộn nền khi Intro hoặc MediaLightbox mở
  useEffect(() => {
    const lenis = lenisRef.current;
    if (locked) {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      lenis?.start();
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      // Làm mới vị trí ScrollTrigger sau khi mở khóa
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [locked]);

  return lenisRef;
}
