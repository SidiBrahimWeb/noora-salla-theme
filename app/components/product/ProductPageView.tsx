import { useMemo, useState } from 'react';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import {
  addItemToSallaCart,
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
} from '../../lib/salla-cart';
import type { SallaProduct } from '../../lib/types';
import { ProductFeatures } from './ProductFeatures';

export interface ProductPageViewProps {
  product: SallaProduct;
  breadcrumbs?: Array<{ title: string; url?: string }>;
}

const BUNDLE_TIERS = [
  { qty: 1, discount: 1, label: 'اشترِ 1', sub: 'السعر العادي', isSave: false },
  { qty: 2, discount: 0.85, label: 'اشترِ 2', sub: 'وفر 15%', isSave: true },
  { qty: 3, discount: 0.75, label: 'اشترِ 3', sub: 'وفر 25%', isSave: true },
] as const;

type PdpTab = 'desc' | 'specs' | 'reviews';

export function ProductPageView({ product, breadcrumbs }: ProductPageViewProps) {
  const gallery = useMemo(() => {
    if (product.images && product.images.length > 0) {
      return product.images.map((img) => ({ url: img.url, alt: img.alt || product.name }));
    }
    const single = typeof product.image === 'string' ? product.image : product.image?.url;
    return single ? [{ url: single, alt: product.name }] : [];
  }, [product]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string | number, string | number>>(
    () => {
      const initial: Record<string | number, string | number> = {};
      for (const opt of product.options ?? []) {
        const def = opt.values.find((v) => v.is_default) ?? opt.values[0];
        if (def) initial[opt.id] = def.id;
      }
      return initial;
    },
  );
  const [bundleQty, setBundleQty] = useState<1 | 2 | 3>(1);
  const [activeTab, setActiveTab] = useState<PdpTab>('desc');
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const unitPrice = useMemo(() => {
    let base = extractMoneyAmount(product.sale_price ?? product.price);
    for (const opt of product.options ?? []) {
      const chosenId = selectedOptions[opt.id];
      const chosen = opt.values.find((v) => v.id === chosenId);
      if (chosen?.price) {
        base = extractMoneyAmount(chosen.price);
      } else if (chosen?.additional_price) {
        base += chosen.additional_price;
      }
    }
    return base;
  }, [product, selectedOptions]);

  const regularUnitPrice = extractMoneyAmount(product.regular_price ?? product.price);
  const activeTier = BUNDLE_TIERS.find((t) => t.qty === bundleQty) ?? BUNDLE_TIERS[0];
  const totalPrice = Math.round(unitPrice * bundleQty * activeTier.discount);
  const regularTotal = Math.round(regularUnitPrice * bundleQty);
  const hasDiscount = regularTotal > totalPrice && totalPrice > 0;
  const installmentAmount = (totalPrice / 4).toFixed(2);

  const featuresList = useMemo(() => {
    if (product.features && product.features.length > 0) return product.features;
    return [
      'منتج أصلي 100% ومضمون الجودة',
      'شحن سريع وتغليف آمن لجميع المناطق',
      'إمكانية التقسيط على 4 دفعات بدون فوائد',
      'استبدال واسترجاع سهل وفق سياسة المتجر',
    ];
  }, [product.features]);

  const categoryName =
    typeof product.category === 'string' ? product.category : product.category?.name;

  const handleAddToCart = async (redirectCheckout = false) => {
    setAdding(true);
    try {
      await addItemToSallaCart({
        id: product.id,
        quantity: bundleQty,
        options: Object.keys(selectedOptions).length > 0 ? selectedOptions : undefined,
      });
      setAdded(true);
      if (redirectCheckout && typeof window !== 'undefined') {
        window.location.assign('/cart');
      } else if (typeof window !== 'undefined') {
        window.setTimeout(() => setAdded(false), 1800);
      }
    } finally {
      setAdding(false);
    }
  };

  const mainImage = gallery[activeImageIdx] ?? gallery[0];

  return (
    <section className="th-pdp">
      <div className="th-container">
        <HookSlot name="product:single.start" context={{ product }} />

        {/* Top Bar & Breadcrumbs */}
        <div className="th-pdp__top-bar">
          <nav className="th-breadcrumbs" aria-label="مسار التنقل">
            <a href="/">الرئيسية</a>
            {breadcrumbs && breadcrumbs.length > 0 ? (
              breadcrumbs.map((crumb, idx) => (
                <span key={`${crumb.title}-${idx}`}>
                  {' / '}
                  {crumb.url ? <a href={crumb.url}>{crumb.title}</a> : <span>{crumb.title}</span>}
                </span>
              ))
            ) : categoryName ? (
              <>
                <span aria-hidden="true">/</span>
                <span>{categoryName}</span>
              </>
            ) : null}
            <span aria-hidden="true">/</span>
            <span className="th-breadcrumbs__current">{product.name}</span>
          </nav>

          <a href="/" className="th-btn th-btn--outline th-btn--sm">
            العودة للرئيسية
          </a>
        </div>

        {/* Main Product Grid */}
        <div className="th-pdp__grid">
          {/* Gallery */}
          <div className="th-pdp__gallery">
            {mainImage && (
              <img
                src={mainImage.url}
                alt={mainImage.alt}
                className="th-pdp__main-img"
                loading="eager"
                fetchPriority="high"
              />
            )}

            {gallery.length > 1 && (
              <div className="th-pdp__thumbs" role="list" aria-label="صور المنتج">
                {gallery.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    className={sanitizeCustomClass(
                      'th-pdp__thumb-btn',
                      idx === activeImageIdx && 'th-pdp__thumb-btn--active',
                    )}
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`عرض الصورة ${idx + 1}`}
                    aria-pressed={idx === activeImageIdx}
                  >
                    <img
                      src={img.url}
                      alt={img.alt}
                      className="th-pdp__thumb"
                      width={72}
                      height={72}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sticky Buy Box */}
          <div className="th-pdp__buy-box">
            <div className="th-pdp__meta">
              {product.rating?.stars ? (
                <span>
                  ★ {product.rating.stars.toFixed(1)} ({product.rating.count ?? 0} تقييم)
                </span>
              ) : (
                <span />
              )}
              {product.sku && <span>SKU: {product.sku}</span>}
            </div>

            <h1 className="th-pdp__title">{product.name}</h1>

            <HookSlot name="product:single.price.before" context={{ product }} />

            <div className="th-price-row">
              <span className="th-pdp__price">{formatPrice(totalPrice)}</span>
              {hasDiscount && (
                <span className="th-pdp__old-price">{formatPrice(regularTotal)}</span>
              )}
            </div>

            <HookSlot name="product:single.price.after" context={{ product }} />

            {/* Dedicated Product Features Card with Checkmark Icon Badges */}
            <ProductFeatures features={featuresList} />

            <HookSlot name="product:single.form.start" context={{ product }} />

            {/* Product Options */}
            {(product.options ?? []).map((opt) => (
              <div key={opt.id}>
                <div className="th-pdp__label">{opt.name}:</div>
                <div className="th-swatches" role="group" aria-label={opt.name}>
                  {opt.values.map((val) => {
                    const isSelected = selectedOptions[opt.id] === val.id;
                    return (
                      <button
                        key={val.id}
                        type="button"
                        className={sanitizeCustomClass(
                          'th-swatch',
                          isSelected && 'th-swatch--active',
                        )}
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedOptions((prev) => ({ ...prev, [opt.id]: val.id }))
                        }
                      >
                        {val.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Bundle Tiers */}
            <div>
              <div className="th-pdp__label">باقات التوفير:</div>
              <div className="th-pdp-bundles" role="group" aria-label="باقات التوفير">
                {BUNDLE_TIERS.map((tier) => (
                  <button
                    key={tier.qty}
                    type="button"
                    className={sanitizeCustomClass(
                      'th-bundle-card',
                      bundleQty === tier.qty && 'th-bundle-card--active',
                    )}
                    aria-pressed={bundleQty === tier.qty}
                    onClick={() => setBundleQty(tier.qty)}
                  >
                    <span>{tier.label}</span>
                    <span className={tier.isSave ? 'th-bundle-card__save' : 'th-bundle-card__sub'}>
                      {tier.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Installment Container */}
            <div className="th-installment-box">
              <span>
                قسّمها على 4 دفعات بدون فوائد بقيمة <strong>{installmentAmount} ر.س</strong>
              </span>
              <span className="th-installment-box__brand">تابي / تمارا</span>
            </div>

            {/* Actions */}
            <div className="th-pdp__actions">
              <button
                type="button"
                disabled={adding || product.is_available === false}
                onClick={() => handleAddToCart(false)}
                className="th-btn th-btn--primary th-pdp__cta-main"
              >
                {product.is_available === false
                  ? 'نفدت الكمية'
                  : adding
                    ? 'جاري الإضافة...'
                    : added
                      ? '✓ تمت الإضافة للسلة'
                      : `أضف للسلة — ${formatPrice(totalPrice)}`}
              </button>
              <button
                type="button"
                disabled={adding || product.is_available === false}
                onClick={() => handleAddToCart(true)}
                className="th-btn th-btn--accent"
              >
                اشترِ الآن
              </button>
            </div>

            <HookSlot name="product:single.form.end" context={{ product }} />
          </div>
        </div>

        {/* Product Details Tabs */}
        <HookSlot name="product:single.description.start" context={{ product }} />

        <div className="th-pdp-tabs">
          <div className="th-pdp-tabs__head" role="tablist" aria-label="تفاصيل المنتج">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'desc'}
              className={sanitizeCustomClass(
                'th-pdp-tab-btn',
                activeTab === 'desc' && 'th-pdp-tab-btn--active',
              )}
              onClick={() => setActiveTab('desc')}
            >
              الوصف الكامل
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'specs'}
              className={sanitizeCustomClass(
                'th-pdp-tab-btn',
                activeTab === 'specs' && 'th-pdp-tab-btn--active',
              )}
              onClick={() => setActiveTab('specs')}
            >
              المواصفات التقنية
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              className={sanitizeCustomClass(
                'th-pdp-tab-btn',
                activeTab === 'reviews' && 'th-pdp-tab-btn--active',
              )}
              onClick={() => setActiveTab('reviews')}
            >
              التقييمات ({product.rating?.count ?? 0})
            </button>
          </div>

          <div className="th-pdp-tabs__body" role="tabpanel">
            {activeTab === 'desc' && (
              <p>{product.description || product.subtitle || 'لا يوجد وصف إضافي لهذا المنتج.'}</p>
            )}

            {activeTab === 'specs' && (
              <div>
                {product.specifications && product.specifications.length > 0 ? (
                  <ul>
                    {product.specifications.map((spec, idx) => (
                      <li key={`${spec.label}-${idx}`}>
                        <strong>{spec.label}:</strong> {spec.value}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>
                    {product.sku ? `رمز المنتج: ${product.sku} • ` : ''}
                    {categoryName ? `التصنيف: ${categoryName} • ` : ''}
                    الضمان: شامل ومعتمد.
                  </p>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <p>
                {product.rating?.stars
                  ? `★★★★★ تقييم عام ${product.rating.stars.toFixed(1)} من 5 بناءً على ${product.rating.count ?? 0} تقييم موثّق.`
                  : 'لا توجد تقييمات بعد لهذا المنتج.'}
              </p>
            )}
          </div>
        </div>

        <HookSlot name="product:single.description.end" context={{ product }} />
        <HookSlot name="product:single.end" context={{ product }} />
      </div>

      {/* Sticky Mobile Add-to-Cart Bar */}
      <div className="th-pdp-sticky-mobile">
        <div>
          <div className="th-pdp-sticky-mobile__label">الإجمالي</div>
          <strong>{formatPrice(totalPrice)}</strong>
        </div>
        <button
          type="button"
          disabled={adding || product.is_available === false}
          onClick={() => handleAddToCart(false)}
          className="th-btn th-btn--primary th-btn--sm"
        >
          {adding ? 'جاري الإضافة...' : 'أضف للسلة'}
        </button>
      </div>
    </section>
  );
}
