import { NavLink, Link } from 'react-router-dom';

const nav = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/actualites', label: 'Informations officielles' },
  { to: '/demarches/acte-naissance', label: 'Démarches' },
  { to: '/connexion', label: 'Mon espace' },
  { to: '/contact', label: 'Contact' },
];

export default function Layout({ children }) {
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu principal</a>
      <header className="site-header">
        <Link to="/" className="logo">Portail citoyen <span className="visually-hidden">— accueil</span></Link>
        <nav aria-label="Navigation principale">
          <ul>
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end}>{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="contenu" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <p>Site de démonstration — toutes les données sont fictives.</p>
        <ul>
          <li><Link to="/accessibilite">Accessibilité : partiellement conforme</Link></li>
          <li><Link to="/contact">Nous contacter</Link></li>
        </ul>
      </footer>
    </>
  );
}
