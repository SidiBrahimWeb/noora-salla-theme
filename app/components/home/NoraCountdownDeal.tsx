import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';

export interface NoraCountdownDealData extends CustomClassProps {
  image?: unknown;
  bg_color?: string;
  badge?: string;
  title?: string;
  description?: string;
  end_date?: string;
  coupon_code?: string;
  cta_text?: string;
  cta_link?: string;
}

export interface NoraCountdownDealProps extends NoraCountdownDealData {
  data?: NoraCountdownDealData;
}

interface TimeParts {
  days: string;
  hours: string;
  mins: string;
  secs: string;
}

function splitSeconds(totalSec: number): TimeParts {
  const safe = Math.max(0, totalSec);
  return {
    days: String(Math.floor(safe / 86400)).padStart(2, '0'),
    hours: String(Math.floor((safe % 86400) / 3600)).padStart(2, '0'),
    mins: String(Math.floor((safe % 3600) / 60)).padStart(2, '0'),
    secs: String(safe % 60).padStart(2, '0'),
  };
}

export function NoraCountdownDeal(props: NoraCountdownDealProps) {
  const config: NoraCountdownDealData = props.data ?? props;
  const store = useStore();

  const [remaining, setRemaining] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const rawDate = config.end_date?.trim();
    if (!rawDate) {
      setRemaining(null);
      return;
    }
    const targetMs = Date.parse(rawDate);
    if (Number.isNaN(targetMs)) {
      setRemaining(null);
      return;
    }
    const compute = () => Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    setRemaining(compute());
    const id = window.setInterval(() => setRemaining(compute()), 1000);
    return () => window.clearInterval(id);
  }, [config.end_date]);

  const bgImage = extractImageUrl(config.image);
  const bgColor = config.bg_color?.trim() || '#111827';
  const coupon = config.coupon_code?.trim() || '';
  const ctaLink = toInternalStorePath(config.cta_link || '/offers', store?.url, store?.username);
  const parts = remaining !== null ? splitSeconds(remaining) : null;

  const handleCopy = async () => {
    if (!coupon || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard?.writeText(coupon);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      className={sanitizeCustomClass(
        'th-section th-countdown-section',
        config.hide_on_mobile && 'th-hide-mobile',
        config.custom_class,
        config.className,
      )}
    >
      <div className="th-container">
        <div
          className="th-countdown-banner"
          style={{ '--th-deal-bg': bgColor } as CSSProperties}
        >
          {bgImage && (
            <img
              src={bgImage}
              alt={config.title || 'عرض خاص'}
              className="th-countdown-banner__bg"
              loading="lazy"
            />
          )}
          <div className="th-countdown-banner__overlay" aria-hidden="true" />

          <div className="th-countdown-banner__content">
            {config.badge && <span className="th-countdown-banner__badge">{config.badge}</span>}
            <h2 className="th-countdown-banner__title">
              {config.title || 'تخفيضات نهاية الموسم حتى 40%'}
            </h2>
            {config.description && (
              <p className="th-countdown-banner__desc">{config.description}</p>
            )}

            <div className="th-countdown-banner__actions">
              <Link to={ctaLink} className="th-btn th-btn--light">
                {config.cta_text || 'تسوق العروض الآن'}
              </Link>
              {coupon && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="th-countdown-banner__coupon"
                  aria-label={`نسخ كود الخصم ${coupon}`}
                >
                  {copied ? `✓ تم نسخ ${coupon}` : `انسخ الكود: ${coupon}`}
                </button>
              )}
            </div>
          </div>

          {parts && (
            <div className="th-countdown-boxes" role="timer" aria-label="العد التنازلي للعرض">
              <div className="th-countdown-box">
                <strong>{parts.days}</strong>
                <span>يوم</span>
              </div>
              <div className="th-countdown-box">
                <strong>{parts.hours}</strong>
                <span>ساعة</span>
              </div>
              <div className="th-countdown-box">
                <strong>{parts.mins}</strong>
                <span>دقيقة</span>
              </div>
              <div className="th-countdown-box">
                <strong>{parts.secs}</strong>
                <span>ثانية</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
