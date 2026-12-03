import { useState } from 'react';

export default function BlogPage({
  posts,
  loading,
  submitting,
  canDelete = true,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
}) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [status, setStatus] = useState('draft');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const payload = {
      title: title.trim(),
      status,
      content: content.trim(),
    };
    if (slug.trim()) payload.slug = slug.trim();
    if (excerpt.trim()) payload.excerpt = excerpt.trim();

    const ok = await onCreatePost(payload);
    if (ok) {
      setTitle('');
      setSlug('');
      setStatus('draft');
      setExcerpt('');
      setContent('');
    }
  };

  const handleToggleStatus = async (post) => {
    const currentStatus = String(post.status || 'draft').toLowerCase();
    const nextStatus = currentStatus === 'published' ? 'draft' : 'published';
    await onUpdatePost(post.id, { status: nextStatus });
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Blog Yönetimi</h1>
          <p className="page-subtitle">
            Blog yazılarını oluştur, taslak (`draft`) veya yayında (`published`) durumunu yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Blog Yazısı</h2>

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
              <option value="draft">Taslak (draft)</option>
              <option value="published">Yayında (published)</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Kısa özet (opsiyonel)"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
          />

          <textarea
            placeholder="Yazı içeriği"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />

          <button type="submit" disabled={submitting}>
            {submitting ? 'Kaydediliyor...' : 'Yazıyı Kaydet'}
          </button>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Blog Yazıları ({posts.length})</h2>

        {loading ? (
          <p className="status-message">Blog yazıları yükleniyor...</p>
        ) : posts.length === 0 ? (
          <p className="empty-message">Henüz blog yazısı bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {posts.map((post) => {
              const postStatus = String(post.status || 'draft').toLowerCase();
              return (
                <div key={post.id} className="list-item">
                  <div>
                    <strong>{post.title}</strong>
                    <div className="item-meta">
                      Durum: {postStatus}
                      {post.slug ? ` • /blog/${post.slug}` : ''}
                    </div>
                    {post.excerpt && (
                      <div className="item-meta">{post.excerpt}</div>
                    )}
                  </div>

                  <div className="item-actions">
                    <span className="badge-role">{postStatus}</span>
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={submitting}
                      onClick={() => handleToggleStatus(post)}
                    >
                      {postStatus === 'published' ? 'Taslağa Al' : 'Yayınla'}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => onDeletePost(post.id)}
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