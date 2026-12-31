import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAdminOrders, updateAdminOrderStatus } from '../services/api';

const ORDER_STATUSES = [
  'pending',
  'processing',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
];

const ORDERS_PER_PAGE = 8;

function formatMoney(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TL`;
}

function formatAddress(order) {
  const addr = order?.address ?? order?.shipping_address;
  if (!addr) return 'Adres bilgisi yok';
  const location = [addr.district, addr.city].filter(Boolean).join(' / ');
  const line = [addr.address_line, location, addr.postal_code]
    .filter(Boolean)
    .join(', ');
  return line || 'Adres bilgisi yok';
}

function extractOrders(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function OrdersPage({ setError }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const userIdFilter = searchParams.get('userId') || '';

  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getAdminOrders({ per_page: 200 });
      setOrders(extractOrders(res));
    } catch (err) {
      setError?.(err.message || 'Siparişler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    setPage(1);
  }, [userIdFilter]);

  const activeUserLabel = useMemo(() => {
    if (!userIdFilter) return '';
    const match = orders.find(
      (o) => String(o.user_id ?? o.user?.id ?? '') === userIdFilter
    );
    const name = match?.user?.name;
    const email = match?.user?.email;
    if (name && email) return `${name} (${email})`;
    return name || email || `Kullanıcı #${userIdFilter}`;
  }, [orders, userIdFilter]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (
        userIdFilter &&
        String(order.user_id ?? order.user?.id ?? '') !== userIdFilter
      ) {
        return false;
      }
      const st = String(order.status || 'pending').toLowerCase();
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        `#${order.id}`,
        order.user?.name,
        order.user?.email,
        formatAddress(order),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, userIdFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedOrders = useMemo(() => {
    const start = (safePage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, safePage]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      setSavingId(orderId);
      setNotice('');
      setError?.('');
      await updateAdminOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      setNotice(
        nextStatus === 'cancelled'
          ? `Sipariş #${orderId} iptal edildi ve stok iadesi tetiklendi.`
          : `Sipariş #${orderId} durumu "${nextStatus}" olarak güncellendi.`
      );
    } catch (err) {
      setError?.(err.message || 'Sipariş durumu güncellenemedi.');
    } finally {
      setSavingId(null);
    }
  };

  const clearUserFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('userId');
    setSearchParams(next);
    setPage(1);
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Siparişler</h1>
          <p className="page-subtitle">
            Sipariş durumlarını yönetin · İptal (cancelled) durumunda stok otomatik iade edilir
          </p>
        </div>
        {userIdFilter && (
          <button
            type="button"
            className="btn-secondary"
            onClick={clearUserFilter}
          >
            Tüm Siparişler
          </button>
        )}
      </div>

      {userIdFilter && (
        <div className="notice-banner">
          Filtre: <strong>{activeUserLabel}</strong>
        </div>
      )}

      {notice && <div className="notice-banner">{notice}</div>}

      <section className="card-panel">
        <div className="orders-toolbar">
          <input
            type="text"
            className="flex-grow-input"
            placeholder="Sipariş no, müşteri veya adres ara..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tüm Durumlar</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="status-message">Yükleniyor...</p>
        ) : pagedOrders.length === 0 ? (
          <p className="empty-message">Filtreye uygun sipariş bulunamadı.</p>
        ) : (
          <div className="list-stack">
            {pagedOrders.map((order) => {
              const statusKey = String(order.status || 'pending').toLowerCase();
              const items = order?.items ?? order?.order_items ?? [];

              return (
                <div key={order.id} className="clean-order-card">
                  <div className="clean-order-top">
                    <div>
                      <div className="order-card-header">
                        <strong>Sipariş #{order.id}</strong>
                        <span className={`status-badge status-badge--${statusKey}`}>
                          {statusKey}
                        </span>
                        <span className="item-meta">
                          {order.user?.name || '-'} · {order.user?.email || '-'}
                        </span>
                      </div>
                      <div className="item-meta order-card-meta">
                        {formatAddress(order)}
                      </div>
                    </div>

                    <div className="order-card-controls">
                      <strong>{formatMoney(order.total_amount)}</strong>
                      <select
                        aria-label={`Sipariş #${order.id} durumu`}
                        value={statusKey}
                        disabled={savingId === order.id}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {items.length > 0 && (
                    <div className="clean-order-items">
                      {items.map((it, idx) => (
                        <span key={it.id ?? idx} className="item-chip">
                          {it.product_name || it.product?.name || 'Ürün'} ×{' '}
                          {it.quantity || 1}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {filteredOrders.length > ORDERS_PER_PAGE && (
          <div className="pagination-bar">
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Önceki
            </button>
            <span className="item-meta">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Sonraki
            </button>
          </div>
        )}
      </section>
    </div>
  );
}