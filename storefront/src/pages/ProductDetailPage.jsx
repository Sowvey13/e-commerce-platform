import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createProductReview,
  deleteProductReview,
  getProductById,
  getProductReviews,
  getProducts,
  getStorefrontSections,
  updateProduct,
} from '../services/api';

const PRESET_IMAGES = ['/images/telefon.jpg', '/images/kulaklik.jpg', '/images/kitap.jpg'];
const STAFF_ROLES = ['admin', 'editor'];
const RELATED_EXCLUDED_KEY = 'admin_related_excluded_ids';
const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080').replace(/\/+$/, '');

const getRole = (user) => String(user?.role ?? '').trim().toLowerCase();
const isStaffUser = (user) => STAFF_ROLES.includes(getRole(user));
const toNumber = (val, fallback = 0) => (Number.isFinite(Number(val)) ? Number(val) : fallback);

function loadExcludedRelatedIds() {
  try {
    const raw = localStorage.getItem(RELATED_EXCLUDED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function extractApiExcludedIds(sections) {
  if (!Array.isArray(sections)) return null;
  if (sections.length === 0) return new Set(['*']);

  const related = sections.find(
    (s) => String(s?.section_key ?? s?.key ?? '') === 'product_detail_related'
  );
  if (!related) return new Set(['*']);
  if (related.is_active === false) return new Set(['*']);

  const rawList =
    related.excluded_product_ids ??
    related.settings?.excluded_product_ids ??
    [];
  return new Set(Array.isArray(rawList) ? rawList.map(String) : []);
}

function formatTL(value) {
  const num = toNumber(value, 0);
  return `${num.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TL`;
}

function resolveImageUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('/storage/')) return `${API_ORIGIN}${trimmed}`;
  return trimmed;
}

function extractImages(product) {
  if (!product) return [];
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images
      .map((img) => (typeof img === 'string' ? img : img?.url ?? img?.image_url ?? img?.path ?? null))
      .filter(Boolean);
  }
  const single = product.image_url ?? product.gorsel_url ?? product.image ?? null;
  return single ? [single] : [];
}

function extractVariants(product) {
  if (!product) return [];
  if (Array.isArray(product.variants)) return product.variants;
  if (Array.isArray(product.product_variants)) return product.product_variants;
  return [];
}

function extractReviewsPayload(raw) {
  if (Array.isArray(raw)) return { items: raw, summary: null };
  const root =
    raw && typeof raw === 'object'
      ? raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
        ? raw.data
        : raw
      : {};
  const items = Array.isArray(root.items)
    ? root.items
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
  const summary = root.summary && typeof root.summary === 'object' ? root.summary : null;
  return { items, summary };
}

function HeartSvg({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        fill={filled ? '#ef4444' : 'none'}
        stroke="#ef4444"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ProductDetailPage({
  user,
  products = [],
  favorites = [],
  onAddToCart,
  onToggleFavorite,
  onProductUpdated,
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [fallbackProducts, setFallbackProducts] = useState([]);
  const [excludedIds, setExcludedIds] = useState(() => loadExcludedRelatedIds());
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [imageIndex, setImageIndex] = useState(0);
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [buyingNow, setBuyingNow] = useState(false);

  const [relatedOffset, setRelatedOffset] = useState(0);
  const [visibleCount, setVisibleCount] = useState(3);
  const relatedTrackRef = useRef(null);
  const [stepPx, setStepPx] = useState(0);

  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageSaving, setImageSaving] = useState(false);
  const [imageNotice, setImageNotice] = useState('');
  const [imageError, setImageError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewError, setReviewError] = useState('');

  const isAdmin = getRole(user) === 'admin';
  const canViewStock = isStaffUser(user);

  const reloadReviews = async (productId) => {
    const parsed = extractReviewsPayload(await getProductReviews(productId).catch(() => null));
    setReviews(parsed.items);
    setReviewSummary(parsed.summary);
  };

  useEffect(() => {
    let active = true;
    const syncExcluded = async () => {
      const sections = await getStorefrontSections();
      if (!active) return;
      const apiExcluded = extractApiExcludedIds(sections);
      setExcludedIds(apiExcluded ?? new Set(['*']));
    };

    syncExcluded();
    window.addEventListener('storage', syncExcluded);
    window.addEventListener('focus', syncExcluded);
    return () => {
      active = false;
      window.removeEventListener('storage', syncExcluded);
      window.removeEventListener('focus', syncExcluded);
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        setImageIndex(0);
        setVariantId('');
        setQuantity(1);
        setRelatedOffset(0);
        setImageNotice('');
        setImageError('');
        setReviewNotice('');
        setReviewError('');

        const [productData, reviewsRaw] = await Promise.all([
          getProductById(id),
          getProductReviews(id).catch(() => null),
        ]);
        if (!active) return;

        setProduct(productData);
        const parsed = extractReviewsPayload(reviewsRaw);
        setReviews(parsed.items);
        setReviewSummary(parsed.summary);

        const variants = extractVariants(productData);
        if (variants.length > 0) {
          const def = variants.find((v) => v.is_default || v.default) || variants[0];
          setVariantId(String(def.id));
        }
      } catch (err) {
        if (active) setError(err.message || 'Ürün detayı yüklenemedi.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (Array.isArray(products) && products.length > 1) return;
    let active = true;
    (async () => {
      try {
        const res = await getProducts({ page: 1 });
        if (!active) return;
        setFallbackProducts(Array.isArray(res?.items) ? res.items : []);
      } catch {
        return;
      }
    })();
    return () => {
      active = false;
    };
  }, [products]);

  useEffect(() => {
    const syncViewport = () => {
      if (window.innerWidth <= 640) setVisibleCount(1);
      else if (window.innerWidth <= 920) setVisibleCount(2);
      else setVisibleCount(3);
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const catalogSource = Array.isArray(products) && products.length > 1 ? products : fallbackProducts;
  const activeProductId = String(product?.id ?? id);

  const otherProducts = useMemo(() => {
    if (excludedIds.has('*')) return [];
    const seen = new Set();
    return (catalogSource || []).filter((item) => {
      const itemId = String(item?.id ?? item?.slug ?? '');
      if (!itemId || itemId === activeProductId || excludedIds.has(itemId) || seen.has(itemId)) {
        return false;
      }
      seen.add(itemId);
      return true;
    });
  }, [catalogSource, activeProductId, excludedIds]);

  const maxRelatedOffset = Math.max(0, otherProducts.length - visibleCount);

  useEffect(() => {
    setRelatedOffset((prev) => Math.min(prev, maxRelatedOffset));
  }, [maxRelatedOffset]);

  useEffect(() => {
    const measure = () => {
      const track = relatedTrackRef.current;
      if (!track || !track.firstElementChild) return;
      const cardRect = track.firstElementChild.getBoundingClientRect();
      const styles = window.getComputedStyle(track);
      const gap = parseFloat(styles.columnGap || styles.gap || '16') || 16;
      setStepPx(cardRect.width + gap);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [otherProducts.length, visibleCount, loading]);

  const variants = extractVariants(product);
  const activeVariant = variants.find((v) => String(v.id) === String(variantId)) || null;
  const images = extractImages(product);
  const safeImageIndex = images.length ? Math.min(Math.max(0, imageIndex), images.length - 1) : 0;
  const activeImage = resolveImageUrl(images[safeImageIndex] ?? null);

  const title = product?.name ?? product?.isim ?? `Ürün #${id}`;
  const description = product?.description ?? product?.aciklama ?? '';
  const categoryName = product?.category?.name ?? product?.category?.isim ?? product?.category_name ?? null;

  const basePrice = toNumber(activeVariant?.price ?? product?.price ?? product?.fiyat);
  const rawDiscount = activeVariant?.discount_price ?? product?.discount_price ?? product?.indirimli_fiyat;
  const discountPrice = rawDiscount !== null && rawDiscount !== '' && toNumber(rawDiscount) > 0 ? toNumber(rawDiscount) : null;
  const displayPrice = discountPrice !== null && discountPrice < basePrice ? discountPrice : basePrice;

  const totalProductStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + toNumber(v.stock ?? v.stok), 0)
      : toNumber(product?.stock ?? product?.stok);

  const variantStockRaw = activeVariant?.stock ?? activeVariant?.stok;
  const hasVariantStock = variantStockRaw !== null && variantStockRaw !== undefined;
  const stock = hasVariantStock ? toNumber(variantStockRaw) : totalProductStock;

  const isInStock = activeVariant
    ? typeof activeVariant.in_stock === 'boolean'
      ? activeVariant.in_stock
      : hasVariantStock
        ? stock > 0
        : totalProductStock > 0
    : typeof product?.in_stock === 'boolean'
      ? product.in_stock
      : totalProductStock > 0;

  const maxQty = canViewStock && stock > 0 ? stock : 99;

  useEffect(() => {
    setQuantity((prev) => (isInStock ? Math.min(Math.max(1, toNumber(prev, 1)), maxQty) : 1));
  }, [isInStock, maxQty]);

  const isFavorite = favorites.some(
    (fav) => String(fav.product_id ?? fav.product?.id ?? fav.id) === String(id)
  );

  const userReview = user
    ? reviews.find((rev) => String(rev.user_id ?? rev.user?.id ?? '') === String(user.id ?? '')) || null
    : null;

  useEffect(() => {
    if (!userReview) return;
    const score = toNumber(userReview.rating ?? userReview.puan);
    if (score >= 1 && score <= 5) setRating(score);
    setComment(userReview.comment ?? userReview.yorum ?? '');
  }, [userReview]);

  const ratings = reviews.map((r) => toNumber(r?.rating ?? r?.puan)).filter((n) => n >= 1 && n <= 5);
  const averageRating =
    reviewSummary?.average_rating ??
    (ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : toNumber(product?.average_rating ?? product?.rating_avg));
  const reviewCount =
    reviewSummary?.reviews_count ?? (reviews.length || toNumber(product?.reviews_count ?? product?.rating_count));

  const persistImages = async (nextImages, noticeText) => {
    if (!product) return;
    try {
      setImageSaving(true);
      setImageError('');
      setImageNotice('');
      const updated = await updateProduct(product.id ?? id, { images: nextImages });
      setProduct({ ...product, ...(updated && typeof updated === 'object' ? updated : {}), images: nextImages });
      setImageIndex(0);
      setImageNotice(noticeText);
      onProductUpdated?.();
    } catch (err) {
      setImageError(err.message || 'Görsel güncellenemedi.');
    } finally {
      setImageSaving(false);
    }
  };

  const handleBuyNow = async () => {
    if (!isInStock || buyingNow) return;
    try {
      setBuyingNow(true);
      await onAddToCart?.(
        product,
        Math.max(1, Math.min(quantity, maxQty)),
        activeVariant?.id ?? null
      );
      navigate('/cart');
    } finally {
      setBuyingNow(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    try {
      setReviewBusy(true);
      setReviewError('');
      setReviewNotice('');
      await createProductReview(id, { rating: Number(rating), comment: comment.trim() });
      await reloadReviews(id);
      setReviewNotice(userReview ? 'Yorum ve puanınız güncellendi.' : 'Yorumunuz kaydedildi.');
    } catch (err) {
      setReviewError(err.message || 'Yorum kaydedilemedi.');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!user) return;
    try {
      setReviewBusy(true);
      setReviewError('');
      setReviewNotice('');
      await deleteProductReview(id);
      await reloadReviews(id);
      setComment('');
      setRating(5);
      setReviewNotice('Yorumunuz silindi.');
    } catch (err) {
      setReviewError(err.message || 'Yorum silinemedi.');
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">{loading ? 'Ürün Detayı' : title}</h1>
          <div className="form-row-inline">
            {categoryName && <p className="page-subtitle">Kategori: {categoryName}</p>}
            {!loading && reviewCount > 0 && (
              <span className="status-badge">
                ★ {Number(averageRating).toFixed(1)} / 5 ({reviewCount} değerlendirme)
              </span>
            )}
          </div>
        </div>
        <div className="page-header-actions">
          <Link to="/cart" className="btn-secondary nav-link">Sepete Git</Link>
          <Link to="/products" className="btn-secondary nav-link">Ürünlere Dön</Link>
        </div>
      </div>

      {loading && <p className="empty-state">Ürün detayı yükleniyor...</p>}
      {!loading && error && (
        <div className="card-panel"><p className="error-text">{error}</p></div>
      )}

      {!loading && !error && product && (
        <>
          <section className="card-panel">
            <div className={images.length ? 'form-grid-2' : 'form-stack'}>
              {images.length > 0 && (
                <div className="detail-gallery">
                  <div className="detail-media">
                    {activeImage && <img src={activeImage} alt={title} className="product-detail-image" />}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="detail-arrow detail-arrow-prev"
                          aria-label="Önceki görsel"
                          onClick={() => setImageIndex((i) => (i - 1 + images.length) % images.length)}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          className="detail-arrow detail-arrow-next"
                          aria-label="Sonraki görsel"
                          onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                        >
                          ›
                        </button>
                      </>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div className="detail-thumbs" role="tablist" aria-label="Ürün görselleri">
                      {images.map((imgUrl, idx) => (
                        <button
                          key={imgUrl + idx}
                          type="button"
                          role="tab"
                          aria-selected={idx === safeImageIndex}
                          aria-label={`Görsel ${idx + 1}`}
                          className={`detail-thumb-btn ${idx === safeImageIndex ? 'is-active' : ''}`}
                          onClick={() => setImageIndex(idx)}
                        >
                          <img src={resolveImageUrl(imgUrl)} alt={`${title} ${idx + 1}`} className="detail-thumb-img" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="form-stack">
                <div className="product-price-row">
                  <span className="product-price">{formatTL(displayPrice)}</span>
                  {discountPrice !== null && discountPrice < basePrice && (
                    <span className="product-old-price">{formatTL(basePrice)}</span>
                  )}
                </div>

                {canViewStock && (
                  <div className="product-stock">
                    {activeVariant
                      ? `${activeVariant.name ?? activeVariant.title} Stok: ${stock} adet • Total Stok: ${totalProductStock} adet`
                      : `Total Stok: ${totalProductStock} adet`}
                  </div>
                )}

                {description && <p className="empty-state">{description}</p>}

                {variants.length > 0 && (
                  <div className="form-field">
                    <div className="variant-selector-head">
                      <span className="variant-selector-label">Varyant Seç</span>
                      {activeVariant && (
                        <span className="item-meta">
                          {activeVariant.name ?? activeVariant.title}
                        </span>
                      )}
                    </div>
                    <div className="variant-pill-list" role="radiogroup" aria-label="Varyant seçimi">
                      {variants.map((variant) => {
                        const vName = variant.name ?? variant.title ?? `Varyant #${variant.id}`;
                        const vStock = variant.stock ?? variant.stok;
                        const showCount = canViewStock && vStock !== null && vStock !== undefined;
                        const isSelected = String(variant.id) === String(variantId);
                        const vOutOfStock =
                          typeof variant.in_stock === 'boolean'
                            ? !variant.in_stock
                            : vStock !== null && vStock !== undefined
                              ? toNumber(vStock) <= 0
                              : false;

                        return (
                          <button
                            key={variant.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            className={`variant-pill ${isSelected ? 'is-selected' : ''} ${vOutOfStock ? 'is-out' : ''}`}
                            onClick={() => setVariantId(String(variant.id))}
                          >
                            <span>{vName}</span>
                            {showCount && (
                              <span className="variant-pill-meta">{toNumber(vStock)} adet</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isInStock && (
                  <div className="form-field">
                    <label>Adet</label>
                    <div className="qty-controls">
                      <button type="button" className="btn-secondary" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
                      <span className="qty-value">{quantity}</span>
                      <button type="button" className="btn-secondary" disabled={canViewStock && stock > 0 && quantity >= stock} onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}>+</button>
                    </div>
                  </div>
                )}

                <div className="product-actions">
                  <button
                    type="button"
                    disabled={!isInStock || buyingNow}
                    onClick={() => onAddToCart?.(product, Math.max(1, Math.min(quantity, maxQty)), activeVariant?.id ?? null)}
                  >
                    {isInStock ? 'Sepete Ekle' : 'Tükendi'}
                  </button>
                  {isInStock && (
                    <button
                      type="button"
                      className="btn-secondary btn-buy-now"
                      disabled={buyingNow}
                      onClick={handleBuyNow}
                    >
                      {buyingNow ? 'Yönlendiriliyor...' : 'Hemen Al'}
                    </button>
                  )}
                  {onToggleFavorite && (
                    <button
                      type="button"
                      className={`btn-secondary detail-fav-btn ${isFavorite ? 'is-favorite' : ''}`}
                      onClick={() => onToggleFavorite(product.id ?? Number(id))}
                    >
                      <HeartSvg filled={isFavorite} />
                      {isFavorite ? 'Favoride' : 'Favoriye Ekle'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {isAdmin && (
            <section className="card-panel">
              <h2 className="section-title">Görsel Yönetimi (Admin)</h2>
              {imageNotice && <div className="notice-banner">{imageNotice}</div>}
              {imageError && <p className="error-text">{imageError}</p>}

              <div className="form-field">
                <label>Hızlı Görsel Seçici</label>
                <div className="form-row-inline">
                  {PRESET_IMAGES.map((preset) => (
                    <button key={preset} type="button" className="btn-secondary" disabled={imageSaving} onClick={() => persistImages([...images, preset], 'Görsel eklendi.')}>
                      + {preset.split('/').pop()}
                    </button>
                  ))}
                  <label className="btn-secondary nav-link">
                    Dosya Seç
                    <input
                      type="file"
                      accept="image/*"
                      disabled={imageSaving}
                      hidden
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setNewImageUrl(`/images/${file.name}`);
                      }}
                    />
                  </label>
                </div>
              </div>

              <form
                className="form-row-inline"
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newImageUrl.trim();
                  if (!trimmed) return;
                  persistImages([...images, trimmed], 'Görsel eklendi.');
                  setNewImageUrl('');
                }}
              >
                <input
                  type="text"
                  placeholder="Görsel URL veya yol gir (örn: /images/urun.jpg)"
                  value={newImageUrl}
                  disabled={imageSaving}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                />
                <button type="submit" disabled={imageSaving || !newImageUrl.trim()}>
                  {imageSaving ? 'Kaydediliyor...' : 'Görsel Ekle'}
                </button>
              </form>

              <div className="summary-box">
                {images.length === 0 ? (
                  <p className="empty-state">Bu ürüne ait görsel bulunmuyor.</p>
                ) : (
                  <div className="stack-list">
                    {images.map((imgUrl, idx) => (
                      <div key={imgUrl + idx} className="list-item-card">
                        <div className="list-item-info">
                          <strong>Görsel #{idx + 1}</strong>
                          <span className="item-meta">{imgUrl}</span>
                        </div>
                        <button type="button" className="btn-danger" disabled={imageSaving} onClick={() => persistImages(images.filter((_, i) => i !== idx), 'Görsel kaldırıldı.')}>
                          Kaldır
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="card-panel">
            <div className="section-header-row">
              <h2 className="section-title">Değerlendirmeler ve Yorumlar ({reviewCount})</h2>
              {reviewCount > 0 && <span className="status-badge">Ortalama: ★ {Number(averageRating).toFixed(1)} / 5</span>}
            </div>
            {reviewNotice && <div className="notice-banner">{reviewNotice}</div>}
            {reviewError && <p className="error-text">{reviewError}</p>}

            {user ? (
              <form onSubmit={handleReviewSubmit} className="form-stack">
                <div className="form-field">
                  <label htmlFor="review-rating">Puan (1 - 5)</label>
                  <select id="review-rating" value={rating} onChange={(e) => setRating(e.target.value)}>
                    <option value="5">5 - Çok İyi</option>
                    <option value="4">4 - İyi</option>
                    <option value="3">3 - Orta</option>
                    <option value="2">2 - Zayıf</option>
                    <option value="1">1 - Kötü</option>
                  </select>
                </div>
                <div className="form-field">
                  <label htmlFor="review-comment">Yorumunuz</label>
                  <textarea id="review-comment" placeholder="Ürün hakkındaki düşüncelerini paylaş..." value={comment} onChange={(e) => setComment(e.target.value)} required />
                </div>
                <div className="form-row-inline">
                  <button type="submit" disabled={reviewBusy}>
                    {reviewBusy ? 'Gönderiliyor...' : userReview ? 'Yorumu Güncelle' : 'Yorumu Kaydet'}
                  </button>
                  {userReview && (
                    <button type="button" className="btn-danger" disabled={reviewBusy} onClick={handleDeleteReview}>
                      Yorumumu Sil
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <p className="item-meta">
                Yorum bırakmak için <Link to="/login" className="btn-link-inline">giriş yapabilirsin</Link>.
              </p>
            )}

            <div className="summary-box">
              {reviews.length === 0 ? (
                <p className="empty-state">Bu ürün için henüz yorum yapılmamış.</p>
              ) : (
                <div className="stack-list">
                  {reviews.map((rev, idx) => (
                    <div key={rev.id ?? idx} className="list-item-card">
                      <div className="list-item-info">
                        <div className="form-row-inline">
                          <strong>{rev.user?.name ?? rev.author_name ?? 'Kullanıcı'}</strong>
                          <span className="status-badge">★ {rev.rating ?? rev.puan ?? '-'} / 5</span>
                        </div>
                        {(rev.comment ?? rev.yorum) && <p className="empty-state">{rev.comment ?? rev.yorum}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {otherProducts.length > 0 && (
            <section className="card-panel related-slider-section" aria-label="Diğer ürünlere göz at">
              <div className="section-header-row">
                <h2 className="section-title related-slider-title">Diğer Ürünlere Göz At</h2>
                {maxRelatedOffset > 0 && (
                  <div className="related-slider-controls">
                    <button
                      type="button"
                      className="btn-secondary related-arrow-btn"
                      aria-label="Önceki ürünler"
                      disabled={relatedOffset <= 0}
                      onClick={() => setRelatedOffset((prev) => Math.max(0, prev - 1))}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="btn-secondary related-arrow-btn"
                      aria-label="Sonraki ürünler"
                      disabled={relatedOffset >= maxRelatedOffset}
                      onClick={() => setRelatedOffset((prev) => Math.min(maxRelatedOffset, prev + 1))}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>

              <div className="related-slider-viewport">
                <div
                  ref={relatedTrackRef}
                  className="related-slider-track"
                  style={{
                    transform: `translate3d(-${relatedOffset * stepPx}px, 0, 0)`,
                  }}
                >
                  {otherProducts.map((item) => {
                    const itemId = item.id;
                    const itemName = item.name ?? item.isim ?? 'Ürün';
                    const itemPrice = toNumber(item.price ?? item.fiyat);
                    const itemDiscount = toNumber(item.discount_price ?? item.indirimli_fiyat);
                    const hasItemDiscount = itemDiscount > 0 && itemDiscount < itemPrice;
                    const itemImage = resolveImageUrl(extractImages(item)[0] ?? null);
                    const itemStock =
                      typeof item.in_stock === 'boolean'
                        ? item.in_stock
                        : toNumber(item.stock ?? item.stok, 1) > 0;
                    const itemFav = favorites.some(
                      (fav) => String(fav.product_id ?? fav.product?.id ?? fav.id) === String(itemId)
                    );

                    return (
                      <article
                        key={itemId}
                        className="related-mini-card"
                        role="link"
                        tabIndex={0}
                        onClick={() => navigate(`/products/${itemId}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            navigate(`/products/${itemId}`);
                          }
                        }}
                      >
                        <div className="related-mini-media">
                          {itemImage ? (
                            <img src={itemImage} alt={itemName} className="related-mini-img" loading="lazy" />
                          ) : (
                            <div className="related-mini-img" />
                          )}
                          {onToggleFavorite && (
                            <button
                              type="button"
                              className={`product-fav-btn related-mini-fav ${itemFav ? 'is-favorite' : ''}`}
                              aria-label={itemFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                              aria-pressed={itemFav}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(itemId);
                              }}
                            >
                              <HeartSvg filled={itemFav} />
                            </button>
                          )}
                        </div>

                        <div className="related-mini-body">
                          <strong className="related-mini-title">{itemName}</strong>
                          <div className="product-price-row">
                            <span className="related-mini-price">
                              {formatTL(hasItemDiscount ? itemDiscount : itemPrice)}
                            </span>
                            {hasItemDiscount && (
                              <span className="product-old-price">{formatTL(itemPrice)}</span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="related-mini-cart-btn"
                          disabled={!itemStock}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToCart?.(item, 1);
                          }}
                        >
                          {itemStock ? 'Sepete Ekle' : 'Tükendi'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}