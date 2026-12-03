import { addLegacySequence, openLegacySequence } from '../visual-tests/legacy-sequence.js';
import { installPausedClock } from '../visual-tests/clock.js';
// Export the working help component, never a second animation drawing.
// Requires a built public dist and Playwright Chromium. Encode with the paired
// Python/Pillow tool. The pinned CI collector is the reviewed renderer.
import { styleSources } from './style-sources.mjs';
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const out = resolve(process.argv.includes('--output') ? process.argv[process.argv.indexOf('--output') + 1] : '/tmp/dryfire-guide-frames');
const edition = JSON.parse(readFileSync('dist/edition.json'));
if (edition.edition !== 'public') throw new Error('Export guides from the public build.');
mkdirSync(out, { recursive: true });
const sources = [...styleSources(), 'tools/style-sources.mjs', 'vite.config.js', 'tools/minify-html.mjs', 'tools/static-catalog.mjs', 'src/staticCatalog.js', 'src/sessionPresentation.js', 'src/textElement.js', 'apps/web/src/features/sessions/resultPresentation.ts', 'apps/web/src/features/sessions/phasePresentation.ts', 'apps/web/src/localization/react.ts', 'src/practiceGuideController.js', 'src/practiceGuideBridge.js', 'src/main.js', 'src/afterPaint.js', 'src/practiceGuideRendering.js', 'src/practiceGuideExamples.js', 'src/practiceGuides.js', 'src/practiceGuideManuals.js', 'src/practiceSession.js', 'src/practiceModes.js', 'src/drillSession.js', 'src/drills.js', 'apps/web/src/pages/PracticePage/PracticePage.tsx', 'apps/web/src/pages/PracticePage/index.ts', 'apps/web/src/pages/SequencePage/SequencePage.tsx', 'apps/web/src/pages/SequencePage/index.ts', 'apps/web/src/pages/PracticeGuidePage/PracticeGuidePage.tsx', 'apps/web/src/pages/PracticeGuidePage/index.ts', 'apps/web/src/app/renderSessionPages.tsx', 'packages/ui/src/PageHeading/PageHeading.tsx', 'packages/ui/src/PageHeading/index.ts', 'tools/page-templates.mjs', 'tools/export-guide-examples.mjs', 'visual-tests/legacy-sequence.js', 'tools/encode-guide-examples.py', 'apps/web/src/app/sessionContents.tsx', 'apps/web/src/app/practiceContents.tsx', 'apps/web/src/app/sequenceContents.tsx', 'apps/web/src/app/guideContents.tsx', 'apps/web/src/app/practicePage.tsx', 'apps/web/src/app/sequencePage.tsx', 'apps/web/src/app/guidePage.tsx', 'apps/web/src/app/retainedPage.tsx', 'apps/web/src/features/sessions/controlClasses.ts', 'packages/ui/src/RepetitionResult/RepetitionResult.tsx', 'packages/ui/src/RepetitionResult/index.ts', ...['PracticeRun','PracticeReview','SequenceRun','SequenceReview'].flatMap(name=>[`packages/ui/src/${name}/${name}.tsx`,`packages/ui/src/${name}/index.ts`])];
const sourceHashes = Object.fromEntries(sources.map(p => [p, createHash('sha256').update(readFileSync(p)).digest('hex')]));
const server = spawn(process.execPath, ['--import', 'tsx', '--import', './tools/register-css-loader.mjs', 'node_modules/vite/bin/vite.js', 'preview', '--configLoader', 'native', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { stdio: 'ignore' });
let browser;
try {
  for (let i=0;i<100;i++) {
    try { if ((await fetch('http://127.0.0.1:4174')).ok) break; } catch {}
    if (i===99) throw new Error('Guide export preview server unavailable');
    await new Promise(r => setTimeout(r, 100));
  }
  browser = await chromium.launch(process.env.GUIDE_EXPORT_BROWSER ? { executablePath: process.env.GUIDE_EXPORT_BROWSER, args: ['--no-sandbox'] } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 4096 }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'UTC', reducedMotion: 'reduce', serviceWorkers: 'block' });
  let microphoneRequests = 0;
  await page.exposeFunction('guideMicAttempt', () => { microphoneRequests++; });
  await page.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getSupportedConstraints: () => ({}), getUserMedia: () => { window.guideMicAttempt(); return Promise.reject(new Error('No microphone in guide exports')); } } }); });
  page.on('dialog', d => d.accept());
  await page.goto('http://127.0.0.1:4174');
  // The server-rendered shell is visible before the first async locale catalog
  // and IndexedDB profile have loaded. Do not export transient untranslated UI.
  await page.waitForFunction(() => document.getElementById('statusPill')?.textContent?.trim() === 'Ready');
  await page.locator('#restoreGunBackupBtn').click();
  const library = JSON.parse(readFileSync('visual-tests/fixtures/library.json')); library.settings.appearance = 'dark'; addLegacySequence(library);
  await page.locator('#importFile').setInputFiles({ name:'example-library.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(library)) });
  await page.locator('#homeView').waitFor({ state:'visible' });
  await installPausedClock(page);
  const cases = ['single','single-early','repeated','par','control','sequence-trigger-only','sequence-rack-trigger','sequence-mag-trigger','sequence-draw-mag-trigger','sequence-custom'];
  const exports = [];
  for (const name of cases.filter(name => !process.argv.includes('--only') || name === process.argv[process.argv.indexOf('--only') + 1])) {
    await page.locator('.tab[data-view="drills"]').click();
    if (name.startsWith('sequence-')) {
      if (name==='sequence-custom') { await page.locator('#customDrillsTab').click(); await page.locator('#customDrillCatalog').getByRole('button', { name:'Start Drill' }).first().click(); }
      else if (name==='sequence-trigger-only') await openLegacySequence(page);
      else await page.locator('#drillCatalog .preset-card').nth(cases.slice(6).indexOf(name)).getByRole('button', { name:'Start Drill' }).click();
      await page.locator('#sessionGuideLink').click();
    } else { await page.locator(`[data-practice-mode="${name==='single-early'?'single':name}"]`).click(); await page.locator('#practiceGuideLink').click(); }
    await page.waitForTimeout(500);
    const untranslated = await page.locator('#practiceGuideView').evaluate(root => [...root.querySelectorAll('*')].filter(node => node.children.length===0 && node.textContent.includes('⟦')).map(node => `${node.id||node.className}: ${node.textContent.trim()}`));
    if (untranslated.length) throw new Error(`Untranslated guide text in ${name}: ${untranslated.join(' | ')}`);
    if (name==='single-early') await page.locator('#practiceGuideEarlyBtn').click();
    await page.locator('#practiceGuidePlayBtn').click();
    rmSync(`${out}/${name}`, { recursive:true, force:true });
    mkdirSync(`${out}/${name}`, { recursive:true });
    let count=0;
    for (;count<600;count++) {
      await page.locator('.guide-media').screenshot({ path:`${out}/${name}/${String(count).padStart(4,'0')}.png`, animations:'disabled', caret:'hide' });
      if (await page.locator('#practiceGuidePlayBtn').textContent()==='Replay example') { count++; break; }
      await page.clock.runFor(200);
    }
    if (count>=600) throw new Error(`Example did not reach Review: ${name}`);
    exports.push({ name, frames:count, frameMs:200 }); console.log(`Exported ${name}: ${count} frames`);
  }
  if (microphoneRequests) throw new Error('Example acquired microphone');
  writeFileSync(`${out}/frames.json`, JSON.stringify({ sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(), renderer:process.env.VISUAL_IMAGE || `local Chromium ${browser.version()}`, sources:sourceHashes, exports },null,2)+'\n');
} finally { await browser?.close(); server.kill(); }
