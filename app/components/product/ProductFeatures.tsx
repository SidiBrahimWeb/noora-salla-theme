import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps } from '../../lib/types';

export interface ProductFeaturesProps extends CustomClassProps {
  title?: string;
  features: string[];
}

export function ProductFeatures({
  title = 'أبرز مميزات المنتج:',
  features,
  custom_class,
  className,
}: ProductFeaturesProps) {
  if (!features || features.length === 0) {
    return null;
  }

  return (
    <div className={sanitizeCustomClass('th-pdp-features', custom_class, className)}>
      <div className="th-pdp-features__title">{title}</div>
      <ul className="th-pdp-features__list">
        {features.map((feat, idx) => (
          <li key={`${feat}-${idx}`} className="th-pdp-feature-item">
            <span className="th-pdp-feature-icon" aria-hidden="true">
              <svg
                width="14"
                height="14"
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
            <span>{feat}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
