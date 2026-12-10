import type { SallaProduct } from './types';

const LOCALE_PREFIX_RE = /^\/(ar|en)(?=\/|$)/i;
const SALLA_HOST_RE = /(^|\.)(salla\.sa|salla\.dev|salla\.network)$/i;

/**
 * Normalizes a Salla store/product/category URL (which may be an absolute
 * `https://demostore.salla.sa/<username>/...` URL or a relative path) into an
 * internal root-relative path starting with `/` (without leading locale prefix),
 * so `@salla.sa/twilight-theme-engine/common`'s `<Link>` keeps navigation
 * inside the SPA/SSR app and prepends the active locale automatically.
 */
export function toInternalStorePath(
  rawUrl?: string | null,
  storeUrl?: string | null,
  username?: string | null,
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed === '#') return '#';

  // Special protocols stay untouched
  if (/^(mailto:|tel:|javascript:)/i.test(trimmed)) return trimmed;

  // Already a root-relative path
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return stripStoreAndLocalePrefixes(trimmed, storeUrl, username);
  }

  // Relative path without leading slash (not a protocol)
  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !trimmed.startsWith('//')) {
    return stripStoreAndLocalePrefixes(`/${trimmed}`, storeUrl, username);
  }

  // Absolute URL: check whether it belongs to this store or Salla storefront
  try {
    const parsed = new URL(trimmed.startsWith('//') ? `https:${trimmed}` : trimmed);
    const storeParsed = storeUrl ? safeParseUrl(storeUrl) : null;
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : null;

    const isSameStore =
      (storeParsed && parsed.origin === storeParsed.origin) ||
      (currentOrigin && parsed.origin === currentOrigin) ||
      SALLA_HOST_RE.test(parsed.hostname);

    if (!isSameStore) {
      return trimmed;
    }

    const combined = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    return stripStoreAndLocalePrefixes(combined, storeUrl, username);
  } catch {
    return '/';
  }
}

function safeParseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function stripStoreAndLocalePrefixes(
  pathWithQuery: string,
  storeUrl?: string | null,
  username?: string | null,
): string {
  const match = pathWithQuery.match(/^([^?#]*)(.*)$/);
  let pathname = match?.[1] || '/';
  const suffix = match?.[2] || '';

  // 1. Strip storeUrl base path (e.g. /dev-lpepbv7lhuvsymoh)
  if (storeUrl) {
    const parsedStore = safeParseUrl(storeUrl);
    const basePath = parsedStore?.pathname?.replace(/\/+$/, '') || '';
    if (basePath && basePath !== '/') {
      if (pathname === basePath) {
        pathname = '/';
      } else if (pathname.startsWith(`${basePath}/`)) {
        pathname = pathname.slice(basePath.length);
      }
    }
  }

  // 2. Strip explicit username prefix if still present
  const cleanUsername = username?.trim().replace(/^\/+|\/+$/g, '');
  if (cleanUsername) {
    const prefix = `/${cleanUsername}`;
    if (pathname === prefix) {
      pathname = '/';
    } else if (pathname.startsWith(`${prefix}/`)) {
      pathname = pathname.slice(prefix.length);
    }
  }

  // 3. Strip leading /ar or /en so TanStackLinkAdapter localizes cleanly without doubling
  const withoutLocale = pathname.replace(LOCALE_PREFIX_RE, '');
  pathname = withoutLocale.startsWith('/') ? withoutLocale : `/${withoutLocale}`;

  return `${pathname || '/'}${suffix}`;
}

/**
 * Resolves a guaranteed internal SPA/SSR path to a product's PDP route
 * (`/{-$locale}/$slug/p{$id}`).
 */
export function toInternalProductPath(
  product: Pick<SallaProduct, 'id' | 'url' | 'slug'> & { name?: string },
  storeUrl?: string | null,
  username?: string | null,
): string {
  if (product.url) {
    const internal = toInternalStorePath(product.url, storeUrl, username);
    // Keep if it resolved to an internal path (starts with '/' and is not just '/')
    if (internal.startsWith('/') && internal.length > 1) {
      return internal;
    }
  }

  const rawSlug =
    (product.slug && product.slug.trim()) ||
    (product.name
      ? product.name
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^\p{L}\p{N}-]/gu, '')
          .slice(0, 60)
      : '') ||
    'product';

  return `/${encodeURIComponent(rawSlug)}/p${product.id}`;
}
