import { useState } from 'react';

export default function BannersPage({
  banners,
  loading,
  submitting,
  canDelete = true,
  onCreateBanner,
  onUpdateBanner,
  onDeleteBanner,
}) {
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [position, setPosition] = useState('hero');
  const [sortOrder, setSortOrder] = useState('0');
  const [isActive, setIsActive] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;

    const trimmedTitle = title.trim();

    const ok = await onCreateBanner({
      title: trimmedTitle ? trimmedTitle : null,
      image_url: imageUrl.trim(),
      link_url: linkUrl.trim() || null,
      position,
      sort_order: Number(sortOrder || 0),
      is_active: isActive,
    });

    if (ok) {
      setTitle('');
      setImageUrl('');
      setLinkUrl('');
      setPosition('hero');
      setSortOrder('0');
      setIsActive(true);
    }
  };

  const handleToggleActive = async (banner) => {
    const currentActive = Boolean(banner.is_active);
    await onUpdateBanner(banner.id, {
      is_active: !currentActive,
    });
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Banner Yönetimi</h1>
          <p className="page-subtitle">
            Ana sayfa kampanya bannerlarını alan (`hero`, `mid`, `bottom`) ve sıralamalarına göre yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Banner Ekle</h2>

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-row-inline">
            <input
              type="text"
              placeholder="Banner başlığı (opsiyonel)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="flex-grow-wide"
            />

            <select
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="flex-grow-select"
            >
              <option value="hero">hero (Üst Alan)</option>
              <option value="mid">mid (Orta Alan)</option>
              <option value="bottom">bottom (Alt Banner)</option>
            </select>

            <input
              type="number"
              placeholder="Sıralama"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="flex-grow-input"
            />
          </div>

          <div className="form-row-inline">
            <input
              type="text"
              placeholder="Görsel URL (örn: /images/kampanya.jpeg)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="flex-grow-wide"
              required
            />

            <input
              type="text"
              placeholder="Yönlendirme linki (opsiyonel, örn: /)"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="flex-grow-wide"
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <span>Banner aktif</span>
          </label>

          <button type="submit" disabled={submitting}>
            {submitting ? 'Ekleniyor...' : 'Bannerı Kaydet'}
          </button>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Bannerlar ({banners.length})</h2>

        {loading ? (
          <p className="status-message">Bannerlar yükleniyor...</p>
        ) : banners.length === 0 ? (
          <p className="empty-message">Henüz banner bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {banners.map((banner) => {
              const activeFlag = Boolean(banner.is_active);
              return (
                <div key={banner.id} className="list-item">
                  <div>
                    <strong>{banner.title || 'Başlıksız Banner'}</strong>
                    <div className="item-meta">
                      Alan: {banner.position || 'hero'} • Sıra: {banner.sort_order ?? 0}
                      {banner.link_url ? ` • Link: ${banner.link_url}` : ''}
                    </div>
                    <div className="item-meta">Görsel: {banner.image_url}</div>
                  </div>

                  <div className="item-actions">
                    <span className="badge-role">
                      {activeFlag ? 'Aktif' : 'Pasif'}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={submitting}
                      onClick={() => handleToggleActive(banner)}
                    >
                      {activeFlag ? 'Pasife Al' : 'Aktif Yap'}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onDeleteBanner(banner.id)}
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
      </section>
    </div>
  );
}