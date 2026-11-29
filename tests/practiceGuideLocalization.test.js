/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import '@dryfire/testing/setup';
import {act} from '@testing-library/react';
import {serialize,deserialize} from 'node:v8';
import {renderPageTemplates} from '../tools/page-templates.mjs';
import {createPracticeGuideController} from '../src/practiceGuideController.js';
import {mountGuidePage} from '../apps/web/src/app/guidePage.tsx';
import {mountGuideContents} from '../apps/web/src/app/guideContents.tsx';
import {loadLocale} from '../apps/web/src/localization/runtime.ts';
const originalClone=globalThis.structuredClone;
beforeAll(()=>{globalThis.structuredClone=value=>deserialize(serialize(value));});
afterAll(()=>{globalThis.structuredClone=originalClone;});
afterEach(async()=>{document.body.replaceChildren();await loadLocale('en');});
test('an already open guide refreshes all retained guidance after locale changes',async()=>{
 document.body.innerHTML=renderPageTemplates('{{app}}');
 const controller=createPracticeGuideController({onBack:()=>{}});
 controller.open({type:'practice',mode:'single',gunId:'gun-a',routeKey:'setup-a',config:{repetitions:2}});
 await loadLocale('de');controller.refreshLocale();
 expect(document.getElementById('practiceGuidePlayBtn')).toHaveTextContent('Beispiel abspielen');
 expect(document.getElementById('practiceGuideKind')).toHaveTextContent('ÜBUNGSANLEITUNG');
 expect(document.getElementById('practiceGuideName').textContent).not.toBe('Single trigger press');
 expect(document.getElementById('practiceGuideSteps').textContent).not.toContain('Wait');
});
test('retained guide example labels follow locale changes after mounting',async()=>{
 await loadLocale('en');document.body.innerHTML=renderPageTemplates('{{app}}');
 const controller=createPracticeGuideController({onBack:()=>{}});let exampleView,pageView;
 controller.open({type:'practice',mode:'single',gunId:'gun-a',routeKey:'setup-a',config:{repetitions:2}});
 act(()=>{controller.connectView((...args)=>exampleView=mountGuideContents(...args));controller.connectPage((...args)=>pageView=mountGuidePage(...args));});
 await loadLocale('de');act(()=>controller.refreshLocale());
 const guide=document.getElementById('practiceGuideView');
 expect(guide?.querySelector('.guide-example-label')).toHaveTextContent('SIMULIERTES BEISPIEL');
 expect(guide?.querySelector('.practice-counters > div:nth-child(2) > span')).toHaveTextContent('Klicks');
 expect(guide?.querySelector('#example-practiceCompletedLabel')).toHaveTextContent('Versuche');
 expect(guide?.querySelector('#example-practiceRemainingLabel')).toHaveTextContent('Übrig');
 expect(guide?.querySelector('#practiceGuidePlayBtn')).toHaveTextContent('Beispiel abspielen');
 act(()=>{exampleView?.dispose();pageView?.dispose();});
});
test('guide localization tolerates an example with optional controls omitted',()=>{
 document.body.innerHTML=renderPageTemplates('{{app}}');
 const host=document.getElementById('practiceGuideView');
 host?.querySelector('#practiceGuidePlayBtn')?.remove();
 host?.querySelector('#example-practiceElapsed')?.parentElement?.remove();
 host?.querySelector('#example-sessionRun .session-timing-note')?.remove();
 host?.querySelector('#example-sessionReview .session-timing-note')?.remove();
 let page;
 act(()=>{page=mountGuidePage(host,{onBack:()=>{},onAction:()=>{}});});
 expect(host?.hasAttribute('data-react-guide')).toBe(true);
 act(()=>page?.dispose());
});
test.each([
 ['de','Beispiel abspielen','Beispiel stoppen','Beispiel: Das Mikrofon hört zu.'],
 ['nl','Voorbeeld afspelen','Voorbeeld stoppen','Voorbeeld: de microfoon luistert.'],
])('guide example controls and accessible description update in %s',async(locale,play,stop,earlyDescription)=>{
 await loadLocale(locale);document.body.innerHTML=renderPageTemplates('{{app}}');
 const controller=createPracticeGuideController({onBack:()=>{}});
 const guide=controller.open({type:'practice',mode:'single',gunId:'gun-a',routeKey:'setup-a',config:{repetitions:2}});
 expect(document.getElementById('practiceGuidePlayBtn')).toHaveTextContent(play);
 expect(document.getElementById('example-practiceStopBtn')).toHaveAttribute('aria-label',stop);
 expect(document.getElementById('practiceGuideExample')).toHaveAttribute('aria-label',expect.stringContaining(guide.title));
 document.getElementById('practiceGuideEarlyBtn').click();
 expect(document.getElementById('practiceGuidePlayBtn')).toHaveTextContent(play);
 expect(document.getElementById('practiceGuideExample').getAttribute('aria-label')).toContain(earlyDescription);
 controller.pause();
});
