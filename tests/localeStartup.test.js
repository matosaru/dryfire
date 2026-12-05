import {DEFAULT_LOCALE, resolveStartupLocale} from '../src/locales.js';

describe('startup locale preference', () => {
  test.each([
    [null, {locale: 'en', redirectTo: null, clearStoredLocale: false}],
    ['en', {locale: 'en', redirectTo: null, clearStoredLocale: false}],
    ['de', {locale: 'de', redirectTo: '/de/', clearStoredLocale: false}],
    ['nl', {locale: 'nl', redirectTo: '/nl/', clearStoredLocale: false}],
  ])('root URL honors stored locale %s', (storedLocale, expected) => {
    expect(resolveStartupLocale('/', storedLocale)).toEqual(expected);
  });

  test.each([
    ['/de/settings/', 'de'],
    ['/nl/drills/', 'nl'],
    ['/settings/', DEFAULT_LOCALE],
  ])('explicit path %s selects its locale regardless of stored preference', (path, locale) => {
    expect(resolveStartupLocale(path, 'en')).toEqual({locale, redirectTo: null, clearStoredLocale: false});
  });

  test('unsupported stored locale is cleared and falls back to English', () => {
    expect(resolveStartupLocale('/', 'fr')).toEqual({locale: 'en', redirectTo: null, clearStoredLocale: true});
  });
});
