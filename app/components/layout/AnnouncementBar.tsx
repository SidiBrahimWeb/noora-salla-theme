import { useEffect, useState } from 'react';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import type { NoraThemeSettings } from '../../lib/types';

function formatRemaining(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function AnnouncementBar() {
  const { settings: rawSettings } = useTheme();
  const settings = rawSettings as unknown as NoraThemeSettings | undefined;
  const enabled = settings?.announcement_enabled !== false;
  const text = settings?.announcement_text || '';
  const coupon = settings?.announcement_coupon || '';
  const endDateStr = settings?.announcement_end_date || '';
  const closable = settings?.announcement_closable !== false;

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!enabled || !endDateStr) {
      setRemainingSeconds(null);
      return;
    }

    const targetMs = Date.parse(endDateStr);
    if (Number.isNaN(targetMs)) {
      setRemainingSeconds(null);
      return;
    }

    const compute = () => Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    setRemainingSeconds(compute());

    const timerId = window.setInterval(() => {
      setRemainingSeconds(compute());
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [enabled, endDateStr]);

  if (!enabled || dismissed || (!text && !coupon)) {
    return null;
  }

  const handleCopyCoupon = async () => {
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
    <div className="th-announcement" role="region" aria-label="إعلان المتجر">
      <div className="th-container th-announcement__inner">
        {text && <span className="th-announcement__text">{text}</span>}

        {remainingSeconds !== null && remainingSeconds > 0 && (
          <span className="th-announcement__timer" aria-live="off">
            {formatRemaining(remainingSeconds)}
          </span>
        )}

        {coupon && (
          <button
            type="button"
            className="th-coupon-btn"
            onClick={handleCopyCoupon}
            aria-label={`نسخ كود الخصم ${coupon}`}
          >
            {copied ? `✓ تم نسخ ${coupon}` : `كود الخصم: ${coupon}`}
          </button>
        )}

        {closable && (
          <button
            type="button"
            className="th-announcement__close"
            onClick={() => setDismissed(true)}
            aria-label="إغلاق الشريط الإعلاني"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
