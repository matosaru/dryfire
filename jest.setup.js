import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import { loadLocale } from './apps/web/src/localization/runtime.ts';

await loadLocale('en');

if (!globalThis.crypto) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
  });
}
