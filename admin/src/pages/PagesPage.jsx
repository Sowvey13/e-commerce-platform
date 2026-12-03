import { useState } from 'react';

export default function PagesPage({
  pages,
  loading,
  submitting,
  canDelete = true,
  onCreatePage,
  onUpdatePage,
  onDeletePage,
}) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const payload = {
      title: title.trim(),
      content: content.trim(),
    };
    if (slug.trim()) payload.slug = slug.trim();

    const ok = await onCreatePage(payload);
    if (ok) {
      setTitle('');
      setSlug('');
      setContent('');
    }
  };

  const startEdit = (pageItem) => {
    setEditingId(pageItem.id);
    setEditTitle(pageItem.title ?? '');
    setEditContent(pageItem.content ?? '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditContent('');
  };

  const handleEditSave = async (e, pageId) => {
    e.preventDefault();
    const ok = await onUpdatePage(pageId, {
      title: editTitle.trim(),
      content: editContent.trim(),
    });
    if (ok) {
      cancelEdit();
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Statik Sayfalar</h1>
          <p className="page-subtitle">
            KVKK, Gizlilik Politikası ve Mesafeli Satış Sözleşmesi gibi kurumsal sayfaları yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Statik Sayfa</h2>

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

          <button type="submit" disabled={submitting}>
            {submitting ? 'Kaydediliyor...' : 'Sayfayı Kaydet'}
          </button>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Kayıtlı Sayfalar ({pages.length})</h2>

        {loading ? (
          <p className="status-message">Sayfalar yükleniyor...</p>
        ) : pages.length === 0 ? (
          <p className="empty-message">Henüz statik sayfa bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {pages.map((pageItem) => {
              const isEditing = editingId === pageItem.id;
              return (
                <div key={pageItem.id} className="list-item">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleEditSave(e, pageItem.id)}
                      className="form-grid flex-grow-wide"
                    >
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        required
                      />
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        required
                      />
                      <div className="item-actions">
                        <button type="submit" disabled={submitting}>
                          Kaydet
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={cancelEdit}
                        >
                          İptal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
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
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => startEdit(pageItem)}
                        >
                          Düzenle
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => onDeletePage(pageItem.id)}
                          >
                            Sil
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}