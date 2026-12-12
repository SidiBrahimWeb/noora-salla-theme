import type { ReactNode } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps, TrustStripItem } from '../../lib/types';
import { resolveItemsLimit, SectionWrapper } from './SectionWrapper';

export const DEFAULT_TRUST_ITEMS: TrustStripItem[] = [
  { icon: 'truck', title: 'توصيل مجاني', subtitle: 'للطلبات فوق 300 ر.س' },
  { icon: 'headset', title: 'دعم متواصل', subtitle: 'خدمة عملاء سريعة' },
  { icon: 'card', title: 'دفع آمن', subtitle: 'مدى، أبل باي، تابي' },
  { icon: 'shield', title: 'متجر موثّق', subtitle: 'موثوقية عالية ومعتمدة' },
  { icon: 'check', title: 'ضمان شامل', subtitle: 'استبدال واسترجاع سهل' },
];

function renderTrustIcon(icon?: string): ReactNode {
  switch (icon) {
    case 'truck':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M10 17h4V5H2v12h3" />
          <path d="M14 9h4l4 4v4h-3" />
          <circle cx="7.5" cy="17.5" r="2.5" />
          <circle cx="17.5" cy="17.5" r="2.5" />
        </svg>
      );
    case 'headset':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      );
    case 'card':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      );
    case 'shield':
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
  }
}

export interface NoraTrustStripData extends CustomClassProps {
  items?: TrustStripItem[];
  embedded?: boolean;
}

export interface NoraTrustStripProps extends NoraTrustStripData {
  data?: NoraTrustStripData;
}

export function NoraTrustStrip(props: NoraTrustStripProps) {
  const config: NoraTrustStripData = props.data ?? props;
  const { items, embedded = false, custom_class, className } = config;
  const itemsLimit = resolveItemsLimit(config.items_limit, 5, 1, 5);
  const list = (items && items.length > 0 ? items : DEFAULT_TRUST_ITEMS).slice(0, itemsLimit);

  const content = (
    <div
      className={sanitizeCustomClass(
        'th-hero-trust-strip',
        embedded && custom_class,
        embedded && className,
      )}
    >
      {list.map((item, idx) => (
        <div key={`${item.title}-${idx}`} className="th-hero-trust-card">
          <div className="th-hero-trust-card__icon">{renderTrustIcon(item.icon)}</div>
          <div className="th-hero-trust-card__body">
            <div className="th-hero-trust-card__title">{item.title}</div>
            {item.subtitle && <div className="th-hero-trust-card__sub">{item.subtitle}</div>}
          </div>
        </div>
      ))}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <SectionWrapper fields={config} baseClassName="th-section th-section--compact">
      <div className="th-container">{content}</div>
    </SectionWrapper>
  );
}
