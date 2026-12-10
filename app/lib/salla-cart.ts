import type { SallaCartItem, SallaCartState, SallaMoney } from './types';

interface SallaEventBus {
  on?: (event: string, cb: (payload: unknown) => void) => (() => void) | void;
  off?: (event: string, cb: (payload: unknown) => void) => void;
}

interface SallaCartSdk {
  addItem?: (payload: {
    id: string | number;
    quantity?: number;
    options?: Record<string | number, string | number>;
  }) => Promise<unknown>;
  updateItem?: (payload: {
    id: string | number;
    quantity: number;
  }) => Promise<unknown>;
  deleteItem?: (id: string | number) => Promise<unknown>;
  details?: () => Promise<{ data?: { cart?: unknown } } | unknown>;
}

interface SallaWishlistSdk {
  toggle?: (id: string | number) => Promise<unknown>;
}

export interface SallaWindowSdk {
  cart?: SallaCartSdk;
  wishlist?: SallaWishlistSdk;
  event?: SallaEventBus;
}

function getSallaSdk(): SallaWindowSdk | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { salla?: SallaWindowSdk }).salla;
}

export function extractMoneyAmount(value: number | SallaMoney | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (value && typeof value === 'object' && typeof value.amount === 'number') {
    return Number.isFinite(value.amount) ? value.amount : 0;
  }
  return 0;
}

export function formatPrice(
  value: number | SallaMoney | null | undefined,
  currency = 'ر.س',
): string {
  if (value && typeof value === 'object' && value.formatted) {
    return value.formatted;
  }
  const amount = extractMoneyAmount(value);
  return `${amount.toLocaleString('ar-SA', { maximumFractionDigits: 2 })} ${currency}`;
}

export function sanitizeCustomClass(...classes: Array<string | undefined | null | false>): string {
  return classes
    .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    .map((c) => c.trim())
    .join(' ');
}

export function normalizeCartPayload(raw: unknown): SallaCartState {
  const empty: SallaCartState = {
    count: 0,
    total: 0,
    sub_total: 0,
    currency: 'ر.س',
    items: [],
  };

  if (!raw || typeof raw !== 'object') return empty;

  const root = raw as Record<string, unknown>;
  const data = (root.data && typeof root.data === 'object'
    ? (root.data as Record<string, unknown>)
    : root) as Record<string, unknown>;
  const cart = (data.cart && typeof data.cart === 'object'
    ? (data.cart as Record<string, unknown>)
    : data) as Record<string, unknown>;

  const rawItems = Array.isArray(cart.items) ? (cart.items as SallaCartItem[]) : [];
  const count =
    typeof cart.count === 'number'
      ? cart.count
      : rawItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const subTotal = extractMoneyAmount(
    (cart.sub_total ?? cart.total) as number | SallaMoney | undefined,
  );
  const total = extractMoneyAmount((cart.total ?? cart.sub_total) as number | SallaMoney | undefined);
  const currency =
    typeof cart.currency === 'string' && cart.currency.length > 0 ? cart.currency : 'ر.س';

  return {
    count,
    total,
    sub_total: subTotal,
    currency,
    items: rawItems,
  };
}

/**
 * SSR-safe helper — MUST only be invoked inside event handlers.
 */
export async function addItemToSallaCart(payload: {
  id: string | number;
  quantity?: number;
  options?: Record<string | number, string | number>;
}): Promise<boolean> {
  const salla = getSallaSdk();
  if (!salla?.cart?.addItem) {
    return false;
  }
  await salla.cart.addItem({
    id: payload.id,
    quantity: payload.quantity ?? 1,
    ...(payload.options ? { options: payload.options } : {}),
  });
  return true;
}

/**
 * SSR-safe helper — MUST only be invoked inside event handlers.
 */
export async function updateSallaCartItem(id: string | number, quantity: number): Promise<boolean> {
  const salla = getSallaSdk();
  if (!salla?.cart) {
    return false;
  }
  if (quantity <= 0 && salla.cart.deleteItem) {
    await salla.cart.deleteItem(id);
    return true;
  }
  if (salla.cart.updateItem) {
    await salla.cart.updateItem({ id, quantity });
    return true;
  }
  return false;
}

/**
 * SSR-safe helper — MUST only be invoked inside event handlers.
 */
export async function toggleSallaWishlist(id: string | number): Promise<boolean> {
  const salla = getSallaSdk();
  if (!salla?.wishlist?.toggle) {
    return false;
  }
  await salla.wishlist.toggle(id);
  return true;
}

/**
 * SSR-safe helper — MUST only be invoked inside useEffect.
 */
export async function fetchSallaCart(): Promise<SallaCartState | null> {
  const salla = getSallaSdk();
  if (!salla?.cart?.details) {
    return null;
  }
  const response = await salla.cart.details();
  return normalizeCartPayload(response);
}

/**
 * SSR-safe event subscription for `cart::updated` — MUST only be called inside useEffect.
 * Returns a cleanup function that unsubscribes on unmount.
 */
export function subscribeCartUpdated(onUpdate: (cart: SallaCartState) => void): () => void {
  const salla = getSallaSdk();
  if (!salla?.event?.on) {
    return () => {};
  }

  const listener = (payload: unknown) => {
    onUpdate(normalizeCartPayload(payload));
  };

  const maybeUnsub = salla.event.on('cart::updated', listener);

  return () => {
    if (typeof maybeUnsub === 'function') {
      maybeUnsub();
    } else {
      getSallaSdk()?.event?.off?.('cart::updated', listener);
    }
  };
}
