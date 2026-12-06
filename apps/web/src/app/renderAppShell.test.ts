import {interpolateShellMessage,labelsFor} from './renderAppShell';
import type {Catalog} from '../localization/runtime.ts';

test('shell message interpolation substitutes supplied values and leaves missing optional values blank',()=>{
 expect(interpolateShellMessage('Copyright {{year}} · {{owner}}',{year:2026})).toBe('Copyright 2026 · ');
 expect(interpolateShellMessage('Optional {{owner}}')).toBe('Optional ');
});

test('shell label generation rejects missing shared messages',()=>{
 expect(()=>labelsFor({common:{}} as Catalog)).toThrow('Missing shared shell message: header.home');
});

test.each([['en','Language'],['de','Sprache'],['nl','Taal']])('shell language selector has a localized accessible label for %s',async(locale,label)=>{
 const {renderAppShell}=await import('./renderAppShell');
 const html=renderAppShell(locale as 'en'|'de'|'nl');
 expect(html).toContain(`id="languageSwitcher" class="language-select" aria-label="${label}"`);
 expect(html).toContain(`class="language-code" aria-hidden="true">${locale.toUpperCase()}</span>`);
 expect(html).toMatch(/<option value="en"(?: selected="")?>English<\/option><option value="de"(?: selected="")?>Deutsch<\/option><option value="nl"(?: selected="")?>Nederlands<\/option>/);
});
