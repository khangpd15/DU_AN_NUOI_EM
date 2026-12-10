import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Ngăn thanh địa chỉ iPhone Safari co giãn gây tính toán lại toàn bộ layout khi đang cuộn
ScrollTrigger.config({
  ignoreMobileResize: true,
});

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
 * Quản lý cuộn mượt:
 * - Trên Desktop: bật Lenis đồng bộ với GSAP ticker.
 * - Trên Điện thoại cảm ứng (isTouch): dùng cuộn phần cứng gốc 60/120Hz của iOS/Android
 *   kết hợp bộ đo vận tốc gộp theo rAF để loại bỏ hoàn toàn hiện tượng khựng/trễ cuộn.
 */
export function useLenis({
  enabled = true,
  isTouch = false,
  locked = false,
  reducedMotion = false,
}) {
  const lenisRef = useRef(null);

  useEffect(() => {
    if (!enabled || isTouch || reducedMotion) {
      let ticking = false;
      let decayTimer = 0;

      const updateNative = () => {
        ticking = false;
        const y = window.scrollY || window.pageYOffset || 0;
        const max = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const dy = y - scrollStore.scroll;
        scrollStore.velocity = Math.max(-18, Math.min(18, dy * 0.25));
        if (Math.abs(dy) > 0.5) {
          scrollStore.direction = dy > 0 ? 1 : -1;
        }
        scrollStore.scroll = y;
        scrollStore.progress = Math.min(1, Math.max(0, y / max));
        scrollStore.listeners.forEach((fn) => fn(scrollStore));

        clearTimeout(decayTimer);
        decayTimer = window.setTimeout(() => {
          scrollStore.velocity = 0;
          scrollStore.listeners.forEach((fn) => fn(scrollStore));
        }, 120);
      };

      const onNativeScroll = () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateNative);
        }
      };

      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => {
        clearTimeout(decayTimer);
        window.removeEventListener('scroll', onNativeScroll);
      };
    }

    const lenis = new Lenis({
      duration: 1.12,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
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

    const updateTicker = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
      scrollStore.lenis = null;
    };
  }, [enabled, isTouch, reducedMotion]);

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
