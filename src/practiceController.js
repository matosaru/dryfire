import {guidePathFor} from './appPaths.js';
import { textElement as node } from './textElement.js';
import { startContinuousListening } from './audio.js';
import { recognitionFeatures, recognizeRecording, selectRecognition } from './recognition.js';
import { classify, MIN_EXAMPLES_PER_CLASS, trainingCounts } from './classifier.js';
import { compatibleCalibration, classifyExternalCue } from './calibration.js';
import { practiceDefinition, normalizePracticeConfig, practiceLabels, continuousPractice,
  createPractice, tickPractice, detectPractice, nextPractice, pausePractice, resumePractice, endPractice,
  toPracticeRecord, PRACTICE_CUE_GUARD_MS } from './practiceSession.js';
import { getGunSetting, setGunSetting, saveSession } from './storage/library.js';
import { requestFeedbackVibration } from './feedback.js';
import { readNumberInput } from './inputLimits.js';
import {materializeStaticCatalog} from './staticCatalog.js';
import {formatLocaleNumber,translate} from '../apps/web/src/localization/runtime.ts';

const $ = id => document.getElementById(id);

/** Six modes share one capture lifecycle, engine, configuration and durable review. */
export function createPracticeController({ getContext, titleFor, ensureSafe, onNavigate, onBack, onChange, onError, onStatus,
  onProcessing, vibrationEnabled, onVibration, onCatalogLock, loadPresentation = () => import('./sessionPresentation.js') }) {
  let presentation;
  const preparePresentation = async () => presentation ??= await loadPresentation();
  let audioStatusModule,audioStatusModulePromise;
  const prepareAudioStatus=()=>audioStatusModulePromise??=import('./localizedAudioStatus.js').then(module=>(audioStatusModule=module));
  const localizeSetup=()=>import('../apps/web/src/localization/retainedSetup.ts').then(module=>module.localizeRetainedSetup($('practiceConfigure'),'practice')).catch(onError);
  let mode = 'single', state = null, review = null, microphone = null, cue = null, abortCapture = null;
  let pending = false, saving = false, closing = false, saveError = null, savedRevision = null;
  let operation = 0, captureToken = 0, readToken = 0, timer = null, tickQueued = false, interruption = null;
  let inputLevel = 0, inputSeen = false, inputAt = 0, inputStartedAt = 0, holdLevelUntil = 0, inputFeedback = '';
  let clock = () => 0, queue = Promise.resolve(), configQueue = Promise.resolve();
  let routeKey = null, view = null, page = null, runModel, reviewModel;
  let setupDraft = null;
  let guideSetupDraft = null;
  let setupDraftRestorePending = false;
  const setupEditedFields = new Set();
  const setupFields=['practiceRepetitions','practicePar','practiceDelayMode','practiceFixedDelay','practiceMinDelay','practiceMaxDelay','practiceStartSource','practiceStartSound'];
  const isExplicitSetupEdit=(event,field)=>event?.type==='input'||event?.type==='change'&&(field.tagName==='SELECT'||field.type==='checkbox');
  function readSetupDraft(){setupDraft=Object.fromEntries(setupFields.map(id=>{const field=$(id);return[id,field.type==='checkbox'?field.checked:field.value];}));}
  function captureSetupDraft(event){
    const id=event?.target?.id;
    if(event&&!setupFields.includes(id))return;
    if(setupDraft&&setupFields.includes(id)){
      const field=event?.target?.id===id?event.target:$(id),value=field.type==='checkbox'?field.checked:field.value;
      const explicitEdit=isExplicitSetupEdit(event,field);
      if(explicitEdit||!setupEditedFields.has(id)){
        const changed=value!==setupDraft[id];setupDraft[id]=value;
        if(explicitEdit||changed)setupEditedFields.add(id);
      }
    }
    else{const field=setupFields.includes(id)?$(id):null;readSetupDraft();if(field&&isExplicitSetupEdit(event,field))setupEditedFields.add(id);}
    // The guide chunk can be pending while practice remains on screen, so
    // edits made during that wait belong to the handoff. Once navigation
    // leaves practice, ignore late events from the retained form.
    if(setupDraftRestorePending&&document.body.dataset.view==='practice')guideSetupDraft=structuredClone(setupDraft);
  }
  function applySetupDraft(){if(!setupDraft||!routeKey||state||review||locked())return false;for(const[id,value]of Object.entries(setupDraft)){const field=$(id);if(field.type==='checkbox')field.checked=value;else field.value=value;}configure();return true;}
  function restoreSetupDraft(){if(!setupDraftRestorePending)return false;if(guideSetupDraft)setupDraft=structuredClone(guideSetupDraft);if(!applySetupDraft())return false;setupDraftRestorePending=false;guideSetupDraft=null;return true;}
  function snapshotSetupDraftBeforeMount(){
    if(!setupDraft||!routeKey||state||review)return;
    for(const id of setupFields){if(setupEditedFields.has(id))continue;const field=$(id),value=field.type==='checkbox'?field.checked:field.value;if(value!==setupDraft[id]){setupDraft[id]=value;setupEditedFields.add(id);}}
  }
  // Capture at each control as well as handling the form at its stable native
  // owner. A lazy React mount can move the retained form while an input event
  // is bubbling, so the snapshot must not depend on that changing parent path.
  for(const id of setupFields){const field=$(id);field.addEventListener('input',captureSetupDraft);field.addEventListener('change',captureSetupDraft);field.addEventListener('blur',captureSetupDraft);}
  for(const type of ['input','change','focusout'])document.addEventListener(type,captureSetupDraft,true);
  const actions = new Map();
  const tr=(key,parameters={})=>translate('common',`runtime.practice.${key}`,parameters);
  const bind = (id, handler) => { actions.set(id,handler); $(id).addEventListener('click',event=>{if(!event.target.closest?.('[data-react-session]'))handler(event);}); };
  const presentRun = model => { runModel=model; if(!view)return false; view.setRun(model); return true; };
  const presentReview = model => { reviewModel=model; if(!view)return false; view.setReview(model); return true; };
  const locked = () => pending || saving || closing || !!interruption || !!saveError || !!state && state.phase !== 'review';
  const times = () => ({ monoNow: clock(), epochNow: Date.now(), randomValue: Math.random() });
  const changed = () => { render(); onChange(); };
  const enqueue = action => { const task = queue.then(action); queue = task.catch(fail); return task; };

  function renderInput() {
    const now = performance.now();
    const arriving = inputSeen && now - inputAt <= 1000;
    const level = arriving ? inputLevel : 0;
    $('practiceLevelFill').style.width = `${level}%`;
    $('practiceLevelMeter').setAttribute('aria-valuenow', String(level));
    $('practiceLevelMeter').setAttribute('aria-valuetext', translate('common','sessionUi.relativeInputLevel',{count:formatLocaleNumber(level)}));
    $('practiceLevelValue').textContent = level;
    $('practiceInputState').textContent = arriving ? (level > 0 ? tr('inputDetected') : tr('inputQuiet'))
      : now - inputStartedAt > 1000 ? tr('inputMissing') : tr('inputWaiting');
  }
  function resetInput() {
    inputLevel = 0; inputSeen = false; inputAt = 0; holdLevelUntil = 0; inputStartedAt = performance.now();
    renderInput();
  }
  function receiveLevel(level) {
    const now = performance.now(), value = Math.max(0, Math.min(100, Math.round(level)));
    inputSeen = true; inputAt = now;
    if (value >= inputLevel || now >= holdLevelUntil) {
      inputLevel = value;
      if (value > 0) holdLevelUntil = now + 350;
    }
    renderInput();
  }

  function readConfig() {
    const defaults = normalizePracticeConfig();
    const app = $('practiceStartSource').value === 'app';
    const delayMode = $('practiceDelayMode').value;
    const number = (id, key, used = true) => {
      if (!used) return defaults[key];
      const text = $(id).value.trim();
      if (!text) throw new TypeError(tr('completeSettings'));
      return readNumberInput($(id));
    };
    return normalizePracticeConfig({
      repetitions: number('practiceRepetitions', 'repetitions'),
      parSeconds: number('practicePar', 'parSeconds', mode === 'par'),
      delayMode, fixedDelaySeconds: number('practiceFixedDelay', 'fixedDelaySeconds', app && delayMode === 'fixed'),
      randomMinSeconds: number('practiceMinDelay', 'randomMinSeconds', app && delayMode === 'random'),
      randomMaxSeconds: number('practiceMaxDelay', 'randomMaxSeconds', app && delayMode === 'random'),
      startSource: $('practiceStartSource').value, soundAtStart: $('practiceStartSound').checked,
    });
  }
  function fillConfig(config) {
    const value = normalizePracticeConfig(config);
    for (const [id, key] of [['practiceRepetitions','repetitions'],['practicePar','parSeconds'],
      ['practiceDelayMode','delayMode'],['practiceFixedDelay','fixedDelaySeconds'],['practiceMinDelay','randomMinSeconds'],['practiceMaxDelay','randomMaxSeconds'],
      ['practiceStartSource','startSource']]) $(id).value = value[key];
    $('practiceStartSound').checked = value.soundAtStart;
  }
  function configure() {
    const external = $('practiceStartSource').value === 'external';
    const visibility = { practiceCountRow: true, practiceParRow: mode === 'par',
      practiceAppTiming: !external,
      practiceFixedRow: !external && $('practiceDelayMode').value === 'fixed', practiceRandomFields: !external && $('practiceDelayMode').value === 'random' };
    for (const [id, visible] of Object.entries(visibility)) {
      $(id).classList.toggle('hidden', !visible);
      $(id).querySelectorAll('input, select').forEach(input => { input.disabled = !visible; });
    }
    $('practiceStartSoundTest').classList.toggle('hidden', external);
    $('practiceCountLabel').textContent = continuousPractice(mode) ? translate('common','runtimeMain.clickTarget') : translate('common','runtimeMain.repetitions');
    const context = getContext();
    let message = '', config;
    try { config = readConfig(); } catch { message = tr('completeSettings'); }
    const required = practiceLabels();
    const counts = trainingCounts(context.examples);
    const missing = required.filter(label => counts[label] < MIN_EXAMPLES_PER_CLASS);
    const missingCue = external && compatibleCalibration(context.calibration || []).filter(row => row.kind === 'cue').length < MIN_EXAMPLES_PER_CLASS;
    if (missing.length) message = tr('learnExamples',{labels:missing.map(titleFor).join(', ')});
    else if (missingCue) message = tr('learnCue');
    else if (!message) message = !$('safetyAck').checked ? tr('soundsReadySafety') : tr('soundsReady');
    $('practiceReadiness').textContent = message;
    $('practiceLearnBtn').classList.toggle('hidden', !missing.length && !missingCue);
    $('practiceStartBtn').disabled = locked() || context.available === false || missing.length > 0 || missingCue || !config || !context.gun || context.gun.needsDetails;
    $('practiceCueNote').textContent = external ? tr('cueExternal')
      : $('practiceStartSound').checked ? tr('cueBeep',{earlyTrigger:mode==='single'?tr('earlyTrigger'):'' ,seconds:(PRACTICE_CUE_GUARD_MS/1000).toFixed(2)}) : tr('cueSilent');
    renderSteps(required);
  }
  function renderSteps(labels){const steps=labels.map(label=>({label,text:titleFor(label),className:'drill-step'}));if(page)page.update({steps});else $('practiceSteps').replaceChildren(...steps.map(step=>{const row=node('li',step.text,step.className);row.dataset.soundId=step.label;return row;}));}
  const details = row => presentation.practiceResultDetails(row, { node, titleFor });
  const renderReview = record => presentation.renderPracticeReview(record, { $, node, state, savedRevision, saveError, saving, interruption, locked, getContext, details, noAttempt:translate('common','sessionUi.noAttempt'), present:presentReview });
  function render() {
    const record = state?.phase === 'review' ? toPracticeRecord(state) : review;
    const running = pending || state && state.phase !== 'review';
    const currentMode=record?.practiceMode||mode;
    const parent={guideHref:guidePathFor(mode),guideHidden:!!running||!!record,mode:currentMode};
    if(page)page.update(parent);else{$('practiceView').dataset.practicePageMode=currentMode;$('practiceGuideLink').setAttribute('href',parent.guideHref);$('practiceGuideLink').classList.toggle('hidden',parent.guideHidden);$('practice-title').textContent=translate('practice',`modes.${currentMode}`);}
    $('practiceConfigure').classList.toggle('hidden', !!running || !!record);
    $('practiceRun').classList.toggle('hidden', !running); $('practiceReview').classList.toggle('hidden', !!running || !record);
    $('practiceConfigFields').disabled = !!running;
    if (!running && record) {
      renderSteps(record.drillSteps);
      renderReview(record); return;
    }
    if (!running) { configure(); return; }
    presentation.renderPracticeRun({ $, state, mode, pending, clock, microphone, readConfig, interruption, closing, saving, inputFeedback, renderInput, details, node, latestEmpty:translate('common','sessionUi.practiceLatestEmpty'), present:presentRun });
  }
  async function persist() {
    if (!state) return;
    const record = toPracticeRecord(state); saving = true; changed();
    try { await saveSession(record, record.gunId); savedRevision = record.revision; saveError = null; }
    catch (error) { saveError = error; throw error; }
    finally { saving = false; changed(); }
  }
  function vibrate(kind) { if (vibrationEnabled()) onVibration(requestFeedbackVibration(kind)); }
  function stopTimer() { clearInterval(timer); timer = null; }
  async function stopMicrophone() {
    captureToken++; abortCapture?.abort(); abortCapture = null;
    resetInput();
    const old = microphone; microphone = null; await old?.stop();
  }
  async function release() { stopTimer(); await stopMicrophone(); const old = cue; cue = null; await old?.close(); }
  async function fail(error) {
    operation++; pending = false;
    const writeFailed = !!saveError;
    if (state && state.phase !== 'review') state = endPractice(state, { ...times(), reason: 'storage-or-capture-error', interrupted: true });
    if (state && !writeFailed) { try { await persist(); } catch { /* Review retains the unsaved snapshot for Retry. */ } }
    if (!state) saveError = null;
    await release(); closing = false; changed();
    if (saveError) onNavigate('practice');
    onError(error);
  }
  async function apply(next) {
    if (next === state) return;
    const before = state; state = next;
    if (state.phase === 'review') closing = true;
    if (['countdown', 'await-cue'].includes(state.phase) && before?.phase !== state.phase) microphone?.armDetection({ guardMs: 0 });
    else if (state.phase === 'active' && !['active', 'closing'].includes(before?.phase)) {
      inputFeedback = '';
      if (state.config.startSource === 'app') {
        const guardMs = state.config.soundAtStart ? PRACTICE_CUE_GUARD_MS : 0;
        if (before?.phase === 'countdown') microphone?.suppressDetection({ guardMs });
        else microphone?.armDetection({ guardMs });
        render();
        if (state.config.soundAtStart && !cue?.play()) onError(new Error(tr('beepUnavailable')));
      }
      vibrate('go');
    } else if (!['countdown', 'active', 'closing', 'await-cue'].includes(state.phase)) microphone?.disarmDetection();
    changed(); await persist();
    if (state.completed > (before?.completed ?? 0)) vibrate('completion');
    if (state.phase === 'review') { await release(); closing = false; changed(); onStatus(tr('saved')); }
  }
  function startTimer() {
    stopTimer(); timer = setInterval(() => {
      if (tickQueued || pending || !state || ['paused', 'review'].includes(state.phase) || state.phase === 'result' && mode !== 'single') return;
      tickQueued = true;
      enqueue(async () => { if (state && !pending) await apply(tickPractice(state, times())); render(); })
        .catch(() => {}).finally(() => { tickQueued = false; });
    }, 80);
  }
  async function connect(context, token) {
    const capture = ++captureToken; abortCapture = new AbortController();
    const session = await startContinuousListening({ sensitivity: context.sensitivity, audioPreferences: context.audioPreferences, onProcessing,
      onLevel: level => { if (capture === captureToken) receiveLevel(level); },
      signal: abortCapture.signal, detectionEnabled: false,
      onState: status => { if (capture === captureToken) onStatus(audioStatusModule?.translateAudioStatus(status)??status); },
      onError: error => { if (capture === captureToken) interrupt('microphone-failure').then(() => onError(error)).catch(onError); },
      onEvent: (pcm, sampleRate, timing) => {
        enqueue(async () => {
          if (capture !== captureToken || pending || !state || !['countdown', 'active', 'closing', 'await-cue'].includes(state.phase)) return;
          let prediction;
          try {
            if (state.phase === 'await-cue') {
              const cueResult = selectRecognition(recognitionFeatures(pcm, sampleRate).map(features => classifyExternalCue(classify, context.examples, context.calibration, features)));
              prediction = { label: cueResult?.label ? 'cue' : 'unknown', score: cueResult?.score || 0 };
            } else prediction = recognizeRecording(context.examples, pcm, sampleRate, { enabledLabels: state.drillSteps, negativeExamples: compatibleCalibration(context.calibration) });
          } catch { inputFeedback = translate('practice','feedback.unclear'); changed(); return; }
          if (!prediction) return;
          inputFeedback = prediction.label ? (prediction.label === 'cue' ? translate('practice','feedback.cueRecognized') : translate('practice','feedback.recognized',{sound:titleFor(prediction.label)}))
            : prediction.rejectedNegative ? translate('practice','feedback.excluded')
              : translate('practice','feedback.noMatch');
          const next = detectPractice(state, { label: prediction.label, score: prediction.score,
            detectedAtMs: Number.isFinite(timing?.onsetMs) ? timing.onsetMs : clock() }, times());
          if (next !== state && next.repetitions.at(-1)?.reason === 'early') inputFeedback = translate('practice','feedback.early');
          await apply(next);
        }).catch(() => {});
      },
    });
    if (token !== operation || capture !== captureToken) { await session.stop(); return null; }
    microphone = session; clock = session.nowMs;
    await session.waitForInput();
    if (token !== operation || capture !== captureToken) { await session.stop(); return null; }
    return session;
  }
  async function start(resuming = false) {
    if (pending || saving || interruption || closing || saveError || (locked() && !resuming) || !ensureSafe(() => start(resuming))) return;
    const context = structuredClone(getContext()), config = resuming ? state.config : readConfig();
    if (context.available === false) return;
    const counts = trainingCounts(context.examples);
    if (!context.gun || practiceLabels().some(label => counts[label] < 3) ||
        (config.startSource === 'external' && context.calibration.filter(row => row.kind === 'cue').length < 3)) { configure(); return; }
    const token = ++operation; pending = true; resetInput(); inputFeedback = ''; changed();
    cue = presentation.createStartCuePlayer();
    const preparing = config.startSource === 'app' && config.soundAtStart ? cue.prepare() : Promise.resolve(true);
    try {
      await configQueue;
      if (!await preparing && token === operation) onError(new Error(tr('beepUnavailable')));
      if (token !== operation || !await connect(context, token) || token !== operation) return;
      pending = false;
      startTimer();
      await enqueue(async () => {
        if (token !== operation) return;
        await apply(resuming ? resumePractice(state, times()) : createPractice({ id: crypto.randomUUID(), gun: context.gun, mode, config, ...times() }));
      });
    } catch (error) { if (token === operation) await fail(error); }
    finally { if (token === operation) { pending = false; changed(); } }
  }
  async function pause() {
    if (!state || pending || saving || closing || interruption) return;
    const token = ++operation; pending = true; stopTimer(); changed();
    const capturedTimes = times();
    try { await stopMicrophone(); await enqueue(() => apply(pausePractice(state, capturedTimes))); const old = cue; cue = null; await old?.close(); }
    finally { if (token === operation) { pending = false; changed(); } }
  }
  async function next() {
    if (pending || saving || closing || interruption || saveError || state?.phase !== 'result' || !ensureSafe(() => next())) return;
    const token = ++operation; pending = true; changed();
    const preparing = state.config.soundAtStart && state.config.startSource === 'app' ? cue?.prepare() : Promise.resolve(true);
    try {
      await enqueue(async () => {
        const ready = await preparing;
        if (token !== operation || state?.phase !== 'result') return;
        if (!ready) onError(new Error(tr('beepUnavailable')));
        await apply(nextPractice(state, times()));
      });
      if (token === operation) startTimer();
    } catch (error) { if (token === operation) onError(error); }
    finally { if (token === operation) { pending = false; changed(); } }
  }
  function interrupt(reason = 'ended') {
    ++readToken; // Navigation cancels pending configuration/review imports as well as capture.
    if (interruption) return interruption;
    if (!pending && (!state || state.phase === 'review')) return Promise.resolve();
    ++operation; pending = true; stopTimer(); const capturedTimes = times();
    const task = (async () => {
      await stopMicrophone();
      await enqueue(async () => { if (state && state.phase !== 'review') await apply(endPractice(state, { ...capturedTimes, reason, interrupted: reason !== 'ended' })); });
      const old = cue; cue = null; await old?.close();
    })();
    interruption = task.finally(() => { interruption = null; pending = false; changed(); }); changed(); return interruption;
  }
  async function open(id, config = null) {
    if (locked() || getContext().available === false || !practiceDefinition(id)) return;
    const token = ++readToken, owner = getContext().gun?.id;
    await configQueue; const [saved] = await Promise.all([getGunSetting('practiceConfig', {}, owner), preparePresentation(),prepareAudioStatus()]);
    if (token !== readToken || owner !== getContext().gun?.id || locked() || getContext().available === false) return;
    routeKey = crypto.randomUUID(); mode = id; state = null; review = null; saveError = null; savedRevision = null;
    setupEditedFields.clear();
    try { fillConfig(config || saved[id] || {}); } catch { fillConfig({}); }
    captureSetupDraft();
    changed(); await onNavigate('practice');await localizeSetup();
    // Keep focus on a setup control if the user started editing while the
    // localized page enhancement was still loading. Focusing the heading here
    // would blur the retained form and let the delayed React mount replace the
    // in-progress value with its default.
    const form=$('practiceConfigForm');
    if(!form.contains(document.activeElement)){$('practice-title').setAttribute('tabindex', '-1'); $('practice-title').focus();}
  }
  async function showRecord(record) {
    if (locked() || record.gunId !== getContext().gun?.id || record.kind !== 'practice') return;
    const token = ++readToken;
    try { await preparePresentation(); } catch (error) { if (token === readToken) onError(error); return; }
    if (token !== readToken || locked() || record.gunId !== getContext().gun?.id) return;
    routeKey = crypto.randomUUID(); mode = record.practiceMode; state = null; review = structuredClone(record); saveError = null; savedRevision = null;
    setupEditedFields.clear(); fillConfig(record.config); captureSetupDraft(); changed(); onNavigate('practice');
  }
  function renderCatalog() {
    const disabled=locked() || getContext().available===false;
    if(onCatalogLock?.(disabled))return;
    const host=$('practiceCatalog');materializeStaticCatalog(host);
 for (const button of host.querySelectorAll('[data-practice-mode]')) button.disabled = disabled;
  }
  // The cards are compiled from the typed component. Bind once to their stable
  // container; refreshing disabled state must never replace nodes/listeners.
  $('practiceCatalog').addEventListener('click', event => {
    const button = event.target.closest?.('button[data-practice-mode]');
    if (button && !button.disabled && !locked()) open(button.dataset.practiceMode).catch(onError);
  });
  $('practiceConfigForm').addEventListener('submit', event => { event.preventDefault(); start().catch(onError); });
  $('practiceConfigForm').addEventListener('input', () => {configure();});
  $('practiceConfigForm').addEventListener('change', () => {
    configure(); if (locked() || !getContext().gun) return;
    try {
      const config = readConfig(), owner = getContext().gun.id, id = mode;
      configQueue = configQueue.then(async () => { const previous = await getGunSetting('practiceConfig', {}, owner); await setGunSetting('practiceConfig', { ...previous, [id]: config }, owner); }).catch(onError);
    } catch { /* Keep invalid drafts editable. */ }
  });
  bind('practicePauseBtn', () => pause().catch(onError));
  bind('practiceResumeBtn', () => start(true).catch(onError));
  bind('practiceNextBtn', () => next().catch(onError));
  bind('practiceEndBtn', () => interrupt().catch(onError));
  bind('practiceStopBtn', () => interrupt().catch(onError));
  $('practiceBackBtn').addEventListener('click', () => {if(!$('practiceView').hasAttribute('data-react-practice'))onBack();});
  bind('practiceDoneBtn', () => { if (!locked()) onNavigate('drills'); });
  $('practiceLearnBtn').addEventListener('click', () => onNavigate('learn'));
  bind('practiceTestStartSound', async () => { if (!await presentation.playStartCuePreview()) onError(new Error(tr('previewUnavailable'))); });
  bind('practiceRepeatBtn', () => { const record = state ? toPracticeRecord(state) : review; if (record) open(record.practiceMode, record.config).catch(onError); });
  bind('practiceRetryBtn', () => { enqueue(persist).then(changed).catch(onError); });
  $('safetyAck').addEventListener('change', () => { if (!state && !review) configure(); });
  function guideContext() {
    if (!routeKey || locked() || state || review) return null;
    // Captured user edits outrank a transient stale DOM value; untouched
    // controls synchronize from the retained form at this handoff boundary.
    if(!setupDraftRestorePending){
      // User edits captured from native input events outrank any stale value
      // left by a React attach. For untouched controls, the live retained form
      // is the source of truth at the handoff boundary.
      const current=Object.fromEntries(setupFields.filter(id=>!setupEditedFields.has(id)).map(id=>{const field=$(id);return[id,field.type==='checkbox'?field.checked:field.value];}));
      for(const[id,value]of Object.entries(current)){if(value!==setupDraft[id])setupEditedFields.add(id);setupDraft[id]=value;}
      guideSetupDraft=structuredClone(setupDraft);
    }
    setupDraftRestorePending = true;
    return { type: 'practice', gunId: getContext().gun?.id, routeKey, mode,
      config: { startSource: guideSetupDraft?.practiceStartSource ?? setupDraft?.practiceStartSource ?? $('practiceStartSource').value,
        soundAtStart: guideSetupDraft?.practiceStartSound ?? setupDraft?.practiceStartSound ?? $('practiceStartSound').checked } };
  }
  function connectView(mount) {
    if(view||locked())return false;
    view=mount($('practiceRun'),$('practiceReview'),{runModel,reviewModel,titleFor,onAction:id=>actions.get(id)?.()});
    return true;
  }
  function connectPage(mount,onGuide){if(page||locked())return false;snapshotSetupDraftBeforeMount();page=mount($('practiceView'),{onBack,onGuide});render();return true;}
  function refresh(){render();return page?localizeSetup():Promise.resolve();}
  return { practiceMode:()=>mode, connectPage,hasPage:()=>!!page,updateContext:props=>page?.update(props),connectView, open, showRecord, guideContext,restoreSetupDraft, interrupt, locked, routeKey: () => routeKey, hasUnsavedResults: () => !!saveError, renderCatalog, refresh, flush: () => Promise.all([configQueue, queue]),
    reset() { if (!locked()) { readToken++; routeKey = null; state = null; review = null; saveError = null; savedRevision = null; } } };
}
