import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

export default function Home() {
  const h1 = usePage('Accueil');
  const [services, setServices] = useState([]);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  useEffect(() => { api('/services').then(setServices); }, []);

  const shown = submitted
    ? services.filter((s) => `${s.title} ${s.description}`.toLowerCase().includes(submitted.toLowerCase()))
    : services;

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Bienvenue sur le portail citoyen</h1>
      <ZoneBadge level="AA" />
      <form role="search" aria-label="Rechercher une démarche" onSubmit={(e) => { e.preventDefault(); setSubmitted(query); }}>
        <div className="field">
          <label htmlFor="q">Rechercher une démarche ou une information</label>
          <input id="q" name="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button type="submit">Rechercher</button>
        {/* Régression simulée pour la démonstration (VITE_DEMO_REGRESSION=1) :
            bouton icône sans nom accessible — non détecté par le lint, détecté par axe. */}
        {import.meta.env.VITE_DEMO_REGRESSION === '1' && (
          <button type="button" className="secondary"><span aria-hidden="true">⚙</span></button>
        )}
      </form>
      <h2>Services les plus utilisés</h2>
      <p aria-live="polite" data-testid="result-count">
        {submitted ? `${shown.length} résultat(s) pour « ${submitted} »` : `${services.length} services disponibles`}
      </p>
      <ul className="cards">
        {shown.map((s) => (
          <li key={s.id} className="card">
            <h3><Link to={s.href}>{s.title}</Link></h3>
            <p>{s.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
