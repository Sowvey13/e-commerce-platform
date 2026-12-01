import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword, resetPassword } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestInfo, setRequestInfo] = useState('');
  const [requestError, setRequestError] = useState('');

  const [resetEmail, setResetEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetInfo, setResetInfo] = useState('');
  const [resetError, setResetError] = useState('');

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setRequestInfo('');
    setRequestError('');

    const cleanEmail = email.trim();

    try {
      setRequestLoading(true);
      const res = await forgotPassword(cleanEmail);
      setResetEmail(cleanEmail);
      setRequestInfo(res?.message || 'Şifre sıfırlama bilgisi gönderildi.');
    } catch (err) {
      setRequestError(err.message || 'İşlem başarısız.');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetInfo('');
    setResetError('');

    try {
      setResetLoading(true);
      const res = await resetPassword({
        email: (resetEmail || email).trim(),
        token: token.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setResetInfo(
        res?.message || 'Şifren başarıyla güncellendi. Giriş yapabilirsin.'
      );
      setToken('');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      setResetError(err.message || 'Şifre sıfırlanamadı.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="form-stack auth-card">
          <section className="card-panel">
            <div className="auth-header">
              <h1 className="auth-title">Şifremi Unuttum</h1>
              <p className="auth-subtitle">
                1. Adım: Sıfırlama kodu veya bağlantısı iste.
              </p>
            </div>

            <form onSubmit={handleRequestCode} className="form-stack">
              <div className="form-field">
                <label htmlFor="forgot-email">E-posta Adresi</label>
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="E-posta adresin"
                  value={email}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmail(val);
                    if (!resetEmail) {
                      setResetEmail(val);
                    }
                  }}
                  required
                />
              </div>
              <button
                type="submit"
                className="full-width-btn"
                disabled={requestLoading}
              >
                {requestLoading
                  ? 'Gönderiliyor...'
                  : 'Sıfırlama Kodu / Bağlantısı İste'}
              </button>
            </form>

            {requestInfo && <div className="notice-banner">{requestInfo}</div>}
            {requestError && <p className="error-text">{requestError}</p>}
          </section>

          <section className="card-panel">
            <div className="auth-header">
              <h2 className="section-title">2. Yeni Şifre Belirle</h2>
              <p className="auth-subtitle">
                Gelen kod ve yeni şifrenle hesabını güncelle.
              </p>
            </div>

            <form onSubmit={handleResetSubmit} className="form-stack">
              <div className="form-field">
                <label htmlFor="reset-email">E-posta Adresi</label>
                <input
                  id="reset-email"
                  type="email"
                  placeholder="E-posta adresi"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="reset-token">Sıfırlama Token / Kodu</label>
                <input
                  id="reset-token"
                  type="text"
                  placeholder="Sıfırlama token / kodu"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="reset-password">Yeni Şifre</label>
                <input
                  id="reset-password"
                  type="password"
                  placeholder="Yeni şifre"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label htmlFor="reset-password-confirmation">
                  Yeni Şifre (Tekrar)
                </label>
                <input
                  id="reset-password-confirmation"
                  type="password"
                  placeholder="Yeni şifre (tekrar)"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="full-width-btn"
                disabled={resetLoading}
              >
                {resetLoading ? 'Güncelleniyor...' : 'Şifreyi Sıfırla'}
              </button>
            </form>

            {resetInfo && (
              <div className="notice-banner">
                {resetInfo}{' '}
                <Link to="/login" className="btn-link-inline">
                  Giriş Yap
                </Link>
              </div>
            )}
            {resetError && <p className="error-text">{resetError}</p>}

            <div className="auth-footer">
              <Link to="/login" className="btn-link-inline">
                ← Giriş Ekranına Dön
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}