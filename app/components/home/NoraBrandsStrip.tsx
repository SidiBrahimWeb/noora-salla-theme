import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractDropdownValue, extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';

export interface NoraBrandItem {
  logo?: unknown;
  name?: string;
  link?: string;
}

export interface NoraBrandsStripData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  display_mode?: unknown;
  brands?: NoraBrandItem[];
}

export interface NoraBrandsStripProps extends NoraBrandsStripData {
  data?: NoraBrandsStripData;
}

const FALLBACK_BRANDS: NoraBrandItem[] = [
  { name: 'NORA Studio', link: '/brands' },
  { name: 'Atelier', link: '/brands' },
  { name: 'Lumière', link: '/brands' },
  { name: 'Maison', link: '/brands' },
  { name: 'Velvet', link: '/brands' },
  { name: 'Aura', link: '/brands' },
];

export function NoraBrandsStrip(props: NoraBrandsStripProps) {
  const config: NoraBrandsStripData = props.data ?? props;
  const store = useStore();
  const mode = extractDropdownValue(config.display_mode) === 'marquee' ? 'marquee' : 'grid';

  const list =
    Array.isArray(config.brands) && config.brands.length > 0 ? config.brands : FALLBACK_BRANDS;

  const renderBrandCard = (brand: NoraBrandItem, key: string) => {
    const logoUrl = extractImageUrl(brand.logo);
    const name = brand.name?.trim() || 'ماركة';
    const href = toInternalStorePath(brand.link || '/brands', store?.url, store?.username);

    return (
      <Link key={key} to={href} className="th-brand-tile" aria-label={name}>
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={name}
            className="th-brand-tile__img"
            loading="lazy"
          />
        ) : (
          <span className="th-brand-tile__text">{name}</span>
        )}
      </Link>
    );
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-section th-section--compact th-brands-strip',
        config.hide_on_mobile && 'th-hide-mobile',
        config.custom_class,
        config.className,
      )}
    >
      <div className="th-container">
        {(config.eyebrow || config.title) && (
          <div className="th-section__head th-section__head--centered">
            <div className="th-section__head-group th-section__head-group--centered">
              {config.eyebrow && <span className="th-section__eyebrow">{config.eyebrow}</span>}
              {config.title && <h2 className="th-section__title">{config.title}</h2>}
            </div>
          </div>
        )}

        {mode === 'marquee' ? (
          <div className="th-brands-marquee">
            <div className="th-brands-marquee__track">
              {list.map((b, i) => renderBrandCard(b, `a-${b.name || 'b'}-${i}`))}
              {list.map((b, i) => renderBrandCard(b, `b-${b.name || 'b'}-${i}`))}
            </div>
          </div>
        ) : (
          <div className="th-brands-grid">
            {list.map((b, i) => renderBrandCard(b, `g-${b.name || 'b'}-${i}`))}
          </div>
        )}
      </div>
    </section>
  );
}
