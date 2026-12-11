import { useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import {
  addItemToSallaCart,
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
  toggleSallaWishlist,
} from '../../lib/salla-cart';
import { toInternalProductPath } from '../../lib/salla-url';
import { extractDropdownValue } from '../../lib/theme-settings';
import type {
  CardButtonsMode,
  NoraThemeSettings,
  ProductCardProps,
  ProductCardStyle,
  SallaProductOptionValue,
} from '../../lib/types';

function resolveImage(product: ProductCardProps['product']): string {
  if (typeof product.image === 'string') return product.image;
  if (product.image && typeof product.image === 'object' && product.image.url) {
    return product.image.url;
  }
  if (Array.isArray(product.images) && product.images.length > 0 && product.images[0]?.url) {
    return product.images[0].url;
  }
  return '';
}

function resolveCardStyle(raw: unknown): ProductCardStyle {
  const val = extractDropdownValue(raw);
  if (val === 'luxury' || val === 'marketplace' || val === 'floating') {
    return val;
  }
  return 'modern';
}

function resolveButtonsMode(raw: unknown): CardButtonsMode {
  const val = extractDropdownValue(raw);
  if (val === 'hover_image' || val === 'compact_icon') {
    return val;
  }
  return 'always_below';
}

export function NoraProductCard({ product, custom_class }: ProductCardProps) {
  const store = useStore();
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;
  const cardStyle = resolveCardStyle(settings?.product_card_style);
  const buttonsMode = resolveButtonsMode(settings?.card_buttons_mode);
  const hoverZoom = settings?.card_hover_zoom !== false;
  const showRating = settings?.card_show_rating !== false;
  const showDiscountBadge = settings?.card_show_discount_badge !== false;
  const mobileCompact = settings?.card_mobile_compact !== false;

  const firstOption = Array.isArray(product.options) ? product.options[0] : undefined;
  const optionValues: SallaProductOptionValue[] = Array.isArray(firstOption?.values)
    ? firstOption.values
    : [];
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
  const activePrice = optionPrice ?? basePrice + (Number(selectedValue?.additional_price) || 0);

  const regularPrice = extractMoneyAmount(product.regular_price ?? product.price);
  const hasDiscount = regularPrice > activePrice && activePrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((regularPrice - activePrice) / regularPrice) * 100)
    : 0;
  const discountLabel =
    showDiscountBadge && discountPct > 0
      ? cardStyle === 'marketplace'
        ? `-${discountPct}%`
        : `خصم ${discountPct}%`
      : '';
  const badgeText = product.promotion_title || product.badge || discountLabel;

  const isOutOfStock =
    product.is_available === false ||
    product.is_out_of_stock === true ||
    product.status === 'out';

  const ratingStars = Number(product.rating?.stars);
  const hasRating = showRating && Number.isFinite(ratingStars) && ratingStars > 0;
  const ratingCount = Number(product.rating?.count ?? 0);

  const productPath = toInternalProductPath(product, store?.url, store?.username);
  const imageUrl = resolveImage(product);

  const useHoverOverlayBar = buttonsMode === 'hover_image' || cardStyle === 'floating';
  const useCompactIcon =
    !useHoverOverlayBar && (buttonsMode === 'compact_icon' || cardStyle === 'marketplace');

  const handleQuickAdd = async () => {
    if (isOutOfStock) return;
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

  const ctaLabel = isOutOfStock
    ? 'نفدت الكمية'
    : adding
      ? 'جاري الإضافة...'
      : addedFeedback
        ? '✓ تمت الإضافة'
        : 'أضف للسلة';

  return (
    <article
      className={sanitizeCustomClass(
        'th-product-card',
        `th-card--${cardStyle}`,
        !hoverZoom && 'th-card--no-zoom',
        useHoverOverlayBar && 'th-card--btn-hover',
        useCompactIcon && 'th-card--btn-compact',
        mobileCompact && 'th-card--mobile-compact',
        custom_class,
      )}
    >
      <div className="th-product-card__media">
        <Link to={productPath} className="th-product-card__media-link" aria-label={product.name}>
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
        </Link>

        {badgeText && (
          <span
            className={sanitizeCustomClass(
              'th-product-card__badge',
              hasDiscount && 'th-product-card__badge--sale',
            )}
          >
            {badgeText}
          </span>
        )}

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

        {/* Hover / Floating Quick Action Bar */}
        {useHoverOverlayBar && (
          <div className="th-product-card__float-bar">
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={handleQuickAdd}
              className="th-btn th-btn--primary th-btn--sm th-product-card__float-cta"
            >
              {ctaLabel}
            </button>
            <Link
              to={productPath}
              className="th-product-card__quick-view"
              aria-label={`عرض تفاصيل ${product.name}`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </Link>
          </div>
        )}
      </div>

      <div className="th-product-card__body">
        {cardStyle === 'marketplace' && (
          <div className="th-product-card__micro-row">
            <span
              className={sanitizeCustomClass(
                'th-product-card__micro-badge',
                isOutOfStock && 'th-product-card__micro-badge--out',
              )}
            >
              {isOutOfStock ? 'نفدت الكمية' : 'شحن سريع'}
            </span>
            {hasRating && (
              <span className="th-product-card__rating">
                <span aria-hidden="true">★</span> {ratingStars.toFixed(1)}
              </span>
            )}
          </div>
        )}

        {cardStyle !== 'marketplace' && hasRating && (
          <div className="th-product-card__rating">
            <span aria-hidden="true">★</span> {ratingStars.toFixed(1)}{' '}
            {Number.isFinite(ratingCount) && ratingCount > 0 && (
              <span className="th-product-card__reviews">({ratingCount})</span>
            )}
          </div>
        )}

        <h3 className="th-product-card__title">
          <Link to={productPath}>{product.name}</Link>
        </h3>

        {optionValues.length > 0 && cardStyle !== 'luxury' && (
          <div className="th-swatches" role="group" aria-label={firstOption?.name || 'الخيارات'}>
            {optionValues.slice(0, 4).map((val, idx) => (
              <button
                key={String(val.id)}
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

          {useCompactIcon ? (
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={handleQuickAdd}
              className="th-product-card__compact-add"
              aria-label={ctaLabel}
              title={ctaLabel}
            >
              {addedFeedback ? (
                <span aria-hidden="true">✓</span>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  aria-hidden="true"
                >
                  <path d="M6 7h12l-1 13H7L6 7z" />
                  <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                  <path d="M12 11v5M9.5 13.5h5" />
                </svg>
              )}
            </button>
          ) : useHoverOverlayBar ? null : cardStyle === 'luxury' ? (
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={handleQuickAdd}
              className="th-product-card__hairline-btn"
            >
              {ctaLabel}
            </button>
          ) : (
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={handleQuickAdd}
              className="th-btn th-btn--primary th-btn--sm th-btn--full"
            >
              {ctaLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
