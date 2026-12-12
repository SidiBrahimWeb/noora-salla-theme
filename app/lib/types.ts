import type { ReactNode } from 'react';

export type ThemePreset = 'modern' | 'luxury' | 'dark';
export type ProductCardStyle = 'modern' | 'luxury' | 'marketplace' | 'floating';
export type CardImageRatio = '1/1' | '4/5' | '3/4';
export type CardButtonsMode = 'always_below' | 'hover_image' | 'compact_icon';
export type PdpImageFit = 'cover' | 'contain';
export type BackToTopPosition = 'left' | 'right';
export type HeadingSizeScale = 'compact' | 'normal' | 'large';
export type HeroBannerMode = 'image_only' | 'image_with_text' | 'slider' | 'banner_with_promos';
export type HeroSidebarSource = 'categories' | 'manual' | 'hidden';

export interface NoraThemeSettings {
  // 1. General & Identity
  theme_preset?: ThemePreset;
  product_card_style?: ProductCardStyle;
  card_radius?: number;
  button_radius?: number;
  enable_breadcrumbs?: boolean;
  // 2. Header & Logo
  logo_height_desktop?: number;
  logo_height_mobile?: number;
  header_center_logo?: boolean;
  header_is_sticky?: boolean;
  header_transparent_hero?: boolean;
  header_alt_logo?: string;
  // 3. Top Announcement Bar
  announcement_enabled?: boolean;
  announcement_text?: string;
  announcement_coupon?: string;
  announcement_end_date?: string;
  announcement_bg?: string;
  announcement_text_color?: string;
  announcement_closable?: boolean;
  // 4. Product Card Options
  grid_columns_desktop?: number;
  card_image_ratio?: CardImageRatio;
  card_hover_zoom?: boolean;
  card_buttons_mode?: CardButtonsMode;
  card_show_rating?: boolean;
  card_show_discount_badge?: boolean;
  card_mobile_compact?: boolean;
  // 5. Cart Drawer & Mobile App Mode
  enable_cart_drawer?: boolean;
  free_shipping_threshold?: number;
  enable_mobile_app_bar?: boolean;
  // 6. Single Product Page (PDP)
  pdp_image_fit?: PdpImageFit;
  pdp_show_stock?: boolean;
  pdp_show_brand?: boolean;
  pdp_show_payments?: boolean;
  pdp_sticky_mobile_cta?: boolean;
  pdp_sticky_mini_bar?: boolean;
  // 7. Footer Options
  footer_show_logo?: boolean;
  footer_collapsible_mobile?: boolean;
  footer_show_newsletter?: boolean;
  footer_newsletter_title?: string;
  footer_show_payments?: boolean;
  // 8. Colors & Dark Mode
  enable_dark_mode_toggle?: boolean;
  force_dark_mode?: boolean;
  color_primary?: string;
  color_accent?: string;
  color_bg?: string;
  color_surface?: string;
  color_text?: string;
  color_text_muted?: string;
  header_bg?: string;
  header_text?: string;
  footer_bg?: string;
  footer_text?: string;
  btn_bg?: string;
  btn_text?: string;
  badge_sale_bg?: string;
  // 9. Typography
  font_family?: string;
  font_size_base?: number;
  heading_size_scale?: HeadingSizeScale;
  // 10. Floating Conversion Tools
  enable_back_to_top?: boolean;
  back_to_top_position?: BackToTopPosition;
  enable_whatsapp_btn?: boolean;
  whatsapp_number?: string;
  whatsapp_message?: string;
  [key: string]: unknown;
}

export interface SallaMoney {
  amount: number;
  currency?: string;
  formatted?: string;
}

export interface SallaProductImage {
  id?: string | number;
  url: string;
  alt?: string;
  main?: boolean;
}

export interface SallaProductOptionValue {
  id: string | number;
  name: string;
  price?: number | SallaMoney;
  regular_price?: number | SallaMoney;
  additional_price?: number;
  is_default?: boolean;
  color?: string;
}

export interface SallaProductOption {
  id: string | number;
  name: string;
  type?: string;
  required?: boolean;
  values?: SallaProductOptionValue[];
}

export interface SallaProduct {
  id: string | number;
  sku?: string | null;
  name: string;
  url?: string;
  slug?: string;
  description?: string | null;
  subtitle?: string | null;
  brand?: { id?: string | number; name?: string; url?: string; logo?: string } | string | null;
  category?: { id?: string | number; name?: string; url?: string } | string | null;
  image?: { url: string; alt?: string } | string | null;
  images?: SallaProductImage[];
  price: number | SallaMoney;
  sale_price?: number | SallaMoney | null;
  regular_price?: number | SallaMoney | null;
  promotion_title?: string | null;
  badge?: string | null;
  is_available?: boolean;
  is_out_of_stock?: boolean;
  quantity?: number | null;
  status?: string;
  rating?: {
    stars?: number | string | null;
    count?: number | string | null;
  } | null;
  options?: SallaProductOption[];
  features?: string[];
  specifications?: Array<{ label: string; value: string }>;
}

export interface SallaCartItem {
  id: string | number;
  product_id?: string | number;
  name: string;
  product_name?: string;
  url?: string;
  product_image?: string;
  image?: string;
  quantity: number;
  price: number | SallaMoney;
  total?: number | SallaMoney;
  notes?: string;
  options?: Array<{ name?: string; value?: string }>;
}

export interface SallaCartState {
  count: number;
  total: number;
  sub_total: number;
  currency: string;
  items: SallaCartItem[];
}

export interface SectionStyleFields {
  section_bg?: string;
  section_text?: string;
  section_accent?: string;
  items_limit?: number | string;
  columns_desktop?: number | string;
  columns_mobile?: unknown;
  section_radius?: number | string;
  section_border?: boolean;
  section_padding_y?: unknown;
  hide_on_mobile?: boolean;
  custom_class?: string;
  className?: string;
}

export interface CustomClassProps extends SectionStyleFields {}

export interface TrustStripItem {
  icon?: string;
  title: string;
  subtitle?: string;
}

export interface ProductCardProps {
  product: SallaProduct;
  layout?: string;
  index?: number;
  custom_class?: string;
}

export interface ThemeLayoutProps {
  children: ReactNode;
}
