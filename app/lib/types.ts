import type { ReactNode } from 'react';

export type ThemePreset = 'modern' | 'luxury' | 'dark';

export interface NoraThemeSettings {
  theme_preset?: ThemePreset;
  header_is_sticky?: boolean;
  card_radius?: number;
  button_radius?: number;
  free_shipping_threshold?: number;
  announcement_enabled?: boolean;
  announcement_text?: string;
  announcement_coupon?: string;
  announcement_end_date?: string;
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
  values: SallaProductOptionValue[];
}

export interface SallaProduct {
  id: string | number;
  sku?: string;
  name: string;
  url?: string;
  slug?: string;
  description?: string;
  subtitle?: string;
  category?: { id?: string | number; name: string; url?: string } | string;
  image?: { url: string; alt?: string } | string;
  images?: SallaProductImage[];
  price: number | SallaMoney;
  sale_price?: number | SallaMoney | null;
  regular_price?: number | SallaMoney | null;
  promotion_title?: string;
  badge?: string;
  is_available?: boolean;
  status?: string;
  rating?: {
    stars?: number;
    count?: number;
  };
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
