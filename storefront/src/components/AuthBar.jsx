import { useEffect, useState } from 'react';

export default function AuthBar({
  user,
  authLoading,
  onLogin,
  onRegister,
  onLogout,
  onUpdateProfile,
}) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileName(user.name ?? '');
      setProfileEmail(user.email ?? '');
    } else {
      setEditingProfile(false);
    }
  }, [user]);

  if (user) {
    const handleProfileSubmit = async (e) => {
      e.preventDefault();
      try {
        setProfileSaving(true);
        await onUpdateProfile({
          name: profileName.trim(),
          email: profileEmail.trim(),
        });
        setEditingProfile(false);
      } finally {
        setProfileSaving(false);
      }
    };

    return (
      <section className="card-panel">
        <div className="section-header-row">
          <div>
            <strong>Giriş yapıldı:</strong> {user.name} ({user.email})
          </div>

          <div className="form-row-inline">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setEditingProfile((prev) => !prev)}
            >
              {editingProfile ? 'Vazgeç' : 'Profili Düzenle'}
            </button>
            <button
              type="button"
              className="btn-danger"
              disabled={authLoading}
              onClick={onLogout}
            >
              Çıkış Yap
            </button>
          </div>
        </div>

        {editingProfile && (
          <form onSubmit={handleProfileSubmit} className="form-row-inline">
            <input
              type="text"
              placeholder="Ad Soyad"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />

            <input
              type="email"
              placeholder="E-posta"
              value={profileEmail}
              onChange={(e) => setProfileEmail(e.target.value)}
              required
            />

            <button type="submit" disabled={profileSaving}>
              {profileSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </form>
        )}
      </section>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin({ email: email.trim(), password });
    } else {
      await onRegister({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation || password,
      });
    }
  };

  return (
    <section className="card-panel">
      <div className="section-header-row">
        <h3 className="section-title">
          {mode === 'login' ? 'Hesabına Giriş Yap' : 'Yeni Hesap Oluştur'}
        </h3>

        <div className="form-row-inline">
          <button
            type="button"
            className={mode === 'login' ? '' : 'btn-secondary'}
            onClick={() => setMode('login')}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            className={mode === 'register' ? '' : 'btn-secondary'}
            onClick={() => setMode('register')}
          >
            Kayıt Ol
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-row-inline">
        {mode === 'register' && (
          <input
            type="text"
            placeholder="Ad Soyad"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}

        <input
          type="email"
          placeholder="E-posta"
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

        {mode === 'register' && (
          <input
            type="password"
            placeholder="Şifre Tekrar"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
          />
        )}

        <button type="submit" disabled={authLoading}>
          {authLoading
            ? 'İşleniyor...'
            : mode === 'login'
              ? 'Giriş Yap'
              : 'Kayıt Ol'}
        </button>
      </form>
    </section>
  );
}