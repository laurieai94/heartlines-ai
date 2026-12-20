import { useEffect, useRef, useState, ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  delay?: number;
  direction?: 'up' | 'left' | 'right';
  className?: string;
  focus?: boolean;
  as?: 'div' | 'article';
}

const ScrollReveal = ({ children, delay = 0, direction = 'up', className = '', focus = false, as: Tag = 'div' }: ScrollRevealProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion || !('IntersectionObserver' in window)) {
      setIsVisible(true);
      setIsFocused(true);
      return;
    }

    if (focus) {
      // Intersections rather than center points keep tall blocks readable
      // throughout their journey across the native viewport.
      const observer = new IntersectionObserver(([entry]) => {
        setIsFocused(entry.isIntersecting);
      }, { threshold: 0, rootMargin: '-20% 0px -20% 0px' });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [focus, reducedMotion]);

  const getTransform = () => {
    if (isVisible) return 'translate(0, 0)';
    switch (direction) {
      case 'left': return 'translate(-24px, 0)';
      case 'right': return 'translate(24px, 0)';
      default: return 'translate(0, 24px)';
    }
  };

  return (
    <Tag
      ref={ref as React.Ref<HTMLDivElement & HTMLElement>}
      className={`${className}${focus ? ' reading-focus' : ''}`}
      data-reading-focus={focus ? (isFocused || reducedMotion ? 'active' : 'softened') : undefined}
      style={{
        opacity: reducedMotion ? 1 : focus ? (isFocused ? 1 : 0.65) : isVisible ? 1 : 0,
        transform: focus || reducedMotion ? 'none' : getTransform(),
        transition: reducedMotion ? 'none' : focus ? 'opacity 320ms ease-out' : `opacity 0.6s ease-out ${delay}ms, transform 0.6s ease-out ${delay}ms`,
      }}
    >
      {children}
    </Tag>
  );
};

export default ScrollReveal;
