import { Link } from 'react-router-dom';

function extractFavoriteProduct(fav) {
  return fav.product ?? fav;
}

function extractProductId(fav) {
  return fav.product_id ?? fav.product?.id ?? fav.id;
}

function extractFavoriteImage(fav, product) {
  const candidates = [
    ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(fav?.images) ? fav.images : []),
    product?.image_url,
    product?.gorsel_url,
    product?.image,
    fav?.image_url,
    fav?.gorsel_url,
    fav?.image,
  ];

  for (const img of candidates) {
    if (!img) continue;
    if (typeof img === 'string') return img;
    const resolved = img?.url ?? img?.image_url ?? img?.path ?? null;
    if (resolved) return resolved;
  }

  return null;
}

export default function FavoritesPage({
  user,
  favorites = [],
  onRemoveFavorite,
  onMoveToCart,
}) {
  if (!user) {
    return (
      <div className="page-shell">
        <div className="card-panel auth-card">
          <h1 className="page-title">Favorilerim</h1>
          <p className="page-subtitle">
            Favori ürünlerini görüntülemek ve sepete taşımak için giriş yapmalısın.
          </p>
          <Link to="/login">
            <button type="button" className="full-width-btn">
              Giriş Yap
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Favorilerim ({favorites.length})</h1>
          <p className="page-subtitle">
            Beğendiğin ürünleri buradan yönetebilir veya doğrudan sepetine taşıyabilirsin.
          </p>
        </div>
        <Link to="/" className="btn-secondary nav-link">
          Ürünlere Dön
        </Link>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Kayıtlı Ürünler ({favorites.length})</h2>

        {favorites.length === 0 ? (
          <p className="empty-state">Henüz favori ürünün bulunmuyor.</p>
        ) : (
          <div className="stack-list">
            {favorites.map((fav, idx) => {
              const productId = extractProductId(fav);
              const product = extractFavoriteProduct(fav);
              const title =
                product.name ?? product.isim ?? `Ürün #${productId ?? idx + 1}`;
              const imageUrl = extractFavoriteImage(fav, product);
              const price = Number(
                product.discount_price ??
                  product.indirimli_fiyat ??
                  product.price ??
                  product.fiyat ??
                  0
              );
              const stock = Number(product.stock ?? product.stok ?? 0);

              return (
                <div key={fav.id ?? productId ?? idx} className="list-item-card">
                  <div className="list-item-info">
                    <div className="cart-item-main">
                      {imageUrl && (
                        <img
                          src={imageUrl}
                          alt={title}
                          className="cart-item-thumb"
                        />
                      )}

                      <div className="form-stack">
                        {productId ? (
                          <Link to={`/products/${productId}`} className="btn-link-inline">
                            <strong>{title}</strong>
                          </Link>
                        ) : (
                          <strong>{title}</strong>
                        )}
                        <span className="item-meta">
                          Fiyat: <strong>{price.toFixed(2)} TL</strong>
                        </span>
                        <span className="item-meta">
                          {stock > 0 ? `Stok: ${stock} adet` : 'Stokta yok'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="qty-controls">
                    {productId && (
                      <Link
                        to={`/products/${productId}`}
                        className="btn-secondary nav-link"
                      >
                        İncele
                      </Link>
                    )}

                    {onMoveToCart && (
                      <button
                        type="button"
                        disabled={stock <= 0}
                        onClick={() => onMoveToCart(productId)}
                      >
                        Sepete Taşı
                      </button>
                    )}

                    {onRemoveFavorite && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onRemoveFavorite(productId)}
                      >
                        Kaldır
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}