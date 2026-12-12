import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractDropdownValue, extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';
import { resolveItemsLimit, SectionWrapper } from './SectionWrapper';

export interface PromoBannerItem {
  image?: unknown;
  mobile_image?: unknown;
  badge?: string;
  title?: string;
  subtitle?: string;
  cta_text?: string;
  link?: string;
}

export interface NoraPromoBannersData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  layout?: unknown;
  banners?: PromoBannerItem[];
}

export interface NoraPromoBannersProps extends NoraPromoBannersData {
  data?: NoraPromoBannersData;
}

const FALLBACK_BANNERS: PromoBannerItem[] = [
  {
    badge: 'عرض خاص',
    title: 'تشكيلة الموسم الجديدة',
    subtitle: 'تصاميم مختارة بعناية وجودة عالية',
    cta_text: 'تسوق الآن',
    link: '/products',
  },
  {
    badge: 'وفر حتى 30%',
    title: 'عروض نهاية الأسبوع',
    subtitle: 'خصومات حصرية لفترة محدودة',
    cta_text: 'استكشف العروض',
    link: '/offers',
  },
];

export function NoraPromoBanners(props: NoraPromoBannersProps) {
  const config: NoraPromoBannersData = props.data ?? props;
  const store = useStore();

  const layoutRaw = extractDropdownValue(config.layout) || '2-cols';
  const layout =
    layoutRaw === '3-cols' || layoutRaw === 'bento-asymmetric' ? layoutRaw : '2-cols';

  const itemsLimit = resolveItemsLimit(config.items_limit, 4, 1, 6);
  const items = (
    Array.isArray(config.banners) && config.banners.length > 0
      ? config.banners
      : FALLBACK_BANNERS
  ).slice(0, itemsLimit);

  return (
    <SectionWrapper fields={config} baseClassName="th-section th-promo-banners">
      <div className="th-container">
        {(config.eyebrow || config.title) && (
          <div className="th-section__head">
            <div className="th-section__head-group">
              {config.eyebrow && <span className="th-section__eyebrow">{config.eyebrow}</span>}
              {config.title && <h2 className="th-section__title">{config.title}</h2>}
            </div>
          </div>
        )}

        <div className={sanitizeCustomClass('th-promo-grid', `th-promo-grid--${layout}`)}>
          {items.map((banner, idx) => {
            const desktopImg = extractImageUrl(banner.image);
            const mobileImg = extractImageUrl(banner.mobile_image);
            const href = toInternalStorePath(banner.link || '/offers', store?.url, store?.username);
            const isHeroBento = layout === 'bento-asymmetric' && idx === 0;

            return (
              <Link
                key={`${banner.title || 'banner'}-${idx}`}
                to={href}
                className={sanitizeCustomClass(
                  'th-promo-card',
                  isHeroBento && 'th-promo-card--featured',
                  !desktopImg && 'th-promo-card--gradient',
                )}
              >
                {desktopImg && (
                  <picture className="th-promo-card__media">
                    {mobileImg && <source media="(max-width: 767px)" srcSet={mobileImg} />}
                    <img
                      src={desktopImg}
                      alt={banner.title || 'بنر ترويجي'}
                      className="th-promo-card__img"
                      loading="lazy"
                    />
                  </picture>
                )}
                <div className="th-promo-card__scrim" aria-hidden="true" />
                <div className="th-promo-card__content">
                  {banner.badge && <span className="th-promo-card__badge">{banner.badge}</span>}
                  {banner.title && <h3 className="th-promo-card__title">{banner.title}</h3>}
                  {banner.subtitle && (
                    <p className="th-promo-card__subtitle">{banner.subtitle}</p>
                  )}
                  {banner.cta_text && (
                    <span className="th-promo-card__cta">
                      {banner.cta_text} <span aria-hidden="true">←</span>
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
}
