import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import { useT, useHref, useLocale } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';
import { LONG_DATE } from './NewsList.jsx';

export default function NewsArticle() {
  const t = useT();
  const href = useHref();
  const locale = useLocale();
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const h1 = usePage(item ? item.title : t('article.titleLoading'));
  useEffect(() => { api(`/news/${id}`, { locale }).then(setItem); }, [id, locale]);

  return (
    <article>
      <h1 ref={h1} tabIndex={-1}>{item ? item.title : t('article.loading')}</h1>
      <ZoneBadge level="A" />
      {item && (
        <>
          <p className="meta-aa">{t('news.published', { date: <time dateTime={item.date}>{t.date(item.date, LONG_DATE)}</time> })}</p>
          {item.body.map((p) => <p key={p}>{p}</p>)}
        </>
      )}
      <p><Link to={href('news')}>{t('article.back')}</Link></p>
    </article>
  );
}
