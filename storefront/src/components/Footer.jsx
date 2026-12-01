import { Link } from 'react-router-dom';

export default function Footer({ user }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-col">
            <h4>E-Commerce</h4>
            <p className="empty-state">
              Sade, hızlı ve güvenli alışveriş deneyimi.
            </p>
          </div>

          <div className="footer-col">
            <h4>Mağaza</h4>
            <div className="footer-links">
              <Link to="/" className="footer-link">Ürünler</Link>
              <Link to="/blog" className="footer-link">Blog</Link>
              <Link to="/cart" className="footer-link">Sepetim</Link>
            </div>
          </div>

          <div className="footer-col">
            <h4>Hesabım</h4>
            <div className="footer-links">
              {user ? (
                <>
                  <Link to="/profile" className="footer-link">Profilim</Link>
                  <Link to="/favorites" className="footer-link">Favorilerim</Link>
                  <Link to="/addresses" className="footer-link">Adreslerim</Link>
                  <Link to="/orders" className="footer-link">Siparişlerim</Link>
                </>
              ) : (
                <>
                  <Link to="/login" className="footer-link">Giriş Yap</Link>
                  <Link to="/register" className="footer-link">Kayıt Ol</Link>
                  <Link to="/forgot-password" className="footer-link">Şifremi Unuttum</Link>
                </>
              )}
            </div>
          </div>

          <div className="footer-col">
            <h4>Kurumsal & Yasal</h4>
            <div className="footer-links">
              <Link to="/pages/kvkk" className="footer-link">KVKK Aydınlatma Metni</Link>
              <Link to="/pages/gizlilik-politikasi" className="footer-link">Gizlilik Politikası</Link>
              <Link to="/pages/mesafeli-satis-sozlesmesi" className="footer-link">Mesafeli Satış Sözleşmesi</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          © {new Date().getFullYear()} E-Commerce. Tüm hakları saklıdır.
        </div>
      </div>
    </footer>
  );
}