import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createProductReview,
  deleteProductReview,
  getProductById,
  getProductReviews,
  updateProduct,
} from '../services/api';

const PRESET_IMAGES = [
  '/images/telefon.jpg',
  '/images/kulaklik.jpg',
  '/images/kitap.jpg',
];

function extractImages(product) {
  if (!product) return [];
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images
      .map((img) =>
        typeof img === 'string'
          ? img
          : img?.url ?? img?.image_url ?? img?.path ?? null
      )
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

function extractReviewsPayload(reviewsData) {
  if (Array.isArray(reviewsData)) {
    return {
      items: reviewsData,
      summary: null,
    };
  }

  const root =
    reviewsData && typeof reviewsData === 'object'
      ? reviewsData.data &&
        typeof reviewsData.data === 'object' &&
        !Array.isArray(reviewsData.data)
        ? reviewsData.data
        : reviewsData
      : {};

  const rawItems = Array.isArray(root.items)
    ? root.items
    : Array.isArray(root.data)
      ? root.data
      : Array.isArray(reviewsData?.data)
        ? reviewsData.data
        : [];

  const summary =
    root.summary && typeof root.summary === 'object' ? root.summary : null;

  return {
    items: rawItems,
    summary,
  };
}

function extractReviewRating(review) {
  const val = Number(review?.rating ?? review?.puan ?? 0);
  return Number.isNaN(val) ? 0 : val;
}

export default function ProductDetailPage({
  user,
  favorites = [],
  onAddToCart,
  onToggleFavorite,
  onProductUpdated,
}) {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewSummary, setReviewSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageSaving, setImageSaving] = useState(false);
  const [imageNotice, setImageNotice] = useState('');
  const [imageError, setImageError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');

  const isAdmin = user?.role === 'admin';

  const reloadReviews = async (productId) => {
    const raw = await getProductReviews(productId).catch(() => null);
    const parsed = extractReviewsPayload(raw);
    setReviews(parsed.items);
    setReviewSummary(parsed.summary);
    return parsed;
  };

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      try {
        setLoading(true);
        setError('');
        setSelectedImageIndex(0);
        setSelectedVariantId('');
        setQuantity(1);
        setImageNotice('');
        setImageError('');
        setReviewError('');
        setReviewNotice('');

        const [productData, reviewsRaw] = await Promise.all([
          getProductById(id),
          getProductReviews(id).catch(() => null),
        ]);

        if (!active) return;

        setProduct(productData);
        const parsedReviews = extractReviewsPayload(reviewsRaw);
        setReviews(parsedReviews.items);
        setReviewSummary(parsedReviews.summary);

        const variants = extractVariants(productData);
        if (variants.length > 0) {
          const defaultVariant =
            variants.find((v) => v.is_default || v.default) || variants[0];
          setSelectedVariantId(String(defaultVariant.id));
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Ürün detayı yüklenemedi.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (id) {
      loadDetail();
    }

    return () => {
      active = false;
    };
  }, [id]);

  const variants = extractVariants(product);
  const activeVariant =
    variants.find((v) => String(v.id) === String(selectedVariantId)) || null;

  const images = extractImages(product);
  const hasImages = images.length > 0;
  const activeImage = hasImages ? images[selectedImageIndex] || images[0] : null;

  const title = product?.name ?? product?.isim ?? `Ürün #${id}`;
  const description = product?.description ?? product?.aciklama ?? '';
  const categoryName =
    product?.category?.name ??
    product?.category?.isim ??
    product?.category_name ??
    null;

  const basePrice = Number(
    activeVariant?.price ?? product?.price ?? product?.fiyat ?? 0
  );
  const rawDiscount =
    activeVariant?.discount_price ??
    product?.discount_price ??
    product?.indirimli_fiyat ??
    null;
  const discountPrice =
    rawDiscount !== null && rawDiscount !== '' && Number(rawDiscount) > 0
      ? Number(rawDiscount)
      : null;
  const hasDiscount = discountPrice !== null && discountPrice < basePrice;
  const displayPrice = hasDiscount ? discountPrice : basePrice;

  const totalProductStock =
    variants.length > 0
      ? variants.reduce((sum, v) => sum + Number(v.stock ?? v.stok ?? 0), 0)
      : Number(product?.stock ?? product?.stok ?? 0);

  const stock = activeVariant
    ? Number(activeVariant.stock ?? activeVariant.stok ?? 0)
    : totalProductStock;

  useEffect(() => {
    if (stock <= 0) {
      setQuantity(1);
      return;
    }
    setQuantity((prev) => Math.min(Math.max(1, Number(prev) || 1), stock));
  }, [stock]);

  const isFavorite = favorites.some(
    (fav) => String(fav.product_id ?? fav.product?.id ?? fav.id) === String(id)
  );

  const userReview = user
    ? reviews.find(
        (rev) =>
          String(rev.user_id ?? rev.user?.id ?? '') === String(user.id ?? '')
      ) || null
    : null;

  const hasUserReview = Boolean(userReview);

  useEffect(() => {
    if (!userReview) return;
    const existingRating = extractReviewRating(userReview);
    if (existingRating >= 1 && existingRating <= 5) {
      setRating(existingRating);
    }
    setComment(userReview.comment ?? userReview.yorum ?? '');
  }, [userReview]);

  const validRatings = reviews
    .map(extractReviewRating)
    .filter((r) => r >= 1 && r <= 5);

  const computedAverage =
    reviewSummary?.average_rating !== undefined &&
    reviewSummary?.average_rating !== null
      ? Number(reviewSummary.average_rating) || 0
      : validRatings.length > 0
        ? validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length
        : Number(product?.average_rating ?? product?.rating_avg ?? 0) || 0;

  const totalReviewCount =
    reviewSummary?.reviews_count !== undefined &&
    reviewSummary?.reviews_count !== null
      ? Number(reviewSummary.reviews_count) || 0
      : reviews.length > 0
        ? reviews.length
        : Number(product?.reviews_count ?? product?.rating_count ?? 0) || 0;

  const handleDecreaseQty = () => {
    setQuantity((prev) => Math.max(1, Number(prev) - 1));
  };

  const handleIncreaseQty = () => {
    if (stock <= 0) return;
    setQuantity((prev) => Math.min(stock, Number(prev) + 1));
  };

  const handleAddClick = () => {
    if (!product || stock <= 0) return;
    const safeQty = Math.max(1, Math.min(Number(quantity) || 1, stock));
    onAddToCart?.(
      product,
      safeQty,
      activeVariant ? activeVariant.id : null
    );
  };

  const persistImages = async (nextImages, successMessage) => {
    if (!product) return;

    try {
      setImageSaving(true);
      setImageError('');
      setImageNotice('');

      const updated = await updateProduct(product.id ?? id, {
        images: nextImages,
      });

      const mergedProduct = {
        ...product,
        ...(updated && typeof updated === 'object' ? updated : {}),
        images: nextImages,
      };

      setProduct(mergedProduct);
      setSelectedImageIndex(0);
      setImageNotice(successMessage);
      onProductUpdated?.();
    } catch (err) {
      setImageError(err.message || 'Görsel güncellenemedi.');
    } finally {
      setImageSaving(false);
    }
  };

  const handleQuickAddImage = async (path) => {
    if (!path || imageSaving) return;
    const nextImages = [...images, path];
    await persistImages(nextImages, 'Görsel eklendi.');
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewImageUrl(`/images/${file.name}`);
  };

  const handleAddImage = async (e) => {
    e.preventDefault();
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;

    const nextImages = [...images, trimmed];
    await persistImages(nextImages, 'Görsel eklendi.');
    setNewImageUrl('');
  };

  const handleRemoveImage = async (indexToRemove) => {
    const nextImages = images.filter((_, idx) => idx !== indexToRemove);
    await persistImages(nextImages, 'Görsel kaldırıldı.');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;

    try {
      setReviewSubmitting(true);
      setReviewError('');
      setReviewNotice('');

      await createProductReview(id, {
        rating: Number(rating),
        comment: comment.trim(),
      });

      await reloadReviews(id);
      setReviewNotice(
        hasUserReview ? 'Yorum ve puanınız güncellendi.' : 'Yorumunuz kaydedildi.'
      );
    } catch (err) {
      setReviewError(err.message || 'Yorum kaydedilemedi.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!user) return;

    try {
      setReviewSubmitting(true);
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
      setReviewSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">{loading ? 'Ürün Detayı' : title}</h1>
          <div className="form-row-inline">
            {categoryName && (
              <p className="page-subtitle">Kategori: {categoryName}</p>
            )}
            {!loading && totalReviewCount > 0 && (
              <span className="status-badge">
                ★ {computedAverage.toFixed(1)} / 5 ({totalReviewCount} değerlendirme)
              </span>
            )}
          </div>
        </div>

        <div className="page-header-actions">
          <Link to="/cart" className="btn-secondary nav-link">
            Sepete Git
          </Link>
          <Link to="/" className="btn-secondary nav-link">
            Ürünlere Dön
          </Link>
        </div>
      </div>

      {loading && <p className="empty-state">Ürün detayı yükleniyor...</p>}

      {!loading && error && (
        <div className="card-panel">
          <p className="error-text">{error}</p>
        </div>
      )}

      {!loading && !error && product && (
        <>
          <section className="card-panel">
            <div className={hasImages ? 'form-grid-2' : 'form-stack'}>
              {hasImages && (
                <div className="form-stack">
                  {activeImage && (
                    <img
                      src={activeImage}
                      alt={title}
                      className="product-detail-image"
                    />
                  )}

                  {images.length > 1 && (
                    <div className="form-row-inline">
                      {images.map((imgUrl, idx) => (
                        <button
                          key={imgUrl + idx}
                          type="button"
                          className={
                            idx === selectedImageIndex ? '' : 'btn-secondary'
                          }
                          onClick={() => setSelectedImageIndex(idx)}
                        >
                          Görsel {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="form-stack">
                <div className="product-price-row">
                  <span className="product-price">
                    {displayPrice.toFixed(2)} TL
                  </span>
                  {hasDiscount && (
                    <span className="product-old-price">
                      {basePrice.toFixed(2)} TL
                    </span>
                  )}
                </div>

                <div className="product-stock">
                  {activeVariant
                    ? `${activeVariant.name ?? activeVariant.title} Stok: ${stock} adet • Total Stok: ${totalProductStock} adet`
                    : `Total Stok: ${stock} adet`}
                </div>

                {description && (
                  <p className="empty-state">{description}</p>
                )}

                {variants.length > 0 && (
                  <div className="form-field">
                    <label htmlFor="product-variant">Varyant Seç</label>
                    <select
                      id="product-variant"
                      value={selectedVariantId}
                      onChange={(e) => setSelectedVariantId(e.target.value)}
                    >
                      {variants.map((variant) => {
                        const vName =
                          variant.name ??
                          variant.title ??
                          `Varyant #${variant.id}`;
                        const vStock = Number(
                          variant.stock ?? variant.stok ?? 0
                        );
                        return (
                          <option key={variant.id} value={variant.id}>
                            {vName} ({vStock} adet)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {stock > 0 && (
                  <div className="form-field">
                    <label>Adet</label>
                    <div className="qty-controls">
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={quantity <= 1}
                        onClick={handleDecreaseQty}
                      >
                        -
                      </button>

                      <span className="qty-value">{quantity}</span>

                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={quantity >= stock}
                        onClick={handleIncreaseQty}
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div className="product-actions">
                  <button
                    type="button"
                    disabled={stock <= 0}
                    onClick={handleAddClick}
                  >
                    {stock > 0 ? 'Sepete Ekle' : 'Tükendi'}
                  </button>

                  {onToggleFavorite && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onToggleFavorite(product.id ?? Number(id))}
                    >
                      {isFavorite ? '♥ Favoride' : '♡ Favoriye Ekle'}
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
                    <button
                      key={preset}
                      type="button"
                      className="btn-secondary"
                      disabled={imageSaving}
                      onClick={() => handleQuickAddImage(preset)}
                    >
                      + {preset.split('/').pop()}
                    </button>
                  ))}

                  <label className="btn-secondary nav-link">
                    Dosya Seç
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFilePick}
                      disabled={imageSaving}
                      hidden
                    />
                  </label>
                </div>
              </div>

              <form onSubmit={handleAddImage} className="form-row-inline">
                <input
                  type="text"
                  placeholder="Görsel URL veya yol gir (örn: /images/urun.jpg)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  disabled={imageSaving}
                />
                <button
                  type="submit"
                  disabled={imageSaving || !newImageUrl.trim()}
                >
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

                        <button
                          type="button"
                          className="btn-danger"
                          disabled={imageSaving}
                          onClick={() => handleRemoveImage(idx)}
                        >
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
              <h2 className="section-title">
                Değerlendirmeler ve Yorumlar ({totalReviewCount})
              </h2>
              {totalReviewCount > 0 && (
                <span className="status-badge">
                  Ortalama: ★ {computedAverage.toFixed(1)} / 5
                </span>
              )}
            </div>

            {reviewNotice && <div className="notice-banner">{reviewNotice}</div>}
            {reviewError && <p className="error-text">{reviewError}</p>}

            {user ? (
              <form onSubmit={handleReviewSubmit} className="form-stack">
                <div className="form-field">
                  <label htmlFor="review-rating">Puan (1 - 5)</label>
                  <select
                    id="review-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    <option value="5">5 - Çok İyi</option>
                    <option value="4">4 - İyi</option>
                    <option value="3">3 - Orta</option>
                    <option value="2">2 - Zayıf</option>
                    <option value="1">1 - Kötü</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="review-comment">Yorumunuz</label>
                  <textarea
                    id="review-comment"
                    placeholder="Ürün hakkındaki düşüncelerini paylaş..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row-inline">
                  <button type="submit" disabled={reviewSubmitting}>
                    {reviewSubmitting
                      ? 'Gönderiliyor...'
                      : hasUserReview
                        ? 'Yorumu Güncelle'
                        : 'Yorumu Kaydet'}
                  </button>

                  {hasUserReview && (
                    <button
                      type="button"
                      className="btn-danger"
                      disabled={reviewSubmitting}
                      onClick={handleDeleteMyReview}
                    >
                      Yorumumu Sil
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <p className="item-meta">
                Yorum yazmak için{' '}
                <Link to="/login" className="btn-link-inline">
                  giriş yapmalısın
                </Link>
                .
              </p>
            )}

            <div className="summary-box">
              {reviews.length === 0 ? (
                <p className="empty-state">Bu ürün için henüz yorum yapılmamış.</p>
              ) : (
                <div className="stack-list">
                  {reviews.map((rev, idx) => {
                    const author =
                      rev.user?.name ?? rev.author_name ?? 'Kullanıcı';
                    const score = rev.rating ?? rev.puan ?? '-';
                    const text = rev.comment ?? rev.yorum ?? '';

                    return (
                      <div key={rev.id ?? idx} className="list-item-card">
                        <div className="list-item-info">
                          <div className="form-row-inline">
                            <strong>{author}</strong>
                            <span className="status-badge">★ {score} / 5</span>
                          </div>
                          {text && <p className="empty-state">{text}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}