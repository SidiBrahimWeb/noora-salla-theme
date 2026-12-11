import { useState, type FormEvent } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import type { NoraThemeSettings } from '../../lib/types';

const PAYMENT_METHODS = ['مدى', 'فيزا', 'ماستركارد', 'أبل باي', 'تابي', 'تمارا'];

export function footerShownOnMobile(..._args: unknown[]): boolean {
  return true;
}

interface FooterLinkGroup {
  title: string;
  links: Array<{ title: string; url: string }>;
}

export interface FooterProps {
  inSheet?: boolean;
}

export function Footer({ inSheet }: FooterProps = {}) {
  const store = useStore();
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as NoraThemeSettings | undefined;

  const showLogo = settings?.footer_show_logo !== false;
  const collapsibleMobile = settings?.footer_collapsible_mobile !== false;
  const showNewsletter = settings?.footer_show_newsletter !== false;
  const newsletterTitle =
    (typeof settings?.footer_newsletter_title === 'string' &&
      settings.footer_newsletter_title.trim()) ||
    'اشترك في نشرتنا البريدية ليصلك كل جديد';
  const showPayments = settings?.footer_show_payments !== false;

  const [openCol, setOpenCol] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const storeName = store?.name || 'نُـورَا';
  const rawFooterLinks = (store as unknown as { footer_links?: FooterLinkGroup[] })?.footer_links;
  const contacts = store?.contacts as
    | { email?: string; phone?: string; mobile?: string; address?: string }
    | undefined;

  const footerColumns: FooterLinkGroup[] = rawFooterLinks?.length
    ? rawFooterLinks.slice(0, 2)
    : [
        {
          title: 'الأقسام',
          links: [
            { title: 'الرئيسية', url: '/' },
            { title: 'المنتجات', url: '/products' },
            { title: 'العروض', url: '/offers' },
          ],
        },
        {
          title: 'خدمة العملاء',
          links: [
            { title: 'سياسة الاسترجاع', url: '/pages/return-policy' },
            { title: 'الشحن والتوصيل', url: '/pages/shipping' },
            { title: 'الأسئلة الشائعة', url: '/pages/faq' },
          ],
        },
      ];

  const toggleCol = (key: string) => {
    setOpenCol((prev) => (prev === key ? null : key));
  };

  const handleNewsletterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer
      className={sanitizeCustomClass(
        'th-footer',
        inSheet && 'th-footer--sheet',
        collapsibleMobile && 'th-footer--collapsible-mobile',
      )}
    >
      <div className="th-container">
        {showNewsletter && !inSheet && (
          <div className="th-footer-newsletter">
            <div className="th-footer-newsletter__copy">
              <h2 className="th-footer-newsletter__title">{newsletterTitle}</h2>
              <p className="th-footer-newsletter__subtitle">
                كن أول من يعلم عن العروض الحصرية والمنتجات الجديدة.
              </p>
            </div>
            {subscribed ? (
              <div className="th-footer-newsletter__success" role="status">
                ✓ شكراً لاشتراكك في نشرتنا البريدية!
              </div>
            ) : (
              <form className="th-footer-newsletter__form" onSubmit={handleNewsletterSubmit}>
                <label htmlFor="th-footer-newsletter-email" className="th-sr-only">
                  البريد الإلكتروني
                </label>
                <input
                  id="th-footer-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="أدخل بريدك الإلكتروني..."
                  className="th-footer-newsletter__input"
                />
                <button type="submit" className="th-btn th-btn--primary th-btn--sm">
                  اشترك الآن
                </button>
              </form>
            )}
          </div>
        )}

        <div className="th-footer__grid">
          <div className="th-footer__brand-col">
            {showLogo && (
              <Link to="/" className="th-logo th-footer__logo">
                {store?.logo ? (
                  <img
                    src={store.logo}
                    alt={storeName}
                    className="th-footer__logo-img"
                    loading="lazy"
                  />
                ) : (
                  <>
                    <span>{storeName}</span>
                    <span className="th-logo__dot" aria-hidden="true" />
                  </>
                )}
              </Link>
            )}
            <p className="th-footer__desc">
              {store?.description ||
                'متجر إلكتروني متكامل يوفر تجربة تسوق سريعة وموثوقة مع خيارات دفع وشحن متعددة.'}
            </p>
          </div>

          {footerColumns.map((col, idx) => {
            const colKey = `col-${idx}`;
            const isOpen = openCol === colKey;
            return (
              <div
                key={`${col.title}-${idx}`}
                className={sanitizeCustomClass(
                  'th-footer__col',
                  isOpen && 'th-footer__col--open',
                )}
              >
                {collapsibleMobile ? (
                  <button
                    type="button"
                    className="th-footer__accordion-btn"
                    onClick={() => toggleCol(colKey)}
                    aria-expanded={isOpen}
                  >
                    <span className="th-footer__heading">{col.title}</span>
                    <span className="th-footer__chevron" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                ) : (
                  <h2 className="th-footer__heading">{col.title}</h2>
                )}

                <ul className="th-footer__list">
                  {col.links.map((link, lIdx) => (
                    <li key={`${link.url}-${lIdx}`}>
                      <Link
                        to={toInternalStorePath(link.url, store?.url, store?.username)}
                        className="th-footer__link"
                      >
                        {link.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          <div
            className={sanitizeCustomClass(
              'th-footer__col',
              openCol === 'contact' && 'th-footer__col--open',
            )}
          >
            {collapsibleMobile ? (
              <button
                type="button"
                className="th-footer__accordion-btn"
                onClick={() => toggleCol('contact')}
                aria-expanded={openCol === 'contact'}
              >
                <span className="th-footer__heading">تواصل معنا</span>
                <span className="th-footer__chevron" aria-hidden="true">
                  {openCol === 'contact' ? '−' : '+'}
                </span>
              </button>
            ) : (
              <h2 className="th-footer__heading">تواصل معنا</h2>
            )}

            <ul className="th-footer__list">
              {contacts?.address && <li>{contacts.address}</li>}
              {contacts?.email && (
                <li>
                  <a href={`mailto:${contacts.email}`} className="th-footer__link">
                    {contacts.email}
                  </a>
                </li>
              )}
              {(contacts?.phone || contacts?.mobile) && (
                <li>
                  <a
                    href={`tel:${contacts.phone || contacts.mobile}`}
                    className="th-footer__link"
                  >
                    {contacts.phone || contacts.mobile}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="th-footer__bottom">
          <span>
            © {new Date().getFullYear()} {storeName} — جميع الحقوق محفوظة.
          </span>
          {showPayments && (
            <div className="th-payment-badges" aria-label="وسائل الدفع المتاحة">
              {PAYMENT_METHODS.map((method) => (
                <span key={method} className="th-payment-badge">
                  {method}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
