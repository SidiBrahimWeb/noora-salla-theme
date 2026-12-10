import { useState } from 'react';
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

export interface HeroMegaProps extends CustomClassProps {
  departments_title?: string;
  departments?: MegaDepartment[];
  slides?: MegaSlide[];
  promos?: MegaPromoCard[];
  trust_items?: TrustStripItem[];
}

const DEFAULT_DEPARTMENTS: MegaDepartment[] = [
  { title: 'الإلكترونيات', url: '/categories/electronics' },
  { title: 'الهواتف والملحقات', url: '/categories/phones' },
  { title: 'الساعات الذكية', url: '/categories/watches' },
  { title: 'الأزياء والملابس', url: '/categories/fashion' },
  { title: 'العطور والتجميل', url: '/categories/perfumes' },
  { title: 'المنزل والديكور', url: '/categories/home' },
  { title: 'الكمبيوتر والألعاب', url: '/categories/gaming' },
  { title: 'العروض اليومية', url: '/offers' },
];

export function HeroMega({
  departments_title = 'جميع الأقسام',
  departments,
  slides = [],
  promos = [],
  trust_items,
  custom_class,
  className,
}: HeroMegaProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  const deptList = departments && departments.length > 0 ? departments : DEFAULT_DEPARTMENTS;
  const slideList =
    slides.length > 0
      ? slides
      : [
          {
            tagline: 'القوة والأناقة في معصمك',
            title: 'أحدث الإصدارات بأسعار حصرية',
            price_label: 'السعر',
            price: '450 ر.س',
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
    <section className={sanitizeCustomClass('th-hero-stage', 'th-hero-mega', custom_class, className)}>
      <div className="th-container">
        <div className="th-hero-mega__grid">
          {/* All Departments Sidebar */}
          <aside className="th-dept-menu" aria-label={departments_title}>
            <div className="th-dept-menu__header">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
              <span>{departments_title}</span>
            </div>
            <ul className="th-dept-menu__list">
              {deptList.map((dept, idx) => (
                <li key={`${dept.title}-${idx}`} className="th-dept-menu__item">
                  <a href={dept.url || '/products'} className="th-dept-menu__link">
                    <span>{dept.title}</span>
                    <span className="th-dept-menu__chevron" aria-hidden="true">
                      ‹
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </aside>

          {/* Main Slider + 2 Stacked Promo Cards + 5-Col Trust Strip */}
          <div className="th-hero-mega__content">
            <div className="th-hero-mega__top">
              {/* Main Slider */}
              <div className="th-hero-mega__main" role="region" aria-roledescription="carousel" aria-label="العروض الرئيسية">
                {slideList.map((slide, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <div
                      key={`${slide.title}-${idx}`}
                      className={sanitizeCustomClass(
                        'th-hero-mega__slide',
                        isActive && 'th-hero-mega__slide--active',
                      )}
                      aria-hidden={!isActive}
                    >
                      <div>
                        {slide.tagline && <div className="th-hero-mega__tagline">{slide.tagline}</div>}
                        <h1 className="th-hero-mega__title">{slide.title}</h1>
                        {slide.price && (
                          <>
                            <div className="th-hero-mega__price-label">{slide.price_label || 'السعر'}</div>
                            <div className="th-hero-mega__price">{slide.price}</div>
                          </>
                        )}
                        <a
                          href={slide.cta_url || '/products'}
                          className="th-btn th-btn--accent th-btn--pill"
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
                      className={sanitizeCustomClass('th-mega-promo', idx === 1 && 'th-mega-promo--alt')}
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
                          width={108}
                          height={108}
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
