import { useT } from '../i18n.jsx';

// Shows the WCAG level targeted "by design" for the displayed zone.
// The data-a11y-level attribute is read by the tests to check that the level
// declared by the page is the level being scanned.
export default function ZoneBadge({ level }) {
  const t = useT();
  return (
    <p data-a11y-level={level}>
      <span className="zone-badge">{t('zone.badge', { level })}</span>
    </p>
  );
}
