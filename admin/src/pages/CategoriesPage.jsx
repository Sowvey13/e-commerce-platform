import { useState } from 'react';

export default function CategoriesPage({
  categories,
  categorySubmitting,
  canDelete = true,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
}) {
  const [categoryName, setCategoryName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editParentId, setEditParentId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onCreateCategory({
      name: categoryName.trim(),
      slug: slug.trim(),
      parentId,
    });
    if (ok) {
      setCategoryName('');
      setSlug('');
      setParentId('');
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditName(cat.name ?? cat.isim ?? '');
    setEditSlug(cat.slug ?? '');
    setEditParentId(cat.parent_id ?? '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditSlug('');
    setEditParentId('');
  };

  const handleEditSave = async (e, categoryId) => {
    e.preventDefault();
    const payload = {
      name: editName.trim(),
      parent_id: editParentId ? Number(editParentId) : null,
    };
    if (editSlug.trim()) {
      payload.slug = editSlug.trim();
    }
    const ok = await onUpdateCategory(categoryId, payload);
    if (ok) {
      cancelEdit();
    }
  };

  const categoryMap = new Map(
    categories.map((c) => [String(c.id), c.name ?? c.isim ?? `Kategori #${c.id}`])
  );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kategori Yönetimi</h1>
          <p className="page-subtitle">
            Hiyerarşik kategorileri oluştur, düzenle ve yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Kategori Ekle</h2>

        <form onSubmit={handleSubmit} className="form-row-inline">
          <input
            type="text"
            placeholder="Yeni kategori adı (örn: Spor & Outdoor)"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            className="flex-grow-wide"
          />

          <input
            type="text"
            placeholder="Slug (opsiyonel)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="flex-grow-input"
          />

          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="flex-grow-select"
          >
            <option value="">Üst kategori yok (Ana kategori)</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name ?? cat.isim ?? `Kategori #${cat.id}`}
              </option>
            ))}
          </select>

          <button type="submit" disabled={categorySubmitting}>
            {categorySubmitting ? 'Ekleniyor...' : 'Kategori Ekle'}
          </button>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Kategoriler ({categories.length})</h2>

        {categories.length === 0 ? (
          <p className="empty-message">Henüz kategori bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {categories.map((cat) => {
              const isEditing = editingId === cat.id;
              const parentLabel = cat.parent_id
                ? categoryMap.get(String(cat.parent_id)) || `#${cat.parent_id}`
                : null;

              return (
                <div key={cat.id} className="list-item">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleEditSave(e, cat.id)}
                      className="form-row-inline flex-grow-wide"
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Kategori adı"
                        className="flex-grow-wide"
                        required
                      />
                      <input
                        type="text"
                        value={editSlug}
                        onChange={(e) => setEditSlug(e.target.value)}
                        placeholder="Slug"
                        className="flex-grow-input"
                      />
                      <select
                        value={editParentId}
                        onChange={(e) => setEditParentId(e.target.value)}
                        className="flex-grow-select"
                      >
                        <option value="">Üst kategori yok</option>
                        {categories
                          .filter((item) => item.id !== cat.id)
                          .map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name ?? item.isim ?? `Kategori #${item.id}`}
                            </option>
                          ))}
                      </select>
                      <button type="submit" disabled={categorySubmitting}>
                        Kaydet
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={cancelEdit}
                      >
                        İptal
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <strong>{cat.name ?? cat.isim ?? `Kategori #${cat.id}`}</strong>
                        <div className="item-meta">
                          {parentLabel ? `Üst Kategori: ${parentLabel}` : 'Ana Kategori'}
                          {cat.slug ? ` • /${cat.slug}` : ''}
                        </div>
                      </div>

                      <div className="item-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => startEdit(cat)}
                        >
                          Düzenle
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => onDeleteCategory(cat.id)}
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