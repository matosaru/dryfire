/** @jest-environment jsdom */
import '@dryfire/testing/setup';
import {loadLocale,translate} from '../localization/runtime.ts';
import {appPathFor} from '../../../../src/appPaths.js';
import {localizedShellCopy,localizeAppShell} from './localizedShell.ts';

function shell(){
 document.body.innerHTML=`<header><a id="brandHome"></a><nav class="header-links"><a id="aboutBtn" title="About"><span class="header-tooltip"></span></a><a id="contactBtn"><span class="header-tooltip"></span></a><button id="settingsShortcut"><span class="header-tooltip"></span></button></nav></header>
 <nav class="tabs"><button class="tab" data-view="home"><span class="nav-glyph"></span>Home</button><button class="tab" data-view="learn"><span class="nav-glyph"></span>Learn</button><button class="tab" data-view="drills"><span class="nav-glyph"></span>Drills</button><button class="tab" data-view="history"><span class="nav-glyph"></span>History</button><label class="tab tab-language"><span class="language-code">EN</span><select id="languageSwitcher" aria-label="Language"><option value="en">English</option><option value="de">Deutsch</option><option value="nl">Nederlands</option></select></label></nav>
 <footer>English disclosure<p class="copyright">English copyright</p><p id="previewModeBadge">Private preview · Free mode</p></footer>
 <dialog class="safety-modal"><h2 id="safetyModalTitle">English modal title</h2><p id="safetyModalDescription">English modal description</p><p class="muted small">English limitation</p><label class="checkbox-row"><input type="checkbox"> English modal acknowledgement</label><button id="safetyConfirmBtn">English confirm</button><button id="safetyCancelBtn">English cancel</button></dialog>
 <details class="safety-disclosure"><summary>English safety <span id="safetySummaryState">English status</span></summary><section class="safety-card"><h2 id="safety-title">English safety heading</h2><p>English safety instructions</p><label class="checkbox-row"><input id="safetyAck" type="checkbox"> English disclosure acknowledgement</label></section></details>`;
}

function update(locale:'en'|'de'|'nl'){
 localizeAppShell(document,locale,localizedShellCopy(translate),(view,activeLocale)=>appPathFor({view,locale:activeLocale}));
}

test('locale changes update fallback shell labels, canonical in-app links, footer and safety copy',async()=>{
 shell();
 try{
  await loadLocale('de');update('de');
  expect(document.documentElement.lang).toBe('de');
  expect(document.querySelector('.tabs')).toHaveAttribute('aria-label','Hauptnavigation');
  expect(document.querySelector('.tab[data-view="drills"]')?.textContent?.trim()).toBe('Übungen');
  expect(document.getElementById('languageSwitcher')).toHaveAttribute('aria-label','Sprache');expect(document.getElementById('languageSwitcher')).toHaveValue('de');expect(document.querySelector('.language-code')).toHaveTextContent('DE');
  expect(document.getElementById('brandHome')).toHaveAttribute('href','/de/');
  expect(document.getElementById('aboutBtn')).toHaveAttribute('href','/de/about/');
  expect(document.getElementById('contactBtn')).toHaveAttribute('aria-label','Kontakt');
  expect(document.getElementById('aboutBtn')).not.toHaveAttribute('title');
  expect(document.getElementById('settingsShortcut')?.querySelector('.header-tooltip')).toHaveTextContent('Einstellungen');
  expect(document.querySelector('footer')?.firstChild).toHaveProperty('textContent',expect.stringContaining('Mikrofonzugriff endet'));
  expect(document.querySelector('.copyright')).toHaveTextContent('Alle Rechte vorbehalten');
  expect(document.getElementById('previewModeBadge')).toHaveTextContent('Private preview · Free mode');
  expect(document.getElementById('safetyModalTitle')).toHaveTextContent('Sicherheit vor dem Üben bestätigen');
  expect(document.getElementById('safetyConfirmBtn')).toHaveTextContent('Bestätigen und fortfahren');
  expect(document.querySelector('.safety-card p')).toHaveTextContent('Vergewissere dich, dass die Waffe entladen ist');
  (document.getElementById('safetyAck') as HTMLInputElement).checked=true;
  update('de');
  expect(document.getElementById('safetySummaryState')).toHaveTextContent('Für diese Sitzung bestätigt');
  await loadLocale('en');update('en');
  expect(document.getElementById('brandHome')).toHaveAttribute('href','/');
  expect(document.getElementById('aboutBtn')).toHaveAttribute('href','/about/');
  expect(document.querySelector('.tab[data-view="drills"]')).toHaveTextContent('Drills');
 }finally{await loadLocale('en');}
});

test('localizing a partial server shell safely skips absent controls and non-text nodes',async()=>{
 document.body.innerHTML='<header><a id="brandHome"></a><button id="aboutBtn"><span>icon</span></button></header><nav class="tabs"><button class="tab" data-view="home"><span>icon</span></button><button class="tab" data-view="learn"></button></nav><footer><span></span></footer><details class="safety-disclosure"><summary><span>icon</span></summary></details><dialog class="safety-modal"><label class="checkbox-row"><input type="checkbox"></label></dialog>';
 await loadLocale('nl');
 expect(()=>update('nl')).not.toThrow();
 expect(document.getElementById('brandHome')).toHaveAttribute('href','/nl/');
 expect(document.getElementById('aboutBtn')).toHaveAttribute('aria-label','Over');
 expect(document.querySelector('.tab[data-view="home"]')).not.toHaveAttribute('aria-label');
 document.getElementById('brandHome')?.remove();
 document.querySelector('.tabs')?.remove();
 expect(()=>update('nl')).not.toThrow();
 await loadLocale('en');
});
