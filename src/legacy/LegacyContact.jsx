import { useState } from 'react';
import { usePage } from '../usePage.js';
import { useT } from '../i18n.jsx';
import ZoneBadge from '../components/ZoneBadge.jsx';

/*
 * LEGACY PAGE — deliberately NON-COMPLIANT, in every language.
 * It simulates an existing screen delivered before the pilot. Its defects are
 * recorded in the initial baseline (a11y/baseline/<locale>/): the CI does not block
 * on them, but blocks any NEW defect. Fixing a defect and re-running
 * `npm run a11y:baseline` shrinks the baseline (ratchet effect).
 *
 * Planted defects (and who detects them):
 *  - image without a text alternative ........ jsx-a11y lint + axe (image-alt)
 *  - field without a label (placeholder only) . NEITHER axe NOR the linter: axe accepts the
 *                                               placeholder as an accessible name. WCAG 3.3.2
 *                                               defect to be found in manual review → shows the
 *                                               limits of the tool.
 *  - light grey text, 2.8:1 ................... axe (color-contrast) — invisible to the linter
 *  - icon button without a name ............... axe (button-name)
 *  - nameless "third-party" chat widget ....... axe (aria-command-name) — JUSTIFIED EXCLUSION
 */
export default function LegacyContact() {
  const t = useT();
  const h1 = usePage(t('contact.title'));
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 ref={h1} tabIndex={-1}>{t('contact.heading')}</h1>
      <ZoneBadge level="AA" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- legacy defect, tracked in a11y/baseline (A11Y-LEG-01) */}
      <img src="/conseiller.svg" width="120" height="120" />
      <p className="legacy-note">{t('contact.note')}</p>
      <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
        <div className="field">
          <input name="email" type="email" placeholder={t('contact.email.placeholder')} />
        </div>
        <div className="field">
          <label htmlFor="message">{t('contact.message')}</label>
          <textarea id="message" name="message" rows={4} />
        </div>
        <div className="actions">
          <button type="submit">{t('contact.send')}</button>
          <button type="button" className="legacy-icon-btn"><span aria-hidden="true">{t('contact.icon.mail')}</span></button>
        </div>
      </form>
      {sent && <p role="status">{t('contact.sent')}</p>}
      <div className="third-party-chat" data-vendor="chat-widget-v2">
        <div role="button" tabIndex={0} style={{ border: '2px solid #000091', padding: '.5rem', display: 'inline-block', marginTop: '1rem' }}>
          <span aria-hidden="true">{t('contact.icon.chat')}</span>
        </div>
      </div>
    </>
  );
}
