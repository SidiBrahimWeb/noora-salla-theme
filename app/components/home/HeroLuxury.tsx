import { useState } from 'react';
import { addItemToSallaCart, sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface HeroLuxuryProps extends CustomClassProps {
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

export function HeroLuxury({
  badge = '✦ مجموعة مختارة',
  title = 'تصاميم هادئة ترتقي بتفاصيل يومك',
  description = 'تشكيلة مختارة بعناية تجمع بين الجودة العالية والتفاصيل الراقية مع شحن سريع.',
  primary_cta_text = 'تسوق المجموعة',
  primary_cta_url = '/products',
  secondary_cta_text,
  secondary_cta_url = '/offers',
  image,
  glass_title,
  glass_subtitle,
  glass_product_id,
  custom_class,
  className,
}: HeroLuxuryProps) {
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
    <section className={sanitizeCustomClass('th-hero-stage', 'th-hero-luxury', custom_class, className)}>
      <div className="th-container">
        <div className="th-hero-luxury__box">
          <div>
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

          <div className="th-hero-luxury__visual">
            {image && (
              <img
                src={image}
                alt={title}
                className="th-hero-luxury__img"
                loading="eager"
                fetchPriority="high"
              />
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
