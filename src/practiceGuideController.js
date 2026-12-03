import { getPracticeGuide, guideSoundTitle } from './practiceGuides.js';
import { createScenario, FRAME_MS } from './practiceGuideExamples.js';
import { createGuideExampleRenderer } from './practiceGuideRendering.js';
import {translate} from '../apps/web/src/localization/runtime.ts';
const tr=(key,parameters={})=>translate('practice-guide',`example.${key}`,parameters);

/** A read-only animation/guide; no audio, storage or capture API is used. */
export function createPracticeGuideController({ onBack, document: doc = document }) {
  const $ = id => doc.getElementById(id);
  const renderExample = createGuideExampleRenderer(doc);
  let page=null;
  const parentActions=new Map();
  // Retained controls already have native listeners. Once React owns the page,
  // its callback is the single action path; dispatching both would navigate
  // Back twice (WebKit can consume both history entries).
  const bindParent=(id,handler)=>{parentActions.set(id,handler);$(id).addEventListener('click',()=>{if(!$('practiceGuideView').hasAttribute('data-react-guide'))handler();});};
  const actions=new Map();
  const bind=(id,handler)=>{actions.set(id,handler);$('example-'+id).addEventListener('click',handler);};
  // Demo statuses are read on demand; repeated animation frames must not flood
  // screen readers. Only the real session keeps live announcements.
  $('practiceGuideExample').querySelectorAll('[role="status"], [aria-live]').forEach(el => el.setAttribute('aria-live', 'off'));
  $('example-practiceStopBtn').setAttribute('aria-label', tr('stopExample'));
  let guide = null, guideContext = null, scenario = null, playing = false, position = 0, startedAt = 0, raf = null;
  let lastPainted = -1, early = false;
  const text = (id, value) => { $(id).textContent = value; };
  function paint(index) {
    index = Math.min(scenario.frames.length - 1, Math.max(0, index));
    if (index === lastPainted) return;
    lastPainted = index; renderExample(scenario.frames[index], guide);
  }
  function pause() {
    if (playing) position = Math.min(scenario.durationMs, performance.now() - startedAt);
    playing = false; if (raf !== null) cancelAnimationFrame(raf); raf = null;
    $('practiceGuidePlayBtn').setAttribute('aria-pressed', 'false');
    text('practiceGuidePlayBtn', scenario && position >= scenario.durationMs ? tr('replayExample') : position ? tr('resumeExample') : tr('playExample'));
  }
  function tick(now) {
    if (!playing) return;
    position = Math.min(scenario.durationMs, now - startedAt);
    paint(Math.floor(position / FRAME_MS));
    if (position >= scenario.durationMs) { pause(); return; }
    raf = requestAnimationFrame(tick);
  }
  function selectExample(isEarly) {
    pause(); early = isEarly;
    scenario = createScenario(guide, { early });
    position = 0; lastPainted = -1; paint(scenario.posterIndex);
    $('practiceGuideExample').setAttribute('aria-label', early
      ? tr('earlyExampleAria')
      : tr('normalExampleAria',{title:guide.title,stages:guide.stages.join(' → ')}));
    if(page)page.update({early});else{$('practiceGuideNormalBtn').setAttribute('aria-pressed',String(!early));$('practiceGuideEarlyBtn').setAttribute('aria-pressed',String(early));}
    text('practiceGuidePlayBtn', tr('playExample'));
  }
  function open(context) {
    guideContext=context;pause(); guide = getPracticeGuide(context);
    const showSteps=guide.kind==='sequence';
    const manual={texts:{practiceGuideKind:translate('practice-guide',guide.kind==='practice'?'kind':'sequenceKind'),practiceGuideName:guide.title,practiceGuidePurpose:guide.purpose,practiceGuideCurrentSetup:guide.currentSetup,practiceGuideMeasures:guide.measures,practiceGuideExpect:guide.expect,practiceGuideRequires:guide.requires,practiceGuideExampleNote:translate('practice-guide','example.note',{config:guide.exampleConfig})},steps:guide.steps,sequenceHidden:!showSteps,examplesHidden:guide.id!=='single',sequence:(showSteps?guide.sequence:[]).map(label=>({label,text:guideSoundTitle(label)}))};
    if(page)page.update(manual);else{
      for(const[id,value]of Object.entries(manual.texts))text(id,value);
      $('practiceGuideSteps').replaceChildren(...manual.steps.map(step=>{const li=doc.createElement('li');li.textContent=step;return li;}));
      $('practiceGuideSequence').classList.toggle('hidden',manual.sequenceHidden);
      $('practiceGuideSequence').replaceChildren(...manual.sequence.map(step=>{const item=doc.createElement('li');item.className='drill-step';item.dataset.sound=step.label;item.textContent=step.text;return item;}));
      $('practiceGuideExamples').classList.toggle('hidden',manual.examplesHidden);
    }
    selectExample(false); return guide;
  }
  function refreshLocale(){
    if(!guideContext)return false;
    const resume=playing,wasEarly=early,previousPosition=position;
    open(guideContext);
    if(wasEarly)selectExample(true);
    if(previousPosition){position=Math.min(previousPosition,scenario.durationMs);lastPainted=-1;paint(Math.floor(position/FRAME_MS));}
    if(resume)togglePlay();
    return true;
  }
  function togglePlay() {
    if (!scenario) return;
    if (playing) { pause(); return; }
    if (position >= scenario.durationMs) position = 0;
    playing = true; startedAt = performance.now() - position;
    text('practiceGuidePlayBtn', tr('pauseExample')); $('practiceGuidePlayBtn').setAttribute('aria-pressed', 'true');
    lastPainted = -1; tick(performance.now());
  }
  $('practiceGuidePlayBtn').addEventListener('click', togglePlay);
  for (const id of ['practiceStopBtn', 'practicePauseBtn', 'practiceEndBtn', 'pauseSessionBtn', 'endSessionBtn'])
    bind(id, pause);
  for (const id of ['practiceResumeBtn', 'resumeSessionBtn']) bind(id, togglePlay);
  for (const id of ['practiceRepeatBtn', 'repeatSessionBtn']) bind(id, () => { selectExample(early); togglePlay(); });
  for (const id of ['practiceDoneBtn', 'backToDrillsBtn']) bind(id, () => { pause(); onBack(guide?.parent ?? 'drills'); });
  bind('practiceNextBtn', () => {
    const next = scenario.events.find(e => e.kind === 'user-selects-next' && e.atMs > position);
    if (next) { pause(); position = next.atMs; paint(Math.floor(position / FRAME_MS)); }
  });
  bindParent('practiceGuideNormalBtn', () => { if (guide?.id === 'single') selectExample(false); });
  bindParent('practiceGuideEarlyBtn', () => { if (guide?.id === 'single') selectExample(true); });
  for (const id of ['practiceGuideBackBtn', 'practiceGuideReturnBtn']) bindParent(id, () => { pause(); onBack(guide?.parent ?? 'drills'); });
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) pause(); });
  function connectPage(mount){if(page||playing||!guide)return false;page=mount($('practiceGuideView'),{onBack:()=>{pause();onBack(guide?.parent??'drills');},onAction:id=>{if(id==='practiceGuideNormalBtn')selectExample(false);else if(id==='practiceGuideEarlyBtn')selectExample(true);else if(id==='practiceGuidePlayBtn')togglePlay();else if(id==='practiceGuideReturnBtn'){pause();onBack(guide?.parent??'drills');}}});return true;}
  return { connectPage,open, pause,refreshLocale,current: () => guide,connectView(mount){if(playing||!guide)return false;return renderExample.connectView(mount,id=>actions.get(id)?.());} };
}
