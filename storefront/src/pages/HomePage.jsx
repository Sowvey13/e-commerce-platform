import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getStorefrontSections } from '../services/api';

const SLIDE_INTERVAL_MS = 10000;
const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080'
).replace(/\/+$/, '');

const FEATURED_SLUGS = ['como-formasi', 'akilli-telefon', 'kablosuz-kulaklik'];

function resolveImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/storage/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

function normalizeBanner(banner) {
  const position = String(banner?.position ?? banner?.alan ?? 'hero')
    .trim()
    .toLowerCase();
  const sortOrder = Number(banner?.sort_order ?? banner?.siralama ?? 0);
  const rawTitle = banner?.title ?? banner?.baslik ?? null;
  const trimmedTitle =
    typeof rawTitle === 'string' && rawTitle.trim() !== ''
      ? rawTitle.trim()
      : null;

  const rawImage =
    banner?.image_url ??
    (banner?.image_path
      ? `/storage/${String(banner.image_path).replace(/^\/+/, '')}`
      : null) ??
    banner?.gorsel_url ??
    null;

  return {
    id: banner?.id,
    title: trimmedTitle,
    link: banner?.link_url ?? banner?.yonlendirme_linki ?? null,
    imageUrl: resolveImageUrl(rawImage),
    position,
    sortOrder: Number.isNaN(sortOrder) ? 0 : sortOrder,
  };
}

function sortByFeaturedOrder(items) {
  return [...items].sort((a, b) => {
    const rawA = a?.featured_order;
    const rawB = b?.featured_order;
    const orderA =
      rawA !== null && rawA !== undefined && rawA !== ''
        ? Number(rawA)
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      rawB !== null && rawB !== undefined && rawB !== ''
        ? Number(rawB)
        : Number.MAX_SAFE_INTEGER;

    if (orderA !== orderB) return orderA - orderB;

    const slugIdxA = FEATURED_SLUGS.indexOf(a?.slug);
    const slugIdxB = FEATURED_SLUGS.indexOf(b?.slug);
    const rankA = slugIdxA === -1 ? Number.MAX_SAFE_INTEGER : slugIdxA;
    const rankB = slugIdxB === -1 ? Number.MAX_SAFE_INTEGER : slugIdxB;
    if (rankA !== rankB) return rankA - rankB;

    return (a?.id ?? 0) - (b?.id ?? 0);
  });
}

function HeroSlider({ slides, intervalMs = SLIDE_INTERVAL_MS }) {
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
          {slides.map((banner, i) => (
            <div
              key={banner.id ?? `${banner.position}-${i}`}
              className="hero-slide"
            >
              {banner.imageUrl && (
                <img
                  src={banner.imageUrl}
                  alt={banner.title || `Banner ${i + 1}`}
                  className="hero-slide-img"
                  loading={i === 0 ? 'eager' : 'lazy'}
                />
              )}
              {banner.link && (
                <div className="hero-slide-overlay hero-slide-overlay--cta-only">
                  <Link to={banner.link} className="btn-secondary hero-slide-cta">
                    İncele
                  </Link>
                </div>
              )}
            </div>
          ))}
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
                  key={banner.id ?? `dot-${i}`}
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

function FeaturedCarousel({
  title,
  products,
  user,
  favoriteProductIds,
  onAddToCart,
  onToggleFavorite,
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [products.length]);

  if (products.length === 0) return null;

  const canPrev = activeIndex > 0;
  const canNext = activeIndex < products.length - 1;

  return (
    <section className="featured-section" aria-label={title}>
      <div className="featured-header">
        <div>
          <h2 className="page-title">{title}</h2>
          <p className="page-subtitle">
            Sezonun en çok tercih edilen {products.length} ürününü keşfet.
          </p>
        </div>
        <div className="featured-counter">
          {activeIndex + 1} / {products.length}
        </div>
      </div>

      <div className="featured-carousel">
        <div className="featured-viewport">
          <div
            className="featured-track"
            style={{ transform: `translate3d(calc(-${activeIndex} * (100% - 38px)), 0, 0)` }}
          >
            {products.map((product) => (
              <div key={product.id} className="featured-slide">
                <ProductCard
                  product={product}
                  user={user}
                  isFavorite={favoriteProductIds.has(product.id)}
                  onAddToCart={onAddToCart}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>
            ))}
          </div>

          {canNext && <div className="featured-fade-right" aria-hidden="true" />}
        </div>

        {canPrev && (
          <button
            type="button"
            className="featured-nav featured-nav-prev"
            aria-label="Önceki ürün"
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
          >
            ‹
          </button>
        )}

        {canNext && (
          <button
            type="button"
            className="featured-nav featured-nav-next"
            aria-label="Sonraki ürün"
            onClick={() => setActiveIndex((prev) => Math.min(products.length - 1, prev + 1))}
          >
            ›
          </button>
        )}
      </div>

      <div className="featured-footer">
        <Link to="/products" className="cta-all-products-btn">
          Bütün Ürünleri Görüntüle →
        </Link>
      </div>
    </section>
  );
}

export default function HomePage({
  user = null,
  products = [],
  banners = [],
  favorites = [],
  loading,
  error,
  onAddToCart,
  onToggleFavorite,
  onRefreshProducts,
  onRefreshBanners,
}) {
  const location = useLocation();
  const refreshRef = useRef(onRefreshProducts);
  refreshRef.current = onRefreshProducts;
  const refreshBannersRef = useRef(onRefreshBanners);
  refreshBannersRef.current = onRefreshBanners;

  const [homeSection, setHomeSection] = useState(null);
  const [sectionLoaded, setSectionLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const syncAll = async () => {
      refreshRef.current?.();
      refreshBannersRef.current?.();
      try {
        const sections = await getStorefrontSections();
        if (!active) return;

        const list = Array.isArray(sections) ? sections : [];
        const matched = list.find(
          (s) => String(s?.section_key ?? s?.key ?? '') === 'home_featured'
        );
        setHomeSection(matched ?? { is_active: false });
      } catch {
        if (!active) return;
        setHomeSection({ is_active: false });
      } finally {
        if (active) setSectionLoaded(true);
      }
    };

    syncAll();

    const handleFocus = () => {
      syncAll();
    };

    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
    };
  }, [location.pathname, location.key]);

  const favoriteProductIds = useMemo(
    () =>
      new Set(
        (favorites || []).map((fav) => fav.product_id ?? fav.product?.id ?? fav.id)
      ),
    [favorites]
  );

  const heroSlides = useMemo(() => {
    const normalized = (Array.isArray(banners) ? banners : [])
      .map(normalizeBanner)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const heroes = normalized.filter(
      (b) => b.position === 'hero' || b.position === 'top'
    );
    return heroes.length > 0 ? heroes : normalized;
  }, [banners]);

  const featuredProducts = useMemo(() => {
    if (sectionLoaded && homeSection?.is_active === false) {
      return [];
    }

    const list = Array.isArray(products) ? products : [];
    const excluded = new Set(
      Array.isArray(homeSection?.excluded_product_ids)
        ? homeSection.excluded_product_ids.map(String)
        : []
    );

    const flagged = sortByFeaturedOrder(
      list.filter(
        (p) => Boolean(p?.is_featured) && !excluded.has(String(p.id))
      )
    );
    if (flagged.length >= 3) return flagged;

    const bySlug = FEATURED_SLUGS.map((slug) =>
      list.find((p) => p?.slug === slug && !excluded.has(String(p.id)))
    ).filter(Boolean);

    const merged = [...flagged];
    const seen = new Set(merged.map((p) => p.id));
    for (const p of bySlug) {
      if (!seen.has(p.id)) {
        merged.push(p);
        seen.add(p.id);
      }
    }
    if (merged.length >= 3) return merged;

    for (const p of list) {
      if (!seen.has(p.id) && !excluded.has(String(p.id))) {
        merged.push(p);
        seen.add(p.id);
      }
      if (merged.length === 3) break;
    }
    return merged;
  }, [products, homeSection, sectionLoaded]);

  const sectionTitle =
    typeof homeSection?.title === 'string' && homeSection.title.trim()
      ? homeSection.title.trim()
      : 'Öne Çıkan Ürünler';

  return (
    <div className="page-shell">
      <HeroSlider slides={heroSlides} intervalMs={SLIDE_INTERVAL_MS} />

      <section className="trust-strip" aria-label="Mağaza Avantajları">
        <div className="trust-item">
          <strong className="trust-title">Hızlı Kargo</strong>
          <span className="trust-desc">Siparişler 1–3 iş gününde kargoda</span>
        </div>
        <div className="trust-item">
          <strong className="trust-title">Güvenli Ödeme</strong>
          <span className="trust-desc">Korunan altyapı ile hızlı sipariş</span>
        </div>
        <div className="trust-item">
          <strong className="trust-title">14 Gün İade</strong>
          <span className="trust-desc">Kullanılmamış ürünlerde kolay değişim</span>
        </div>
        <div className="trust-item">
          <strong className="trust-title">Sezon Garantisi</strong>
          <span className="trust-desc">Doğrudan stoktan orijinal ürünler</span>
        </div>
      </section>

      {loading && <p className="empty-state">Öne çıkan ürünler yükleniyor...</p>}
      {!loading && error && <p className="error-text">Hata: {error}</p>}

      {!loading && !error && featuredProducts.length > 0 && (
        <FeaturedCarousel
          title={sectionTitle}
          products={featuredProducts}
          user={user}
          favoriteProductIds={favoriteProductIds}
          onAddToCart={onAddToCart}
          onToggleFavorite={onToggleFavorite}
        />
      )}
    </div>
  );
}