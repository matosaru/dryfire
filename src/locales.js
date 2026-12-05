export const SUPPORTED_LOCALES=Object.freeze(['en','de','nl']);
export const DEFAULT_LOCALE='en';
export const normalizeLocale=value=>value==='en'||value==='de'||value==='nl'?value:DEFAULT_LOCALE;

/** Resolve the first app locale without letting saved preferences override explicit locale URLs. */
export function resolveStartupLocale(path, storedLocale) {
  const hasStoredLocale = storedLocale !== null && storedLocale !== undefined;
  const supportedStoredLocale = SUPPORTED_LOCALES.includes(storedLocale);
  const localeInPath = typeof path === 'string' ? path.match(/^\/(de|nl)(?:\/|$)/)?.[1] : undefined;
  const locale = localeInPath ?? (path === '/' && supportedStoredLocale ? storedLocale : DEFAULT_LOCALE);
  return {
    locale,
    redirectTo: path === '/' && !localeInPath && supportedStoredLocale && storedLocale !== DEFAULT_LOCALE
      ? `/${storedLocale}/`
      : null,
    clearStoredLocale: hasStoredLocale && !supportedStoredLocale,
  };
}
