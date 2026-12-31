import { Link } from 'react-router-dom';

function resolveOrderStatus(order) {
  const status = String(order?.status ?? order?.order_status ?? 'pending').toLowerCase();
  const paymentStatus = String(order?.payment_status ?? '').toLowerCase();

  if (paymentStatus === 'paid' && status === 'pending') {
    return 'paid';
  }

  return status || 'pending';
}

function getStatusMeta(status) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'paid') {
    return {
      label: 'Ödendi • paid',
      className: 'status-badge paid',
    };
  }

  if (normalized === 'processing') {
    return {
      label: 'Hazırlanıyor • processing',
      className: 'status-badge',
    };
  }

  if (normalized === 'shipped') {
    return {
      label: 'Kargolandı • shipped',
      className: 'status-badge',
    };
  }

  if (normalized === 'delivered') {
    return {
      label: 'Teslim Edildi • delivered',
      className: 'status-badge paid',
    };
  }

  if (normalized === 'cancelled' || normalized === 'canceled') {
    return {
      label: 'İptal Edildi • cancelled',
      className: 'status-badge cancelled',
    };
  }

  return {
    label: 'Beklemede • pending',
    className: 'status-badge',
  };
}

function formatDate(rawDate) {
  if (!rawDate) return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return parsed.toLocaleString('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function canPayOrder(order) {
  const status = resolveOrderStatus(order);
  const paymentStatus = String(order?.payment_status ?? '').toLowerCase();

  if (paymentStatus === 'paid' || paymentStatus === 'refunded') {
    return false;
  }

  return status === 'pending' || status === 'unpaid';
}

function extractOrderItemImage(item) {
  const product = item?.product ?? null;
  const candidates = [
    ...(Array.isArray(product?.images) ? product.images : []),
    ...(Array.isArray(item?.images) ? item.images : []),
    product?.image_url,
    product?.gorsel_url,
    product?.image,
    item?.image_url,
    item?.gorsel_url,
    item?.image,
  ];

  for (const img of candidates) {
    if (!img) continue;
    if (typeof img === 'string') return img;
    const resolved = img?.url ?? img?.image_url ?? img?.path ?? null;
    if (resolved) return resolved;
  }

  return null;
}

export default function OrdersPage({
  user,
  orders = [],
  ordersLoading = false,
  payingOrderId,
  onPayOrder,
  onCancelOrder,
}) {
  if (!user) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">Siparişlerim</h1>
            <p className="page-subtitle">
              Siparişlerini görüntülemek ve ödemelerini tamamlamak için giriş yapmalısın.
            </p>
          </div>
          <Link to="/login" className="nav-link active">
            Giriş Yap
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Siparişlerim</h1>
          <p className="page-subtitle">
            Oluşturduğun siparişleri, maliyet kırılımını ve ödeme/iptal aksiyonlarını buradan takip et.
          </p>
        </div>
        <Link to="/products" className="btn-secondary nav-link">
          Alışverişe Dön
        </Link>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Sipariş Geçmişi ({orders.length})</h2>

        {ordersLoading ? (
          <p className="empty-state">Siparişler yükleniyor...</p>
        ) : orders.length === 0 ? (
          <p className="empty-state">Henüz bir siparişin bulunmuyor.</p>
        ) : (
          <div className="stack-list">
            {orders.map((order) => {
              const orderId = order.id;
              const status = resolveOrderStatus(order);
              const statusMeta = getStatusMeta(status);
              const subtotalAmount =
                order.subtotal_amount ?? order.ara_toplam ?? null;
              const totalAmount =
                order.total_price ?? order.total_amount ?? order.total ?? null;
              const shippingFee =
                order.shipping_fee ?? order.kargo_ucreti ?? null;
              const discountAmount =
                order.discount_amount ?? order.indirim_tutari ?? null;
              const couponCode = order.coupon_code ?? null;
              const items = Array.isArray(order.items)
                ? order.items
                : Array.isArray(order.order_items)
                  ? order.order_items
                  : [];

              return (
                <div key={orderId} className="list-item-card">
                  <div className="list-item-info">
                    <div className="form-row-inline">
                      <strong>Sipariş #{orderId}</strong>
                      <span className={statusMeta.className}>
                        {statusMeta.label}
                      </span>
                      {order.created_at && (
                        <span className="item-meta">
                          {formatDate(order.created_at)}
                        </span>
                      )}
                    </div>

                    <div className="summary-box">
                      {items.map((item, idx) => {
                        const name =
                          item.product_name ??
                          item.urun_adi ??
                          item.name ??
                          `Ürün #${item.product_id ?? idx + 1}`;
                        const variant =
                          item.variant_name ?? item.varyant_adi ?? null;
                        const qty = item.quantity ?? item.adet ?? 1;
                        const unitPrice = item.unit_price ?? item.birim_fiyat;
                        const lineTotal =
                          item.line_total ??
                          (unitPrice !== undefined
                            ? Number(unitPrice) * Number(qty)
                            : null);
                        const itemImage = extractOrderItemImage(item);

                        return (
                          <div key={item.id ?? idx} className="summary-row">
                            <div className="cart-item-main">
                              {itemImage && (
                                <img
                                  src={itemImage}
                                  alt={name}
                                  className="cart-item-thumb"
                                />
                              )}
                              <span>
                                {name}
                                {variant ? ` (${variant})` : ''} × {qty}
                              </span>
                            </div>

                            {lineTotal !== null && lineTotal !== undefined && (
                              <span className="item-meta">
                                {Number(lineTotal).toFixed(2)} TL
                              </span>
                            )}
                          </div>
                        );
                      })}

                      {subtotalAmount !== null && subtotalAmount !== undefined && (
                        <div className="summary-row">
                          <span>Ara Toplam:</span>
                          <span>{Number(subtotalAmount).toFixed(2)} TL</span>
                        </div>
                      )}

                      {discountAmount !== null &&
                        discountAmount !== undefined &&
                        Number(discountAmount) > 0 && (
                          <div className="summary-row">
                            <span>
                              İndirim
                              {couponCode ? ` (${couponCode})` : ''}:
                            </span>
                            <strong>
                              -{Number(discountAmount).toFixed(2)} TL
                            </strong>
                          </div>
                        )}

                      {shippingFee !== null && shippingFee !== undefined && (
                        <div className="summary-row">
                          <span>Kargo Ücreti:</span>
                          <strong>
                            {Number(shippingFee) === 0
                              ? 'Ücretsiz (0.00 TL)'
                              : `${Number(shippingFee).toFixed(2)} TL`}
                          </strong>
                        </div>
                      )}

                      {totalAmount !== null && totalAmount !== undefined && (
                        <div className="summary-row summary-total">
                          <span>Genel Toplam:</span>
                          <strong>{Number(totalAmount).toFixed(2)} TL</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {canPayOrder(order) && (
                    <div className="qty-controls">
                      <button
                        type="button"
                        disabled={payingOrderId === orderId}
                        onClick={() => onPayOrder?.(orderId)}
                      >
                        {payingOrderId === orderId
                          ? 'İşleniyor...'
                          : 'Fake Ödeme Yap'}
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={payingOrderId === orderId}
                        onClick={() => onCancelOrder?.(orderId)}
                      >
                        Siparişi İptal Et
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}