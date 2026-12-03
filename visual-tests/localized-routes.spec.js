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
