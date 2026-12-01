import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function NavBar({
  cartCount = 0,
  favoritesCount = 0,
  user,
  theme,
  onToggleTheme,
}) {
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const linkClass = ({ isActive }) =>
    isActive ? 'nav-link active' : 'nav-link';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={close}>
          E-Commerce
        </Link>

        <nav className={`navbar-links ${open ? 'open' : ''}`}>
          <NavLink to="/" end className={linkClass} onClick={close}>
            Ürünler
          </NavLink>
          <NavLink to="/blog" className={linkClass} onClick={close}>
            Blog
          </NavLink>
          <NavLink to="/cart" className={linkClass} onClick={close}>
            Sepetim
          </NavLink>

          {user ? (
            <>
              <NavLink to="/favorites" className={linkClass} onClick={close}>
                Favoriler ({favoritesCount})
              </NavLink>
              <NavLink to="/addresses" className={linkClass} onClick={close}>
                Adresler
              </NavLink>
              <NavLink to="/orders" className={linkClass} onClick={close}>
                Siparişlerim
              </NavLink>
              <NavLink to="/profile" className={linkClass} onClick={close}>
  {user.name || 'Profilim'}
</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass} onClick={close}>
                Giriş Yap
              </NavLink>
              <NavLink to="/register" className={linkClass} onClick={close}>
                Kayıt Ol
              </NavLink>
            </>
          )}
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className="theme-btn"
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? 'Açık Tema' : 'Koyu Tema'}
          </button>

          <Link to="/cart" className="cart-badge" onClick={close}>
            Sepet: {cartCount}
          </Link>

          <button
            type="button"
            className="hamburger-btn"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Menü"
          >
            ☰
          </button>
        </div>
      </div>
    </header>
  );
}