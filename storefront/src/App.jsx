import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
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
import CartModal from './components/CartModal';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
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
import VerifyEmailPage from './pages/VerifyEmailPage';

const NOTICE_DURATION_MS = 5000;
const RESEND_COOLDOWN_SECONDS = 60;
const MIN_CART_ITEMS_FOR_CART_REDIRECT = 1;

function extractCartItems(cartData) {
  if (Array.isArray(cartData?.items)) return cartData.items;
  if (Array.isArray(cartData?.cart_items)) return cartData.cart_items;
  if (Array.isArray(cartData)) return cartData;
  return [];
}

function getCartItemTarget(itemOrProductId) {
  if (itemOrProductId && typeof itemOrProductId === 'object') {
    const productId =
      itemOrProductId.productId ??
      itemOrProductId.product_id ??
      itemOrProductId.product?.id ??
      itemOrProductId.variant?.product_id ??
      itemOrProductId.id ??
      null;
    const variantId =
      itemOrProductId.variantId ??
      itemOrProductId.product_variant_id ??
      itemOrProductId.variant?.id ??
      null;
    return { productId, variantId };
  }
  return { productId: itemOrProductId ?? null, variantId: null };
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

function isSafeInternalPath(candidate) {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (/^\/\\/.test(trimmed)) return false;
  return true;
}

export function resolvePostOnboardingRedirect(cartCount = 0, explicitRedirect = '') {
  if (explicitRedirect && isSafeInternalPath(explicitRedirect)) {
    return explicitRedirect.trim();
  }
  return Number(cartCount) >= MIN_CART_ITEMS_FOR_CART_REDIRECT
    ? '/cart'
    : '/products';
}

function getRedirectFromUrl(fallback = '') {
  try {
    const params = new URLSearchParams(window.location.search);
    const candidate = params.get('redirect');
    if (candidate && isSafeInternalPath(candidate)) {
      return candidate.trim();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function getVerifySendCountKey(activeUser) {
  return `mvp_verify_send_count_${activeUser?.id ?? activeUser?.email ?? 'default'}`;
}

export default function App() {
  const navigate = useNavigate();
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
  const [cartModalOpen, setCartModalOpen] = useState(false);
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
  const [notice, setNotice] = useState(null);

  const [resendSending, setResendSending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState('');
  const [verificationSendCount, setVerificationSendCount] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mvp_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!user) {
      setVerificationSendCount(0);
      return;
    }
    try {
      const saved = Number(localStorage.getItem(getVerifySendCountKey(user)) || '0');
      setVerificationSendCount(Number.isFinite(saved) && saved > 0 ? saved : 0);
    } catch {
      setVerificationSendCount(0);
    }
  }, [user]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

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
      return [];
    }

    try {
      setAddressesLoading(true);
      const list = await getAddresses();
      const nextList = Array.isArray(list) ? list : [];
      setAddresses(nextList);
      return nextList;
    } catch {
      setAddresses([]);
      return [];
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

  const refreshBanners = useCallback(async () => {
    try {
      const bannerList = await getBanners();
      setBanners(Array.isArray(bannerList) ? bannerList : []);
    } catch {
      return;
    }
  }, []);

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
    const handleFocus = () => {
      refreshBanners();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshBanners]);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  const cartCount = cartItems.reduce(
    (sum, item) => sum + Number(item.quantity ?? item.qty ?? 1),
    0
  );

  const emailVerified = isUserEmailVerified(user);

  const noticeText = typeof notice === 'string' ? notice : notice?.text || '';
  const noticeActionLabel = typeof notice === 'object' ? notice?.actionLabel : '';
  const noticeActionTo = typeof notice === 'object' ? notice?.actionTo : '';

  useEffect(() => {
    if (!noticeText) return;
    const timer = window.setTimeout(() => {
      setNotice(null);
    }, NOTICE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleLogin = async (credentials) => {
    try {
      setAuthLoading(true);
      setNotice(null);
      const guestToken = getSavedCartToken();
      const authData = await loginUser(credentials);
      const freshUser = (await getCurrentUser()) || authData.user || null;
      setUser(freshUser);

      let mergedCart = null;
      if (guestToken) {
        mergedCart = await mergeGuestCart(guestToken);
      }

      if (mergedCart && Array.isArray(mergedCart.items)) {
        setCartItems(extractCartItems(mergedCart));
        await Promise.all([
          refreshAddresses(freshUser),
          refreshOrders(freshUser),
          refreshFavorites(freshUser),
        ]);
      } else {
        await Promise.all([
          refreshCart(),
          refreshAddresses(freshUser),
          refreshOrders(freshUser),
          refreshFavorites(freshUser),
        ]);
      }

      setNotice({ text: 'Hoş geldin, giriş yapıldı.' });
      return true;
    } catch (err) {
      setNotice({
        text: err.message || 'Giriş yapılamadı. Bilgilerini kontrol edebilirsin.',
      });
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (payload) => {
    try {
      setAuthLoading(true);
      setNotice(null);
      const guestToken = getSavedCartToken();
      const authData = await registerUser(payload);
      const registeredUser = authData.user || null;
      setUser(registeredUser);

      let mergedCart = null;
      if (guestToken) {
        mergedCart = await mergeGuestCart(guestToken);
      }

      if (mergedCart && Array.isArray(mergedCart.items)) {
        setCartItems(extractCartItems(mergedCart));
        await Promise.all([
          refreshAddresses(registeredUser),
          refreshOrders(registeredUser),
          refreshFavorites(registeredUser),
        ]);
      } else {
        await Promise.all([
          refreshCart(),
          refreshAddresses(registeredUser),
          refreshOrders(registeredUser),
          refreshFavorites(registeredUser),
        ]);
      }

      setNotice({ text: 'Hesabın oluşturuldu, hoş geldin.' });
      return true;
    } catch (err) {
      setNotice({ text: err.message || 'Kayıt işlemi tamamlanamadı.' });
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
      setResendStatus('');
      setResendCooldown(0);
      setVerificationSendCount(0);
      await Promise.all([refreshCart(), refreshProducts()]);
      setNotice({ text: 'Çıkış yapıldı.' });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateProfile = async (payload) => {
    try {
      setNotice(null);
      const cleanPayload = {};
      if (payload.name && payload.name !== user?.name) {
        cleanPayload.name = payload.name;
      }
      if (payload.email && payload.email !== user?.email) {
        cleanPayload.email = payload.email;
      }

      if (Object.keys(cleanPayload).length === 0) {
        setNotice({ text: 'Güncellenecek bir değişiklik bulunmadı.' });
        return;
      }

      const updatedUser = await updateProfile(cleanPayload);
      if (updatedUser) {
        setUser((prev) => ({ ...prev, ...updatedUser }));
      }
      setNotice({ text: 'Profil bilgilerin güncellendi.' });
    } catch (err) {
      setNotice({ text: err.message || 'Profil güncellenemedi.' });
    }
  };

  const handleSendVerificationEmail = async () => {
    if (resendSending || resendCooldown > 0) return false;
    try {
      setResendSending(true);
      setResendStatus('');
      setNotice(null);
      const res = await sendVerificationEmail();
      const nextCount = verificationSendCount + 1;
      setVerificationSendCount(nextCount);
      if (user) {
        try {
          localStorage.setItem(getVerifySendCountKey(user), String(nextCount));
        } catch {
          return true;
        }
      }
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setResendStatus(
        nextCount === 1
          ? 'Doğrulama kodu e-posta adresine gönderildi.'
          : 'Doğrulama bağlantısı tekrar gönderildi.'
      );
      setNotice({
        text: res.message || 'Doğrulama kodu e-posta adresine gönderildi.',
      });
      return true;
    } catch (err) {
      const msg =
        err.message ||
        'Doğrulama bağlantısı gönderilemedi. Biraz sonra tekrar dene.';
      setResendStatus(msg);
      setNotice({ text: msg });
      return false;
    } finally {
      setResendSending(false);
    }
  };

  const handleVerifyEmail = async (code) => {
    try {
      setNotice(null);
      const verifiedPayload = await verifyEmail(code);
      const freshUser =
        (await getCurrentUser()) ||
        (verifiedPayload && typeof verifiedPayload === 'object'
          ? verifiedPayload.user ?? verifiedPayload
          : null);

      const nextUser = freshUser
        ? {
            ...user,
            ...freshUser,
            email_verified_at:
              freshUser.email_verified_at ??
              user?.email_verified_at ??
              new Date().toISOString(),
            is_email_verified: true,
            is_verified: true,
          }
        : user
          ? {
              ...user,
              email_verified_at:
                user.email_verified_at ?? new Date().toISOString(),
              is_email_verified: true,
              is_verified: true,
            }
          : null;

      if (nextUser) {
        setUser(nextUser);
      }

      const [latestAddresses] = await Promise.all([
        refreshAddresses(nextUser),
        refreshOrders(nextUser).catch(() => []),
        refreshFavorites(nextUser).catch(() => []),
      ]);

      const explicitRedirect = getRedirectFromUrl('');
      const target = resolvePostOnboardingRedirect(cartCount, explicitRedirect);

      if (!latestAddresses || latestAddresses.length === 0) {
        setNotice({
          text: 'E-posta adresin doğrulandı. İstersen teslimat adresini ekleyebilirsin.',
        });
        const nextUrl = explicitRedirect
          ? `/addresses?redirect=${encodeURIComponent(explicitRedirect)}`
          : '/addresses';
        navigate(nextUrl, {
          replace: true,
          state: { from: explicitRedirect || undefined },
        });
      } else {
        setNotice({
          text:
            target === '/cart'
              ? 'E-posta adresin doğrulandı. Sepetine yönlendiriliyorsun.'
              : target === '/products'
                ? 'E-posta adresin doğrulandı. Ürünlere yönlendiriliyorsun.'
                : 'E-posta adresin doğrulandı.',
        });
        navigate(target, { replace: true });
      }

      return true;
    } catch (err) {
      setNotice({
        text: err.message || 'E-posta doğrulanamadı. Kodu kontrol edip tekrar dene.',
      });
      return false;
    }
  };

  const handleAddToCart = async (product, quantity = 1, variantId = null) => {
    try {
      setNotice(null);
      const updatedCart = await addToCart(product.id, quantity, variantId);
      setCartItems(extractCartItems(updatedCart));
      setNotice({ text: `${product.name ?? product.isim} sepete eklendi.` });
    } catch (err) {
      setNotice({ text: err.message || 'Sepete eklenirken bir sorun oluştu.' });
    }
  };

  const handleQuantityChange = async (itemOrProductId, nextQty) => {
    try {
      setNotice(null);
      const target = getCartItemTarget(itemOrProductId);
      if (!target.productId) {
        setNotice({ text: 'Güncellenecek ürün kimliği bulunamadı.' });
        return;
      }

      const updatedCart =
        nextQty <= 0
          ? await removeCartItem(target)
          : await updateCartItem(target, nextQty);
      setCartItems(extractCartItems(updatedCart));
    } catch (err) {
      setNotice({ text: err.message || 'Adet güncellenemedi.' });
    }
  };

  const handleRemoveItem = async (itemOrProductId) => {
    try {
      setNotice(null);
      const target = getCartItemTarget(itemOrProductId);
      if (!target.productId) {
        setNotice({ text: 'Silinecek ürün kimliği bulunamadı.' });
        return;
      }

      const updatedCart = await removeCartItem(target);
      setCartItems(extractCartItems(updatedCart));
      setNotice({ text: 'Ürün sepetten çıkarıldı.' });
    } catch (err) {
      setNotice({ text: err.message || 'Ürün sepetten çıkarılamadı.' });
    }
  };

  const handleClearCart = async () => {
    try {
      setNotice(null);
      const targets = cartItems
        .map((item) => getCartItemTarget(item))
        .filter((t) => t.productId !== undefined && t.productId !== null && t.productId !== '');

      if (targets.length === 0) {
        setCartItems([]);
        setNotice({ text: 'Sepet temizlendi.' });
        return;
      }

      let firstError = null;
      for (const target of targets) {
        try {
          await removeCartItem(target);
        } catch (err) {
          if (!firstError) firstError = err;
        }
      }

      const freshCart = await getCart().catch(() => ({ items: [] }));
      setCartItems(extractCartItems(freshCart));

      if (firstError) {
        setNotice({ text: firstError.message || 'Bazı ürünler sepetten çıkarılamadı.' });
      } else {
        setNotice({ text: 'Sepet temizlendi.' });
      }
    } catch (err) {
      setCartItems([]);
      setNotice({ text: err.message || 'Sepet temizlenirken bir sorun oluştu.' });
    }
  };

  const handleToggleFavorite = async (productId) => {
    if (!user) {
      setNotice({
        text: 'Favorilere eklemek için hesabına giriş yapabilirsin.',
        actionLabel: 'Giriş Yap',
        actionTo: '/login?redirect=/',
      });
      return;
    }

    if (!emailVerified) {
      setNotice({
        text: 'Favorilere eklemek için e-posta adresini doğrulayabilirsin.',
        actionLabel: 'E-postayı Doğrula',
        actionTo: '/verify-email?redirect=/favorites',
      });
      return;
    }

    const exists = favorites.some(
      (fav) => String(fav.product_id ?? fav.product?.id ?? fav.id) === String(productId)
    );

    try {
      setNotice(null);
      if (exists) {
        await removeFavorite(productId);
        setNotice({ text: 'Favorilerden çıkarıldı.' });
      } else {
        await addFavorite(productId);
        setNotice({ text: 'Favorilere eklendi.' });
      }
      await refreshFavorites(user);
    } catch (err) {
      setNotice({ text: err.message || 'Favori işlemi tamamlanamadı.' });
    }
  };

  const handleMoveFavoriteToCart = async (productId) => {
    try {
      setNotice(null);
      await moveFavoriteToCart(productId, 1);
      await Promise.all([refreshCart(), refreshFavorites(user)]);
      setNotice({ text: 'Ürün favorilerden sepete taşındı.' });
    } catch (err) {
      setNotice({ text: err.message || 'Ürün sepete taşınamadı.' });
    }
  };

  const handleCreateAddress = async (payload) => {
    try {
      setNotice(null);
      await createAddress(payload);
      await refreshAddresses();
      setNotice({ text: 'Yeni teslimat adresin kaydedildi.' });
      return true;
    } catch (err) {
      setNotice({ text: err.message || 'Adres kaydedilemedi.' });
      return false;
    }
  };

  const handleUpdateAddress = async (id, payload) => {
    try {
      setNotice(null);
      await updateAddress(id, payload);
      await refreshAddresses();
      setNotice({ text: 'Adres bilgilerin güncellendi.' });
      return true;
    } catch (err) {
      setNotice({ text: err.message || 'Adres güncellenemedi.' });
      return false;
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      setNotice(null);
      await deleteAddress(id);
      await refreshAddresses();
      setNotice({ text: 'Adres silindi.' });
    } catch (err) {
      setNotice({ text: err.message || 'Adres silinemedi.' });
    }
  };

  const handleCheckout = async (payload) => {
    if (user && !emailVerified) {
      setNotice({
        text: 'Siparişini tamamlamak için e-posta adresini doğrulayabilirsin.',
        actionLabel: 'E-postayı Doğrula',
        actionTo: '/verify-email?redirect=/cart',
      });
      return false;
    }

    try {
      setCheckoutLoading(true);
      setNotice(null);
      await createOrder(payload);
      await Promise.all([refreshCart(), refreshOrders(), refreshProducts()]);
      setNotice({
        text: 'Siparişin oluşturuldu! Siparişlerim ekranından ödeme adımına geçebilirsin.',
      });
      return true;
    } catch (err) {
      setNotice({ text: err.message || 'Sipariş oluşturulamadı.' });
      return false;
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePayOrder = async (orderId) => {
    try {
      setPayingOrderId(orderId);
      setNotice(null);
      await payOrder(orderId, { payment_method: 'mock' });
      await refreshOrders();
      setNotice({ text: `#${orderId} numaralı siparişinin ödemesi alındı.` });
    } catch (err) {
      setNotice({ text: err.message || 'Ödeme işlemi tamamlanamadı.' });
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      setPayingOrderId(orderId);
      setNotice(null);
      await cancelOrder(orderId);
      await Promise.all([refreshOrders(), refreshProducts()]);
      setNotice({ text: `#${orderId} numaralı sipariş iptal edildi.` });
    } catch (err) {
      setNotice({ text: err.message || 'Sipariş iptal edilemedi.' });
    } finally {
      setPayingOrderId(null);
    }
  };

  const resendButtonLabel = resendSending
    ? 'Gönderiliyor...'
    : resendCooldown > 0
      ? `Tekrar gönder (${resendCooldown}s)`
      : verificationSendCount > 0
        ? 'Doğrulama bağlantısını tekrar gönder'
        : 'Doğrulama kodu gönder';

  return (
    <div className="app-layout">
      <NavBar
        cartCount={cartCount}
        favoritesCount={favorites.length}
        categories={categories}
        user={user}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenCartModal={() => setCartModalOpen(true)}
      />

      {user && !emailVerified && (
        <div
          className="verification-bar"
          role="region"
          aria-label="E-posta doğrulama bilgisi"
        >
          <div className="verification-bar-inner">
            <span className="verification-bar-text">
              E-posta adresin henüz doğrulanmadı. Sipariş oluşturmak ve yorum bırakmak için e-postanı doğrula.
            </span>
            <div className="verification-bar-actions">
              <Link to="/verify-email" className="verification-bar-link">
                E-postayı Doğrula
              </Link>
              <button
                type="button"
                className="verification-bar-btn"
                disabled={resendSending || resendCooldown > 0}
                onClick={handleSendVerificationEmail}
              >
                {resendButtonLabel}
              </button>
              {resendStatus && (
                <span className="verification-bar-status" role="status">
                  {resendStatus}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <CartModal
        open={cartModalOpen}
        onClose={() => setCartModalOpen(false)}
        cartItems={cartItems}
        cartCount={cartCount}
        isAuthenticated={Boolean(user)}
        onQuantityChange={handleQuantityChange}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onCartUpdated={(updatedCart, message = 'Sepet güncellendi.') => {
          setCartItems(extractCartItems(updatedCart));
          setNotice({ text: message });
        }}
      />

      {noticeText && (
        <div
          key={noticeText}
          className="notice-banner form-row-inline toast-notice"
          role="status"
          aria-live="polite"
        >
          <span>{noticeText}</span>
          {noticeActionLabel && noticeActionTo && (
            <Link
              to={noticeActionTo}
              className="btn-link-inline"
              onClick={() => setNotice(null)}
            >
              {noticeActionLabel}
            </Link>
          )}
        </div>
      )}

      <main className="app-main">
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                user={user}
                products={products}
                banners={banners}
                favorites={favorites}
                loading={loading}
                error={error}
                onAddToCart={handleAddToCart}
                onToggleFavorite={handleToggleFavorite}
                onRefreshProducts={refreshProducts}
                onRefreshBanners={refreshBanners}
              />
            }
          />
          <Route
            path="/products"
            element={
              <ProductsPage
                user={user}
                products={products}
                paginationMeta={paginationMeta}
                categories={categories}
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
                products={products}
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
                user={user}
                cartCount={cartCount}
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
            path="/verify-email"
            element={
              <VerifyEmailPage
                user={user}
                cartCount={cartCount}
                addresses={addresses}
                verificationSendCount={verificationSendCount}
                onSendVerificationEmail={handleSendVerificationEmail}
                onVerifyEmail={handleVerifyEmail}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProfilePage
                user={user}
                notice={noticeText}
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