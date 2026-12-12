import { useRef } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { clampNumber, extractDropdownValue, extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';
import { resolveItemsLimit, SectionWrapper } from './SectionWrapper';

export interface NoraTestimonialItem {
  author_name?: string;
  author_role?: string;
  rating?: number | string;
  comment?: string;
  product_name?: string;
  avatar?: unknown;
}

export interface NoraTestimonialsData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  layout?: unknown;
  reviews?: NoraTestimonialItem[];
}

export interface NoraTestimonialsProps extends NoraTestimonialsData {
  data?: NoraTestimonialsData;
}

const FALLBACK_REVIEWS: NoraTestimonialItem[] = [
  {
    author_name: 'سارة العتيبي',
    author_role: 'الرياض',
    rating: 5,
    comment: 'تجربة تسوق رائعة وتغليف أنيق جداً، وصل الطلب خلال يومين فقط وبجودة تفوق التوقع.',
    product_name: 'عميلة موثّقة',
  },
  {
    author_name: 'فهد القحطاني',
    author_role: 'جدة',
    rating: 5,
    comment: 'خدمة عملاء متعاونة ومنتجات أصلية 100%، بالتأكيد سأكرر الطلب مرة أخرى.',
    product_name: 'عميل موثّق',
  },
  {
    author_name: 'نورة الدوسري',
    author_role: 'الدمام',
    rating: 5,
    comment: 'الأسعار ممتازة وخيارات الدفع والتقسيط سهّلت عليّ الشراء بكل راحة.',
    product_name: 'عميلة موثّقة',
  },
];

export function NoraTestimonials(props: NoraTestimonialsProps) {
  const config: NoraTestimonialsData = props.data ?? props;
  const trackRef = useRef<HTMLDivElement>(null);
  const layoutChoice = extractDropdownValue(config.layout) === 'slider' ? 'slider' : 'grid';

  const itemsLimit = resolveItemsLimit(config.items_limit, 6, 1, 12);
  const list = (
    Array.isArray(config.reviews) && config.reviews.length > 0
      ? config.reviews
      : FALLBACK_REVIEWS
  ).slice(0, itemsLimit);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <SectionWrapper fields={config} baseClassName="th-section th-testimonials-section">
      <div className="th-container">
        <div className="th-section__head">
          <div className="th-section__head-group">
            {config.eyebrow && <span className="th-section__eyebrow">{config.eyebrow}</span>}
            <h2 className="th-section__title">{config.title || 'ماذا يقول عملاؤنا؟'}</h2>
          </div>

          {layoutChoice === 'slider' && (
            <div className="th-slider-controls">
              <button
                type="button"
                className="th-slider-arrow"
                onClick={() => scrollByAmount(-1)}
                aria-label="السابق"
              >
                ‹
              </button>
              <button
                type="button"
                className="th-slider-arrow"
                onClick={() => scrollByAmount(1)}
                aria-label="التالي"
              >
                ›
              </button>
            </div>
          )}
        </div>

        <div
          ref={trackRef}
          className={sanitizeCustomClass(
            'th-reviews-list',
            layoutChoice === 'slider' ? 'th-reviews-list--slider' : 'th-reviews-list--grid',
          )}
        >
          {list.map((rev, idx) => {
            const stars = clampNumber(rev.rating, 5, 1, 5);
            const avatarUrl = extractImageUrl(rev.avatar);
            const author = rev.author_name?.trim() || 'عميل المتجر';

            return (
              <article key={`${author}-${idx}`} className="th-review-card">
                <div className="th-review-card__stars" aria-label={`تقييم ${stars} من 5`}>
                  {'★'.repeat(stars)}
                  {'☆'.repeat(5 - stars)}
                </div>

                {rev.comment && <p className="th-review-card__comment">&ldquo;{rev.comment}&rdquo;</p>}

                {rev.product_name && (
                  <span className="th-review-card__product">{rev.product_name}</span>
                )}

                <div className="th-review-card__author">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={author}
                      className="th-review-card__avatar"
                      width={40}
                      height={40}
                      loading="lazy"
                    />
                  ) : (
                    <span className="th-review-card__avatar-ph" aria-hidden="true">
                      {author.slice(0, 1)}
                    </span>
                  )}
                  <div>
                    <div className="th-review-card__name">{author}</div>
                    {rev.author_role && (
                      <div className="th-review-card__role">{rev.author_role}</div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}
