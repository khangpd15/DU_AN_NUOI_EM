import { useEffect, useRef } from 'react';
import { getScrollState, subscribeScroll } from './useLenis';

/**
 * Truy cập vận tốc cuộn mượt mà qua ref hoặc callback để tránh re-render liên tục.
 */
export function useScrollVelocity(onVelocityChange) {
  const velocityRef = useRef(0);
  const directionRef = useRef(1);
  const cbRef = useRef(onVelocityChange);
  cbRef.current = onVelocityChange;

  useEffect(() => {
    const initial = getScrollState();
    velocityRef.current = initial.velocity;
    directionRef.current = initial.direction;

    return subscribeScroll((state) => {
      velocityRef.current = state.velocity;
      directionRef.current = state.direction;
      if (cbRef.current) {
        cbRef.current(state.velocity, state.direction, state.progress);
      }
    });
  }, []);

  return { velocityRef, directionRef };
}
