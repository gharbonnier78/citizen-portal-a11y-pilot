import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

const TABS = [{ id: 'demarches', label: 'Mes démarches' }, { id: 'documents', label: 'Mes documents' }];

// Zone conçue pour viser le niveau AAA : contraste ≥ 7:1, cibles ≥ 44 px,
// pas de limite de temps, intitulés de liens explicites hors contexte (2.4.9),
// abréviations développées (3.1.4), aide contextuelle (3.3.5).
export default function MySpace() {
  const h1 = usePage('Mon espace');
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('demarches');
  const tabRefs = useRef({});

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { navigate('/connexion'); return; }
    api('/me', { token }).then(setMe).catch(() => navigate('/connexion'));
  }, [navigate]);

  function onKeyDown(e) {
    const i = TABS.findIndex((t) => t.id === tab);
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    const nextTab = TABS[(i + dir + TABS.length) % TABS.length].id;
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  return (
    <div className="zone-aaa">
      <h1 ref={h1} tabIndex={-1}>Mon espace</h1>
      <ZoneBadge level="AAA" />
      {!me ? <p role="status">Chargement de vos informations…</p> : (
        <>
          <section aria-labelledby="infos-title">
            <h2 id="infos-title">Mes informations personnelles</h2>
            <dl className="meta-aaa">
              <dt>Nom et prénom</dt><dd>{me.firstName} {me.lastName}</dd>
              <dt>Date de naissance</dt><dd><time dateTime={me.birthDate}>{me.birthDate.split('-').reverse().join('/')}</time></dd>
              <dt>Adresse</dt><dd>{me.address}</dd>
            </dl>
            <p className="hint">Une information est inexacte ? <Link to="/contact">Demander la correction de mes informations personnelles</Link></p>
          </section>

          <section className="tabs" aria-labelledby="suivi-title">
            <h2 id="suivi-title">Suivi</h2>
            <div role="tablist" aria-label="Suivi de mon dossier">
              {TABS.map((t) => (
                <button
                  key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`}
                  aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1}
                  ref={(el) => { tabRefs.current[t.id] = el; }} onClick={() => setTab(t.id)} onKeyDown={onKeyDown}
                >{t.label}</button>
              ))}
            </div>
            <div role="tabpanel" id="panel-demarches" aria-labelledby="tab-demarches" hidden={tab !== 'demarches'} tabIndex={0}>
              <table>
                <caption>Mes démarches en cours et terminées</caption>
                <thead><tr><th scope="col">Référence</th><th scope="col">Démarche</th><th scope="col">Statut</th><th scope="col">Mise à jour</th></tr></thead>
                <tbody>
                  {me.requests.map((r) => (
                    <tr key={r.reference}><td>{r.reference}</td><td>{r.label}</td><td>{r.status}</td><td>{r.updated.split('-').reverse().join('/')}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div role="tabpanel" id="panel-documents" aria-labelledby="tab-documents" hidden={tab !== 'documents'} tabIndex={0}>
              <ul>
                {me.documents.map((d) => (
                  <li key={d.id}>
                    <a href={`/documents/${d.id}.pdf`}>Télécharger le document « {d.label} » (<abbr title="Portable Document Format">PDF</abbr>, {d.size})</a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <button type="button" className="secondary" onClick={() => { sessionStorage.removeItem('token'); navigate('/'); }}>Se déconnecter de mon espace</button>
        </>
      )}
    </div>
  );
}
