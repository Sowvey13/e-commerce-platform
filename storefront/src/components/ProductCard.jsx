import { useNavigate } from 'react-router-dom';

const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080'
).replace(/\/+$/, '');

const STAFF_ROLES = ['admin', 'editor'];

function isStaffUser(user) {
  return STAFF_ROLES.includes(String(user?.role ?? '').trim().toLowerCase());
}

function formatPrice(value) {
  const numeric = Number(value ?? 0);
  if (Number.isNaN(numeric)) return '0,00 TL';
  return `${numeric.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TL`;
}

function resolveProductImage(product) {
  const rawList = Array.isArray(product?.images) ? product.images : [];
  const first = rawList[0] ?? product?.image_url ?? product?.image ?? null;
  if (!first || typeof first !== 'string') return null;

  const trimmed = first.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/storage/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

function resolveProductStock(product) {
  const variants = Array.isArray(product?.variants)
    ? product.variants
    : Array.isArray(product?.product_variants)
      ? product.product_variants
      : [];

  const variantStocks = variants
    .map((v) => v?.stock ?? v?.stok)
    .filter((v) => v !== null && v !== undefined && v !== '');

  if (variantStocks.length > 0) {
    return variantStocks.reduce((sum, v) => sum + Number(v || 0), 0);
  }

  const rawStock = product?.stock ?? product?.stok;
  if (rawStock !== null && rawStock !== undefined && rawStock !== '') {
    return Number(rawStock || 0);
  }

  return null;
}

export default function ProductCard({
  product,
  user = null,
  isFavorite = false,
  onAddToCart,
  onToggleFavorite,
}) {
  const navigate = useNavigate();
  const detailPath = `/products/${product.id}`;
  const canViewStock = isStaffUser(user);
  const name = product?.name ?? product?.isim ?? 'Ürün';
  const price = product?.price ?? product?.fiyat ?? 0;
  const discountPrice =
    product?.discount_price ?? product?.indirimli_fiyat ?? null;
  const hasDiscount =
    discountPrice !== null &&
    discountPrice !== undefined &&
    Number(discountPrice) > 0 &&
    Number(discountPrice) < Number(price);

  const stock = resolveProductStock(product);
  const outOfStock =
    typeof product?.in_stock === 'boolean'
      ? !product.in_stock
      : stock !== null && stock <= 0;
  const imageUrl = resolveProductImage(product);

  const handleCardClick = (e) => {
    if (e.target.closest('button, a, input, select, textarea')) return;
    navigate(detailPath);
  };

  const handleCardKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('button, a, input, select, textarea')) return;
      e.preventDefault();
      navigate(detailPath);
    }
  };

  return (
    <article
      className={`product-card ${outOfStock ? 'out-of-stock' : ''}`}
      role="link"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
    >
      {outOfStock && <div className="stock-out-line">STOKTA YOK</div>}

      <div className="product-media">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="product-image"
            loading="lazy"
          />
        ) : (
          <div className="product-image product-image-placeholder" />
        )}

        {onToggleFavorite && (
          <button
            type="button"
            className={`product-fav-btn ${isFavorite ? 'is-favorite' : ''}`}
            aria-label={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            aria-pressed={isFavorite}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                fill={isFavorite ? '#ef4444' : 'none'}
                stroke="#ef4444"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>

      <div>
        <h3 className="product-title">{name}</h3>

        <div className="product-price-row">
          <span className="product-price">
            {formatPrice(hasDiscount ? discountPrice : price)}
          </span>
          {hasDiscount && (
            <span className="product-old-price">{formatPrice(price)}</span>
          )}
        </div>

        {canViewStock && stock !== null && (
          <div className="product-stock">Total Stok: {stock} adet</div>
        )}
      </div>

      <div className="product-actions">
        <button
          type="button"
          disabled={outOfStock}
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart?.(product, 1);
          }}
        >
          Sepete Ekle
        </button>
      </div>
    </article>
  );
}