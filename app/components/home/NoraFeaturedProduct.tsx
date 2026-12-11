import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { product as productApi } from '@salla.sa/twilight-theme-engine/api/product';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import {
  addItemToSallaCart,
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
} from '../../lib/salla-cart';
import { toInternalProductPath } from '../../lib/salla-url';
import type { CustomClassProps, SallaProduct } from '../../lib/types';

export interface NoraFeaturedProductData extends CustomClassProps {
  product?: unknown;
  badge?: string;
  headline?: string;
  description?: string;
  highlights?: Array<{ text?: string }>;
  end_date?: string;
  cta_text?: string;
}

export interface NoraFeaturedProductProps extends NoraFeaturedProductData {
  data?: NoraFeaturedProductData;
}

function extractProductId(raw: unknown): number | null {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (first == null) return null;
  if (typeof first === 'number' || typeof first === 'string') {
    const n = Number(first);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  if (typeof first === 'object') {
    const obj = first as { id?: unknown; value?: unknown; key?: unknown };
    const n = Number(obj.id ?? obj.value ?? obj.key);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

function resolveProductImages(prod: SallaProduct | null): string[] {
  if (!prod) return [];
  if (Array.isArray(prod.images) && prod.images.length > 0) {
    return prod.images.map((i) => i?.url).filter((u): u is string => Boolean(u));
  }
  if (typeof prod.image === 'string' && prod.image) return [prod.image];
  if (prod.image && typeof prod.image === 'object' && prod.image.url) return [prod.image.url];
  return [];
}

function formatTimerParts(totalSec: number) {
  const safe = Math.max(0, totalSec);
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
}

export function NoraFeaturedProduct(props: NoraFeaturedProductProps) {
  const config: NoraFeaturedProductData = props.data ?? props;
  const store = useStore();
  const productId = extractProductId(config.product);

  const { data: selectedRes } = useQuery({
    ...productApi.queries.list({
      source: 'selected',
      sourceValue: productId ? [productId] : undefined,
      perPage: 1,
    }),
    enabled: Boolean(productId),
    staleTime: 60_000,
    retry: 1,
  });

  const { data: fallbackRes } = useQuery({
    ...productApi.queries.list({ source: 'latest', perPage: 1 }),
    enabled: !productId,
    staleTime: 60_000,
    retry: 1,
  });

  const prod = ((selectedRes?.items?.[0] ?? fallbackRes?.items?.[0]) ??
    null) as unknown as SallaProduct | null;

  const images = resolveProductImages(prod);
  const [activeIdx, setActiveIdx] = useState(0);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const endDate = config.end_date?.trim();
    if (!endDate) {
      setRemaining(null);
      return;
    }
    const targetMs = Date.parse(endDate);
    if (Number.isNaN(targetMs)) {
      setRemaining(null);
      return;
    }
    const tick = () => Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    setRemaining(tick());
    const id = window.setInterval(() => setRemaining(tick()), 1000);
    return () => window.clearInterval(id);
  }, [config.end_date]);

  if (!prod) return null;

  const activePrice = extractMoneyAmount(prod.sale_price ?? prod.price);
  const regularPrice = extractMoneyAmount(prod.regular_price ?? prod.price);
  const hasDiscount = regularPrice > activePrice && activePrice > 0;
  const isOutOfStock =
    prod.is_available === false || prod.is_out_of_stock === true || prod.status === 'out';
  const prodPath = toInternalProductPath(prod, store?.url, store?.username);
  const highlights = Array.isArray(config.highlights)
    ? config.highlights.map((h) => h?.text?.trim()).filter((t): t is string => Boolean(t))
    : [];

  const handleAdd = async () => {
    if (isOutOfStock) return;
    setAdding(true);
    try {
      await addItemToSallaCart({ id: prod.id, quantity: 1 });
      setAdded(true);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => setAdded(false), 1800);
      }
    } finally {
      setAdding(false);
    }
  };

  const parts = remaining !== null && remaining > 0 ? formatTimerParts(remaining) : null;

  return (
    <section
      className={sanitizeCustomClass(
        'th-section th-featured-spotlight',
        config.hide_on_mobile && 'th-hide-mobile',
        config.custom_class,
        config.className,
      )}
    >
      <div className="th-container">
        <div className="th-spotlight-card">
          <div className="th-spotlight-card__gallery">
            <Link to={prodPath} className="th-spotlight-card__stage" aria-label={prod.name}>
              {images[activeIdx] || images[0] ? (
                <img
                  src={images[activeIdx] || images[0]}
                  alt={prod.name}
                  className="th-spotlight-card__img"
                  loading="lazy"
                />
              ) : (
                <div className="th-spotlight-card__ph" aria-hidden="true" />
              )}
            </Link>

            {images.length > 1 && (
              <div className="th-spotlight-card__thumbs">
                {images.slice(0, 4).map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={sanitizeCustomClass(
                      'th-spotlight-card__thumb',
                      idx === activeIdx && 'th-spotlight-card__thumb--active',
                    )}
                    aria-label={`عرض الصورة ${idx + 1}`}
                  >
                    <img src={url} alt={prod.name} width={56} height={56} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="th-spotlight-card__body">
            {config.badge && <span className="th-section__eyebrow">{config.badge}</span>}
            <h2 className="th-spotlight-card__title">
              <Link to={prodPath}>{config.headline?.trim() || prod.name}</Link>
            </h2>
            {(config.description || prod.subtitle) && (
              <p className="th-spotlight-card__desc">{config.description || prod.subtitle}</p>
            )}

            <div className="th-price-row">
              <span className="th-spotlight-card__price">{formatPrice(activePrice)}</span>
              {hasDiscount && (
                <span className="th-old-price">{formatPrice(regularPrice)}</span>
              )}
            </div>

            {highlights.length > 0 && (
              <ul className="th-spotlight-card__list">
                {highlights.map((item, i) => (
                  <li key={`${item}-${i}`}>
                    <span className="th-spotlight-card__check" aria-hidden="true">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            {parts && (
              <div className="th-countdown-boxes th-countdown-boxes--compact" aria-label="الوقت المتبقي للعرض">
                <div className="th-countdown-box">
                  <strong>{parts.days}</strong>
                  <span>يوم</span>
                </div>
                <div className="th-countdown-box">
                  <strong>{parts.hours}</strong>
                  <span>ساعة</span>
                </div>
                <div className="th-countdown-box">
                  <strong>{parts.mins}</strong>
                  <span>دقيقة</span>
                </div>
                <div className="th-countdown-box">
                  <strong>{parts.secs}</strong>
                  <span>ثانية</span>
                </div>
              </div>
            )}

            <div className="th-spotlight-card__actions">
              <button
                type="button"
                disabled={adding || isOutOfStock}
                onClick={handleAdd}
                className="th-btn th-btn--primary"
              >
                {isOutOfStock
                  ? 'نفدت الكمية'
                  : adding
                    ? 'جاري الإضافة...'
                    : added
                      ? '✓ تمت الإضافة للسلة'
                      : config.cta_text || 'أضف للسلة الآن'}
              </button>
              <Link to={prodPath} className="th-btn th-btn--outline">
                تفاصيل المنتج
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
