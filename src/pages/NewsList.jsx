import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

const fmt = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function NewsList() {
  const h1 = usePage('Informations officielles');
  const [news, setNews] = useState(null);
  useEffect(() => { api('/news').then(setNews); }, []);

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Informations officielles</h1>
      <ZoneBadge level="A" />
      {!news ? <p role="status">Chargement des informations…</p> : (
        <ul className="cards">
          {news.map((n) => (
            <li key={n.id} className="card">
              <h2><Link to={`/actualites/${n.id}`}>{n.title}</Link></h2>
              {/* Contraste 5,3:1 : conforme AA, non conforme AAA (1.4.6). */}
              <p className="meta-aa">Publié le <time dateTime={n.date}>{fmt(n.date)}</time></p>
              <p>{n.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
