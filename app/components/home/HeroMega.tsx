import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import type {
  CustomClassProps,
  HeroBannerMode,
  HeroSidebarSource,
  TrustStripItem,
} from '../../lib/types';
import { NoraTrustStrip } from './NoraTrustStrip';

type DropdownItem = string | { value?: string; key?: string; id?: string };
type DropdownRaw = DropdownItem | DropdownItem[] | undefined;

export interface MegaSubLink {
  title: string;
  url: string;
}

export interface MegaDepartment {
  title: string;
  url?: string;
  badge?: string;
  sub_links?: string;
  subLinks?: MegaSubLink[];
}

export interface MegaSlide {
  badge?: string;
  tagline?: string;
  title?: string;
  subtitle?: string;
  price_label?: string;
  price?: string;
  cta_text?: string;
  link?: string;
  cta_url?: string;
  image?: string;
  mobile_image?: string;
}

export interface MegaPromoCard {
  badge?: string;
  title?: string;
  subtitle?: string;
  cta_text?: string;
  link?: string;
  url?: string;
  image?: string;
}

export interface HeroMegaData extends CustomClassProps {
  departments_title?: string;
  sidebar_source?: DropdownRaw;
  sidebar_manual_links?: MegaDepartment[];
  sidebar_max_links?: number | string;
  sidebar_show_subcategories?: boolean;
  /** Legacy alias for manual sidebar links */
  departments?: MegaDepartment[];
  banner_mode?: DropdownRaw;
  banner_image?: string;
  banner_mobile_image?: string;
  banner_link?: string;
  banner_fit?: DropdownRaw;
  banner_height?: DropdownRaw;
  badge?: string;
  title?: string;
  subtitle?: string;
  cta_text?: string;
  slides?: MegaSlide[];
  /** Defensive alias if slides payload arrives under `banners` */
  banners?: MegaSlide[];
  autoplay?: boolean;
  autoplay_speed?: number | string;
  promos?: MegaPromoCard[];
  trust_items?: TrustStripItem[];
  hide_sidebar_on_mobile?: boolean;
  hide_promos_on_mobile?: boolean;
  hide_trust_on_mobile?: boolean;
}

export interface HeroMegaProps extends HeroMegaData {
  data?: HeroMegaData;
}

interface RawCategoryLike {
  id?: string | number;
  name?: string;
  title?: string;
  url?: string;
  children?: RawCategoryLike[];
  sub_categories?: RawCategoryLike[];
}

const MAX_INLINE_SUBLINKS = 3;

function readDropdown(raw: DropdownRaw, fallback: string): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string' && first.trim()) return first.trim();
  if (first && typeof first === 'object') {
    const candidate = first.value ?? first.key ?? first.id;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return fallback;
}

function resolveBannerMode(raw: DropdownRaw): HeroBannerMode {
  const val = readDropdown(raw, 'image_with_text').toLowerCase();
  if (val === 'image_only' || val === 'mode-image-only') return 'image_only';
  if (val === 'slider' || val === 'mode-slider') return 'slider';
  if (val === 'banner_with_promos' || val === 'mode-banner-with-promos') {
    return 'banner_with_promos';
  }
  return 'image_with_text';
}

function resolveSidebarSource(
  raw: DropdownRaw,
  hasLegacyDepartments: boolean,
): HeroSidebarSource {
  const val = readDropdown(raw, '').toLowerCase();
  if (val === 'manual' || val === 'sidebar-manual') return 'manual';
  if (val === 'hidden' || val === 'sidebar-hidden') return 'hidden';
  if (val === 'categories' || val === 'sidebar-categories') return 'categories';
  return hasLegacyDepartments ? 'manual' : 'categories';
}

function parseSubLinksString(raw?: string): MegaSubLink[] {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[,،]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [rawTitle, rawUrl] = entry.split('|');
      const title = (rawTitle || '').trim();
      const url = (rawUrl || '/products').trim() || '/products';
      return { title, url };
    })
    .filter((item) => item.title.length > 0);
}

function extractCategorySubLinks(cat: RawCategoryLike): MegaSubLink[] {
  const nested = Array.isArray(cat.sub_categories)
    ? cat.sub_categories
    : Array.isArray(cat.children)
      ? cat.children
      : [];

  return nested
    .map((child) => {
      const title = (child?.name || child?.title || '').trim();
      if (!title) return null;
      return {
        title,
        url: child.url || (child.id ? `/categories/${child.id}` : '/products'),
      };
    })
    .filter((item): item is MegaSubLink => item !== null);
}

function hasSlideContent(slide: MegaSlide | null | undefined): slide is MegaSlide {
  if (!slide || typeof slide !== 'object') return false;
  return Boolean(
    slide.image?.trim() ||
      slide.mobile_image?.trim() ||
      slide.title?.trim() ||
      slide.subtitle?.trim() ||
      slide.badge?.trim() ||
      slide.tagline?.trim() ||
      slide.price_label?.trim(),
  );
}

function hasPromoContent(promo: MegaPromoCard | null | undefined): promo is MegaPromoCard {
  if (!promo || typeof promo !== 'object') return false;
  return Boolean(
    promo.title?.trim() || promo.subtitle?.trim() || promo.badge?.trim() || promo.image?.trim(),
  );
}

export function HeroMega(props: HeroMegaProps) {
  const config: HeroMegaData = props.data ?? props;
  const {
    departments_title = 'جميع الأقسام',
    sidebar_source: rawSidebarSource,
    sidebar_manual_links,
    sidebar_max_links = 8,
    sidebar_show_subcategories = true,
    departments,
    banner_mode: rawBannerMode,
    banner_image = '',
    banner_mobile_image = '',
    banner_link = '/products',
    banner_fit: rawBannerFit,
    banner_height: rawBannerHeight,
    badge = '',
    title = '',
    subtitle = '',
    cta_text = 'تسوق الآن',
    slides,
    banners,
    autoplay = true,
    autoplay_speed = 5,
    promos = [],
    trust_items,
    hide_on_mobile = false,
    hide_sidebar_on_mobile = false,
    hide_promos_on_mobile = false,
    hide_trust_on_mobile = false,
    custom_class,
    className,
  } = config;

  const store = useStore();
  const { isRTL = true } = useTheme();
  const storeUrl = store?.url;
  const storeUsername = store?.username;

  const bannerMode = resolveBannerMode(rawBannerMode);
  const bannerFit = readDropdown(rawBannerFit, 'cover') === 'contain' ? 'contain' : 'cover';
  const bannerHeightRaw = readDropdown(rawBannerHeight, 'medium');
  const bannerHeight =
    bannerHeightRaw === 'compact' || bannerHeightRaw === 'tall' ? bannerHeightRaw : 'medium';

  const parsedMaxLinks = Number(sidebar_max_links);
  const maxSidebarLinks = Number.isFinite(parsedMaxLinks)
    ? Math.max(2, Math.min(20, Math.round(parsedMaxLinks)))
    : 8;

  const hasLegacyDepts =
    Array.isArray(departments) && departments.some((d) => d?.title?.trim());
  const sidebarSource = resolveSidebarSource(rawSidebarSource, hasLegacyDepts);
  const showSidebar = sidebarSource !== 'hidden';
  const showSubcategories = sidebar_show_subcategories !== false;

  const [hasMounted, setHasMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSliderPaused, setIsSliderPaused] = useState(false);
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const [expandedSubLists, setExpandedSubLists] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const shouldFetchCategories = hasMounted && sidebarSource === 'categories';

  const { data: liveCategories } = useQuery({
    ...category.queries.list(),
    enabled: shouldFetchCategories,
  });

  const { data: headerMenu } = useQuery({
    ...menu.queries.header(),
    enabled: shouldFetchCategories && (!liveCategories || liveCategories.length === 0),
  });

  const { deptList, hasMoreDepts } = useMemo<{
    deptList: MegaDepartment[];
    hasMoreDepts: boolean;
  }>(() => {
    if (!showSidebar) {
      return { deptList: [], hasMoreDepts: false };
    }

    let all: MegaDepartment[] = [];

    if (sidebarSource === 'manual') {
      const manualRaw =
        Array.isArray(sidebar_manual_links) && sidebar_manual_links.some((d) => d?.title?.trim())
          ? sidebar_manual_links
          : Array.isArray(departments)
            ? departments
            : [];

      all = manualRaw
        .filter((d) => d?.title?.trim())
        .map((d) => ({
          title: d.title.trim(),
          url: d.url?.trim() || '/products',
          badge: d.badge?.trim() || undefined,
          subLinks: parseSubLinksString(d.sub_links),
        }));
    } else if (hasMounted && Array.isArray(liveCategories) && liveCategories.length > 0) {
      all = (liveCategories as RawCategoryLike[])
        .filter((cat) => (cat?.name || cat?.title || '').trim().length > 0)
        .map((cat) => ({
          title: (cat.name || cat.title || '').trim(),
          url: cat.url || (cat.id ? `/categories/${cat.id}` : '/products'),
          subLinks: extractCategorySubLinks(cat),
        }));
    } else if (hasMounted && Array.isArray(headerMenu) && headerMenu.length > 0) {
      all = (headerMenu as RawCategoryLike[])
        .filter((item) => (item?.title || item?.name || '').trim().length > 0)
        .map((item) => ({
          title: (item.title || item.name || '').trim(),
          url: item.url || '/',
          subLinks: extractCategorySubLinks(item),
        }));
    }

    if (all.length === 0) {
      all = [
        { title: 'جميع المنتجات', url: '/products' },
        { title: 'أحدث الوصول', url: '/products' },
        { title: 'العروض والتخفيضات', url: '/offers' },
      ];
    }

    return {
      deptList: all.slice(0, maxSidebarLinks),
      hasMoreDepts: all.length > maxSidebarLinks,
    };
  }, [
    hasMounted,
    showSidebar,
    sidebarSource,
    sidebar_manual_links,
    departments,
    liveCategories,
    headerMenu,
    maxSidebarLinks,
  ]);

  const rawSlideCollection = useMemo<MegaSlide[]>(() => {
    const primary = Array.isArray(slides) ? slides.filter(hasSlideContent) : [];
    if (primary.length > 0) return primary;
    const alt = Array.isArray(banners) ? banners.filter(hasSlideContent) : [];
    return alt;
  }, [slides, banners]);

  const resolvedSlides = useMemo<MegaSlide[]>(() => {
    const cleanBannerImg = banner_image?.trim() || '';
    const cleanBannerMobileImg = banner_mobile_image?.trim() || '';
    const cleanBannerLink = banner_link?.trim() || '/products';

    const normalizeSlide = (slide: MegaSlide): MegaSlide => ({
      image: slide.image?.trim() || '',
      mobile_image: slide.mobile_image?.trim() || '',
      badge: (slide.badge || slide.tagline || '').trim(),
      title: (slide.title || '').trim(),
      subtitle: (slide.subtitle || slide.price_label || '').trim(),
      price: (slide.price || '').trim(),
      cta_text: (slide.cta_text || 'تسوق الآن').trim(),
      link: (slide.link || slide.cta_url || cleanBannerLink).trim(),
    });

    if (rawSlideCollection.length >= 2) {
      return rawSlideCollection.map(normalizeSlide);
    }

    if (rawSlideCollection.length === 1) {
      const single = normalizeSlide(rawSlideCollection[0]);
      if (cleanBannerImg && cleanBannerImg !== single.image) {
        return [
          {
            image: cleanBannerImg,
            mobile_image: cleanBannerMobileImg,
            badge: badge.trim(),
            title: title.trim(),
            subtitle: subtitle.trim(),
            cta_text: (cta_text || 'تسوق الآن').trim(),
            link: cleanBannerLink,
          },
          single,
        ];
      }
      return [
        {
          ...single,
          image: single.image || cleanBannerImg,
          mobile_image: single.mobile_image || cleanBannerMobileImg,
        },
      ];
    }

    if (cleanBannerImg || cleanBannerMobileImg) {
      return [
        {
          image: cleanBannerImg,
          mobile_image: cleanBannerMobileImg,
          badge: badge.trim(),
          title: title.trim(),
          subtitle: subtitle.trim(),
          cta_text: (cta_text || 'تسوق الآن').trim(),
          link: cleanBannerLink,
        },
      ];
    }

    return [
      {
        badge: 'تشكيلة الموسم المختارة',
        title: 'تصاميم عصرية وجودة استثنائية',
        subtitle: 'اكتشف العروض الحصرية والتوصيل السريع لجميع المناطق',
        cta_text: 'تسوق الآن',
        link: cleanBannerLink,
        image: '',
        mobile_image: '',
      },
    ];
  }, [
    rawSlideCollection,
    banner_image,
    banner_mobile_image,
    banner_link,
    badge,
    title,
    subtitle,
    cta_text,
  ]);

  const primarySlide = resolvedSlides[0];
  const resolvedBannerImage = banner_image || primarySlide?.image || '';
  const resolvedBannerMobileImage = banner_mobile_image || primarySlide?.mobile_image || '';
  const resolvedBannerLink = toInternalStorePath(
    banner_link || primarySlide?.link || '/products',
    storeUrl,
    storeUsername,
  );

  const safeIndex = resolvedSlides.length > 0 ? activeIndex % resolvedSlides.length : 0;
  const hasMultipleSlides = resolvedSlides.length > 1;
  const useSliderView =
    bannerMode === 'slider' ||
    bannerMode === 'banner_with_promos' ||
    (bannerMode === 'image_with_text' && hasMultipleSlides);
  const isInteractiveSlider = useSliderView && hasMultipleSlides;

  const stepSlide = (delta: number) => {
    if (resolvedSlides.length <= 1) return;
    setActiveIndex((prev) => (prev + delta + resolvedSlides.length) % resolvedSlides.length);
  };

  // Autoplay for slider mode (pauses on hover/focus)
  useEffect(() => {
    if (!isInteractiveSlider || !autoplay || isSliderPaused) return;
    const rawSpeed = Number(autoplay_speed);
    const speedMs = Number.isFinite(rawSpeed)
      ? rawSpeed > 60
        ? Math.max(2000, Math.min(15000, rawSpeed))
        : Math.max(2, Math.min(15, rawSpeed)) * 1000
      : 5000;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % resolvedSlides.length);
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [isInteractiveSlider, autoplay, autoplay_speed, isSliderPaused, resolvedSlides.length]);

  const validPromos = useMemo(
    () => (Array.isArray(promos) ? promos.filter(hasPromoContent) : []),
    [promos],
  );
  const showPromos = bannerMode === 'banner_with_promos' || validPromos.length > 0;
  const promoList: MegaPromoCard[] =
    validPromos.length > 0
      ? validPromos.slice(0, 2)
      : [
          {
            badge: 'عرض خاص',
            title: 'تخفيضات الموسم الحصرية',
            subtitle: 'وفر حتى 30% على التشكيلة المختارة',
            cta_text: 'تسوق الآن',
            link: '/offers',
          },
          {
            badge: 'وصل حديثاً',
            title: 'أحدث المنتجات المختارة',
            subtitle: 'تصاميم جديدة متوفرة الآن للشحن السريع',
            cta_text: 'استكشف الآن',
            link: '/products',
          },
        ];

  const toggleParentSubcats = (key: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [key]: prev[key] === undefined ? false : !prev[key],
    }));
  };

  const toggleSubListOverflow = (key: string) => {
    setExpandedSubLists((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const renderImageOnlyBanner = () => (
    <Link
      to={resolvedBannerLink}
      className={sanitizeCustomClass(
        'th-hero-mega__banner-link',
        `th-hero-mega__banner-link--${bannerFit}`,
      )}
      aria-label={primarySlide?.title || 'عرض البنر الرئيسي'}
    >
      {resolvedBannerImage || resolvedBannerMobileImage ? (
        <picture className="th-hero-mega__picture">
          {resolvedBannerMobileImage && (
            <source media="(max-width: 767px)" srcSet={resolvedBannerMobileImage} />
          )}
          <img
            src={resolvedBannerImage || resolvedBannerMobileImage}
            alt={primarySlide?.title || 'بنر المتجر'}
            className="th-hero-mega__full-img"
            loading="eager"
            fetchPriority="high"
          />
        </picture>
      ) : (
        <div className="th-hero-mega__empty-banner">
          <span>أضف صورة البنر من إعدادات المكون لعرضها هنا بكامل العرض.</span>
        </div>
      )}
    </Link>
  );

  const renderSlideCard = (slide: MegaSlide, idx: number, isActive: boolean) => {
    const slideImg = slide.image || '';
    const slideMobileImg = slide.mobile_image || '';
    const hasImage = Boolean(slideImg || slideMobileImg);
    const slideHref = toInternalStorePath(
      slide.link || slide.cta_url || banner_link || '/products',
      storeUrl,
      storeUsername,
    );
    const badgeText = slide.badge || slide.tagline || '';
    const subtitleText = slide.subtitle || slide.price_label || '';
    const isImageOnlySlide = hasImage && !slide.title?.trim() && !subtitleText.trim();

    if (isImageOnlySlide) {
      return (
        <Link
          key={`slide-img-${idx}`}
          to={slideHref}
          className={sanitizeCustomClass(
            'th-hero-mega__slide',
            'th-hero-mega__slide--full-image',
            `th-hero-mega__banner-link--${bannerFit}`,
            isActive && 'th-hero-mega__slide--active',
          )}
          aria-hidden={!isActive}
          aria-label={badgeText.trim() || `بنر ${idx + 1}`}
        >
          <picture className="th-hero-mega__picture">
            {slideMobileImg && <source media="(max-width: 767px)" srcSet={slideMobileImg} />}
            <img
              src={slideImg || slideMobileImg}
              alt={badgeText.trim() || `بنر ${idx + 1}`}
              className="th-hero-mega__full-img"
              loading={idx === 0 ? 'eager' : 'lazy'}
              fetchPriority={idx === 0 ? 'high' : 'auto'}
            />
          </picture>
        </Link>
      );
    }

    return (
      <div
        key={`${slide.title || 'slide'}-${idx}`}
        className={sanitizeCustomClass(
          'th-hero-mega__slide',
          isActive && 'th-hero-mega__slide--active',
          !hasImage && 'th-hero-mega__slide--single',
        )}
        aria-hidden={!isActive}
      >
        <div className="th-hero-mega__slide-body">
          {badgeText && <span className="th-hero-mega__tagline">{badgeText}</span>}
          <h1 className="th-hero-mega__title">
            {slide.title || 'تصاميم عصرية وجودة استثنائية'}
          </h1>
          {slide.price ? (
            <div className="th-hero-mega__price-wrap">
              {subtitleText && <span className="th-hero-mega__price-label">{subtitleText}</span>}
              <div className="th-hero-mega__price">{slide.price}</div>
            </div>
          ) : subtitleText ? (
            <p className="th-hero-mega__subtext">{subtitleText}</p>
          ) : null}
          <Link to={slideHref} className="th-btn th-btn--primary th-btn--pill">
            {slide.cta_text || 'تسوق الآن'}
          </Link>
        </div>

        {hasImage && (
          <div className="th-hero-mega__img-wrap">
            <picture className="th-hero-mega__slide-picture">
              {slideMobileImg && <source media="(max-width: 767px)" srcSet={slideMobileImg} />}
              <img
                src={slideImg || slideMobileImg}
                alt={slide.title || 'صورة العرض'}
                className="th-hero-mega__img"
                loading={idx === 0 ? 'eager' : 'lazy'}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
              />
            </picture>
          </div>
        )}
      </div>
    );
  };

  const trackOffset = isRTL ? safeIndex * 100 : -safeIndex * 100;

  return (
    <section
      className={sanitizeCustomClass(
        'th-hero-stage',
        'th-hero-mega',
        `th-hero-mega--mode-${bannerMode}`,
        hide_on_mobile && 'th-hide-mobile',
        custom_class,
        className,
      )}
    >
      <div className="th-container">
        <div
          className={sanitizeCustomClass(
            'th-hero-mega__grid',
            !showSidebar && 'th-hero-mega__grid--no-sidebar',
          )}
        >
          {/* Categories Sidebar (configurable: categories / manual / hidden) */}
          {showSidebar && (
            <aside
              className={sanitizeCustomClass(
                'th-dept-menu',
                hide_sidebar_on_mobile && 'th-hide-mobile',
              )}
              aria-label={departments_title}
            >
              <div className="th-dept-menu__header">
                <span className="th-dept-menu__header-icon" aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                </span>
                <span>{departments_title}</span>
              </div>

              <ul className="th-dept-menu__list">
                {deptList.map((dept, idx) => {
                  const itemKey = `${dept.title}-${idx}`;
                  const subLinks = showSubcategories && dept.subLinks ? dept.subLinks : [];
                  const hasSubLinks = subLinks.length > 0;
                  const isExpanded = expandedParents[itemKey] ?? true;
                  const showAllSubLinks = expandedSubLists[itemKey] ?? false;
                  const visibleSubLinks = showAllSubLinks
                    ? subLinks
                    : subLinks.slice(0, MAX_INLINE_SUBLINKS);
                  const hiddenSubCount = subLinks.length - visibleSubLinks.length;

                  return (
                    <li key={itemKey} className="th-dept-menu__item">
                      <div className="th-dept-menu__row">
                        <Link
                          to={toInternalStorePath(dept.url || '/products', storeUrl, storeUsername)}
                          className="th-dept-menu__link"
                        >
                          <span className="th-dept-menu__label">
                            <span>{dept.title}</span>
                            {dept.badge && (
                              <span className="th-dept-menu__badge">{dept.badge}</span>
                            )}
                          </span>
                          {!hasSubLinks && (
                            <svg
                              className="th-dept-menu__chevron"
                              width="15"
                              height="15"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="m15 18-6-6 6-6" />
                            </svg>
                          )}
                        </Link>

                        {hasSubLinks && (
                          <button
                            type="button"
                            className={sanitizeCustomClass(
                              'th-dept-menu__toggle',
                              isExpanded && 'th-dept-menu__toggle--open',
                            )}
                            onClick={() => toggleParentSubcats(itemKey)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'إخفاء' : 'إظهار'} الأقسام الفرعية لـ ${dept.title}`}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                            >
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                          </button>
                        )}
                      </div>

                      {hasSubLinks && isExpanded && (
                        <ul className="th-dept-menu__sublist">
                          {visibleSubLinks.map((sub, subIdx) => (
                            <li
                              key={`${itemKey}-sub-${subIdx}`}
                              className="th-dept-menu__subitem"
                            >
                              <Link
                                to={toInternalStorePath(sub.url, storeUrl, storeUsername)}
                                className="th-dept-menu__sublink"
                              >
                                {sub.title}
                              </Link>
                            </li>
                          ))}
                          {subLinks.length > MAX_INLINE_SUBLINKS && (
                            <li className="th-dept-menu__subitem">
                              <button
                                type="button"
                                className="th-dept-menu__submore"
                                onClick={() => toggleSubListOverflow(itemKey)}
                              >
                                {showAllSubLinks ? 'عرض أقل' : `+ عرض المزيد (${hiddenSubCount})`}
                              </button>
                            </li>
                          )}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>

              {hasMoreDepts && (
                <div className="th-dept-menu__footer">
                  <Link
                    to={toInternalStorePath('/products', storeUrl, storeUsername)}
                    className="th-dept-menu__more-link"
                  >
                    <span>عرض جميع الأقسام</span>
                    <span className="th-dept-menu__more-arrow" aria-hidden="true">
                      {isRTL ? '←' : '→'}
                    </span>
                  </Link>
                </div>
              )}
            </aside>
          )}

          {/* Main Banner Area + Optional Promos + Integrated 5-Col Trust Strip */}
          <div className="th-hero-mega__content">
            <div
              className={sanitizeCustomClass(
                'th-hero-mega__top',
                !showPromos && 'th-hero-mega__top--full',
              )}
            >
              {/* Main Banner Container */}
              <div
                className={sanitizeCustomClass(
                  'th-hero-mega__main',
                  `th-hero-mega__main--h-${bannerHeight}`,
                  bannerMode === 'image_only' && 'th-hero-mega__main--image-only',
                )}
                role="region"
                aria-roledescription={isInteractiveSlider ? 'carousel' : undefined}
                aria-label="العروض الرئيسية"
                onMouseEnter={() => setIsSliderPaused(true)}
                onMouseLeave={() => setIsSliderPaused(false)}
                onFocus={() => setIsSliderPaused(true)}
                onBlur={() => setIsSliderPaused(false)}
              >
                {bannerMode === 'image_only' && renderImageOnlyBanner()}

                {bannerMode === 'image_with_text' &&
                  !useSliderView &&
                  renderSlideCard(
                    {
                      ...primarySlide,
                      image: resolvedBannerImage || primarySlide.image,
                      mobile_image: resolvedBannerMobileImage || primarySlide.mobile_image,
                      link: primarySlide.link || banner_link,
                    },
                    0,
                    true,
                  )}

                {useSliderView && (
                  <>
                    <div className="th-hero-mega__slider-viewport">
                      <div
                        className="th-hero-mega__slider-track"
                        style={{ transform: `translate3d(${trackOffset}%, 0, 0)` }}
                      >
                        {resolvedSlides.map((slide, idx) =>
                          renderSlideCard(slide, idx, idx === safeIndex),
                        )}
                      </div>
                    </div>

                    {hasMultipleSlides && (
                      <>
                        <button
                          type="button"
                          className="th-hero-mega__nav-btn th-hero-mega__nav-btn--prev"
                          onClick={() => stepSlide(-1)}
                          aria-label="الشريحة السابقة"
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            {isRTL ? (
                              <path d="m9 18 6-6-6-6" />
                            ) : (
                              <path d="m15 18-6-6 6-6" />
                            )}
                          </svg>
                        </button>
                        <button
                          type="button"
                          className="th-hero-mega__nav-btn th-hero-mega__nav-btn--next"
                          onClick={() => stepSlide(1)}
                          aria-label="الشريحة التالية"
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            {isRTL ? (
                              <path d="m15 18-6-6 6-6" />
                            ) : (
                              <path d="m9 18 6-6-6-6" />
                            )}
                          </svg>
                        </button>
                        <div className="th-hero-mega__dots" role="tablist" aria-label="اختر الشريحة">
                          {resolvedSlides.map((slide, idx) => (
                            <button
                              key={`dot-${idx}`}
                              type="button"
                              role="tab"
                              aria-selected={idx === safeIndex}
                              aria-label={`شريحة ${idx + 1}: ${slide.title || idx + 1}`}
                              className={sanitizeCustomClass(
                                'th-hero-mega__dot',
                                idx === safeIndex && 'th-hero-mega__dot--active',
                              )}
                              onClick={() => setActiveIndex(idx)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>

              {/* Side Promo Cards (shown in `banner_with_promos` mode OR whenever promos exist) */}
              {showPromos && (
                <div
                  className={sanitizeCustomClass(
                    'th-hero-mega__promos',
                    hide_promos_on_mobile && 'th-hide-mobile',
                  )}
                >
                  {promoList.map((promo, idx) => {
                    const promoImage = promo.image?.trim() || '';
                    const isImageOnlyPromo = Boolean(promoImage) && !promo.title?.trim();
                    const promoTitle = promo.title?.trim() || (idx === 0 ? 'عرض خاص' : 'وصل حديثاً');
                    const promoHref = toInternalStorePath(
                      promo.link || promo.url || '/offers',
                      storeUrl,
                      storeUsername,
                    );

                    if (isImageOnlyPromo) {
                      return (
                        <Link
                          key={`promo-img-${idx}`}
                          to={promoHref}
                          className="th-mega-promo th-mega-promo--image-only"
                          aria-label={promo.badge?.trim() || `عرض ترويجي ${idx + 1}`}
                        >
                          <img
                            src={promoImage}
                            alt={promo.badge?.trim() || `عرض ترويجي ${idx + 1}`}
                            className="th-mega-promo__full-img"
                            loading="lazy"
                          />
                        </Link>
                      );
                    }

                    return (
                      <Link
                        key={`${promoTitle}-${idx}`}
                        to={promoHref}
                        className={sanitizeCustomClass(
                          'th-mega-promo',
                          idx === 1 && 'th-mega-promo--alt',
                          validPromos.length === 0 && 'th-mega-promo--placeholder',
                        )}
                      >
                        <div className="th-mega-promo__info">
                          {promo.badge && (
                            <span className="th-mega-promo__badge">{promo.badge}</span>
                          )}
                          <div className="th-mega-promo__title">{promoTitle}</div>
                          {promo.subtitle && (
                            <p className="th-mega-promo__subtitle">{promo.subtitle}</p>
                          )}
                          <span className="th-mega-promo__cta">
                            {promo.cta_text || 'تسوق الآن'}
                          </span>
                        </div>
                        {promoImage && (
                          <img
                            src={promoImage}
                            alt={promoTitle}
                            className="th-mega-promo__img"
                            width={104}
                            height={104}
                            loading="lazy"
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Integrated 5-Column Trust Strip */}
            <NoraTrustStrip
              items={trust_items}
              embedded
              className={hide_trust_on_mobile ? 'th-hide-mobile' : undefined}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
