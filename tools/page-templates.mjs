import {deferStaticCatalog} from './static-catalog.mjs';
import {renderSessionPage} from '../apps/web/src/app/renderSessionPages.tsx';
import {renderHistoryPage} from '../apps/web/src/app/renderHistoryPage.tsx';
import { readFileSync } from 'node:fs';
import { renderDrillsPage } from '../apps/web/src/app/renderDrillsPage.tsx';
import { renderLiveListenPage } from '../apps/web/src/app/renderLiveListenPage.tsx';
import { renderLearnPage } from '../apps/web/src/app/renderLearnPage.tsx';
import { renderSettingsPage } from '../apps/web/src/app/renderSettingsPage.tsx';
import { renderGunSetupPage } from '../apps/web/src/app/renderGunSetupPage.tsx';
import { renderHomePage } from '../apps/web/src/app/renderHomePage.tsx';
import { renderGunsPage } from '../apps/web/src/app/renderGunsPage.tsx';
import { renderCalibrationCatalog } from '../apps/web/src/app/renderCalibrationCatalog.tsx';
import { renderAppShell } from '../apps/web/src/app/renderAppShell.tsx';
import { renderNumberInput } from '../apps/web/src/app/renderNumberInput.tsx';
import { renderPracticeCatalog } from '../apps/web/src/app/renderPracticeCatalog.tsx';
import {installLocaleCatalog} from '../apps/web/src/localization/runtime.ts';
import english from '../apps/web/src/localization/generated/catalog.en.ts';
import { PRACTICE_MODE_IDS } from '../src/practiceModes.js';
import { PAGE_DEFINITIONS } from '../src/pageDefinitions.js';

// Build-time native page shells need complete English copy before browser
// locale chunks load. The browser still loads its selected catalog lazily.
installLocaleCatalog('en',english);

const read = name => readFileSync(new URL(`../src/templates/${name}.html`, import.meta.url), 'utf8');
const triggerProfileCss=readFileSync(new URL('../packages/ui/src/TriggerProfileStatus/TriggerProfileStatus.css',import.meta.url),'utf8').trim();
const fill = (template, slots) => template.replace(/\{\{([a-zA-Z]+)\}\}/g, (_, name) => {
  if (!Object.hasOwn(slots, name)) throw new Error(`Unknown page template slot: ${name}`);
  return slots[name];
});

const numberInputs = Object.fromEntries([
  ['practiceRepetitions', '10'],
  ['practicePar', '1.5'],
  ['practiceFixedDelay', '3'],
  ['practiceMinDelay', '2'],
  ['practiceMaxDelay', '5'],
  ['sessionRepetitions', '10', 'repetitions'],
  ['sessionFixedDelay', '3', 'fixedDelay'],
  ['sessionMinDelay', '2', 'minDelay'],
  ['sessionMaxDelay', '5', 'maxDelay'],
  ['maxResults', '50']
].map(([id, value, name]) => [id + 'Input', renderNumberInput(id, value, name)]));
const fragments = { ...numberInputs, calibrationCatalog: deferStaticCatalog(renderCalibrationCatalog()), practiceCatalog: deferStaticCatalog(renderPracticeCatalog(PRACTICE_MODE_IDS)) };
function content(id) {
  switch(id) {
    case 'practice': case 'session': case 'practiceGuide': return fill(renderSessionPage(id),fragments);
    case 'history': return renderHistoryPage(read('shared/history-progress'),fragments.maxResultsInput);
    case 'drills': return renderDrillsPage(fragments.practiceCatalog);
    case 'recognize': return renderLiveListenPage();
    case 'learn': return renderLearnPage(fragments.calibrationCatalog,triggerProfileCss);
    case 'soundCheck': return '';
    case 'settings': return renderSettingsPage(read('shared/preview-testing'));
    case 'gunSetup': return renderGunSetupPage();
    case 'home': return renderHomePage();
    case 'guns': return renderGunsPage();
    case 'about': return '<div class=\"section-head\"><button type=\"button\" class=\"back-button\" data-back data-r-back aria-label=\"Back to previous screen\">‹</button><h2 id=\"about-title\">About</h2></div><p id=\"aboutFeatureSummary\" data-full-summary=\"Keep separate profiles for up to five guns, create custom drills and view timing trends. Other sound categories are optional unless your drill uses them.\">Learn your trigger click, choose a built-in practice mode and review saved timing results.</p>';
    case 'contact': return '<div class=\"section-head\"><button type=\"button\" class=\"back-button\" data-back data-r-back aria-label=\"Back to previous screen\">‹</button><h2 id=\"contact-title\">Contact</h2></div>';
    default: throw new Error(`Unknown page definition: ${id}`);
  }
}

// Only trusted, repository-owned templates are compiled. User data still uses
// the application's existing textContent/form APIs after the page is loaded.
export function renderPageTemplates(html) {
  if (html.split('{{app}}').length !== 2) throw new Error('The HTML entry must contain exactly one {{app}} layout mount.');
  const wrapper = read('view');
  const pages = PAGE_DEFINITIONS.map(({ id, titleId }) => fill(wrapper, {
    id, titleId, visibility: id === 'home' ? '' : 'hidden', content: content(id),
  })).join('\n');
  const layout = fill(renderAppShell(), { pages,
    footerNotice: '<!-- private-preview:start --><p id="previewModeBadge" class="preview-mode-badge" role="status">Private preview · Free mode</p><!-- private-preview:end -->',
  });
  return html.replace('{{app}}', () => layout);
}
