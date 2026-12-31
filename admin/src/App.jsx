import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import './index.css';
import {
  adminLogin,
  adminLogout,
  fetchCurrentAdminUser,
  getAdminToken,
  getStoredAdminUser,
} from './services/api';
import AdminNavBar from './components/AdminNavBar';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import FeaturedProductsPage from './pages/FeaturedProductsPage';
import CategoriesPage from './pages/CategoriesPage';
import UsersPage from './pages/UsersPage';
import OrdersPage from './pages/OrdersPage';
import CouponsPage from './pages/CouponsPage';
import BannersPage from './pages/BannersPage';
import BlogPage from './pages/BlogPage';
import PagesPage from './pages/PagesPage';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

const ALLOWED_PANEL_ROLES = ['admin', 'editor'];

function isAuthError(message) {
  const text = String(message || '').toLowerCase();
  return (
    text.includes('unauthenticated') ||
    text.includes('401') ||
    text.includes('oturum') ||
    text.includes('giriş yap') ||
    text.includes('yetki')
  );
}

function AuthGateCard({ message, fromPath, showLoginButton = true }) {
  return (
    <div className="page-shell">
      <div className="error-banner error-banner--with-action">
        <span>{message.startsWith('Hata:') ? message : `Hata: ${message}`}</span>
        {showLoginButton && (
          <Link
            to="/login"
            state={{ from: fromPath }}
            className="btn-primary"
          >
            Giriş Yap
          </Link>
        )}
      </div>
    </div>
  );
}

function ProtectedRoute({ isAuthenticated, error, children }) {
  const location = useLocation();
  if (!isAuthenticated) {
    return (
      <AuthGateCard
        message={
          error || 'Unauthenticated. Yönetim paneline erişmek için giriş yapmalısınız.'
        }
        fromPath={location.pathname}
        showLoginButton
      />
    );
  }
  return children;
}

function AdminOnlyRoute({ isAuthenticated, isAdmin, error, children }) {
  const location = useLocation();
  if (!isAuthenticated) {
    return (
      <AuthGateCard
        message={
          error || 'Unauthenticated. Yönetim paneline erişmek için giriş yapmalısınız.'
        }
        fromPath={location.pathname}
        showLoginButton
      />
    );
  }
  if (!isAdmin) {
    return (
      <AuthGateCard
        message="Bu sayfa yalnızca admin rolüne açıktır."
        fromPath={location.pathname}
        showLoginButton={false}
      />
    );
  }
  return children;
}

function AdminAppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('admin_mvp_theme') || 'dark';
  });
  const [token, setToken] = useState(() => getAdminToken());
  const [adminUser, setAdminUser] = useState(() => getStoredAdminUser());
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const userRole = String(adminUser?.role || '').toLowerCase();
  const isAdmin = userRole === 'admin';
  const isAuthenticated = Boolean(token) && ALLOWED_PANEL_ROLES.includes(userRole);
  const isAuthRoute =
    location.pathname === '/login' || location.pathname === '/forgot-password';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('admin_mvp_theme', theme);
  }, [theme]);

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
      } catch (err) {
        if (!active) return;
        const msg = String(err?.message || '');
        if (isAuthError(msg)) {
          adminLogout();
          setToken('');
          setAdminUser(null);
          setError(msg || 'Unauthenticated.');
        }
      }
    }
    syncUser();
    return () => {
      active = false;
    };
  }, [token]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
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
    setNotice('Çıkış yapıldı.');
    navigate('/login', { replace: true });
  };

  const handleSetError = (msg) => {
    const text = String(msg || '');
    if (text && isAuthError(text)) {
      adminLogout();
      setToken('');
      setAdminUser(null);
    }
    setError(text);
  };

  const panelProps = {
    isAdmin,
    userRole,
    setError: handleSetError,
    setNotice,
  };

  const isAuthGateVisible = !isAuthenticated && !isAuthRoute;
  const showTopError =
    error && !isAuthGateVisible && (!isAuthRoute || !isAuthError(error));

  return (
    <>
      <AdminNavBar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isAuthenticated={isAuthenticated}
        userRole={userRole}
        onLogout={handleLogout}
      />

      {(notice || showTopError) && (
        <div className="page-shell banner-shell">
          {notice && <div className="notice-banner">{notice}</div>}
          {showTopError && (
            <div
              className={`error-banner ${
                isAuthError(error) && !isAuthenticated ? 'error-banner--with-action' : ''
              }`}
            >
              <span>{error.startsWith('Hata:') ? error : `Hata: ${error}`}</span>
              {isAuthError(error) && !isAuthenticated && (
                <Link
                  to="/login"
                  state={{ from: location.pathname }}
                  className="btn-primary"
                >
                  Giriş Yap
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <DashboardPage {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products/:id"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="view" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products/:id/variants"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="variants-list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/products/:id/variants/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="variants-create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/variants/:variantId"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="variants-view" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/variants/:variantId/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <ProductsPage mode="variants-edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/featured"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <FeaturedProductsPage {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CategoriesPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CategoriesPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/categories/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CategoriesPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <OrdersPage {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CouponsPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CouponsPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/coupons/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <CouponsPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/banners"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BannersPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/banners/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BannersPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/banners/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BannersPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BlogPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BlogPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/:id"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BlogPage mode="view" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/posts/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <BlogPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pages"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <PagesPage mode="list" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pages/create"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <PagesPage mode="create" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pages/:id/edit"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} error={error}>
              <PagesPage mode="edit" {...panelProps} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <AdminOnlyRoute
              isAuthenticated={isAuthenticated}
              isAdmin={isAdmin}
              error={error}
            >
              <UsersPage {...panelProps} />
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
        <Route path="*" element={<Navigate to="/" replace />} />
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