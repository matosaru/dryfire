import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const library=JSON.parse(readFileSync(new URL('./fixtures/library.json',import.meta.url)));

for(const data of [
 {locale:'de',settings:'Einstellungen',drills:'Übungen',learnedSounds:'Gelernte Töne',appearance:'Darstellung',noiseFilter:'Rauschfilter'},
 {locale:'nl',settings:'Instellingen',drills:'Oefeningen',learnedSounds:'Aangeleerde geluiden',appearance:'Weergave',noiseFilter:'Ruisfilter'},
])test(`${data.locale} deep links keep their locale through profile setup and drill navigation`,async({page})=>{
 page.on('dialog',dialog=>dialog.accept());
 await page.goto(`/${data.locale}/settings/`);
 await expect(page.locator('#settingsView')).toBeVisible();
 await expect(page.locator('#settings-title')).toHaveText(data.settings);
 await expect(page.locator('#language')).toHaveValue(data.locale);
 await expect(page.locator('#settingsView .settings-group:not(#previewTestingSection) h3').first()).toHaveText(data.learnedSounds);
 await expect(page.locator('label[for="appearance"]')).toContainText(data.appearance);
 await expect(page.locator('label[for="noiseFilter"] strong')).toHaveText(data.noiseFilter);
 await expect(page.locator('#settingsView')).not.toContainText('Measurement units');
 await expect(page.locator('#settingsView')).not.toContainText('Learned Sounds');
 expect(await page.locator('#settingsView').innerText()).not.toContain('⟦');

 await page.locator('#importFile').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(page.locator('#homeView')).toBeVisible();
 await page.locator('#settingsShortcut').click();
 await expect(page.locator('#settings-title')).toHaveText(data.settings);
 await expect(page.locator('#language')).toHaveValue(data.locale);
 await expect(page.locator('#settingsView')).not.toContainText('learned samples');
 expect(await page.locator('#settingsView').innerText()).not.toContain('⟦');
 await page.locator('.tab[data-view="drills"]').click();
 await expect(page).toHaveURL(new RegExp(`/${data.locale}/drills/$`));
 await expect(page.locator('#drills-title')).toHaveText(data.drills);
 await expect(page.locator('#drillsView')).not.toContainText('Start Drill');
 expect(await page.locator('#drillsView').innerText()).not.toContain('⟦');
});

for(const locale of ['de','nl'])for(const width of [320,390])test(`${locale} Learn recording controls fit translated labels at ${width}px`,async({page})=>{
 page.on('dialog',dialog=>dialog.accept());await page.setViewportSize({width,height:844});
 await page.goto(`/${locale}/settings/`);await page.locator('#importFile').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(page.locator('#homeView')).toBeVisible();await page.goto(`/${locale}/learn/`);await expect(page.locator('#learn-title')).toBeVisible();
 const card=page.locator('#classCards [data-sound-label="trigger"]'),actions=card.locator('.class-actions');await expect(actions).toBeVisible();
 await expect(actions).toHaveCSS('display','grid');
 const buttons=await actions.locator('button').evaluateAll(nodes=>nodes.map(node=>{const box=node.getBoundingClientRect();return {text:node.textContent?.trim(),left:box.left,right:box.right,top:box.top,bottom:box.bottom,scrollWidth:node.scrollWidth,clientWidth:node.clientWidth};}));
 expect(buttons).toHaveLength(3);for(const button of buttons){expect(button.left).toBeGreaterThanOrEqual(0);expect(button.right).toBeLessThanOrEqual(width);expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);}
 for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++)expect(buttons[i].bottom<=buttons[j].top||buttons[j].bottom<=buttons[i].top||buttons[i].right<=buttons[j].left||buttons[j].right<=buttons[i].left).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
});
