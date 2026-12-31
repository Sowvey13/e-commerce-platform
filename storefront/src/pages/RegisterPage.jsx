import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

function resolveRedirectTarget(searchParams, state) {
  const queryTarget = searchParams.get('redirect');
  const candidate = queryTarget || state?.from || '/';
  if (typeof candidate === 'string' && candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  return '/';
}

export default function RegisterPage({ onRegister, authLoading }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [localError, setLocalError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const redirectTo = resolveRedirectTarget(searchParams, location.state);
  const loginLink =
    redirectTo !== '/'
      ? `/login?redirect=${encodeURIComponent(redirectTo)}`
      : '/login';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (password !== passwordConfirmation) {
      setLocalError('Şifre ve şifre tekrar alanları birbiriyle eşleşmiyor.');
      return;
    }

    const ok = await onRegister({
      name: name.trim(),
      email: email.trim(),
      password,
      password_confirmation: passwordConfirmation,
    });

    if (ok) {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="card-panel auth-card">
          <div className="auth-header">
            <h1 className="auth-title">Kayıt Ol</h1>
            <p className="auth-subtitle">
              {redirectTo === '/cart'
                ? 'Yeni hesap oluştur, misafir sepetin otomatik aktarılsın.'
                : 'Yeni hesap oluştur.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="register-name">Ad Soyad</label>
              <input
                id="register-name"
                type="text"
                placeholder="Ad Soyad"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="register-email">E-posta</label>
              <input
                id="register-email"
                type="email"
                placeholder="ornek@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="register-password">Şifre</label>
              <input
                id="register-password"
                type="password"
                placeholder="Şifre"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="register-password-confirmation">Şifre Tekrar</label>
              <input
                id="register-password-confirmation"
                type="password"
                placeholder="Şifre Tekrar"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                required
              />
            </div>

            {localError && <p className="error-text">{localError}</p>}

            <button
              type="submit"
              className="full-width-btn"
              disabled={authLoading}
            >
              {authLoading ? 'Kayıt oluşturuluyor...' : 'Kayıt Ol'}
            </button>
          </form>

          <div className="auth-footer">
            <span>
              Zaten hesabın var mı?{' '}
              <Link
                to={loginLink}
                state={{ from: redirectTo }}
                className="btn-link-inline"
              >
                Giriş Yap
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}