/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import {renderSettingsPage} from './renderSettingsPage.tsx';
import {localizeStaticSettings} from './localizedSettings.ts';
import {loadLocale,translate} from '../localization/runtime.ts';

test('server-rendered onboarding Settings localizes without loading the React page enhancement',async()=>{
 document.body.innerHTML=`<div id="settingsView">${renderSettingsPage('')}</div>`;
 await loadLocale('de');
 try{
  localizeStaticSettings(document,translate,'de');
  expect(document.querySelector('#settings-title')?.textContent).toBe('Einstellungen');
  expect(document.querySelector('#importBtn')?.textContent).toContain('Sicherung importieren');
  expect(document.querySelector('#languageHelp')?.textContent).toBe('Wähle die Sprache für die gesamte App.');
  expect((document.querySelector('#language') as HTMLSelectElement).value).toBe('de');
  expect(document.querySelector('#resetLibraryBtn')?.textContent).toBe('Alle Waffen & App-Daten löschen');
  expect(document.querySelector('#settingsView')?.textContent).not.toContain('⟦');
 }finally{await loadLocale('en');}
});
