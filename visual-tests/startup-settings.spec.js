import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
const library=JSON.parse(readFileSync(new URL('./fixtures/library.json',import.meta.url)));

test('first-gun setup keeps the bottom menu responsive and lets users change locale',async({page})=>{
 await page.goto('/');
 await page.evaluate(async()=>{for(const name of await caches.keys())await caches.delete(name);await new Promise(resolve=>{const request=indexedDB.deleteDatabase('dryfire-sound-trainer');request.onsuccess=request.onerror=request.onblocked=resolve;});});
 await page.reload();
 await expect(page.locator('#gunSetupView')).toBeVisible();
 await expect(page.locator('.tabs .tab:enabled')).toHaveCount(4);
 await page.locator('.tab[data-view="learn"]').click();
 await expect(page.locator('#gunSetupView')).toBeVisible();
 await expect(page.locator('#appMessage')).toContainText('Add your gun details');
 await expect(page.locator('#languageSwitcher')).toBeEnabled();
 await page.locator('#gunName').fill('My first handgun');
 await page.locator('input[name="gunTypeChoice"][value="Handguns"]').check();
 await page.locator('#languageSwitcher').selectOption('de');
 await expect(page.locator('#language')).toHaveValue('de');
 await expect(page).toHaveURL(/\/de\/$/);
 await expect(page.locator('#gunSetupTitle')).toHaveText('Erste Waffe hinzufügen');
 await expect(page.locator('#languageSwitcher')).toHaveValue('de');
 await expect(page.locator('#gunName')).toHaveValue('My first handgun');
 await expect(page.locator('input[name="gunTypeChoice"][value="Handguns"]')).toBeChecked();
});

test('onboarding Settings stays usable without downloading its React enhancement; trained profiles still enhance',async({page})=>{
 page.on('dialog',dialog=>dialog.accept());
 const enhancements=[];
 page.on('request',request=>{if(/\/(?:settingsPage|jsx-runtime)-[^/]+\.js/.test(new URL(request.url()).pathname))enhancements.push(request.url());});
 await page.goto('/');
 await expect(page.locator('#gunSetupView')).toBeVisible();
 await page.locator('#restoreGunBackupBtn').click();
 await expect(page.locator('#settingsView')).toBeVisible();
 await expect(page.locator('#importBtn')).toBeEnabled();
 await page.waitForLoadState('networkidle');
 expect(enhancements).toEqual([]);
 await expect(page.locator('#settingsView')).not.toHaveAttribute('data-react-settings','');
 await page.locator('#importFile').setInputFiles({name:'library.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(library))});
 await expect(page.locator('#homeView')).toBeVisible();
 await page.locator('#settingsShortcut').click();await page.waitForLoadState('networkidle');
 await page.locator('.tab[data-view="home"]').click();await expect(page.locator('#homeView')).toBeVisible();
 await page.locator('#settingsShortcut').click();
 await expect(page.locator('#settingsView')).toHaveAttribute('data-react-settings','');
 await expect(page.locator('#importBtn')).toBeEnabled();
});

test('empty-library background/reset/restore keeps onboarding usable before timing owners are needed',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));page.on('dialog',dialog=>dialog.accept());
 await page.goto('/');await expect(page.locator('#gunSetupView')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
 await page.locator('#settingsShortcut').click();await page.locator('#resetLibraryBtn').click();await expect(page.locator('#gunSetupView')).toBeVisible();
 await page.locator('#restoreGunBackupBtn').click();await page.locator('#importFile').setInputFiles({name:'library.json',mimeType:'application/json',buffer:readFileSync(new URL('./fixtures/library.json',import.meta.url))});await expect(page.locator('#homeView')).toBeVisible();
 await page.locator('.tab[data-view="drills"]').click();await page.locator('[data-practice-mode="single"]').click();await expect(page.locator('#practiceConfigure')).toBeVisible();await expect(page.locator('#practiceStartBtn')).toBeEnabled();
 await page.locator('.tab[data-view="drills"]').click();await page.locator('#drillCatalog .preset-card').first().getByRole('button',{name:'Start Drill'}).click();await expect(page.locator('#sessionConfigure')).toBeVisible();await expect(page.locator('#sessionStartBtn')).toBeEnabled();expect(errors).toEqual([]);
});
