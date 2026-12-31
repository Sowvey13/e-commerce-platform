import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { resolvePostOnboardingRedirect } from '../App';

const EMPTY_FORM = {
  title: '',
  city: '',
  district: '',
  address_line: '',
  postal_code: '',
  is_default: false,
};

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

export default function AddressesPage({
  token,
  user = null,
  cartCount = 0,
  addresses = [],
  addressesLoading = false,
  onCreateAddress,
  onUpdateAddress,
  onDeleteAddress,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const explicitRedirect = (
    searchParams.get('redirect') ||
    (typeof location.state?.from === 'string' ? location.state.from : '')
  ).trim();
  const redirectTarget = resolvePostOnboardingRedirect(cartCount, explicitRedirect);
  const emailVerified = isUserEmailVerified(user);

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState('');

  if (!token) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">Adreslerim</h1>
            <p className="page-subtitle">
              Teslimat adreslerini yönetmek için hesabına giriş yapabilirsin.
            </p>
          </div>
          <Link
            to={`/login?redirect=${encodeURIComponent('/addresses')}`}
            state={{ from: '/addresses' }}
            className="nav-link active"
          >
            Giriş Yap
          </Link>
        </div>
      </div>
    );
  }

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditClick = (addr) => {
    setLocalError('');
    setEditingId(addr.id);
    setForm({
      title: addr.title || '',
      city: addr.city || '',
      district: addr.district || '',
      address_line: addr.address_line || addr.address || '',
      postal_code: addr.postal_code || '',
      is_default: Boolean(addr.is_default),
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setLocalError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (!form.title.trim() || !form.city.trim() || !form.address_line.trim()) {
      setLocalError('Adres başlığı, şehir ve açık adres alanlarını doldurabilir misin?');
      return;
    }

    const payload = {
      title: form.title.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      address_line: form.address_line.trim(),
      postal_code: form.postal_code.trim(),
      is_default: Boolean(form.is_default),
    };

    try {
      setSubmitting(true);
      const isCreating = !editingId;
      const ok = editingId
        ? await onUpdateAddress(editingId, payload)
        : await onCreateAddress(payload);

      if (ok) {
        setEditingId(null);
        setForm(EMPTY_FORM);
        if (isCreating) {
          navigate(redirectTarget, { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Adres Yönetimi</h1>
          <p className="page-subtitle">
            {redirectTarget === '/cart'
              ? 'Teslimat adresini kaydettiğinde sepetine yönlendirileceksin.'
              : 'Teslimat adreslerini buradan ekleyip düzenleyebilirsin.'}
          </p>
        </div>
        <Link to={redirectTarget} className="nav-link active">
          {redirectTarget === '/cart' ? 'Sepete Dön' : 'Ürünlere Dön'}
        </Link>
      </div>

      

      <section className="card-panel">
        <h2 className="section-title">
          {editingId ? 'Adresi Güncelle' : 'Yeni Adres Ekle'}
        </h2>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="address-title">Adres Başlığı</label>
            <input
              id="address-title"
              type="text"
              placeholder="Örn. Ev, İş"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              required
            />
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="address-city">Şehir</label>
              <input
                id="address-city"
                type="text"
                placeholder="Örn. İstanbul"
                value={form.city}
                onChange={(e) => handleChange('city', e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="address-district">İlçe</label>
              <input
                id="address-district"
                type="text"
                placeholder="Örn. Bakırköy"
                value={form.district}
                onChange={(e) => handleChange('district', e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="address-line">Açık Adres</label>
            <input
              id="address-line"
              type="text"
              placeholder="Mahalle, sokak, bina ve daire no"
              value={form.address_line}
              onChange={(e) => handleChange('address_line', e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="address-postal">Posta Kodu</label>
            <input
              id="address-postal"
              type="text"
              placeholder="Opsiyonel"
              value={form.postal_code}
              onChange={(e) => handleChange('postal_code', e.target.value)}
            />
          </div>

          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={Boolean(form.is_default)}
              onChange={(e) => handleChange('is_default', e.target.checked)}
            />
            Varsayılan teslimat adresi olarak ayarla
          </label>

          {localError && <p className="error-text">{localError}</p>}

          <div className="form-row-inline">
            <button type="submit" disabled={submitting}>
              {submitting
                ? 'Kaydediliyor...'
                : editingId
                  ? 'Değişiklikleri Kaydet'
                  : 'Adres Ekle'}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCancelEdit}
              >
                İptal
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Kayıtlı Adresler ({addresses.length})</h2>

        {addressesLoading ? (
          <p className="empty-state">Adresler yükleniyor...</p>
        ) : addresses.length === 0 ? (
          <p className="empty-state">Henüz kayıtlı bir adresin yok.</p>
        ) : (
          <div className="stack-list">
            {addresses.map((addr) => (
              <div key={addr.id} className="list-item-card">
                <div className="list-item-info">
                  <div className="form-row-inline">
                    <span className="status-badge">{addr.title || 'Adres'}</span>
                    {addr.is_default && (
                      <span className="status-badge paid">Varsayılan</span>
                    )}
                    <span className="item-meta">
                      {addr.city}
                      {addr.district ? ` / ${addr.district}` : ''}
                    </span>
                  </div>

                  <p className="empty-state">
                    {addr.address_line || addr.address}
                  </p>

                  {addr.postal_code && (
                    <span className="item-meta">
                      Posta Kodu: {addr.postal_code}
                    </span>
                  )}
                </div>

                <div className="qty-controls">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => handleEditClick(addr)}
                  >
                    Düzenle
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    onClick={() => onDeleteAddress(addr.id)}
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}