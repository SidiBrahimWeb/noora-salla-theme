import { useMemo, useRef, useState } from 'react';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { NoraProductCard } from '../product/NoraProductCard';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import type { CustomClassProps, SallaProduct } from '../../lib/types';

export interface NoraProductsSliderProps extends CustomClassProps {
  eyebrow?: string;
  title?: string;
  show_filter_tabs?: boolean;
  products?: SallaProduct[];
}

const ALL_TAB = 'الكل';

function getCategoryName(product: SallaProduct): string | null {
  if (!product.category) return null;
  if (typeof product.category === 'string') return product.category;
  return product.category.name || null;
}

export function NoraProductsSlider({
  eyebrow = 'الأكثر طلباً اليوم',
  title = 'عروض اليوم',
  show_filter_tabs = true,
  products = [],
  custom_class,
  className,
}: NoraProductsSliderProps) {
  const { isRTL = true } = useTheme();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>(ALL_TAB);

  const categories = useMemo(() => {
    const unique = new Set<string>([ALL_TAB]);
    for (const product of products) {
      const cat = getCategoryName(product);
      if (cat) unique.add(cat);
    }
    return Array.from(unique);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === ALL_TAB) return products;
    return products.filter((p) => getCategoryName(p) === activeCategory);
  }, [products, activeCategory]);

  const scrollTrack = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = 300;
    const sign = direction === 'next' ? (isRTL ? -1 : 1) : isRTL ? 1 : -1;
    el.scrollBy({ left: sign * distance, behavior: 'smooth' });
  };

  return (
    <section
      className={sanitizeCustomClass('th-section', 'th-product-slider', custom_class, className)}
    >
      <div className="th-container">
        <div className="th-section__head">
          <div>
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
              ‹
            </button>
            <button
              type="button"
              className="th-slider-arrow"
              onClick={() => scrollTrack('next')}
              aria-label="التالي"
            >
              ›
            </button>
          </div>
        </div>

        {show_filter_tabs && categories.length > 1 && (
          <div className="th-filter-tabs" role="tablist" aria-label="تصفية المنتجات حسب القسم">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={cat === activeCategory}
                className={sanitizeCustomClass(
                  'th-filter-tab',
                  cat === activeCategory && 'th-filter-tab--active',
                )}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div ref={trackRef} className="th-product-slider__track">
          {filteredProducts.length === 0 ? (
            <div className="th-product-slider__empty">لا توجد منتجات متاحة حالياً.</div>
          ) : (
            filteredProducts.map((product, index) => (
              <NoraProductCard key={product.id} product={product} index={index} />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
