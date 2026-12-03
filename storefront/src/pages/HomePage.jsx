import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import ProductCard from '../components/ProductCard';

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

  return {
    raw: banner,
    id: banner?.id,
    title: trimmedTitle,
    subtitle: banner?.subtitle ?? banner?.alt_baslik ?? null,
    link: banner?.link_url ?? banner?.yonlendirme_linki ?? null,
    imageUrl: banner?.image_url ?? banner?.gorsel_url ?? null,
    position,
    sortOrder: Number.isNaN(sortOrder) ? 0 : sortOrder,
  };
}

function renderBannerCard(banner, variantClass = '') {
  const hasFooterContent = Boolean(
    banner.title || banner.subtitle || banner.link
  );

  return (
    <div
      key={banner.id ?? `${banner.position}-${banner.imageUrl ?? 'banner'}`}
      className={`banner-card ${variantClass}`.trim()}
    >
      {banner.imageUrl && (
        <img
          src={banner.imageUrl}
          alt={banner.title || 'Banner'}
          className="banner-image"
        />
      )}
      {hasFooterContent && (
        <div className="banner-footer">
          <div className="form-stack">
            {banner.title && <strong>{banner.title}</strong>}
            {banner.subtitle && (
              <span className="item-meta">{banner.subtitle}</span>
            )}
          </div>
          {banner.link && (
            <a href={banner.link} className="btn-link-inline">
              İncele
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function HomePage({
  products,
  paginationMeta,
  categories,
  banners = [],
  favorites = [],
  selectedCategory,
  onCategoryChange,
  searchTerm,
  onSearchChange,
  minPrice = '',
  onMinPriceChange,
  maxPrice = '',
  onMaxPriceChange,
  inStockOnly = false,
  onInStockOnlyChange,
  sortBy = '',
  onSortByChange,
  currentPage = 1,
  onPageChange,
  loading,
  error,
  onAddToCart,
  onToggleFavorite,
  onRefreshProducts,
}) {
  const location = useLocation();
  const refreshRef = useRef(onRefreshProducts);
  refreshRef.current = onRefreshProducts;

  useEffect(() => {
    refreshRef.current?.();

    const handleFocus = () => {
      refreshRef.current?.();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [location.pathname, location.key]);

  const favoriteProductIds = new Set(
    (favorites || []).map((fav) => fav.product_id ?? fav.product?.id ?? fav.id)
  );

  const normalizedBanners = (Array.isArray(banners) ? banners : [])
    .map(normalizeBanner)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const heroBanners = normalizedBanners.filter(
    (b) => b.position === 'hero' || b.position === 'top'
  );
  const bottomBanners = normalizedBanners.filter(
    (b) =>
      b.position === 'bottom' ||
      b.position === 'footer' ||
      b.position === 'alt'
  );
  const otherBanners = normalizedBanners.filter(
    (b) =>
      ![
        'hero',
        'top',
        'bottom',
        'footer',
        'alt',
      ].includes(b.position)
  );

  const handleResetFilters = () => {
    onCategoryChange?.('');
    onSearchChange?.('');
    onMinPriceChange?.('');
    onMaxPriceChange?.('');
    onInStockOnlyChange?.(false);
    onSortByChange?.('');
    onPageChange?.(1);
  };

  return (
    <div className="page-shell">
      {heroBanners.length > 0 && (
        <section className="banner-section banner-hero-section">
          <div className="banner-grid banner-hero-grid">
            {heroBanners.map((b) => renderBannerCard(b, 'banner-hero-card'))}
          </div>
        </section>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Ürün Vitrini</h1>
          <p className="page-subtitle">
            Kategorilere göre filtrele, arama yap ve sepetine ekle.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Ürün ara..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <select
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">Tüm Kategoriler</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name ?? cat.isim ?? `Kategori #${cat.id}`}
            </option>
          ))}
        </select>

        {onMinPriceChange && (
          <input
            type="number"
            min="0"
            placeholder="Min fiyat"
            value={minPrice}
            onChange={(e) => onMinPriceChange(e.target.value)}
          />
        )}

        {onMaxPriceChange && (
          <input
            type="number"
            min="0"
            placeholder="Max fiyat"
            value={maxPrice}
            onChange={(e) => onMaxPriceChange(e.target.value)}
          />
        )}

        {onSortByChange && (
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
          >
            <option value="">Sıralama (Varsayılan)</option>
            <option value="latest">En Yeniler</option>
            <option value="oldest">En Eskiler</option>
            <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
            <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
          </select>
        )}

        {onInStockOnlyChange && (
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={Boolean(inStockOnly)}
              onChange={(e) => onInStockOnlyChange(e.target.checked)}
            />
            Stokta olanlar
          </label>
        )}

        <button type="button" className="btn-secondary" onClick={handleResetFilters}>
          Sıfırla
        </button>
      </div>

      {otherBanners.length > 0 && (
        <section className="banner-section banner-mid-section">
          <div className="banner-grid">
            {otherBanners.map((b) => renderBannerCard(b, 'banner-mid-card'))}
          </div>
        </section>
      )}

      {loading && <p className="empty-state">Ürünler yükleniyor...</p>}

      {!loading && error && <p className="error-text">Hata: {error}</p>}

      {!loading && !error && products.length === 0 && (
        <div className="card-panel">
          <p className="empty-state">Filtreye uygun ürün bulunmuyor.</p>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={favoriteProductIds.has(product.id)}
                onAddToCart={onAddToCart}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>

          {paginationMeta && paginationMeta.last_page > 1 && onPageChange && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
              >
                Önceki
              </button>
              <span className="item-meta">
                Sayfa {paginationMeta.current_page} / {paginationMeta.last_page}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage >= paginationMeta.last_page}
                onClick={() => onPageChange(currentPage + 1)}
              >
                Sonraki
              </button>
            </div>
          )}
        </>
      )}

      {bottomBanners.length > 0 && (
        <section className="banner-section banner-bottom-section">
          <div className="banner-grid banner-bottom-grid">
            {bottomBanners.map((b) =>
              renderBannerCard(b, 'banner-bottom-card')
            )}
          </div>
        </section>
      )}
    </div>
  );
}