import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

export default function NewsArticle() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const h1 = usePage(item ? item.title : 'Information officielle');
  useEffect(() => { api(`/news/${id}`).then(setItem); }, [id]);

  return (
    <article>
      <h1 ref={h1} tabIndex={-1}>{item ? item.title : 'Chargement…'}</h1>
      <ZoneBadge level="A" />
      {item && (
        <>
          <p className="meta-aa">Publié le <time dateTime={item.date}>{item.date}</time></p>
          {item.body.map((p) => <p key={p}>{p}</p>)}
        </>
      )}
      <p><Link to="/actualites">Retour à la liste des informations officielles</Link></p>
    </article>
  );
}
