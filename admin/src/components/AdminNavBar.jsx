import { Link, NavLink } from 'react-router-dom';

export default function AdminNavBar({
  theme,
  onToggleTheme,
  isAuthenticated,
  userRole,
  onLogout,
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link to="/" className="brand">
          <span>E-Commerce Admin</span>
          <span className="badge-role">
            {isAuthenticated ? userRole || 'panel' : 'Panel'}
          </span>
        </Link>

        <nav className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Ürünler
          </NavLink>

          <NavLink
            to="/categories"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Kategoriler
          </NavLink>

          <NavLink
            to="/coupons"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Kuponlar
          </NavLink>

          <NavLink
            to="/banners"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Bannerlar
          </NavLink>

          <NavLink
            to="/posts"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Blog
          </NavLink>

          <NavLink
            to="/pages"
            className={({ isActive }) =>
              isActive ? 'nav-link active' : 'nav-link'
            }
          >
            Sayfalar
          </NavLink>

          {userRole === 'admin' && (
            <NavLink
              to="/users"
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              Kullanıcılar
            </NavLink>
          )}

          {isAuthenticated ? (
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onLogout}
            >
              Çıkış Yap
            </button>
          ) : (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                isActive ? 'nav-link active' : 'nav-link'
              }
            >
              Giriş Yap
            </NavLink>
          )}

          <button
            type="button"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
            title="Tema Değiştir"
          >
            {theme === 'dark' ? '☀️ Açık Tema' : '🌙 Koyu Tema'}
          </button>
        </nav>
      </div>
    </header>
  );
}