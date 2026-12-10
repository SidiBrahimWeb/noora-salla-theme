import { useState } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface CinematicSlide {
  pill?: string;
  title: string;
  description?: string;
  image?: string;
  primary_cta_text?: string;
  primary_cta_url?: string;
  secondary_cta_text?: string;
  secondary_cta_url?: string;
}

export interface HeroCinematicData extends CustomClassProps {
  slides?: CinematicSlide[];
}

export interface HeroCinematicProps extends HeroCinematicData {
  data?: HeroCinematicData;
}

export function HeroCinematic(props: HeroCinematicProps) {
  const config: HeroCinematicData = props.data ?? props;
  const { slides = [], hide_on_mobile = false, custom_class, className } = config;
  const [activeIndex, setActiveIndex] = useState(0);

  const list: CinematicSlide[] =
    slides.length > 0
      ? slides
      : [
          {
            pill: 'إصدار حصري',
            title: 'أداء فائق بتصميم لا يعرف التنازل',
            description: 'اكتشف التشكيلة الجديدة بأسعار تنافسية وتقسيط ميسّر بدون فوائد.',
            primary_cta_text: 'استكشف العروض',
            primary_cta_url: '/products',
          },
        ];

  const current = list[activeIndex % list.length];

  return (
    <section
      className={sanitizeCustomClass(
        'th-hero-stage',
        'th-hero-cinematic',
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div
          className="th-hero-cinematic__wrap"
          role="region"
          aria-roledescription="carousel"
          aria-label="البانر السينمائي"
        >
          {current.image && (
            <img
              src={current.image}
              alt={current.title}
              className="th-hero-cinematic__bg"
              loading="eager"
              fetchPriority="high"
            />
          )}
          <div className="th-hero-cinematic__overlay" aria-hidden="true" />

          <div className="th-hero-cinematic__body">
            {current.pill && <span className="th-hero-cinematic__pill">{current.pill}</span>}
            <h1 className="th-hero-cinematic__title">{current.title}</h1>
            {current.description && (
              <p className="th-hero-cinematic__desc">{current.description}</p>
            )}

            <div className="th-hero-cinematic__actions">
              <a
                href={current.primary_cta_url || '/products'}
                className="th-btn th-btn--light th-btn--pill"
              >
                {current.primary_cta_text || 'استكشف العروض'}
              </a>
              {current.secondary_cta_text && (
                <a
                  href={current.secondary_cta_url || '/offers'}
                  className="th-btn th-btn--outline-light th-btn--pill"
                >
                  {current.secondary_cta_text}
                </a>
              )}
            </div>
          </div>

          {list.length > 1 && (
            <div className="th-hero-cinematic__dots" role="tablist" aria-label="اختر الشريحة">
              {list.map((slide, idx) => (
                <button
                  key={`${slide.title}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`شريحة ${idx + 1}: ${slide.title}`}
                  className={sanitizeCustomClass(
                    'th-hero-cinematic__dot',
                    idx === activeIndex && 'th-hero-cinematic__dot--active',
                  )}
                  onClick={() => setActiveIndex(idx)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
