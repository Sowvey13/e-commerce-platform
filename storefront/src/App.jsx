import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  addFavorite,
  addToCart,
  cancelOrder,
  createAddress,
  createOrder,
  deleteAddress,
  getAddresses,
  getBanners,
  getCart,
  getCategories,
  getCurrentUser,
  getFavorites,
  getOrders,
  getProducts,
  getSavedCartToken,
  loginUser,
  logoutUser,
  mergeGuestCart,
  moveFavoriteToCart,
  payOrder,
  registerUser,
  removeCartItem,
  removeFavorite,
  sendVerificationEmail,
  updateAddress,
  updateCartItem,
  updateProfile,
  verifyEmail,
} from './services/api';
import NavBar from './components/NavBar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import FavoritesPage from './pages/FavoritesPage';
import BlogPage from './pages/BlogPage';
import StaticPage from './pages/StaticPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import AddressesPage from './pages/AddressesPage';
import OrdersPage from './pages/OrdersPage';

function extractCartItems(cartData) {
  if (Array.isArray(cartData?.items)) return cartData.items;
  if (Array.isArray(cartData?.cart_items)) return cartData.cart_items;
  if (Array.isArray(cartData)) return cartData;
  return [];
}

function getCartItemKey(item) {
  return (
    item.product_variant_id ??
    item.variant?.id ??
    item.product_id ??
    item.product?.id ??
    item.id
  );
}

function isUserEmailVerified(user) {
  if (!user) return false;
  return Boolean(
    user.email_verified_at ||
      user.is_email_verified ||
      user.is_verified ||
      user.verified_at ||
      user.email_verified
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('mvp_theme') || 'dark';
  });
  const [products, setProducts] = useState([]);
  const [paginationMeta, setPaginationMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [cartItems, setCartItems] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [user, setUser] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mvp_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  async function refreshCart() {
    try {
      const cartData = await getCart();
      setCartItems(extractCartItems(cartData));
    } catch {
      return;
    }
  }

  async function refreshAddresses(activeUser = user) {
    if (!activeUser) {
      setAddresses([]);
      return;
    }

    try {
      setAddressesLoading(true);
      const list = await getAddresses();
      setAddresses(list);
    } catch {
      setAddresses([]);
    } finally {
      setAddressesLoading(false);
    }
  }

  async function refreshOrders(activeUser = user) {
    if (!activeUser) {
      setOrders([]);
      return;
    }

    try {
      setOrdersLoading(true);
      const list = await getOrders();
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }

  async function refreshFavorites(activeUser = user) {
    if (!activeUser) {
      setFavorites([]);
      return;
    }

    try {
      const list = await getFavorites();
      setFavorites(list);
    } catch {
      setFavorites([]);
    }
  }

  const refreshProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const { items, meta } = await getProducts({
        categoryId: selectedCategory,
        search: searchTerm,
        minPrice,
        maxPrice,
        inStock: inStockOnly,
        sort: sortBy,
        page: currentPage,
      });
      setProducts(items);
      setPaginationMeta(meta);
    } catch (err) {
      setError(err.message || 'API bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  }, [
    selectedCategory,
    searchTerm,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
    currentPage,
  ]);

  useEffect(() => {
    async function loadInitialMeta() {
      try {
        const [categoryList, bannerList] = await Promise.allSettled([
          getCategories(),
          getBanners(),
        ]);
        if (categoryList.status === 'fulfilled') setCategories(categoryList.value);
        if (bannerList.status === 'fulfilled') setBanners(bannerList.value);
      } catch {
        return;
      }

      const currentUser = await getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await Promise.all([
          refreshAddresses(currentUser),
          refreshOrders(currentUser),
          refreshFavorites(currentUser),
        ]);
      }

      await refreshCart();
    }

    loadInitialMeta();
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const cartCount = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity ?? item.qty ?? 1),
    0
  );

  const emailVerified = isUserEmailVerified(user);

  const handleLogin = async (credentials) => {
    try {
      setAuthLoading(true);
      setNotice('');
      const guestToken = getSavedCartToken();
      const authData = await loginUser(credentials);
      const freshUser = (await getCurrentUser()) || authData.user || null;
      setUser(freshUser);

      if (guestToken) {
        await mergeGuestCart(guestToken);
      }

      await Promise.all([
        refreshCart(),
        refreshAddresses(freshUser),
        refreshOrders(freshUser),
        refreshFavorites(freshUser),
      ]);
      setNotice('Giriş yapıldı.');
      return true;
    } catch (err) {
      setNotice(err.message || 'Giriş yapılamadı.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (payload) => {
    try {
      setAuthLoading(true);
      setNotice('');
      const guestToken = getSavedCartToken();
      const authData = await registerUser(payload);
      const registeredUser = authData.user || null;
      setUser(registeredUser);

      if (guestToken) {
        await mergeGuestCart(guestToken);
      }

      await Promise.all([
        refreshCart(),
        refreshAddresses(registeredUser),
        refreshOrders(registeredUser),
        refreshFavorites(registeredUser),
      ]);
      setNotice('Kayıt başarılı, giriş yapıldı.');
      return true;
    } catch (err) {
      setNotice(err.message || 'Kayıt olunamadı.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      setAuthLoading(true);
      await logoutUser();
      setUser(null);
      setAddresses([]);
      setOrders([]);
      setFavorites([]);
      await refreshCart();
      setNotice('Çıkış yapıldı.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateProfile = async (payload) => {
    try {
      setNotice('');
      const cleanPayload = {};
      if (payload.name && payload.name !== user?.name) {
        cleanPayload.name = payload.name;
      }
      if (payload.email && payload.email !== user?.email) {
        cleanPayload.email = payload.email;
      }

      if (Object.keys(cleanPayload).length === 0) {
        setNotice('Değişiklik yapılmadı.');
        return;
      }

      const updatedUser = await updateProfile(cleanPayload);
      if (updatedUser) {
        setUser((prev) => ({ ...prev, ...updatedUser }));
      }
      setNotice('Profil bilgileri güncellendi.');
    } catch (err) {
      setNotice(err.message || 'Profil güncellenemedi.');
    }
  };

  const handleSendVerificationEmail = async () => {
    try {
      setNotice('');
      const res = await sendVerificationEmail();
      setNotice(res.message || 'Doğrulama kodu gönderildi.');
      return true;
    } catch (err) {
      setNotice(err.message || 'Doğrulama kodu gönderilemedi.');
      return false;
    }
  };

  const handleVerifyEmail = async (code) => {
    try {
      setNotice('');
      const verifiedPayload = await verifyEmail(code);
      const freshUser =
        (await getCurrentUser()) ||
        (verifiedPayload && typeof verifiedPayload === 'object'
          ? verifiedPayload.user ?? verifiedPayload
          : null);

      if (freshUser) {
        setUser((prev) => ({
          ...prev,
          ...freshUser,
          email_verified_at:
            freshUser.email_verified_at ??
            prev?.email_verified_at ??
            new Date().toISOString(),
          is_email_verified: true,
          is_verified: true,
        }));

        await Promise.allSettled([
          refreshAddresses(freshUser),
          refreshOrders(freshUser),
          refreshFavorites(freshUser),
        ]);
      } else {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                email_verified_at:
                  prev.email_verified_at ?? new Date().toISOString(),
                is_email_verified: true,
                is_verified: true,
              }
            : prev
        );
      }

      setNotice('E-posta adresiniz doğrulandı.');
      return true;
    } catch (err) {
      setNotice(err.message || 'E-posta doğrulanamadı.');
      return false;
    }
  };

  const handleAddToCart = async (product, quantity = 1, variantId = null) => {
    try {
      setNotice('');
      const updatedCart = await addToCart(product.id, quantity, variantId);
      setCartItems(extractCartItems(updatedCart));
      setNotice(`${product.name ?? product.isim} sepete eklendi.`);
    } catch (err) {
      setNotice(err.message || 'Sepete eklenirken hata oluştu.');
    }
  };

  const handleQuantityChange = async (itemOrProductId, nextQty) => {
    try {
      setNotice('');
      const updatedCart =
        nextQty <= 0
          ? await removeCartItem(itemOrProductId)
          : await updateCartItem(itemOrProductId, nextQty);
      setCartItems(extractCartItems(updatedCart));
    } catch (err) {
      setNotice(err.message || 'Adet güncellenemedi.');
    }
  };

  const handleRemoveItem = async (itemOrProductId) => {
    try {
      setNotice('');
      const updatedCart = await removeCartItem(itemOrProductId);
      setCartItems(extractCartItems(updatedCart));
    } catch (err) {
      setNotice(err.message || 'Ürün silinemedi.');
    }
  };

  const handleClearCart = async () => {
    try {
      setNotice('');
      const keys = cartItems
        .map((item) => getCartItemKey(item))
        .filter((k) => k !== undefined && k !== null);

      const results = await Promise.allSettled(
        keys.map((key) => removeCartItem(key))
      );

      await refreshCart();

      const hasError = results.some((r) => r.status === 'rejected');
      if (hasError) {
        const firstError = results.find((r) => r.status === 'rejected')?.reason;
        setNotice(firstError?.message || 'Bazı ürünler sepetten silinemedi.');
      } else {
        setNotice('Sepet temizlendi.');
      }
    } catch (err) {
      await refreshCart();
      setNotice(err.message || 'Sepet temizlenirken hata oluştu.');
    }
  };

  const handleToggleFavorite = async (productId) => {
    if (!user) {
      setNotice('Favorilere eklemek için giriş yapmalısın.');
      return;
    }

    if (!emailVerified) {
      setNotice('Favori işlemlerini kullanmak için e-posta adresini doğrulamalısın.');
      return;
    }

    const exists = favorites.some(
      (fav) => (fav.product_id ?? fav.product?.id ?? fav.id) === productId
    );

    try {
      setNotice('');
      if (exists) {
        await removeFavorite(productId);
        setNotice('Favorilerden çıkarıldı.');
      } else {
        await addFavorite(productId);
        setNotice('Favorilere eklendi.');
      }
      await refreshFavorites(user);
    } catch (err) {
      setNotice(err.message || 'Favori işlemi başarısız.');
    }
  };

  const handleMoveFavoriteToCart = async (productId) => {
    try {
      setNotice('');
      await moveFavoriteToCart(productId, 1);
      await Promise.all([refreshCart(), refreshFavorites(user)]);
      setNotice('Ürün favorilerden sepete taşındı.');
    } catch (err) {
      setNotice(err.message || 'Sepete taşınamadı.');
    }
  };

  const handleCreateAddress = async (payload) => {
    try {
      setNotice('');
      await createAddress(payload);
      await refreshAddresses();
      setNotice('Yeni adres eklendi.');
      return true;
    } catch (err) {
      setNotice(err.message || 'Adres eklenemedi.');
      return false;
    }
  };

  const handleUpdateAddress = async (id, payload) => {
    try {
      setNotice('');
      await updateAddress(id, payload);
      await refreshAddresses();
      setNotice('Adres güncellendi.');
      return true;
    } catch (err) {
      setNotice(err.message || 'Adres güncellenemedi.');
      return false;
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      setNotice('');
      await deleteAddress(id);
      await refreshAddresses();
      setNotice('Adres silindi.');
    } catch (err) {
      setNotice(err.message || 'Adres silinemedi.');
    }
  };

  const handleCheckout = async (payload) => {
    if (user && !emailVerified) {
      setNotice('Sipariş oluşturmak için önce e-posta adresini doğrulamalısın.');
      return false;
    }

    try {
      setCheckoutLoading(true);
      setNotice('');
      await createOrder(payload);
      await Promise.all([refreshCart(), refreshOrders(), refreshProducts()]);
      setNotice(
        'Sipariş oluşturuldu! Siparişlerim ekranından ödeme yapabilirsin.'
      );
      return true;
    } catch (err) {
      setNotice(err.message || 'Sipariş oluşturulamadı.');
      return false;
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePayOrder = async (orderId) => {
    try {
      setPayingOrderId(orderId);
      setNotice('');
      await payOrder(orderId, { payment_method: 'mock' });
      await refreshOrders();
      setNotice(`#${orderId} numaralı sipariş ödendi.`);
    } catch (err) {
      setNotice(err.message || 'Ödeme işlemi tamamlanamadı.');
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      setPayingOrderId(orderId);
      setNotice('');
      await cancelOrder(orderId);
      await Promise.all([refreshOrders(), refreshProducts()]);
      setNotice(`#${orderId} numaralı sipariş iptal edildi.`);
    } catch (err) {
      setNotice(err.message || 'Sipariş iptal edilemedi.');
    } finally {
      setPayingOrderId(null);
    }
  };

  return (
    <div className="app-layout">
      <NavBar
        cartCount={cartCount}
        favoritesCount={favorites.length}
        user={user}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {user && !emailVerified && (
        <div className="page-shell">
          <div className="notice-banner form-row-inline">
            <span>
              E-posta adresin henüz doğrulanmadı. Sipariş, adres ve yorum işlemlerini kullanmak için doğrulama yapmalısın.
            </span>
            <Link to="/profile" className="btn-link-inline">
              Profilde Doğrula
            </Link>
          </div>
        </div>
      )}

      {notice && (
        <div className="page-shell">
          <div className="notice-banner">{notice}</div>
        </div>
      )}

      <main className="app-main">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                products={products}
                paginationMeta={paginationMeta}
                categories={categories}
                banners={banners}
                favorites={favorites}
                selectedCategory={selectedCategory}
                onCategoryChange={(val) => {
                  setSelectedCategory(val);
                  setCurrentPage(1);
                }}
                searchTerm={searchTerm}
                onSearchChange={(val) => {
                  setSearchTerm(val);
                  setCurrentPage(1);
                }}
                minPrice={minPrice}
                onMinPriceChange={(val) => {
                  setMinPrice(val);
                  setCurrentPage(1);
                }}
                maxPrice={maxPrice}
                onMaxPriceChange={(val) => {
                  setMaxPrice(val);
                  setCurrentPage(1);
                }}
                inStockOnly={inStockOnly}
                onInStockOnlyChange={(val) => {
                  setInStockOnly(val);
                  setCurrentPage(1);
                }}
                sortBy={sortBy}
                onSortByChange={(val) => {
                  setSortBy(val);
                  setCurrentPage(1);
                }}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
                loading={loading}
                error={error}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
                onRefreshProducts={refreshProducts}
              />
            }
          />
          <Route
            path="/products/:id"
            element={
              <ProductDetailPage
                user={user}
                favorites={favorites}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
                onProductUpdated={refreshProducts}
              />
            }
          />
          <Route
            path="/cart"
            element={
              <CartPage
                cartItems={cartItems}
                cartCount={cartCount}
                user={user}
                addresses={addresses}
                checkoutLoading={checkoutLoading}
                onQuantityChange={handleQuantityChange}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onCheckout={handleCheckout}
              />
            }
          />
          <Route
            path="/favorites"
            element={
              <FavoritesPage
                user={user}
                favorites={favorites}
                onRemoveFavorite={handleToggleFavorite}
                onMoveToCart={handleMoveFavoriteToCart}
              />
            }
          />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPage />} />
          <Route path="/pages/:slug" element={<StaticPage />} />
          <Route
            path="/addresses"
            element={
              <AddressesPage
                token={Boolean(user)}
                addresses={addresses}
                addressesLoading={addressesLoading}
                onCreateAddress={handleCreateAddress}
                onUpdateAddress={handleUpdateAddress}
                onDeleteAddress={handleDeleteAddress}
              />
            }
          />
          <Route
            path="/orders"
            element={
              <OrdersPage
                user={user}
                orders={orders}
                ordersLoading={ordersLoading}
                payingOrderId={payingOrderId}
                onPayOrder={handlePayOrder}
                onCancelOrder={handleCancelOrder}
              />
            }
          />
          <Route
            path="/login"
            element={<LoginPage onLogin={handleLogin} authLoading={authLoading} />}
          />
          <Route
            path="/register"
            element={
              <RegisterPage
                onRegister={handleRegister}
                authLoading={authLoading}
              />
            }
          />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route
            path="/profile"
            element={
              <ProfilePage
                user={user}
                notice={notice}
                authLoading={authLoading}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                onSendVerificationEmail={handleSendVerificationEmail}
                onVerifyEmail={handleVerifyEmail}
              />
            }
          />
        </Routes>
      </main>

      <Footer user={user} />
    </div>
  );
}