import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API_ORIGIN, STOREFRONT_ORIGIN } from '../config/origins';
import {
  createProduct,
  createProductVariant,
  deleteProduct,
  deleteProductVariant,
  getCategories,
  getProduct,
  getProducts,
  getProductVariants,
  getVariant,
  updateProduct,
  updateProductVariant,
} from '../services/api';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Taslak' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];

function resolveSingleImageUrl(raw) {
  if (!raw) return '';
  if (typeof raw === 'object') {
    raw = raw.url || raw.image_url || raw.image_path || raw.path || '';
  }
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/storage/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  if (trimmed.startsWith('/images/')) {
    return `${STOREFRONT_ORIGIN}${trimmed}`;
  }
  if (trimmed.startsWith('storage/')) {
    return `${API_ORIGIN}/${trimmed}`;
  }
  if (trimmed.startsWith('images/')) {
    return `${STOREFRONT_ORIGIN}/${trimmed}`;
  }
  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return `${API_ORIGIN}/storage/${trimmed}`;
}

function resolveImageList(item) {
  const candidates = [];
  if (Array.isArray(item?.images)) {
    candidates.push(...item.images);
  }
  if (item?.image_path) candidates.push(item.image_path);
  if (item?.image_url) candidates.push(item.image_url);
  if (item?.image) candidates.push(item.image);

  const urls = candidates
    .map(resolveSingleImageUrl)
    .filter(Boolean);

  return Array.from(new Set(urls));
}

function resolveImageSrc(item) {
  return resolveImageList(item)[0] || '';
}

function resolveProductStock(item) {
  const variants = Array.isArray(item?.variants)
    ? item.variants
    : Array.isArray(item?.product_variants)
      ? item.product_variants
      : [];

  if (variants.length > 0) {
    return variants.reduce((sum, v) => sum + Number(v?.stock ?? v?.stok ?? 0), 0);
  }
  return Number(item?.stock ?? item?.stok ?? 0);
}

export default function ProductsPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id, variantId } = useParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [productDetail, setProductDetail] = useState(null);
  const [variants, setVariants] = useState([]);
  const [variantPagination, setVariantPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });
  const [variantSearch, setVariantSearch] = useState('');
  const [variantPage, setVariantPage] = useState(1);
  const [variantDetail, setVariantDetail] = useState(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('draft');
  const [isFeatured, setIsFeatured] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [currentImage, setCurrentImage] = useState('');

  const [variantSku, setVariantSku] = useState('');
  const [variantName, setVariantName] = useState('');
  const [variantPrice, setVariantPrice] = useState('');
  const [variantStock, setVariantStock] = useState('0');
  const [variantActive, setVariantActive] = useState(true);
  const [variantImageFile, setVariantImageFile] = useState(null);
  const [variantCurrentImage, setVariantCurrentImage] = useState('');
  const [variantProductId, setVariantProductId] = useState(id || '');

  const loadCategoriesList = useCallback(async () => {
    try {
      const list = await getCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch {
      setCategories([]);
    }
  }, []);

  const loadProductsList = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getProducts({
        page,
        per_page: 10,
        search: search.trim(),
        status: statusFilter,
      });
      setProducts(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError?.(err.message || 'Ürünler yüklenemedi.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, setError]);

  const loadProductDetail = useCallback(async (productId) => {
    try {
      setLoading(true);
      setError?.('');
      const data = await getProduct(productId);
      const item = data?.product || data;
      setProductDetail(item);
      setName(item?.name ?? item?.isim ?? '');
      setSlug(item?.slug ?? '');
      setDescription(item?.description ?? item?.aciklama ?? '');
      setPrice(item?.price ?? item?.fiyat ?? '');
      setDiscountPrice(item?.discount_price ?? item?.indirimli_fiyat ?? '');
      setStock(resolveProductStock(item));
      setCategoryId(item?.category_id ?? item?.category?.id ?? '');
      setStatus(item?.status ?? (item?.is_active ? 'active' : 'draft'));
      setIsFeatured(Boolean(item?.is_featured));
      setCurrentImage(resolveImageSrc(item));
    } catch (err) {
      setError?.(err.message || 'Ürün detayı yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [setError]);

  const loadVariantsList = useCallback(async (productId) => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getProductVariants(productId, {
        page: variantPage,
        per_page: 10,
        search: variantSearch.trim(),
      });
      setVariants(res.items || []);
      setVariantPagination(res.pagination);
    } catch (err) {
      setError?.(err.message || 'Varyantlar yüklenemedi.');
      setVariants([]);
    } finally {
      setLoading(false);
    }
  }, [variantPage, variantSearch, setError]);

  const loadVariantDetail = useCallback(async (targetVariantId) => {
    try {
      setLoading(true);
      setError?.('');
      const item = await getVariant(targetVariantId);
      setVariantDetail(item);
      setVariantProductId(item?.product_id ?? '');
      setVariantSku(item?.sku ?? '');
      setVariantName(item?.name ?? '');
      setVariantPrice(item?.price ?? '');
      setVariantStock(item?.stock ?? 0);
      setVariantActive(Boolean(item?.is_active));
      setVariantCurrentImage(resolveImageSrc(item));
    } catch (err) {
      setError?.(err.message || 'Varyant detayı yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    loadCategoriesList();
  }, [loadCategoriesList]);

  useEffect(() => {
    if (mode === 'create') {
      setIsFeatured(false);
    } else if (mode === 'list') {
      loadProductsList();
    } else if ((mode === 'edit' || mode === 'view') && id) {
      loadProductDetail(id);
    } else if (mode === 'variants-list' && id) {
      loadProductDetail(id);
      loadVariantsList(id);
    } else if (mode === 'variants-create' && id) {
      setVariantProductId(id);
    } else if ((mode === 'variants-edit' || mode === 'variants-view') && variantId) {
      loadVariantDetail(variantId);
    }
  }, [
    mode,
    id,
    variantId,
    loadProductsList,
    loadProductDetail,
    loadVariantsList,
    loadVariantDetail,
  ]);

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (!name.trim() || price === '' || stock === '') {
      setError?.('Ürün adı, fiyat ve stok zorunludur.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        price: Number(price),
        stock: Number(stock),
        status,
        is_active: status === 'active',
        is_featured: Boolean(isFeatured),
      };
      if (slug.trim()) payload.slug = slug.trim();
      if (description.trim()) payload.description = description.trim();
      if (discountPrice !== '') payload.discount_price = Number(discountPrice);
      if (categoryId) payload.category_id = Number(categoryId);
      if (imageFile) payload.image = imageFile;

      if (mode === 'edit' && id) {
        await updateProduct(id, payload);
        setNotice?.('Ürün güncellendi.');
        navigate(`/products/${id}`);
      } else {
        const created = await createProduct(payload);
        setNotice?.('Yeni ürün oluşturuldu.');
        const nextId = created?.id || created?.product?.id;
        navigate(nextId ? `/products/${nextId}` : '/products');
      }
    } catch (err) {
      setError?.(err.message || 'Ürün kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProductDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }
    try {
      setError?.('');
      setNotice?.('');
      await deleteProduct(targetId);
      setNotice?.('Ürün silindi.');
      if (mode === 'list') {
        await loadProductsList();
      } else {
        navigate('/products');
      }
    } catch (err) {
      setError?.(err.message || 'Ürün silinemedi.');
    }
  };

  const handleVariantSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (!variantSku.trim() || !variantName.trim() || variantStock === '') {
      setError?.('SKU, varyant adı ve stok zorunludur.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        sku: variantSku.trim(),
        name: variantName.trim(),
        stock: Number(variantStock),
        is_active: Boolean(variantActive),
      };
      if (variantPrice !== '') payload.price = Number(variantPrice);
      if (variantImageFile) payload.image = variantImageFile;

      if (mode === 'variants-edit' && variantId) {
        await updateProductVariant(variantId, payload);
        setNotice?.('Varyant güncellendi.');
        navigate(variantProductId ? `/products/${variantProductId}/variants` : '/products');
      } else {
        await createProductVariant(id, payload);
        setNotice?.('Varyant eklendi.');
        navigate(`/products/${id}/variants`);
      }
    } catch (err) {
      setError?.(err.message || 'Varyant kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVariantDelete = async (targetVariantId) => {
    try {
      setError?.('');
      setNotice?.('');
      await deleteProductVariant(targetVariantId);
      setNotice?.('Varyant silindi.');
      if (mode === 'variants-list' && id) {
        await loadVariantsList(id);
      } else if (variantProductId) {
        navigate(`/products/${variantProductId}/variants`);
      } else {
        navigate('/products');
      }
    } catch (err) {
      setError?.(err.message || 'Varyant silinemedi.');
    }
  };

  if (mode === 'create' || mode === 'edit') {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Ürün Düzenle #${id}` : 'Yeni Ürün Oluştur'}
            </h1>
            <p className="page-subtitle">
              Dosya yükleme, vitrin seçimi ve durum (taslak / aktif / pasif) yönetimi.
            </p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to="/products">
              Listeye Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          {loading && mode === 'edit' ? (
            <p className="status-message">Ürün bilgileri yükleniyor...</p>
          ) : (
            <form onSubmit={handleProductSubmit} className="form-grid">
              <div className="form-row-inline">
                <input
                  type="text"
                  placeholder="Ürün adı"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-grow-wide"
                  required
                />
                <input
                  type="text"
                  placeholder="Slug (opsiyonel)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="flex-grow-select"
                />
              </div>

              <div className="form-row-inline">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Fiyat (TL)"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="flex-grow-input"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="İndirimli fiyat"
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  className="flex-grow-input"
                />
                <input
                  type="number"
                  placeholder="Stok"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="flex-grow-input"
                  required
                />
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="flex-grow-select"
                >
                  <option value="">Kategori seç</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name ?? cat.isim ?? `Kategori #${cat.id}`}
                    </option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="flex-grow-select"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="item-meta">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />{' '}
                Ana sayfa carousel'inde öne çıkar (Vitrin)
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />

              {currentImage && (
                <div className="item-meta">
                  Mevcut görsel:{' '}
                  <a href={currentImage} target="_blank" rel="noreferrer">
                    {currentImage}
                  </a>
                </div>
              )}

              <textarea
                placeholder="Ürün açıklaması"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="item-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <Link className="btn-secondary" to="/products">
                  İptal
                </Link>
              </div>
            </form>
          )}
        </section>
      </div>
    );
  }

  if (mode === 'view') {
    const detailImages = resolveImageList(productDetail);
    const detailStock = resolveProductStock(productDetail);

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">{productDetail?.name || `Ürün #${id}`}</h1>
            <p className="page-subtitle">Ürün detay görünümü</p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to={`/products/${id}/edit`}>
              Düzenle
            </Link>
            <Link className="btn-secondary" to={`/products/${id}/variants`}>
              Varyantlar
            </Link>
            <Link className="btn-secondary" to="/products">
              Listeye Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          {loading ? (
            <p className="status-message">Yükleniyor...</p>
          ) : !productDetail ? (
            <p className="empty-message">Ürün bulunamadı.</p>
          ) : (
            <div className="list-stack">
              <div><strong>Fiyat:</strong> {productDetail.price} TL</div>
              <div><strong>İndirimli Fiyat:</strong> {productDetail.discount_price ?? '-'}</div>
              <div><strong>Stok:</strong> {detailStock}</div>
              <div><strong>Durum:</strong> {productDetail.status || (productDetail.is_active ? 'active' : 'draft')}</div>
              <div><strong>Vitrin (Carousel):</strong> {productDetail.is_featured ? 'Evet' : 'Hayır'}</div>
              <div><strong>Açıklama:</strong> {productDetail.description || '-'}</div>

              {detailImages.length > 0 && (
                <div className="form-row-inline" style={{ flexWrap: 'wrap', gap: 12 }}>
                  {detailImages.map((src, idx) => (
                    <img
                      key={`${src}-${idx}`}
                      src={src}
                      alt={`${productDetail.name} ${idx + 1}`}
                      style={{ maxWidth: 260, borderRadius: 8 }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (mode === 'variants-create' || mode === 'variants-edit') {
    const backTarget = mode === 'variants-edit'
      ? (variantProductId ? `/products/${variantProductId}/variants` : '/products')
      : `/products/${id}/variants`;

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'variants-edit' ? `Varyant Düzenle #${variantId}` : `Yeni Varyant (Ürün #${id})`}
            </h1>
            <p className="page-subtitle">SKU, fiyat, stok, aktiflik ve görsel dosyası</p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to={backTarget}>
              Varyantlara Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          <form onSubmit={handleVariantSubmit} className="form-grid">
            <div className="form-row-inline">
              <input
                type="text"
                placeholder="SKU"
                value={variantSku}
                onChange={(e) => setVariantSku(e.target.value)}
                required
              />
              <input
                type="text"
                placeholder="Varyant adı (örn: Siyah - 256GB)"
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                className="flex-grow-wide"
                required
              />
              <input
                type="number"
                step="0.01"
                placeholder="Fiyat (opsiyonel)"
                value={variantPrice}
                onChange={(e) => setVariantPrice(e.target.value)}
              />
              <input
                type="number"
                placeholder="Stok"
                value={variantStock}
                onChange={(e) => setVariantStock(e.target.value)}
                required
              />
            </div>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setVariantImageFile(e.target.files?.[0] || null)}
            />

            {variantCurrentImage && (
              <div className="item-meta">
                Mevcut görsel:{' '}
                <a href={variantCurrentImage} target="_blank" rel="noreferrer">
                  {variantCurrentImage}
                </a>
              </div>
            )}

            <label className="item-meta">
              <input
                type="checkbox"
                checked={variantActive}
                onChange={(e) => setVariantActive(e.target.checked)}
              />{' '}
              Varyant aktif
            </label>

            <div className="item-actions">
              <button type="submit" disabled={submitting}>
                {submitting ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
              <Link className="btn-secondary" to={backTarget}>
                İptal
              </Link>
            </div>
          </form>
        </section>
      </div>
    );
  }

  if (mode === 'variants-view') {
    const variantImg = resolveImageSrc(variantDetail);

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">{variantDetail?.name || `Varyant #${variantId}`}</h1>
            <p className="page-subtitle">SKU: {variantDetail?.sku || '-'}</p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to={`/variants/${variantId}/edit`}>
              Düzenle
            </Link>
            {variantDetail?.product_id && (
              <Link className="btn-secondary" to={`/products/${variantDetail.product_id}/variants`}>
                Varyant Listesi
              </Link>
            )}
          </div>
        </div>

        <section className="card-panel">
          {loading ? (
            <p className="status-message">Yükleniyor...</p>
          ) : !variantDetail ? (
            <p className="empty-message">Varyant bulunamadı.</p>
          ) : (
            <div className="list-stack">
              <div><strong>Fiyat:</strong> {variantDetail.price ?? 'Ana ürün fiyatı'}</div>
              <div><strong>Stok:</strong> {variantDetail.stock ?? 0}</div>
              <div><strong>Durum:</strong> {variantDetail.is_active ? 'Aktif' : 'Pasif'}</div>
              {variantImg && (
                <img
                  src={variantImg}
                  alt={variantDetail.name}
                  style={{ maxWidth: 220, borderRadius: 8 }}
                />
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (mode === 'variants-list') {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              Varyantlar — {productDetail?.name || `Ürün #${id}`}
            </h1>
            <p className="page-subtitle">
              Toplam {variantPagination.total} varyant
            </p>
          </div>
          <div className="item-actions">
            <Link className="btn-primary" to={`/products/${id}/variants/create`}>
              Yeni Varyant Ekle
            </Link>
            <Link className="btn-secondary" to={`/products/${id}`}>
              Ürün Detayı
            </Link>
            <Link className="btn-secondary" to="/products">
              Ürünler
            </Link>
          </div>
        </div>

        <section className="card-panel">
          <div className="form-row-inline" style={{ marginBottom: 16 }}>
            <input
              type="text"
              placeholder="SKU veya varyant adı ara..."
              value={variantSearch}
              onChange={(e) => {
                setVariantPage(1);
                setVariantSearch(e.target.value);
              }}
              className="flex-grow-wide"
            />
          </div>

          {loading ? (
            <p className="status-message">Varyantlar yükleniyor...</p>
          ) : variants.length === 0 ? (
            <p className="empty-message">Varyant bulunamadı.</p>
          ) : (
            <div className="list-stack">
              {variants.map((variant) => (
                <div key={variant.id} className="list-item">
                  <div>
                    <strong>{variant.name}</strong>
                    <div className="item-meta">
                      SKU: {variant.sku} • Stok: {variant.stock ?? 0}
                      {variant.price !== null && variant.price !== undefined ? ` • ${variant.price} TL` : ''}
                      {' • '}
                      {variant.is_active ? 'Aktif' : 'Pasif'}
                    </div>
                  </div>
                  <div className="item-actions">
                    <Link className="btn-secondary" to={`/variants/${variant.id}`}>
                      Görüntüle
                    </Link>
                    <Link className="btn-secondary" to={`/variants/${variant.id}/edit`}>
                      Düzenle
                    </Link>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => handleVariantDelete(variant.id)}
                    >
                      Sil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="item-actions" style={{ marginTop: 16 }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={variantPagination.currentPage <= 1}
              onClick={() => setVariantPage((p) => Math.max(1, p - 1))}
            >
              Önceki
            </button>
            <span className="item-meta">
              Sayfa {variantPagination.currentPage} / {variantPagination.lastPage}
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={variantPagination.currentPage >= variantPagination.lastPage}
              onClick={() => setVariantPage((p) => p + 1)}
            >
              Sonraki
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ürün Yönetimi</h1>
          <p className="page-subtitle">
            Toplam {pagination.total} ürün • Sayfalı liste ve arama
          </p>
        </div>
        <div className="item-actions">
          <Link className="btn-primary" to="/products/create">
            Yeni Ürün Ekle
          </Link>
        </div>
      </div>

      <section className="card-panel">
        <div className="form-row-inline" style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Ürün adı veya slug ara..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="flex-grow-wide"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="flex-grow-select"
          >
            <option value="">Tüm durumlar</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="status-message">Ürünler yükleniyor...</p>
        ) : products.length === 0 ? (
          <p className="empty-message">Ürün bulunamadı.</p>
        ) : (
          <div className="list-stack">
            {products.map((product) => {
              const currentPrice = product.price ?? product.fiyat;
              const currentDiscount = product.discount_price ?? product.indirimli_fiyat;
              const currentStock = resolveProductStock(product);
              const currentStatus = product.status || (product.is_active ? 'active' : 'draft');

              return (
                <div key={product.id} className="list-item">
                  <div>
                    <strong>{product.name ?? product.isim}</strong>
                    <div className="item-meta">
                      {currentPrice} TL
                      {currentDiscount !== null && currentDiscount !== undefined && currentDiscount !== ''
                        ? ` • İndirimli: ${currentDiscount} TL`
                        : ''}
                      {' • Stok: '}
                      {currentStock} adet
                      {' • Durum: '}
                      {currentStatus}
                      {product.is_featured ? ' • Vitrin' : ''}
                      {product.slug ? ` • /${product.slug}` : ''}
                    </div>
                  </div>
                  <div className="item-actions">
                    <Link className="btn-secondary" to={`/products/${product.id}`}>
                      Görüntüle
                    </Link>
                    <Link className="btn-secondary" to={`/products/${product.id}/variants`}>
                      Varyantlar
                    </Link>
                    <Link className="btn-secondary" to={`/products/${product.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleProductDelete(product.id)}
                      >
                        Sil
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="item-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn-secondary"
            disabled={pagination.currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Önceki
          </button>
          <span className="item-meta">
            Sayfa {pagination.currentPage} / {pagination.lastPage}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={pagination.currentPage >= pagination.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Sonraki
          </button>
        </div>
      </section>
    </div>
  );
}