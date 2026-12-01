/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions":["node","node-addons"]}
 */
import { jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { serialize, deserialize } from 'node:v8';
import { controllerPage, deferred, clickPcm } from './helpers/controllerDom.js';
import { PRACTICE_MODES } from '../src/practiceModes.js';
import {mountPracticePage} from '../apps/web/src/app/practicePage.tsx';
import {mountPracticeContents} from '../apps/web/src/app/practiceContents.tsx';
import { translate } from '../apps/web/src/localization/runtime.ts';

const audio = await import('../src/audio.js');
const capture = jest.fn(), save = jest.fn(), set = jest.fn(), get = jest.fn();
const cue = { prepare: jest.fn(), play: jest.fn(), close: jest.fn() };
const previewCue = jest.fn(async () => true);
jest.unstable_mockModule('../src/audio.js', () => ({ ...audio, startContinuousListening: capture }));
jest.unstable_mockModule('../src/storage/library.js', () => ({ getGunSetting: get, setGunSetting: set, saveSession: save }));
jest.unstable_mockModule('../src/feedback.js', () => ({ requestFeedbackVibration: () => ({ supported: true, accepted: true }) }));
const { createPracticeController } = await import('../src/practiceController.js');
const catalog = readFileSync(new URL('./fixtures/practice-catalog.html', import.meta.url), 'utf8');
const library = JSON.parse(readFileSync(new URL('../visual-tests/fixtures/library.json', import.meta.url)));
const originalClone = globalThis.structuredClone;
describe.each([false,true])('Practice controller React presentation %s',react=>{
let mounted,parent;
let loadPresentation;
let controller, context, callbacks, input, captureCalled, session, options, cueTimes;
const $ = id => document.getElementById(id);
const submit = () => $('practiceConfigForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
const config = { repetitions: 2, delayMode: 'fixed', fixedDelaySeconds: 1, soundAtStart: true };
beforeEach(() => {
  globalThis.structuredClone = value => deserialize(serialize(value));
  jest.useFakeTimers();
  document.body.innerHTML = '<input id="safetyAck" type="checkbox" checked>' + catalog + '<div id="practiceView">'+controllerPage('practice')+'</div>';
  context = { gun: library.guns[0], examples: library.examples.filter(row => row.gunId === library.guns[0].id), calibration: [], available: true, audioPreferences: { noiseFilter: true } };
  callbacks = Object.fromEntries(['onNavigate','onBack','onChange','onError','onStatus','onProcessing','onVibration'].map(key => [key, jest.fn()]));
  callbacks.ensureSafe = jest.fn(() => true);
  input = deferred(); captureCalled = deferred(); cueTimes = [];
  session = { nowMs: () => performance.now(), waitForInput: () => input.promise,
    stop: jest.fn(async () => {}), armDetection: jest.fn(), suppressDetection: jest.fn(), disarmDetection: jest.fn() };
  capture.mockReset().mockImplementation(async value => { options = value; captureCalled.resolve(); return session; });
  get.mockReset().mockImplementation(async (_key, fallback) => fallback); set.mockReset().mockResolvedValue(undefined); save.mockReset().mockResolvedValue(undefined);
  cue.prepare.mockReset().mockResolvedValue(true); cue.play.mockReset().mockImplementation(() => { cueTimes.push(performance.now()); return true; }); cue.close.mockReset().mockResolvedValue(undefined);
  previewCue.mockClear();
  loadPresentation=async()=>({...await import('../src/sessionPresentation.js'),createStartCuePlayer:()=>cue,playStartCuePreview:previewCue});
  controller = createPracticeController({ ...callbacks,loadPresentation:()=>loadPresentation(), getContext: () => context, titleFor: label => label, vibrationEnabled: () => false });
  if(react){controller.connectView((...args)=>(mounted=mountPracticeContents(...args)));controller.connectPage((...args)=>(parent=mountPracticePage(...args)),event=>event.preventDefault());}
});
afterEach(async () => {
  await controller.interrupt('test-cleanup');
  mounted?.dispose();mounted=null;parent?.dispose();parent=null;
  jest.useRealTimers(); globalThis.structuredClone = originalClone; document.body.replaceChildren();
});


test('presentation loading completes before configuration and a switched gun cancels the pending open',async()=>{
 const loading=deferred();loadPresentation=jest.fn(()=>loading.promise);
 const opening=controller.open('single',config);await jest.advanceTimersByTimeAsync(0);
 expect(loadPresentation).toHaveBeenCalledTimes(1);expect(capture).not.toHaveBeenCalled();expect(callbacks.onNavigate).not.toHaveBeenCalled();
 context={...context,gun:library.guns[1]};controller.reset();loading.resolve(await import('../src/sessionPresentation.js'));await opening;
 expect(callbacks.onNavigate).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
});
test('navigation cancels a pending configuration import without reopening its page',async()=>{
 const loading=deferred();loadPresentation=()=>loading.promise;const opening=controller.open('single',config);
 await jest.advanceTimersByTimeAsync(0);await controller.interrupt('navigation');loading.resolve(await import('../src/sessionPresentation.js'));await opening;
 expect(callbacks.onNavigate).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
});
test('a cancelled saved-review load does not announce a stale network error',async()=>{
 const loading=deferred();loadPresentation=()=>loading.promise;const opening=controller.showRecord(library.sessions[0]);
 await controller.interrupt('navigation');loading.reject(new Error('Late unavailable chunk'));await opening;
 expect(callbacks.onError).not.toHaveBeenCalled();expect(callbacks.onNavigate).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
});
test('a failed presentation import leaves configuration retryable without acquiring audio',async()=>{
 const failure=new Error('Presentation unavailable');loadPresentation=jest.fn().mockRejectedValueOnce(failure).mockImplementation(()=>import('../src/sessionPresentation.js'));
 await expect(controller.open('single',config)).rejects.toBe(failure);expect(callbacks.onNavigate).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
 await controller.open('single',config);expect(callbacks.onNavigate).toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
});
test('a reset invalidates a delayed saved-review load',async()=>{
 const loading=deferred();loadPresentation=()=>loading.promise;const record=library.sessions[0];
 const opening=controller.showRecord(record);expect(callbacks.onNavigate).not.toHaveBeenCalled();controller.reset();
 loading.resolve(await import('../src/sessionPresentation.js'));await opening;expect(callbacks.onNavigate).not.toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
 await controller.showRecord(record);expect(callbacks.onNavigate).toHaveBeenCalled();expect(capture).not.toHaveBeenCalled();
});
test('saved-review load errors are visible and a retry preserves the record',async()=>{
 const record=library.sessions[0],before=JSON.stringify(record),failure=new Error('Presentation unavailable');
 loadPresentation=jest.fn().mockRejectedValueOnce(failure).mockImplementation(()=>import('../src/sessionPresentation.js'));
 await controller.showRecord(record);expect(callbacks.onError).toHaveBeenCalledWith(failure);expect(callbacks.onNavigate).not.toHaveBeenCalled();
 await controller.showRecord(record);expect(callbacks.onNavigate).toHaveBeenCalled();expect(JSON.stringify(record)).toBe(before);expect(capture).not.toHaveBeenCalled();
});

test('presentation connects once, rejects locked handoff and can retry after a failed mount',async()=>{
  const mount=jest.fn((...args)=>(mounted=mountPracticeContents(...args)));
  if(react){expect(controller.connectView(mount)).toBe(false);expect(mount).not.toHaveBeenCalled();return;}
  const fail=jest.fn(()=>{throw new Error('mount failed');});
  expect(()=>controller.connectView(fail)).toThrow('mount failed');
  await controller.open('single',config);submit();await captureCalled.promise;
  expect(controller.connectView(mount)).toBe(false);expect(mount).not.toHaveBeenCalled();
  await controller.interrupt('cancel');input.resolve(0);await controller.flush();
  expect(controller.connectView(mount)).toBe(true);expect(controller.connectView(mount)).toBe(false);
});

test('parent ownership is guarded and context updates use its exclusive port',async()=>{
 const mount=jest.fn((...args)=>(parent=mountPracticePage(...args)));
 if(react){expect(controller.hasPage()).toBe(true);expect(controller.connectPage(mount)).toBe(false);controller.updateContext({gunName:'Changed gun',contextHidden:false});expect(document.querySelector('.gun-context-name').textContent).toBe('Changed gun');return;}
 expect(controller.hasPage()).toBe(false);controller.updateContext({gunName:'Ignored'});expect(()=>controller.connectPage(()=>{throw new Error('mount failed');})).toThrow('mount failed');
 await controller.open('single',config);submit();await captureCalled.promise;expect(controller.connectPage(mount)).toBe(false);await controller.interrupt('cancel');input.resolve(0);await controller.flush();expect(controller.connectPage(mount)).toBe(true);
});

test('the four catalog choices preserve copy/order and configure exactly once without microphone access', async () => {
  controller.renderCatalog(); controller.renderCatalog();
  const buttons = [...document.querySelectorAll('#practiceCatalog button')];
  expect(buttons.map(button => button.dataset.practiceMode)).toEqual(PRACTICE_MODES.map(mode => mode.id));
  expect([...document.querySelectorAll('#practiceCatalog h3')].map(node => node.textContent)).toEqual(PRACTICE_MODES.map(mode => translate('practice-guide',`manuals.${mode.id}.title`)));
  expect([...document.querySelectorAll('#practiceCatalog p')].map(node => node.textContent)).toEqual(PRACTICE_MODES.map(mode => translate('drills',`modes.${mode.id}Description`)));
  for (const [index, button] of buttons.entries()) {
    const configured = deferred();
    callbacks.onNavigate.mockImplementationOnce(() => configured.resolve());
    button.click();
    await configured.promise;
    expect(controller.guideContext().mode).toBe(PRACTICE_MODES[index].id);
    expect(callbacks.onNavigate).toHaveBeenCalledTimes(index+1);
  }
  expect(capture).not.toHaveBeenCalled();
});

test('a catalog click cannot replace a practice whose microphone is still connecting', async () => {
  controller.renderCatalog();
  await controller.open('single', config); submit(); await captureCalled.promise;
  document.querySelector('[data-practice-mode="repeated"]').click();
  for (let i=0;i<20;i++) await Promise.resolve();
  expect(callbacks.onNavigate).toHaveBeenCalledTimes(1);
  expect(controller.locked()).toBe(true);
  input.resolve(0);
});

test('delegated catalog actions ignore headings and disabled controls', async () => {
  controller.renderCatalog();
  document.querySelector('#practiceCatalog h3').click();
  const button = document.querySelector('[data-practice-mode="single"]');
  button.disabled = true;
  button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  for (let i=0;i<20;i++) await Promise.resolve();
  expect(callbacks.onNavigate).not.toHaveBeenCalled();
  expect(capture).not.toHaveBeenCalled();
});

test.each(['single','repeated','par','control'])('%s configuration keeps a focused, editable setup without requesting audio', async mode => {
  await controller.open(mode, config);
  expect(document.activeElement).toBe($('practice-title'));
  expect($('practiceConfigure').classList.contains('hidden')).toBe(false);
  expect($('practiceStartBtn').disabled).toBe(false);
  expect(capture).not.toHaveBeenCalled();
  expect($('practicePar').disabled).toBe(mode !== 'par');
});

test('start-sound preview plays from its user action and hides for an external cue',async()=>{await controller.open('single',config);expect($('practiceStartSoundTest').classList.contains('hidden')).toBe(false);$('practiceTestStartSound').click();await Promise.resolve();expect(previewCue).toHaveBeenCalledTimes(1);$('practiceStartSource').value='external';$('practiceStartSource').dispatchEvent(new Event('change',{bubbles:true}));await controller.flush();expect($('practiceStartSoundTest').classList.contains('hidden')).toBe(true);});

test('invalid drafts stay visible and do not overwrite the saved gun configuration', async () => {
  await controller.open('single', config);
  $('practiceRepetitions').value = '';
  $('practiceConfigForm').dispatchEvent(new Event('change', { bubbles: true }));
  await controller.flush();
  expect($('practiceRepetitions').value).toBe('');
  expect($('practiceStartBtn').disabled).toBe(true);
  expect(set).not.toHaveBeenCalled();
});

test('a delayed first page mount keeps setup edits made before React owns the page', async () => {
  await controller.open('single', config);
  $('practiceRepetitions').value = '17';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  // A lazy React mount can repaint untouched retained controls before another
  // field receives input. That edit must update only its own draft value.
  $('practiceRepetitions').value = '10';
  $('practiceMinDelay').value = '';
  $('practiceMinDelay').dispatchEvent(new Event('input', { bubbles: true }));
  if(react){controller.guideContext();expect(controller.restoreSetupDraft()).toBe(true);expect($('practiceRepetitions').value).toBe('17');expect($('practiceMinDelay').value).toBe('');return;}
  controller.connectPage(() => {
    $('practiceRepetitions').value = '10';
    $('practiceMinDelay').value = '1.5';
    return { update: jest.fn() };
  }, jest.fn());
  expect($('practiceRepetitions').value).toBe('17');
  expect($('practiceMinDelay').value).toBe('');
});

test('guide return restores the latest practice edits and ignores late events after leaving', async () => {
  await controller.open('single', config);
  $('practiceRepetitions').value = '17';
  $('practiceMinDelay').value = '';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  $('practiceMinDelay').dispatchEvent(new Event('input', { bubbles: true }));
  $('practiceStartSound').checked = false;
  $('practiceStartSound').dispatchEvent(new Event('input', { bubbles: true }));
  expect(controller.restoreSetupDraft()).toBe(false);
  // A lazy retained-page mount can briefly repaint initial values before the
  // guide click; keep the more recent input snapshot as the restore source.
  $('practiceRepetitions').value = '10';
  $('practiceMinDelay').value = '1.5';
  $('practiceStartSound').checked = true;
  document.body.dataset.view = 'practice';
  const guide = controller.guideContext();
  expect(guide.config.soundAtStart).toBe(false);
  // Practice remains visible while the lazy guide module loads. Edits during
  // that wait are part of the draft that must return with the user.
  $('practicePar').value = '2.5';
  $('practicePar').dispatchEvent(new Event('input', { bubbles: true }));
  // A late native event during lazy mounting must not mutate the saved guide
  // handoff snapshot.
  document.body.dataset.view = 'practiceGuide';
  $('practiceRepetitions').value = '10';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
  expect($('practiceMinDelay').value).toBe('');
  expect($('practicePar').value).toBe('2.5');
  expect(controller.restoreSetupDraft()).toBe(false);
});

test('a field blur commits edits made while the guide is loading', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  controller.guideContext();
  $('practiceRepetitions').focus();
  $('practiceRepetitions').value = '19';
  $('practiceRepetitions').dispatchEvent(new Event('blur'));
  document.body.dataset.view = 'practiceGuide';
  $('practiceRepetitions').value = '10';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('19');
});

test('a stale focusout cannot replace a captured edit before guide navigation', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  // React may repaint a retained control before its blur event is delivered.
  $('practiceRepetitions').value = '10';
  $('practiceRepetitions').dispatchEvent(new Event('focusout', { bubbles: true }));
  controller.guideContext();
  document.body.dataset.view = 'practiceGuide';
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
});

test('a delayed stale change cannot replace a captured numeric edit', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  $('practiceRepetitions').value = '10';
  $('practiceRepetitions').dispatchEvent(new Event('change', { bubbles: true }));
  controller.guideContext();
  document.body.dataset.view = 'practiceGuide';
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
});

test('lazy page attachment restores edits made before React takes ownership', async () => {
  if(react)return;
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  $('practiceMinDelay').value = '';
  expect(controller.connectPage((host, callbacks) => {
    $('practiceRepetitions').value = '10';
    $('practiceMinDelay').value = '2';
    callbacks.onSetupAttach();
    return { update: jest.fn(), dispose: jest.fn() };
  })).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
  expect($('practiceMinDelay').value).toBe('');
});

test('the guide handoff snapshot protects a value before its input event is delivered', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  controller.guideContext();
  $('practiceRepetitions').value = '10';
  $('practiceRepetitions').dispatchEvent(new Event('change', { bubbles: true }));
  document.body.dataset.view = 'practiceGuide';
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
});

test('focusout commits retained-form values when input delivery lags', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  $('practiceMinDelay').value = '';
  $('practiceRepetitions').dispatchEvent(new Event('focusout', { bubbles: true }));
  $('practiceMinDelay').dispatchEvent(new Event('focusout', { bubbles: true }));
  controller.guideContext();
  document.body.dataset.view = 'practiceGuide';
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
  expect($('practiceMinDelay').value).toBe('');
});

test('guide handoff protects edited fields and syncs untouched retained controls', async () => {
  await controller.open('single', config);
  document.body.dataset.view = 'practice';
  $('practiceRepetitions').value = '17';
  $('practiceRepetitions').dispatchEvent(new Event('input', { bubbles: true }));
  // A control without a delivered edit event still needs to be read from the
  // native form at handoff time.
  $('practiceMinDelay').value = '2.3';
  controller.guideContext();
  document.body.dataset.view = 'practiceGuide';
  $('practiceRepetitions').value = '10';
  $('practiceMinDelay').value = '1.5';
  expect(controller.restoreSetupDraft()).toBe(true);
  expect($('practiceRepetitions').value).toBe('17');
  expect($('practiceMinDelay').value).toBe('2.3');
});

test('a pending safety confirmation cannot acquire microphone input', async () => {
  callbacks.ensureSafe.mockReturnValue(false);
  await controller.open('single', config); submit();
  await jest.advanceTimersByTimeAsync(0);
  expect(callbacks.ensureSafe).toHaveBeenCalledTimes(1);
  expect(capture).not.toHaveBeenCalled();
  expect(controller.locked()).toBe(false);
});

test('countdown waits for input; a duplicate submit cannot acquire another microphone', async () => {
  await controller.open('single', config); submit(); submit();
  await captureCalled.promise;
  await jest.advanceTimersByTimeAsync(2000);
  expect($('practiceRun').dataset.phase).toBe('connecting');
  expect(cue.play).not.toHaveBeenCalled(); expect(capture).toHaveBeenCalledTimes(1);
  input.resolve(); await jest.advanceTimersByTimeAsync(0); await controller.flush();
  expect($('practiceRun').dataset.phase).toBe('countdown');
  expect(session.armDetection).toHaveBeenCalledWith({ guardMs: 0 });
});

test('stop during input preparation cancels late completion without a countdown or beep', async () => {
  await controller.open('single', config); submit(); await captureCalled.promise;
  await jest.advanceTimersByTimeAsync(0);
  await controller.interrupt();
  input.resolve(); await jest.advanceTimersByTimeAsync(3000);
  expect(options.signal.aborted).toBe(true); expect(session.stop).toHaveBeenCalled();
  expect(cue.play).not.toHaveBeenCalled(); expect(controller.locked()).toBe(false);
  expect($('practiceConfigure').classList.contains('hidden')).toBe(false);
});

test('early miss automatically re-arms and a first 200 ms click completes the second attempt', async () => {
  await controller.open('single', config); submit(); await captureCalled.promise;
  input.resolve(); await jest.advanceTimersByTimeAsync(0); await controller.flush();
  const { samples, rate } = clickPcm();
  await jest.advanceTimersByTimeAsync(400); options.onEvent(samples, rate, { onsetMs: 200 }); await controller.flush();
  expect($('practiceLatest').textContent).toContain('early trigger'); expect(cue.play).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1200); await controller.flush();
  expect($('practiceRun').dataset.phase).toBe('active'); expect(cueTimes).toHaveLength(1);
  await jest.advanceTimersByTimeAsync(800); // Segmentation delivers after the acoustic onset.
  options.onEvent(samples, rate, { onsetMs: cueTimes[0] + 200 }); await controller.flush();
  expect($('practiceReview').classList.contains('hidden')).toBe(false);
  expect(save.mock.calls.at(-1)[0]).toMatchObject({ gunId: context.gun.id, completed: 2, shots: 1 });
  expect(save.mock.calls.at(-1)[0].repetitions[0]).toMatchObject({ status: 'miss', reason: 'early' });
  expect(session.stop).toHaveBeenCalled(); expect(callbacks.onError).not.toHaveBeenCalled();
});

test('failed input readiness releases capture and leaves an actionable error', async () => {
  await controller.open('single', config); submit(); await captureCalled.promise;
  input.reject(new Error('No audio input arriving'));
  await jest.advanceTimersByTimeAsync(0);
  expect(callbacks.onError.mock.calls[0][0].message).toBe('No audio input arriving');
  expect(session.stop).toHaveBeenCalled(); expect(cue.close).toHaveBeenCalled();
  expect(controller.locked()).toBe(false); expect(cue.play).not.toHaveBeenCalled();
});

test('a changed gun cannot apply a late saved configuration or restore another gun review', async () => {
  const stored = deferred(); get.mockReturnValueOnce(stored.promise);
  const opening = controller.open('single'); context = { ...context, gun: library.guns[1] };
  stored.resolve({ single: config }); await opening;
  expect(callbacks.onNavigate).not.toHaveBeenCalled();
  controller.showRecord({ kind: 'practice', gunId: library.guns[0].id });
  expect(callbacks.onNavigate).not.toHaveBeenCalled();
});

test('failed persistence retains the owned record and retry saves the same session', async () => {
  save.mockRejectedValueOnce(new Error('Storage full'));
  await controller.open('single', config); submit(); await captureCalled.promise;
  input.resolve(); await jest.advanceTimersByTimeAsync(0); await controller.flush();
  expect(controller.hasUnsavedResults()).toBe(true);
  expect($('practiceSaved').textContent).toContain('Not saved');
  expect(session.stop).toHaveBeenCalled();
  const id = save.mock.calls[0][0].id;
  $('practiceRetryBtn').click(); await controller.flush();
  expect(controller.hasUnsavedResults()).toBe(false);
  expect(save.mock.calls.at(-1)[0]).toMatchObject({id,gunId:context.gun.id});
  expect($('practiceSaved').textContent).toBe('Saved on this device');
});

test('ten start/stop cycles release every capture and leave no timer running', async () => {
  const sessions = [];
  capture.mockImplementation(async value => {
    options = value;
    const current = {...session,waitForInput:async()=>{},stop:jest.fn(async()=>{})};
    sessions.push(current); return current;
  });
  for(let i=0;i<10;i++) {
    await controller.open('single',{...config,fixedDelaySeconds:0}); submit();
    await jest.advanceTimersByTimeAsync(80); await controller.flush();
    expect(controller.locked()).toBe(true);
    await controller.interrupt(); await controller.flush();
    expect(controller.locked()).toBe(false);
    expect(jest.getTimerCount()).toBe(0);
  }
  expect(sessions).toHaveLength(10);
  for(const current of sessions) expect(current.stop).toHaveBeenCalledTimes(1);
  expect(callbacks.onError).not.toHaveBeenCalled();
});

test('a mounted catalog renderer owns lock updates without competing native button writes',()=>{
 document.body.innerHTML='<input id="safetyAck" type="checkbox" checked>'+catalog+controllerPage('practice');
 const onCatalogLock=jest.fn(()=>true);controller=createPracticeController({...callbacks,onCatalogLock,getContext:()=>context,titleFor:label=>label,vibrationEnabled:()=>false});
 const button=document.querySelector('#practiceCatalog button');button.disabled=true;controller.renderCatalog();expect(onCatalogLock).toHaveBeenCalledWith(false);expect(button.disabled).toBe(true);onCatalogLock.mockReturnValue(false);controller.renderCatalog();expect(button.disabled).toBe(false);expect(capture).not.toHaveBeenCalled();
});


test('first-entry catalog applies the current capture availability before actions become visible',()=>{
 context.available=false;controller.renderCatalog();expect([...document.querySelectorAll('[data-practice-mode]')].every(button=>button.disabled)).toBe(true);
 context.available=true;controller.renderCatalog();expect([...document.querySelectorAll('[data-practice-mode]')].every(button=>!button.disabled)).toBe(true);
});

});
