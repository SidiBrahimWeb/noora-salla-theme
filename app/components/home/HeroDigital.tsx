import { useState } from 'react';
import { addItemToSallaCart, sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface HeroDigitalData extends CustomClassProps {
  title?: string;
  gradient_text?: string;
  checks?: Array<{ text: string } | string>;
  primary_cta_text?: string;
  primary_cta_url?: string;
  secondary_cta_text?: string;
  secondary_cta_url?: string;
  social_proof?: string;
  preview_image?: string;
  preview_title?: string;
  preview_price?: string;
  preview_product_id?: string | number;
}

export interface HeroDigitalProps extends HeroDigitalData {
  data?: HeroDigitalData;
}

const DEFAULT_CHECKS = ['وصول فوري بعد الدفع', 'تحديثات مجانية مدى الحياة', 'دعم فني متواصل'];

export function HeroDigital(props: HeroDigitalProps) {
  const config: HeroDigitalData = props.data ?? props;
  const {
    title = 'أطلق مشروعك الرقمي ',
    gradient_text = 'بأدوات جاهزة وتسليم فوري',
    checks,
    primary_cta_text = 'ابدأ الآن',
    primary_cta_url = '/products',
    secondary_cta_text = 'تصفح الكل',
    secondary_cta_url = '/products',
    social_proof = '★★★★★ تقييم 4.9/5 من آلاف العملاء',
    preview_image,
    preview_title,
    preview_price,
    preview_product_id,
    hide_on_mobile = false,
    custom_class,
    className,
  } = config;

  const [adding, setAdding] = useState(false);

  const checkItems =
    checks && checks.length > 0
      ? checks.map((c) => (typeof c === 'string' ? c : c.text)).filter(Boolean)
      : DEFAULT_CHECKS;

  const hasPreview = Boolean(preview_image || preview_title);

  const handleQuickAdd = async () => {
    if (!preview_product_id) return;
    setAdding(true);
    try {
      await addItemToSallaCart({ id: preview_product_id, quantity: 1 });
    } finally {
      setAdding(false);
    }
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-hero-stage',
        'th-hero-digital',
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div
          className={sanitizeCustomClass(
            'th-hero-digital__box',
            !hasPreview && 'th-hero-digital__box--centered',
          )}
        >
          <div className="th-hero-digital__content">
            <h1 className="th-hero-digital__title">
              {title}
              {gradient_text && <span className="th-hero-digital__grad">{gradient_text}</span>}
            </h1>

            <ul className="th-hero-digital__checks">
              {checkItems.map((item, idx) => (
                <li key={`${item}-${idx}`} className="th-hero-digital__check-item">
                  <span className="th-hero-digital__check-badge" aria-hidden="true">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="th-hero-digital__actions">
              <a href={primary_cta_url} className="th-btn th-btn--primary">
                {primary_cta_text}
              </a>
              {secondary_cta_text && (
                <a href={secondary_cta_url} className="th-btn th-btn--outline">
                  {secondary_cta_text}
                </a>
              )}
            </div>

            {social_proof && <div className="th-hero-digital__proof">{social_proof}</div>}
          </div>

          {hasPreview && (
            <div className="th-hero-digital__preview">
              {preview_image && (
                <img
                  src={preview_image}
                  alt={preview_title || title}
                  className="th-hero-digital__preview-img"
                  loading="eager"
                  fetchPriority="high"
                />
              )}
              <div className="th-hero-digital__preview-foot">
                <div>
                  {preview_title && (
                    <div className="th-hero-digital__preview-title">{preview_title}</div>
                  )}
                  {preview_price && (
                    <div className="th-hero-digital__preview-price">{preview_price}</div>
                  )}
                </div>
                {preview_product_id && (
                  <button
                    type="button"
                    disabled={adding}
                    onClick={handleQuickAdd}
                    className="th-btn th-btn--primary th-btn--sm"
                  >
                    {adding ? '...' : 'أضف للسلة'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
