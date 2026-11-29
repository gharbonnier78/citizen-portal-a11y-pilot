// Client-side internationalisation: the language comes from the URL prefix (/en/…, /fr/…).
// Messages are ICU strings from i18n/site/<locale>.json, formatted by react-intl (FormatJS).
import { createContext, useContext, useEffect, useMemo } from 'react';
import { IntlProvider, useIntl } from 'react-intl';
import config from '../i18n/locales.json';

const catalogues = import.meta.glob('../i18n/site/*.json', { eager: true, import: 'default' });
const messagesOf = (locale) => catalogues[`../i18n/site/${locale}.json`];

export const DEFAULT_LOCALE = config.default;
const allInfo = { ...config.locales, ...config.pseudo };
/** Locales offered to visitors (pseudo-locales are reachable by URL only, for testing). */
export const PUBLIC_LOCALES = Object.entries(config.locales).map(([code, info]) => ({ code, ...info }));
export const isSupported = (locale) => Boolean(allInfo[locale] && messagesOf(locale));

const LocaleContext = createContext(DEFAULT_LOCALE);
export const useLocale = () => useContext(LocaleContext);

export function LocaleProvider({ locale, children }) {
  const info = allInfo[locale];
  useEffect(() => {
    // The server already sets lang/dir; this keeps them right after in-app language changes.
    document.documentElement.lang = locale;
    document.documentElement.dir = info.dir;
  }, [locale, info.dir]);
  return (
    <LocaleContext.Provider value={locale}>
      <IntlProvider locale={info.intl} messages={messagesOf(locale)} onError={(e) => { throw e; }}>
        {children}
      </IntlProvider>
    </LocaleContext.Provider>
  );
}

// Tags allowed inside messages; callers may override them (e.g. <abbr> needs a title).
const richTags = {
  strong: (chunks) => <strong>{chunks}</strong>,
};

/** t(id, values) → translated string (or nodes when the message contains tags). */
export function useT() {
  const intl = useIntl();
  return useMemo(() => {
    const t = (id, values) => intl.formatMessage({ id }, { ...richTags, ...values });
    t.date = (iso, options) => intl.formatDate(new Date(`${iso}T12:00:00Z`), { timeZone: 'UTC', ...options });
    return t;
  }, [intl]);
}

/** Builds a localised in-app path: href('news') → /fr/news. */
export function useHref() {
  const locale = useLocale();
  return (route = '') => `/${locale}/${route}`.replace(/\/+$/, '/');
}
