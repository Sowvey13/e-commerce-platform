import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080'
).replace(/\/+$/, '');

function resolveBannerImage(banner) {
  const raw = banner?.image_url || banner?.image_path || '';
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  if (raw.startsWith('/storage/')) {
    return `${API_ORIGIN}${raw}`;
  }
  if (raw.startsWith('/')) {
    return raw;
  }
  return `${API_ORIGIN}/storage/${raw.replace(/^\/+/, '')}`;
}

export default function HeroBannerSlider({
  banners = [],
  intervalMs = 10000,
  fitMode = 'cover',
}) {
  const slides = useMemo(() => {
    const active = (Array.isArray(banners) ? banners : []).filter(
      (b) => b.is_active !== false && b.status !== 'inactive'
    );
    return active.length > 0 ? active : Array.isArray(banners) ? banners : [];
  }, [banners]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex, intervalMs]);

  if (slides.length === 0) return null;

  const safeIndex = activeIndex % slides.length;
  const isContain = fitMode === 'contain';

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section className="hero-slider" aria-label="Vitrin Bannerları">
      <div className="hero-slider-viewport">
        <div
          className="hero-slider-track"
          style={{ transform: `translate3d(-${safeIndex * 100}%, 0, 0)` }}
        >
          {slides.map((banner, i) => {
            const imgSrc = resolveBannerImage(banner);
            const linkUrl = banner?.link_url || banner?.yonlendirme_linki || '';
            const isInternal = linkUrl.startsWith('/');

            return (
              <div
                className={`hero-slide ${isContain ? 'is-contain' : ''}`}
                key={banner.id ?? i}
              >
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={banner.title || `Banner ${i + 1}`}
                    className={`hero-slide-img ${isContain ? 'is-contain' : ''}`}
                    loading={i === 0 ? 'eager' : 'lazy'}
                  />
                )}
                {(banner.title || banner.subtitle || linkUrl) && (
                  <div className="hero-slide-overlay">
                    <div className="hero-slide-copy">
                      {banner.title && (
                        <h2 className="hero-slide-title">{banner.title}</h2>
                      )}
                      {banner.subtitle && (
                        <p className="hero-slide-subtitle">{banner.subtitle}</p>
                      )}
                    </div>
                    {linkUrl &&
                      (isInternal ? (
                        <Link to={linkUrl} className="btn-secondary hero-slide-cta">
                          İncele
                        </Link>
                      ) : (
                        <a
                          href={linkUrl}
                          className="btn-secondary hero-slide-cta"
                          rel="noopener noreferrer"
                        >
                          İncele
                        </a>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="hero-controls">
          <button
            type="button"
            className="hero-nav-btn"
            aria-label="Önceki banner"
            onClick={goPrev}
          >
            ‹
          </button>

          <div className="hero-controls-center">
            <div className="hero-slider-dots" role="tablist" aria-label="Banner seçimi">
              {slides.map((banner, i) => (
                <button
                  key={banner.id ?? i}
                  type="button"
                  role="tab"
                  aria-selected={i === safeIndex}
                  aria-label={`${i + 1}. banner`}
                  className={`hero-dot ${i === safeIndex ? 'is-active' : ''}`}
                  onClick={() => setActiveIndex(i)}
                />
              ))}
            </div>
            <span className="hero-counter-inline" aria-live="polite">
              {safeIndex + 1} / {slides.length}
            </span>
          </div>

          <button
            type="button"
            className="hero-nav-btn"
            aria-label="Sonraki banner"
            onClick={goNext}
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}