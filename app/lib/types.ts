import type { ReactNode } from 'react';

export type ThemePreset = 'modern' | 'luxury' | 'dark';
export type ProductCardStyle = 'modern' | 'luxury' | 'marketplace' | 'floating';
export type HeadingSizeScale = 'compact' | 'normal' | 'large';
export type HeroBannerMode = 'image_only' | 'image_with_text' | 'slider' | 'banner_with_promos';
export type HeroSidebarSource = 'categories' | 'manual' | 'hidden';

export interface NoraThemeSettings {
  theme_preset?: ThemePreset;
  product_card_style?: ProductCardStyle;
  header_is_sticky?: boolean;
  card_radius?: number;
  button_radius?: number;
  free_shipping_threshold?: number;
  announcement_enabled?: boolean;
  announcement_text?: string;
  announcement_coupon?: string;
  announcement_end_date?: string;
  // Color customization controls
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
  // Typography controls
  font_family?: string;
  font_size_base?: number;
  heading_size_scale?: HeadingSizeScale;
  // Responsive logo size
  logo_height_desktop?: number;
  logo_height_mobile?: number;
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

export interface CustomClassProps {
  custom_class?: string;
  className?: string;
  hide_on_mobile?: boolean;
}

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
