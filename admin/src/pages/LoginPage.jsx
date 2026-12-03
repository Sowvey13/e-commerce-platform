import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function LoginPage({ onLogin, authLoading }) {
  const [email, setEmail] = useState('admin@example.com');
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
      <section className="card-panel login-card">
        <h1 className="page-title login-title">Admin Girişi</h1>
        <p className="page-subtitle login-subtitle">
          Admin veya editor hesabınla giriş yaparak yönetim ekranlarına eriş.
        </p>

        <form onSubmit={handleSubmit} className="form-grid">
          <input
            type="email"
            placeholder="E-posta adresi"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Şifre"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={authLoading}>
            {authLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <div className="login-footer">
          <Link to="/forgot-password" className="item-meta login-forgot-link">
            Şifremi unuttum
          </Link>
        </div>
      </section>
    </div>
  );
}