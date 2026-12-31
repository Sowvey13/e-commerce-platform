import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { API_ORIGIN, STOREFRONT_ORIGIN } from '../config/origins';
import {
  createPost,
  deletePost,
  getAdminPosts,
  getProducts,
  updatePost,
} from '../services/api';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Taslak (draft)' },
  { value: 'published', label: 'Yayında (published)' },
  { value: 'inactive', label: 'Pasif (inactive)' },
];

function resolvePostImage(post) {
  let raw =
    post?.image_path ||
    post?.image_url ||
    post?.cover_image ||
    post?.featured_image ||
    post?.image ||
    '';

  if (typeof raw === 'object' && raw !== null) {
    raw = raw.url || raw.image_url || raw.image_path || raw.path || '';
  }

  const trimmed = String(raw || '').trim();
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

function resolveProductId(post) {
  const raw = post?.product_id ?? post?.product?.id ?? '';
  return raw === null || raw === undefined ? '' : String(raw);
}

export default function BlogPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [posts, setPosts] = useState([]);
  const [products, setProducts] = useState([]);
  const [postDetail, setPostDetail] = useState(null);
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
  const [brokenImages, setBrokenImages] = useState({});

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [productId, setProductId] = useState('');
  const [status, setStatus] = useState('draft');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [currentImage, setCurrentImage] = useState('');

  const markImageBroken = (key) => {
    setBrokenImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const loadProductsList = useCallback(async () => {
    try {
      const res = await getProducts({ page: 1, per_page: 100 });
      const items = Array.isArray(res) ? res : res?.items || [];
      setProducts(items);
    } catch {
      setProducts([]);
    }
  }, []);

  const loadPostsList = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const res = await getAdminPosts({
        page,
        per_page: 10,
        search: search.trim(),
        status: statusFilter,
      });
      setPosts(res.items || []);
      setPagination(res.pagination);
    } catch (err) {
      setError?.(err.message || 'Blog yazıları yüklenemedi.');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, setError]);

  useEffect(() => {
    if (mode === 'create' || mode === 'edit') {
      loadProductsList();
    }
  }, [mode, loadProductsList]);

  useEffect(() => {
    if (mode === 'list') {
      loadPostsList();
    }
  }, [mode, loadPostsList]);

  useEffect(() => {
    if ((mode !== 'edit' && mode !== 'view') || !id) return;
    let active = true;
    async function loadPostRecord() {
      try {
        setLoading(true);
        setError?.('');
        const res = await getAdminPosts({ page: 1, per_page: 100 });
        if (!active) return;
        const found = (res.items || []).find((item) => String(item.id) === String(id));
        if (!found) {
          setPostDetail(null);
          return;
        }
        setPostDetail(found);
        setTitle(found.title ?? '');
        setSlug(found.slug ?? '');
        setProductId(resolveProductId(found));
        setStatus(String(found.status || 'draft').toLowerCase());
        setExcerpt(found.excerpt ?? '');
        setContent(found.content ?? '');
        setCurrentImage(resolvePostImage(found));
      } catch (err) {
        if (active) setError?.(err.message || 'Blog yazısı bilgisi alınamadı.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPostRecord();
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
      status,
      content: content.trim(),
      excerpt: excerpt.trim() || null,
      product_id: productId ? Number(productId) : null,
    };
    if (slug.trim()) payload.slug = slug.trim();
    if (imageFile) payload.image = imageFile;

    try {
      setSubmitting(true);
      if (mode === 'edit' && id) {
        await updatePost(id, payload);
        setNotice?.('Blog yazısı güncellendi.');
        navigate(`/posts/${id}`);
      } else {
        await createPost(payload);
        setNotice?.('Blog yazısı oluşturuldu.');
        navigate('/posts');
      }
    } catch (err) {
      setError?.(err.message || 'Blog yazısı kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Blog yazısı silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }
    try {
      setError?.('');
      setNotice?.('');
      await deletePost(targetId);
      setNotice?.('Blog yazısı silindi.');
      if (mode === 'list') {
        await loadPostsList();
      } else {
        navigate('/posts');
      }
    } catch (err) {
      setError?.(err.message || 'Blog yazısı silinemedi.');
    }
  };

  if (mode === 'view') {
    const detailImg = resolvePostImage(postDetail);
    const detailStatus = String(postDetail?.status || 'draft').toLowerCase();
    const storeUrl = postDetail?.slug ? `${STOREFRONT_ORIGIN}/blog/${postDetail.slug}` : '';
    const linkedProductId = resolveProductId(postDetail);
    const linkedProductName =
      postDetail?.product?.name || (linkedProductId ? `Ürün #${linkedProductId}` : '');
    const viewKey = `view-${id}`;

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">{postDetail?.title || `Blog Yazısı #${id}`}</h1>
            <p className="page-subtitle">
              Durum: {detailStatus}
              {postDetail?.slug ? ` • /blog/${postDetail.slug}` : ''}
            </p>
          </div>
          <div className="item-actions">
            <Link className="btn-primary" to={`/posts/${id}/edit`}>
              Düzenle
            </Link>
            {storeUrl && (
              <a
                className="btn-secondary"
                href={storeUrl}
                target="_blank"
                rel="noreferrer"
              >
                Vitrinde Aç
              </a>
            )}
            <Link className="btn-secondary" to="/posts">
              Listeye Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          {loading ? (
            <p className="status-message">Yazı yükleniyor...</p>
          ) : !postDetail ? (
            <p className="empty-message">Blog yazısı bulunamadı.</p>
          ) : (
            <div className="list-stack">
              {detailImg && !brokenImages[viewKey] ? (
                <img
                  src={detailImg}
                  alt={postDetail.title}
                  onError={() => markImageBroken(viewKey)}
                  className="post-detail-cover"
                />
              ) : (
                <div className="item-meta">
                  {detailImg
                    ? `Görsel yüklenemedi: ${detailImg}`
                    : 'Bu yazıya ait kapak görseli yok.'}
                </div>
              )}

              {linkedProductId && (
                <div className="item-meta">
                  <strong>Bağlı Ürün:</strong>{' '}
                  <Link to={`/products/${linkedProductId}`}>{linkedProductName}</Link>
                </div>
              )}

              {postDetail.excerpt && (
                <div className="item-meta">
                  <strong>Özet:</strong> {postDetail.excerpt}
                </div>
              )}

              <div className="content-preview">
                {postDetail.content || 'İçerik bulunmuyor.'}
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  if (mode === 'create' || mode === 'edit') {
    const editKey = `edit-${id}`;
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Blog Yazısı Düzenle #${id}` : 'Yeni Blog Yazısı'}
            </h1>
            <p className="page-subtitle">
              Durum (taslak / yayında / pasif), ürün bağlantısı ve kapak görseli yönetimi.
            </p>
          </div>
          <div className="item-actions">
            {mode === 'edit' && id && (
              <Link className="btn-secondary" to={`/posts/${id}`}>
                Görüntüle
              </Link>
            )}
            <Link className="btn-secondary" to="/posts">
              Listeye Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          {loading && mode === 'edit' ? (
            <p className="status-message">Yazı yükleniyor...</p>
          ) : (
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-row-inline">
                <input
                  type="text"
                  placeholder="Yazı başlığı"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-grow-wide"
                  required
                />
                <input
                  type="text"
                  placeholder="Slug (opsiyonel)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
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
                  type="text"
                  placeholder="Kısa özet (opsiyonel)"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="flex-grow-wide"
                />
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="flex-grow-select"
                >
                  <option value="">Bağlı ürün yok (opsiyonel)</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name ?? product.isim ?? `Ürün #${product.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setImageFile(file);
                  if (file) {
                    setBrokenImages((prev) => ({ ...prev, [editKey]: false }));
                  }
                }}
              />

              {currentImage && (
                <div className="post-edit-preview">
                  {!brokenImages[editKey] && (
                    <img
                      src={currentImage}
                      alt={title || `Blog #${id}`}
                      onError={() => markImageBroken(editKey)}
                      className="post-edit-thumb"
                    />
                  )}
                  <div className="item-meta">
                    {brokenImages[editKey] ? 'Görsel yüklenemedi: ' : 'Mevcut görsel: '}
                    <a href={currentImage} target="_blank" rel="noreferrer">
                      {currentImage}
                    </a>
                  </div>
                </div>
              )}

              <textarea
                placeholder="Yazı içeriği"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />

              <div className="item-actions">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
                <Link className="btn-secondary" to={mode === 'edit' && id ? `/posts/${id}` : '/posts'}>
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
          <h1 className="page-title">Blog Yönetimi</h1>
          <p className="page-subtitle">
            Toplam {pagination.total} yazı • Arama ve sayfalama
          </p>
        </div>
        <Link className="btn-primary" to="/posts/create">
          Yeni Blog Yazısı
        </Link>
      </div>

      <section className="card-panel">
        <div className="form-row-inline post-filter-row">
          <input
            type="text"
            placeholder="Başlık, slug veya özet ara..."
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
          <p className="status-message">Blog yazıları yükleniyor...</p>
        ) : posts.length === 0 ? (
          <p className="empty-message">Henüz blog yazısı bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {posts.map((post) => {
              const postStatus = String(post.status || 'draft').toLowerCase();
              const imgSrc = resolvePostImage(post);
              const linkedProductId = resolveProductId(post);
              const rowKey = `post-${post.id}`;

              return (
                <div key={post.id} className="list-item">
                  <div className="post-row-main">
                    {imgSrc && !brokenImages[rowKey] && (
                      <img
                        src={imgSrc}
                        alt={post.title}
                        onError={() => markImageBroken(rowKey)}
                        className="post-list-thumb"
                      />
                    )}
                    <div>
                      <strong>{post.title}</strong>
                      <div className="item-meta">
                        Durum: {postStatus}
                        {post.slug ? ` • /blog/${post.slug}` : ''}
                        {linkedProductId ? ` • Ürün #${linkedProductId}` : ''}
                        {imgSrc && brokenImages[rowKey] ? ' • görsel yüklenemedi' : ''}
                      </div>
                      {post.excerpt && (
                        <div className="item-meta">{post.excerpt}</div>
                      )}
                    </div>
                  </div>

                  <div className="item-actions">
                    <Link className="btn-view" to={`/posts/${post.id}`}>
                      Görüntüle
                    </Link>
                    <Link className="btn-secondary" to={`/posts/${post.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(post.id)}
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

        <div className="item-actions post-pagination-row">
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