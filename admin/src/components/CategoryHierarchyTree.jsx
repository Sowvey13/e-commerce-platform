import { useMemo } from 'react';
import { Link } from 'react-router-dom';

function buildAncestorChain(categoryId, allCategories, currentParentId) {
  const byId = new Map(allCategories.map((c) => [String(c.id), c]));
  const chain = [];
  const visited = new Set([String(categoryId)]);

  let cursorId =
    currentParentId !== '' && currentParentId !== null && currentParentId !== undefined
      ? String(currentParentId)
      : '';

  while (cursorId && !visited.has(cursorId)) {
    visited.add(cursorId);
    const parent = byId.get(cursorId);
    if (!parent) break;
    chain.unshift(parent);
    cursorId = parent.parent_id ? String(parent.parent_id) : '';
  }

  return chain;
}

export default function CategoryHierarchyTree({
  categoryId,
  categoryName,
  selectedParentId,
  categories = [],
  products = [],
}) {
  const { ancestors, children, categoryProducts } = useMemo(() => {
    const safeCategories = Array.isArray(categories) ? categories : [];
    const safeProducts = Array.isArray(products) ? products : [];

    const ancestorsChain = buildAncestorChain(
      categoryId,
      safeCategories,
      selectedParentId
    );

    const directChildren = safeCategories.filter(
      (c) => String(c.parent_id ?? '') === String(categoryId)
    );

    const matchedProducts = safeProducts.filter((p) => {
      const pid = p.category_id ?? p.category?.id;
      return String(pid ?? '') === String(categoryId);
    });

    return {
      ancestors: ancestorsChain,
      children: directChildren,
      categoryProducts: matchedProducts,
    };
  }, [categoryId, selectedParentId, categories, products]);

  const currentLabel = categoryName?.trim() || `Kategori #${categoryId}`;

  return (
    <section className="card-panel cat-tree-panel" aria-label="Kategori Ağacı">
      <div className="cat-tree-header">
        <div>
          <h2 className="cat-tree-title">Kategori & Ürün Ağacı</h2>
          <p className="item-meta">
            Üst kategori seçimine göre canlı önizleme • {children.length} alt kategori •{' '}
            {categoryProducts.length} ürün
          </p>
        </div>
      </div>

      <div className="cat-tree-canvas">
        {ancestors.length > 0 && (
          <div className="cat-tree-ancestors">
            {ancestors.map((parent, idx) => (
              <div key={parent.id} className="cat-tree-branch-row">
                <span className="cat-tree-dot is-parent" aria-hidden="true" />
                <Link to={`/categories/${parent.id}/edit`} className="cat-tree-node is-parent">
                  <span className="cat-tree-tag">
                    {idx === 0 ? 'Kök / Üst' : 'Üst'}
                  </span>
                  <strong>{parent.name ?? parent.isim ?? `Kategori #${parent.id}`}</strong>
                </Link>
                <span className="cat-tree-connector" aria-hidden="true" />
              </div>
            ))}
          </div>
        )}

        <div className="cat-tree-current-wrap">
          <div className="cat-tree-node is-current">
            <span className="cat-tree-dot is-current" aria-hidden="true" />
            <div>
              <span className="cat-tree-tag">Aktif Kategori</span>
              <strong>{currentLabel}</strong>
            </div>
          </div>
        </div>

        {(children.length > 0 || categoryProducts.length > 0) && (
          <div className="cat-tree-children-grid">
            {children.length > 0 && (
              <div className="cat-tree-column">
                <div className="cat-tree-column-title">Alt Kategoriler</div>
                <ul className="cat-tree-list">
                  {children.map((child) => (
                    <li key={child.id} className="cat-tree-item">
                      <span className="cat-tree-line" aria-hidden="true" />
                      <span className="cat-tree-dot is-child" aria-hidden="true" />
                      <Link
                        to={`/categories/${child.id}/edit`}
                        className="cat-tree-link"
                      >
                        {child.name ?? child.isim ?? `Kategori #${child.id}`}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {categoryProducts.length > 0 && (
              <div className="cat-tree-column">
                <div className="cat-tree-column-title">Bu Kategorideki Ürünler</div>
                <ul className="cat-tree-list">
                  {categoryProducts.map((product) => (
                    <li key={product.id} className="cat-tree-item">
                      <span className="cat-tree-line" aria-hidden="true" />
                      <span className="cat-tree-dot is-product" aria-hidden="true" />
                      <Link
                        to={`/products/${product.id}`}
                        className="cat-tree-link"
                      >
                        <span>{product.name ?? product.isim ?? `Ürün #${product.id}`}</span>
                        <span className="cat-tree-price">
                          {product.price ?? product.fiyat ?? ''} TL
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {children.length === 0 && categoryProducts.length === 0 && (
          <p className="empty-message" style={{ marginTop: 12 }}>
            Bu kategoriye bağlı alt kategori veya ürün bulunmuyor.
          </p>
        )}
      </div>
    </section>
  );
}