import { useEffect, useState } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { BackToTopPosition } from '../../lib/types';

interface BackToTopButtonProps {
  position: BackToTopPosition;
  hasMobileNav: boolean;
}

export function BackToTopButton({ position, hasMobileNav }: BackToTopButtonProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTop = () => {
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      aria-label="الرجوع للأعلى"
      title="الرجوع للأعلى"
      className={sanitizeCustomClass(
        'th-float-btn',
        'th-back-to-top',
        position === 'right' ? 'th-float-btn--right' : 'th-float-btn--left',
        hasMobileNav && 'th-float-btn--above-nav',
        visible && 'th-back-to-top--visible',
      )}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </button>
  );
}
