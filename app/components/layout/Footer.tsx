import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { toInternalStorePath } from '../../lib/salla-url';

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

  return (
    <footer className={inSheet ? 'th-footer th-footer--sheet' : 'th-footer'}>
      <div className="th-container">
        <div className="th-footer__grid">
          <div>
            <Link to="/" className="th-logo th-footer__logo">
              <span>{storeName}</span>
              <span className="th-logo__dot" aria-hidden="true" />
            </Link>
            <p className="th-footer__desc">
              {store?.description ||
                'متجر إلكتروني متكامل يوفر تجربة تسوق سريعة وموثوقة مع خيارات دفع وشحن متعددة.'}
            </p>
          </div>

          {footerColumns.map((col, idx) => (
            <div key={`${col.title}-${idx}`}>
              <h2 className="th-footer__heading">{col.title}</h2>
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
          ))}

          <div>
            <h2 className="th-footer__heading">تواصل معنا</h2>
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
          <div className="th-payment-badges" aria-label="وسائل الدفع المتاحة">
            {PAYMENT_METHODS.map((method) => (
              <span key={method} className="th-payment-badge">
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
