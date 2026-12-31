import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPages } from '../services/api';

const FALLBACK_LEGAL_PAGES = [
  { slug: 'kvkk', title: 'KVKK Aydınlatma Metni' },
  { slug: 'gizlilik-politikasi', title: 'Gizlilik Politikası' },
  { slug: 'mesafeli-satis-sozlesmesi', title: 'Mesafeli Satış Sözleşmesi' },
];

function buildPagePath(page) {
  const rawSlug = String(page?.slug ?? '').trim();
  if (!rawSlug) return `/pages/${page?.id ?? ''}`;
  const cleanSlug = rawSlug.replace(/^\/?pages\/?/i, '').replace(/^\/+/, '');
  return `/pages/${cleanSlug}`;
}

export default function Footer({ user }) {
  const [legalPages, setLegalPages] = useState(FALLBACK_LEGAL_PAGES);

  useEffect(() => {
    let active = true;

    async function loadPages() {
      try {
        const items = await getPages();
        if (!active || !Array.isArray(items) || items.length === 0) return;

        const visiblePages = items.filter((page) => {
          if (page?.is_active === false || page?.is_published === false) {
            return false;
          }
          return true;
        });

        if (visiblePages.length > 0) {
          setLegalPages(visiblePages);
        }
      } catch {
        // API erişilemezse varsayılan linkler korunur
      }
    }

    loadPages();

    return () => {
      active = false;
    };
  }, []);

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
              <Link to="/products" className="footer-link">Ürünler</Link>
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
              {legalPages.map((page, index) => {
                const title = page?.title ?? page?.baslik ?? `Sayfa #${index + 1}`;
                return (
                  <Link
                    key={page?.id ?? page?.slug ?? index}
                    to={buildPagePath(page)}
                    className="footer-link"
                  >
                    {title}
                  </Link>
                );
              })}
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