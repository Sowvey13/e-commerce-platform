import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API_ORIGIN, STOREFRONT_ORIGIN } from '../config/origins';
import {
  createBanner,
  deleteBanner,
  getAdminBanners,
  updateBanner,
} from '../services/api';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Taslak' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Pasif' },
];

const STATUS_LABELS = {
  draft: 'taslak',
  active: 'aktif',
  inactive: 'pasif',
};

function resolveBannerImage(banner) {
  let raw = banner?.image_url || banner?.image_path || banner?.image || '';
  if (!raw) return '';
  if (typeof raw === 'object') {
    raw = raw.url || raw.image_url || raw.image_path || raw.path || '';
  }
  const trimmed = String(raw).trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/storage/') || trimmed.startsWith('storage/')) {
    return `${API_ORIGIN}/${trimmed.replace(/^\/+/, '')}`;
  }
  if (trimmed.startsWith('/images/') || trimmed.startsWith('images/')) {
    return `${STOREFRONT_ORIGIN}/${trimmed.replace(/^\/+/, '')}`;
  }
  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return `${API_ORIGIN}/storage/${trimmed}`;
}

function resolveBannerStatus(banner) {
  if (banner?.status && STATUS_LABELS[banner.status]) {
    return banner.status;
  }
  if (banner?.is_active === true) return 'active';
  if (banner?.is_active === false) return 'inactive';
  return 'draft';
}

function moveItem(list, fromIndex, toIndex) {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export default function BannersPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [banners, setBanners] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 20,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const [title, setTitle] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [currentImage, setCurrentImage] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [position, setPosition] = useState('hero');
  const [sortOrder, setSortOrder] = useState('0');
  const [status, setStatus] = useState('draft');

  const requestSeqRef = useRef(0);
  const deletedIdsRef = useRef(new Set());
  const setErrorRef = useRef(setError);
  setErrorRef.current = setError;

  const loadBannersList = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      setLoading(true);
      setErrorRef.current?.('');
      const res = await getAdminBanners({
        page,
        per_page: 20,
        search: search.trim(),
        status: statusFilter,
      });
      if (seq !== requestSeqRef.current) return;

      const items = (Array.isArray(res.items) ? res.items : []).filter(
        (item) => !deletedIdsRef.current.has(String(item.id))
      );
      setBanners(items);
      setPagination(res.pagination);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setErrorRef.current?.(err.message || 'Bannerlar yüklenemedi.');
      setBanners([]);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    if (mode === 'list') {
      loadBannersList();
    }
  }, [mode, loadBannersList]);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let active = true;
    async function loadBannerForEdit() {
      try {
        setLoading(true);
        const res = await getAdminBanners({ page: 1, per_page: 100 });
        if (!active) return;
        const found = (res.items || []).find(
          (item) => String(item.id) === String(id)
        );
        if (!found) return;
        setTitle(found.title ?? '');
        setLinkUrl(found.link_url ?? '');
        setPosition(found.position ?? 'hero');
        setSortOrder(String(found.sort_order ?? 0));
        setStatus(resolveBannerStatus(found));
        setCurrentImage(resolveBannerImage(found));
      } catch (err) {
        if (active) setErrorRef.current?.(err.message || 'Banner bilgisi alınamadı.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBannerForEdit();
    return () => {
      active = false;
    };
  }, [mode, id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (mode === 'create' && !imageFile) {
      setError?.('Banner görseli seçin.');
      return;
    }

    const payload = {
      title: title.trim() || null,
      link_url: linkUrl.trim() || null,
      position,
      sort_order: Number(sortOrder || 0),
      status,
      is_active: status === 'active',
    };
    if (imageFile) {
      payload.image = imageFile;
    }

    try {
      setSubmitting(true);
      if (mode === 'edit' && id) {
        await updateBanner(id, payload);
        setNotice?.('Banner güncellendi.');
      } else {
        await createBanner(payload);
        setNotice?.('Banner eklendi.');
      }
      navigate('/banners');
    } catch (err) {
      setError?.(err.message || 'Banner kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Silme yetkisi yalnızca admin rolündedir.');
      return;
    }
    const key = String(targetId);
    try {
      setError?.('');
      setNotice?.('');
      setDeletingId(targetId);

      await deleteBanner(targetId);
      deletedIdsRef.current.add(key);
      requestSeqRef.current += 1;

      setBanners((prev) => prev.filter((item) => String(item.id) !== key));
      setPagination((prev) => ({
        ...prev,
        total: Math.max(0, Number(prev.total || 0) - 1),
      }));
      setNotice?.('Banner silindi.');

      if (banners.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        await loadBannersList();
      }
    } catch (err) {
      deletedIdsRef.current.delete(key);
      setError?.(err.message || 'Banner silinemedi.');
    } finally {
      setDeletingId(null);
    }
  };

  const persistBannerOrder = async (nextList) => {
    const previousList = banners;
    const normalized = nextList.map((item, index) => ({
      ...item,
      sort_order: index,
    }));
    setBanners(normalized);

    try {
      setReordering(true);
      setError?.('');
      await Promise.all(
        normalized.map((item, index) =>
          updateBanner(item.id, { sort_order: index })
        )
      );
      setNotice?.('Banner sıralaması güncellendi.');
    } catch (err) {
      setBanners(previousList);
      setError?.(err.message || 'Banner sıralaması kaydedilemedi.');
    } finally {
      setReordering(false);
    }
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    const nextList = moveItem(banners, index, targetIndex);
    if (nextList === banners) return;
    await persistBannerOrder(nextList);
  };

  const handleDropOn = async (targetId) => {
    setDragOverId(null);
    if (draggedId === null || String(draggedId) === String(targetId)) {
      setDraggedId(null);
      return;
    }
    const fromIndex = banners.findIndex(
      (item) => String(item.id) === String(draggedId)
    );
    const toIndex = banners.findIndex(
      (item) => String(item.id) === String(targetId)
    );
    setDraggedId(null);

    const nextList = moveItem(banners, fromIndex, toIndex);
    if (nextList === banners) return;
    await persistBannerOrder(nextList);
  };

  if (mode === 'create' || mode === 'edit') {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Banner Düzenle #${id}` : 'Yeni Banner'}
            </h1>
          </div>
          <Link className="btn-secondary" to="/banners">
            Listeye Dön
          </Link>
        </div>

        <section className="card-panel">
          {loading && mode === 'edit' ? (
            <p className="status-message">Yükleniyor...</p>
          ) : (
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row-inline">
                <input
                  type="text"
                  placeholder="Başlık (opsiyonel)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-grow-wide"
                />
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="flex-grow-select"
                >
                  <option value="hero">Hero</option>
                  <option value="mid">Orta</option>
                  <option value="bottom">Alt</option>
                </select>
                <input
                  type="number"
                  placeholder="Sıra"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="flex-grow-input"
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
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="flex-grow-wide"
                  required={mode === 'create'}
                />
                <input
                  type="text"
                  placeholder="Yönlendirme linki (opsiyonel)"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="flex-grow-wide"
                />
              </div>

              {currentImage && (
                <div className="item-meta" style={{ alignItems: 'center', gap: 12 }}>
                  <img
                    src={currentImage}
                    alt={title || `Banner #${id}`}
                    style={{ width: 96, height: 48, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <a href={currentImage} target="_blank" rel="noreferrer">
                    Mevcut görseli aç
                  </a>
                </div>
              )}

              <div className="item-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <Link className="btn-secondary" to="/banners">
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
          <h1 className="page-title">Bannerlar</h1>
          <p className="page-subtitle">
            {pagination.total} kayıt • Sıralamak için sürükleyip bırak veya okları kullan
          </p>
        </div>
        <Link className="btn-primary" to="/banners/create">
          Yeni Banner
        </Link>
      </div>

      <section className="card-panel">
        <div className="form-row-inline" style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Başlık veya link ara..."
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
          <p className="status-message">Yükleniyor...</p>
        ) : banners.length === 0 ? (
          <p className="empty-message">Kayıt bulunamadı.</p>
        ) : (
          <div className="list-stack">
            {banners.map((banner, index) => {
              const currentStatus = resolveBannerStatus(banner);
              const imgSrc = resolveBannerImage(banner);
              const isDragging = String(draggedId) === String(banner.id);
              const isDragOver = String(dragOverId) === String(banner.id);

              return (
                <div
                  key={banner.id}
                  className="list-item"
                  draggable={!reordering && deletingId !== banner.id}
                  onDragStart={() => setDraggedId(banner.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== banner.id) setDragOverId(banner.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === banner.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOn(banner.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  style={{
                    opacity: isDragging ? 0.55 : 1,
                    outline: isDragOver ? '2px dashed var(--primary)' : 'none',
                    cursor: reordering ? 'wait' : 'grab',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span
                      className="item-meta"
                      aria-hidden="true"
                      title="Sürükle"
                      style={{ userSelect: 'none', fontSize: 16 }}
                    >
                      ⋮⋮
                    </span>
                    <span className="status-badge">#{index + 1}</span>
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={banner.title || `Banner #${banner.id}`}
                        style={{
                          width: 72,
                          height: 40,
                          objectFit: 'cover',
                          borderRadius: 6,
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div>
                      <strong>{banner.title || `Banner #${banner.id}`}</strong>
                      <div className="item-meta">
                        <span className={`status-badge status-badge--${currentStatus}`}>
                          {STATUS_LABELS[currentStatus] || currentStatus}
                        </span>
                        <span>{banner.position || 'hero'}</span>
                        <span>sıra: {banner.sort_order ?? index}</span>
                        {banner.link_url && <span>{banner.link_url}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="item-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={reordering || index === 0}
                      onClick={() => handleMove(index, -1)}
                      aria-label="Yukarı taşı"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={reordering || index === banners.length - 1}
                      onClick={() => handleMove(index, 1)}
                      aria-label="Aşağı taşı"
                    >
                      ↓
                    </button>
                    {imgSrc && (
                      <a
                        className="btn-view"
                        href={imgSrc}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Görsel
                      </a>
                    )}
                    <Link className="btn-edit" to={`/banners/${banner.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={deletingId === banner.id || reordering}
                        onClick={() => handleDelete(banner.id)}
                      >
                        {deletingId === banner.id ? 'Siliniyor...' : 'Sil'}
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
            {pagination.currentPage} / {pagination.lastPage}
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