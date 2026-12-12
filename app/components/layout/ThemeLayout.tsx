import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { fetchSallaCart, sanitizeCustomClass, subscribeCartUpdated } from '../../lib/salla-cart';
import { clampNumber, extractDropdownValue } from '../../lib/theme-settings';
import type {
  BackToTopPosition,
  NoraThemeSettings,
  SallaCartState,
  ThemeLayoutProps,
} from '../../lib/types';
import { AnnouncementBar } from './AnnouncementBar';
import { BackToTopButton } from './BackToTopButton';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import { WhatsAppFloatButton } from './WhatsAppFloatButton';

const INITIAL_CART: SallaCartState = {
  count: 0,
  total: 0,
  sub_total: 0,
  currency: 'ر.س',
  items: [],
};

const DARK_MODE_STORAGE_KEY = 'nora_color_scheme';

const GOOGLE_FONTS_MAP: Record<string, string> = {
  'IBM Plex Sans Arabic':
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap',
  Tajawal: 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap',
  Cairo: 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap',
  Almarai: 'https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&display=swap',
  'Noto Kufi Arabic':
    'https://fonts.googleapis.com/css2?family=Noto+Kufi+Arabic:wght@400;500;600;700;800&display=swap',
};

const DEFAULT_MODERN_COLORS: Record<string, string> = {
  color_primary: '#111827',
  color_accent: '#2563EB',
  color_bg: '#F7F8FA',
  color_surface: '#FFFFFF',
  color_text: '#0F172A',
  color_text_muted: '#64748B',
  header_bg: '#FFFFFF',
  header_text: '#0F172A',
  footer_bg: '#F3F4F6',
  footer_text: '#0F172A',
  btn_bg: '#111827',
  btn_text: '#FFFFFF',
  badge_sale_bg: '#BE123C',
};

function cleanColor(raw: unknown, key: string, effectivePreset: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const defaultHex = DEFAULT_MODERN_COLORS[key];
  // When a non-modern preset (luxury / dark) is active, let the preset tokens apply
  // unless the merchant explicitly picked a custom color different from the default swatch.
  if (
    effectivePreset !== 'modern' &&
    defaultHex &&
    trimmed.toUpperCase() === defaultHex.toUpperCase()
  ) {
    return undefined;
  }
  return trimmed;
}

function cleanRawColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed || undefined;
}

function resolveCardRatioCss(raw: unknown): string {
  const val = extractDropdownValue(raw);
  if (val === '1/1') return '1 / 1';
  if (val === '3/4') return '3 / 4';
  return '4 / 5';
}

export function ThemeLayout({ children }: ThemeLayoutProps) {
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;
  const [cart, setCart] = useState<SallaCartState>(INITIAL_CART);
  const [cartOpen, setCartOpen] = useState(false);
  const prevCartCountRef = useRef<number | null>(null);
  const fontLinkRef = useRef<HTMLLinkElement | null>(null);

  const presetChoice = extractDropdownValue(settings?.theme_preset) || 'modern';
  const fontChoice = extractDropdownValue(settings?.font_family) || 'inherit';
  const headingScaleChoice = extractDropdownValue(settings?.heading_size_scale) || 'normal';
  const enableDarkToggle = settings?.enable_dark_mode_toggle !== false;
  const forceDarkMode = settings?.force_dark_mode === true;
  const defaultDark = forceDarkMode || presetChoice === 'dark';

  // SSR-safe: initialized from deterministic merchant settings; localStorage synced in useEffect
  const [isDark, setIsDark] = useState<boolean>(defaultDark);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!enableDarkToggle) {
      setIsDark(defaultDark);
      return;
    }
    try {
      const saved = window.localStorage.getItem(DARK_MODE_STORAGE_KEY);
      if (saved === 'dark') {
        setIsDark(true);
      } else if (saved === 'light') {
        setIsDark(false);
      } else {
        setIsDark(defaultDark);
      }
    } catch {
      setIsDark(defaultDark);
    }
  }, [defaultDark, enableDarkToggle]);

  const effectivePreset = isDark ? 'dark' : presetChoice === 'dark' ? 'modern' : presetChoice;

  // Sync data-color-scheme & data-th-preset on <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-color-scheme', isDark ? 'dark' : 'light');
    root.setAttribute('data-th-preset', effectivePreset);
  }, [isDark, effectivePreset]);

  const handleToggleDark = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DARK_MODE_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore private browsing storage errors
      }
      return next;
    });
  }, []);

  const enableCartDrawer = settings?.enable_cart_drawer !== false;
  const enableMobileAppBar = settings?.enable_mobile_app_bar !== false;
  const cardMobileCompact = settings?.card_mobile_compact !== false;
  const enableBackToTop = settings?.enable_back_to_top !== false;
  const backToTopPos: BackToTopPosition =
    extractDropdownValue(settings?.back_to_top_position) === 'right' ? 'right' : 'left';
  const enableWhatsApp = settings?.enable_whatsapp_btn === true;
  const whatsappNumber =
    typeof settings?.whatsapp_number === 'string' ? settings.whatsapp_number.trim() : '';
  const whatsappMessage =
    typeof settings?.whatsapp_message === 'string' ? settings.whatsapp_message : '';

  const customVars = useMemo<Record<string, string>>(() => {
    const vars: Record<string, string> = {};

    const colorPrimary = cleanColor(settings?.color_primary, 'color_primary', effectivePreset);
    const colorAccent = cleanColor(settings?.color_accent, 'color_accent', effectivePreset);
    const colorBg = cleanColor(settings?.color_bg, 'color_bg', effectivePreset);
    const colorSurface = cleanColor(settings?.color_surface, 'color_surface', effectivePreset);
    const colorText = cleanColor(settings?.color_text, 'color_text', effectivePreset);
    const colorTextMuted = cleanColor(
      settings?.color_text_muted,
      'color_text_muted',
      effectivePreset,
    );
    const headerBg = cleanColor(settings?.header_bg, 'header_bg', effectivePreset);
    const headerText = cleanColor(settings?.header_text, 'header_text', effectivePreset);
    const footerBg = cleanColor(settings?.footer_bg, 'footer_bg', effectivePreset);
    const footerText = cleanColor(settings?.footer_text, 'footer_text', effectivePreset);
    const btnBg = cleanColor(settings?.btn_bg, 'btn_bg', effectivePreset);
    const btnText = cleanColor(settings?.btn_text, 'btn_text', effectivePreset);
    const badgeSaleBg = cleanColor(settings?.badge_sale_bg, 'badge_sale_bg', effectivePreset);
    const announcementBg = cleanRawColor(settings?.announcement_bg);
    const announcementText = cleanRawColor(settings?.announcement_text_color);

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
    if (announcementBg) vars['--th-announcement-bg'] = announcementBg;
    if (announcementText) vars['--th-announcement-text'] = announcementText;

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

    const gridCols = clampNumber(settings?.grid_columns_desktop, 4, 2, 6);
    vars['--th-grid-cols'] = String(gridCols);
    vars['--th-card-ratio'] = resolveCardRatioCss(settings?.card_image_ratio);

    return vars;
  }, [settings, effectivePreset, fontChoice, headingScaleChoice]);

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

  // Dynamically load the chosen Google Font on the client via ref (never blocks SSR)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const href = GOOGLE_FONTS_MAP[fontChoice];

    if (!href) {
      fontLinkRef.current?.remove();
      fontLinkRef.current = null;
      return;
    }

    if (fontLinkRef.current) {
      if (fontLinkRef.current.href !== href) {
        fontLinkRef.current.href = href;
      }
      return;
    }

    const link = document.createElement('link');
    link.id = 'th-google-font-stylesheet';
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
    fontLinkRef.current = link;
  }, [fontChoice]);

  useEffect(() => {
    return () => {
      fontLinkRef.current?.remove();
      fontLinkRef.current = null;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    fetchSallaCart()
      .then((initial) => {
        if (mounted && initial) {
          prevCartCountRef.current = initial.count;
          setCart(initial);
        }
      })
      .catch(() => {
        // Ignore if Salla SDK is not initialized yet
      });

    const unsubscribe = subscribeCartUpdated((updatedCart) => {
      if (!mounted) return;
      const prevCount = prevCartCountRef.current;
      prevCartCountRef.current = updatedCart.count;
      setCart(updatedCart);
      if (enableCartDrawer && prevCount !== null && updatedCart.count > prevCount) {
        setCartOpen(true);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [enableCartDrawer]);

  return (
    <div
      className={sanitizeCustomClass(
        'th-app-shell',
        enableMobileAppBar && 'th-app-shell--has-mobile-nav',
        cardMobileCompact && 'th-app-shell--mobile-compact-cards',
      )}
      data-th-preset={effectivePreset}
      style={customVars as CSSProperties}
    >
      <a href="#main-content" className="th-sr-only">
        تخطي إلى المحتوى الرئيسي
      </a>

      <AnnouncementBar />
      <Header
        cartCount={cart.count}
        enableCartDrawer={enableCartDrawer}
        onOpenCart={() => setCartOpen(true)}
        isDark={isDark}
        showDarkToggle={enableDarkToggle}
        onToggleDark={handleToggleDark}
      />

      <main id="main-content" className="th-main">
        {children}
      </main>

      <Footer />

      {enableCartDrawer && (
        <CartDrawer isOpen={cartOpen} cart={cart} onClose={() => setCartOpen(false)} />
      )}

      {enableMobileAppBar && (
        <MobileBottomNav
          cartCount={cart.count}
          enableCartDrawer={enableCartDrawer}
          onOpenCart={() => setCartOpen(true)}
        />
      )}

      {enableBackToTop && (
        <BackToTopButton position={backToTopPos} hasMobileNav={enableMobileAppBar} />
      )}

      {enableWhatsApp && whatsappNumber && (
        <WhatsAppFloatButton
          phoneNumber={whatsappNumber}
          message={whatsappMessage}
          backToTopPosition={backToTopPos}
          hasMobileNav={enableMobileAppBar}
        />
      )}
    </div>
  );
}
