import { lazy } from 'react';
import { createRouter } from '@salla.sa/twilight-theme-engine/tanstack';
import { registry } from '@salla.sa/twilight-theme-engine';
import {
  registerHomeComponents,
  registerHomeComponentConfig,
  DefaultHomeComponents,
} from '@salla.sa/twilight-theme-engine/routes/home';
import { SliderSkeleton } from '@salla.sa/twilight-components-react';
import { routeTree } from './routeTree.gen';
import {
  Brands,
  CustomTestimonials,
  EnhancedSlider,
  FeaturedProducts,
  featuredProductsConfig,
  FixedProducts,
  LatestProducts,
  MainLinks,
  PhotosSlider,
  ProductsSlider,
  SliderProductsWithHeader,
  EnhancedSquareBanners,
  Testimonials,
} from './components/home';
import { Blog } from './components/home/Blog';
import {
  FeaturedProductsSpecialOffer,
  FeaturedProductsWithSpecialProduct,
} from './components/home/FeaturedProducts';
import { PhotosSliderWithText } from './components/home/PhotosSliderWithText';
import { HeroMega } from './components/home/HeroMega';
import { HeroLuxury } from './components/home/HeroLuxury';
import { HeroCinematic } from './components/home/HeroCinematic';
import { HeroDigital } from './components/home/HeroDigital';
import { NoraProductsSlider } from './components/home/NoraProductsSlider';
import { NoraTrustStrip } from './components/home/NoraTrustStrip';
import { NoraFaq } from './components/home/NoraFaq';
import { NoraCategoriesGrid } from './components/home/NoraCategoriesGrid';
import { NoraPromoBanners } from './components/home/NoraPromoBanners';
import { NoraFeaturedProduct } from './components/home/NoraFeaturedProduct';
import { NoraCountdownDeal } from './components/home/NoraCountdownDeal';
import { NoraTestimonials } from './components/home/NoraTestimonials';
import { NoraBrandsStrip } from './components/home/NoraBrandsStrip';
import { NoraEditorialStory } from './components/home/NoraEditorialStory';
import { NoraVideoBanner } from './components/home/NoraVideoBanner';
import { NoraProductCard } from './components/product/NoraProductCard';
import { registerThemeHooks } from './hooks';
import { ProductListSkeleton } from './components/product/ProductListSkeleton';

const ProductListPage = lazy(() =>
  import('./components/product/ProductListPage').then((m) => ({ default: m.ProductListPage })),
);

// Register theme-level hooks
registerThemeHooks();

// Register & override product:card globally at module scope
registry.register('product:card', NoraProductCard as any);
registry.override('product:card', NoraProductCard as any);
registry.register('product:list-page', ProductListPage);
registry.register('product:list-skeleton', ProductListSkeleton);

// Register NORA custom home blocks alongside built-in & starter blocks
registerHomeComponents({
  ...DefaultHomeComponents,
  brands: Brands,
  'enhanced-slider': EnhancedSlider,
  'custom-testimonials': CustomTestimonials,
  testimonial: Testimonials,
  'main-links': MainLinks,
  'square-links': MainLinks,
  'products-slider': ProductsSlider,
  'photos-slider': PhotosSlider,
  'photos-slider-with-text': PhotosSliderWithText,
  'featured-products': FeaturedProducts,
  'featured-products:style1': FeaturedProducts,
  'featured-products:style2': FeaturedProducts,
  'featured-products:style3': FeaturedProducts,
  'featured-products-special-offer': FeaturedProductsSpecialOffer,
  'featured-products-special-product': FeaturedProductsWithSpecialProduct,
  'fixed-products': FixedProducts,
  'latest-products': LatestProducts,
  'slider-products-with-header': SliderProductsWithHeader,
  'enhanced-square-banners': EnhancedSquareBanners,
  blog: Blog,
  // NORA Multi-Hero & Conversion Home Blocks
  'nora-hero-mega': HeroMega as any,
  'home.nora-hero-mega': HeroMega as any,
  'nora-hero-luxury': HeroLuxury as any,
  'home.nora-hero-luxury': HeroLuxury as any,
  'nora-hero-cinematic': HeroCinematic as any,
  'home.nora-hero-cinematic': HeroCinematic as any,
  'nora-hero-digital': HeroDigital as any,
  'home.nora-hero-digital': HeroDigital as any,
  'nora-products-slider': NoraProductsSlider as any,
  'home.nora-products-slider': NoraProductsSlider as any,
  'nora-trust-strip': NoraTrustStrip as any,
  'home.nora-trust-strip': NoraTrustStrip as any,
  'nora-faq': NoraFaq as any,
  'home.nora-faq': NoraFaq as any,
  'nora-categories-grid': NoraCategoriesGrid as any,
  'home.nora-categories-grid': NoraCategoriesGrid as any,
  'nora-promo-banners': NoraPromoBanners as any,
  'home.nora-promo-banners': NoraPromoBanners as any,
  'nora-featured-product': NoraFeaturedProduct as any,
  'home.nora-featured-product': NoraFeaturedProduct as any,
  'nora-countdown-deal': NoraCountdownDeal as any,
  'home.nora-countdown-deal': NoraCountdownDeal as any,
  'nora-testimonials': NoraTestimonials as any,
  'home.nora-testimonials': NoraTestimonials as any,
  'nora-brands-strip': NoraBrandsStrip as any,
  'home.nora-brands-strip': NoraBrandsStrip as any,
  'nora-editorial-story': NoraEditorialStory as any,
  'home.nora-editorial-story': NoraEditorialStory as any,
  'nora-video-banner': NoraVideoBanner as any,
  'home.nora-video-banner': NoraVideoBanner as any,
});

registerHomeComponentConfig({
  'featured-products': featuredProductsConfig,
  'featured-products-special-offer': featuredProductsConfig,
  'featured-products-special-product': featuredProductsConfig,
  blog: {
    className: 's-block s-block--blog s-block--full-bg',
    height: 'clamp(480px, 45vw, 660px)',
  },
  'custom-testimonials': {
    className: 's-block s-block--custom-testimonials s-block--full-bg',
  },
  testimonial: {
    className: 's-block s-block--testimonial s-block--full-bg',
  },
  'enhanced-slider': {
    height: 'calc(100vw / 2.4)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--enhanced-slider${data.in_container ? ' s-block--enhanced-slider-boxed' : ''}`,
  },
  'main-links': {
    height: '112px',
    placeholder: <SliderSkeleton />,
    className: (data) => {
      const mergeWithTop = data.merge_links_with_top_component;
      return [
        's-block',
        's-block--main-links',
        mergeWithTop && data.position ? 'merge-with-top-component' : '',
        !data.title && mergeWithTop ? 'merged-has-no-title' : '',
      ]
        .filter(Boolean)
        .join(' ');
    },
  },
  'square-links': {
    height: '144px',
    placeholder: <SliderSkeleton />,
  },
  'photos-slider': {
    height: 'calc(min(1260px, 100vw - 3rem, max(18rem, (100vh - 14rem) * 1.7)) / 1.7 + 3.25rem)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider${data.is_repeated ? ' repeated-block' : ''}`,
  },
  'photos-slider-with-text': {
    height: 'clamp(300px, 36vw, 470px)',
    placeholder: <SliderSkeleton />,
    className: (data) =>
      `s-block s-block--photos-slider-with-text${data.in_container ? ' s-block--photos-slider-with-text-boxed' : ''}`,
  },
});

let clientRouter: ReturnType<typeof createRouter> | null = null;

export function getRouter() {
  if (typeof window !== 'undefined' && clientRouter) {
    return clientRouter;
  }

  const router = createRouter(routeTree);

  if (typeof window !== 'undefined') {
    clientRouter = router;
  }

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
