import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function LogoutDoorIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export default function AdminNavBar({
  theme,
  onToggleTheme,
  isAuthenticated,
  userRole,
  onLogout,
}) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isProductsActive =
    pathname.startsWith('/products') || pathname.startsWith('/variants');

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogoutClick = () => {
    setMenuOpen(false);
    onLogout();
  };

  const renderActions = () => (
    <>
      {isAuthenticated ? (
        <button
          type="button"
          className="icon-btn logout-icon-btn"
          onClick={handleLogoutClick}
          aria-label="Çıkış Yap"
          title="Çıkış Yap"
        >
          <LogoutDoorIcon />
        </button>
      ) : (
        <NavLink
          to="/login"
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          Giriş Yap
        </NavLink>
      )}

      <button
        type="button"
        className="icon-btn theme-toggle-btn"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
        title={theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
      >
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>
    </>
  );

  const renderNavLinks = (linkClassName, activeClassName) => (
    <>
      <NavLink
        to="/"
        end
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Genel Bakış</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <Link
        to="/products"
        onClick={closeMenu}
        className={
          isProductsActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Ürünler</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </Link>

      <NavLink
        to="/featured"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Vitrinler</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/categories"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Kategoriler</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/orders"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Siparişler</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/coupons"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Kuponlar</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/banners"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Bannerlar</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/posts"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Blog</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      <NavLink
        to="/pages"
        onClick={closeMenu}
        className={({ isActive }) =>
          isActive ? `${linkClassName} ${activeClassName}` : linkClassName
        }
      >
        <span>Sayfalar</span>
        {linkClassName === 'admin-drawer-link' && <span>›</span>}
      </NavLink>

      {userRole === 'admin' && (
        <NavLink
          to="/users"
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive ? `${linkClassName} ${activeClassName}` : linkClassName
          }
        >
          <span>Kullanıcılar</span>
          {linkClassName === 'admin-drawer-link' && <span>›</span>}
        </NavLink>
      )}
    </>
  );

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" onClick={closeMenu}>
            <span>E-Commerce Admin</span>
            <span className="badge-role">
              {isAuthenticated ? userRole || 'panel' : 'Panel'}
            </span>
          </Link>

          <button
            type="button"
            className="hamburger-btn"
            aria-expanded={menuOpen}
            aria-label="Menüyü Aç veya Kapat"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>

          <nav className="nav-links" aria-label="Ana menü">
            {renderNavLinks('nav-link', 'active')}
          </nav>

          <div className="topbar-actions">{renderActions()}</div>
        </div>
      </header>

      {menuOpen && (
        <>
          <div
            className="admin-drawer-backdrop"
            onClick={closeMenu}
            aria-hidden="true"
          />

          <aside
            className="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Yönetim Menüsü"
          >
            <div className="admin-drawer-head">
              <Link to="/" className="brand" onClick={closeMenu}>
                <span>E-Commerce Admin</span>
                <span className="badge-role">
                  {isAuthenticated ? userRole || 'panel' : 'Panel'}
                </span>
              </Link>

              <button
                type="button"
                className="icon-btn"
                onClick={closeMenu}
                aria-label="Menüyü kapat"
              >
                ✕
              </button>
            </div>

            <nav className="list-stack" aria-label="Mobil yönetim menüsü">
              {renderNavLinks('admin-drawer-link', 'active')}
            </nav>

            <div className="admin-drawer-footer">{renderActions()}</div>
          </aside>
        </>
      )}
    </>
  );
}