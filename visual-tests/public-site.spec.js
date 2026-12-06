import{test,expect}from'@playwright/test';import{readFileSync}from'node:fs';
import{PUBLIC_ROUTES,ALL_PUBLIC_ROUTES,CANONICAL_ORIGIN}from'../site/routes.js';import{edition}from'./catalog.js';
import{DRILLS}from'../src/drills.js';import{appPathFor,guidePathFor}from'../src/appPaths.js';
const library=JSON.parse(readFileSync(new URL('./fixtures/library.json',import.meta.url)));
async function restore(page,path='/'){page.on('dialog',d=>d.accept());await page.goto(path);await expect(page.locator('#gunSetupView')).toBeVisible();await page.locator('#restoreGunBackupBtn').click();await page.locator('#importFile').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});}
test('favicon is available at its conventional URL',async({request,browserName})=>{test.skip(edition!=='public'||browserName!=='chromium','One generated favicon is shared by editions and browsers.');const response=await request.get('/favicon.ico');expect(response.status()).toBe(200);expect((await response.body()).readUInt16LE(2)).toBe(1);});
test('public information is readable without JavaScript; the app root discloses its requirement',async({browser})=>{
 test.skip(edition!=='public','The generated no-JavaScript public pages are edition-independent.');
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});const page=await context.newPage();
 for(const route of PUBLIC_ROUTES){const response=await page.goto(route.path);await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://easydryfire.com'+route.path);if(route.id==='home'){expect(await response.text()).toContain('Enable JavaScript');}else if(route.appView){await expect(page.locator('#'+route.appView+'View')).toBeVisible();await expect(page.locator('#'+route.appView+'View')).toContainText(route.heading);}else await expect(page.locator('h1')).toHaveText(route.heading);expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);}
 await context.close();
});
test('German and Dutch public routes are complete, indexable and fit mobile without JavaScript',async({browser})=>{
 test.skip(edition!=='public','Localized SEO routes are generated in the public edition.');
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const page=await context.newPage();
 for(const route of ALL_PUBLIC_ROUTES.filter(row=>row.locale!=='en')){
  const response=await page.goto(route.path);expect(response?.status(),route.path).toBe(200);
  expect(await page.locator('html').getAttribute('lang'),route.path).toBe(route.locale);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href',CANONICAL_ORIGIN+route.path);
  await expect(page).toHaveTitle(route.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content',route.description);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content',route.locale==='de'?'de_DE':'nl_NL');
  await expect(page.locator('h1')).toHaveText(route.heading);
  expect(await page.locator('link[rel="alternate"]').count(),route.path).toBe(4);
  if(route.id==='home'){
   const language=page.locator('.tab-language-menu');await expect(language).toHaveAttribute('data-locale',route.locale);
   await expect(language.locator('summary')).toHaveAttribute('aria-label',`${route.locale==='de'?'Sprache':'Taal'}: ${route.locale==='de'?'Deutsch':'Nederlands'}`);
   await language.locator('summary').click();
   const target=ALL_PUBLIC_ROUTES.find(candidate=>candidate.id===route.id&&candidate.locale===(route.locale==='de'?'nl':'de'));
   await language.getByRole('link',{name:route.locale==='de'?'Nederlands':'Deutsch'}).click();await expect(page).toHaveURL(new RegExp(`${target?.locale==='de'?'/de/':'/nl/'}$`));
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),route.path).toBeLessThanOrEqual(0);
 }
 await context.close();
});
test('changing Settings language preserves local gun/history data and the matching app route',async({page})=>{
 await restore(page);const expectedEvents=library.events.filter(row=>row.gunId===library.activeGunId).length;
 await expect(page.locator('#homeView')).toBeVisible();await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await page.locator('#settingsShortcut').click();await expect(page).toHaveURL(/\/settings\/$/);
 await page.locator('#language').selectOption('de');await expect(page).toHaveURL(/\/de\/settings\/$/);
 await expect(page.locator('html')).toHaveAttribute('lang','de');await expect(page.locator('#settings-title')).toHaveText('Einstellungen');
 await expect(page.locator('#language')).toHaveValue('de');await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await expect(page.locator('#activeGunType')).toHaveText('Kurzwaffen');await expect(page.locator('.gun-switcher-label')).toHaveText('Aktive Waffe');await expect(page.locator('.gun-switcher-action')).toContainText('Waffe wechseln');
 await expect(page.locator('.safety-disclosure summary')).toContainText('Sicherheitsprüfung');await expect(page.locator('#safetySummaryState')).toHaveText('Vor der Aufnahme erforderlich');await expect(page.locator('#safety-title')).toHaveText('Sicherheit zuerst');await expect(page.locator('#safetyAck').locator('..')).toContainText('Ich bestätige die Sicherheitsprüfung.');
 await page.locator('.tab[data-view="history"]').click();await expect(page).toHaveURL(/\/de\/history\/$/);await expect(page.locator('html')).toHaveAttribute('lang','de');
 await expect(page.locator('#history-title')).toHaveText('Verlauf');await expect(page.locator('#historyList .history-item')).toHaveCount(expectedEvents);
 await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','de');await expect(page.locator('#history-title')).toHaveText('Verlauf');
 await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await page.goto('/');await expect(page).toHaveURL(/\/de\/$/);await expect(page.locator('html')).toHaveAttribute('lang','de');
 await page.locator('#settingsShortcut').click();await expect(page.locator('#settings-title')).toHaveText('Einstellungen');await expect(page.locator('#language')).toHaveValue('de');await page.locator('#language').selectOption('en');await expect(page).toHaveURL(/\/settings\/$/);await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goto('/');await expect(page).toHaveURL(/\/$/);await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goto('/nl/settings/');await expect(page.locator('html')).toHaveAttribute('lang','nl');await expect(page.locator('#settings-title')).toHaveText('Instellingen');await expect(page.locator('#language')).toHaveValue('nl');
});
test('bottom language selector preserves the active app page and persists the selection',async({page})=>{
 await restore(page);await expect(page.locator('#homeView')).toBeVisible();await page.goto('/history/');await expect(page.locator('#historyView')).toBeVisible();
 await page.locator('#languageSwitcher').selectOption('de');await expect(page).toHaveURL(/\/de\/history\/$/);await expect(page.locator('#history-title')).toHaveText('Verlauf');
 await expect(page.locator('#languageSwitcher')).toHaveValue('de');await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await page.locator('#languageSwitcher').selectOption('nl');await expect(page).toHaveURL(/\/nl\/history\/$/);await expect(page.locator('#history-title')).toHaveText('Geschiedenis');
 await page.locator('#languageSwitcher').selectOption('en');await expect(page).toHaveURL(/\/history\/$/);await expect(page.locator('#history-title')).toHaveText('History');
 await page.locator('#settingsShortcut').click();await expect(page.locator('#language')).toHaveValue('en');
});
test('cold localized Settings routes refresh the full shell and dynamic summaries',async({page})=>{
 await restore(page);await expect(page.locator('#homeView')).toBeVisible();await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 for(const locale of ['de','nl']){
  await page.goto(`/${locale}/settings/`);await expect(page).toHaveURL(new RegExp(`/${locale}/settings/$`));await expect(page.locator('html')).toHaveAttribute('lang',locale);await expect(page.locator('#settingsView')).toHaveAttribute('data-react-settings','');
  await expect(page.locator('#settings-title')).toHaveText(locale==='de'?'Einstellungen':'Instellingen');await expect(page.locator('#language')).toHaveValue(locale);
  await expect(page.locator('label[for="noiseFilter"]')).toContainText(locale==='de'?'Rauschfilter':'Ruisfilter');await expect(page.locator('label[for="appearance"]')).toContainText(locale==='de'?'Darstellung':'Weergave');await expect(page.locator('label[for="measurementSystem"]')).toContainText(locale==='de'?'Maßeinheiten':'Maateenheden');await expect(page.locator('#languageHelp')).toHaveText(locale==='de'?'Wähle die Sprache für die gesamte App.':'Kies de taal voor de hele app.');
  await expect(page.locator('.safety-disclosure summary')).toContainText(locale==='de'?'Sicherheitsprüfung':'Veiligheidscontrole');
  await expect(page.locator('#safetySummaryState')).toHaveText(locale==='de'?'Vor der Aufnahme erforderlich':'Vereist vóór opname');
  await expect(page.locator('#safety-title')).toHaveText(locale==='de'?'Sicherheit zuerst':'Veiligheid eerst');
  await expect(page.locator('#safetyAck').locator('..')).toContainText(locale==='de'?'Ich bestätige die Sicherheitsprüfung.':'Ik bevestig de veiligheidscontrole.');
  await expect(page.locator('#activeGunType')).toHaveText(locale==='de'?'Kurzwaffen':'Handvuurwapens');
  await expect(page.locator('.gun-switcher-label')).toHaveText(locale==='de'?'Aktive Waffe':'Actief wapen');
  await expect(page.locator('.gun-switcher-action')).toContainText(locale==='de'?'Waffe wechseln':'Wapen wisselen');
  await expect(page.locator('#soundResetSummary')).toContainText(locale==='de'?'gelernte Beispiele':'geleerde voorbeelden');
  await expect(page.locator('#soundResetSummary')).not.toContainText(/learned samples|calibration samples/i);
 }
});
test('locale paths are authoritative and the root honors saved language',async({page})=>{
 await restore(page);await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await page.locator('#settingsShortcut').click();await page.locator('#language').selectOption('de');await expect(page.locator('html')).toHaveAttribute('lang','de');
 for(const [path,locale,titleId,title]of [['/nl/learn/','nl','learn-title','Geluiden leren'],['/de/drills/','de','drills-title','Übungen'],['/nl/history/','nl','history-title','Geschiedenis']]){
  await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang',locale);await expect(page.locator('#'+titleId)).toHaveText(title);
 }
 await page.goto('/');await expect(page).toHaveURL(/\/de\/$/);await expect(page.locator('html')).toHaveAttribute('lang','de');
 await page.locator('#settingsShortcut').click();await expect(page.locator('#language')).toHaveValue('de');await page.locator('#language').selectOption('nl');await expect(page).toHaveURL(/\/nl\/settings\/$/);await expect(page.locator('html')).toHaveAttribute('lang','nl');
 await page.goto('/');await expect(page).toHaveURL(/\/nl\/$/);await expect(page.locator('html')).toHaveAttribute('lang','nl');
 await page.locator('#settingsShortcut').click();await expect(page.locator('#language')).toHaveValue('nl');await page.locator('#language').selectOption('en');await expect(page).toHaveURL(/\/settings\/$/);await expect(page.locator('html')).toHaveAttribute('lang','en');
 await page.goto('/');await expect(page).toHaveURL(/\/$/);await expect(page.locator('html')).toHaveAttribute('lang','en');await page.goto('/drills/');await expect(page.locator('html')).toHaveAttribute('lang','en');
});
test('changing locale refreshes Settings, retained Practice setup and Sequence setup copy',async({page})=>{
 await restore(page);await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');await page.locator('#settingsShortcut').click();await expect(page).toHaveURL(/\/settings\/$/);await expect(page.locator('#language')).toBeVisible();await page.locator('#language').selectOption('de');await expect(page).toHaveURL(/\/de\/settings\/$/);
 await expect(page.locator('#soundResetSummary')).toContainText('gelernte Beispiele');await expect(page.locator('#soundResetSummary')).not.toContainText('learned samples');await expect(page.locator('#deviceCheck')).toContainText('Sichere Verbindung');
 await page.locator('.tab[data-view="drills"]').click();await expect(page.locator('#drillsView')).toHaveAttribute('data-react-drills','');await expect(page.locator('#drills-title')).toHaveText('Übungen');await expect(page.locator('#practiceCatalog h3').first()).toHaveText('Einzelner Abzugsdruck');await expect(page.locator('#practiceCatalog p').first()).toHaveText('Reaktionszeit für einen Klick nach jedem Startsignal.');await expect(page.locator('#practiceCatalog button').first()).toHaveText('▶ Übung starten');await page.locator('[data-practice-mode="par"]').click();
 await expect(page.locator('#practice-title')).toHaveText('Übung mit Zeitlimit');await expect(page.locator('#practiceConfigFields legend')).toHaveText('Übung einrichten');await expect(page.locator('#practiceCountLabel')).toHaveText('Wiederholungen');await expect(page.locator('#practiceRepetitionsLimit')).toContainText('ganze Zahlen');
 await page.locator('#practiceRepetitions').fill('17');await page.locator('#settingsShortcut').click();await expect(page).toHaveURL(/\/de\/settings\/$/);await expect(page.locator('#language')).toBeVisible();await page.locator('#language').selectOption('nl');await expect(page).toHaveURL(/\/nl\/settings\/$/);
 await expect(page.locator('#soundResetSummary')).toContainText('geleerde voorbeelden');
 await page.locator('.tab[data-view="drills"]').click();await expect(page.locator('#drillsView')).toHaveAttribute('data-react-drills','');await expect(page.locator('#drills-title')).toHaveText('Oefeningen');await expect(page.locator('#practiceCatalog h3').first()).toHaveText('Een keer de trekker overhalen');await expect(page.locator('#practiceCatalog p').first()).toHaveText('Reactietijd voor één klik na elk startsignaal.');await expect(page.locator('#practiceCatalog button').first()).toHaveText('▶ Oefening starten');await page.locator('[data-practice-mode="par"]').click();
 await expect(page.locator('#practice-title')).toHaveText('Oefening met tijdslimiet');await expect(page.locator('#practiceConfigFields legend')).toHaveText('Oefening instellen');await expect(page.locator('#practiceCountLabel')).toHaveText('Herhalingen');await expect(page.locator('#practiceRepetitionsLimit')).toContainText('hele getallen');
 await page.locator('#practiceBackBtn').click();await expect(page.locator('#drills-title')).toBeVisible();await page.locator('#builtInDrillsTab').click();await page.locator('#drillCatalog button').first().click();await expect(page.locator('#session-title')).toHaveText('Trainingssessie');await expect(page.locator('#sessionConfigFields legend')).toHaveText('Sessie instellen');await expect(page.locator('#sessionSteps')).toContainText('Trekker overhalen');
});
test('flat app routes preserve profile data, invalid drafts and browser history',async({page})=>{
 await restore(page,'/history/');await expect(page.locator('#historyView')).toBeVisible();
 await page.reload();await expect(page).toHaveURL(/\/history\/$/);await expect(page).toHaveTitle('History — Dry Fire With Ease');
 await page.goto('/');await expect(page.locator('#homeView')).toBeVisible();await expect(page.locator('#homeDrillsBtn')).toBeEnabled();await expect(page).toHaveTitle('Dry Fire With Ease — Free Dry-Fire Practice App');await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');await expect(page.locator('#homeEvents')).toHaveText(String(library.events.filter(row=>row.gunId===library.activeGunId).length));
 await page.locator('.tab[data-view="drills"]').click();await expect(page).toHaveURL(/\/drills\/$/);await page.locator('[data-practice-mode="par"]').click();await expect(page).toHaveURL(/\/par-time-practice\/$/);await expect(page.locator('#practiceGuideLink')).toHaveAttribute('href','/par-time-practice-guide/');await page.locator('#practiceRepetitions').fill('');await page.locator('#practiceGuideLink').click();await expect(page).toHaveURL(/\/par-time-practice-guide\/$/);await page.locator('#practiceGuideBackBtn').click();await expect(page.locator('#practiceRepetitions')).toHaveValue('');await expect(page).toHaveURL(/\/par-time-practice\/$/);
 await page.reload();await expect(page.locator('#practiceConfigure')).toBeVisible();await expect(page.locator('#practice-title')).toHaveText('Par time practice');await expect(page.locator('#activeGunName')).toHaveText('QA Handgun');
 await page.locator('#settingsShortcut').click();await expect(page).toHaveURL(/\/settings\/$/);await page.goBack();await expect(page.locator('#practiceConfigure')).toBeVisible();
});
test('each sequence has a distinct URL and survives cold load, refresh, guide and history navigation',async({page})=>{
 await restore(page);await expect(page.locator('#homeView')).toBeVisible();await expect(page.locator('#appMessage')).not.toBeVisible();
 for(const drill of DRILLS.slice(1)){
  const path=appPathFor({view:'session',preset:drill.id});await page.goto('/drills/');await page.locator("#drillCatalog .preset-card").filter({has:page.getByRole("heading",{name:drill.title,exact:true})}).getByRole("button",{name:"▶ Start Drill",exact:true}).click();await expect(page).toHaveURL(new RegExp(path+'$'));await expect(page.locator('#sessionSteps li')).toHaveCount(drill.steps.length);await expect(page.locator('#sessionGuideLink')).toHaveAttribute('href',guidePathFor('sequence-'+drill.id));await page.reload();await expect(page.locator('#sessionConfigure')).toBeVisible();await expect(page.locator('#sessionSteps')).toContainText(drill.steps[0]==='rack'?'Rack slide':drill.steps[0]==='draw'?'Draw from holster':'Change magazine');await expect(page.locator('#safetyModal')).not.toBeVisible();await expect(page.locator('#sessionRun')).not.toBeVisible();
  await page.locator('#sessionGuideLink').click();await expect(page).toHaveURL(new RegExp(guidePathFor('sequence-'+drill.id)+'$'));await page.goBack();await expect(page).toHaveURL(new RegExp(path+'$'));await expect(page.locator('#sessionConfigure')).toBeVisible();await page.goForward();await expect(page.locator('#practiceGuideView')).toBeVisible();
 }
});
test('public guides read without a gun or microphone and return to their own setup',async({page})=>{
 for(const route of PUBLIC_ROUTES.filter(row=>row.guide)){
  await page.goto(route.path);await expect(page.locator('#statusPill')).toHaveText('Ready');await expect(page.locator('#practiceGuideName')).toHaveText(route.heading);await expect(page.locator('#safetyModal')).not.toBeVisible();await expect(page.locator('#gunSetupView')).not.toBeVisible();await page.locator('#practiceGuideBackBtn').click();await expect(page.locator('#gunSetupView')).toBeVisible();
 }
});
test('legacy bookmarks redirect to flat routes and marketing remains inside About',async({page})=>{
 await page.goto('/app/history/?retained=1');await expect(page).toHaveURL(/\/history\/\?retained=1$/);await expect(page.locator('#gunSetupView')).toBeVisible();
 await page.goto('/welcome/');await expect(page).toHaveURL(/\/about\/$/);await expect(page.locator('#aboutView')).toContainText('Dry-fire practice,');await expect(page.getByRole('link',{name:'Open the free app'})).toBeVisible();await page.getByRole('link',{name:'Open the free app'}).click();await expect(page).toHaveURL(/\/$/);await expect(page.locator('#gunSetupView')).toBeVisible();
});
