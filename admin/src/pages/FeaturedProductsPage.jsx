import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createStorefrontSection,
  deleteStorefrontSection,
  getAdminStorefrontSections,
  getFeaturedProducts,
  reorderFeaturedProducts,
  setProductFeatured,
  updateStorefrontSection,
} from '../services/api';

const AVAILABLE_PER_PAGE = 6;
const SECTIONS_PER_PAGE = 4;
const RELATED_EXCLUDED_KEY = 'admin_related_excluded_ids';

function getSectionKey(section) {
  return String(section?.section_key ?? section?.key ?? '').trim();
}

function loadExcludedRelatedIds() {
  try {
    const raw = localStorage.getItem(RELATED_EXCLUDED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveExcludedRelatedIds(ids) {
  try {
    localStorage.setItem(
      RELATED_EXCLUDED_KEY,
      JSON.stringify([...new Set(ids.map(String))])
    );
  } catch {
    return;
  }
}

function sortFeatured(items) {
  return [...items].sort((a, b) => {
    const orderA =
      a?.featured_order !== null && a?.featured_order !== undefined
        ? Number(a.featured_order)
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      b?.featured_order !== null && b?.featured_order !== undefined
        ? Number(b.featured_order)
        : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return (a?.id ?? 0) - (b?.id ?? 0);
  });
}

function sortSections(items) {
  return [...items].sort((a, b) => {
    const orderA =
      a?.sort_order !== null && a?.sort_order !== undefined
        ? Number(a.sort_order)
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      b?.sort_order !== null && b?.sort_order !== undefined
        ? Number(b.sort_order)
        : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return (a?.id ?? 0) - (b?.id ?? 0);
  });
}

export default function FeaturedProductsPage({ setError, setNotice }) {
  const [products, setProducts] = useState([]);
  const [sections, setSections] = useState([]);
  const [excludedRelatedIds, setExcludedRelatedIds] = useState(() =>
    loadExcludedRelatedIds()
  );
  const [selectedSectionKey, setSelectedSectionKey] = useState(null);
  const [sectionsPage, setSectionsPage] = useState(1);

  const [search, setSearch] = useState('');
  const [availablePage, setAvailablePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const draggedIdRef = useRef(null);

  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionKey, setNewSectionKey] = useState('product_detail_related');
  const [sectionBusy, setSectionBusy] = useState(false);

  const [editTitle, setEditTitle] = useState('');
  const [editActive, setEditActive] = useState(true);

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError?.('');
      setOrderError('');
      const res = await getFeaturedProducts();
      setProducts(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError?.(err.message || 'Ürünler yüklenemedi.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [setError]);

  const loadSections = useCallback(async () => {
    try {
      setSectionsLoading(true);
      const list = await getAdminStorefrontSections();
      const normalized = Array.isArray(list) ? sortSections(list) : [];
      setSections(normalized);

      const related = normalized.find(
        (s) => getSectionKey(s) === 'product_detail_related'
      );
      if (Array.isArray(related?.excluded_product_ids)) {
        const apiIds = related.excluded_product_ids.map(String);
        setExcludedRelatedIds(apiIds);
        saveExcludedRelatedIds(apiIds);
      }
    } catch (err) {
      setError?.(err?.message || 'Vitrinler yüklenemedi.');
      setSections([]);
    } finally {
      setSectionsLoading(false);
    }
  }, [setError]);

  useEffect(() => {
    loadProducts();
    loadSections();
  }, [loadProducts, loadSections]);

  const allShowcases = useMemo(() => {
    const byKey = new Map();
    for (const sec of sections) {
      const key = getSectionKey(sec);
      if (key) {
        byKey.set(key, sec);
      }
    }
    return sortSections(Array.from(byKey.values()));
  }, [sections]);

  const relatedSection = useMemo(
    () =>
      allShowcases.find((s) => getSectionKey(s) === 'product_detail_related') ||
      null,
    [allShowcases]
  );

  const sectionTotalPages = Math.max(
    1,
    Math.ceil(allShowcases.length / SECTIONS_PER_PAGE)
  );
  const safeSectionsPage = Math.min(sectionsPage, sectionTotalPages);

  const paginatedShowcases = useMemo(() => {
    const start = (safeSectionsPage - 1) * SECTIONS_PER_PAGE;
    return allShowcases.slice(start, start + SECTIONS_PER_PAGE);
  }, [allShowcases, safeSectionsPage]);

  const activeSection = useMemo(() => {
    if (!selectedSectionKey) return null;
    return (
      allShowcases.find((s) => getSectionKey(s) === String(selectedSectionKey)) ||
      null
    );
  }, [allShowcases, selectedSectionKey]);

  const activeKey = getSectionKey(activeSection);
  const isRelatedShowcase = activeKey === 'product_detail_related';

  const openSection = (section) => {
    const key = getSectionKey(section);
    setSelectedSectionKey(key);
    setEditTitle(section.title ?? section.name ?? '');
    setEditActive(Boolean(section.is_active ?? true));
    setSearch('');
    setAvailablePage(1);
  };

  const featuredProducts = useMemo(
    () => sortFeatured(products.filter((p) => Boolean(p?.is_featured))),
    [products]
  );

  const excludedSet = useMemo(
    () => new Set(excludedRelatedIds.map(String)),
    [excludedRelatedIds]
  );

  const relatedIncludedProducts = useMemo(
    () => products.filter((p) => !excludedSet.has(String(p.id))),
    [products, excludedSet]
  );

  const relatedExcludedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!excludedSet.has(String(p.id))) return false;
      if (!q) return true;
      const name = String(p?.name ?? p?.isim ?? '').toLowerCase();
      const slug = String(p?.slug ?? '').toLowerCase();
      return name.includes(q) || slug.includes(q);
    });
  }, [products, excludedSet, search]);

  const filteredAvailable = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (Boolean(p?.is_featured)) return false;
      if (!q) return true;
      const name = String(p?.name ?? p?.isim ?? '').toLowerCase();
      const slug = String(p?.slug ?? '').toLowerCase();
      return name.includes(q) || slug.includes(q);
    });
  }, [products, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAvailable.length / AVAILABLE_PER_PAGE)
  );
  const safePage = Math.min(availablePage, totalPages);

  const paginatedAvailable = useMemo(() => {
    const start = (safePage - 1) * AVAILABLE_PER_PAGE;
    return filteredAvailable.slice(start, start + AVAILABLE_PER_PAGE);
  }, [filteredAvailable, safePage]);

  async function handleToggleRelatedProduct(product, include) {
    if (!relatedSection?.id) {
      setError?.('product_detail_related vitrini bulunamadı.');
      return;
    }

    const idStr = String(product.id);
    const previousIds = excludedRelatedIds;
    const nextIds = include
      ? previousIds.filter((item) => String(item) !== idStr)
      : [...new Set([...previousIds, idStr])];

    setExcludedRelatedIds(nextIds);
    saveExcludedRelatedIds(nextIds);

    try {
      setBusyId(product.id);
      setError?.('');
      const numericIds = nextIds
        .map((val) => Number(val))
        .filter((val) => Number.isInteger(val) && val > 0);

      const updated = await updateStorefrontSection(relatedSection.id, {
        section_key: 'product_detail_related',
        excluded_product_ids: numericIds,
      });

      const savedIds = Array.isArray(updated?.excluded_product_ids)
        ? updated.excluded_product_ids.map(String)
        : nextIds;

      setExcludedRelatedIds(savedIds);
      saveExcludedRelatedIds(savedIds);
      setSections((prev) =>
        prev.map((s) =>
          getSectionKey(s) === 'product_detail_related'
            ? {
                ...s,
                ...(updated || {}),
                excluded_product_ids: savedIds.map(Number),
              }
            : s
        )
      );

      setNotice?.(
        include
          ? `${product.name ?? product.isim} Diğer Ürünlere Göz At vitrinine dahil edildi.`
          : `${product.name ?? product.isim} Diğer Ürünlere Göz At vitrininden çıkarıldı.`
      );
    } catch (err) {
      setExcludedRelatedIds(previousIds);
      saveExcludedRelatedIds(previousIds);
      setError?.(err?.message || 'Vitrin hariç listesi kaydedilemedi.');
    } finally {
      setBusyId(null);
    }
  }

  async function applyNewOrder(nextOrderedList) {
    const orderMap = new Map(
      nextOrderedList.map((item, idx) => [item.id, idx + 1])
    );
    const previousProducts = products;

    setOrderError('');
    setProducts((prev) =>
      prev.map((item) =>
        orderMap.has(item.id)
          ? { ...item, featured_order: orderMap.get(item.id) }
          : item
      )
    );

    try {
      setSavingOrder(true);
      setError?.('');
      await reorderFeaturedProducts(nextOrderedList.map((item) => item.id));
      setNotice?.('Vitrin görüntülenme sırası güncellendi.');
    } catch (err) {
      const msg = err?.message || 'Sıralama kaydedilemedi.';
      setProducts(previousProducts);
      setOrderError(msg);
      setError?.(msg);
    } finally {
      setSavingOrder(false);
    }
  }

  async function handleToggleFeatured(product, nextValue) {
    try {
      setBusyId(product.id);
      setError?.('');
      setOrderError('');
      setNotice?.('');

      const nextOrder = nextValue ? featuredProducts.length + 1 : null;
      const updated = await setProductFeatured(product.id, nextValue, nextOrder);
      const nextFeatured =
        updated?.is_featured !== undefined
          ? Boolean(updated.is_featured)
          : nextValue;

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                ...(updated || {}),
                is_featured: nextFeatured,
                featured_order: nextFeatured
                  ? (updated?.featured_order ?? nextOrder)
                  : null,
              }
            : item
        )
      );

      setNotice?.(
        nextFeatured
          ? `${product.name} vitrine eklendi.`
          : `${product.name} vitrinden çıkarıldı.`
      );
    } catch (err) {
      setError?.(err.message || 'Vitrin durumu güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDrop(targetId) {
    const sourceId = draggedIdRef.current ?? draggedId;
    draggedIdRef.current = null;
    setDraggedId(null);
    setDragOverId(null);

    if (!sourceId || sourceId === targetId) return;

    const currentOrder = [...featuredProducts];
    const fromIndex = currentOrder.findIndex((item) => item.id === sourceId);
    const toIndex = currentOrder.findIndex((item) => item.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const [moved] = currentOrder.splice(fromIndex, 1);
    currentOrder.splice(toIndex, 0, moved);

    await applyNewOrder(currentOrder);
  }

  async function handleMoveByStep(index, delta) {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= featuredProducts.length) return;

    const currentOrder = [...featuredProducts];
    const [moved] = currentOrder.splice(index, 1);
    currentOrder.splice(targetIndex, 0, moved);

    await applyNewOrder(currentOrder);
  }

  async function handleCreateSection(e) {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title || sectionBusy) return;

    const key = newSectionKey.trim() || 'custom_showcase';
    const payload = {
      title,
      section_key: key,
      limit: 12,
      is_active: true,
      sort_order: allShowcases.length + 1,
      excluded_product_ids: [],
    };

    try {
      setSectionBusy(true);
      setError?.('');
      const created = await createStorefrontSection(payload);
      const normalized = {
        ...payload,
        ...(created && typeof created === 'object' ? created : {}),
        section_key: getSectionKey(created) || key,
      };
      setSections((prev) => sortSections([...prev, normalized]));
      setNewSectionTitle('');
      setNotice?.('Yeni vitrin eklendi.');
    } catch (err) {
      setError?.(err?.message || 'Vitrin eklenemedi.');
    } finally {
      setSectionBusy(false);
    }
  }

  async function handleSaveActiveSection(e) {
    e.preventDefault();
    if (!activeSection || sectionBusy) return;

    const nextTitle = editTitle.trim() || activeSection.title;
    const nextActive = Boolean(editActive);

    try {
      setSectionBusy(true);
      setError?.('');
      const updated = await updateStorefrontSection(activeSection.id, {
        section_key: activeKey,
        title: nextTitle,
        is_active: nextActive,
      });

      setSections((prev) =>
        prev.map((s) =>
          getSectionKey(s) === activeKey
            ? {
                ...s,
                ...(updated || {}),
                title: nextTitle,
                is_active: nextActive,
              }
            : s
        )
      );
      setNotice?.('Vitrin ayarları kaydedildi.');
    } catch (err) {
      setError?.(err?.message || 'Vitrin ayarları kaydedilemedi.');
    } finally {
      setSectionBusy(false);
    }
  }

  async function handleDeleteSection(section) {
    const sectionId = section?.id;
    const key = getSectionKey(section);
    try {
      setSectionBusy(true);
      setError?.('');
      await deleteStorefrontSection(sectionId);
      setSections((prev) =>
        prev.filter(
          (item) =>
            String(item.id) !== String(sectionId) && getSectionKey(item) !== key
        )
      );
      if (selectedSectionKey === key) {
        setSelectedSectionKey(null);
      }
      setNotice?.('Vitrin silindi.');
    } catch (err) {
      setError?.(err?.message || 'Vitrin silinemedi.');
    } finally {
      setSectionBusy(false);
    }
  }

  if (!activeSection) {
    return (
      <div className="page-shell">
        <div className="page-header">
          <div>
            <h1 className="page-title">Vitrinler</h1>
            <p className="page-subtitle">
              Tüm vitrinleri listele, içine girip ürün kapsamı ve ayarlarını kontrol et.
            </p>
          </div>
          <div className="item-actions">
            <Link className="btn-secondary" to="/products">
              Tüm Ürünler
            </Link>
          </div>
        </div>

        <section className="card-panel" style={{ marginBottom: 16 }}>
          <h2 className="section-title">Yeni Vitrin Oluştur</h2>
          <form onSubmit={handleCreateSection} className="form-row-inline">
            <input
              type="text"
              placeholder="Vitrin adı (örn: Kampanya Vitrini)"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              required
            />
            <select
              value={newSectionKey}
              onChange={(e) => setNewSectionKey(e.target.value)}
            >
              <option value="home_featured">Ana Sayfa Öne Çıkanlar</option>
              <option value="product_detail_related">
                Ürün Detay — Diğer Ürünlere Göz At
              </option>
              <option value="custom_showcase">Özel Vitrin</option>
            </select>
            <button
              type="submit"
              className="btn-primary"
              disabled={sectionBusy || !newSectionTitle.trim()}
            >
              {sectionBusy ? 'Ekleniyor...' : 'Vitrin Ekle'}
            </button>
          </form>
        </section>

        <section className="card-panel">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <h2 className="section-title" style={{ margin: 0 }}>
              Kayıtlı Vitrinler ({allShowcases.length})
            </h2>
            <span className="item-meta">
              Sayfa {safeSectionsPage} / {sectionTotalPages}
            </span>
          </div>

          {sectionsLoading ? (
            <p className="status-message">Vitrinler yükleniyor...</p>
          ) : allShowcases.length === 0 ? (
            <p className="empty-message">
              Listede vitrin yok. Yukarıdan yeni vitrin ekleyebilirsin.
            </p>
          ) : (
            <div className="list-stack">
              {paginatedShowcases.map((section, idx) => {
                const key = getSectionKey(section) || 'home_featured';
                const isHome = key === 'home_featured';
                const isRelated = key === 'product_detail_related';
                return (
                  <div key={section.id ?? key} className="list-item">
                    <div>
                      <strong>
                        #{(safeSectionsPage - 1) * SECTIONS_PER_PAGE + idx + 1} •{' '}
                        {section.title ?? section.name}
                      </strong>
                      <div className="item-meta">
                        Anahtar: {key} • Durum:{' '}
                        {section.is_active ? 'Aktif' : 'Pasif'}
                        {isHome ? ` • ${featuredProducts.length} ürün` : ''}
                        {isRelated
                          ? ` • ${relatedIncludedProducts.length} / ${products.length} ürün dahil`
                          : ''}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => openSection(section)}
                      >
                        Yönet
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={sectionBusy}
                        onClick={() => handleDeleteSection(section)}
                      >
                        Sil
                      </button>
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
              disabled={safeSectionsPage <= 1}
              onClick={() => setSectionsPage((p) => Math.max(1, p - 1))}
            >
              Önceki
            </button>
            <span className="item-meta">
              Sayfa {safeSectionsPage} / {sectionTotalPages} • Toplam{' '}
              {allShowcases.length} vitrin
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={safeSectionsPage >= sectionTotalPages}
              onClick={() =>
                setSectionsPage((p) => Math.min(sectionTotalPages, p + 1))
              }
            >
              Sonraki
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {activeSection.title ?? activeSection.name ?? 'Vitrin Detayı'}
          </h1>
          <p className="page-subtitle">
            Anahtar: {activeKey} •{' '}
            {isRelatedShowcase
              ? 'Varsayılan olarak tüm ürünler dahil edilir; incelenen ürün otomatik gizlenir.'
              : 'Vitrin içi ürün ve ayar kontrolü.'}
          </p>
        </div>
        <div className="item-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setSelectedSectionKey(null)}
          >
            ← Vitrinlere Dön
          </button>
          <Link className="btn-secondary" to="/products">
            Tüm Ürünler
          </Link>
        </div>
      </div>

      <section className="card-panel" style={{ marginBottom: 16 }}>
        <h2 className="section-title">Vitrin Ayarları</h2>
        <form onSubmit={handleSaveActiveSection} className="form-row-inline">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Vitrin başlığı"
            required
          />
          <label className="filter-checkbox">
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
            />
            <span>Aktif</span>
          </label>
          <button type="submit" className="btn-primary" disabled={sectionBusy}>
            {sectionBusy ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </form>
      </section>

      {isRelatedShowcase ? (
        <>
          <section className="card-panel" style={{ marginBottom: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h2 className="section-title" style={{ margin: 0 }}>
                Vitrindeki Ürünler ({relatedIncludedProducts.length})
              </h2>
              <span className="item-meta">
                Sıralama yok — aktif ürün detayda otomatik hariç tutulur
              </span>
            </div>

            {loading ? (
              <p className="status-message">Yükleniyor...</p>
            ) : relatedIncludedProducts.length === 0 ? (
              <p className="empty-message">
                Vitrinde ürün yok. Aşağıdan ürün dahil edebilirsin.
              </p>
            ) : (
              <div className="list-stack">
                {relatedIncludedProducts.map((product) => (
                  <div key={product.id} className="list-item">
                    <div>
                      <strong>{product.name ?? product.isim}</strong>
                      <div className="item-meta">
                        {product.price} TL
                        {product.slug ? ` • /${product.slug}` : ''}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={busyId === product.id}
                        onClick={() => handleToggleRelatedProduct(product, false)}
                      >
                        {busyId === product.id ? 'İşleniyor...' : 'Vitrinden Çıkar'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card-panel">
            <div className="form-row-inline" style={{ marginBottom: 16 }}>
              <input
                type="text"
                placeholder="Vitrine geri eklemek için çıkarılan ürün ara..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-grow-wide"
              />
            </div>

            {relatedExcludedProducts.length === 0 ? (
              <p className="empty-message">
                Çıkarılmış ürün bulunmuyor. Tüm ürünler vitrine dahil.
              </p>
            ) : (
              <div className="list-stack">
                {relatedExcludedProducts.map((product) => (
                  <div key={product.id} className="list-item">
                    <div>
                      <strong>{product.name ?? product.isim}</strong>
                      <div className="item-meta">
                        {product.price} TL
                        {product.slug ? ` • /${product.slug}` : ''}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busyId === product.id}
                        onClick={() => handleToggleRelatedProduct(product, true)}
                      >
                        {busyId === product.id ? 'İşleniyor...' : 'Vitrine Dahil Et'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <section className="card-panel" style={{ marginBottom: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <h2 className="section-title" style={{ margin: 0 }}>
                Vitrindeki Ürünler ({featuredProducts.length})
              </h2>
              <span className="item-meta">
                {savingOrder ? 'Sıra kaydediliyor...' : 'Sıralamak için sürükleyip bırak'}
              </span>
            </div>

            {orderError && (
              <div className="error-banner" style={{ marginBottom: 12 }}>
                Sıra kaydedilemedi: {orderError}
              </div>
            )}

            {loading ? (
              <p className="status-message">Yükleniyor...</p>
            ) : featuredProducts.length === 0 ? (
              <p className="empty-message">
                Vitrinde ürün yok. Aşağıdan ürün ekleyebilirsin.
              </p>
            ) : (
              <div className="list-stack">
                {featuredProducts.map((product, index) => {
                  const isDragOver =
                    dragOverId === product.id && draggedId !== product.id;
                  return (
                    <div
                      key={product.id}
                      className="list-item"
                      draggable={!savingOrder}
                      onDragStart={(e) => {
                        draggedIdRef.current = product.id;
                        setDraggedId(product.id);
                        try {
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(product.id));
                        } catch {
                          return;
                        }
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        try {
                          e.dataTransfer.dropEffect = 'move';
                        } catch {
                          return;
                        }
                        if (dragOverId !== product.id) setDragOverId(product.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === product.id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDrop(product.id);
                      }}
                      onDragEnd={() => {
                        draggedIdRef.current = null;
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      style={{
                        cursor: savingOrder ? 'wait' : 'grab',
                        opacity: draggedId === product.id ? 0.5 : 1,
                        outline: isDragOver ? '2px dashed #3b82f6' : 'none',
                        outlineOffset: 2,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span
                          aria-hidden="true"
                          style={{ opacity: 0.6, fontSize: 18, userSelect: 'none' }}
                          title="Sürükle ve sırala"
                        >
                          ⠿
                        </span>
                        <span
                          className="badge-role"
                          style={{ minWidth: 32, textAlign: 'center' }}
                        >
                          #{index + 1}
                        </span>
                        <div>
                          <strong>{product.name ?? product.isim}</strong>
                          <div className="item-meta">
                            {product.price} TL
                            {product.slug ? ` • /${product.slug}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="item-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={index === 0 || savingOrder}
                          onClick={() => handleMoveByStep(index, -1)}
                          title="Yukarı taşı"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={
                            index === featuredProducts.length - 1 || savingOrder
                          }
                          onClick={() => handleMoveByStep(index, 1)}
                          title="Aşağı taşı"
                        >
                          ↓
                        </button>
                        <Link
                          className="btn-secondary"
                          to={`/products/${product.id}/edit`}
                        >
                          Düzenle
                        </Link>
                        <button
                          type="button"
                          className="btn-danger"
                          disabled={busyId === product.id || savingOrder}
                          onClick={() => handleToggleFeatured(product, false)}
                        >
                          {busyId === product.id
                            ? 'İşleniyor...'
                            : 'Vitrinden Çıkar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card-panel">
            <div className="form-row-inline" style={{ marginBottom: 16 }}>
              <input
                type="text"
                placeholder="Vitrine eklemek için ürün ara..."
                value={search}
                onChange={(e) => {
                  setAvailablePage(1);
                  setSearch(e.target.value);
                }}
                className="flex-grow-wide"
              />
            </div>

            {loading ? (
              <p className="status-message">Ürünler yükleniyor...</p>
            ) : paginatedAvailable.length === 0 ? (
              <p className="empty-message">Eklenecek ürün bulunamadı.</p>
            ) : (
              <div className="list-stack">
                {paginatedAvailable.map((product) => (
                  <div key={product.id} className="list-item">
                    <div>
                      <strong>{product.name ?? product.isim}</strong>
                      <div className="item-meta">
                        {product.price} TL
                        {product.slug ? ` • /${product.slug}` : ''}
                      </div>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busyId === product.id}
                        onClick={() => handleToggleFeatured(product, true)}
                      >
                        {busyId === product.id ? 'İşleniyor...' : 'Vitrine Ekle'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="item-actions" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={safePage <= 1}
                onClick={() => setAvailablePage((p) => Math.max(1, p - 1))}
              >
                Önceki
              </button>
              <span className="item-meta">
                Sayfa {safePage} / {totalPages} • Toplam {filteredAvailable.length}{' '}
                ürün
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setAvailablePage((p) => Math.min(totalPages, p + 1))
                }
              >
                Sonraki
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}