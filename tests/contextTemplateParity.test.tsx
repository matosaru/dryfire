/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { composedStyles } from '../tools/style-sources.mjs';
import {renderToStaticMarkup} from 'react-dom/server';
import {GunSwitcher} from '@dryfire/ui/GunSwitcher';
import {SafetyDisclosure} from '@dryfire/ui/SafetyDisclosure';
import {SafetyDialog} from '@dryfire/ui/SafetyDialog';
import {renderPageTemplates} from '../tools/page-templates.mjs';
function tree(node:Node):unknown {
 if(node.nodeType===Node.TEXT_NODE)return node.textContent?.replace(/\s+/g,' ').trim()||null;
 if(!(node instanceof Element))return null;
 return [node.tagName,[...node.attributes].map(attr=>[attr.name,attr.value]).sort(),[...node.childNodes].map(tree).filter(Boolean)];
}
const parse=(html:string)=>{const host=document.createElement('div');host.innerHTML=html;return host;};
const fixture=(name:string)=>readFileSync(new URL(`./fixtures/legacy-${name}.html`,import.meta.url),'utf8');
test('safety disclosure and gun switcher preserve all released markup and accessibility defaults',()=>{
 const actual=parse(renderToStaticMarkup(<><SafetyDisclosure/><GunSwitcher/></>));
 const legacy=parse(fixture('context'));
 expect(tree(actual.querySelector('.safety-disclosure')!)).toEqual(tree(legacy.querySelector('.safety-disclosure')!));
 expect(tree(actual.querySelector('#gunSwitcherBtn')!)).toEqual(tree(legacy.querySelector('#gunSwitcherBtn')!));
});
test('the native modal retains the exact released nodes, text, labels, constraints and inactive state',()=>{
 expect(tree(parse(renderToStaticMarkup(<SafetyDialog/>)))).toEqual(tree(parse(fixture('safety-modal'))));
});

test('the compiled shell includes the same context/dialog without extra wrappers or automatic image requests',async()=>{
 const {renderAppShell}=await import('../apps/web/src/app/renderAppShell.tsx');
 const legacy=fixture('shell').replace('{{context}}',fixture('context')).replace('{{safetyModal}}',fixture('safety-modal'));
 const actual=renderAppShell().replace('{{footerNotice}}','<p id="previewModeBadge" class="preview-mode-badge" role="status">Private preview · Free mode</p>');
 const rendered=parse(actual);
 expect(rendered.querySelectorAll('link[rel="preload"]')).toHaveLength(0);
 expect(tree(rendered)).toEqual(tree(parse(legacy)));
});

test('build-time page templates contain complete English copy before browser locale chunks load',()=>{
 const html=renderPageTemplates('{{app}}');
 expect(html).not.toContain('⟦');
 expect(html).toContain('Gun name');
 expect(html).toContain('Single trigger press');
 expect(html).toContain('Export backup');
});

test.each([
 ['de','Sicherheitsprüfung','Aktive Waffe','Öffne deine gespeicherten Waffenprofile','Alle Rechte vorbehalten'],
 ['nl','Veiligheidscontrole','Actief wapen','Je opgeslagen wapenprofielen openen','Alle rechten voorbehouden'],
])('shared shell safety, footer and gun labels use %s messages',async(locale,safety,gun,startup,copyright)=>{
 const {renderAppShell}=await import('../apps/web/src/app/renderAppShell.tsx');
 const rendered=parse(renderAppShell(locale as 'de'|'nl'));
 expect(rendered.querySelector('.safety-disclosure')?.textContent).toContain(safety);
 expect(rendered.querySelector('#activeGunName')?.parentElement?.textContent).toContain(gun);
 expect(rendered.querySelector('.startup-message')?.textContent).toContain(startup);
 expect(rendered.querySelector('footer')?.textContent).toContain(copyright);
 expect(rendered.querySelector('footer')?.textContent).not.toContain('All rights reserved.');
 expect(rendered.querySelector('#safetyModalTitle')?.textContent).not.toBe('Confirm safety before practice');
});


test('ordered global CSS matches the CHG-063 candidate after History delete styles became component-owned',()=>{
 const proof=JSON.parse(readFileSync(new URL('../docs/design/proposals/chg-063/review.json',import.meta.url),'utf8'));
 expect(createHash('sha256').update(composedStyles().css).digest('hex')).toBe(proof.globalCssAfterHistoryComponentExtractionSha256);
});
