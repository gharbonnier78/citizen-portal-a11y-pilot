import { Link } from 'react-router-dom';
import { usePage } from '../usePage.js';
import { useT, useHref } from '../i18n.jsx';

export default function NotFound() {
  const t = useT();
  const href = useHref();
  const h1 = usePage(t('notFound.title'));
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('notFound.heading')}</h1>
      <p><Link to={href()}>{t('notFound.home')}</Link></p>
    </>
  );
}
