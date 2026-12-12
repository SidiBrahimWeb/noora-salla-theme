import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HookSlot } from '@salla.sa/twilight-theme-engine/hooks';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { SallaComments } from '@salla.sa/twilight-components-react/comments';
import {
  addItemToSallaCart,
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
} from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractDropdownValue } from '../../lib/theme-settings';
import type {
  NoraThemeSettings,
  SallaProduct,
  SallaProductOption,
  SallaProductOptionValue,
} from '../../lib/types';
import { NoraProductCard } from './NoraProductCard';
import { ProductFeatures } from './ProductFeatures';

const PDP_PAYMENT_METHODS = ['مدى', 'فيزا', 'ماستركارد', 'أبل باي', 'تابي', 'تمارا'];

export interface ProductPageViewProps {
  product: SallaProduct;
  breadcrumbs?: Array<{ title: string; url?: string }>;
}

type PdpTab = 'desc' | 'specs' | 'reviews';

function getSafeOptionValues(opt: SallaProductOption): SallaProductOptionValue[] {
  return Array.isArray(opt.values) ? opt.values : [];
}

function getRatingInfo(rating: SallaProduct['rating']): { stars: number; count: number } | null {
  if (!rating) return null;
  const stars = Number(rating.stars);
  const count = Number(rating.count ?? 0);
  if (!Number.isFinite(stars) || stars <= 0) return null;
  return { stars, count: Number.isFinite(count) ? count : 0 };
}

export function ProductPageView({ product, breadcrumbs }: ProductPageViewProps) {
  const store = useStore();
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;
  const storeUrl = store?.url;
  const storeUsername = store?.username;

  const enableBreadcrumbs = settings?.enable_breadcrumbs !== false;
  const imageFit = extractDropdownValue(settings?.pdp_image_fit) === 'contain' ? 'contain' : 'cover';
  const showStock = settings?.pdp_show_stock !== false;
  const showBrand = settings?.pdp_show_brand !== false;
  const showPayments = settings?.pdp_show_payments !== false;
  const stickyMobileCta = settings?.pdp_sticky_mobile_cta !== false;
  const stickyMiniBar = settings?.pdp_sticky_mini_bar !== false;
  const hasMobileAppBar = settings?.enable_mobile_app_bar !== false;

  const gallery = useMemo(() => {
    if (Array.isArray(product.images) && product.images.length > 0) {
      return product.images
        .filter((img) => Boolean(img?.url))
        .map((img) => ({ url: img.url, alt: img.alt || product.name }));
    }
    const single =
      typeof product.image === 'string'
        ? product.image
        : product.image && typeof product.image === 'object'
          ? product.image.url
          : '';
    return single ? [{ url: single, alt: product.name }] : [];
  }, [product]);

  const selectableOptions = useMemo(
    () => (Array.isArray(product.options) ? product.options.filter((o) => getSafeOptionValues(o).length > 0) : []),
    [product.options],
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string | number, string | number>>(
    () => {
      const initial: Record<string | number, string | number> = {};
      for (const opt of selectableOptions) {
        const vals = getSafeOptionValues(opt);
        const def = vals.find((v) => v.is_default) ?? vals[0];
        if (def) initial[opt.id] = def.id;
      }
      return initial;
    },
  );
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<PdpTab>('desc');
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [showMiniBar, setShowMiniBar] = useState(false);

  // Track scroll for sticky mini bar (SSR-safe: only read window.scrollY in useEffect)
  useEffect(() => {
    if (!stickyMiniBar) {
      setShowMiniBar(false);
      return;
    }
    const onScroll = () => {
      setShowMiniBar(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [stickyMiniBar]);

  // Close lightbox on Escape & navigate with arrow keys
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && gallery.length > 1) {
        setActiveImageIdx((prev) => (prev + 1) % gallery.length);
      } else if (e.key === 'ArrowLeft' && gallery.length > 1) {
        setActiveImageIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, gallery.length]);

  const unitPrice = useMemo(() => {
    let base = extractMoneyAmount(product.sale_price ?? product.price);
    for (const opt of selectableOptions) {
      const chosenId = selectedOptions[opt.id];
      const chosen = getSafeOptionValues(opt).find((v) => v.id === chosenId);
      if (chosen?.price) {
        base = extractMoneyAmount(chosen.price);
      } else if (chosen?.additional_price) {
        base += Number(chosen.additional_price) || 0;
      }
    }
    return base;
  }, [product.sale_price, product.price, selectableOptions, selectedOptions]);

  const regularUnitPrice = extractMoneyAmount(product.regular_price ?? product.price);
  const totalPrice = unitPrice * quantity;
  const regularTotal = regularUnitPrice * quantity;
  const hasDiscount = regularUnitPrice > unitPrice && unitPrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((regularUnitPrice - unitPrice) / regularUnitPrice) * 100)
    : 0;
  const installmentAmount = (totalPrice / 4).toFixed(2);

  const isOutOfStock =
    product.is_available === false ||
    product.is_out_of_stock === true ||
    product.status === 'out';

  const ratingInfo = getRatingInfo(product.rating);

  const brandName =
    typeof product.brand === 'string'
      ? product.brand
      : product.brand && typeof product.brand === 'object'
        ? product.brand.name
        : undefined;

  const categoryName =
    typeof product.category === 'string'
      ? product.category
      : product.category && typeof product.category === 'object'
        ? product.category.name
        : undefined;

  const featuresList = useMemo(() => {
    if (Array.isArray(product.features) && product.features.length > 0) return product.features;
    return [
      'منتج أصلي 100% ومضمون الجودة',
      'شحن سريع وتغليف آمن لجميع المناطق',
      'إمكانية التقسيط على 4 دفعات بدون فوائد',
      'استبدال واسترجاع سهل وفق سياسة المتجر',
    ];
  }, [product.features]);

  // Related products with automatic fallback to latest store products
  const numericProductId = Number(product.id);
  const { data: relatedRes, isPending: relatedPending } = useQuery({
    ...productApi.queries.list({
      source: 'related',
      sourceValue: Number.isFinite(numericProductId) && numericProductId > 0 ? [numericProductId] : undefined,
      perPage: 8,
    }),
    enabled: Number.isFinite(numericProductId) && numericProductId > 0,
    staleTime: 60_000,
    retry: 1,
  });

  const relatedRaw = (relatedRes?.items ?? []) as unknown as SallaProduct[];
  const needLatestFallback = !relatedPending && relatedRaw.length === 0;

  const { data: latestFallbackRes } = useQuery({
    ...productApi.queries.list({ source: 'latest', perPage: 8 }),
    enabled: needLatestFallback,
    staleTime: 60_000,
    retry: 1,
  });

  const relatedProducts = useMemo<SallaProduct[]>(() => {
    const pool =
      relatedRaw.length > 0
        ? relatedRaw
        : ((latestFallbackRes?.items ?? []) as unknown as SallaProduct[]);
    return pool.filter((p) => String(p.id) !== String(product.id)).slice(0, 8);
  }, [relatedRaw, latestFallbackRes?.items, product.id]);

  const handleAddToCart = async (redirectCart = false) => {
    if (isOutOfStock) return;
    setAdding(true);
    try {
      await addItemToSallaCart({
        id: product.id,
        quantity,
        options: Object.keys(selectedOptions).length > 0 ? selectedOptions : undefined,
      });
      setAdded(true);
      if (redirectCart && typeof window !== 'undefined') {
        window.location.assign(toInternalStorePath('/cart', storeUrl, storeUsername));
      } else if (typeof window !== 'undefined') {
        window.setTimeout(() => setAdded(false), 1800);
      }
    } finally {
      setAdding(false);
    }
  };

  const mainImage = gallery[activeImageIdx] ?? gallery[0];
  const hasHtmlDescription =
    typeof product.description === 'string' && /<[a-z][\s\S]*>/i.test(product.description);

  return (
    <section className="th-pdp">
      <div className="th-container">
        <HookSlot name="product:start" context={{ product }} />
        <HookSlot name="product:single.start" context={{ product }} />

        {/* Top Bar & Breadcrumbs */}
        {enableBreadcrumbs && (
          <div className="th-pdp__top-bar">
            <nav className="th-breadcrumbs" aria-label="مسار التنقل">
              <Link to="/">الرئيسية</Link>
              {breadcrumbs && breadcrumbs.length > 0 ? (
                breadcrumbs
                  .filter((b) => Boolean(b.title))
                  .map((crumb, idx) => (
                    <span key={`${crumb.title}-${idx}`} className="th-breadcrumbs__item">
                      <span aria-hidden="true">/</span>
                      {crumb.url ? (
                        <Link to={toInternalStorePath(crumb.url, storeUrl, storeUsername)}>
                          {crumb.title}
                        </Link>
                      ) : (
                        <span>{crumb.title}</span>
                      )}
                    </span>
                  ))
              ) : categoryName ? (
                <span className="th-breadcrumbs__item">
                  <span aria-hidden="true">/</span>
                  <span>{categoryName}</span>
                </span>
              ) : null}
              <span aria-hidden="true">/</span>
              <span className="th-breadcrumbs__current">{product.name}</span>
            </nav>

            <Link to="/" className="th-btn th-btn--outline th-btn--sm">
              العودة للرئيسية
            </Link>
          </div>
        )}

        {/* Main Product Grid */}
        <div className="th-pdp__grid">
          {/* Gallery */}
          <div className="th-pdp__gallery">
            <div className="th-pdp__stage">
              {mainImage ? (
                <button
                  type="button"
                  className="th-pdp__zoom-trigger"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="تكبير صورة المنتج"
                >
                  <img
                    src={mainImage.url}
                    alt={mainImage.alt}
                    className={sanitizeCustomClass(
                      'th-pdp__main-img',
                      imageFit === 'contain' && 'th-pdp__main-img--contain',
                    )}
                    loading="eager"
                    fetchPriority="high"
                  />
                  <span className="th-pdp__zoom-hint" aria-hidden="true">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="11" cy="11" r="7" />
                      <path d="m21 21-4.35-4.35" />
                      <path d="M11 8v6M8 11h6" />
                    </svg>
                  </span>
                </button>
              ) : (
                <div className="th-pdp__placeholder" aria-hidden="true" />
              )}

              {hasDiscount && discountPct > 0 && (
                <span className="th-pdp__discount-badge">خصم {discountPct}%</span>
              )}
            </div>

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
            <HookSlot name="product:details.start" context={{ product }} />

            <div className="th-pdp__meta">
              <div className="th-pdp__meta-badges">
                {showStock && (
                  <span
                    className={sanitizeCustomClass(
                      'th-pdp__stock-badge',
                      isOutOfStock ? 'th-pdp__stock-badge--out' : 'th-pdp__stock-badge--in',
                    )}
                  >
                    {isOutOfStock ? 'نفدت الكمية' : 'متوفر للشحن الفوري'}
                  </span>
                )}
                {showBrand && brandName && <span className="th-pdp__brand-badge">{brandName}</span>}
              </div>

              <div className="th-pdp__meta-right">
                {ratingInfo && (
                  <span className="th-pdp__rating">
                    ★ {ratingInfo.stars.toFixed(1)} ({ratingInfo.count} تقييم)
                  </span>
                )}
                {product.sku && <span className="th-pdp__sku">SKU: {product.sku}</span>}
              </div>
            </div>

            <h1 className="th-pdp__title">{product.name}</h1>

            {product.subtitle && <p className="th-pdp__subtitle">{product.subtitle}</p>}

            <HookSlot name="product:single.price.before" context={{ product }} />

            <div className="th-price-row">
              <span className="th-pdp__price">{formatPrice(totalPrice)}</span>
              {hasDiscount && (
                <>
                  <span className="th-pdp__old-price">{formatPrice(regularTotal)}</span>
                  {discountPct > 0 && (
                    <span className="th-pdp__save-pill">وفر {discountPct}%</span>
                  )}
                </>
              )}
            </div>

            <HookSlot name="product:single.price.after" context={{ product }} />

            {/* Dedicated Product Features Card */}
            <ProductFeatures features={featuresList} />

            <HookSlot name="product:single.form.start" context={{ product }} />

            {/* Product Options / Variants */}
            {selectableOptions.map((opt) => {
              const vals = getSafeOptionValues(opt);
              return (
                <div key={String(opt.id)} className="th-pdp__option-group">
                  <div className="th-pdp__label">{opt.name}:</div>
                  <div className="th-swatches" role="group" aria-label={opt.name}>
                    {vals.map((val) => {
                      const isSelected = selectedOptions[opt.id] === val.id;
                      return (
                        <button
                          key={String(val.id)}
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
                          {val.color && (
                            <span
                              className="th-swatch__dot"
                              style={{ backgroundColor: val.color }}
                              aria-hidden="true"
                            />
                          )}
                          <span>{val.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Quantity Stepper */}
            <div className="th-pdp__qty-row">
              <span className="th-pdp__label">الكمية:</span>
              <div className="th-qty-stepper" role="group" aria-label="اختيار الكمية">
                <button
                  type="button"
                  className="th-qty-stepper__btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  aria-label="تقليل الكمية"
                >
                  −
                </button>
                <span className="th-qty-stepper__val" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  className="th-qty-stepper__btn"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  disabled={isOutOfStock}
                  aria-label="زيادة الكمية"
                >
                  +
                </button>
              </div>
            </div>

            {/* Installment Container */}
            {totalPrice > 0 && (
              <div className="th-installment-box">
                <span>
                  قسّمها على 4 دفعات بدون فوائد بقيمة <strong>{installmentAmount} ر.س</strong>
                </span>
                <span className="th-installment-box__brand">تابي / تمارا</span>
              </div>
            )}

            {/* Actions */}
            <div className="th-pdp__actions">
              <button
                type="button"
                disabled={adding || isOutOfStock}
                onClick={() => handleAddToCart(false)}
                className="th-btn th-btn--primary th-pdp__cta-main"
              >
                {isOutOfStock
                  ? 'نفدت الكمية'
                  : adding
                    ? 'جاري الإضافة...'
                    : added
                      ? '✓ تمت الإضافة للسلة'
                      : `أضف للسلة — ${formatPrice(totalPrice)}`}
              </button>
              <button
                type="button"
                disabled={adding || isOutOfStock}
                onClick={() => handleAddToCart(true)}
                className="th-btn th-btn--outline"
              >
                اشترِ الآن
              </button>
            </div>

            {showPayments && (
              <div className="th-pdp-payments" aria-label="وسائل الدفع المتاحة">
                <span className="th-pdp-payments__label">وسائل الدفع المتاحة:</span>
                <div className="th-payment-badges">
                  {PDP_PAYMENT_METHODS.map((method) => (
                    <span key={method} className="th-payment-badge">
                      {method}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <HookSlot name="product:single.form.end" context={{ product }} />
            <HookSlot name="product:details.end" context={{ product }} />
          </div>
        </div>

        {/* Product Details Tabs */}
        <HookSlot name="product:single.description" context={{ product }} />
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
              المواصفات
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
              التقييمات ({ratingInfo?.count ?? 0})
            </button>
          </div>

          <div className="th-pdp-tabs__body" role="tabpanel">
            {activeTab === 'desc' &&
              (hasHtmlDescription && product.description ? (
                <div
                  className="th-pdp-desc-html"
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              ) : (
                <p>{product.description || product.subtitle || 'لا يوجد وصف إضافي لهذا المنتج.'}</p>
              ))}

            {activeTab === 'specs' && (
              <div>
                {Array.isArray(product.specifications) && product.specifications.length > 0 ? (
                  <ul className="th-pdp-specs-list">
                    {product.specifications.map((spec, idx) => (
                      <li key={`${spec.label}-${idx}`}>
                        <strong>{spec.label}:</strong> {spec.value}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="th-pdp-specs-list">
                    {product.sku && (
                      <li>
                        <strong>رمز المنتج (SKU):</strong> {product.sku}
                      </li>
                    )}
                    {brandName && (
                      <li>
                        <strong>العلامة التجارية:</strong> {brandName}
                      </li>
                    )}
                    {categoryName && (
                      <li>
                        <strong>التصنيف:</strong> {categoryName}
                      </li>
                    )}
                    <li>
                      <strong>الحالة:</strong> {isOutOfStock ? 'غير متوفر حالياً' : 'متوفر'}
                    </li>
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="th-pdp-reviews">
                {ratingInfo && (
                  <p className="th-pdp-reviews__summary">
                    ★ تقييم عام <strong>{ratingInfo.stars.toFixed(1)}</strong> من 5 بناءً على{' '}
                    {ratingInfo.count} تقييم.
                  </p>
                )}
                {Number.isFinite(numericProductId) && numericProductId > 0 ? (
                  <SallaComments itemId={numericProductId} type={"product" as import("react").ComponentProps<typeof SallaComments>["type"]} />
                ) : (
                  <p>لا توجد تقييمات بعد لهذا المنتج.</p>
                )}
              </div>
            )}
          </div>
        </div>

        <HookSlot name="product:single.description.end" context={{ product }} />

        {/* Related Products Section */}
        <HookSlot name="product:related.start" context={{ product }} />

        {relatedProducts.length > 0 && (
          <div className="th-pdp-related">
            <div className="th-section__head">
              <div className="th-section__head-group">
                <span className="th-section__eyebrow">قد يعجبك أيضاً</span>
                <h2 className="th-section__title">منتجات ذات صلة</h2>
              </div>
            </div>
            <div className="th-product-slider__track">
              {relatedProducts.map((item, idx) => (
                <NoraProductCard key={String(item.id)} product={item} index={idx} />
              ))}
            </div>
          </div>
        )}

        <HookSlot name="product:related.end" context={{ product }} />

        <HookSlot name="product:single.end" context={{ product }} />
        <HookSlot name="product:end" context={{ product }} />
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && mainImage && (
        <div
          className="th-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة صورة المنتج"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="th-lightbox__inner" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="th-lightbox__close"
              onClick={() => setLightboxOpen(false)}
              aria-label="إغلاق المعاينة"
            >
              ✕
            </button>
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  className="th-lightbox__nav th-lightbox__nav--prev"
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev - 1 + gallery.length) % gallery.length)
                  }
                  aria-label="الصورة السابقة"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="th-lightbox__nav th-lightbox__nav--next"
                  onClick={() => setActiveImageIdx((prev) => (prev + 1) % gallery.length)}
                  aria-label="الصورة التالية"
                >
                  ›
                </button>
              </>
            )}
            <img
              src={mainImage.url}
              alt={mainImage.alt}
              width={1200}
              height={1200}
              className="th-lightbox__img"
            />
          </div>
        </div>
      )}

      {/* Sticky Mini Bar (Desktop/Tablet on scroll) */}
      {stickyMiniBar && (
        <div
          className={sanitizeCustomClass(
            'th-pdp-mini-bar',
            showMiniBar && 'th-pdp-mini-bar--visible',
          )}
          aria-hidden={!showMiniBar}
        >
          <div className="th-container th-pdp-mini-bar__inner">
            <div className="th-pdp-mini-bar__product">
              {mainImage && (
                <img
                  src={mainImage.url}
                  alt={mainImage.alt}
                  className="th-pdp-mini-bar__thumb"
                  width={44}
                  height={44}
                  loading="lazy"
                />
              )}
              <div className="th-pdp-mini-bar__info">
                <div className="th-pdp-mini-bar__title">{product.name}</div>
                <div className="th-pdp-mini-bar__price">
                  <strong>{formatPrice(totalPrice)}</strong>
                  {hasDiscount && (
                    <span className="th-old-price">{formatPrice(regularTotal)}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="th-pdp-mini-bar__actions">
              <div className="th-qty-stepper th-qty-stepper--sm" role="group" aria-label="الكمية">
                <button
                  type="button"
                  className="th-qty-stepper__btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  aria-label="تقليل الكمية"
                >
                  −
                </button>
                <span className="th-qty-stepper__val">{quantity}</span>
                <button
                  type="button"
                  className="th-qty-stepper__btn"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  disabled={isOutOfStock}
                  aria-label="زيادة الكمية"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={adding || isOutOfStock}
                onClick={() => handleAddToCart(false)}
                className="th-btn th-btn--primary th-btn--sm"
              >
                {isOutOfStock
                  ? 'نفدت الكمية'
                  : adding
                    ? 'جاري الإضافة...'
                    : added
                      ? '✓ تمت الإضافة'
                      : 'أضف للسلة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Mobile Add-to-Cart + Quantity Bar */}
      {stickyMobileCta && (
        <div
          className={sanitizeCustomClass(
            'th-pdp-sticky-mobile',
            hasMobileAppBar && 'th-pdp-sticky-mobile--above-nav',
          )}
        >
          <div className="th-pdp-sticky-mobile__meta">
            <div className="th-pdp-sticky-mobile__label">الإجمالي</div>
            <strong>{formatPrice(totalPrice)}</strong>
          </div>
          <div className="th-pdp-sticky-mobile__controls">
            <div className="th-qty-stepper th-qty-stepper--sm" role="group" aria-label="الكمية">
              <button
                type="button"
                className="th-qty-stepper__btn"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || isOutOfStock}
                aria-label="تقليل الكمية"
              >
                −
              </button>
              <span className="th-qty-stepper__val">{quantity}</span>
              <button
                type="button"
                className="th-qty-stepper__btn"
                onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                disabled={isOutOfStock}
                aria-label="زيادة الكمية"
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={() => handleAddToCart(false)}
              className="th-btn th-btn--primary th-btn--sm"
            >
              {isOutOfStock ? 'نفدت الكمية' : adding ? 'جاري الإضافة...' : 'أضف للسلة'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
