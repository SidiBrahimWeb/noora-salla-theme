import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import type { CustomClassProps, HeroBannerMode, TrustStripItem } from '../../lib/types';
import { NoraTrustStrip } from './NoraTrustStrip';

type DropdownRaw = string | { value?: string } | Array<string | { value?: string }> | undefined;

export interface MegaDepartment {
  title: string;
  url?: string;
}

export interface MegaSlide {
  tagline?: string;
  title?: string;
  price_label?: string;
  price?: string;
  cta_text?: string;
  cta_url?: string;
  image?: string;
  mobile_image?: string;
}

export interface MegaPromoCard {
  badge?: string;
  title: string;
  cta_text?: string;
  url?: string;
  image?: string;
}

export interface HeroMegaData extends CustomClassProps {
  departments_title?: string;
  departments?: MegaDepartment[];
  banner_mode?: DropdownRaw;
  banner_image?: string;
  banner_mobile_image?: string;
  banner_link?: string;
  banner_fit?: DropdownRaw;
  banner_height?: DropdownRaw;
  slides?: MegaSlide[];
  promos?: MegaPromoCard[];
  trust_items?: TrustStripItem[];
}

export interface HeroMegaProps extends HeroMegaData {
  data?: HeroMegaData;
}

function readDropdown(raw: DropdownRaw, fallback: string): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string' && first.trim()) return first.trim();
  if (first && typeof first === 'object' && typeof first.value === 'string' && first.value.trim()) {
    return first.value.trim();
  }
  return fallback;
}

function resolveBannerMode(raw: DropdownRaw): HeroBannerMode {
  const val = readDropdown(raw, 'image_with_text');
  if (val === 'image_only' || val === 'slider' || val === 'banner_with_promos') {
    return val;
  }
  return 'image_with_text';
}

export function HeroMega(props: HeroMegaProps) {
  const config: HeroMegaData = props.data ?? props;
  const {
    departments_title = 'جميع الأقسام',
    departments,
    banner_mode: rawBannerMode,
    banner_image = '',
    banner_mobile_image = '',
    banner_link = '/products',
    banner_fit: rawBannerFit,
    banner_height: rawBannerHeight,
    slides = [],
    promos = [],
    trust_items,
    custom_class,
    className,
  } = config;

  const store = useStore();
  const storeUrl = store?.url;
  const storeUsername = store?.username;

  const bannerMode = resolveBannerMode(rawBannerMode);
  const bannerFit = readDropdown(rawBannerFit, 'cover') === 'contain' ? 'contain' : 'cover';
  const bannerHeightRaw = readDropdown(rawBannerHeight, 'medium');
  const bannerHeight =
    bannerHeightRaw === 'compact' || bannerHeightRaw === 'tall' ? bannerHeightRaw : 'medium';

  const [activeSlide, setActiveSlide] = useState(0);

  const hasCustomDepts = Array.isArray(departments) && departments.some((d) => d?.title?.trim());

  const { data: liveCategories } = useQuery({
    ...category.queries.list(),
    enabled: !hasCustomDepts,
  });

  const { data: headerMenu } = useQuery({
    ...menu.queries.header(),
    enabled: !hasCustomDepts && (!liveCategories || liveCategories.length === 0),
  });

  const deptList = useMemo<MegaDepartment[]>(() => {
    if (hasCustomDepts && departments) {
      return departments.filter((d) => d?.title?.trim());
    }
    if (liveCategories && liveCategories.length > 0) {
      return liveCategories.slice(0, 10).map((cat) => ({
        title: cat.name,
        url: cat.url || `/categories/${cat.id}`,
      }));
    }
    if (headerMenu && headerMenu.length > 0) {
      return headerMenu.slice(0, 10).map((item) => ({
        title: item.title,
        url: item.url || '/',
      }));
    }
    return [
      { title: 'جميع المنتجات', url: '/products' },
      { title: 'أحدث الوصول', url: '/products' },
      { title: 'العروض والتخفيضات', url: '/offers' },
    ];
  }, [hasCustomDepts, departments, liveCategories, headerMenu]);

  const slideList: MegaSlide[] =
    Array.isArray(slides) && slides.length > 0
      ? slides
      : [
          {
            tagline: 'تشكيلة الموسم المختارة',
            title: 'تصاميم عصرية وجودة استثنائية',
            price_label: 'اكتشف العروض الحصرية',
            price: '',
            cta_text: 'تسوق الآن',
            cta_url: banner_link || '/products',
            image: banner_image || '',
          },
        ];

  const primarySlide = slideList[0];
  const resolvedBannerImage = banner_image || primarySlide?.image || '';
  const resolvedBannerLink = toInternalStorePath(
    banner_link || primarySlide?.cta_url || '/products',
    storeUrl,
    storeUsername,
  );

  const safeIndex = activeSlide % slideList.length;
  const stepSlide = (delta: number) => {
    setActiveSlide((prev) => (prev + delta + slideList.length) % slideList.length);
  };

  const showPromos = bannerMode === 'banner_with_promos';
  const promoList: MegaPromoCard[] =
    promos.length > 0
      ? promos.slice(0, 2)
      : [
          { badge: 'عرض خاص', title: 'تخفيضات الموسم الحصرية', cta_text: 'تسوق الآن', url: '/offers' },
          { badge: 'وصل حديثاً', title: 'أحدث المنتجات المختارة', cta_text: 'استكشف الآن', url: '/products' },
        ];

  const renderImageOnlyBanner = () => (
    <Link
      to={resolvedBannerLink}
      className={sanitizeCustomClass(
        'th-hero-mega__banner-link',
        `th-hero-mega__banner-link--${bannerFit}`,
      )}
      aria-label={primarySlide?.title || 'عرض البنر الرئيسي'}
    >
      {resolvedBannerImage ? (
        <picture className="th-hero-mega__picture">
          {banner_mobile_image && (
            <source media="(max-width: 767px)" srcSet={banner_mobile_image} />
          )}
          <img
            src={resolvedBannerImage}
            alt={primarySlide?.title || 'بنر المتجر'}
            className="th-hero-mega__full-img"
            loading="eager"
            fetchPriority="high"
          />
        </picture>
      ) : (
        <div className="th-hero-mega__empty-banner">
          <span>أضف صورة البنر من إعدادات المكون لعرضها هنا بكامل العرض.</span>
        </div>
      )}
    </Link>
  );

  const renderEditorialSlide = (slide: MegaSlide, idx: number, isActive: boolean) => {
    const slideImg = slide.image || (idx === 0 ? banner_image : '');
    const slideHref = toInternalStorePath(slide.cta_url || banner_link || '/products', storeUrl, storeUsername);
    const isImageOnlySlide = Boolean(slideImg) && !slide.title?.trim() && !slide.tagline?.trim();

    if (isImageOnlySlide) {
      return (
        <Link
          key={`slide-img-${idx}`}
          to={slideHref}
          className={sanitizeCustomClass(
            'th-hero-mega__slide',
            'th-hero-mega__slide--full-image',
            `th-hero-mega__banner-link--${bannerFit}`,
            isActive && 'th-hero-mega__slide--active',
          )}
          aria-hidden={!isActive}
          aria-label={`بنر ${idx + 1}`}
        >
          <picture className="th-hero-mega__picture">
            {slide.mobile_image && (
              <source media="(max-width: 767px)" srcSet={slide.mobile_image} />
            )}
            <img
              src={slideImg}
              alt={slide.title || `بنر ${idx + 1}`}
              className="th-hero-mega__full-img"
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
            />
          </picture>
        </Link>
      );
    }

    return (
      <div
        key={`${slide.title || 'slide'}-${idx}`}
        className={sanitizeCustomClass(
          'th-hero-mega__slide',
          isActive && 'th-hero-mega__slide--active',
          !slideImg && 'th-hero-mega__slide--single',
        )}
        aria-hidden={!isActive}
      >
        <div className="th-hero-mega__slide-body">
          {slide.tagline && <span className="th-hero-mega__tagline">{slide.tagline}</span>}
          <h1 className="th-hero-mega__title">
            {slide.title || 'تصاميم عصرية وجودة استثنائية'}
          </h1>
          {slide.price ? (
            <div className="th-hero-mega__price-wrap">
              {slide.price_label && (
                <span className="th-hero-mega__price-label">{slide.price_label}</span>
              )}
              <div className="th-hero-mega__price">{slide.price}</div>
            </div>
          ) : slide.price_label ? (
            <p className="th-hero-mega__subtext">{slide.price_label}</p>
          ) : null}
          <Link to={slideHref} className="th-btn th-btn--primary th-btn--pill">
            {slide.cta_text || 'تسوق الآن'}
          </Link>
        </div>

        {slideImg && (
          <div className="th-hero-mega__img-wrap">
            <img
              src={slideImg}
              alt={slide.title || 'صورة العرض'}
              className="th-hero-mega__img"
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-hero-stage',
        'th-hero-mega',
        `th-hero-mega--mode-${bannerMode}`,
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div className="th-hero-mega__grid">
          {/* Categories Sidebar — ALWAYS intact */}
          <aside className="th-dept-menu" aria-label={departments_title}>
            <div className="th-dept-menu__header">
              <span className="th-dept-menu__header-icon" aria-hidden="true">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </span>
              <span>{departments_title}</span>
            </div>
            <ul className="th-dept-menu__list">
              {deptList.map((dept, idx) => (
                <li key={`${dept.title}-${idx}`} className="th-dept-menu__item">
                  <Link
                    to={toInternalStorePath(dept.url || '/products', storeUrl, storeUsername)}
                    className="th-dept-menu__link"
                  >
                    <span>{dept.title}</span>
                    <svg
                      className="th-dept-menu__chevron"
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      aria-hidden="true"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>

          {/* Main Banner Area + Optional Promos + Integrated 5-Col Trust Strip */}
          <div className="th-hero-mega__content">
            <div
              className={sanitizeCustomClass(
                'th-hero-mega__top',
                !showPromos && 'th-hero-mega__top--full',
              )}
            >
              {/* Main Banner Container */}
              <div
                className={sanitizeCustomClass(
                  'th-hero-mega__main',
                  `th-hero-mega__main--h-${bannerHeight}`,
                  bannerMode === 'image_only' && 'th-hero-mega__main--image-only',
                )}
                role="region"
                aria-roledescription={bannerMode === 'slider' ? 'carousel' : undefined}
                aria-label="العروض الرئيسية"
              >
                {bannerMode === 'image_only' && renderImageOnlyBanner()}

                {bannerMode === 'image_with_text' &&
                  renderEditorialSlide(
                    {
                      ...primarySlide,
                      image: resolvedBannerImage || primarySlide.image,
                      cta_url: primarySlide.cta_url || banner_link,
                    },
                    0,
                    true,
                  )}

                {(bannerMode === 'slider' || bannerMode === 'banner_with_promos') && (
                  <>
                    {slideList.map((slide, idx) =>
                      renderEditorialSlide(slide, idx, idx === safeIndex),
                    )}

                    {slideList.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="th-hero-mega__nav-btn th-hero-mega__nav-btn--prev"
                          onClick={() => stepSlide(-1)}
                          aria-label="الشريحة السابقة"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          className="th-hero-mega__nav-btn th-hero-mega__nav-btn--next"
                          onClick={() => stepSlide(1)}
                          aria-label="الشريحة التالية"
                        >
                          ›
                        </button>
                        <div className="th-hero-mega__dots" role="tablist" aria-label="اختر الشريحة">
                          {slideList.map((slide, idx) => (
                            <button
                              key={`dot-${idx}`}
                              type="button"
                              role="tab"
                              aria-selected={idx === safeIndex}
                              aria-label={`شريحة ${idx + 1}: ${slide.title || idx + 1}`}
                              className={sanitizeCustomClass(
                                'th-hero-mega__dot',
                                idx === safeIndex && 'th-hero-mega__dot--active',
                              )}
                              onClick={() => setActiveSlide(idx)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>

              {/* 2 Stacked Promo Cards (shown in `banner_with_promos` mode) */}
              {showPromos && (
                <div className="th-hero-mega__promos">
                  {promoList.map((promo, idx) => (
                    <Link
                      key={`${promo.title}-${idx}`}
                      to={toInternalStorePath(promo.url || '/offers', storeUrl, storeUsername)}
                      className={sanitizeCustomClass(
                        'th-mega-promo',
                        idx === 1 && 'th-mega-promo--alt',
                      )}
                    >
                      <div className="th-mega-promo__info">
                        {promo.badge && <span className="th-mega-promo__badge">{promo.badge}</span>}
                        <div className="th-mega-promo__title">{promo.title}</div>
                        <span className="th-mega-promo__cta">{promo.cta_text || 'تسوق الآن'}</span>
                      </div>
                      {promo.image && (
                        <img
                          src={promo.image}
                          alt={promo.title}
                          className="th-mega-promo__img"
                          width={104}
                          height={104}
                          loading="lazy"
                        />
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Integrated 5-Column Trust Strip */}
            <NoraTrustStrip items={trust_items} embedded />
          </div>
        </div>
      </div>
    </section>
  );
}
