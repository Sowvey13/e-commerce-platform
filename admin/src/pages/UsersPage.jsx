function formatOrderStatus(status) {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'paid') return 'Ödendi (paid)';
  if (normalized === 'processing') return 'Hazırlanıyor (processing)';
  if (normalized === 'shipped') return 'Kargolandı (shipped)';
  if (normalized === 'delivered') return 'Teslim Edildi (delivered)';
  if (normalized === 'cancelled' || normalized === 'canceled') {
    return 'İptal Edildi (cancelled)';
  }
  return 'Beklemede (pending)';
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

function isTerminalStatus(status) {
  const normalized = String(status || '').toLowerCase();
  return ['delivered', 'cancelled', 'canceled'].includes(normalized);
}

function isActiveOrder(status) {
  return !isTerminalStatus(status);
}

function OrderCard({
  order,
  updatingOrderId,
  canUpdateOrderStatus = true,
  onUpdateOrderStatus,
}) {
  const status = order.status ?? order.order_status ?? 'pending';
  const totalAmount =
    order.total_amount ?? order.total_price ?? order.total ?? 0;
  const items = Array.isArray(order.items)
    ? order.items
    : Array.isArray(order.order_items)
      ? order.order_items
      : [];
  const isUpdating = updatingOrderId === order.id;
  const isLocked = isTerminalStatus(status) || !canUpdateOrderStatus;

  return (
    <div className="list-item order-card">
      <div>
        <div className="order-card-header">
          <strong>Sipariş #{order.id}</strong>
          <span className="badge-role">{formatOrderStatus(status)}</span>
        </div>

        <div className="item-meta order-card-meta">
          Toplam: {totalAmount} TL
          {order.created_at ? ` • ${formatDate(order.created_at)}` : ''}
        </div>

        {items.length > 0 && (
          <div className="item-meta order-card-items">
            {items.map((item, idx) => {
              const name =
                item.product_name ??
                item.product?.name ??
                `Ürün #${item.product_id ?? idx + 1}`;
              const qty = item.quantity ?? 1;
              const unitPrice = item.unit_price;
              return (
                <div key={item.id ?? idx}>
                  - {name} × {qty}
                  {unitPrice !== undefined ? ` (${unitPrice} TL)` : ''}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {onUpdateOrderStatus && (
        <div className="order-card-actions">
          <div className="order-card-controls">
            <select
              value={status}
              disabled={isUpdating || isLocked}
              onChange={(e) => onUpdateOrderStatus(order.id, e.target.value)}
            >
              <option value="pending">pending</option>
              <option value="paid">paid</option>
              <option value="processing">processing</option>
              <option value="shipped">shipped</option>
              <option value="delivered">delivered</option>
              <option value="cancelled">cancelled</option>
            </select>
            {isUpdating && <span className="item-meta">Güncelleniyor...</span>}
          </div>
          {!canUpdateOrderStatus ? (
            <span className="order-card-note">
              Sipariş durumu değiştirme yetkisi admin rolündedir.
            </span>
          ) : isTerminalStatus(status) ? (
            <span className="order-card-note">Son durum — değiştirilemez</span>
          ) : (
            <span className="order-card-note">
              Not: cancelled seçilirse stok iade edilir.
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function UsersPage({
  users,
  usersLoading,
  selectedUser,
  userOrders = [],
  userOrdersLoading = false,
  updatingOrderId = null,
  canUpdateOrderStatus = true,
  onSelectUser,
  onUpdateOrderStatus,
}) {
  const activeOrders = userOrders.filter((o) =>
    isActiveOrder(o.status ?? o.order_status)
  );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kullanıcı Listesi</h1>
          <p className="page-subtitle">
            Kullanıcıya tıklayarak aktif siparişini, sipariş geçmişini ve durumlarını yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Kayıtlı Kullanıcılar ({users.length})</h2>

        {usersLoading ? (
          <p className="status-message">Kullanıcılar yükleniyor...</p>
        ) : users.length === 0 ? (
          <p className="empty-message">Listelenecek kullanıcı bulunamadı.</p>
        ) : (
          <div className="list-stack">
            {users.map((u) => {
              const isSelected = selectedUser?.id === u.id;
              return (
                <div
                  key={u.id}
                  className={`list-item list-item-selectable ${
                    isSelected ? 'list-item-selected' : ''
                  }`}
                  onClick={() => onSelectUser?.(u)}
                >
                  <div>
                    <strong>{u.name ?? `Kullanıcı #${u.id}`}</strong>
                    <div className="item-meta">{u.email}</div>
                  </div>

                  <span className="badge-role">{u.role ?? 'customer'}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {selectedUser && (
        <section className="card-panel">
          <h2 className="section-title">
            {selectedUser.name ?? `Kullanıcı #${selectedUser.id}`} — Siparişleri
          </h2>
          <p className="item-meta selected-user-email">
            {selectedUser.email}
          </p>

          {userOrdersLoading ? (
            <p className="status-message">Siparişler yükleniyor...</p>
          ) : (
            <>
              <div className="subsection-block">
                <h3 className="subsection-title">
                  Aktif Siparişler ({activeOrders.length})
                </h3>
                {activeOrders.length === 0 ? (
                  <p className="empty-message">Aktif siparişi bulunmuyor.</p>
                ) : (
                  <div className="list-stack">
                    {activeOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        updatingOrderId={updatingOrderId}
                        canUpdateOrderStatus={canUpdateOrderStatus}
                        onUpdateOrderStatus={onUpdateOrderStatus}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="subsection-block">
                <h3 className="subsection-title">
                  Sipariş Geçmişi ({userOrders.length})
                </h3>
                {userOrders.length === 0 ? (
                  <p className="empty-message">Kayıtlı siparişi bulunmuyor.</p>
                ) : (
                  <div className="list-stack">
                    {userOrders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        updatingOrderId={updatingOrderId}
                        canUpdateOrderStatus={canUpdateOrderStatus}
                        onUpdateOrderStatus={onUpdateOrderStatus}
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}