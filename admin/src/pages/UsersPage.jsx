import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminOrders, getAdminUsers } from '../services/api';

const USERS_PER_PAGE = 6;
const HISTORY_PER_PAGE = 5;

function formatMoney(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} TL`;
}

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function getOrderItems(order) {
  return order?.items ?? order?.order_items ?? [];
}

export default function UsersPage({ setError }) {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [usersPage, setUsersPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');

      const [usersRes, ordersRes] = await Promise.all([
        getAdminUsers({ per_page: 100 }),
        getAdminOrders({ per_page: 200 }),
      ]);

      const userList = extractList(usersRes);
      const orderList = extractList(ordersRes);

      setUsers(userList);
      setOrders(orderList);

      if (userList.length > 0) {
        setSelectedUserId((prev) => prev ?? userList[0].id);
      }
    } catch (err) {
      setError?.(err.message || 'Kullanıcı ve sipariş geçmişi yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const ordersByUser = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => {
      const key = String(o.user_id ?? o.user?.id ?? '');
      if (!key) return;
      const list = map.get(key) || [];
      list.push(o);
      map.set(key, list);
    });
    return map;
  }, [orders]);

  const totalUserPages = Math.max(1, Math.ceil(users.length / USERS_PER_PAGE));
  const safeUsersPage = Math.min(usersPage, totalUserPages);
  const pagedUsers = useMemo(() => {
    const start = (safeUsersPage - 1) * USERS_PER_PAGE;
    return users.slice(start, start + USERS_PER_PAGE);
  }, [users, safeUsersPage]);

  const selectedUser = useMemo(
    () => users.find((u) => String(u.id) === String(selectedUserId)) || null,
    [users, selectedUserId]
  );

  const userOrders = useMemo(() => {
    if (!selectedUser) return [];
    return ordersByUser.get(String(selectedUser.id)) || [];
  }, [ordersByUser, selectedUser]);

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(userOrders.length / HISTORY_PER_PAGE)
  );
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const pagedHistory = useMemo(() => {
    const start = (safeHistoryPage - 1) * HISTORY_PER_PAGE;
    return userOrders.slice(start, start + HISTORY_PER_PAGE);
  }, [userOrders, safeHistoryPage]);

  const handleSelectUser = (userId) => {
    setSelectedUserId(userId);
    setHistoryPage(1);
  };

  const ordersTarget = selectedUser
    ? `/orders?userId=${encodeURIComponent(selectedUser.id)}`
    : '/orders';

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kullanıcılar</h1>
          <p className="page-subtitle">
            Hesap listesi ve seçili kullanıcının alışveriş geçmişi
          </p>
        </div>
        <Link to={ordersTarget} className="btn-secondary">
          Siparişlere Git
        </Link>
      </div>

      <div className="users-split-grid">
        <section className="card-panel">
          <div className="panel-head-row">
            <h2 className="section-title">Kullanıcılar</h2>
            <span className="item-meta">{users.length} kayıt</span>
          </div>

          {loading ? (
            <p className="status-message">Yükleniyor...</p>
          ) : pagedUsers.length === 0 ? (
            <p className="empty-message">Kullanıcı bulunamadı.</p>
          ) : (
            <div className="list-stack">
              {pagedUsers.map((u) => {
                const isSelected = String(u.id) === String(selectedUserId);
                const count = (ordersByUser.get(String(u.id)) || []).length;

                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUser(u.id)}
                    className={`user-row-btn ${isSelected ? 'is-selected' : ''}`}
                  >
                    <div className="user-row-main">
                      <strong>{u.name || `Kullanıcı #${u.id}`}</strong>
                      <span className="item-meta">{u.email || '-'}</span>
                    </div>
                    <div className="user-row-meta">
                      <span className="status-badge status-badge--inactive">
                        {u.role || 'customer'}
                      </span>
                      <span className="item-meta">{count} sipariş</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {users.length > USERS_PER_PAGE && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={safeUsersPage <= 1}
                onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
              >
                Önceki
              </button>
              <span className="item-meta">
                {safeUsersPage} / {totalUserPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={safeUsersPage >= totalUserPages}
                onClick={() =>
                  setUsersPage((p) => Math.min(totalUserPages, p + 1))
                }
              >
                Sonraki
              </button>
            </div>
          )}
        </section>

        <section className="card-panel">
          <div className="panel-head-row">
            <div>
              <h2 className="section-title">Alışveriş Geçmişi</h2>
              {selectedUser && (
                <p className="page-subtitle">
                  {selectedUser.name} · {selectedUser.email}
                </p>
              )}
            </div>
            <Link to={ordersTarget} className="btn-link-subtle">
              Durum Yönetimi →
            </Link>
          </div>

          {loading ? (
            <p className="status-message">Yükleniyor...</p>
          ) : pagedHistory.length === 0 ? (
            <p className="empty-message">
              Bu kullanıcıya ait sipariş bulunmuyor.
            </p>
          ) : (
            <div className="list-stack">
              {pagedHistory.map((order) => {
                const items = getOrderItems(order);
                const statusKey = String(order.status || 'pending').toLowerCase();

                return (
                  <div key={order.id} className="clean-order-card">
                    <div className="clean-order-top">
                      <div className="order-card-header">
                        <strong>Sipariş #{order.id}</strong>
                        <span className={`status-badge status-badge--${statusKey}`}>
                          {statusKey}
                        </span>
                      </div>
                      <strong>{formatMoney(order.total_amount)}</strong>
                    </div>

                    <div className="item-meta order-card-meta">
                      {formatDate(order.created_at)}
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

          {userOrders.length > HISTORY_PER_PAGE && (
            <div className="pagination-bar">
              <button
                type="button"
                className="btn-secondary"
                disabled={safeHistoryPage <= 1}
                onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
              >
                Önceki
              </button>
              <span className="item-meta">
                {safeHistoryPage} / {totalHistoryPages}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={safeHistoryPage >= totalHistoryPages}
                onClick={() =>
                  setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))
                }
              >
                Sonraki
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}