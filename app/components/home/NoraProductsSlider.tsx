import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { NoraProductCard } from '../product/NoraProductCard';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps, SallaProduct } from '../../lib/types';

type PickerValue =
  | string
  | number
  | { id?: unknown; value?: unknown; key?: unknown }
  | null
  | undefined;

type NoraProductSourceKey =
  | 'latest'
  | 'oldest'
  | 'sales'
  | 'most_rated'
  | 'category'
  | 'selected';

type QuickTabKey = 'all' | 'latest' | 'sales' | 'most_rated';

export interface NoraProductsSliderData extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  source?: PickerValue | PickerValue[];
  category?: PickerValue | PickerValue[];
  products?: PickerValue | PickerValue[] | { source_value?: PickerValue[] } | SallaProduct[];
  limit?: number | string;
  show_tabs?: boolean;
  show_filter_tabs?: boolean;
}

export interface NoraProductsSliderProps extends NoraProductsSliderData {
  data?: NoraProductsSliderData;
}

const QUICK_TABS: ReadonlyArray<{ key: QuickTabKey; label: string }> = [
  { key: 'all', label: 'الكل' },
  { key: 'latest', label: 'الأحدث' },
  { key: 'sales', label: 'الأكثر مبيعاً' },
  { key: 'most_rated', label: 'الأعلى تقييماً' },
];

function extractSingleValue(raw: PickerValue | PickerValue[]): string | undefined {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (first == null) return undefined;
  if (typeof first === 'string' || typeof first === 'number') {
    const str = String(first).trim();
    return str.length > 0 ? str : undefined;
  }
  if (typeof first === 'object') {
    const val = first.value ?? first.id ?? first.key;
    if (val != null && String(val).trim().length > 0) return String(val).trim();
  }
  return undefined;
}

function extractNumericIds(
  raw: PickerValue | PickerValue[] | { source_value?: PickerValue[] } | null | undefined,
): number[] {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'object' && 'source_value' in raw && Array.isArray(raw.source_value)
      ? raw.source_value
      : [raw];

  const ids: number[] = [];
  for (const item of list) {
    if (item == null) continue;
    const obj = typeof item === 'object' ? (item as { id?: unknown; value?: unknown; key?: unknown }) : null;
    const rawVal = obj ? (obj.id ?? obj.value ?? obj.key) : item;
    const num = Number(rawVal);
    if (Number.isFinite(num) && num > 0) {
      ids.push(num);
    }
  }
  return ids;
}

function normalizeSourceKey(raw: PickerValue | PickerValue[]): NoraProductSourceKey {
  const val = extractSingleValue(raw);
  switch (val) {
    case 'oldest':
    case 'sales':
    case 'most_rated':
    case 'category':
    case 'selected':
      return val;
    default:
      return 'latest';
  }
}

export function NoraProductsSlider(props: NoraProductsSliderProps) {
  const config: NoraProductsSliderData = props.data ?? props;
  const {
    eyebrow = 'الأكثر طلباً اليوم',
    title = 'عروض اليوم',
    source: rawSource,
    category: rawCategory,
    products: rawProducts,
    limit: rawLimit = 8,
    show_tabs,
    show_filter_tabs,
    custom_class,
    className,
  } = config;

  const { isRTL = true } = useTheme();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<QuickTabKey>('all');

  const showTabs = show_tabs ?? show_filter_tabs ?? true;
  const parsedLimit = Number(rawLimit);
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(4, Math.min(16, Math.round(parsedLimit)))
    : 8;

  const merchantSource = normalizeSourceKey(rawSource);
  const categoryIds = useMemo(() => extractNumericIds(rawCategory), [rawCategory]);
  const selectedIds = useMemo(() => {
    if (
      Array.isArray(rawProducts) &&
      rawProducts.length > 0 &&
      typeof rawProducts[0] === 'object' &&
      rawProducts[0] !== null &&
      'name' in rawProducts[0] &&
      'price' in rawProducts[0]
    ) {
      return [];
    }
    return extractNumericIds(
      rawProducts as PickerValue | PickerValue[] | { source_value?: PickerValue[] },
    );
  }, [rawProducts]);

  // Determine effective query parameters based on quick-filter tab or merchant config
  const effectiveMode: NoraProductSourceKey =
    activeTab === 'all' ? merchantSource : activeTab;

  const queryParams = useMemo<{
    source: ProductsListSource;
    sourceValue?: number[];
    perPage: number;
    reverseOrder: boolean;
  }>(() => {
    switch (effectiveMode) {
      case 'sales':
        return { source: 'sales', perPage: limit, reverseOrder: false };
      case 'most_rated':
        return { source: 'top-rated', perPage: limit, reverseOrder: false };
      case 'oldest':
        return { source: 'latest', perPage: Math.max(limit * 2, 24), reverseOrder: true };
      case 'category':
        if (categoryIds.length > 0) {
          return {
            source: 'categories',
            sourceValue: categoryIds,
            perPage: limit,
            reverseOrder: false,
          };
        }
        return { source: 'latest', perPage: limit, reverseOrder: false };
      case 'selected':
        if (selectedIds.length > 0) {
          return {
            source: 'selected',
            sourceValue: selectedIds,
            perPage: limit,
            reverseOrder: false,
          };
        }
        return { source: 'latest', perPage: limit, reverseOrder: false };
      case 'latest':
      default:
        return { source: 'latest', perPage: limit, reverseOrder: false };
    }
  }, [effectiveMode, categoryIds, selectedIds, limit]);

  const { data: result, isLoading, isFetching } = useQuery(
    product.queries.list({
      source: queryParams.source,
      sourceValue: queryParams.sourceValue,
      perPage: queryParams.perPage,
    }),
  );

  // Fallback to latest products if a specific tab/source returned empty
  const shouldFallbackLatest =
    !isLoading &&
    queryParams.source !== 'latest' &&
    (!result?.items || result.items.length === 0);

  const { data: fallbackResult } = useQuery({
    ...product.queries.list({ source: 'latest', perPage: limit }),
    enabled: shouldFallbackLatest,
  });

  const displayProducts = useMemo<SallaProduct[]>(() => {
    const rawItems =
      result?.items && result.items.length > 0
        ? result.items
        : fallbackResult?.items ?? [];

    const mapped = rawItems as unknown as SallaProduct[];
    if (queryParams.reverseOrder) {
      return [...mapped].reverse().slice(0, limit);
    }
    return mapped.slice(0, limit);
  }, [result?.items, fallbackResult?.items, queryParams.reverseOrder, limit]);

  const scrollTrack = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = 310;
    const sign = direction === 'next' ? (isRTL ? -1 : 1) : isRTL ? 1 : -1;
    el.scrollBy({ left: sign * distance, behavior: 'smooth' });
  };

  return (
    <section
      className={sanitizeCustomClass('th-section', 'th-product-slider', custom_class, className)}
    >
      <div className="th-container">
        <div className="th-section__head">
          <div className="th-section__head-group">
            {eyebrow && <span className="th-section__eyebrow">{eyebrow}</span>}
            <h2 className="th-section__title">{title}</h2>
          </div>

          <div className="th-slider-controls">
            <button
              type="button"
              className="th-slider-arrow"
              onClick={() => scrollTrack('prev')}
              aria-label="السابق"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="th-slider-arrow"
              onClick={() => scrollTrack('next')}
              aria-label="التالي"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          </div>
        </div>

        {showTabs && (
          <div className="th-filter-tabs" role="tablist" aria-label="تصفية المنتجات">
            {QUICK_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={tab.key === activeTab}
                className={sanitizeCustomClass(
                  'th-filter-tab',
                  tab.key === activeTab && 'th-filter-tab--active',
                )}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div
          ref={trackRef}
          className={sanitizeCustomClass(
            'th-product-slider__track',
            isFetching && !isLoading && 'th-product-slider__track--refreshing',
          )}
        >
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={`skeleton-${idx}`} className="th-product-skeleton" aria-hidden="true">
                <div className="th-product-skeleton__media" />
                <div className="th-product-skeleton__body">
                  <div className="th-product-skeleton__line th-product-skeleton__line--sm" />
                  <div className="th-product-skeleton__line" />
                  <div className="th-product-skeleton__line th-product-skeleton__line--md" />
                  <div className="th-product-skeleton__btn" />
                </div>
              </div>
            ))
          ) : displayProducts.length > 0 ? (
            displayProducts.map((item, index) => (
              <NoraProductCard key={item.id} product={item} index={index} />
            ))
          ) : (
            <div className="th-product-slider__empty">
              لا توجد منتجات مطابقة في هذا القسم حالياً.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
