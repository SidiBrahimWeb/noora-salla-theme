import { useEffect, useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import {
  extractMoneyAmount,
  formatPrice,
  sanitizeCustomClass,
  updateSallaCartItem,
} from '../../lib/salla-cart';
import type { NoraThemeSettings, SallaCartState } from '../../lib/types';

interface CartDrawerProps {
  isOpen: boolean;
  cart: SallaCartState;
  onClose: () => void;
}

export function CartDrawer({ isOpen, cart, onClose }: CartDrawerProps) {
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as unknown as NoraThemeSettings | undefined;
  const threshold = Number(settings?.free_shipping_threshold ?? 300);
  const [busyItemId, setBusyItemId] = useState<string | number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const subtotal = cart.sub_total || cart.total;
  const remaining = Math.max(0, threshold - subtotal);
  const progressPct = threshold > 0 ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 100;

  const handleUpdateQty = async (itemId: string | number, nextQty: number) => {
    setBusyItemId(itemId);
    try {
      await updateSallaCartItem(itemId, nextQty);
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <>
      <div
        className={sanitizeCustomClass('th-backdrop', isOpen && 'th-backdrop--open')}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={sanitizeCustomClass('th-cart-drawer', isOpen && 'th-cart-drawer--open')}
        role="dialog"
        aria-modal="true"
        aria-label="سلة التسوق"
        aria-hidden={!isOpen}
      >
        <div className="th-cart-drawer__head">
          <strong>سلة التسوق ({cart.count})</strong>
          <button
            type="button"
            className="th-icon-btn"
            onClick={onClose}
            aria-label="إغلاق سلة التسوق"
          >
            ✕
          </button>
        </div>

        {threshold > 0 && (
          <div className="th-cart-drawer__shipping">
            {remaining <= 0 ? (
              <div className="th-cart-drawer__shipping-success">
                ✓ تهانينا! حصلت على شحن مجاني
              </div>
            ) : (
              <div>
                متبقي <strong>{formatPrice(remaining, cart.currency)}</strong> للحصول على شحن مجاني
              </div>
            )}
            <div
              className="th-shipping-bar"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="تقدم الشحن المجاني"
            >
              <div className="th-shipping-bar__fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        )}

        <div className="th-cart-drawer__body">
          {cart.items.length === 0 ? (
            <div className="th-cart-drawer__empty">سلة التسوق فارغة حالياً.</div>
          ) : (
            cart.items.map((item) => {
              const title = item.product_name || item.name;
              const img = item.product_image || item.image || '';
              const unitPrice = extractMoneyAmount(item.price);
              const lineTotal = item.total
                ? extractMoneyAmount(item.total)
                : unitPrice * item.quantity;
              const isBusy = busyItemId === item.id;

              return (
                <div key={item.id} className="th-cart-item">
                  {img && (
                    <img
                      src={img}
                      alt={title}
                      className="th-cart-item__img"
                      width={64}
                      height={64}
                      loading="lazy"
                    />
                  )}
                  <div className="th-cart-item__info">
                    <div className="th-cart-item__top">
                      <span>{title}</span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleUpdateQty(item.id, 0)}
                        aria-label={`حذف ${title} من السلة`}
                      >
                        ✕
                      </button>
                    </div>

                    {item.options && item.options.length > 0 && (
                      <div className="th-cart-item__variant">
                        {item.options.map((opt) => opt.value).filter(Boolean).join(' • ')}
                      </div>
                    )}

                    <div className="th-cart-item__bottom">
                      <div className="th-qty-control">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                          aria-label="تقليل الكمية"
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                          aria-label="زيادة الكمية"
                        >
                          +
                        </button>
                      </div>
                      <strong>{formatPrice(lineTotal, cart.currency)}</strong>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="th-cart-drawer__foot">
          <div className="th-cart-drawer__subtotal">
            <span>المجموع الفرعي</span>
            <span>{formatPrice(subtotal, cart.currency)}</span>
          </div>
          <Link
            to="/cart"
            className="th-btn th-btn--primary th-btn--full"
            onClick={onClose}
          >
            إتمام الطلب الآن
          </Link>
        </div>
      </aside>
    </>
  );
}
