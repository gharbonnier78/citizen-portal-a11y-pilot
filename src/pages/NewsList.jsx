import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref, useLocale } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

export const LONG_DATE = { day: 'numeric', month: 'long', year: 'numeric' };

export default function NewsList() {
  const t = useT();
  const href = useHref();
  const locale = useLocale();
  const h1 = usePage(t('news.title'));
  const [news, setNews] = useState(null);
  useEffect(() => { api('/news', { locale }).then(setNews); }, [locale]);

  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('news.heading')}</h1>
      <ZoneBadge level="A" />
      {!news ? <p role="status">{t('news.loading')}</p> : (
        <ul className="cards">
          {news.map((n) => (
            <li key={n.id} className="card">
              <h2><Link to={href(`news/${n.id}`)}>{n.title}</Link></h2>
              {/* Contrast 5.3:1: AA compliant, not AAA (1.4.6) — deliberate. */}
              <p className="meta-aa">{t('news.published', { date: <time dateTime={n.date}>{t.date(n.date, LONG_DATE)}</time> })}</p>
              <p>{n.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
