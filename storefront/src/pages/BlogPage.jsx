import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPostBySlug, getPosts } from '../services/api';

function formatPostDate(rawDate) {
  if (!rawDate) return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return parsed.toLocaleDateString('tr-TR', {
    dateStyle: 'medium',
  });
}

function extractPostImage(post) {
  const candidates = [
    post?.cover_image,
    post?.image_url,
    post?.gorsel_url,
    post?.image,
    ...(Array.isArray(post?.images) ? post.images : []),
  ];

  for (const img of candidates) {
    if (!img) continue;
    if (typeof img === 'string') return img;
    const resolved = img?.url ?? img?.image_url ?? img?.path ?? null;
    if (resolved) return resolved;
  }

  return null;
}

function resolveProductHref(post) {
  const productId = post?.product_id ?? post?.product?.id;
  if (productId) {
    return `/products/${productId}`;
  }

  const productSlug = post?.product_slug ?? post?.product?.slug;
  if (productSlug) {
    return `/products/${productSlug}`;
  }

  return '';
}

function splitParagraphs(text) {
  if (!text) return [];
  return String(text)
    .split(/\n\s*\n|\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function BlogPage({
  user = null,
  onCreatePost,
  onDeletePost,
}) {
  const { slug } = useParams();

  const [posts, setPosts] = useState([]);
  const [activePost, setActivePost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [titleInput, setTitleInput] = useState('');
  const [excerptInput, setExcerptInput] = useState('');
  const [coverImageInput, setCoverImageInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [statusInput, setStatusInput] = useState('published');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'admin';

  async function reloadPosts() {
    const postList = await getPosts();
    setPosts(Array.isArray(postList) ? postList : []);
  }

  useEffect(() => {
    let active = true;

    async function loadBlogData() {
      try {
        setLoading(true);
        setError('');

        if (slug) {
          const postData = await getPostBySlug(slug);
          if (!active) return;
          setActivePost(postData);
          setPosts([]);
        } else {
          const postList = await getPosts();
          if (!active) return;
          setPosts(Array.isArray(postList) ? postList : []);
          setActivePost(null);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Blog içeriği yüklenemedi.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBlogData();

    return () => {
      active = false;
    };
  }, [slug]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!onCreatePost || !titleInput.trim() || !contentInput.trim()) return;

    try {
      setSubmitting(true);
      setError('');
      const ok = await onCreatePost({
        title: titleInput.trim(),
        excerpt: excerptInput.trim() || null,
        cover_image: coverImageInput.trim() || null,
        content: contentInput.trim(),
        status: statusInput,
      });

      if (ok) {
        setTitleInput('');
        setExcerptInput('');
        setCoverImageInput('');
        setContentInput('');
        setStatusInput('published');
        await reloadPosts();
      }
    } catch (err) {
      setError(err.message || 'Blog yazısı eklenemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async (postId) => {
    if (!onDeletePost || !postId) return;
    try {
      setError('');
      await onDeletePost(postId);
      await reloadPosts();
    } catch (err) {
      setError(err.message || 'Blog yazısı silinemedi.');
    }
  };

  if (slug) {
    const title = activePost?.title ?? activePost?.baslik ?? 'Blog Yazısı';
    const content =
      activePost?.content ??
      activePost?.body ??
      activePost?.icerik ??
      '';
    const paragraphs = splitParagraphs(content);
    const coverImage = extractPostImage(activePost);
    const productHref = resolveProductHref(activePost);
    const publishedAt =
      activePost?.published_at ?? activePost?.created_at ?? null;
    const authorName =
      activePost?.author?.name ?? activePost?.author_name ?? null;

    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">{loading ? 'Blog Yazısı' : title}</h1>
            {!loading && (authorName || publishedAt) && (
              <p className="page-subtitle">
                {[authorName, publishedAt ? formatPostDate(publishedAt) : null]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            )}
          </div>

          <div className="page-header-actions">
            {!loading && productHref && (
              <Link to={productHref} className="btn-primary nav-link">
                Ürüne Git
              </Link>
            )}
            <Link to="/blog" className="btn-secondary nav-link">
              Tüm Yazılar
            </Link>
            <Link to="/" className="btn-secondary nav-link">
              Vitrini Gör
            </Link>
          </div>
        </div>

        {loading && <p className="empty-state">Yazı yükleniyor...</p>}

        {!loading && error && (
          <div className="card-panel">
            <p className="error-text">{error}</p>
          </div>
        )}

        {!loading && !error && activePost && (
          <article className="card-panel form-stack">
            {coverImage && (
              <img
                src={coverImage}
                alt={title}
                className="product-detail-image"
              />
            )}

            {paragraphs.length > 0 ? (
              paragraphs.map((para, index) => (
                <p key={index} className="empty-state">
                  {para}
                </p>
              ))
            ) : (
              <p className="empty-state">{content}</p>
            )}
          </article>
        )}
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Blog & Duyurular</h1>
          <p className="page-subtitle">
            Rehberler, kampanya haberleri ve mağaza güncellemeleri.
          </p>
        </div>

        <Link to="/" className="btn-secondary nav-link">
          Ürünlere Dön
        </Link>
      </div>

      {isAdmin && onCreatePost && (
        <section className="card-panel">
          <h2 className="section-title">Yeni Blog Yazısı Ekle (Admin)</h2>

          <form onSubmit={handleCreateSubmit} className="form-stack">
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="post-title">Başlık</label>
                <input
                  id="post-title"
                  type="text"
                  placeholder="Yazı başlığı"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="post-cover">Kapak Görseli (URL veya yol)</label>
                <input
                  id="post-cover"
                  type="text"
                  placeholder="/images/como-forma.jpg"
                  value={coverImageInput}
                  onChange={(e) => setCoverImageInput(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="post-excerpt">Kısa Özet</label>
                <input
                  id="post-excerpt"
                  type="text"
                  placeholder="Liste ekranında görünecek kısa özet"
                  value={excerptInput}
                  onChange={(e) => setExcerptInput(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="post-status">Durum</label>
                <select
                  id="post-status"
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value)}
                >
                  <option value="published">Yayınla (published)</option>
                  <option value="draft">Taslak (draft)</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="post-content">İçerik</label>
              <textarea
                id="post-content"
                placeholder="Blog yazısı içeriği..."
                value={contentInput}
                onChange={(e) => setContentInput(e.target.value)}
                required
              />
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? 'Kaydediliyor...' : 'Yazıyı Kaydet'}
            </button>
          </form>
        </section>
      )}

      <section className="card-panel">
        <h2 className="section-title">Yazılar ({posts.length})</h2>

        {loading && <p className="empty-state">Blog yazıları yükleniyor...</p>}

        {!loading && error && <p className="error-text">{error}</p>}

        {!loading && !error && posts.length === 0 && (
          <p className="empty-state">Henüz yayınlanmış bir blog yazısı yok.</p>
        )}

        {!loading && !error && posts.length > 0 && (
          <div className="stack-list">
            {posts.map((post, idx) => {
              const postSlug = post.slug ?? post.id;
              const title =
                post.title ?? post.baslik ?? `Yazı #${post.id ?? idx + 1}`;
              const coverImage = extractPostImage(post);
              const productHref = resolveProductHref(post);
              const excerpt =
                post.excerpt ??
                post.summary ??
                post.ozet ??
                (post.content ? String(post.content).slice(0, 160) : '');
              const dateText = post.published_at ?? post.created_at ?? null;

              return (
                <article key={post.id ?? postSlug ?? idx} className="list-item-card">
                  <div className="list-item-info">
                    <div className="cart-item-main">
                      {coverImage && (
                        <img
                          src={coverImage}
                          alt={title}
                          className="cart-item-thumb"
                        />
                      )}

                      <div className="form-stack">
                        <strong>{title}</strong>
                        {dateText && (
                          <span className="item-meta">
                            {formatPostDate(dateText)}
                          </span>
                        )}
                        {excerpt && <p className="empty-state">{excerpt}</p>}
                      </div>
                    </div>
                  </div>

                  <div className="form-row-inline">
                    <Link to={`/blog/${postSlug}`} className="nav-link active">
                      Oku
                    </Link>

                    {productHref && (
                      <Link to={productHref} className="btn-secondary nav-link">
                        Ürüne Git
                      </Link>
                    )}

                    {isAdmin && onDeletePost && post.id && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDeleteClick(post.id)}
                      >
                        Sil
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}