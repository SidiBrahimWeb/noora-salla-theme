import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps, TrustStripItem } from '../../lib/types';
import { NoraTrustStrip } from './NoraTrustStrip';

export interface MegaDepartment {
  title: string;
  url?: string;
}

export interface MegaSlide {
  tagline?: string;
  title: string;
  price_label?: string;
  price?: string;
  cta_text?: string;
  cta_url?: string;
  image?: string;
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
  slides?: MegaSlide[];
  promos?: MegaPromoCard[];
  trust_items?: TrustStripItem[];
}

export interface HeroMegaProps extends HeroMegaData {
  data?: HeroMegaData;
}

export function HeroMega(props: HeroMegaProps) {
  const config: HeroMegaData = props.data ?? props;
  const {
    departments_title = 'جميع الأقسام',
    departments,
    slides = [],
    promos = [],
    trust_items,
    custom_class,
    className,
  } = config;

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
    slides.length > 0
      ? slides
      : [
          {
            tagline: 'تشكيلة الموسم المختارة',
            title: 'تصاميم عصرية وجودة استثنائية',
            price_label: 'اكتشف العروض الحصرية',
            price: '',
            cta_text: 'تسوق الآن',
            cta_url: '/products',
            image: '',
          },
        ];

  const safeIndex = activeSlide % slideList.length;

  const stepSlide = (delta: number) => {
    setActiveSlide((prev) => (prev + delta + slideList.length) % slideList.length);
  };

  return (
    <section
      className={sanitizeCustomClass('th-hero-stage', 'th-hero-mega', custom_class, className)}
    >
      <div className="th-container">
        <div className="th-hero-mega__grid">
          {/* Categories Sidebar */}
          <aside className="th-dept-menu" aria-label={departments_title}>
            <div className="th-dept-menu__header">
              <span className="th-dept-menu__header-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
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
                  <a href={dept.url || '/products'} className="th-dept-menu__link">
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
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          {/* Main Slider + Optional Stacked Promos + Integrated 5-Col Trust Strip */}
          <div className="th-hero-mega__content">
            <div
              className={sanitizeCustomClass(
                'th-hero-mega__top',
                promos.length === 0 && 'th-hero-mega__top--full',
              )}
            >
              {/* Main Slider */}
              <div
                className="th-hero-mega__main"
                role="region"
                aria-roledescription="carousel"
                aria-label="العروض الرئيسية"
              >
                {slideList.map((slide, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <div
                      key={`${slide.title}-${idx}`}
                      className={sanitizeCustomClass(
                        'th-hero-mega__slide',
                        isActive && 'th-hero-mega__slide--active',
                        !slide.image && 'th-hero-mega__slide--single',
                      )}
                      aria-hidden={!isActive}
                    >
                      <div className="th-hero-mega__slide-body">
                        {slide.tagline && (
                          <span className="th-hero-mega__tagline">{slide.tagline}</span>
                        )}
                        <h1 className="th-hero-mega__title">{slide.title}</h1>
                        {slide.price ? (
                          <div className="th-hero-mega__price-wrap">
                            {slide.price_label && (
                              <span className="th-hero-mega__price-label">
                                {slide.price_label}
                              </span>
                            )}
                            <div className="th-hero-mega__price">{slide.price}</div>
                          </div>
                        ) : slide.price_label ? (
                          <p className="th-hero-mega__subtext">{slide.price_label}</p>
                        ) : null}
                        <a
                          href={slide.cta_url || '/products'}
                          className="th-btn th-btn--primary th-btn--pill"
                        >
                          {slide.cta_text || 'تسوق الآن'}
                        </a>
                      </div>

                      {slide.image && (
                        <div className="th-hero-mega__img-wrap">
                          <img
                            src={slide.image}
                            alt={slide.title}
                            className="th-hero-mega__img"
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            fetchPriority={idx === 0 ? 'high' : 'auto'}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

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
                          aria-label={`شريحة ${idx + 1}: ${slide.title}`}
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
              </div>

              {/* 2 Stacked Promo Cards */}
              {promos.length > 0 && (
                <div className="th-hero-mega__promos">
                  {promos.slice(0, 2).map((promo, idx) => (
                    <a
                      key={`${promo.title}-${idx}`}
                      href={promo.url || '/offers'}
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
                    </a>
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
