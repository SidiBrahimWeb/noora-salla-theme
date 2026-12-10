import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({ cartCount, onOpenCart }: HeaderProps) {
  const store = useStore();
  const { settings } = useTheme();
  const isSticky = settings?.header_is_sticky !== false;

  const { data: headerMenu } = useQuery(menu.queries.header());

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q || typeof window === 'undefined') return;
    window.location.assign(`/search?q=${encodeURIComponent(q)}`);
  };

  const navItems: Array<{ id?: string | number; title: string; url: string }> =
    headerMenu && headerMenu.length > 0
      ? headerMenu.map((item) => ({
          id: item.id,
          title: item.title,
          url: toInternalStorePath(item.url || '/', store?.url, store?.username),
        }))
      : [
          { title: 'الرئيسية', url: '/' },
          { title: 'المنتجات', url: '/products' },
          { title: 'العروض', url: '/offers' },
        ];

  return (
    <header
      className={sanitizeCustomClass(
        'th-header',
        isSticky && 'th-header--sticky',
        scrolled && 'th-header--scrolled',
      )}
    >
      <div className="th-container th-header__inner">
        <div className="th-header__brand">
          <Link to="/" className="th-logo" aria-label={store?.name || 'الرئيسية'}>
            {store?.logo ? (
              <img
                src={store.logo}
                alt={store.name || 'شعار المتجر'}
                className="th-logo__img th-header__logo-img"
              />
            ) : (
              <>
                <span>{store?.name || 'نُـورَا'}</span>
                <span className="th-logo__dot" aria-hidden="true" />
              </>
            )}
          </Link>
        </div>

        <nav className="th-nav" aria-label="التنقل الرئيسي">
          {navItems.slice(0, 6).map((item, idx) => (
            <Link
              key={item.id ?? `${item.url}-${idx}`}
              to={item.url}
              className="th-nav__link"
            >
              {item.title}
            </Link>
          ))}
        </nav>

        <div className="th-header__tools">
          <button
            type="button"
            className="th-search-trigger"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="البحث في المتجر"
            aria-expanded={searchOpen}
            aria-controls="th-header-search"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="th-search-trigger__label">بحث...</span>
          </button>

          <button
            type="button"
            className="th-icon-btn th-cart-trigger"
            onClick={onOpenCart}
            aria-label={`فتح سلة التسوق (${cartCount})`}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              aria-hidden="true"
            >
              <path d="M6 7h12l-1 13H7L6 7z" />
              <path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="th-badge-count" aria-live="polite">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      <div
        id="th-header-search"
        className={sanitizeCustomClass('th-search-bar', searchOpen && 'th-search-bar--open')}
      >
        <form className="th-container th-search-bar__inner" onSubmit={handleSearchSubmit}>
          <label htmlFor="th-search-input" className="th-sr-only">
            ابحث عن منتج
          </label>
          <input
            id="th-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="th-search-bar__input"
            placeholder="ابحث عن منتج داخل المتجر..."
          />
          <button type="submit" className="th-btn th-btn--primary th-btn--sm">
            بحث
          </button>
          <button
            type="button"
            className="th-btn th-btn--soft th-btn--sm"
            onClick={() => setSearchOpen(false)}
          >
            إغلاق
          </button>
        </form>
      </div>
    </header>
  );
}
