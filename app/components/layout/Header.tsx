import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { useLocation, useNavigate } from '@salla.sa/twilight-theme-engine/providers';
import { formatPrice, sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalProductPath, toInternalStorePath } from '../../lib/salla-url';
import { extractImageUrl } from '../../lib/theme-settings';
import type { NoraThemeSettings, SallaProduct } from '../../lib/types';

interface HeaderProps {
  cartCount: number;
  enableCartDrawer: boolean;
  onOpenCart: () => void;
  isDark: boolean;
  showDarkToggle: boolean;
  onToggleDark: () => void;
}

function isHomePathname(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/' || clean === '/ar' || clean === '/en';
}

function resolveThumb(prod: SallaProduct): string {
  if (typeof prod.image === 'string') return prod.image;
  if (prod.image && typeof prod.image === 'object' && prod.image.url) return prod.image.url;
  if (Array.isArray(prod.images) && prod.images[0]?.url) return prod.images[0].url;
  return '';
}

export function Header({
  cartCount,
  enableCartDrawer,
  onOpenCart,
  isDark,
  showDarkToggle,
  onToggleDark,
}: HeaderProps) {
  const store = useStore();
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;
  const location = useLocation();
  const navigate = useNavigate();

  const isSticky = settings?.header_is_sticky !== false;
  const centerLogo = settings?.header_center_logo === true;
  const transparentHero = settings?.header_transparent_hero === true;
  const altLogoUrl = extractImageUrl(settings?.header_alt_logo);

  const { data: headerMenu } = useQuery(menu.queries.header());

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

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

  // Debounce search query by 300ms for live instant search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Auto-focus search input when overlay opens & close on Escape or outside click
  useEffect(() => {
    if (!searchOpen) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [searchOpen]);

  // Live instant search query using Salla engine's store- & locale-aware product API
  const { data: searchRes, isFetching: searchLoading } = useQuery({
    ...productApi.queries.list({
      source: 'search',
      keyword: debouncedQuery,
      perPage: 6,
    }),
    enabled: searchOpen && debouncedQuery.length >= 2,
    staleTime: 30_000,
    retry: 0,
  });

  const instantResults = (searchRes?.items ?? []) as unknown as SallaProduct[];
  const trimmedQuery = searchQuery.trim();
  const searchRoutePath = trimmedQuery
    ? `/search?q=${encodeURIComponent(trimmedQuery)}`
    : '/search';

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      searchInputRef.current?.focus();
      return;
    }
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    searchInputRef.current?.focus();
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

  const isHome = isHomePathname(location.pathname || '/');
  const isTransparentActive = transparentHero && isHome && !scrolled && !searchOpen;
  const activeLogoSrc =
    (isDark || isTransparentActive) && altLogoUrl ? altLogoUrl : store?.logo || '';

  return (
    <header
      className={sanitizeCustomClass(
        'th-header',
        isSticky && 'th-header--sticky',
        scrolled && 'th-header--scrolled',
        centerLogo && 'th-header--center-logo',
        transparentHero && isHome && 'th-header--hero-overlay',
        isTransparentActive && 'th-header--transparent',
      )}
    >
      <div className="th-container th-header__inner">
        <div className="th-header__brand">
          <Link to="/" className="th-logo" aria-label={store?.name || 'الرئيسية'}>
            {activeLogoSrc ? (
              <img
                src={activeLogoSrc}
                alt={store?.name || 'شعار المتجر'}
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

          {showDarkToggle && (
            <button
              type="button"
              className="th-icon-btn th-theme-toggle"
              onClick={onToggleDark}
              aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
              aria-pressed={isDark}
              title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            >
              {isDark ? (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>
          )}

          {enableCartDrawer ? (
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
          ) : (
            <Link
              to="/cart"
              className="th-icon-btn th-cart-trigger"
              aria-label={`الذهاب إلى سلة التسوق (${cartCount})`}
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
            </Link>
          )}
        </div>
      </div>

      {/* Dual-mode Search Overlay (Desktop Dropdown + Mobile Modal Overlay) */}
      <div
        id="th-header-search"
        ref={searchWrapRef}
        className={sanitizeCustomClass('th-search-bar', searchOpen && 'th-search-bar--open')}
        role="search"
        aria-label="البحث عن المنتجات"
      >
        <div className="th-container th-search-bar__wrap">
          <form className="th-search-bar__inner" onSubmit={handleSearchSubmit}>
            <label htmlFor="th-search-input" className="th-sr-only">
              ابحث عن منتج
            </label>
            <div className="th-search-bar__field">
              <button
                type="submit"
                className="th-search-bar__submit-icon"
                aria-label="تنفيذ البحث"
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>

              <input
                ref={searchInputRef}
                id="th-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="th-search-bar__input"
                placeholder="ابحث عن منتج، ماركة، أو قسم..."
                autoComplete="off"
              />

              {searchQuery.length > 0 && (
                <button
                  type="button"
                  className="th-search-bar__clear"
                  onClick={handleClearSearch}
                  aria-label="مسح نص البحث"
                >
                  ×
                </button>
              )}
            </div>

            <button type="submit" className="th-btn th-btn--primary th-btn--sm">
              بحث
            </button>
            <button
              type="button"
              className="th-btn th-btn--soft th-btn--sm"
              onClick={() => setSearchOpen(false)}
              aria-label="إغلاق نافذة البحث"
            >
              إغلاق
            </button>
          </form>

          {/* Live Instant Search Results Dropdown */}
          {debouncedQuery.length >= 2 && (
            <div className="th-search-results" role="region" aria-live="polite">
              {searchLoading ? (
                <div className="th-search-results__state">جاري البحث عن &quot;{debouncedQuery}&quot;...</div>
              ) : instantResults.length === 0 ? (
                <div className="th-search-results__state">
                  لا توجد نتائج مطابقة لـ &quot;{debouncedQuery}&quot;.
                </div>
              ) : (
                <>
                  <ul className="th-search-results__list">
                    {instantResults.map((prod) => {
                      const thumb = resolveThumb(prod);
                      const prodPath = toInternalProductPath(prod, store?.url, store?.username);
                      const price = prod.sale_price ?? prod.price;
                      return (
                        <li key={String(prod.id)}>
                          <Link
                            to={prodPath}
                            className="th-search-results__item"
                            onClick={() => setSearchOpen(false)}
                          >
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={prod.name}
                                className="th-search-results__thumb"
                                width={48}
                                height={48}
                                loading="lazy"
                              />
                            ) : (
                              <div className="th-search-results__thumb-ph" aria-hidden="true" />
                            )}
                            <div className="th-search-results__info">
                              <span className="th-search-results__title">{prod.name}</span>
                              <strong className="th-search-results__price">
                                {formatPrice(price)}
                              </strong>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="th-search-results__footer">
                    <Link
                      to={searchRoutePath}
                      className="th-btn th-btn--outline th-btn--sm th-btn--full"
                      onClick={() => setSearchOpen(false)}
                    >
                      عرض جميع النتائج لـ &quot;{trimmedQuery}&quot;
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
