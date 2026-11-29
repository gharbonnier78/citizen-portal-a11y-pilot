import { NavLink, Link, useLocation } from 'react-router-dom';
import { useT, useHref, useLocale, PUBLIC_LOCALES } from '../i18n.jsx';

const NAV = [
  { route: '', key: 'layout.nav.home', end: true },
  { route: 'news', key: 'layout.nav.news' },
  { route: 'services/birth-certificate', key: 'layout.nav.services' },
  { route: 'sign-in', key: 'layout.nav.account' },
  { route: 'contact', key: 'layout.nav.contact' },
];

// Language switcher: each language is written in its own language and carries its
// own lang attribute, so that screen readers pronounce it correctly (WCAG 3.1.2).
function LanguageSwitcher() {
  const t = useT();
  const locale = useLocale();
  const { pathname } = useLocation();
  const rest = pathname.split('/').slice(2).join('/');
  return (
    <nav aria-label={t('layout.lang.label')} className="lang-switcher">
      <ul>
        {PUBLIC_LOCALES.map(({ code, name }) => (
          <li key={code}>
            <a href={`/${code}/${rest}`} lang={code} hrefLang={code} aria-current={code === locale ? 'true' : undefined}>{name}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Layout({ children }) {
  const t = useT();
  const href = useHref();
  return (
    <>
      <a className="skip-link" href="#main-content">{t('layout.skipLink')}</a>
      <header className="site-header">
        <Link to={href()} className="logo">{t('app.name')} <span className="visually-hidden">{t('layout.homeLinkHidden')}</span></Link>
        <nav aria-label={t('layout.nav.label')}>
          <ul>
            {NAV.map((item) => (
              <li key={item.route}>
                <NavLink to={href(item.route)} end={item.end}>{t(item.key)}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <LanguageSwitcher />
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <p>{t('layout.footer.demo')}</p>
        {/* Version of the build: to be noted by a manual evaluator, to match the automated run. */}
        <p className="build-info">{t('layout.footer.version', { version: import.meta.env.VITE_APP_VERSION, commit: import.meta.env.VITE_APP_COMMIT })}</p>
        <ul>
          <li><Link to={href('accessibility')}>{t('layout.footer.a11y')}</Link></li>
          <li><Link to={href('contact')}>{t('layout.footer.contact')}</Link></li>
        </ul>
      </footer>
    </>
  );
}
