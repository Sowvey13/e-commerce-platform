import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCart, removeCartItem } from '../services/api';

function resolveItemKey(item, index) {
  const productId =
    item?.productId ??
    item?.product_id ??
    item?.product?.id ??
    item?.variant?.product_id ??
    '';
  const variantId =
    item?.variantId ??
    item?.product_variant_id ??
    item?.variant?.id ??
    'default';
  const rowId = item?.id ?? item?.cart_item_id ?? item?.item_id ?? '';
  const base = `${productId}:${variantId}:${rowId}`;
  return base !== ':default:' ? `${base}-${index}` : `cart-item-${index}`;
}

function resolveItemTarget(item) {
  const productId =
    item?.productId ??
    item?.product_id ??
    item?.product?.id ??
    item?.variant?.product_id ??
    null;

  const variantId =
    item?.variantId ??
    item?.product_variant_id ??
    item?.variant?.id ??
    null;

  return { productId, variantId };
}

function resolveItemName(item) {
  return (
    item?.name ??
    item?.isim ??
    item?.product?.name ??
    item?.product?.isim ??
    item?.product_name ??
    'Ürün'
  );
}

function resolveItemVariant(item) {
  return item?.variant_name ?? item?.variant?.name ?? item?.variant_title ?? '';
}

function resolveItemPrice(item) {
  return Number(
    item?.price ??
      item?.fiyat ??
      item?.unit_price ??
      item?.variant?.price ??
      item?.product?.discount_price ??
      item?.product?.price ??
      item?.product?.fiyat ??
      0
  );
}

function resolveItemImage(item) {
  const candidates = [
    ...(Array.isArray(item?.product?.images) ? item.product.images : []),
    ...(Array.isArray(item?.images) ? item.images : []),
    item?.image,
    item?.image_url,
    item?.gorsel_url,
    item?.product?.image_url,
    item?.product?.gorsel_url,
    item?.product?.image,
  ];

  for (const img of candidates) {
    if (!img) continue;
    if (typeof img === 'string') return img;
    const resolved = img?.url ?? img?.image_url ?? img?.path ?? null;
    if (resolved) return resolved;
  }

  return '';
}

export default function CartModal({
  open,
  onClose,
  cartItems = [],
  cartCount = 0,
  isAuthenticated = false,
  onQuantityChange,
  onRemoveItem,
  onClearCart,
  onCartUpdated,
}) {
  const navigate = useNavigate();
  const [removingKey, setRemovingKey] = useState('');
  const [clearing, setClearing] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = cartItems.reduce((sum, item) => {
    const qty = Number(item?.quantity ?? item?.qty ?? item?.adet ?? 1);
    return sum + resolveItemPrice(item) * (Number.isNaN(qty) || qty < 1 ? 1 : qty);
  }, 0);

  const handleDirectRemove = async (item, rowKey) => {
    setModalError('');
    setRemovingKey(rowKey);

    try {
      const target = resolveItemTarget(item);
      if (target.productId === null || target.productId === undefined || target.productId === '') {
        if (typeof onRemoveItem === 'function') {
          await onRemoveItem(item);
          return;
        }
        throw new Error('Silinecek ürün kimliği bulunamadı.');
      }

      const updatedCart = await removeCartItem(target);
      const freshCart = Array.isArray(updatedCart?.items)
        ? updatedCart
        : await getCart().catch(() => ({ items: [], subtotal: 0 }));

      if (typeof onCartUpdated === 'function') {
        onCartUpdated(freshCart, 'Ürün sepetten silindi.');
      } else {
        await onRemoveItem?.(item);
      }
    } catch (err) {
      setModalError(err?.message || 'Ürün sepetten silinemedi.');
    } finally {
      setRemovingKey('');
    }
  };

  const handleDirectClear = async () => {
    if (clearing || cartItems.length === 0) return;

    setModalError('');
    setClearing(true);

    try {
      const targets = cartItems
        .map(resolveItemTarget)
        .filter((t) => t.productId !== null && t.productId !== undefined && t.productId !== '');

      if (targets.length === 0) {
        if (typeof onClearCart === 'function') {
          await onClearCart();
        }
        return;
      }

      for (const target of targets) {
        await removeCartItem(target);
      }

      const freshCart = await getCart().catch(() => ({ items: [], subtotal: 0 }));

      if (typeof onCartUpdated === 'function') {
        onCartUpdated(freshCart, 'Sepet temizlendi.');
      } else if (typeof onClearCart === 'function') {
        await onClearCart();
      }
    } catch (err) {
      setModalError(err?.message || 'Sepet temizlenemedi.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      <div
        className="cart-modal-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="cart-modal-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Sepetim"
      >
        <div className="cart-modal-head">
          <div>
            <h2 className="section-title cart-modal-title">Sepetim ({cartCount})</h2>
            <p className="item-meta">Hızlı adet ve ürün yönetimi</p>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Sepeti kapat"
          >
            ✕
          </button>
        </div>

        <div className="cart-modal-body">
          {modalError && (
            <div className="notice-banner" role="alert">
              {modalError}
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="card-panel">
              <p className="empty-state">Sepetiniz şu anda boş.</p>
            </div>
          ) : (
            <div className="stack-list">
              {cartItems.map((item, index) => {
                const rawQty = Number(item?.quantity ?? item?.qty ?? item?.adet ?? 1);
                const qty = Number.isNaN(rawQty) || rawQty < 1 ? 1 : rawQty;
                const price = resolveItemPrice(item);
                const image = resolveItemImage(item);
                const variantLabel = resolveItemVariant(item);
                const rowKey = resolveItemKey(item, index);
                const isBusy = clearing || removingKey === rowKey;

                return (
                  <div key={rowKey} className="list-item-card">
                    <div className="cart-item-main">
                      {image && (
                        <img
                          src={image}
                          alt={resolveItemName(item)}
                          className="cart-item-thumb"
                        />
                      )}
                      <div className="list-item-info">
                        <strong>{resolveItemName(item)}</strong>
                        {variantLabel && (
                          <span className="item-meta">Varyant: {variantLabel}</span>
                        )}
                        <span className="item-meta">
                          {(price * qty).toLocaleString('tr-TR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{' '}
                          TL
                        </span>
                      </div>
                    </div>

                    <div className="qty-controls">
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={isBusy}
                        onClick={() => onQuantityChange?.(item, qty - 1)}
                        aria-label="Adeti azalt"
                      >
                        -
                      </button>
                      <span className="qty-value">{qty}</span>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={isBusy}
                        onClick={() => onQuantityChange?.(item, qty + 1)}
                        aria-label="Adeti artır"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={isBusy}
                        onClick={() => handleDirectRemove(item, rowKey)}
                      >
                        {removingKey === rowKey ? '...' : 'Sil'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="cart-modal-foot">
          <div className="summary-box">
            <div className="summary-row summary-total">
              <span>Ara Toplam</span>
              <span>
                {subtotal.toLocaleString('tr-TR', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                TL
              </span>
            </div>
          </div>

          {!isAuthenticated && cartItems.length > 0 && (
            <div className="notice-banner cart-modal-auth-note">
              <span>
                Misafir sepetiniz korunur. Siparişi tamamlamak için giriş yapın.
              </span>
              <Link
                to="/login?redirect=/cart"
                state={{ from: '/cart' }}
                className="btn-link-inline"
                onClick={onClose}
              >
                Giriş Yap
              </Link>
            </div>
          )}

          <div className="cart-modal-actions">
            {cartItems.length > 0 && (
              <button
                type="button"
                className="btn-secondary"
                disabled={clearing}
                onClick={handleDirectClear}
              >
                {clearing ? 'Temizleniyor...' : 'Temizle'}
              </button>
            )}

            <button
              type="button"
              className="cart-badge cart-modal-checkout-link"
              disabled={clearing}
              onClick={() => {
                onClose?.();
                navigate('/cart');
              }}
            >
              Sepete Git
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}