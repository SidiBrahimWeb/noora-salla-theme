import { useState } from 'react';
import { addItemToSallaCart, sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface HeroLuxuryData extends CustomClassProps {
  badge?: string;
  title?: string;
  description?: string;
  primary_cta_text?: string;
  primary_cta_url?: string;
  secondary_cta_text?: string;
  secondary_cta_url?: string;
  image?: string;
  glass_title?: string;
  glass_subtitle?: string;
  glass_product_id?: string | number;
}

export interface HeroLuxuryProps extends HeroLuxuryData {
  data?: HeroLuxuryData;
}

export function HeroLuxury(props: HeroLuxuryProps) {
  const config: HeroLuxuryData = props.data ?? props;
  const {
    badge = 'مجموعة مختارة',
    title = 'تصاميم هادئة ترتقي بتفاصيل يومك',
    description = 'تشكيلة مختارة بعناية تجمع بين الجودة العالية والتفاصيل الراقية مع شحن سريع لجميع المناطق.',
    primary_cta_text = 'تسوق المجموعة',
    primary_cta_url = '/products',
    secondary_cta_text,
    secondary_cta_url = '/offers',
    image,
    glass_title,
    glass_subtitle,
    glass_product_id,
    hide_on_mobile = false,
    custom_class,
    className,
  } = config;

  const [adding, setAdding] = useState(false);

  const handleQuickAdd = async () => {
    if (!glass_product_id) return;
    setAdding(true);
    try {
      await addItemToSallaCart({ id: glass_product_id, quantity: 1 });
    } finally {
      setAdding(false);
    }
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-hero-stage',
        'th-hero-luxury',
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div className="th-hero-luxury__box">
          <div className="th-hero-luxury__content">
            {badge && <span className="th-hero-luxury__badge">{badge}</span>}
            <h1 className="th-hero-luxury__title">{title}</h1>
            {description && <p className="th-hero-luxury__desc">{description}</p>}

            <div className="th-hero-luxury__actions">
              <a href={primary_cta_url} className="th-btn th-btn--primary">
                {primary_cta_text}
              </a>
              {secondary_cta_text && (
                <a href={secondary_cta_url} className="th-btn th-btn--outline">
                  {secondary_cta_text}
                </a>
              )}
            </div>
          </div>

          <div
            className={sanitizeCustomClass(
              'th-hero-luxury__visual',
              !image && 'th-hero-luxury__visual--placeholder',
            )}
          >
            {image ? (
              <img
                src={image}
                alt={title}
                className="th-hero-luxury__img"
                loading="eager"
                fetchPriority="high"
              />
            ) : (
              <div className="th-hero-luxury__editorial-fallback" aria-hidden="true">
                <span className="th-hero-luxury__fallback-mark">NORA</span>
                <span className="th-hero-luxury__fallback-caption">تشكيلة مختارة بعناية</span>
              </div>
            )}

            {glass_title && (
              <div className="th-hero-luxury__glass">
                <div>
                  <div className="th-hero-luxury__glass-title">{glass_title}</div>
                  {glass_subtitle && (
                    <div className="th-hero-luxury__glass-sub">{glass_subtitle}</div>
                  )}
                </div>
                {glass_product_id && (
                  <button
                    type="button"
                    disabled={adding}
                    onClick={handleQuickAdd}
                    className="th-btn th-btn--primary th-btn--sm"
                  >
                    {adding ? '...' : 'أضف'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
