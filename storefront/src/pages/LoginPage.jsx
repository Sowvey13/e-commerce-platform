import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function LoginPage({ onLogin, authLoading }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onLogin({ email: email.trim(), password });
    if (ok) {
      navigate('/');
    }
  };

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="card-panel auth-card">
          <div className="auth-header">
            <h1 className="auth-title">Giriş Yap</h1>
            <p className="auth-subtitle">Hesabına giriş yap.</p>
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
              <Link to="/register" className="btn-link-inline">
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