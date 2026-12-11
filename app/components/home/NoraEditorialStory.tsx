import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractDropdownValue, extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';

export interface EditorialMetricItem {
  value?: string;
  label?: string;
}

export interface NoraEditorialStoryData extends CustomClassProps {
  image?: unknown;
  image_position?: unknown;
  badge?: string;
  title?: string;
  body?: string;
  metrics?: EditorialMetricItem[];
  cta_text?: string;
  cta_link?: string;
}

export interface NoraEditorialStoryProps extends NoraEditorialStoryData {
  data?: NoraEditorialStoryData;
}

export function NoraEditorialStory(props: NoraEditorialStoryProps) {
  const config: NoraEditorialStoryData = props.data ?? props;
  const store = useStore();

  const imgUrl = extractImageUrl(config.image);
  const imagePos = extractDropdownValue(config.image_position) === 'left' ? 'left' : 'right';
  const metrics = Array.isArray(config.metrics)
    ? config.metrics.filter((m) => Boolean(m?.value?.trim() || m?.label?.trim()))
    : [];
  const ctaLink = toInternalStorePath(
    config.cta_link || '/products',
    store?.url,
    store?.username,
  );

  return (
    <section
      className={sanitizeCustomClass(
        'th-section th-editorial-section',
        config.hide_on_mobile && 'th-hide-mobile',
        config.custom_class,
        config.className,
      )}
    >
      <div className="th-container">
        <div
          className={sanitizeCustomClass(
            'th-editorial-grid',
            imagePos === 'left' && 'th-editorial-grid--image-left',
          )}
        >
          <div className="th-editorial__media">
            {imgUrl ? (
              <img
                src={imgUrl}
                alt={config.title || 'قصة المتجر'}
                className="th-editorial__img"
                loading="lazy"
              />
            ) : (
              <div className="th-editorial__ph" aria-hidden="true" />
            )}
          </div>

          <div className="th-editorial__content">
            {config.badge && <span className="th-section__eyebrow">{config.badge}</span>}
            <h2 className="th-editorial__title">
              {config.title || 'جودة استثنائية صُممت لتدوم'}
            </h2>
            {config.body && (
              <div className="th-editorial__body">
                {config.body
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
              </div>
            )}

            {metrics.length > 0 && (
              <div className="th-editorial__metrics">
                {metrics.map((m, idx) => (
                  <div key={`${m.value}-${idx}`} className="th-editorial__metric">
                    <strong>{m.value}</strong>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
            )}

            {config.cta_text && (
              <div className="th-editorial__actions">
                <Link to={ctaLink} className="th-btn th-btn--primary">
                  {config.cta_text}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
