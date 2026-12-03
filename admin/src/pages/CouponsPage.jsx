import { useState } from 'react';

export default function CouponsPage({
  coupons,
  loading,
  submitting,
  canCreate = true,
  onCreateCoupon,
}) {
  const [code, setCode] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!code.trim() || value === '') return;

    const payload = {
      code: code.trim().toUpperCase(),
      type,
      value: Number(value),
      is_active: isActive,
    };

    if (minOrderAmount !== '') {
      payload.min_order_amount = Number(minOrderAmount);
    }
    if (maxUses !== '') {
      payload.max_uses = Number(maxUses);
    }
    if (startsAt) {
      payload.starts_at = startsAt;
    }
    if (expiresAt) {
      payload.expires_at = expiresAt;
    }

    const ok = await onCreateCoupon(payload);
    if (ok) {
      setCode('');
      setType('percentage');
      setValue('');
      setMinOrderAmount('');
      setMaxUses('');
      setStartsAt('');
      setExpiresAt('');
      setIsActive(true);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kupon Yönetimi</h1>
          <p className="page-subtitle">
            Yüzde veya sabit indirim kuponları oluştur, alt limit ve kullanım koşullarını tanımla.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Kupon Oluştur</h2>

        {!canCreate ? (
          <p className="empty-message">
            Yeni kupon oluşturma yetkisi yalnızca admin rolüne açıktır.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-row-inline">
              <input
                type="text"
                placeholder="Kupon kodu (örn: HOSGELDIN20)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-grow-input"
                required
              />

              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="flex-grow-select"
              >
                <option value="percentage">Yüzde İndirim (percentage)</option>
                <option value="fixed">Sabit Tutar (fixed)</option>
              </select>

              <input
                type="number"
                step="0.01"
                placeholder={type === 'percentage' ? 'İndirim oranı (%)' : 'İndirim tutarı (TL)'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="flex-grow-input"
                required
              />
            </div>

            <div className="form-row-inline">
              <input
                type="number"
                step="0.01"
                placeholder="Min. sepet tutarı (TL)"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                className="flex-grow-input"
              />

              <input
                type="number"
                placeholder="Maks. kullanım sayısı"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="flex-grow-input"
              />

              <input
                type="datetime-local"
                aria-label="Başlangıç tarihi"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="flex-grow-input"
              />

              <input
                type="datetime-local"
                aria-label="Bitiş tarihi"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="flex-grow-input"
              />
            </div>

            <div className="form-row-inline">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Kupon aktif</span>
              </label>
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? 'Kaydediliyor...' : 'Kuponu Kaydet'}
            </button>
          </form>
        )}
      </section>

      <section className="card-panel">
        <h2 className="section-title">Mevcut Kuponlar ({coupons.length})</h2>

        {loading ? (
          <p className="status-message">Kuponlar yükleniyor...</p>
        ) : coupons.length === 0 ? (
          <p className="empty-message">Henüz kupon bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {coupons.map((coupon) => {
              const couponType = coupon.type ?? coupon.discount_type ?? 'percentage';
              const couponValue = coupon.value ?? coupon.discount_value ?? 0;
              const minAmount = coupon.min_order_amount ?? coupon.min_amount;
              const maxUsageCount = coupon.max_uses ?? coupon.usage_limit;
              const activeFlag = coupon.is_active ?? true;

              return (
                <div key={coupon.id ?? coupon.code} className="list-item">
                  <div>
                    <strong>{coupon.code}</strong>
                    <div className="item-meta">
                      {couponType === 'fixed'
                        ? `${couponValue} TL indirim`
                        : `%${couponValue} indirim`}
                      {minAmount ? ` • Min. Sepet: ${minAmount} TL` : ''}
                      {maxUsageCount ? ` • Limit: ${maxUsageCount}` : ''}
                    </div>
                  </div>

                  <span className="badge-role">
                    {activeFlag ? 'Aktif' : 'Pasif'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}