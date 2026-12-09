import React, { useEffect, useRef } from 'react';

/**
 * Full-viewport ambient cursor glow that tracks pointer coordinates smoothly
 * using requestAnimationFrame interpolation and direct CSS custom properties
 * (zero React re-renders per mousemove frame).
 */
export const AmbientCursorLight: React.FC = () => {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReducedMotion || isCoarsePointer) {
      return;
    }

    let targetX = window.innerWidth * 0.55;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let isActive = false;
    let rafId: number | null = null;

    const updateStyles = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.16;
      currentY += dy * 0.16;

      el.style.setProperty('--cursor-x', `${currentX.toFixed(1)}px`);
      el.style.setProperty('--cursor-y', `${currentY.toFixed(1)}px`);
      el.style.setProperty('--cursor-opacity', isActive ? '1' : '0');

      if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
        rafId = window.requestAnimationFrame(updateStyles);
      } else {
        rafId = null;
      }
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateStyles);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      isActive = true;
      scheduleFrame();
    };

    const handlePointerLeave = () => {
      isActive = false;
      el.style.setProperty('--cursor-opacity', '0');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-testid="ambient-cursor-light"
      className="nv-ambient-cursor"
    />
  );
};
