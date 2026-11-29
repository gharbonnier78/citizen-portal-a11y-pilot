import { usePage } from '../usePage.js';
import { useT } from '../i18n.jsx';

export default function Accessibility() {
  const t = useT();
  const h1 = usePage(t('a11y.title'));
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('a11y.heading')}</h1>
      <p>{t('a11y.status')}</p>
      <h2>{t('a11y.known.heading')}</h2>
      <ul>
        <li>{t('a11y.known.contact')}</li>
      </ul>
      <h2>{t('a11y.method.heading')}</h2>
      <p>{t('a11y.method.text')}</p>
    </>
  );
}
