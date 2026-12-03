import { Link } from 'react-router-dom';

function extractProductImage(product) {
  if (Array.isArray(product.images) && product.images.length > 0) {
    const first = product.images[0];
    if (typeof first === 'string') return first;
    return first?.url ?? first?.image_url ?? first?.path ?? null;
  }
  return product.image_url ?? product.gorsel_url ?? product.image ?? null;
}

function calculateTotalStock(product) {
  const variants = Array.isArray(product.variants)
    ? product.variants
    : Array.isArray(product.product_variants)
      ? product.product_variants
      : [];

  if (variants.length > 0) {
    return variants.reduce((sum, v) => sum + Number(v.stock ?? v.stok ?? 0), 0);
  }

  return Number(product.stock ?? product.stok ?? 0);
}

export default function ProductCard({
  product,
  isFavorite = false,
  onAddToCart,
  onToggleFavorite,
}) {
  const title = product.name ?? product.isim ?? `Ürün #${product.id}`;
  const basePrice = Number(product.price ?? product.fiyat ?? 0);
  const rawDiscount = product.discount_price ?? product.indirimli_fiyat ?? null;
  const discountPrice =
    rawDiscount !== null && rawDiscount !== '' && Number(rawDiscount) > 0
      ? Number(rawDiscount)
      : null;
  const hasDiscount = discountPrice !== null && discountPrice < basePrice;
  const displayPrice = hasDiscount ? discountPrice : basePrice;

  const stock = calculateTotalStock(product);
  const isOutOfStock = Number.isNaN(stock) || stock <= 0;
  const imageUrl = extractProductImage(product);
  const detailPath = `/products/${product.id}`;

  return (
    <article className={`product-card${isOutOfStock ? ' out-of-stock' : ''}`}>
      {isOutOfStock && (
        <div className="stock-out-line" role="status">
          Stok bulunmuyor
        </div>
      )}

      <div>
        {imageUrl && (
          <Link to={detailPath}>
            <img
              src={imageUrl}
              alt={title}
              className="product-image"
            />
          </Link>
        )}

        <h3 className="product-title">
          <Link to={detailPath}>{title}</Link>
        </h3>

        <div className="product-price-row">
          <span className="product-price">{displayPrice.toFixed(2)} TL</span>
          {hasDiscount && (
            <span className="product-old-price">{basePrice.toFixed(2)} TL</span>
          )}
        </div>

        <div className="product-stock">
          {stock > 0 ? `Total Stok: ${stock} adet` : 'Total Stok: 0 adet (Stokta yok)'}
        </div>
      </div>

      <div className="form-stack">
        <div className="product-actions">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => onAddToCart?.(product)}
          >
            {stock > 0 ? 'Sepete Ekle' : 'Tükendi'}
          </button>

          {onToggleFavorite && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onToggleFavorite(product.id)}
              title={isFavorite ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
            >
              {isFavorite ? '♥' : '♡'}
            </button>
          )}
        </div>

        <Link to={detailPath} className="btn-secondary nav-link full-width-btn">
          Ürünü İncele
        </Link>
      </div>
    </article>
  );
}