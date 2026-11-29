import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref, useLocale } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

export default function Home() {
  const t = useT();
  const href = useHref();
  const locale = useLocale();
  const h1 = usePage(t('home.title'));
  const [services, setServices] = useState([]);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  useEffect(() => { api('/services', { locale }).then(setServices); }, [locale]);

  const shown = submitted
    ? services.filter((s) => `${s.title} ${s.description}`.toLocaleLowerCase(locale).includes(submitted.toLocaleLowerCase(locale)))
    : services;

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('home.heading')}</h1>
      <ZoneBadge level="AA" />
      <form role="search" aria-label={t('home.search.label')} onSubmit={(e) => { e.preventDefault(); setSubmitted(query); }}>
        <div className="field">
          <label htmlFor="q">{t('home.search.field')}</label>
          <input id="q" name="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <button type="submit">{t('home.search.button')}</button>
        {/* Simulated regression for the demonstration (VITE_DEMO_REGRESSION=1):
            icon button without an accessible name — missed by the linter, caught by axe. */}
        {import.meta.env.VITE_DEMO_REGRESSION === '1' && (
          <button type="button" className="secondary"><span aria-hidden="true">{t('home.demo.regressionButton')}</span></button>
        )}
      </form>
      <h2>{t('home.services.heading')}</h2>
      <p aria-live="polite" data-testid="result-count">
        {submitted ? t('home.search.results', { count: shown.length, query: submitted }) : t('home.services.count', { count: services.length })}
      </p>
      <ul className="cards">
        {shown.map((s) => (
          <li key={s.id} className="card">
            <h3><Link to={href(s.route)}>{s.title}</Link></h3>
            <p>{s.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
