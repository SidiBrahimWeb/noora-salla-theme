import { useState } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useStore } from '@salla.sa/twilight-theme-engine/hooks/useStore';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { toInternalStorePath } from '../../lib/salla-url';
import { extractImageUrl } from '../../lib/theme-settings';
import type { CustomClassProps } from '../../lib/types';

export interface NoraVideoBannerData extends CustomClassProps {
  video_url?: string;
  poster_image?: unknown;
  badge?: string;
  title?: string;
  subtitle?: string;
  cta_text?: string;
  cta_link?: string;
}

export interface NoraVideoBannerProps extends NoraVideoBannerData {
  data?: NoraVideoBannerData;
}

function resolveVideoEmbed(rawUrl?: string): { kind: 'mp4' | 'iframe' | 'none'; src: string } {
  const url = rawUrl?.trim() || '';
  if (!url) return { kind: 'none', src: '' };

  if (/\.(mp4|webm|ogg)(\?|#|$)/i.test(url)) {
    return { kind: 'mp4', src: url };
  }

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/,
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'iframe',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
    };
  }

  return { kind: 'mp4', src: url };
}

export function NoraVideoBanner(props: NoraVideoBannerProps) {
  const config: NoraVideoBannerData = props.data ?? props;
  const store = useStore();
  const [playing, setPlaying] = useState(false);

  const posterUrl = extractImageUrl(config.poster_image);
  const video = resolveVideoEmbed(config.video_url);
  const ctaLink = toInternalStorePath(
    config.cta_link || '/products',
    store?.url,
    store?.username,
  );

  return (
    <section
      className={sanitizeCustomClass(
        'th-section th-video-section',
        config.hide_on_mobile && 'th-hide-mobile',
        config.custom_class,
        config.className,
      )}
    >
      <div className="th-container">
        <div className="th-video-banner">
          {playing && video.kind === 'iframe' ? (
            <iframe
              src={video.src}
              title={config.title || 'فيديو ترويجي'}
              className="th-video-banner__player"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          ) : playing && video.kind === 'mp4' ? (
            <video
              src={video.src}
              poster={posterUrl || undefined}
              className="th-video-banner__player"
              controls
              autoPlay
              playsInline
            />
          ) : (
            <>
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={config.title || 'غلاف الفيديو'}
                  className="th-video-banner__poster"
                  loading="lazy"
                />
              ) : (
                <div className="th-video-banner__ph" aria-hidden="true" />
              )}
              <div className="th-video-banner__scrim" aria-hidden="true" />

              <div className="th-video-banner__overlay">
                {config.badge && <span className="th-video-banner__badge">{config.badge}</span>}
                <h2 className="th-video-banner__title">
                  {config.title || 'اكتشف تفاصيل التشكيلة الجديدة'}
                </h2>
                {config.subtitle && (
                  <p className="th-video-banner__subtitle">{config.subtitle}</p>
                )}

                <div className="th-video-banner__actions">
                  {video.kind !== 'none' && (
                    <button
                      type="button"
                      className="th-video-play-btn"
                      onClick={() => setPlaying(true)}
                      aria-label="تشغيل الفيديو"
                    >
                      <span className="th-video-play-btn__circle" aria-hidden="true">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="7,4 20,12 7,20" />
                        </svg>
                      </span>
                      <span>تشغيل الفيديو</span>
                    </button>
                  )}

                  {config.cta_text && (
                    <Link to={ctaLink} className="th-btn th-btn--outline-light">
                      {config.cta_text}
                    </Link>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
