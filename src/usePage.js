import { useEffect, useRef } from 'react';
import { useT } from './i18n.jsx';

// Unique page title (WCAG 2.4.2) and focus moved to the h1 when the view changes,
// so that screen readers announce the new page in a single-page application.
// On the very first load the focus is NOT moved: the skip link must remain the
// first tab stop (defect found by journey 5).
let initialLoad = true;

export function usePage(title) {
  const t = useT();
  const headingRef = useRef(null);
  useEffect(() => {
    document.title = t('app.titleSuffix', { title });
    if (initialLoad) { initialLoad = false; return; }
    headingRef.current?.focus();
  }, [title, t]);
  return headingRef;
}
