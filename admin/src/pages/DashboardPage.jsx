import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '../services/api';

const ORDER_STATUS_LABELS = {
  pending: 'beklemede',
  processing: 'hazırlanıyor',
  paid: 'ödeme alındı',
  shipped: 'kargoda',
  delivered: 'teslim edildi',
  cancelled: 'iptal',
  refunded: 'iade edildi',
};

const EXCLUDED_STATUSES = ['cancelled', 'canceled', 'iptal', 'refunded', 'iade'];
const UNPAID_PAYMENT_STATUSES = ['unpaid', 'pending', 'failed', 'ödenmedi'];
const PAID_PAYMENT_STATUSES = ['paid', 'completed', 'ödendi'];
const PAID_ORDER_STATUSES = ['paid', 'processing', 'shipped', 'delivered'];

function formatCurrency(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`;
}

function resolveCustomerLabel(order) {
  const name = order?.user?.name?.trim();
  const email = order?.user?.email?.trim();
  if (name && email) return `${name} (${email})`;
  if (name) return name;
  if (email) return email;
  return `Kullanıcı #${order?.user_id ?? '-'}`;
}

function formatAddress(order) {
  const addr = order?.address || order?.shipping_address;
  if (!addr) return 'Adres bilgisi yok';
  const parts = [
    addr.title,
    addr.address_line,
    addr.district,
    addr.city,
    addr.postal_code,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Adres bilgisi yok';
}

function formatOrderItems(order) {
  const items = order?.items || order?.order_items || [];
  if (!Array.isArray(items) || items.length === 0) return 'Ürün bilgisi yok';
  return items
    .map(
      (item) =>
        `${item.product_name || item.product?.name || 'Ürün'} × ${item.quantity || 1}`
    )
    .join(', ');
}

function isRevenueEligible(order) {
  const status = String(order?.status || '').trim().toLowerCase();
  const paymentStatus = String(order?.payment_status || '').trim().toLowerCase();

  if (EXCLUDED_STATUSES.includes(status)) return false;
  if (UNPAID_PAYMENT_STATUSES.includes(paymentStatus)) return false;

  return (
    order?.is_paid === true ||
    PAID_PAYMENT_STATUSES.includes(paymentStatus) ||
    PAID_ORDER_STATUSES.includes(status)
  );
}

function getRevenueTone(amount) {
  if (amount <= 0) return 'zero';
  if (amount < 10000) return 'low';
  if (amount < 50000) return 'mid';
  return 'high';
}

function resolvePaymentStatus(order) {
  const statusKey = String(order?.status || '').trim().toLowerCase();
  const paymentKey = String(order?.payment_status || '').trim().toLowerCase();

  if (paymentKey === 'refunded' || paymentKey === 'iade') {
    return { label: 'iade edildi', isPaid: false, tone: 'refunded' };
  }

  if (EXCLUDED_STATUSES.includes(statusKey)) {
    return { label: 'ödenmedi', isPaid: false, tone: 'draft' };
  }

  const paid = isRevenueEligible(order);
  return {
    label: paid ? 'ödendi' : 'ödenmedi',
    isPaid: paid,
    tone: paid ? 'paid' : 'draft',
  };
}

function getStockTierClass(stock) {
  const qty = Number(stock ?? 0);
  if (qty <= 0) return 'stock-critical-zero';
  if (qty <= 5) return 'stock-critical-low';
  if (qty <= 10) return 'stock-critical-warn';
  return '';
}

export default function DashboardPage({ setError }) {
  const [data, setData] = useState({
    metrics: {
      products_total: 0,
      products_active: 0,
      categories_total: 0,
      orders_total: 0,
      orders_pending: 0,
      revenue_total: 0,
      users_total: 0,
      coupons_active: 0,
      banners_active: 0,
      posts_published: 0,
      pages_total: 0,
    },
    recent_orders: [],
    low_stock_products: [],
  });
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getAdminDashboard();
      setData({
        metrics: res?.metrics || {},
        recent_orders: res?.recent_orders || [],
        low_stock_products: res?.low_stock_products || [],
      });
    } catch (err) {
      setError?.(err.message || 'Dashboard verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const {
    metrics,
    recent_orders: recentOrders,
    low_stock_products: lowStockProducts,
  } = data;

  const hasRecentOrders = Array.isArray(recentOrders) && recentOrders.length > 0;
  const computedRevenue = hasRecentOrders
    ? recentOrders
        .filter(isRevenueEligible)
        .reduce((sum, order) => sum + Number(order?.total_amount ?? order?.total ?? 0), 0)
    : Number(metrics?.revenue_total ?? 0);

  const revenueTone = getRevenueTone(computedRevenue);

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Genel Bakış</h1>
          <p className="page-subtitle">
            Mağaza metrikleri, son siparişler ve stok durumu
          </p>
        </div>
      </div>

      {loading ? (
        <section className="card-panel">
          <p className="status-message">Yükleniyor...</p>
        </section>
      ) : (
        <>
          <section className="dashboard-kpi-grid">
            <Link to="/products" className="card-panel dashboard-kpi-card">
              <span className="item-meta">Ürünler</span>
              <strong className="dashboard-kpi-value">
                {metrics.products_total ?? 0}
              </strong>
              <span className="item-meta">
                {metrics.products_active ?? 0} aktif
              </span>
            </Link>

            <Link to="/orders" className="card-panel dashboard-kpi-card">
              <span className="item-meta">Siparişler</span>
              <strong className="dashboard-kpi-value">
                {metrics.orders_total ?? 0}
              </strong>
              <span className="item-meta">
                {metrics.orders_pending ?? 0} beklemede
              </span>
            </Link>

            <div
              className={`card-panel dashboard-kpi-card dashboard-kpi-card--revenue-${revenueTone}`}
            >
              <span className="item-meta">Toplam Ciro</span>
              <strong className="dashboard-kpi-value dashboard-kpi-value--revenue">
                {formatCurrency(computedRevenue)}
              </strong>
              <span className="item-meta">{metrics.users_total ?? 0} kullanıcı</span>
            </div>

            <Link to="/coupons" className="card-panel dashboard-kpi-card">
              <span className="item-meta">Kampanya &amp; İçerik</span>
              <strong className="dashboard-kpi-value">
                {(metrics.coupons_active ?? 0) + (metrics.banners_active ?? 0)}
              </strong>
              <span className="item-meta">
                {metrics.coupons_active ?? 0} kupon · {metrics.banners_active ?? 0}{' '}
                banner
              </span>
            </Link>
          </section>

          <section className="dashboard-main-grid">
            <div className="card-panel">
              <div className="page-header" style={{ marginBottom: 12 }}>
                <h2 className="section-title">Son Siparişler</h2>
                <Link className="btn-secondary" to="/orders">
                  Tüm Siparişler
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <p className="empty-message">Henüz sipariş bulunmuyor.</p>
              ) : (
                <div className="list-stack">
                  {recentOrders.map((order) => {
                    const statusKey = String(
                      order.status || 'pending'
                    ).toLowerCase();
                    const payment = resolvePaymentStatus(order);
                    const statusLabel = ORDER_STATUS_LABELS[statusKey] || statusKey;
                    const showStatusBadge =
                      !payment.isPaid || statusLabel !== 'ödeme alındı';

                    return (
                      <div key={order.id} className="list-item order-card">
                        <div>
                          <strong>Sipariş #{order.id}</strong>
                          <div className="item-meta order-card-meta">
                            <span>Müşteri: {resolveCustomerLabel(order)}</span>
                            <span>·</span>
                            <span>{formatCurrency(order.total_amount)}</span>
                          </div>
                          <div className="item-meta order-card-meta">
                            <span>Adres: {formatAddress(order)}</span>
                          </div>
                          <div className="item-meta order-card-items">
                            <span>Ürünler: {formatOrderItems(order)}</span>
                          </div>
                        </div>

                        <div className="order-card-actions">
                          <div className="order-card-controls">
                            <span
                              className={`status-badge status-badge--${payment.tone}`}
                            >
                              {payment.label}
                            </span>
                            {showStatusBadge && (
                              <span
                                className={`status-badge status-badge--${statusKey}`}
                              >
                                {statusLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card-panel">
              <div className="page-header" style={{ marginBottom: 12 }}>
                <h2 className="section-title">Kritik Stok</h2>
                <Link className="btn-secondary" to="/products">
                  Tüm Ürünler
                </Link>
              </div>

              {lowStockProducts.length === 0 ? (
                <p className="empty-message">Kritik stokta ürün yok.</p>
              ) : (
                <div className="list-stack">
                  {lowStockProducts.map((product) => (
                    <div
                      key={product.id}
                      className={`list-item ${getStockTierClass(product.stock)}`}
                    >
                      <div>
                        <strong>{product.name}</strong>
                        <div className="item-meta">
                          <span>Stok: {product.stock} adet</span>
                        </div>
                      </div>
                      <Link
                        className="btn-edit"
                        to={`/products/${product.id}/edit`}
                      >
                        Düzenle
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}