import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';

interface MobileBottomNavProps {
  cartCount: number;
  enableCartDrawer: boolean;
  onOpenCart: () => void;
}

export function MobileBottomNav({
  cartCount,
  enableCartDrawer,
  onOpenCart,
}: MobileBottomNavProps) {
  const store = useStore();
  const { data: headerMenu } = useQuery(menu.queries.header());
  const [catsOpen, setCatsOpen] = useState(false);

  useEffect(() => {
    if (!catsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCatsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [catsOpen]);

  const categories =
    headerMenu && headerMenu.length > 0
      ? headerMenu.map((item) => ({
          id: item.id,
          title: item.title,
          url: toInternalStorePath(item.url || '/', store?.url, store?.username),
        }))
      : [
          { id: 'all', title: 'جميع المنتجات', url: '/products' },
          { id: 'offers', title: 'العروض والتخفيضات', url: '/offers' },
          { id: 'brands', title: 'الماركات', url: '/brands' },
        ];

  return (
    <>
      <nav className="th-mobile-nav" aria-label="التنقل السريع للجوال">
        <Link to="/" className="th-mobile-nav__item">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20h14V9.5" />
          </svg>
          <span>الرئيسية</span>
        </Link>

        <button
          type="button"
          className={sanitizeCustomClass(
            'th-mobile-nav__item',
            catsOpen && 'th-mobile-nav__item--active',
          )}
          onClick={() => setCatsOpen((prev) => !prev)}
          aria-expanded={catsOpen}
          aria-controls="th-mobile-cats-drawer"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span>الأقسام</span>
        </button>

        {enableCartDrawer ? (
          <button
            type="button"
            className="th-mobile-nav__item th-mobile-nav__cart"
            onClick={onOpenCart}
            aria-label={`السلة (${cartCount})`}
          >
            <span className="th-mobile-nav__icon-wrap">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                aria-hidden="true"
              >
                <path d="M6 7h12l-1 13H7L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              {cartCount > 0 && (
                <span className="th-mobile-nav__badge" aria-live="polite">
                  {cartCount}
                </span>
              )}
            </span>
            <span>السلة</span>
          </button>
        ) : (
          <Link
            to="/cart"
            className="th-mobile-nav__item th-mobile-nav__cart"
            aria-label={`السلة (${cartCount})`}
          >
            <span className="th-mobile-nav__icon-wrap">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                aria-hidden="true"
              >
                <path d="M6 7h12l-1 13H7L6 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              {cartCount > 0 && (
                <span className="th-mobile-nav__badge" aria-live="polite">
                  {cartCount}
                </span>
              )}
            </span>
            <span>السلة</span>
          </Link>
        )}

        <Link to="/wishlist" className="th-mobile-nav__item">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
          <span>المفضلة</span>
        </Link>

        <Link to="/profile" className="th-mobile-nav__item">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
          </svg>
          <span>حسابي</span>
        </Link>
      </nav>

      {/* Categories Drawer for Mobile App Bar */}
      <div
        className={sanitizeCustomClass('th-backdrop', catsOpen && 'th-backdrop--open')}
        onClick={() => setCatsOpen(false)}
        aria-hidden="true"
      />
      <aside
        id="th-mobile-cats-drawer"
        className={sanitizeCustomClass('th-cats-drawer', catsOpen && 'th-cats-drawer--open')}
        role="dialog"
        aria-modal="true"
        aria-label="أقسام المتجر"
        aria-hidden={!catsOpen}
      >
        <div className="th-cats-drawer__head">
          <strong>أقسام المتجر</strong>
          <button
            type="button"
            className="th-icon-btn"
            onClick={() => setCatsOpen(false)}
            aria-label="إغلاق قائمة الأقسام"
          >
            ✕
          </button>
        </div>
        <ul className="th-cats-drawer__list">
          {categories.map((cat, idx) => (
            <li key={cat.id ?? `${cat.url}-${idx}`}>
              <Link
                to={cat.url}
                className="th-cats-drawer__link"
                onClick={() => setCatsOpen(false)}
              >
                <span>{cat.title}</span>
                <span aria-hidden="true">‹</span>
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
