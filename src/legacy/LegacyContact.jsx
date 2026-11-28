import { useState } from 'react';
import { usePage } from '../usePage.js';
import ZoneBadge from '../components/ZoneBadge.jsx';

/*
 * PAGE HÉRITÉE — volontairement NON CONFORME.
 * Elle simule un existant livré avant le pilote. Ses défauts sont capturés dans
 * la référence initiale (a11y/baseline/) : la CI ne bloque pas sur eux, mais
 * bloque tout NOUVEAU défaut. Corriger un défaut puis relancer
 * `npm run a11y:baseline` fait baisser la référence (effet cliquet).
 *
 * Défauts présents (et qui les détecte) :
 *  - image sans alternative textuelle ........ lint jsx-a11y + axe (image-alt)
 *  - champ sans étiquette (placeholder seul) . NI axe NI le lint : axe accepte le placeholder
 *                                              comme nom accessible. Défaut WCAG 3.3.2 à trouver
 *                                              en revue manuelle → illustre les limites de l'outil.
 *  - texte gris clair 2,8:1 .................. axe (color-contrast) — le lint ne le voit pas
 *  - bouton icône sans nom accessible ........ axe (button-name)
 *  - widget de chat "tiers" sans nom ......... axe (aria-command-name) — EXCLUSION JUSTIFIÉE
 */
export default function LegacyContact() {
  const h1 = usePage('Contact');
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>Contacter un conseiller</h1>
      <ZoneBadge level="AA" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- défaut hérité, suivi dans a11y/baseline (A11Y-LEG-01) */}
      <img src="/conseiller.svg" width="120" height="120" />
      <p className="legacy-note">Réponse sous 48 heures ouvrées. Les champs marqués sont obligatoires.</p>
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div className="field">
          <input name="email" type="email" placeholder="Votre e-mail" />
        </div>
        <div className="field">
          <label htmlFor="message">Votre message</label>
          <textarea id="message" name="message" rows={4} />
        </div>
        <div className="actions">
          <button type="submit">Envoyer</button>
          <button type="button" className="legacy-icon-btn"><span aria-hidden="true">✉</span></button>
        </div>
      </form>
      {sent && <p role="status">Message envoyé (simulation).</p>}
      <div className="third-party-chat" data-vendor="chat-widget-v2">
        <div role="button" tabIndex={0} style={{ border: '2px solid #000091', padding: '.5rem', display: 'inline-block', marginTop: '1rem' }}>
          <span aria-hidden="true">💬</span>
        </div>
      </div>
    </>
  );
}
