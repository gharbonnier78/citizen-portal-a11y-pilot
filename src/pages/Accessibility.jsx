import { usePage } from '../usePage.js';

export default function Accessibility() {
  const h1 = usePage("Déclaration d'accessibilité");
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Déclaration d'accessibilité</h1>
      <p>Ce site de démonstration est <strong>partiellement conforme</strong>.</p>
      <h2>Contenus non accessibles connus</h2>
      <ul>
        <li>La page « Contact » (ancienne version) présente des défauts recensés dans la référence initiale du pilote.</li>
      </ul>
      <h2>Méthode</h2>
      <p>Tests automatisés (axe-core) sur les parcours, complétés par une revue manuelle et des essais avec des technologies d'assistance.</p>
    </>
  );
}
