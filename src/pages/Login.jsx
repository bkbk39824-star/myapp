import { useState } from 'react';
import { useI18n } from '../i18n.js';
import { navigate } from '../router.js';
import { useSession } from '../session.jsx';
import { Button, Field, Input, Icon } from '../components/ui.jsx';
import { cn } from '../utils.js';

export default function Login() {
  const { t, lang, setLang } = useI18n();
  const { login } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  function useDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  }

  return (
    <div className="login">
      <div className="login-aside">
        <div className="login-brand">
          <span className="brand-mark">EC</span>
          <div>
            <strong>{t('app.name')}</strong>
            <p>{t('app.tagline')}</p>
          </div>
        </div>
        <h1>{t('auth.headline')}</h1>
        <p className="login-lead">{t('auth.lead')}</p>
        <ul className="login-features">
          {['auth.featureClubs', 'auth.featureProgram', 'auth.featureReports', 'auth.featureDashboard'].map((key) => (
            <li key={key}>
              <Icon name="check" size={18} />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
        <p className="login-foot">{t('auth.asideFoot')}</p>
      </div>

      <div className="login-panel">
        <div className="login-panel-head">
          <div className="segmented lang-switch">
            <button type="button" className={cn(lang === 'ar' && 'active')} onClick={() => setLang('ar')}>
              العربية
            </button>
            <button type="button" className={cn(lang === 'fr' && 'active')} onClick={() => setLang('fr')}>
              FR
            </button>
          </div>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <h2>{t('auth.title')}</h2>
          <p className="muted">{t('auth.subtitle')}</p>

          {error ? (
            <div className="alert alert-danger" role="alert">
              {t('err.invalid_credentials')}
            </div>
          ) : null}

          <Field label={t('auth.email')} required htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>
          <Field label={t('auth.password')} required htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Field>

          <Button type="submit" size="lg" disabled={busy}>
            {busy ? t('auth.signingIn') : t('auth.submit')}
          </Button>

          <div className="demo-accounts">
            <p>{t('auth.demoTitle')}</p>
            <button type="button" className="demo-chip" onClick={() => useDemo('admin@educlubs.ma', 'Admin@2026')}>
              <strong>{t('auth.adminRole')}</strong>
              <span>admin@educlubs.ma · Admin@2026</span>
            </button>
            <button type="button" className="demo-chip" onClick={() => useDemo('coord@educlubs.ma', 'Coord@2026')}>
              <strong>{t('auth.coordinatorRole')}</strong>
              <span>coord@educlubs.ma · Coord@2026</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
