import React, { useEffect, useRef, useState } from 'react';
import { isSectionReached, type NeonAccent } from '../utils/sectionThemes';

interface SectionFrameProps {
  as?: 'section' | 'div' | 'article' | 'aside' | 'form';
  accent?: NeonAccent;
  variant?: 'card' | 'highlight';
  className?: string;
  children: React.ReactNode;
  'aria-label'?: string;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  noValidate?: boolean;
  'data-testid'?: string;
}

/**
 * Interactive section container with:
 * - Scroll-reach & hover/focus pop-out elevation (compositor transform + layered shadow)
 * - Dual-side luminous neon colour rails along the left and right edges of the frame
 * - Zero-rerender pointer-tracked surface sheen
 */
export const SectionFrame: React.FC<SectionFrameProps> = ({
  as = 'section',
  accent = 'indigo-cyan',
  variant = 'card',
  className = '',
  children,
  'aria-label': ariaLabel,
  onSubmit,
  noValidate,
  'data-testid': testId,
}) => {
  const containerRef = useRef<HTMLElement | null>(null);
  const [reached, setReached] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const vh = window.innerHeight || 900;
        const active = isSectionReached(
          entry.intersectionRatio,
          entry.boundingClientRect.top,
          entry.boundingClientRect.bottom,
          vh
        );
        setReached(active);
      },
      {
        threshold: [0, 0.1, 0.25, 0.4, 0.65, 0.85],
        rootMargin: '-6% 0px -8% 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--card-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--card-y', `${e.clientY - rect.top}px`);
  };

  const baseClass =
    variant === 'highlight'
      ? 'nv-card-highlight nv-section-frame scroll-mt-24 group'
      : 'nv-card nv-card-interactive nv-section-frame scroll-mt-24 group';

  const sharedProps = {
    ref: containerRef as React.Ref<never>,
    'data-reached': reached ? 'true' : 'false',
    'data-neon': accent,
    'data-testid': testId,
    'aria-label': ariaLabel,
    onMouseMove: handleMouseMove,
    className: `${baseClass} ${className}`.trim(),
  };

  const sideNeonRails = (
    <>
      <span aria-hidden="true" className="nv-neon-edge nv-neon-edge-left" />
      <span aria-hidden="true" className="nv-neon-edge nv-neon-edge-right" />
    </>
  );

  if (as === 'form') {
    return (
      <form {...sharedProps} onSubmit={onSubmit} noValidate={noValidate}>
        {sideNeonRails}
        {children}
      </form>
    );
  }
  if (as === 'article') {
    return (
      <article {...sharedProps}>
        {sideNeonRails}
        {children}
      </article>
    );
  }
  if (as === 'aside') {
    return (
      <aside {...sharedProps}>
        {sideNeonRails}
        {children}
      </aside>
    );
  }
  if (as === 'div') {
    return (
      <div {...sharedProps}>
        {sideNeonRails}
        {children}
      </div>
    );
  }

  return (
    <section {...sharedProps}>
      {sideNeonRails}
      {children}
    </section>
  );
};

interface InteractiveHeadingProps {
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  children: React.ReactNode;
  className?: string;
  accent?: NeonAccent;
}

/**
 * Kinetic typography heading that subtly expands tracking, illuminates with a
 * neon gradient ink sweep, and glides an accent underline when its section is
 * reached or hovered.
 */
export const InteractiveHeading: React.FC<InteractiveHeadingProps> = ({
  as = 'h2',
  children,
  className = '',
  accent = 'indigo-cyan',
}) => {
  const Tag = as;
  return (
    <Tag
      data-neon={accent}
      className={`nv-interactive-heading ${className}`.trim()}
    >
      <span className="nv-interactive-heading-text">{children}</span>
      <span aria-hidden="true" className="nv-interactive-heading-bar" />
    </Tag>
  );
};
