import { useState } from 'react';

export default function ProductsPage({
  products,
  categories,
  loading,
  submitting,
  canDelete = true,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDiscountPrice, setEditDiscountPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onCreateProduct({
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      price,
      discountPrice,
      stock,
      categoryId,
      imageUrl: imageUrl.trim(),
    });

    if (ok) {
      setName('');
      setSlug('');
      setDescription('');
      setPrice('');
      setDiscountPrice('');
      setStock('');
      setCategoryId('');
      setImageUrl('');
    }
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setEditName(product.name ?? product.isim ?? '');
    setEditDescription(product.description ?? product.aciklama ?? '');
    setEditPrice(product.price ?? product.fiyat ?? '');
    setEditDiscountPrice(product.discount_price ?? product.indirimli_fiyat ?? '');
    setEditStock(product.stock ?? product.stok ?? 0);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditDescription('');
    setEditPrice('');
    setEditDiscountPrice('');
    setEditStock('');
  };

  const handleEditSave = async (e, productId) => {
    e.preventDefault();
    const payload = {
      name: editName.trim(),
      description: editDescription.trim(),
      price: Number(editPrice),
      stock: Number(editStock),
      discount_price:
        editDiscountPrice === '' || editDiscountPrice === null
          ? null
          : Number(editDiscountPrice),
    };
    const ok = await onUpdateProduct(productId, payload);
    if (ok) {
      cancelEdit();
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ürün Yönetimi</h1>
          <p className="page-subtitle">
            Yeni ürün ekle, fiyat/indirim/stok bilgilerini güncelle ve mevcut ürünleri yönet.
          </p>
        </div>
      </div>

      <section className="card-panel">
        <h2 className="section-title">Yeni Ürün Ekle</h2>

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-row-inline">
            <input
              type="text"
              placeholder="Ürün adı (örn: Kablosuz Mouse)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-grow-wide"
            />
            <input
              type="text"
              placeholder="Slug (opsiyonel, örn: kablosuz-mouse)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="flex-grow-select"
            />
          </div>

          <div className="form-row-inline">
            <input
              type="number"
              step="0.01"
              placeholder="Fiyat (TL)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="flex-grow-input"
            />

            <input
              type="number"
              step="0.01"
              placeholder="İndirimli fiyat (opsiyonel)"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              className="flex-grow-input"
            />

            <input
              type="number"
              placeholder="Stok adedi"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="flex-grow-input"
            />

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="flex-grow-select"
            >
              <option value="">Kategori seç (opsiyonel)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name ?? cat.isim ?? `Kategori #${cat.id}`}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Görsel URL (opsiyonel, örn: /images/urun.jpeg)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />

          <textarea
            placeholder="Ürün açıklaması (opsiyonel)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <button type="submit" disabled={submitting}>
            {submitting ? 'Ekleniyor...' : 'Ürünü Kaydet'}
          </button>
        </form>
      </section>

      <section className="card-panel">
        <h2 className="section-title">Mevcut Ürünler ({products.length})</h2>

        {loading ? (
          <p className="status-message">Ürünler yükleniyor...</p>
        ) : products.length === 0 ? (
          <p className="empty-message">Henüz ürün bulunmuyor.</p>
        ) : (
          <div className="list-stack">
            {products.map((product) => {
              const isEditing = editingId === product.id;
              const currentPrice = product.price ?? product.fiyat;
              const currentDiscount = product.discount_price ?? product.indirimli_fiyat;
              const currentStock = product.stock ?? product.stok ?? 0;

              return (
                <div key={product.id} className="list-item">
                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleEditSave(e, product.id)}
                      className="form-grid flex-grow-wide"
                    >
                      <div className="form-row-inline">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Ürün adı"
                          className="flex-grow-wide"
                          required
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder="Fiyat"
                          className="flex-grow-input"
                          required
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={editDiscountPrice}
                          onChange={(e) => setEditDiscountPrice(e.target.value)}
                          placeholder="İndirimli fiyat"
                          className="flex-grow-input"
                        />
                        <input
                          type="number"
                          value={editStock}
                          onChange={(e) => setEditStock(e.target.value)}
                          placeholder="Stok"
                          className="flex-grow-input"
                          required
                        />
                      </div>
                      <textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Ürün açıklaması"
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
                      <div>
                        <strong>{product.name ?? product.isim}</strong>
                        <div className="item-meta">
                          {currentPrice} TL
                          {currentDiscount !== null && currentDiscount !== undefined && currentDiscount !== ''
                            ? ` • İndirimli: ${currentDiscount} TL`
                            : ''}{' '}
- Stok: {currentStock} adet
                          {product.slug ? ` • /${product.slug}` : ''}
                        </div>
                      </div>

                      <div className="item-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => startEdit(product)}
                        >
                          Düzenle
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => onDeleteProduct(product.id)}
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