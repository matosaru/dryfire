import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {jest} from '@jest/globals';

const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const startupSource=source.slice(source.indexOf('async function redirectForStoredLanguage('),source.indexOf('async function init()'));
function makeStartup({path='/',saved='en'}={}){
 const location={pathname:path,replace:jest.fn()};const setSetting=jest.fn(async()=>{});
 const startup=vm.runInNewContext(`${startupSource};redirectForStoredLanguage`,{setSetting,location,normalizeLocale:value=>['en','de','nl'].includes(value)?value:'en'});
 return{run:()=>startup(saved??'en'),location,setSetting};
}

describe('startup language preference',()=>{
 test('startup reuses the atomic library snapshot instead of opening IndexedDB again for the locale',()=>{
  const initSource=source.slice(source.indexOf('async function init()'));
  expect(initSource).toContain("redirectForStoredLanguage(library.storedLanguage??'en')");
  expect(initSource).not.toContain("getSetting('language'");
 });
 test.each([['de','/de/'],['nl','/nl/']])('a saved %s preference redirects root to %s',async(locale,path)=>{
  const app=makeStartup({saved:locale});await expect(app.run()).resolves.toBe(true);expect(app.location.replace).toHaveBeenCalledWith(path);expect(app.setSetting).not.toHaveBeenCalled();
 });
 test('English and missing preferences keep the root in English',async()=>{
  for(const saved of ['en',null]){const app=makeStartup({saved});await expect(app.run()).resolves.toBe(false);expect(app.location.replace).not.toHaveBeenCalled();expect(app.setSetting).not.toHaveBeenCalled();}
 });
 test('an unsupported saved locale is replaced with English',async()=>{
  const app=makeStartup({saved:'fr'});await expect(app.run()).resolves.toBe(false);expect(app.location.replace).not.toHaveBeenCalled();expect(app.setSetting).toHaveBeenCalledWith('language','en');
 });
 test('explicit locale and other app paths do not get a preference redirect',async()=>{
  for(const path of ['/de/settings/','/nl/drills/','/settings/']){const app=makeStartup({path,saved:'de'});await expect(app.run()).resolves.toBe(false);expect(app.location.replace).not.toHaveBeenCalled();}
 });
});
