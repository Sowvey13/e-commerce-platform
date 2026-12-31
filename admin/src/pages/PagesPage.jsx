import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createStaticPage,
  deleteStaticPage,
  getAdminPages,
  updateStaticPage,
} from '../services/api';

const STOREFRONT_BASE_URL = 'http://localhost:5175';

export default function PagesPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [pages, setPages] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    perPage: 10,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');

  const loadPagesList = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getAdminPages({
        page,
        per_page: 10,
        search: search.trim(),
      });
      setPages(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError?.(err.message || 'Statik sayfalar yüklenemedi.');
      setPages([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, setError]);

  useEffect(() => {
    if (mode === 'list') {
      loadPagesList();
    }
  }, [mode, loadPagesList]);

  useEffect(() => {
    if (mode !== 'edit' || !id) return;
    let active = true;
    async function loadPageForEdit() {
      try {
        setLoading(true);
        const res = await getAdminPages({ page: 1, per_page: 100 });
        if (!active) return;
        const found = (res.items || []).find((item) => String(item.id) === String(id));
        if (!found) return;
        setTitle(found.title ?? '');
        setSlug(found.slug ?? '');
        setContent(found.content ?? '');
      } catch (err) {
        if (active) setError?.(err.message || 'Sayfa bilgisi alınamadı.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPageForEdit();
    return () => {
      active = false;
    };
  }, [mode, id, setError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (!title.trim() || !content.trim()) {
      setError?.('Başlık ve içerik zorunludur.');
      return;
    }

    const payload = {
      title: title.trim(),
      content: content.trim(),
    };
    if (slug.trim()) payload.slug = slug.trim();

    try {
      setSubmitting(true);
      if (mode === 'edit' && id) {
        await updateStaticPage(id, payload);
        setNotice?.('Statik sayfa güncellendi.');
      } else {
        await createStaticPage(payload);
        setNotice?.('Statik sayfa oluşturuldu.');
      }
      navigate('/pages');
    } catch (err) {
      setError?.(err.message || 'Statik sayfa kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Statik sayfa silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }
    try {
      setError?.('');
      setNotice?.('');
      await deleteStaticPage(targetId);
      setNotice?.('Statik sayfa silindi.');
      await loadPagesList();
    } catch (err) {
      setError?.(err.message || 'Statik sayfa silinemedi.');
    }
  };

  if (mode === 'create' || mode === 'edit') {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Sayfa Düzenle #${id}` : 'Yeni Statik Sayfa'}
            </h1>
            <p className="page-subtitle">Kurumsal sayfa başlığı, slug ve içeriğini yönet.</p>
          </div>
          <Link className="btn-secondary" to="/pages">
            Listeye Dön
          </Link>
        </div>

        <section className="card-panel">
          {loading && mode === 'edit' ? (
            <p className="status-message">Sayfa yükleniyor...</p>
          ) : (
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row-inline">
                <input
                  type="text"
                  placeholder="Sayfa başlığı (örn: KVKK Aydınlatma Metni)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-grow-wide"
                  required
                />
                <input
                  type="text"
                  placeholder="Slug (örn: kvkk)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="flex-grow-input"
                />
              </div>

              <textarea
                placeholder="Sayfa içeriği"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />

              <div className="item-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <Link className="btn-secondary" to="/pages">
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
          <h1 className="page-title">Statik Sayfalar</h1>
          <p className="page-subtitle">
            Toplam {pagination.total} sayfa • Arama ve sayfalama
          </p>
        </div>
        <Link className="btn-primary" to="/pages/create">
          Yeni Statik Sayfa
        </Link>
      </div>

      <section className="card-panel">
        <div className="form-row-inline" style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Başlık veya slug ara..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="flex-grow-wide"
          />
        </div>

        {loading ? (
          <p className="status-message">Sayfalar yükleniyor...</p>
        ) : pages.length === 0 ? (
          <p className="empty-message">Henüz statik sayfa bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {pages.map((pageItem) => {
              const previewUrl = pageItem.slug
                ? `${STOREFRONT_BASE_URL}/pages/${pageItem.slug}`
                : '';

              return (
                <div key={pageItem.id} className="list-item">
                  <div className="flex-grow-wide">
                    <strong>{pageItem.title}</strong>
                    {pageItem.slug && (
                      <div className="item-meta">/pages/{pageItem.slug}</div>
                    )}
                    {pageItem.content && (
                      <div className="content-preview">{pageItem.content}</div>
                    )}
                  </div>

                  <div className="item-actions">
                    {previewUrl && (
                      <a
                        className="btn-view"
                        href={previewUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Görüntüle
                      </a>
                    )}
                    <Link className="btn-secondary" to={`/pages/${pageItem.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(pageItem.id)}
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