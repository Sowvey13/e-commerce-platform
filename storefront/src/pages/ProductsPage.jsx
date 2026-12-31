import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';

function buildCategoryTree(categories = []) {
  const list = Array.isArray(categories) ? categories : [];
  const map = new Map();
  const roots = [];

  list.forEach((cat) => {
    map.set(String(cat.id), { ...cat, children: [] });
  });

  list.forEach((cat) => {
    const node = map.get(String(cat.id));
    if (cat.parent_id && map.has(String(cat.parent_id))) {
      map.get(String(cat.parent_id)).children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export default function ProductsPage({
  user = null,
  products = [],
  paginationMeta,
  categories = [],
  favorites = [],
  selectedCategory = '',
  onCategoryChange,
  searchTerm = '',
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
}) {
  const [searchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const queryCategory = searchParams.get('category');
    if (queryCategory === null) return;

    const matched = (categories || []).find(
      (cat) =>
        String(cat.slug || '').toLowerCase() === queryCategory.toLowerCase() ||
        String(cat.id) === queryCategory
    );
    const nextValue = matched ? String(matched.id) : queryCategory;

    if (String(selectedCategory) !== nextValue) {
      onCategoryChange?.(nextValue);
      onPageChange?.(1);
    }
  }, [searchParams, categories]);

  const uniqueProducts = useMemo(() => {
    const seen = new Set();
    return (products || []).filter((p) => {
      const key = p.id ?? p.slug;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [products]);

  const favoriteProductIds = useMemo(
    () =>
      new Set(
        (favorites || []).map((fav) => fav.product_id ?? fav.product?.id ?? fav.id)
      ),
    [favorites]
  );

  const categoryTree = useMemo(() => buildCategoryTree(categories), [categories]);

  const categoryMap = useMemo(() => {
    const map = new Map();
    (categories || []).forEach((cat) => {
      map.set(String(cat.id), cat.name ?? cat.isim ?? `Kategori #${cat.id}`);
    });
    return map;
  }, [categories]);

  const activeFilters = useMemo(() => {
    const list = [];
    if (String(selectedCategory || '').trim() !== '') {
      list.push({
        key: 'category',
        label: `Kategori: ${categoryMap.get(String(selectedCategory)) || selectedCategory}`,
        onClear: () => {
          onCategoryChange?.('');
          onPageChange?.(1);
        },
      });
    }
    if (String(minPrice || '').trim() !== '') {
      list.push({
        key: 'minPrice',
        label: `Min: ${minPrice} TL`,
        onClear: () => {
          onMinPriceChange?.('');
          onPageChange?.(1);
        },
      });
    }
    if (String(maxPrice || '').trim() !== '') {
      list.push({
        key: 'maxPrice',
        label: `Max: ${maxPrice} TL`,
        onClear: () => {
          onMaxPriceChange?.('');
          onPageChange?.(1);
        },
      });
    }
    if (Boolean(inStockOnly)) {
      list.push({
        key: 'stock',
        label: 'Stokta olanlar',
        onClear: () => {
          onInStockOnlyChange?.(false);
          onPageChange?.(1);
        },
      });
    }
    return list;
  }, [
    selectedCategory,
    categoryMap,
    minPrice,
    maxPrice,
    inStockOnly,
    onCategoryChange,
    onMinPriceChange,
    onMaxPriceChange,
    onInStockOnlyChange,
    onPageChange,
  ]);

  const handleResetFilters = () => {
    onCategoryChange?.('');
    onSearchChange?.('');
    onMinPriceChange?.('');
    onMaxPriceChange?.('');
    onInStockOnlyChange?.(false);
    onSortByChange?.('');
    onPageChange?.(1);
  };

  const hasAnyResettable =
    activeFilters.length > 0 ||
    String(searchTerm || '').trim() !== '' ||
    String(sortBy || '').trim() !== '';

  const selectCategory = (val) => {
    onCategoryChange?.(String(val));
    onPageChange?.(1);
    setSidebarOpen(false);
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tüm Ürünler</h1>
          <p className="page-subtitle">
            Kategorilere göre filtrele, arama yap ve sepetine ekle.
          </p>
        </div>

        <button
          type="button"
          className="btn-secondary catalog-sidebar-toggle"
          aria-expanded={sidebarOpen}
          onClick={() => setSidebarOpen((prev) => !prev)}
        >
          <span>Filtreler</span>
          {activeFilters.length > 0 && (
            <span className="filter-count-pill">{activeFilters.length}</span>
          )}
        </button>
      </div>

      <div className="catalog-layout">
        <aside
          className={`catalog-sidebar ${sidebarOpen ? 'is-open' : ''}`}
          aria-label="Ürün filtreleri"
        >
          <div className="card-panel catalog-sidebar-card">
            <div className="catalog-sidebar-head">
              <h2 className="section-title">Kategoriler</h2>
              {hasAnyResettable && (
                <button
                  type="button"
                  className="active-filter-clear"
                  onClick={handleResetFilters}
                >
                  Sıfırla
                </button>
              )}
            </div>

            <div className="catalog-category-list">
              <button
                type="button"
                className={`catalog-category-btn ${String(selectedCategory) === '' ? 'is-active' : ''}`}
                onClick={() => selectCategory('')}
              >
                Tüm Kategoriler
              </button>

              {categoryTree.map((cat) => (
                <div key={cat.id} className="catalog-category-group">
                  <button
                    type="button"
                    className={`catalog-category-btn ${
                      String(selectedCategory) === String(cat.id) ? 'is-active' : ''
                    }`}
                    onClick={() => selectCategory(cat.id)}
                  >
                    {cat.name ?? cat.isim ?? `Kategori #${cat.id}`}
                  </button>

                  {cat.children.length > 0 && (
                    <div className="catalog-subcategory-list">
                      {cat.children.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          className={`catalog-category-btn is-child ${
                            String(selectedCategory) === String(child.id) ? 'is-active' : ''
                          }`}
                          onClick={() => selectCategory(child.id)}
                        >
                          {child.name ?? child.isim ?? `Kategori #${child.id}`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="card-panel catalog-sidebar-card">
            <h2 className="section-title">Fiyat Aralığı</h2>
            <div className="form-grid-2">
              {onMinPriceChange && (
                <input
                  type="number"
                  min="0"
                  placeholder="Min TL"
                  value={minPrice}
                  onChange={(e) => {
                    onMinPriceChange(e.target.value);
                    onPageChange?.(1);
                  }}
                  aria-label="Minimum fiyat"
                />
              )}

              {onMaxPriceChange && (
                <input
                  type="number"
                  min="0"
                  placeholder="Max TL"
                  value={maxPrice}
                  onChange={(e) => {
                    onMaxPriceChange(e.target.value);
                    onPageChange?.(1);
                  }}
                  aria-label="Maksimum fiyat"
                />
              )}
            </div>
          </div>

          {onInStockOnlyChange && (
            <div className="card-panel catalog-sidebar-card">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={Boolean(inStockOnly)}
                  onChange={(e) => {
                    onInStockOnlyChange(e.target.checked);
                    onPageChange?.(1);
                  }}
                />
                <span>Yalnızca stokta olanlar</span>
              </label>
            </div>
          )}
        </aside>

        <div className="catalog-content">
          <section className="filter-bar catalog-toolbar" aria-label="Arama ve sıralama">
            <input
              type="search"
              placeholder="Ürün, kategori veya model ara..."
              value={searchTerm}
              onChange={(e) => {
                onSearchChange?.(e.target.value);
                onPageChange?.(1);
              }}
              aria-label="Ürün ara"
            />

            {onSortByChange && (
              <select
                value={sortBy}
                onChange={(e) => {
                  onSortByChange(e.target.value);
                  onPageChange?.(1);
                }}
                aria-label="Sıralama"
              >
                <option value="">Sıralama: Varsayılan</option>
                <option value="latest">En Yeniler</option>
                <option value="oldest">En Eskiler</option>
                <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
                <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
              </select>
            )}
          </section>

          {activeFilters.length > 0 && (
            <div className="active-filters-row catalog-active-filters" aria-label="Aktif filtreler">
              {activeFilters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className="active-filter-chip"
                  onClick={item.onClear}
                  title="Filtreyi kaldır"
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}

              <button
                type="button"
                className="active-filter-clear"
                onClick={handleResetFilters}
              >
                Tümünü temizle
              </button>
            </div>
          )}

          {loading && <p className="empty-state">Ürünler yükleniyor...</p>}
          {!loading && error && <p className="error-text">Hata: {error}</p>}

          {!loading && !error && uniqueProducts.length === 0 && (
            <div className="card-panel">
              <p className="empty-state">Filtreye uygun ürün bulunmuyor.</p>
            </div>
          )}

          {!loading && !error && uniqueProducts.length > 0 && (
            <>
              <div className="product-grid">
                {uniqueProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    user={user}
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
        </div>
      </div>
    </div>
  );
}