import { Link } from 'react-router-dom';
import { usePage } from '../usePage.js';

export default function NotFound() {
  const h1 = usePage('Page introuvable');
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Page introuvable</h1>
      <p><Link to="/">Revenir à l'accueil</Link></p>
    </>
  );
}
