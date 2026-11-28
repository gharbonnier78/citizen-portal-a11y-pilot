import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

export default function Login() {
  const h1 = usePage('Connexion');
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (!data.identifier || !data.password) { setError('Saisissez votre identifiant et votre mot de passe.'); return; }
    const { token } = await api('/login', { method: 'POST', body: data });
    sessionStorage.setItem('token', token);
    navigate('/mon-espace');
  }

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Se connecter à mon espace</h1>
      <ZoneBadge level="AA" />
      <p>Tous les champs sont obligatoires. Démonstration : tout identifiant est accepté.</p>
      <form onSubmit={onSubmit} noValidate>
        {error && <p role="alert" className="error-text" id="login-error">{error}</p>}
        <div className="field">
          <label htmlFor="identifier">Identifiant</label>
          <input id="identifier" name="identifier" autoComplete="username" required aria-describedby={error ? 'login-error' : undefined} />
        </div>
        <div className="field">
          <label htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <button type="submit">Se connecter</button>
      </form>
    </>
  );
}
