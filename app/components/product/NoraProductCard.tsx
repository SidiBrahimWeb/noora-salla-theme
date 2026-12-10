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
  const badgeText = product.promotion_title || product.badge;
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
        <a href={productUrl} aria-label={product.name}>
          {imageUrl && (
            <img
              src={imageUrl}
              alt={product.name}
              className="th-product-card__img"
              loading="lazy"
            />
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
          {wished ? '♥' : '♡'}
        </button>
      </div>

      <div className="th-product-card__body">
        {product.rating?.stars ? (
          <div className="th-product-card__rating">
            ★ {product.rating.stars.toFixed(1)}{' '}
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
                  : 'إضافة سريعة'}
          </button>
        </div>
      </div>
    </article>
  );
}
