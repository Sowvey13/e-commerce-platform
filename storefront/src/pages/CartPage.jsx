import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { previewCoupon } from '../services/api';

const FREE_SHIPPING_THRESHOLD = 1000;
const STANDARD_SHIPPING_FEE = 49.9;
const COUPON_STORAGE_KEY = 'mvp_applied_coupon';

function loadSavedCoupon() {
  try {
    const raw = localStorage.getItem(COUPON_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.code === 'string' && parsed.code.trim()) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function formatTL(value) {
  const num = Number(value);
  const safe = Number.isNaN(num) ? 0 : num;
  return `${safe.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TL`;
}

function extractItemName(item) {
  return (
    item.product?.name ??
    item.product?.isim ??
    item.product_name ??
    item.name ??
    item.isim ??
    `Ürün #${item.product_id ?? item.id ?? ''}`
  );
}

function extractVariantName(item) {
  return item.variant?.name ?? item.variant_name ?? null;
}

function extractItemImage(item) {
  const candidates = [
    ...(Array.isArray(item.product?.images) ? item.product.images : []),
    ...(Array.isArray(item.images) ? item.images : []),
    item.product?.image_url,
    item.product?.gorsel_url,
    item.product?.image,
    item.image_url,
    item.gorsel_url,
    item.image,
  ];

  for (const img of candidates) {
    if (!img) continue;
    if (typeof img === 'string') return img;
    const resolved = img?.url ?? img?.image_url ?? img?.path ?? null;
    if (resolved) return resolved;
  }

  return null;
}

function extractUnitPrice(item) {
  const raw =
    item.unit_price ??
    item.variant?.price ??
    item.product?.discount_price ??
    item.product?.price ??
    item.product?.fiyat ??
    item.price ??
    item.fiyat ??
    0;
  const num = Number(raw);
  return Number.isNaN(num) ? 0 : num;
}

function extractQuantity(item) {
  const raw = item.quantity ?? item.qty ?? item.adet ?? 1;
  const num = Number(raw);
  return Number.isNaN(num) || num < 1 ? 1 : num;
}

function formatAddressOption(address) {
  const title = address.title || address.label || `Adres #${address.id}`;
  const parts = [
    address.city || address.il,
    address.district || address.ilce,
    address.address_line || address.address || address.adres,
  ].filter(Boolean);

  return parts.length > 0 ? `${title} — ${parts.join(' / ')}` : title;
}

function isUserEmailVerified(user) {
  if (!user) return false;
  return Boolean(
    user.email_verified_at ||
      user.is_email_verified ||
      user.is_verified ||
      user.verified_at ||
      user.email_verified
  );
}

export default function CartPage({
  cartItems = [],
  cartCount = 0,
  user,
  addresses = [],
  checkoutLoading = false,
  onQuantityChange,
  onRemoveItem,
  onClearCart,
  onCheckout,
}) {
  const navigate = useNavigate();
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(() => loadSavedCoupon());
  const [couponInput, setCouponInput] = useState(() => loadSavedCoupon()?.code ?? '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      return;
    }
  }, [appliedCoupon]);

  useEffect(() => {
    if (!Array.isArray(addresses) || addresses.length === 0) {
      setSelectedAddressId('');
      return;
    }

    const exists = addresses.some(
      (addr) => String(addr.id) === String(selectedAddressId)
    );
    if (!exists) {
      const defaultAddr = addresses.find((a) => a.is_default) || addresses[0];
      setSelectedAddressId(String(defaultAddr.id));
    }
  }, [addresses, selectedAddressId]);

  const subtotal = cartItems.reduce((sum, item) => {
    return sum + extractUnitPrice(item) * extractQuantity(item);
  }, 0);

  useEffect(() => {
    if (!appliedCoupon || cartItems.length === 0 || subtotal <= 0) return;

    let cancelled = false;
    (async () => {
      try {
        const preview = await previewCoupon(appliedCoupon.code, subtotal);
        if (cancelled) return;
        setAppliedCoupon({
          code: preview.code ?? appliedCoupon.code,
          discount_amount: Number(preview.discount_amount ?? 0),
          type: preview.type ?? appliedCoupon.type ?? null,
          value: preview.value ?? appliedCoupon.value ?? null,
        });
        setCouponError('');
      } catch {
        if (cancelled) return;
        setAppliedCoupon(null);
        setCouponInput('');
        setCouponError('Sepet değiştiği için kuponu yeniden uygulayın.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [subtotal, cartItems.length, appliedCoupon?.code]);

  const discountAmount = appliedCoupon
    ? Math.min(subtotal, Number(appliedCoupon.discount_amount ?? 0))
    : 0;

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee =
    cartItems.length === 0
      ? 0
      : discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;

  const grandTotal = discountedSubtotal + shippingFee;
  const emailVerified = isUserEmailVerified(user);
  const hasAddresses = Array.isArray(addresses) && addresses.length > 0;

  const verifyUrl = '/verify-email?redirect=/cart';
  const addressUrl = '/addresses?redirect=/cart';

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const trimmed = couponInput.trim();
    if (!trimmed) return;

    try {
      setCouponLoading(true);
      setCouponError('');
      const preview = await previewCoupon(trimmed, subtotal);
      setAppliedCoupon({
        code: preview.code ?? trimmed.toUpperCase(),
        discount_amount: Number(preview.discount_amount ?? 0),
        type: preview.type ?? null,
        value: preview.value ?? null,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Kupon kodu uygulanamadı.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleClearAll = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
    onClearCart?.();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login?redirect=/cart', { state: { from: '/cart' } });
      return;
    }
    if (!emailVerified) {
      navigate(verifyUrl, { state: { from: '/cart' } });
      return;
    }
    if (!hasAddresses) {
      navigate(addressUrl, { state: { from: '/cart' } });
      return;
    }
    if (!selectedAddressId) return;

    const payload = {
      address_id: Number(selectedAddressId),
    };

    if (appliedCoupon?.code) {
      payload.coupon_code = appliedCoupon.code;
    }

    const ok = await onCheckout?.(payload);

    if (ok) {
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError('');
      navigate('/orders');
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Sepetim ({cartCount})</h1>
          <p className="page-subtitle">
            Ürün adetlerini yönet, kupon uygula, teslimat adresi seç ve siparişini oluştur.
          </p>
        </div>

        <div className="page-header-actions">
          <Link to={addressUrl} className="btn-secondary nav-link">
            Adreslerim
          </Link>
          <Link to="/" className="btn-secondary nav-link">
            Ürünlere Dön
          </Link>
        </div>
      </div>

      <section className="card-panel">
        <div className="section-header-row">
          <h2 className="section-title">
            Sepetteki Ürünler ({cartItems.length})
          </h2>

          {cartItems.length > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={handleClearAll}
            >
              Sepeti Temizle
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <p className="empty-state">Sepetiniz şu anda boş.</p>
        ) : (
          <>
            <div className="stack-list">
              {cartItems.map((item, idx) => {
                const name = extractItemName(item);
                const variantName = extractVariantName(item);
                const imageUrl = extractItemImage(item);
                const unitPrice = extractUnitPrice(item);
                const quantity = extractQuantity(item);
                const lineTotal = unitPrice * quantity;

                return (
                  <div
                    key={item.id ?? item.cart_item_id ?? `${item.product_id ?? 'row'}-${idx}`}
                    className="list-item-card"
                  >
                    <div className="list-item-info">
                      <div className="cart-item-main">
                        {imageUrl && (
                          <img
                            src={imageUrl}
                            alt={name}
                            className="cart-item-thumb"
                          />
                        )}

                        <div className="form-stack">
                          <strong>
                            {name}
                            {variantName ? ` (${variantName})` : ''}
                          </strong>
                          <span className="item-meta">
                            {formatTL(unitPrice)} / adet
                          </span>
                          <span className="item-meta">
                            Satır Toplamı: <strong>{formatTL(lineTotal)}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="qty-controls">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onQuantityChange?.(item, quantity - 1)}
                      >
                        -
                      </button>

                      <span className="qty-value">{quantity}</span>

                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => onQuantityChange?.(item, quantity + 1)}
                      >
                        +
                      </button>

                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onRemoveItem?.(item)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="summary-box">
              <form onSubmit={handleApplyCoupon} className="form-row-inline">
                <input
                  type="text"
                  placeholder="Kupon kodu (örn: INDIRIM10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  disabled={Boolean(appliedCoupon) || couponLoading}
                />

                {!appliedCoupon ? (
                  <button
                    type="submit"
                    className="btn-secondary"
                    disabled={couponLoading || !couponInput.trim()}
                  >
                    {couponLoading ? 'Kontrol Ediliyor...' : 'Kupon Uygula'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={handleRemoveCoupon}
                  >
                    Kuponu Kaldır ({appliedCoupon.code})
                  </button>
                )}
              </form>

              {couponError && <p className="error-text">{couponError}</p>}

              <div className="summary-row">
                <span>Ara Toplam:</span>
                <strong>{formatTL(subtotal)}</strong>
              </div>

              {discountAmount > 0 && (
                <div className="summary-row">
                  <span>Kupon İndirimi ({appliedCoupon.code}):</span>
                  <strong>-{formatTL(discountAmount)}</strong>
                </div>
              )}

              <div className="summary-row">
                <span>
                  Kargo Ücreti ({FREE_SHIPPING_THRESHOLD} TL üzeri ücretsiz):
                </span>
                <strong>
                  {shippingFee === 0
                    ? 'Ücretsiz (0,00 TL)'
                    : formatTL(shippingFee)}
                </strong>
              </div>

              <div className="summary-row summary-total">
                <span>Genel Toplam:</span>
                <strong>{formatTL(grandTotal)}</strong>
              </div>
            </div>
          </>
        )}
      </section>

      {cartItems.length > 0 && (
        <section className="card-panel">
          <h2 className="section-title">
            Checkout — Adres Seçimi & Sipariş
          </h2>
          <p className="item-meta">
            Sipariş oluşturulduktan sonra Siparişlerim ekranından ödeme veya iptal işlemi yapabilirsin.
          </p>

          {!user ? (
            <div className="form-row-inline">
              <span className="item-meta">
                Siparişini oluşturmak için hesabına giriş yapabilirsin.
              </span>
              <Link
                to="/login?redirect=/cart"
                state={{ from: '/cart' }}
                className="nav-link active"
              >
                Giriş Yap
              </Link>
            </div>
          ) : !emailVerified ? (
            <div className="form-row-inline">
              <span className="item-meta">
                E-posta adresin henüz doğrulanmadı. Sipariş oluşturmak için e-postanı doğrula; sonrasında sepetine döneceksin.
              </span>
              <Link
                to={verifyUrl}
                state={{ from: '/cart' }}
                className="nav-link active"
              >
                E-postayı Doğrula
              </Link>
            </div>
          ) : !hasAddresses ? (
            <div className="form-row-inline">
              <span className="item-meta">
                Kayıtlı teslimat adresin bulunmuyor. Adres ekledikten sonra sepetine döneceksin.
              </span>
              <Link
                to={addressUrl}
                state={{ from: '/cart' }}
                className="nav-link active"
              >
                Adres Ekle
              </Link>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="form-stack">
              <div className="form-field">
                <label htmlFor="checkout-address">Teslimat Adresi Seç</label>
                <select
                  id="checkout-address"
                  value={selectedAddressId}
                  onChange={(e) => setSelectedAddressId(e.target.value)}
                >
                  {addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {formatAddressOption(addr)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="full-width-btn"
                disabled={checkoutLoading || !selectedAddressId}
              >
                {checkoutLoading
                  ? 'Sipariş Oluşturuluyor...'
                  : `Siparişi Oluştur (${formatTL(grandTotal)})`}
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
}