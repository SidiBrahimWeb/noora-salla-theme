import { useState } from 'react';
import {
  addItemToSallaCart,
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
  toggleSallaWishlist,
} from '../../lib/salla-cart';
import type { ProductCardProps, SallaProductOptionValue } from '../../lib/types';

function resolveImage(product: ProductCardProps['product']): string {
  if (typeof product.image === 'string') return product.image;
  if (product.image?.url) return product.image.url;
  if (product.images && product.images.length > 0) return product.images[0].url;
  return '';
}

function resolveProductUrl(product: ProductCardProps['product']): string {
  if (product.url) return product.url;
  const slug = product.slug || 'product';
  return `/${slug}/p${product.id}`;
}

export function NoraProductCard({ product, custom_class }: ProductCardProps) {
  const firstOption = product.options?.[0];
  const optionValues: SallaProductOptionValue[] = firstOption?.values ?? [];
  const defaultIdx = Math.max(
    0,
    optionValues.findIndex((v) => v.is_default),
  );

  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const [wished, setWished] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedValue = optionValues[selectedIdx];
  const basePrice = extractMoneyAmount(product.sale_price ?? product.price);
  const optionPrice = selectedValue?.price ? extractMoneyAmount(selectedValue.price) : null;
  const activePrice = optionPrice ?? basePrice + (selectedValue?.additional_price ?? 0);

  const regularPrice = extractMoneyAmount(product.regular_price ?? product.price);
  const hasDiscount = regularPrice > activePrice && activePrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((regularPrice - activePrice) / regularPrice) * 100)
    : 0;
  const badgeText =
    product.promotion_title || product.badge || (discountPct > 0 ? `خصم ${discountPct}%` : '');
  const productUrl = resolveProductUrl(product);
  const imageUrl = resolveImage(product);

  const handleQuickAdd = async () => {
    setAdding(true);
    try {
      const optionsPayload =
        firstOption && selectedValue ? { [firstOption.id]: selectedValue.id } : undefined;
      await addItemToSallaCart({
        id: product.id,
        quantity: 1,
        options: optionsPayload,
      });
      setAddedFeedback(true);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => setAddedFeedback(false), 1600);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    setWished((prev) => !prev);
    await toggleSallaWishlist(product.id);
  };

  return (
    <article className={sanitizeCustomClass('th-product-card', custom_class)}>
      <div className="th-product-card__media">
        <a href={productUrl} className="th-product-card__media-link" aria-label={product.name}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              className="th-product-card__img"
              loading="lazy"
            />
          ) : (
            <div className="th-product-card__placeholder" aria-hidden="true" />
          )}
        </a>

        {badgeText && <span className="th-product-card__badge">{badgeText}</span>}

        <button
          type="button"
          className={sanitizeCustomClass(
            'th-product-card__wish',
            wished && 'th-product-card__wish--active',
          )}
          onClick={handleWishlist}
          aria-label={wished ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
          aria-pressed={wished}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={wished ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          </svg>
        </button>
      </div>

      <div className="th-product-card__body">
        {product.rating?.stars ? (
          <div className="th-product-card__rating">
            <span aria-hidden="true">★</span> {product.rating.stars.toFixed(1)}{' '}
            {typeof product.rating.count === 'number' && (
              <span className="th-product-card__reviews">({product.rating.count})</span>
            )}
          </div>
        ) : null}

        <h3 className="th-product-card__title">
          <a href={productUrl}>{product.name}</a>
        </h3>

        {optionValues.length > 0 && (
          <div className="th-swatches" role="group" aria-label={firstOption?.name || 'الخيارات'}>
            {optionValues.slice(0, 4).map((val, idx) => (
              <button
                key={val.id}
                type="button"
                className={sanitizeCustomClass(
                  'th-swatch',
                  idx === selectedIdx && 'th-swatch--active',
                )}
                aria-pressed={idx === selectedIdx}
                onClick={() => setSelectedIdx(idx)}
              >
                {val.name}
              </button>
            ))}
          </div>
        )}

        <div className="th-product-card__footer">
          <div className="th-price-row">
            <span className="th-price">{formatPrice(activePrice)}</span>
            {hasDiscount && <span className="th-old-price">{formatPrice(regularPrice)}</span>}
          </div>

          <button
            type="button"
            disabled={adding || product.is_available === false}
            onClick={handleQuickAdd}
            className="th-btn th-btn--primary th-btn--sm th-btn--full"
          >
            {product.is_available === false
              ? 'نفدت الكمية'
              : adding
                ? 'جاري الإضافة...'
                : addedFeedback
                  ? '✓ تمت الإضافة'
                  : 'أضف للسلة'}
          </button>
        </div>
      </div>
    </article>
  );
}
