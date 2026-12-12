import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractDropdownValue, extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';
import { resolveItemsLimit, SectionWrapper } from './SectionWrapper';

export interface CategoryShowcaseItem {
  image?: unknown;
  title?: string;
  subtitle?: string;
  link?: string;
}

export interface NoraCategoriesGridData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  source?: unknown;
  layout?: unknown;
  items?: CategoryShowcaseItem[];
}

export interface NoraCategoriesGridProps extends NoraCategoriesGridData {
  data?: NoraCategoriesGridData;
}

const FALLBACK_CATEGORIES: Array<{ title: string; subtitle: string; link: string; image: string }> = [
  { title: 'وصل حديثاً', subtitle: 'تشكيلة الموسم', link: '/products', image: '' },
  { title: 'الأكثر مبيعاً', subtitle: 'اختيارات العملاء', link: '/products', image: '' },
  { title: 'العروض الخاصة', subtitle: 'خصومات فورية', link: '/offers', image: '' },
  { title: 'الماركات', subtitle: 'أصلية 100%', link: '/brands', image: '' },
];

export function NoraCategoriesGrid(props: NoraCategoriesGridProps) {
  const config: NoraCategoriesGridData = props.data ?? props;
  const store = useStore();
  const { data: headerMenu } = useQuery(menu.queries.header());

  const sourceChoice = extractDropdownValue(config.source) || 'auto';
  const layoutChoice = extractDropdownValue(config.layout) || 'circles';
  const layout =
    layoutChoice === 'cards' || layoutChoice === 'pills' ? layoutChoice : 'circles';

  const manualItems = Array.isArray(config.items)
    ? config.items
        .filter((it) => Boolean(it?.title?.trim()))
        .map((it) => ({
          title: it.title!.trim(),
          subtitle: it.subtitle?.trim() || '',
          link: toInternalStorePath(it.link || '/products', store?.url, store?.username),
          image: extractImageUrl(it.image),
        }))
    : [];

  const autoItems =
    headerMenu && headerMenu.length > 0
      ? headerMenu.slice(0, 10).map((item) => ({
          title: item.title,
          subtitle: '',
          link: toInternalStorePath(item.url || '/products', store?.url, store?.username),
          image: extractImageUrl((item as unknown as { image?: unknown }).image),
        }))
      : [];

  const itemsLimit = resolveItemsLimit(config.items_limit, 10, 2, 16);

  const list = (
    sourceChoice === 'manual' && manualItems.length > 0
      ? manualItems
      : autoItems.length > 0
        ? autoItems
        : manualItems.length > 0
          ? manualItems
          : FALLBACK_CATEGORIES
  ).slice(0, itemsLimit);

  return (
    <SectionWrapper fields={config} baseClassName="th-section th-categories-showcase">
      <div className="th-container">
        {(config.eyebrow || config.title) && (
          <div className="th-section__head">
            <div className="th-section__head-group">
              {config.eyebrow && <span className="th-section__eyebrow">{config.eyebrow}</span>}
              {config.title && <h2 className="th-section__title">{config.title}</h2>}
            </div>
          </div>
        )}

        <div className={sanitizeCustomClass('th-cats-grid', `th-cats-grid--${layout}`)}>
          {list.map((cat, idx) => (
            <Link
              key={`${cat.title}-${idx}`}
              to={cat.link}
              className={sanitizeCustomClass('th-cat-card', `th-cat-card--${layout}`)}
            >
              <div className="th-cat-card__media">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.title}
                    className="th-cat-card__img"
                    loading="lazy"
                  />
                ) : (
                  <span className="th-cat-card__initial" aria-hidden="true">
                    {cat.title.slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="th-cat-card__body">
                <span className="th-cat-card__title">{cat.title}</span>
                {cat.subtitle && <span className="th-cat-card__sub">{cat.subtitle}</span>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
}
