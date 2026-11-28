import { useEffect, useRef } from 'react';

// Titre de page unique (WCAG 2.4.2) + déplacement du focus sur le h1 lors d'un
// changement de vue, pour que les lecteurs d'écran annoncent la nouvelle page
// dans une application à page unique.
// Au tout premier chargement, on NE déplace PAS le focus : le lien d'évitement
// doit rester le premier arrêt de tabulation (défaut trouvé par le parcours 5).
let initialLoad = true;

export function usePage(title) {
  const headingRef = useRef(null);
  useEffect(() => {
    document.title = `${title} — Portail citoyen`;
    if (initialLoad) { initialLoad = false; return; }
    headingRef.current?.focus();
  }, [title]);
  return headingRef;
}
