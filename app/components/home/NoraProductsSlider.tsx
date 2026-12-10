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
  products?:
    | PickerValue
    | PickerValue[]
    | { source?: string; source_value?: PickerValue[] }
    | SallaProduct[];
  limit?: number | string;
  show_tabs?: boolean;
  show_filter_tabs?: boolean;
}

export interface NoraProductsSliderProps extends NoraProductsSliderData {
  data?: NoraProductsSliderData;
}

interface SallaProductSdkLike {
  product?: {
    fetch?: (params?: Record<string, unknown>) => Promise<unknown>;
  };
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
    const obj =
      typeof item === 'object'
        ? (item as { id?: unknown; value?: unknown; key?: unknown })
        : null;
    const rawVal = obj ? (obj.id ?? obj.value ?? obj.key) : item;
    const num = Number(rawVal);
    if (Number.isFinite(num) && num > 0) {
      ids.push(num);
    }
  }
  return ids;
}

function normalizeSourceKey(raw: PickerValue | PickerValue[]): NoraProductSourceKey {
  const val = extractSingleValue(raw)?.toLowerCase();
  switch (val) {
    case 'oldest':
    case 'source-oldest':
      return 'oldest';
    case 'sales':
    case 'source-sales':
    case 'best_selling':
    case 'most_sales':
      return 'sales';
    case 'most_rated':
    case 'source-most-rated':
    case 'top-rated':
    case 'top_rated':
      return 'most_rated';
    case 'category':
    case 'source-category':
    case 'categories':
      return 'category';
    case 'selected':
    case 'source-selected':
    case 'chosen_products':
      return 'selected';
    case 'latest':
    case 'source-latest':
    case 'all':
    default:
      return 'latest';
  }
}

function isProductLike(item: unknown): item is SallaProduct {
  return (
    typeof item === 'object' &&
    item !== null &&
    ('id' in item || 'sku' in item) &&
    'name' in item
  );
}

function isPrehydratedProductList(raw: unknown): raw is SallaProduct[] {
  return Array.isArray(raw) && raw.length > 0 && isProductLike(raw[0]);
}

/**
 * Extracts a normalized product array from any Salla API / SDK response shape:
 * direct array, `{ items }`, `{ data }`, `{ products }`, or nested `{ data: { items | products | data } }`.
 */
function extractItems(raw: unknown, depth = 0): SallaProduct[] {
  if (!raw || depth > 3) return [];
  if (Array.isArray(raw)) {
    return raw.filter(isProductLike);
  }
  if (typeof raw === 'object') {
    const record = raw as {
      items?: unknown;
      products?: unknown;
      data?: unknown;
      result?: unknown;
    };
    const candidates = [record.items, record.products, record.data, record.result];
    for (const candidate of candidates) {
      if (Array.isArray(candidate)) {
        const filtered = candidate.filter(isProductLike);
        if (filtered.length > 0) return filtered;
      } else if (candidate && typeof candidate === 'object') {
        const nested = extractItems(candidate, depth + 1);
        if (nested.length > 0) return nested;
      }
    }
  }
  return [];
}

/**
 * Safety-net fetcher invoked only when `product.queries.list` returns empty or errors.
 * Mirrors `LatestProducts.tsx` (`product.list({ source: 'latest' })` without `perPage`)
 * and falls back to `window.salla.product.fetch` on the client if needed.
 */
async function fetchFallbackCatalogProducts(): Promise<SallaProduct[]> {
  try {
    const direct = await product.list({ source: 'latest' });
    const directItems = extractItems(direct);
    if (directItems.length > 0) return directItems;
  } catch {
    // Fall through to Salla SDK fallback below
  }

  if (typeof window !== 'undefined') {
    const sdk = (window as unknown as { salla?: SallaProductSdkLike }).salla;
    if (sdk?.product?.fetch) {
      try {
        const sdkRes = await sdk.product.fetch({ source: 'latest' });
        const sdkItems = extractItems(sdkRes);
        if (sdkItems.length > 0) return sdkItems;
      } catch {
        // Ignore and return empty
      }
    }
  }

  return [];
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
    hide_on_mobile = false,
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

  const prehydratedProducts = useMemo<SallaProduct[]>(
    () => (isPrehydratedProductList(rawProducts) ? rawProducts : []),
    [rawProducts],
  );

  // Support both flat `source` dropdown and Salla nested `products.source`
  const merchantSource = useMemo<NoraProductSourceKey>(() => {
    const explicit = extractSingleValue(rawSource);
    if (explicit) return normalizeSourceKey(explicit);
    if (
      rawProducts &&
      typeof rawProducts === 'object' &&
      !Array.isArray(rawProducts) &&
      'source' in rawProducts &&
      rawProducts.source
    ) {
      return normalizeSourceKey(rawProducts.source);
    }
    return 'latest';
  }, [rawSource, rawProducts]);

  const categoryIds = useMemo(() => extractNumericIds(rawCategory), [rawCategory]);
  const selectedIds = useMemo(() => {
    if (prehydratedProducts.length > 0) return [];
    return extractNumericIds(
      rawProducts as PickerValue | PickerValue[] | { source_value?: PickerValue[] },
    );
  }, [rawProducts, prehydratedProducts.length]);

  // 'all' uses the merchant's configured source (defaulting cleanly to 'latest')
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

  // Build clean list params without passing `sourceValue: undefined`
  const listParams = useMemo(() => {
    if (queryParams.sourceValue && queryParams.sourceValue.length > 0) {
      return {
        source: queryParams.source,
        sourceValue: queryParams.sourceValue,
        perPage: queryParams.perPage,
      };
    }
    return {
      source: queryParams.source,
      perPage: queryParams.perPage,
    };
  }, [queryParams.source, queryParams.sourceValue, queryParams.perPage]);

  const {
    data: result,
    isPending: isPrimaryPending,
    isFetching: isPrimaryFetching,
    isError: isPrimaryError,
  } = useQuery({
    ...product.queries.list(listParams),
    staleTime: 60_000,
    retry: 2,
  });

  const primaryItems = useMemo(() => extractItems(result), [result]);

  // Tier 2 fallback: whenever a non-latest source errors or returns 0 items, try `latest`
  const shouldFallbackLatest =
    queryParams.source !== 'latest' &&
    ((!isPrimaryPending && primaryItems.length === 0) || isPrimaryError);

  const {
    data: fallbackResult,
    isPending: isFallbackPending,
    isFetching: isFallbackFetching,
    isError: isFallbackError,
  } = useQuery({
    ...product.queries.list({ source: 'latest', perPage: limit }),
    enabled: shouldFallbackLatest,
    staleTime: 60_000,
    retry: 2,
  });

  const fallbackItems = useMemo(() => extractItems(fallbackResult), [fallbackResult]);

  // Tier 3 safety net: if both primary and tier-2 fallback settled with 0 items,
  // invoke bare `product.list({ source: 'latest' })` + `window.salla.product.fetch`.
  const primarySettledEmpty = !isPrimaryPending && (primaryItems.length === 0 || isPrimaryError);
  const tier2SettledEmpty =
    !shouldFallbackLatest || (!isFallbackPending && (fallbackItems.length === 0 || isFallbackError));
  const shouldRunSafetyFallback =
    prehydratedProducts.length === 0 && primarySettledEmpty && tier2SettledEmpty;

  const {
    data: safetyItems = [],
    isPending: isSafetyPending,
    isFetching: isSafetyFetching,
  } = useQuery({
    queryKey: ['nora-products-slider-safety-fallback'],
    queryFn: fetchFallbackCatalogProducts,
    enabled: shouldRunSafetyFallback,
    staleTime: 60_000,
    retry: 1,
  });

  const displayProducts = useMemo<SallaProduct[]>(() => {
    const rawItems =
      primaryItems.length > 0
        ? primaryItems
        : fallbackItems.length > 0
          ? fallbackItems
          : safetyItems.length > 0
            ? safetyItems
            : prehydratedProducts;

    if (queryParams.reverseOrder) {
      return [...rawItems].reverse().slice(0, limit);
    }
    return rawItems.slice(0, limit);
  }, [
    primaryItems,
    fallbackItems,
    safetyItems,
    prehydratedProducts,
    queryParams.reverseOrder,
    limit,
  ]);

  const showSkeleton =
    displayProducts.length === 0 &&
    (isPrimaryPending ||
      (shouldFallbackLatest && isFallbackPending) ||
      (shouldRunSafetyFallback && isSafetyPending));
  const isRefreshing =
    displayProducts.length > 0 &&
    (isPrimaryFetching || isFallbackFetching || isSafetyFetching);

  const scrollTrack = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = 310;
    const sign = direction === 'next' ? (isRTL ? -1 : 1) : isRTL ? 1 : -1;
    el.scrollBy({ left: sign * distance, behavior: 'smooth' });
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-section',
        'th-product-slider',
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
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
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="th-slider-arrow"
              onClick={() => scrollTrack('next')}
              aria-label="التالي"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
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
            isRefreshing && 'th-product-slider__track--refreshing',
          )}
        >
          {showSkeleton ? (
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
              <NoraProductCard key={String(item.id)} product={item} index={index} />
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
