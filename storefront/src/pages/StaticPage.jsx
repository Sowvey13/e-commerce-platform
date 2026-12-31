import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPageBySlug, getPages } from '../services/api';

function splitParagraphs(text) {
  if (!text) return [];
  return String(text)
    .split(/\n\s*\n|\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function StaticPage() {
  const { slug } = useParams();

  const [pageData, setPageData] = useState(null);
  const [relatedPages, setRelatedPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadStaticPage() {
      try {
        setLoading(true);
        setError('');

        const [detailRes, listRes] = await Promise.all([
          getPageBySlug(slug),
          getPages().catch(() => []),
        ]);

        if (!active) return;

        setPageData(detailRes);
        setRelatedPages(Array.isArray(listRes) ? listRes : []);
      } catch (err) {
        if (active) {
          setError(err.message || 'Sayfa içeriği yüklenemedi.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (slug) {
      loadStaticPage();
    }

    return () => {
      active = false;
    };
  }, [slug]);

  const title = pageData?.title ?? pageData?.baslik ?? slug ?? 'Sayfa';
  const content =
    pageData?.content ??
    pageData?.body ??
    pageData?.icerik ??
    '';
  const paragraphs = splitParagraphs(content);

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">{loading ? 'Sayfa Yükleniyor...' : title}</h1>
          <p className="page-subtitle">Bilgilendirme ve sözleşme metni</p>
        </div>

        <Link to="/" className="btn-secondary nav-link">
          Ana Sayfaya Dön
        </Link>
      </div>

      {loading && <p className="empty-state">İçerik yükleniyor...</p>}

      {!loading && error && (
        <div className="card-panel">
          <p className="error-text">{error}</p>
        </div>
      )}

      {!loading && !error && pageData && (
        <article className="card-panel form-stack">
          {paragraphs.length > 0 ? (
            paragraphs.map((para, idx) => (
              <p key={idx} className="item-meta">
                {para}
              </p>
            ))
          ) : (
            <p className="empty-state">Bu sayfa için içerik bulunmuyor.</p>
          )}
        </article>
      )}

      {relatedPages.length > 0 && (
        <section className="card-panel">
          <h2 className="section-title">Diğer Bilgilendirme Sayfaları</h2>
          <div className="form-row-inline">
            {relatedPages.map((item, idx) => {
              const itemSlug = item.slug ?? item.id;
              const itemTitle =
                item.title ?? item.baslik ?? `Sayfa #${item.id ?? idx + 1}`;
              const isCurrent = String(itemSlug) === String(slug);

              return (
                <Link
                  key={item.id ?? itemSlug ?? idx}
                  to={`/pages/${itemSlug}`}
                  className={isCurrent ? 'nav-link active' : 'btn-secondary nav-link'}
                >
                  {itemTitle}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}