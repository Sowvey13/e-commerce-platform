export default function CartSection({
  cartItems = [],
  cartCount = 0,
  onQuantityChange,
  onRemoveItem,
  onClearCart,
}) {
  const totalAmount = cartItems.reduce((sum, item) => {
    const qty = Number(item.quantity ?? item.qty ?? 1);
    const unitPrice = Number(
      item.product?.price ?? item.price ?? item.unit_price ?? 0
    );
    return sum + unitPrice * qty;
  }, 0);

  return (
    <section className="card-panel">
      <div className="section-header-row">
        <h2 className="section-title">Sepetim ({cartCount})</h2>

        {cartItems.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onClearCart}
          >
            Sepeti Temizle
          </button>
        )}
      </div>

      {cartItems.length === 0 ? (
        <p className="empty-state">Sepetin şu an boş.</p>
      ) : (
        <>
          <div className="stack-list">
            {cartItems.map((item, idx) => {
              const itemKey = item.id ?? item.product_id ?? item.product?.id ?? idx;
              const productName =
                item.product?.name ?? item.name ?? `Ürün #${itemKey}`;
              const qty = Number(item.quantity ?? item.qty ?? 1);
              const unitPrice = Number(
                item.product?.price ?? item.price ?? item.unit_price ?? 0
              );

              return (
                <div key={itemKey} className="list-item-card">
                  <div className="list-item-info">
                    <strong>{productName}</strong>
                    <span className="item-meta">
                      {unitPrice > 0
                        ? `${unitPrice.toFixed(2)} TL x ${qty} = ${(unitPrice * qty).toFixed(2)} TL`
                        : `Adet: ${qty}`}
                    </span>
                  </div>

                  <div className="qty-controls">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onQuantityChange(itemKey, qty - 1)}
                    >
                      -
                    </button>
                    <span className="qty-value">{qty}</span>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => onQuantityChange(itemKey, qty + 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => onRemoveItem(itemKey)}
                    >
                      Sil
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="summary-box">
            <div className="summary-row summary-total">
              <span>Genel Toplam Tutar</span>
              <span>{totalAmount.toFixed(2)} TL</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}