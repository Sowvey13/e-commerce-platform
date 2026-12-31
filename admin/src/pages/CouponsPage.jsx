import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
} from '../services/api';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Taslak' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];

function toDatetimeLocal(value) {
  if (!value) return '';
  const str = String(value).replace(' ', 'T');
  return str.slice(0, 16);
}

export default function CouponsPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [code, setCode] = useState('');
  const [type, setType] = useState('percentage');
  const [value, setValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('');
  const [maxUses, setMaxUses] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [status, setStatus] = useState('draft');

  const loadCouponsList = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getCoupons({
        page,
        per_page: 10,
        search: search.trim(),
        status: statusFilter,
      });
      setCoupons(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError?.(err.message || 'Kuponlar yüklenemedi.');
      setCoupons([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, setError]);

  useEffect(() => {
    if (mode === 'list') {
      loadCouponsList();
    }
  }, [mode, loadCouponsList]);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let active = true;
    async function loadCouponForEdit() {
      try {
        setLoading(true);
        const res = await getCoupons({ page: 1, per_page: 100 });
        if (!active) return;
        const found = (res.items || []).find((item) => String(item.id) === String(id));
        if (!found) return;
        setCode(found.code ?? '');
        setType(found.type ?? found.discount_type ?? 'percentage');
        setValue(found.value ?? found.discount_value ?? '');
        setMinOrderAmount(found.min_order_amount ?? found.min_amount ?? '');
        setMaxUses(found.max_uses ?? found.usage_limit ?? '');
        setStartsAt(toDatetimeLocal(found.starts_at));
        setExpiresAt(toDatetimeLocal(found.expires_at));
        setStatus(found.status || (found.is_active === false ? 'inactive' : 'active'));
      } catch (err) {
        if (active) setError?.(err.message || 'Kupon bilgisi alınamadı.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCouponForEdit();
    return () => {
      active = false;
    };
  }, [mode, id, setError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (!code.trim() || value === '') {
      setError?.('Kupon kodu ve indirim değeri zorunludur.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase(),
      type,
      value: Number(value),
      status,
      is_active: status === 'active',
      min_order_amount: minOrderAmount === '' ? null : Number(minOrderAmount),
      max_uses: maxUses === '' ? null : Number(maxUses),
      starts_at: startsAt || null,
      expires_at: expiresAt || null,
    };

    try {
      setSubmitting(true);
      if (mode === 'edit' && id) {
        await updateCoupon(id, payload);
        setNotice?.('Kupon güncellendi.');
      } else {
        if (!isAdmin) {
          setError?.('Yeni kupon oluşturma yetkisi yalnızca admin rolüne açıktır.');
          return;
        }
        await createCoupon(payload);
        setNotice?.('Kupon başarıyla oluşturuldu.');
      }
      navigate('/coupons');
    } catch (err) {
      setError?.(err.message || 'Kupon kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Kupon silme yetkisi yalnızca admin rolüne açıktır.');
      return;
    }
    try {
      setError?.('');
      setNotice?.('');
      await deleteCoupon(targetId);
      setNotice?.('Kupon silindi.');
      await loadCouponsList();
    } catch (err) {
      setError?.(err.message || 'Kupon silinemedi.');
    }
  };

  if (mode === 'create' || mode === 'edit') {
    if (mode === 'create' && !isAdmin) {
      return (
        <div className="page-shell">
          <div className="page-header">
            <div>
              <h1 className="page-title">Yeni Kupon Oluştur</h1>
            </div>
            <Link className="btn-secondary" to="/coupons">
              Listeye Dön
            </Link>
          </div>
          <section className="card-panel">
            <p className="empty-message">
              Yeni kupon oluşturma yetkisi yalnızca admin rolüne açıktır.
            </p>
          </section>
        </div>
      );
    }

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Kupon Düzenle #${id}` : 'Yeni Kupon Oluştur'}
            </h1>
            <p className="page-subtitle">
              İndirim koşulları ve durum (taslak / aktif / pasif) ayarları.
            </p>
          </div>
          <Link className="btn-secondary" to="/coupons">
            Listeye Dön
          </Link>
        </div>

        <section className="card-panel">
          {loading && mode === 'edit' ? (
            <p className="status-message">Kupon yükleniyor...</p>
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
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="flex-grow-select"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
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

              <div className="item-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <Link className="btn-secondary" to="/coupons">
                  İptal
                </Link>
              </div>
            </form>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kupon Yönetimi</h1>
          <p className="page-subtitle">
            Toplam {pagination.total} kupon • Arama ve sayfalama
          </p>
        </div>
        {isAdmin && (
          <Link className="btn-primary" to="/coupons/create">
            Yeni Kupon Oluştur
          </Link>
        )}
      </div>

      <section className="card-panel">
        <div className="form-row-inline" style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Kupon kodu ara..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="flex-grow-wide"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="flex-grow-select"
          >
            <option value="">Tüm durumlar</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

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
              const currentStatus = coupon.status || (coupon.is_active === false ? 'inactive' : 'active');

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
                      {` • Durum: ${currentStatus}`}
                    </div>
                  </div>

                  <div className="item-actions">
                    <Link className="btn-secondary" to={`/coupons/${coupon.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(coupon.id)}
                      >
                        Sil
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="item-actions" style={{ marginTop: 16 }}>
          <button
            type="button"
            className="btn-secondary"
            disabled={pagination.currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Önceki
          </button>
          <span className="item-meta">
            Sayfa {pagination.currentPage} / {pagination.lastPage}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={pagination.currentPage >= pagination.lastPage}
            onClick={() => setPage((p) => p + 1)}
          >
            Sonraki
          </button>
        </div>
      </section>
    </div>
  );
}