import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CategoryHierarchyTree from '../components/CategoryHierarchyTree';
import {
  createCategory,
  deleteCategory,
  getCategories,
  getProducts,
  updateCategory,
} from '../services/api';

export default function CategoriesPage({
  mode = 'list',
  isAdmin = false,
  setError,
  setNotice,
}) {
  const navigate = useNavigate();
  const { id } = useParams();

  const [categories, setCategories] = useState([]);
  const [categoryProducts, setCategoryProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingTreeProducts, setLoadingTreeProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');

  const loadCategoriesList = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      const list = await getCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      setError?.(err.message || 'Kategoriler yüklenemedi.');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, [setError]);

  const loadCategoryProducts = useCallback(async (categoryId) => {
    if (!categoryId) {
      setCategoryProducts([]);
      return;
    }

    try {
      setLoadingTreeProducts(true);
      const res = await getProducts({
        category_id: categoryId,
        per_page: 100,
      });
      const items = Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res)
          ? res
          : [];
      setCategoryProducts(items);
    } catch {
      setCategoryProducts([]);
    } finally {
      setLoadingTreeProducts(false);
    }
  }, []);

  useEffect(() => {
    loadCategoriesList();
  }, [loadCategoriesList]);

  useEffect(() => {
    if (mode === 'edit' && id) {
      loadCategoryProducts(id);
    } else {
      setCategoryProducts([]);
    }
  }, [mode, id, loadCategoryProducts]);

  useEffect(() => {
    if (mode !== 'edit' || !id || categories.length === 0) return;
    const found = categories.find((item) => String(item.id) === String(id));
    if (!found) return;
    setName(found.name ?? found.isim ?? '');
    setSlug(found.slug ?? '');
    setParentId(found.parent_id ?? '');
  }, [mode, id, categories]);

  const categoryMap = useMemo(
    () =>
      new Map(
        categories.map((c) => [String(c.id), c.name ?? c.isim ?? `Kategori #${c.id}`])
      ),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => {
      const title = String(c.name ?? c.isim ?? '').toLowerCase();
      const itemSlug = String(c.slug ?? '').toLowerCase();
      return title.includes(q) || itemSlug.includes(q);
    });
  }, [categories, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError?.('');
    setNotice?.('');

    if (!name.trim()) {
      setError?.('Lütfen bir kategori adı gir.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        parent_id: parentId ? Number(parentId) : null,
      };
      if (slug.trim()) payload.slug = slug.trim();

      if (mode === 'edit' && id) {
        await updateCategory(id, payload);
        setNotice?.('Kategori güncellendi.');
      } else {
        await createCategory(payload);
        setNotice?.('Yeni kategori oluşturuldu.');
      }
      navigate('/categories');
    } catch (err) {
      setError?.(err.message || 'Kategori kaydedilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (targetId) => {
    if (!isAdmin) {
      setError?.('Kategori silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }
    try {
      setError?.('');
      setNotice?.('');
      await deleteCategory(targetId);
      setNotice?.('Kategori silindi.');
      await loadCategoriesList();
    } catch (err) {
      setError?.(err.message || 'Kategori silinemedi.');
    }
  };

  if (mode === 'create' || mode === 'edit') {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              {mode === 'edit' ? `Kategori Düzenle #${id}` : 'Yeni Kategori Ekle'}
            </h1>
            <p className="page-subtitle">Hiyerarşik kategori bilgilerini yönet.</p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to="/categories">
              Listeye Dön
            </Link>
          </div>
        </div>

        <section className="card-panel">
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-row-inline">
              <input
                type="text"
                placeholder="Kategori adı (örn: Spor & Outdoor)"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="flex-grow-select"
              >
                <option value="">Üst kategori yok (Ana kategori)</option>
                {categories
                  .filter((item) => String(item.id) !== String(id))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name ?? item.isim ?? `Kategori #${item.id}`}
                    </option>
                  ))}
              </select>
            </div>

            <div className="item-actions">
              <button type="submit" disabled={submitting}>
                {submitting ? 'Kaydediliyor...' : 'Kaydet'}
              </button>
              <Link className="btn-secondary" to="/categories">
                İptal
              </Link>
            </div>
          </form>
        </section>

        {mode === 'edit' && id && (
          <CategoryHierarchyTree
            categoryId={id}
            categoryName={name}
            selectedParentId={parentId}
            categories={categories}
            products={categoryProducts}
            loadingProducts={loadingTreeProducts}
          />
        )}
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Kategori Yönetimi</h1>
          <p className="page-subtitle">
            Toplam {filteredCategories.length} kategori • Hiyerarşik yapı
          </p>
        </div>
        <div className="item-actions">
          <Link className="btn-primary" to="/categories/create">
            Yeni Kategori Ekle
          </Link>
        </div>
      </div>

      <section className="card-panel">
        <div className="form-row-inline" style={{ marginBottom: 16 }}>
          <input
            type="text"
            placeholder="Kategori adı veya slug ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-grow-wide"
          />
        </div>

        {loading ? (
          <p className="status-message">Kategoriler yükleniyor...</p>
        ) : filteredCategories.length === 0 ? (
          <p className="empty-message">Kategori bulunamadı.</p>
        ) : (
          <div className="list-stack">
            {filteredCategories.map((cat) => {
              const parentLabel = cat.parent_id
                ? categoryMap.get(String(cat.parent_id)) || `#${cat.parent_id}`
                : null;

              return (
                <div key={cat.id} className="list-item">
                  <div>
                    <strong>{cat.name ?? cat.isim ?? `Kategori #${cat.id}`}</strong>
                    <div className="item-meta">
                      {parentLabel ? `Üst Kategori: ${parentLabel}` : 'Ana Kategori'}
                      {cat.slug ? ` • /${cat.slug}` : ''}
                    </div>
                  </div>

                  <div className="item-actions">
                    <Link className="btn-secondary" to={`/categories/${cat.id}/edit`}>
                      Düzenle
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(cat.id)}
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