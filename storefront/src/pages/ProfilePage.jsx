import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function checkEmailVerified(user, notice = '') {
  if (!user) return false;

  const directFlag = Boolean(
    user.email_verified_at ||
      user.is_email_verified ||
      user.is_verified ||
      user.verified_at ||
      user.email_verified
  );

  if (directFlag) return true;

  if (
    typeof notice === 'string' &&
    notice.toLowerCase().includes('zaten doğrulanmış')
  ) {
    return true;
  }

  return false;
}

export default function ProfilePage({
  user,
  notice = '',
  authLoading,
  onLogout,
  onUpdateProfile,
  onSendVerificationEmail,
  onVerifyEmail,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifiedOverride, setVerifiedOverride] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setEmail(user.email ?? '');
      setVerifiedOverride(false);
    }
  }, [user]);

  useEffect(() => {
    if (
      typeof notice === 'string' &&
      notice.toLowerCase().includes('zaten doğrulanmış')
    ) {
      setVerifiedOverride(true);
    }
  }, [notice]);

  if (!user) {
    return (
      <div className="page-shell">
        <div className="auth-wrapper">
          <div className="card-panel auth-card">
            <h1 className="page-title">Profil Sayfası</h1>
            <p className="page-subtitle">
              Profil bilgilerini görüntülemek için giriş yapmalısın.
            </p>
            <Link to="/login">
              <button type="button" className="full-width-btn">
                Giriş Yap
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isVerified = verifiedOverride || checkEmailVerified(user, notice);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onUpdateProfile({
        name: name.trim(),
        email: email.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutClick = async () => {
    await onLogout();
    navigate('/');
  };

  const handleSendCode = async () => {
    if (!onSendVerificationEmail) return;
    try {
      setSendingCode(true);
      await onSendVerificationEmail();
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!onVerifyEmail || !verificationCode.trim()) return;
    try {
      setVerifying(true);
      const ok = await onVerifyEmail(verificationCode.trim());
      if (ok) {
        setVerificationCode('');
        setVerifiedOverride(true);
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="auth-wrapper">
        <div className="card-panel auth-card">
          <div className="page-header">
            <div>
              <h1 className="page-title">Profilim</h1>
              <p className="page-subtitle">
                {user.name} • {user.email}
              </p>
            </div>

            <button
              type="button"
              className="btn-danger"
              disabled={authLoading}
              onClick={handleLogoutClick}
            >
              Çıkış Yap
            </button>
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="profile-name">Ad Soyad</label>
              <input
                id="profile-name"
                type="text"
                placeholder="Ad Soyad"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="profile-email">E-posta</label>
              <input
                id="profile-email"
                type="email"
                placeholder="E-posta"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="full-width-btn" disabled={saving}>
              {saving ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}
            </button>
          </form>

          {(onSendVerificationEmail || onVerifyEmail) && (
            <div className="summary-box">
              <div className="summary-row">
                <strong>E-posta Doğrulama</strong>
                <span className={`status-badge ${isVerified ? 'paid' : ''}`}>
                  {isVerified ? 'Doğrulandı' : 'Doğrulanmadı'}
                </span>
              </div>

              {!isVerified && (
                <>
                  <p className="item-meta">
                    Sipariş oluşturma ve korumalı işlemleri kullanmak için e-posta adresini doğrulamalısın.
                  </p>

                  {onSendVerificationEmail && (
                    <button
                      type="button"
                      className="btn-secondary full-width-btn"
                      disabled={sendingCode}
                      onClick={handleSendCode}
                    >
                      {sendingCode ? 'Kod Gönderiliyor...' : 'Doğrulama Kodu Gönder'}
                    </button>
                  )}

                  {onVerifyEmail && (
                    <form onSubmit={handleVerifySubmit} className="form-row-inline">
                      <input
                        type="text"
                        placeholder="Doğrulama kodu"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        required
                      />
                      <button type="submit" disabled={verifying}>
                        {verifying ? 'Doğrulanıyor...' : 'Doğrula'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}