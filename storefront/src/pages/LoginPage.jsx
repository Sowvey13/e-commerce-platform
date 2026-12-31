import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

function isSafeInternalPath(candidate) {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (/^\/\\/.test(trimmed)) return false;
  return true;
}

function resolveRedirectTarget(searchParams, state) {
  const queryTarget = searchParams.get('redirect');
  const candidate =
    queryTarget && queryTarget.trim()
      ? queryTarget.trim()
      : typeof state?.from === 'string' && state.from.trim()
        ? state.from.trim()
        : '/';

  return isSafeInternalPath(candidate) ? candidate : '/';
}

export default function LoginPage({ onLogin, authLoading }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectTo = resolveRedirectTarget(searchParams, location.state);
  const registerLink =
    redirectTo !== '/'
      ? `/register?redirect=${encodeURIComponent(redirectTo)}`
      : '/register';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onLogin({ email: email.trim(), password });
    if (ok) {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="card-panel auth-card">
          <div className="auth-header">
            <h1 className="auth-title">Giriş Yap</h1>
            <p className="auth-subtitle">
              {redirectTo === '/cart'
                ? 'Sepetiniz birleştirilerek sepet sayfasına yönlendirileceksiniz.'
                : 'Hesabına giriş yap.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="login-email">E-posta</label>
              <input
                id="login-email"
                type="email"
                placeholder="ornek@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="login-password">Şifre</label>
              <input
                id="login-password"
                type="password"
                placeholder="Şifre"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="full-width-btn"
              disabled={authLoading}
            >
              {authLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>

          <div className="auth-footer">
            <span>
              Hesabın yok mu?{' '}
              <Link
                to={registerLink}
                state={{ from: redirectTo }}
                className="btn-link-inline"
              >
                Kayıt Ol
              </Link>
            </span>

            <Link to="/forgot-password" className="btn-link-inline">
              Şifremi unuttum
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}