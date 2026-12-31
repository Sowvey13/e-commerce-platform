import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { resolvePostOnboardingRedirect } from '../App';

function isUserEmailVerified(user) {
  if (!user) return false;
  return Boolean(
    user.email_verified_at ||
      user.is_email_verified ||
      user.is_verified ||
      user.verified_at ||
      user.email_verified
  );
}

export default function VerifyEmailPage({
  user,
  cartCount = 0,
  addresses = [],
  verificationSendCount = 0,
  onSendVerificationEmail,
  onVerifyEmail,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const explicitRedirect = (
    searchParams.get('redirect') ||
    (typeof location.state?.from === 'string' ? location.state.from : '')
  ).trim();
  const redirectTarget = resolvePostOnboardingRedirect(cartCount, explicitRedirect);

  const initialCode = (
    searchParams.get('code') ||
    searchParams.get('token') ||
    ''
  ).trim();

  const [code, setCode] = useState(initialCode);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [localError, setLocalError] = useState('');
  const [localNotice, setLocalNotice] = useState('');

  const emailVerified = isUserEmailVerified(user);
  const hasAddresses = Array.isArray(addresses) && addresses.length > 0;

  useEffect(() => {
    if (!user || !emailVerified) return;

    if (!hasAddresses) {
      const nextUrl = explicitRedirect
        ? `/addresses?redirect=${encodeURIComponent(explicitRedirect)}`
        : '/addresses';
      navigate(nextUrl, {
        replace: true,
        state: { from: explicitRedirect || undefined },
      });
      return;
    }

    navigate(redirectTarget, { replace: true });
  }, [user, emailVerified, hasAddresses, explicitRedirect, redirectTarget, navigate]);

  if (!user) {
    const loginTarget = `/login?redirect=${encodeURIComponent(
      `${location.pathname}${location.search}`
    )}`;
    return (
      <div className="page-shell">
        <div className="auth-wrapper">
          <div className="card-panel auth-card">
            <div className="auth-header">
              <h1 className="auth-title">E-posta Doğrulama</h1>
              <p className="auth-subtitle">
                E-posta adresini doğrulamak için önce hesabına giriş yapabilirsin.
              </p>
            </div>
            <Link
              to={loginTarget}
              state={{ from: `${location.pathname}${location.search}` }}
              className="btn-primary nav-link"
            >
              Giriş Yap
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSendCode = async () => {
    try {
      setSending(true);
      setLocalError('');
      setLocalNotice('');
      const ok = await onSendVerificationEmail?.();
      if (ok) {
        setLocalNotice(
          verificationSendCount === 0
            ? 'Doğrulama kodu e-posta adresine gönderildi.'
            : 'Doğrulama bağlantısı tekrar gönderildi.'
        );
      }
    } catch (err) {
      setLocalError(err?.message || 'Doğrulama kodu gönderilemedi. Biraz sonra tekrar dene.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setLocalError('Devam etmek için e-posta adresine gelen doğrulama kodunu gir.');
      return;
    }

    try {
      setVerifying(true);
      setLocalError('');
      setLocalNotice('');
      const ok = await onVerifyEmail?.(trimmed);
      if (!ok) {
        setLocalError('Kod eşleşmedi veya süresi dolmuş olabilir. Yeni kod isteyebilirsin.');
      }
    } catch (err) {
      setLocalError(err?.message || 'Doğrulama tamamlanamadı. Lütfen tekrar dene.');
    } finally {
      setVerifying(false);
    }
  };

  const sendButtonLabel = sending
    ? 'Gönderiliyor...'
    : verificationSendCount > 0
      ? 'Doğrulama bağlantısını tekrar gönder'
      : 'Doğrulama kodu gönder';

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="card-panel auth-card">
          <div className="auth-header">
            <h1 className="auth-title">E-posta Doğrulama</h1>
            <p className="auth-subtitle">
              <strong>{user.email}</strong> adresine gönderilen doğrulama kodunu gir.
              {redirectTarget === '/cart'
                ? ' Doğrulama sonrası sepetine dönebilirsin.'
                : ' Doğrulama sonrası alışverişe devam edebilirsin.'}
            </p>
          </div>

          {localNotice && <div className="notice-banner">{localNotice}</div>}
          {localError && <p className="error-text">{localError}</p>}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="verify-email-code">Doğrulama Kodu</label>
              <input
                id="verify-email-code"
                type="text"
                placeholder="Örn. 123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="full-width-btn"
              disabled={verifying || !code.trim()}
            >
              {verifying ? 'Doğrulanıyor...' : 'E-postayı Doğrula'}
            </button>
          </form>

          <div className="auth-footer">
            <button
              type="button"
              className="btn-secondary"
              disabled={sending}
              onClick={handleSendCode}
            >
              {sendButtonLabel}
            </button>

            <Link to={redirectTarget} className="btn-link-inline">
              {redirectTarget === '/cart' ? 'Sepete Dön' : 'Ürünlere Dön'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}