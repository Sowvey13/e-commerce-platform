import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import './index.css';
import {
  adminLogin,
  adminLogout,
  createBanner,
  createCategory,
  createCoupon,
  createPost,
  createProduct,
  createStaticPage,
  deleteBanner,
  deleteCategory,
  deletePost,
  deleteProduct,
  deleteStaticPage,
  fetchCurrentAdminUser,
  getAdminBanners,
  getAdminPages,
  getAdminPosts,
  getAdminToken,
  getAdminUserOrders,
  getCategories,
  getCoupons,
  getProducts,
  getStoredAdminUser,
  getUsers,
  updateAdminOrderStatus,
  updateBanner,
  updateCategory,
  updatePost,
  updateProduct,
  updateStaticPage,
} from './services/api';
import AdminNavBar from './components/AdminNavBar';
import ProductsPage from './pages/ProductsPage';
import CategoriesPage from './pages/CategoriesPage';
import UsersPage from './pages/UsersPage';
import CouponsPage from './pages/CouponsPage';
import BannersPage from './pages/BannersPage';
import BlogPage from './pages/BlogPage';
import PagesPage from './pages/PagesPage';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

const ALLOWED_PANEL_ROLES = ['admin', 'editor'];

function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AdminOnlyRoute({ isAuthenticated, isAdmin, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AdminAppContent() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('admin_mvp_theme') || 'dark';
  });
  const [token, setToken] = useState(() => getAdminToken());
  const [adminUser, setAdminUser] = useState(() => getStoredAdminUser());
  const [authLoading, setAuthLoading] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [posts, setPosts] = useState([]);
  const [pages, setPages] = useState([]);
  const [users, setUsers] = useState([]);

  const [selectedUser, setSelectedUser] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [userOrdersLoading, setUserOrdersLoading] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(false);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [bannersLoading, setBannersLoading] = useState(false);
  const [postsLoading, setPostsLoading] = useState(false);
  const [pagesLoading, setPagesLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [bannerSubmitting, setBannerSubmitting] = useState(false);
  const [postSubmitting, setPostSubmitting] = useState(false);
  const [pageSubmitting, setPageSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const userRole = String(adminUser?.role || '').toLowerCase();
  const isAdmin = userRole === 'admin';
  const isAuthenticated = Boolean(token) && ALLOWED_PANEL_ROLES.includes(userRole);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('admin_mvp_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  async function loadProducts() {
    try {
      setLoading(true);
      setError('');
      const list = await getProducts();
      setProducts(list);
    } catch (err) {
      setError(err.message || 'Ürünler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    try {
      const list = await getCategories();
      setCategories(list);
    } catch {
      // Kategori listesi alınamazsa mevcut hali koru
    }
  }

  const loadCoupons = useCallback(async () => {
    try {
      setCouponsLoading(true);
      const list = await getCoupons();
      setCoupons(list);
    } catch (err) {
      setCoupons([]);
      setError(err.message || 'Kuponlar yüklenemedi.');
    } finally {
      setCouponsLoading(false);
    }
  }, []);

  const loadBanners = useCallback(async () => {
    try {
      setBannersLoading(true);
      const list = await getAdminBanners();
      setBanners(list);
    } catch (err) {
      setBanners([]);
      setError(err.message || 'Bannerlar yüklenemedi.');
    } finally {
      setBannersLoading(false);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    try {
      setPostsLoading(true);
      const list = await getAdminPosts();
      setPosts(list);
    } catch (err) {
      setPosts([]);
      setError(err.message || 'Blog yazıları yüklenemedi.');
    } finally {
      setPostsLoading(false);
    }
  }, []);

  const loadPages = useCallback(async () => {
    try {
      setPagesLoading(true);
      const list = await getAdminPages();
      setPages(list);
    } catch (err) {
      setPages([]);
      setError(err.message || 'Statik sayfalar yüklenemedi.');
    } finally {
      setPagesLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      const list = await getUsers();
      setUsers(list);
      setError('');
    } catch (err) {
      setUsers([]);
      setError(err.message || 'Kullanıcılar yüklenemedi.');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadCategories();
  }, []);

  useEffect(() => {
    let active = true;
    async function syncUser() {
      if (!token) return;
      try {
        const freshUser = await fetchCurrentAdminUser();
        if (!active) return;
        const nextRole = String(freshUser?.role || '').toLowerCase();
        if (!ALLOWED_PANEL_ROLES.includes(nextRole)) {
          adminLogout();
          setToken('');
          setAdminUser(null);
          setError('Bu hesap yönetim paneli yetkisine sahip değil.');
        } else {
          setAdminUser(freshUser);
        }
      } catch {
        // Mevcut saklı kullanıcı bilgisiyle devam et
      }
    }
    syncUser();
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (isAuthenticated) {
      loadCoupons();
      loadBanners();
      loadPosts();
      loadPages();
      if (isAdmin) {
        loadUsers();
      } else {
        setUsers([]);
        setSelectedUser(null);
        setUserOrders([]);
      }
    } else {
      setCoupons([]);
      setBanners([]);
      setPosts([]);
      setPages([]);
      setUsers([]);
      setSelectedUser(null);
      setUserOrders([]);
      setUsersLoading(false);
    }
  }, [isAuthenticated, isAdmin, loadCoupons, loadBanners, loadPosts, loadPages, loadUsers]);

  const handleSelectUser = async (targetUser) => {
    if (!targetUser) return;

    setSelectedUser(targetUser);
    setError('');

    try {
      setUserOrdersLoading(true);
      const ordersList = await getAdminUserOrders(targetUser.id);
      setUserOrders(ordersList);
    } catch (err) {
      setUserOrders([]);
      setError(err.message || 'Kullanıcı siparişleri yüklenemedi.');
    } finally {
      setUserOrdersLoading(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    if (!orderId || !nextStatus) return;

    if (!isAdmin) {
      setError('Sipariş durumu güncelleme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setUpdatingOrderId(orderId);
      setNotice('');
      setError('');
      await updateAdminOrderStatus(orderId, nextStatus);
      if (selectedUser?.id) {
        const updatedList = await getAdminUserOrders(selectedUser.id);
        setUserOrders(updatedList);
      }
      setNotice(`#${orderId} numaralı siparişin durumu "${nextStatus}" olarak güncellendi.`);
    } catch (err) {
      setError(err.message || 'Sipariş durumu güncellenemedi.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleLogin = async (credentials) => {
    try {
      setAuthLoading(true);
      setError('');
      setNotice('');
      const authData = await adminLogin(credentials);
      const nextToken =
        authData?.token ||
        authData?.access_token ||
        getAdminToken();

      let currentUser = authData?.user || getStoredAdminUser();
      if (!currentUser?.role && nextToken) {
        try {
          currentUser = await fetchCurrentAdminUser();
        } catch {
          currentUser = null;
        }
      }

      const role = String(currentUser?.role || '').toLowerCase();
      if (role && !ALLOWED_PANEL_ROLES.includes(role)) {
        adminLogout();
        setToken('');
        setAdminUser(null);
        setError('Bu hesap admin veya editor yetkisine sahip değil.');
        return false;
      }

      setToken(nextToken);
      setAdminUser(currentUser);
      setNotice(`Yönetim paneline giriş yapıldı (${role || 'panel'}).`);
      return true;
    } catch (err) {
      setError(err.message || 'Giriş yapılamadı.');
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    adminLogout();
    setToken('');
    setAdminUser(null);
    setUsers([]);
    setSelectedUser(null);
    setUserOrders([]);
    setNotice('Çıkış yapıldı.');
    navigate('/login', { replace: true });
  };

  const handleCreateProduct = async ({
    name,
    slug,
    description,
    price,
    discountPrice,
    stock,
    categoryId,
    imageUrl,
  }) => {
    setNotice('');
    setError('');

    if (!name || price === '' || stock === '') {
      setError('Lütfen ürün adı, fiyat ve stok alanlarını doldur.');
      return false;
    }

    try {
      setSubmitting(true);
      const payload = {
        name,
        price: Number(price),
        stock: Number(stock),
      };

      if (slug) payload.slug = slug;
      if (description) payload.description = description;
      if (discountPrice !== '' && discountPrice !== undefined) {
        payload.discount_price = Number(discountPrice);
      }
      if (categoryId) {
        payload.category_id = Number(categoryId);
      }
      if (imageUrl) {
        payload.images = [imageUrl];
      }

      await createProduct(payload);
      setNotice('Yeni ürün başarıyla eklendi.');
      await loadProducts();
      return true;
    } catch (err) {
      setError(err.message || 'Ürün eklenirken hata oluştu.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateProduct = async (productId, payload) => {
    try {
      setSubmitting(true);
      setNotice('');
      setError('');
      await updateProduct(productId, payload);
      setNotice('Ürün güncellendi.');
      await loadProducts();
      return true;
    } catch (err) {
      setError(err.message || 'Ürün güncellenirken hata oluştu.');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!isAdmin) {
      setError('Ürün silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setNotice('');
      setError('');
      await deleteProduct(productId);
      setNotice('Ürün silindi.');
      await loadProducts();
    } catch (err) {
      setError(err.message || 'Ürün silinirken hata oluştu.');
    }
  };

  const handleCreateCategory = async ({ name, slug, parentId }) => {
    setNotice('');
    setError('');

    if (!name) {
      setError('Lütfen bir kategori adı gir.');
      return false;
    }

    try {
      setCategorySubmitting(true);
      const payload = { name };
      if (slug) payload.slug = slug;
      if (parentId) payload.parent_id = Number(parentId);

      await createCategory(payload);
      setNotice('Yeni kategori başarıyla oluşturuldu.');
      await loadCategories();
      return true;
    } catch (err) {
      setError(err.message || 'Kategori oluşturulurken hata oluştu.');
      return false;
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleUpdateCategory = async (categoryId, payload) => {
    try {
      setCategorySubmitting(true);
      setNotice('');
      setError('');
      await updateCategory(categoryId, payload);
      setNotice('Kategori güncellendi.');
      await loadCategories();
      return true;
    } catch (err) {
      setError(err.message || 'Kategori güncellenirken hata oluştu.');
      return false;
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!isAdmin) {
      setError('Kategori silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setNotice('');
      setError('');
      await deleteCategory(id);
      setNotice('Kategori silindi.');
      await loadCategories();
    } catch (err) {
      setError(err.message || 'Kategori silinirken hata oluştu.');
    }
  };

  const handleCreateCoupon = async (payload) => {
    if (!isAdmin) {
      setError('Kupon oluşturma işlemi yalnızca admin rolüne açıktır.');
      return false;
    }

    try {
      setCouponSubmitting(true);
      setNotice('');
      setError('');
      await createCoupon(payload);
      setNotice('Kupon başarıyla oluşturuldu.');
      await loadCoupons();
      return true;
    } catch (err) {
      setError(err.message || 'Kupon oluşturulurken hata oluştu.');
      return false;
    } finally {
      setCouponSubmitting(false);
    }
  };

  const handleCreateBanner = async (payload) => {
    try {
      setBannerSubmitting(true);
      setNotice('');
      setError('');
      await createBanner(payload);
      setNotice('Banner başarıyla eklendi.');
      await loadBanners();
      return true;
    } catch (err) {
      setError(err.message || 'Banner eklenirken hata oluştu.');
      return false;
    } finally {
      setBannerSubmitting(false);
    }
  };

  const handleUpdateBanner = async (bannerId, payload) => {
    try {
      setBannerSubmitting(true);
      setNotice('');
      setError('');
      await updateBanner(bannerId, payload);
      setNotice('Banner güncellendi.');
      await loadBanners();
      return true;
    } catch (err) {
      setError(err.message || 'Banner güncellenirken hata oluştu.');
      return false;
    } finally {
      setBannerSubmitting(false);
    }
  };

  const handleDeleteBanner = async (bannerId) => {
    if (!isAdmin) {
      setError('Banner silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setNotice('');
      setError('');
      await deleteBanner(bannerId);
      setNotice('Banner silindi.');
      await loadBanners();
    } catch (err) {
      setError(err.message || 'Banner silinirken hata oluştu.');
    }
  };

  const handleCreatePost = async (payload) => {
    try {
      setPostSubmitting(true);
      setNotice('');
      setError('');
      await createPost(payload);
      setNotice('Blog yazısı oluşturuldu.');
      await loadPosts();
      return true;
    } catch (err) {
      setError(err.message || 'Blog yazısı oluşturulurken hata oluştu.');
      return false;
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleUpdatePost = async (postId, payload) => {
    try {
      setPostSubmitting(true);
      setNotice('');
      setError('');
      await updatePost(postId, payload);
      setNotice('Blog yazısı güncellendi.');
      await loadPosts();
      return true;
    } catch (err) {
      setError(err.message || 'Blog yazısı güncellenirken hata oluştu.');
      return false;
    } finally {
      setPostSubmitting(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!isAdmin) {
      setError('Blog yazısı silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setNotice('');
      setError('');
      await deletePost(postId);
      setNotice('Blog yazısı silindi.');
      await loadPosts();
    } catch (err) {
      setError(err.message || 'Blog yazısı silinirken hata oluştu.');
    }
  };

  const handleCreatePage = async (payload) => {
    try {
      setPageSubmitting(true);
      setNotice('');
      setError('');
      await createStaticPage(payload);
      setNotice('Statik sayfa oluşturuldu.');
      await loadPages();
      return true;
    } catch (err) {
      setError(err.message || 'Statik sayfa oluşturulurken hata oluştu.');
      return false;
    } finally {
      setPageSubmitting(false);
    }
  };

  const handleUpdatePage = async (pageId, payload) => {
    try {
      setPageSubmitting(true);
      setNotice('');
      setError('');
      await updateStaticPage(pageId, payload);
      setNotice('Statik sayfa güncellendi.');
      await loadPages();
      return true;
    } catch (err) {
      setError(err.message || 'Statik sayfa güncellenirken hata oluştu.');
      return false;
    } finally {
      setPageSubmitting(false);
    }
  };

  const handleDeletePage = async (pageId) => {
    if (!isAdmin) {
      setError('Statik sayfa silme işlemi yalnızca admin rolüne açıktır.');
      return;
    }

    try {
      setNotice('');
      setError('');
      await deleteStaticPage(pageId);
      setNotice('Statik sayfa silindi.');
      await loadPages();
    } catch (err) {
      setError(err.message || 'Statik sayfa silinirken hata oluştu.');
    }
  };

  return (
    <>
      <AdminNavBar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isAuthenticated={isAuthenticated}
        userRole={userRole}
        onLogout={handleLogout}
      />

      {(notice || error) && (
        <div className="page-shell banner-shell">
          {notice && <div className="notice-banner">{notice}</div>}
          {error && <div className="error-banner">Hata: {error}</div>}
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <ProductsPage
                products={products}
                categories={categories}
                loading={loading}
                submitting={submitting}
                canDelete={isAdmin}
                onCreateProduct={handleCreateProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CategoriesPage
                categories={categories}
                categorySubmitting={categorySubmitting}
                canDelete={isAdmin}
                onCreateCategory={handleCreateCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <CouponsPage
                coupons={coupons}
                loading={couponsLoading}
                submitting={couponSubmitting}
                canCreate={isAdmin}
                onCreateCoupon={handleCreateCoupon}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/banners"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <BannersPage
                banners={banners}
                loading={bannersLoading}
                submitting={bannerSubmitting}
                canDelete={isAdmin}
                onCreateBanner={handleCreateBanner}
                onUpdateBanner={handleUpdateBanner}
                onDeleteBanner={handleDeleteBanner}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <BlogPage
                posts={posts}
                loading={postsLoading}
                submitting={postSubmitting}
                canDelete={isAdmin}
                onCreatePost={handleCreatePost}
                onUpdatePost={handleUpdatePost}
                onDeletePost={handleDeletePost}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pages"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <PagesPage
                pages={pages}
                loading={pagesLoading}
                submitting={pageSubmitting}
                canDelete={isAdmin}
                onCreatePage={handleCreatePage}
                onUpdatePage={handleUpdatePage}
                onDeletePage={handleDeletePage}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <AdminOnlyRoute isAuthenticated={isAuthenticated} isAdmin={isAdmin}>
              <UsersPage
                users={users}
                usersLoading={usersLoading}
                selectedUser={selectedUser}
                userOrders={userOrders}
                userOrdersLoading={userOrdersLoading}
                updatingOrderId={updatingOrderId}
                canUpdateOrderStatus={isAdmin}
                onSelectUser={handleSelectUser}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            </AdminOnlyRoute>
          }
        />
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage onLogin={handleLogin} authLoading={authLoading} />
            )
          }
        />
        <Route
          path="/forgot-password"
          element={
            isAuthenticated ? (
              <Navigate to="/" replace />
            ) : (
              <ForgotPasswordPage />
            )
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminAppContent />
    </BrowserRouter>
  );
}