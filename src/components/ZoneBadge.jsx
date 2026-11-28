// Indique le niveau WCAG visé "par conception" pour la zone affichée.
// L'attribut data-a11y-level est lu par les tests pour vérifier la cohérence
// entre le niveau déclaré dans la page et le niveau scanné.
export default function ZoneBadge({ level }) {
  return (
    <p data-a11y-level={level}>
      <span className="zone-badge">Niveau WCAG visé : {level}</span>
    </p>
  );
}
