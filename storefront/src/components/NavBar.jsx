import { useEffect, useMemo, useState, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';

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

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      className="nav-heart-icon"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function CartBagIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 7h12l-1 13H7L6 7z" />
      <path d="M9 7V6a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

function buildCategoryTree(categories = []) {
  const list = Array.isArray(categories) ? categories : [];
  const map = new Map();
  const roots = [];

  list.forEach((cat) => {
    map.set(cat.id, { ...cat, children: [] });
  });

  list.forEach((cat) => {
    const node = map.get(cat.id);
    if (cat.parent_id && map.has(cat.parent_id)) {
      map.get(cat.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export default function NavBar({
  cartCount = 0,
  favoritesCount = 0,
  categories = [],
  user,
  theme,
  onToggleTheme,
  onOpenCartModal,
}) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [cartShake, setCartShake] = useState(false);
  const prevCartCountRef = useRef(cartCount);
  const shakeTimerRef = useRef(null);

  const categoryTree = useMemo(() => buildCategoryTree(categories), [categories]);

  useEffect(() => {
    if (cartCount > prevCartCountRef.current) {
      setCartShake(false);
      window.requestAnimationFrame(() => {
        setCartShake(true);
      });
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = window.setTimeout(() => {
        setCartShake(false);
      }, 520);
    }
    prevCartCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => () => window.clearTimeout(shakeTimerRef.current), []);

  useEffect(() => {
    if (!open) {
      setActiveCategory(null);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setActiveCategory(null);
  };

  const handleOpenCart = () => {
    close();
    onOpenCartModal?.();
  };

  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <button
              type="button"
              className="hamburger-btn"
              onClick={() => setOpen((prev) => !prev)}
              aria-label="Menü"
              aria-expanded={open}
            >
              ☰
            </button>

            <Link to="/" className="navbar-brand navbar-brand-desktop" onClick={close}>
              E-Commerce
            </Link>
          </div>

          <Link to="/" className="navbar-brand navbar-brand-mobile" onClick={close}>
            E-Commerce
          </Link>

          <nav className="navbar-links" aria-label="Ana menü">
            <NavLink to="/" end className={linkClass} onClick={close}>
              Ana Sayfa
            </NavLink>
            <NavLink to="/products" className={linkClass} onClick={close}>
              Ürünler
            </NavLink>
            <NavLink to="/blog" className={linkClass} onClick={close}>
              Blog
            </NavLink>
            <NavLink to="/cart" className={linkClass} onClick={close}>
              Sepetim
            </NavLink>

            {user && (
              <>
                <NavLink to="/addresses" className={linkClass} onClick={close}>
                  Adresler
                </NavLink>
                <NavLink to="/orders" className={linkClass} onClick={close}>
                  Siparişlerim
                </NavLink>
              </>
            )}
          </nav>

          <div className="navbar-actions">
            {!user && (
              <div className="navbar-auth-links">
                <NavLink to="/login" className={linkClass} onClick={close}>
                  Giriş Yap
                </NavLink>
                <NavLink to="/register" className={linkClass} onClick={close}>
                  Kayıt Ol
                </NavLink>
              </div>
            )}

            <button
              type="button"
              className="icon-btn theme-icon-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
              title={theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>

            {user && (
              <>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `icon-btn nav-icon-link ${isActive ? 'active' : ''}`
                  }
                  aria-label={user.name || 'Profilim'}
                  title={user.name || 'Profilim'}
                  onClick={close}
                >
                  <UserIcon />
                </NavLink>

                <NavLink
                  to="/favorites"
                  className={({ isActive }) =>
                    `icon-btn nav-icon-link ${isActive ? 'active' : ''}`
                  }
                  aria-label={`Favoriler (${favoritesCount})`}
                  title={`Favoriler (${favoritesCount})`}
                  onClick={close}
                >
                  <HeartIcon />
                  {favoritesCount > 0 && (
                    <span className="icon-badge">{favoritesCount}</span>
                  )}
                </NavLink>
              </>
            )}

            <button
              type="button"
              className={`icon-btn cart-icon-btn ${cartShake ? 'is-shaking' : ''}`}
              aria-label={`Sepet (${cartCount})`}
              title={`Sepet (${cartCount})`}
              onClick={handleOpenCart}
            >
              <CartBagIcon />
              <span className="icon-badge">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="navbar-drawer" role="dialog" aria-modal="true" aria-label="Menü">
          <div className="navbar-drawer-top">
            {activeCategory ? (
              <button
                type="button"
                className="btn-secondary drawer-back-btn"
                onClick={() => setActiveCategory(null)}
              >
                ← Geri
              </button>
            ) : (
              <span className="drawer-spacer" />
            )}

            <Link to="/" className="navbar-brand" onClick={close}>
              E-Commerce
            </Link>

            <button
              type="button"
              className="icon-btn drawer-close-btn"
              onClick={close}
              aria-label="Menüyü kapat"
            >
              ✕
            </button>
          </div>

          {!activeCategory ? (
            <>
              <nav className="navbar-drawer-list">
                <NavLink to="/" end className="navbar-drawer-item" onClick={close}>
                  <span>Ana Sayfa</span>
                  <span>›</span>
                </NavLink>
                <NavLink to="/products" className="navbar-drawer-item" onClick={close}>
                  <span>Ürünler</span>
                  <span>›</span>
                </NavLink>
                <NavLink to="/blog" className="navbar-drawer-item" onClick={close}>
                  <span>Blog</span>
                  <span>›</span>
                </NavLink>
                <NavLink to="/cart" className="navbar-drawer-item" onClick={close}>
                  <span>Sepetim</span>
                  <span>›</span>
                </NavLink>

                {categoryTree.map((cat) =>
                  cat.children.length > 0 ? (
                    <button
                      key={cat.id}
                      type="button"
                      className="navbar-drawer-item"
                      onClick={() => setActiveCategory(cat)}
                    >
                      <span>{cat.name}</span>
                      <span>›</span>
                    </button>
                  ) : (
                    <Link
                      key={cat.id}
                      to={`/products?category=${cat.slug || cat.id}`}
                      className="navbar-drawer-item"
                      onClick={close}
                    >
                      <span>{cat.name}</span>
                      <span>›</span>
                    </Link>
                  )
                )}

                {user && (
                  <>
                    <NavLink to="/addresses" className="navbar-drawer-item" onClick={close}>
                      <span>Adresler</span>
                      <span>›</span>
                    </NavLink>
                    <NavLink to="/orders" className="navbar-drawer-item" onClick={close}>
                      <span>Siparişlerim</span>
                      <span>›</span>
                    </NavLink>
                  </>
                )}
              </nav>

              <div className="navbar-drawer-footer">
                {user ? (
                  <Link to="/profile" className="navbar-drawer-meta-link" onClick={close}>
                    Profilim
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="navbar-drawer-meta-link" onClick={close}>
                      Giriş Yap
                    </Link>
                    <Link to="/register" className="navbar-drawer-meta-link" onClick={close}>
                      Kayıt Ol
                    </Link>
                  </>
                )}
              </div>
            </>
          ) : (
            <nav className="navbar-drawer-list">
              <Link
                to={`/products?category=${activeCategory.slug || activeCategory.id}`}
                className="navbar-drawer-item"
                onClick={close}
              >
                <span>Tüm {activeCategory.name}</span>
                <span>›</span>
              </Link>
              {activeCategory.children.map((child) => (
                <Link
                  key={child.id}
                  to={`/products?category=${child.slug || child.id}`}
                  className="navbar-drawer-item"
                  onClick={close}
                >
                  <span>{child.name}</span>
                  <span>›</span>
                </Link>
              ))}
            </nav>
          )}
        </div>
      )}
    </>
  );
}