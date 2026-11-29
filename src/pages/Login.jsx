import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

export default function Login() {
  const t = useT();
  const href = useHref();
  const h1 = usePage(t('login.title'));
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!data.identifier || !data.password) { setError(t('login.error')); return; }
    const { token } = await api('/login', { method: 'POST', body: data });
    sessionStorage.setItem('token', token);
    navigate(href('my-account'));
  }

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('login.heading')}</h1>
      <ZoneBadge level="AA" />
      <p>{t('login.intro')}</p>
      <form onSubmit={onSubmit} noValidate>
        {error && <p role="alert" className="error-text" id="login-error">{error}</p>}
        <div className="field">
          <label htmlFor="identifier">{t('login.identifier')}</label>
          <input id="identifier" name="identifier" autoComplete="username" required aria-describedby={error ? 'login-error' : undefined} />
        </div>
        <div className="field">
          <label htmlFor="password">{t('login.password')}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button type="submit">{t('login.submit')}</button>
      </form>
    </>
  );
}
