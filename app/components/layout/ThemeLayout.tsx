import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { fetchSallaCart, subscribeCartUpdated } from '../../lib/salla-cart';
import type { NoraThemeSettings, SallaCartState, ThemeLayoutProps } from '../../lib/types';
import { AnnouncementBar } from './AnnouncementBar';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';

const INITIAL_CART: SallaCartState = {
  count: 0,
  total: 0,
  sub_total: 0,
  currency: 'ر.س',
  items: [],
};

const GOOGLE_FONTS_MAP: Record<string, string> = {
  'IBM Plex Sans Arabic':
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap',
  Tajawal: 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap',
  Cairo: 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap',
  Almarai: 'https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap',
  'Noto Kufi Arabic':
    'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;500;600;700;800&display=swap',
};

function extractDropdownValue(raw: unknown): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string') return first.trim();
  if (first && typeof first === 'object' && 'value' in first) {
    const val = (first as { value?: unknown }).value;
    if (typeof val === 'string') return val.trim();
  }
  return '';
}

function cleanColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function clampNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function ThemeLayout({ children }: ThemeLayoutProps) {
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;
  const [cart, setCart] = useState<SallaCartState>(INITIAL_CART);
  const [cartOpen, setCartOpen] = useState(false);

  const fontChoice = extractDropdownValue(settings?.font_family) || 'inherit';
  const headingScaleChoice = extractDropdownValue(settings?.heading_size_scale) || 'normal';

  const customVars = useMemo<Record<string, string>>(() => {
    const vars: Record<string, string> = {};

    const colorPrimary = cleanColor(settings?.color_primary);
    const colorAccent = cleanColor(settings?.color_accent);
    const colorBg = cleanColor(settings?.color_bg);
    const colorSurface = cleanColor(settings?.color_surface);
    const colorText = cleanColor(settings?.color_text);
    const colorTextMuted = cleanColor(settings?.color_text_muted);
    const headerBg = cleanColor(settings?.header_bg);
    const headerText = cleanColor(settings?.header_text);
    const footerBg = cleanColor(settings?.footer_bg);
    const footerText = cleanColor(settings?.footer_text);
    const btnBg = cleanColor(settings?.btn_bg);
    const btnText = cleanColor(settings?.btn_text);
    const badgeSaleBg = cleanColor(settings?.badge_sale_bg);

    if (colorPrimary) vars['--th-primary'] = colorPrimary;
    if (colorAccent) vars['--th-accent'] = colorAccent;
    if (colorBg) vars['--th-bg'] = colorBg;
    if (colorSurface) vars['--th-surface'] = colorSurface;
    if (colorText) vars['--th-text'] = colorText;
    if (colorTextMuted) vars['--th-muted'] = colorTextMuted;
    if (headerBg) vars['--th-header-bg'] = headerBg;
    if (headerText) vars['--th-header-text'] = headerText;
    if (footerBg) vars['--th-footer-bg'] = footerBg;
    if (footerText) vars['--th-footer-text'] = footerText;
    if (btnBg) vars['--th-btn-bg'] = btnBg;
    if (btnText) vars['--th-btn-text'] = btnText;
    if (badgeSaleBg) vars['--th-badge-sale-bg'] = badgeSaleBg;

    if (fontChoice && fontChoice !== 'inherit' && GOOGLE_FONTS_MAP[fontChoice]) {
      const stack = `'${fontChoice}', 'IBM Plex Sans Arabic', system-ui, -apple-system, sans-serif`;
      vars['--th-font-family'] = stack;
      vars['--th-font-body'] = stack;
      vars['--th-font-heading'] = stack;
    }

    const fontSizeBase = clampNumber(settings?.font_size_base, 15, 13, 19);
    vars['--th-font-base'] = `${fontSizeBase}px`;

    const headingScale =
      headingScaleChoice === 'compact' ? '0.9' : headingScaleChoice === 'large' ? '1.14' : '1';
    vars['--th-heading-scale'] = headingScale;

    const logoDesktop = clampNumber(settings?.logo_height_desktop, 44, 24, 110);
    const logoMobile = clampNumber(settings?.logo_height_mobile, 32, 20, 76);
    vars['--th-logo-h-desktop'] = `${logoDesktop}px`;
    vars['--th-logo-h-mobile'] = `${logoMobile}px`;

    const cardRadius = clampNumber(settings?.card_radius, 14, 0, 28);
    const buttonRadius = clampNumber(settings?.button_radius, 10, 0, 30);
    vars['--th-radius-card'] = `${cardRadius}px`;
    vars['--th-radius-btn'] = `${buttonRadius}px`;

    return vars;
  }, [settings, fontChoice, headingScaleChoice]);

  // Sync custom CSS variables to documentElement so body/portals inherit them seamlessly
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const appliedKeys = Object.keys(customVars);
    for (const [key, val] of Object.entries(customVars)) {
      root.style.setProperty(key, val);
    }
    return () => {
      for (const key of appliedKeys) {
        root.style.removeProperty(key);
      }
    };
  }, [customVars]);

  // Dynamically load the chosen Google Font on the client (never blocks SSR)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const linkId = 'th-google-font-stylesheet';
    const existing = document.getElementById(linkId) as HTMLLinkElement | null;
    const href = GOOGLE_FONTS_MAP[fontChoice];

    if (!href) {
      if (existing) existing.remove();
      return;
    }

    if (existing) {
      if (existing.href !== href) existing.href = href;
      return;
    }

    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, [fontChoice]);

  useEffect(() => {
    let mounted = true;

    fetchSallaCart()
      .then((initial) => {
        if (mounted && initial) {
          setCart(initial);
        }
      })
      .catch(() => {
        // Ignore if Salla SDK is not initialized yet
      });

    const unsubscribe = subscribeCartUpdated((updatedCart) => {
      if (mounted) {
        setCart(updatedCart);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  return (
    <div className="th-app-shell" style={customVars as CSSProperties}>
      <a href="#main-content" className="th-sr-only">
        تخطي إلى المحتوى الرئيسي
      </a>

      <AnnouncementBar />
      <Header cartCount={cart.count} onOpenCart={() => setCartOpen(true)} />

      <main id="main-content" className="th-main">
        {children}
      </main>

      <Footer />
      <CartDrawer isOpen={cartOpen} cart={cart} onClose={() => setCartOpen(false)} />
    </div>
  );
}
