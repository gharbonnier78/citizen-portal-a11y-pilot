import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref, useLocale } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

const TABS = [{ id: 'requests', key: 'account.tabs.requests' }, { id: 'documents', key: 'account.tabs.documents' }];
const SHORT_DATE = { day: '2-digit', month: '2-digit', year: 'numeric' };

// Zone designed to target level AAA: contrast ≥ 7:1, targets ≥ 44 px,
// no time limit, link text meaningful out of context (2.4.9),
// abbreviations expanded (3.1.4), context-sensitive help (3.3.5).
export default function MySpace() {
  const t = useT();
  const href = useHref();
  const locale = useLocale();
  const h1 = usePage(t('account.title'));
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [tab, setTab] = useState('requests');
  const tabRefs = useRef({});

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { navigate(href('sign-in')); return; }
    api('/me', { token, locale }).then(setMe).catch(() => navigate(href('sign-in')));
  }, [navigate, locale]);

  function onKeyDown(e) {
    const i = TABS.findIndex((x) => x.id === tab);
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key] * (document.documentElement.dir === 'rtl' ? -1 : 1);
    if (!dir) return;
    const nextTab = TABS[(i + dir + TABS.length) % TABS.length].id;
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  const abbr = (chunks) => <abbr title={t('account.documents.pdf')}>{chunks}</abbr>;

  return (
    <div className="zone-aaa">
      <h1 ref={h1} tabIndex={-1}>{t('account.heading')}</h1>
      <ZoneBadge level="AAA" />
      {!me ? <p role="status">{t('account.loading')}</p> : (
        <>
          <section aria-labelledby="info-title">
            <h2 id="info-title">{t('account.info.heading')}</h2>
            <dl className="meta-aaa">
              <dt>{t('account.info.name')}</dt><dd>{me.firstName} {me.lastName}</dd>
              <dt>{t('account.info.birthDate')}</dt><dd><time dateTime={me.birthDate}>{t.date(me.birthDate, SHORT_DATE)}</time></dd>
              <dt>{t('account.info.address')}</dt><dd>{me.address}</dd>
            </dl>
            <p className="hint">{t('account.info.help')} <Link to={href('contact')}>{t('account.info.fix')}</Link></p>
          </section>

          <section className="tabs" aria-labelledby="tracking-title">
            <h2 id="tracking-title">{t('account.tracking.heading')}</h2>
            <div role="tablist" aria-label={t('account.tabs.label')}>
              {TABS.map((x) => (
                <button
                  key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-controls={`panel-${x.id}`}
                  aria-selected={tab === x.id} tabIndex={tab === x.id ? 0 : -1}
                  ref={(el) => { tabRefs.current[x.id] = el; }} onClick={() => setTab(x.id)} onKeyDown={onKeyDown}
                >{t(x.key)}</button>
              ))}
            </div>
            <div role="tabpanel" id="panel-requests" aria-labelledby="tab-requests" hidden={tab !== 'requests'} tabIndex={0}>
              <table>
                <caption>{t('account.requests.caption')}</caption>
                <thead><tr>
                  <th scope="col">{t('account.requests.reference')}</th><th scope="col">{t('account.requests.label')}</th>
                  <th scope="col">{t('account.requests.status')}</th><th scope="col">{t('account.requests.updated')}</th>
                </tr></thead>
                <tbody>
                  {me.requests.map((r) => (
                    <tr key={r.reference}><td>{r.reference}</td><td>{r.label}</td><td>{r.status}</td><td>{t.date(r.updated, SHORT_DATE)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div role="tabpanel" id="panel-documents" aria-labelledby="tab-documents" hidden={tab !== 'documents'} tabIndex={0}>
              <ul>
                {me.documents.map((d) => (
                  <li key={d.id}>
                    <a href={`/documents/${d.id}.pdf`}>{t('account.documents.download', { label: d.label, size: d.size, abbr })}</a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <button type="button" className="secondary" onClick={() => { sessionStorage.removeItem('token'); navigate(href()); }}>{t('account.signOut')}</button>
        </>
      )}
    </div>
  );
}
