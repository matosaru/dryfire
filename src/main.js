import {registerReleaseWorker} from './serviceWorkerRegistration.js';
import {createGunLibraryCoordinator} from './gunLibraryCoordinator.js';
import {createPreferenceState,createPreferenceActions} from './preferenceCoordinator.js';
import {normalizeMeasurementSystem} from './measurementUnits.js';
import {currentCatalog,currentLocale,loadLocale} from '../apps/web/src/localization/runtime.ts';
import {startGunPreferenceReads} from './gunPreferenceReads.js';
import {parseAppPath,isAppPath,appPathFor,appTitleFor,isIndexableAppPath,setupForGuide} from './appPaths.js';
import {selectNode,setNodeText,setNodeDisabled} from './domUpdates.js';
import { listeningReadiness } from '../apps/web/src/features/live-listen/readiness.ts';
import { createModulePreparation } from './modulePreparation.js';
import { preferencePresentation } from '../apps/web/src/features/settings/preferencePresentation.ts';
import { resolveRouteView } from '@dryfire/web/route-context';
import { createInformationBridge } from '@dryfire/web/information-bridge';
import { PAGE_IDS } from './pageDefinitions.js';
import { createPracticeGuideBridge } from './practiceGuideBridge.js';
import { recordFeatureVector, startContinuousListening } from './audio.js';
import { recognizeRecording } from './recognition.js';
import { DRILLS, SEQUENCE_DRILLS, advanceDrill, createDrillState, getDrill } from './drills.js';
import { PRACTICE_MODE_IDS } from './practiceModes.js';
import {createCalibrationCatalogMessages,calibrationProgressMessage} from '../apps/web/src/features/learn/calibrationMessages.ts';
import { soundCard, drillCard } from './uiComponents.js';
import { readNumberInput } from './inputLimits.js';
import { createSafetyGate } from './safetyGate.js';
import { CAPABILITIES as BUILD_CAPABILITIES } from './buildEdition.js';
import { createCustomDrillEditor } from './optional/customDrillEditor.js';
import { createScreenNavigation } from './screenNavigation.js';
import { ACTUAL_CLASSES, PREDICTED_CLASSES, evaluateEvents } from './evaluation.js';
import { createSessionController } from './sessionController.js';
import { createPracticeController } from './practiceController.js';
import { normalizeEnabledLabels, initialEnabledLabels, recognitionOptions } from './calibration.js';
import { normalizeAudioPreferences, getAudioCapabilities } from './audioPreferences.js';
import { getVibrationCapability } from './feedback.js';
import { classify, labels, MIN_EXAMPLES_PER_CLASS, RECOMMENDED_EXAMPLES_PER_CLASS, trainingCounts } from './classifier.js';
import {
  addExample, replaceExamplesForLabel, getExamples, getOutdatedExampleCount, clearExamples, clearExamplesForLabel,
  addEvent, getEvents, verifyEvent, deleteEvent, clearEvents, trimEvents, normalizeMaxResults, MAX_EXAMPLES_PER_CLASS, exportBackup,
  getGuns, createGun, updateGun, deleteGun, getLibraryOverview, setActiveGun, resetLibrary, deleteSession, clearSessions,
  getGunSetting, setGunSetting, getCustomDrills, saveCustomDrill,
  getSetting, setSetting, recoverInterruptedSessions,
  getCalibrationExamples, addCalibrationExample, clearCalibrationExamples,
} from './storage/library.js';
import {materializeStaticCatalog} from './staticCatalog.js';
import {renderLegacyPracticeCatalog as updateLegacyPracticeCatalog} from './optional/localizedDrillCatalog.js';
import { afterPaint } from './afterPaint.js';
import {formatLocaleDate,formatLocaleNumber,normalizeLocale,translate} from '../apps/web/src/localization/runtime.ts';

const labelMeta = {
  draw: { tone: 'blue' },
  rack: { tone: 'green' },
  trigger: { tone: 'orange' },
  reload: { tone: 'purple' },
};
const labelMetaFor=label=>({title:translate('common',`sound.${label}`),description:translate('common',`soundDescription.${label}`),...labelMeta[label]});
const $ = selectNode;
const appURLs=isAppPath(location.pathname);
let pendingEntry=appURLs?parseAppPath(location.pathname):null;
let appStarted=false;
const canonicalLink=document.querySelector('link[rel=canonical]');
let metadataPath=canonicalLink?.getAttribute('href')?.replace('https://easydryfire.com','');
async function openEntry(){const entry=pendingEntry;pendingEntry=null;return openAppEntry(entry??{view:'home'});}
async function applyRouteLocale(entry){if(typeof preferenceState==='undefined')return;const routeLocale=entry.locale??'en';if(preferenceState.language!==routeLocale){preferenceState.language=routeLocale;await setSetting('language',routeLocale);await loadLocale(routeLocale);await refreshLocalizedViews();}}
async function missingSequence(){await switchView('drills');setMessage(translate('common','runtimeMain.sequenceUnavailable'));}
async function openAppEntry(entry){
  await applyRouteLocale(entry);
  if(entry.view==='practiceGuide' && entry.guideId) return openPublicGuide(entry.guideId);
  if(entry.view==='gunSetup'){await loadProfilePages();return openGunSetup(activeGun);}
  if((!activeGun||activeGun.needsDetails) && ['practice','session'].includes(entry.view)){pendingEntry=entry;openGunSetup(activeGun);return;}
  if(entry.mode)return practiceController.open(entry.mode);
  if(entry.view==='session'){
    const owner=activeGun?.id;
    const id=entry.preset==='custom'?await getGunSetting('selectedDrill','',owner):entry.preset;
    if(owner!==activeGun?.id)return;
    const drill=getDrill(id,customDrills);
    if(!drill || entry.preset==='custom'&&DRILLS.some(row=>row.id===id))return missingSequence();
    return chooseDrill(id);
  }
  return switchView(entry.view);
}
async function openPublicGuide(guideId){
  const setup=setupForGuide(guideId);if(!setup)return missingSequence();
  const owner=activeGun?.id;
  let drill;
  if(setup.view==='session'){
    if(setup.preset==='custom' && (!activeGun||activeGun.needsDetails)){pendingEntry={view:'practiceGuide',guideId};openGunSetup(activeGun);return;}
    const id=setup.preset==='custom'?await getGunSetting('selectedDrill','',owner):setup.preset;
    if(owner!==activeGun?.id)return;
    drill=getDrill(id,customDrills);
    if(!drill || setup.preset==='custom'&&DRILLS.some(row=>row.id===id))return missingSequence();
  }
  return practiceGuideController.open(()=>({type:setup.view==='practice'?'practice':'sequence',mode:setup.mode,drill,
    gunId:activeGun?.id??'public-guide',routeKey:`public:${guideId}`,publicEntry:true}));
}
function navigateAppLink(event){
  const link=event.target?.closest?.('a[data-app-route]');
  if(!link||!appStarted||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target&&link.target!=='_self')return;
  // React owns the contextual guide click for live setup pages. Let that
  // handler preserve the current practice/session rather than opening the
  // public, context-free guide URL.
  if(link.matches('#practiceGuideLink, #sessionGuideLink')&&link.closest('#practiceView[data-react-practice], #sessionView[data-react-session-page]'))return;
  const url=new URL(link.href,location.href),entry=url.origin===location.origin?parseAppPath(url.pathname):null;
  if(!entry)return;
  event.preventDefault();
  if(profileLocked()||practiceController?.hasUnsavedResults()||sessionController?.hasUnsavedResults()){showError(new Error(translate('common','runtimeMain.navigationLocked')));return;}
  openAppEntry(entry).catch(showError);
}
const gunTypeImages = { Handguns: 'handgun', 'Rifles and Carbines': 'rifle', Shotguns: 'shotgun' };
function gunImagePath(type) { return `/gun-types/${gunTypeImages[type] || 'unknown'}.svg`; }
let examples = [];
let busy = false;
let activeView = 'home';
let liveSession = null;
let livePendingStart = false;
let liveToken = 0;
let eventQueue = Promise.resolve();
let sessionEventCount = 0;
let ignoredEventCount = 0;
let latestEventId = null;
let drillState = null;
let guns = [];
let activeGun = null;
let customDrills = [];

let customEditor = null;
let profileLoading = false;
const preferenceState=createPreferenceState();

let sessionController = null;
let practiceController = null;
let practiceGuideController = null;
let safetyGate = null;
let progressView = null;
let CAPABILITIES = BUILD_CAPABILITIES;
let previewTesting = null;
let screenNavigation = null;
let historyRenderToken = 0;
let homeRenderToken = 0;
let homePage, homePagePending, profilePages;
let settingsPage,settingsPagePromise;
let learnPage;
let learnPageModule,learnPagePending;
let soundCheckController,soundCheckPage,soundCheckPending;
let legacyHistoryRenderer;
let livePage,livePageModule,livePagePending;
let drillsPage,drillsPagePromise,legacyDrillsPending,customDrillCollectionSelected=false;
let historyPage, historyPagePending, historyOwner, historyRows=[], historySessions=[];
const preparePageModule=createModulePreparation(showError);
function preparePageWhenActive(name,load,mount){
  const mountWhenSafe=module=>{
    const form=name==='practice'?$('#practiceConfigForm'):null;
    const canMount=()=>activeView===name&&!profileLocked()&&!$('#safetyModal').open;
    if(!canMount())return;
    if(form?.contains(document.activeElement)){
      const afterSetupEdit=()=>{
        if(form.contains(document.activeElement))return;
        form.removeEventListener('focusout',afterSetupEdit);
        if(canMount())mount(module);
      };
      form.addEventListener('focusout',afterSetupEdit);
      return;
    }
    mount(module);
  };
  const prepared=preparePageModule(name,load);
  if(prepared){mountWhenSafe(prepared);return;}
  void load().then(mountWhenSafe).catch(showError);
}
let profileQuality;
const guideHandlers=new Map();
const historyHandlers=new Map();
function historyDisabled(id,disabled){if(historyPage)historyPage.update({disabled:{[id]:disabled}});else setNodeDisabled($('#'+id),disabled);}
function historyText(id,text){if(historyPage)historyPage.update({texts:{[id]:text}});else setNodeText($('#'+id),text);}
function bindHistory(id,handler){historyHandlers.set(id,handler);$('#'+id).addEventListener('click',event=>{if(!$('#historyView').hasAttribute('data-react-history'))handler(event);});}
function mountHistoryPage(module){
  if(historyPage||activeView!=='history'||historyOwner!==activeGun?.id||profileLocked()||$('#safetyModal').open)return;
  try{historyPage=module.mountHistoryPage($('#historyView'),{rows:historyRows,sessions:historySessions,stats:evaluateEvents(historyRows),gunId:historyOwner},{onBack:()=>goBack(),onAction:id=>historyHandlers.get(id)?.(),onOpen:record=>sessionController.openSavedRecord(record),onVerify:async(id,value,gunId)=>{try{await verifyEvent(id,value||null,gunId);await renderHistory();}catch(error){showError(error);}},onDeleteEvent:async(row,gunId)=>{try{await deleteEvent(row.id,gunId);await renderHistory();historyText('historyClearOutcome',translate('common','runtimeMain.historyEventDeleted'));}catch(error){showError(error);}},onDeleteSession:async(record,gunId)=>{try{await deleteSession(record.id,gunId);await renderHistory();historyText('sessionsClearOutcome',translate('common','runtimeMain.sessionDeleted'));}catch(error){showError(error);}},titleFor,drillTitleFor:id=>currentDrill(id)?.title,labels,actual:ACTUAL_CLASSES,predicted:PREDICTED_CLASSES});}
  catch(error){showError(error);}
}
const liveHandlers=new Map();
const settingsHandlers = new Map();
function liveText(id,text){if(livePage)livePage.update({texts:{[id]:text}});else setNodeText($('#'+id),text);}
function liveDisabled(id,disabled){if(livePage)livePage.update({disabled:{[id]:disabled}});else setNodeDisabled($('#'+id),disabled);}
function liveValue(id,value){if(livePage)livePage.update({selects:{[id]:value}});else $('#'+id).value=value;}
function liveHidden(id,hidden){if(livePage)livePage.update({hidden:{[id]:hidden}});else $('#'+id).classList.toggle('hidden',hidden);}
function liveClass(id,name,enabled){if(livePage)livePage.update({listening:enabled});else $('#'+id).classList.toggle(name,enabled);}
function liveLevel(width){if(livePage)livePage.setLevel(width);else $('#meterFill').style.width=width;}
function clearLiveTimeline(){if(livePage)livePage.update({timeline:[]});else $('#sessionTimeline').replaceChildren();}
function renderLiveOptions(selected=''){
 const options=[{value:'',title:translate('live-listen','mode.freeOption')},...[...DRILLS,...customDrills].map(drill=>({value:drill.id,title:drill.title}))];
 if(livePage){livePage.update({options,selects:{drillSelect:selected}});return;}
 const select=$('#drillSelect');select.replaceChildren(...options.map(option=>new Option(option.title,option.value)));select.value=selected;
}
function bindLive(id,type,handler){liveHandlers.set(id,handler);$('#'+id).addEventListener(type,event=>{if(!$('#recognizeView').hasAttribute('data-react-live-listen'))handler(event);});}
function bindSettings(id,type,handler){settingsHandlers.set(id,handler);$('#'+id).addEventListener(type,event=>{if(!$('#settingsView').hasAttribute('data-react-settings'))handler(event);});}
function settingsText(id,text){if(settingsPage)settingsPage.update({texts:{[id]:text}});else setNodeText($('#'+id),text);}
function settingsDisabled(id,disabled){if(settingsPage)settingsPage.update({disabled:{[id]:disabled}});else setNodeDisabled($('#'+id),disabled);}

let calibration = [];
let enabledSoundLabels = ['trigger'];
const triggerReady = () => getCounts().trigger >= MIN_EXAMPLES_PER_CLASS;
const practiceContext = () => ({ gun: activeGun, examples, calibration, sensitivity: $('#sensitivity').value, audioPreferences:preferenceState.audio,
  available: !busy && !profileLoading && !preferenceState.pending && !liveSession && !livePendingStart && !sessionController?.locked() });

const darkPreference = window.matchMedia?.('(prefers-color-scheme: dark)');
function applyAppearance() {
  const theme = preferenceState.theme === 'system' ? (darkPreference?.matches ? 'dark' : 'light') : preferenceState.theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4f6f8' : '#0b1116');
}
async function loadDevicePreferences() {
  const routeLocale=pendingEntry?.locale??'en';
  const [saved, vibration, measurementSystem,storedLanguage] = await Promise.all([getSetting('appearance', 'dark'), getSetting('vibrationFeedback', false),getSetting('measurementSystem','metric'),getSetting('language','en')]);
  await applyDevicePreferences({appearance:saved,vibrationFeedback:vibration,measurementSystem,language:routeLocale});
  if(storedLanguage!==routeLocale)await setSetting('language',routeLocale);
}
async function applyDevicePreferences({appearance:saved,vibrationFeedback:vibration,measurementSystem,language='en',refreshLocale=true,refreshShell=true}) {
  preferenceState.theme = ['dark', 'light', 'system'].includes(saved) ? saved : 'dark';
  preferenceState.measurementSystem=normalizeMeasurementSystem(measurementSystem);
  preferenceState.language=['en','de','nl'].includes(language)?language:'en';
  preferenceState.vibration = vibration === true;
  preferenceState.rejected = false;
  applyAppearance();
  if(refreshLocale){await loadLocale(preferenceState.language);if(refreshShell)await refreshAppShellLocale();}
  renderInstallStatus();renderDeviceCheck();renderSafetyDisclosure();
}
async function refreshAppShellLocale(){
 const [{localizeStaticSettings},{localizeAppShell,localizedShellCopy}]=await Promise.all([
  import('../apps/web/src/app/localizedSettings.ts'),
  import('../apps/web/src/app/localizedShell.ts'),
 ]);
 const locale=preferenceState.language;
 localizeAppShell(document,locale,localizedShellCopy(translate),(view,activeLocale)=>appPathFor({view,locale:activeLocale}));
 if(!settingsPage)localizeStaticSettings(document,translate,locale);
}
function renderPreferences() {
  previewTesting?.render();
  const view=preferencePresentation({capabilities:getAudioCapabilities(),audioPreferences:preferenceState.audio,processingReport:preferenceState.processing,appearance:preferenceState.theme,measurementSystem:preferenceState.measurementSystem,language:preferenceState.language,
    gunAvailable:!!activeGun && !activeGun.needsDetails,locked:profileLocked(),deviceLocked:busy || profileLoading || preferenceState.pending,
    vibrationFeedback:preferenceState.vibration,vibrationSupported:getVibrationCapability(),vibrationRejected:preferenceState.rejected});
  if(settingsPage){settingsPage.update({preferences:view});return;}
  for(const item of view.audio){
    const input=$('#'+item.inputId);if(input.checked!==item.checked)input.checked=item.checked;setNodeDisabled(input,item.disabled);setNodeText($('#'+item.statusId),item.status);
  }
  const appearanceInput=$('#appearance'),measurementInput=$('#measurementSystem'),languageInput=$('#language'),vibrationInput=$('#vibrationFeedback');
  if(appearanceInput.value!==view.appearance.value)appearanceInput.value=view.appearance.value;setNodeDisabled(appearanceInput,view.appearance.disabled);
  if(measurementInput.value!==view.measurementSystem.value)measurementInput.value=view.measurementSystem.value;setNodeDisabled(measurementInput,view.measurementSystem.disabled);
  if(languageInput){if(languageInput.value!==view.language.value)languageInput.value=view.language.value;setNodeDisabled(languageInput,view.language.disabled);}
  if(vibrationInput.checked!==view.vibration.checked)vibrationInput.checked=view.vibration.checked;setNodeDisabled(vibrationInput,view.vibration.disabled);
  setNodeText($('#vibrationStatus'),view.vibration.status);
}
function reportAudioProcessing(report) { preferenceState.processing = report; renderPreferences(); }
function reportVibration(result) { if (!result.supported || !result.accepted) { preferenceState.rejected = true; renderPreferences(); } }

const preferenceActions=createPreferenceActions(preferenceState,{read:id=>$('#'+id),locked:profileLocked,owner:ownerId,activeOwner:()=>activeGun?.id,saveDevice:setSetting,saveGun:setGunSetting,render:renderPreferences,refresh:()=>{renderLiveButton();renderClassCards();},applyTheme:applyAppearance,applyMeasurements:()=>soundCheckPage?.updateUnits(preferenceState.measurementSystem),applyLocale:async locale=>{await loadLocale(locale);await refreshLocalizedViews();if(screenNavigation)await screenNavigation.navigate(routeFor(activeView));},reload:loadDevicePreferences,error:showError,message:key=>setMessage(translate('settings',key))});

const gunLibraryCoordinator=createGunLibraryCoordinator({get guns(){return guns;},set guns(value){guns=value;},get gun(){return activeGun;},get capabilities(){return CAPABILITIES;},get loading(){return profileLoading;},set loading(value){profileLoading=value;},get events(){return eventQueue;},get session(){return sessionController;},get practice(){return practiceController;},get pendingEntry(){return pendingEntry;},get pages(){return profilePages;}},{getGuns,getExamples,getCustomDrills,deleteGun,setActiveGun,updateGun,createGun},{profileLocked,setMessage,switchView,loadProfilePages,showError,setBusy,loadActiveGun,setStatus,openEntry,renderGunControls,renderLiveButton,renderClassCards,gunImagePath,$,document,confirm:message=>confirm(message)});

function ownerId() {
  if (!activeGun || activeGun.needsDetails) throw Object.assign(new Error('Add gun details before training.'),{code:'GUN_REQUIRED'});
  return activeGun.id;
}
function profileLocked() { return busy || profileLoading || preferenceState.pending || !!liveSession || livePendingStart || !!sessionController?.locked() || !!sessionController?.hasUnsavedResults() || !!practiceController?.locked() || !!soundCheckController?.locked?.(); }
function currentDrill(id) { return getDrill(id, customDrills); }
/** One navigation/capture policy for native startup and owned React pages. */
function renderListeningReadiness(counts = getCounts()) {
  const gunAvailable = !!activeGun && !activeGun.needsDetails;
  const view = listeningReadiness({gunAvailable,count:counts.trigger,minimum:MIN_EXAMPLES_PER_CLASS,
    loading:profileLoading,busy,saving:preferenceState.pending,connecting:livePendingStart,
    unsaved:!!sessionController?.hasUnsavedResults() || !!practiceController?.hasUnsavedResults(),
    timed:!!sessionController?.locked() || !!practiceController?.locked()});
  const summary = $('#trainingSummary');
  const text = view.reason
    ? translate('live-listen',`capture.${view.reason}`,{minimum:MIN_EXAMPLES_PER_CLASS,count:counts.trigger})
    : translate('live-listen','capture.trainedSummary',{labels:labels.map(label => `${titleFor(label)}: ${counts[label]}`).join(' · ')});
  const disabled = {listenBtn:!liveSession && !!view.reason,singleShotBtn:!!liveSession || !!view.reason};
  if(livePage)livePage.update({texts:{trainingSummary:text},disabled});
  else { setNodeText(summary,text); for(const[id,value]of Object.entries(disabled))setNodeDisabled($('#'+id),value); }
  informationPages.setNavigationDisabled(view.entryDisabled);
  const context = {gunName:activeGun?.name || translate('common','runtimeMain.gunPlaceholder'),contextHidden:!gunAvailable};
  const training = translate('common','runtimeMain.triggerTrainingCount',{count:counts.trigger,target:RECOMMENDED_EXAMPLES_PER_CLASS});
  if(homePage)homePage.update({...context,training});
  else setNodeText($('#homeExamples'),training);
  if(learnPage)learnPage.update({...context,listenDisabled:view.entryDisabled});
  else setNodeDisabled($('#learnListenBtn'),view.entryDisabled);
}

function renderGunControls() {
  renderListeningReadiness();
  $('#gunSwitcherBtn').disabled = profileLocked();
  $('#gunSwitcherBtn').classList.toggle('hidden', !activeGun || activeGun.needsDetails);
  $('#gunSwitcherBtn').title = profileLocked() ? translate('common','runtimeMain.switchGunBlocked') : translate('common','runtimeMain.switchGun');
  const gunType=activeGun?.type?translate('guns',`type.${activeGun.type}`):'';
  const gunTypeLabel=gunType&&!gunType.startsWith('⟦')?gunType:activeGun?.type||translate('common','runtimeMain.gunDetailsPrompt');
  $('#gunSwitcherBtn').setAttribute('aria-label', activeGun?.name ? translate('common','runtimeMain.switchGunAria',{name:activeGun.name,type:gunTypeLabel}) : translate('common','runtimeMain.selectGun'));
  setNodeText($('#activeGunName'),activeGun?.name || translate('common','runtimeMain.gunNameFallback'));
  setNodeText($('#activeGunType'),gunTypeLabel);
  setNodeText($('#gunSwitcherBtn .gun-switcher-label'),translate('common','shellGun.active'));
  const switchAction=$('#gunSwitcherBtn .gun-switcher-action');
  const switchLabel=[...switchAction.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);
  if(switchLabel)switchLabel.textContent=translate('common','shellGun.switch')+' ';
  const gunImage = $('#activeGunImage'), imagePath = gunImagePath(activeGun?.type);
  if (gunImage.getAttribute('src') !== imagePath) gunImage.src = imagePath;
  settingsText('soundResetSummary',activeGun && !activeGun.needsDetails
    ? translate('common','runtimeMain.resetSamplesSummary',{samples:formatLocaleNumber(examples.length),calibration:formatLocaleNumber(calibration.length),gun:activeGun.name})
    : translate('common','runtimeMain.resetSamplesChooseGun'));
  settingsDisabled('resetLibraryBtn',profileLocked());
  if (!gunLibraryCoordinator.syncLocked()) {
    $('#addGunBtn').disabled = profileLocked() || guns.length >= CAPABILITIES.gunCreationLimit;
    $('#addGunBtn').classList.toggle('hidden', CAPABILITIES.edition === 'public' && guns.length >= CAPABILITIES.gunCreationLimit);
  }
  for (const id of ['clearHistoryBtn', 'clearSessionsBtn']) historyDisabled(id,profileLocked() || !activeGun || activeGun.needsDetails);
  historyPage?.update({disabled:{historyRecordActions:profileLocked() || !activeGun || activeGun.needsDetails}});
  const gunContextName=activeGun?.name || translate('common','runtimeMain.selectGun');
  document.querySelectorAll((homePage ? '.view:not(#homeView)' : '.view')+(settingsPage ? ':not(#settingsView)' : '')+(learnPage ? ':not(#learnView)' : '')+(livePage ? ':not(#recognizeView)' : '')+(drillsPage ? ':not(#drillsView)' : '')+(historyPage ? ':not(#historyView)' : '')+(practiceController?.hasPage() ? ':not(#practiceView)' : '')+(sessionController?.hasPage() ? ':not(#sessionView)' : '')+' .gun-context-name').forEach(span => { setNodeText(span,gunContextName); });
  document.querySelectorAll((homePage ? '.view:not(#homeView)' : '.view')+(settingsPage ? ':not(#settingsView)' : '')+(learnPage ? ':not(#learnView)' : '')+(historyPage ? ':not(#historyView)' : '')+(practiceController?.hasPage() ? ':not(#practiceView)' : '')+(sessionController?.hasPage() ? ':not(#sessionView)' : '')+' .gun-context').forEach(row => { row.classList.toggle('hidden', !activeGun || activeGun.needsDetails); });
  sessionController?.updateContext({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  practiceController?.updateContext({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  settingsPage?.update({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  learnPage?.update({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  livePage?.update({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  historyPage?.update({gunName:gunContextName,contextHidden:!activeGun || !!activeGun.needsDetails});
  if (!activeGun || activeGun.needsDetails) {settingsDisabled('resetModelBtn',true);liveDisabled('verifyLatestBtn',true);historyDisabled('clearHistoryBtn',true);}
  settingsDisabled('exportBtn',profileLocked());
  settingsDisabled('importBtn',profileLocked());
  liveDisabled("verifyLatestBtn",!latestEventId || profileLocked());
}

/** Hidden timing forms acquire their controllers only after a gun exists.
 * Keep immediate onboarding/restore controls and create each owner once. */
function initializeTimedControllers() {
  practiceController ||=  createPracticeController({ getContext: practiceContext, titleFor, ensureSafe, onNavigate: switchView, onBack: () => goBack('drills'),
    onError: showError, onStatus: setStatus, onCatalogLock:locked=>{if(!drillsPage)return false;drillsPage.update({practiceDisabled:locked});return true;}, onChange: () => renderLiveButton(false), onProcessing: reportAudioProcessing,
    vibrationEnabled: () => preferenceState.vibration && !preferenceState.rejected, onVibration: reportVibration });
  sessionController ||=  createSessionController({
    getContext: practiceContext,
    titleFor, ensureSafe, onNavigate: switchView, onBack: () => goBack('drills'), onError: showError, onStatus: setStatus,
    onChange: () => renderLiveButton(), onDeleteSaved:async record=>{await deleteSession(record.id,ownerId());await renderHistory();historyText('sessionsClearOutcome',translate('common','runtimeMain.sessionDeleted'));},
    onProcessing: reportAudioProcessing, vibrationEnabled: () => preferenceState.vibration && !preferenceState.rejected,
    onVibration: reportVibration,
    onPracticeRecord: record => practiceController.showRecord(record),
  });
}

async function loadActiveGun(overview) {
  historyRenderToken += 1;
  homeRenderToken += 1;
  gunLibraryCoordinator.invalidate();
  sessionController?.reset();
  practiceController?.reset();
  // The selected gun, library and device preferences come from one read-only transaction.
  const library = overview ?? await getLibraryOverview();
  activeGun = library.activeGun; guns = library.guns;
  const pathLocale=appURLs?(parseAppPath(location.pathname)?.locale??'en'):library.devicePreferences.language??'en';
  await applyDevicePreferences({...library.devicePreferences,language:pathLocale,refreshLocale:currentLocale()!==pathLocale||!Object.keys(currentCatalog()).length,refreshShell:pathLocale!=='en'});
  const id = activeGun?.id;
  if (id) initializeTimedControllers();
  examples = id ? await getExamples(id) : [];
  customDrills = id ? await getCustomDrills(id) : [];
  const legacy = id ? await getOutdatedExampleCount(id) : 0;
  renderModelNotice(translate('common','runtimeMain.outdatedSamples',{count:formatLocaleNumber(legacy)}),legacy===0);
  const preferences=id?startGunPreferenceReads(id,getGunSetting,getCalibrationExamples):null;
  $('#maxResults').value = id ? normalizeMaxResults(await preferences[0]()) : 50;
  liveValue("sensitivity",id ? await preferences[1]() : 'normal');
  if (!$('#sensitivity').value) liveValue("sensitivity",'normal');
  const savedDrill = id ? await preferences[2]() : '';
  // Preserve validation/error consumption order for prefetched reads; selection lives in the session controller.
  currentDrill(savedDrill);
  preferenceState.audio = normalizeAudioPreferences(id ? await preferences[3]() : {});
  calibration = id ? await preferences[4]() : [];
  const storedLabels = id ? await preferences[5]() : null;
  enabledSoundLabels = storedLabels ? normalizeEnabledLabels(storedLabels) : initialEnabledLabels(examples);
  preferenceState.processing = null;
  renderLiveOptions(); // Free listening and the saved timed preset have separate state.
  latestEventId = null;
  liveHidden("predictionCard",true);
  liveHidden("predictionEmpty",false);
  clearLiveTimeline();
  liveText("eventCounter",'0 detected · 0 discarded');
  sessionEventCount = 0;
  ignoredEventCount = 0;
  historyText('historyClearOutcome','');
  historyText('sessionsClearOutcome','');
  customEditor?.reset();
  selectDrillCollection(false);
  renderGunControls();
  renderClassCards();
  renderDrillCatalog();
  renderCustomCatalog();
  resetDrill();
  renderPreferences();
  await renderHome();
}

function openGunSetup(gun = null) { return gunLibraryCoordinator.open(gun); }

async function loadProfilePages() { return profilePages ||= await import('../apps/web/src/app/profilePages/index.ts'); }

function renderGunLibrary() { return gunLibraryCoordinator.render(); }



function submitGun(event) { return gunLibraryCoordinator.submit(event); }

function renderLegacyDrills(){
 if(activeView!=='drills'||drillsPage)return;
 updateSequenceDescription();
 legacyDrillsPending||=Promise.all([import('./optional/renderLegacyDrillCollection.js'),import('./optional/renderLegacyCustomCatalog.js')]).then(([collection,catalog])=>{
  if(activeView!=='drills'||drillsPage)return;
  renderLegacyPracticeCatalog();
  const limited=!CAPABILITIES.customDrillCreation&&!customDrills.length;
  collection.renderLegacyDrillCollection(document,{custom:customDrillCollectionSelected,limited,creation:CAPABILITIES.customDrillCreation});
  catalog.renderLegacyCustomCatalog(document,customDrills,{drillCard,titleFor,onChoose:chooseDrill,onEdit:drill=>customEditor.open(drill)});
 }).catch(showError).finally(()=>{legacyDrillsPending=null;});
}
function updateSequenceDescription(){
 const node=$('#sequenceDescription');
 if(!node||drillsPage)return;
 node.textContent=translate('drills',CAPABILITIES.advancedGraphs?'sequenceGroup.descriptionFull':'sequenceGroup.description');
}
function renderLegacyPracticeCatalog(){
 updateLegacyPracticeCatalog(document,{practiceModes:PRACTICE_MODE_IDS,translate});
}
function selectDrillCollection(custom,closeEditor=true){
 if(custom&&!CAPABILITIES.customDrillCreation&&!customDrills.length)custom=false;
 customDrillCollectionSelected=custom;
 const limited=!CAPABILITIES.customDrillCreation&&!customDrills.length;
 if(drillsPage)drillsPage.update({collectionHidden:limited,customTabHidden:limited,customSelected:custom,createHidden:!custom||!CAPABILITIES.customDrillCreation});
 else renderLegacyDrills();
 if(closeEditor)$('#customDrillForm').classList.add('hidden');
}
function drillCards(){return{
 builtIns:SEQUENCE_DRILLS.map(drill=>({drill,titleFor,onChoose:()=>chooseDrill(drill.id)})),
 customs:customDrills.map(drill=>({drill,titleFor,onChoose:()=>chooseDrill(drill.id),onEdit:()=>customEditor.open(drill)})),emptyCustom:!customDrills.length,
};}
function loadSettingsPageModule(){return settingsPagePromise||=afterPaint(()=>import('../apps/web/src/app/settingsPage.tsx'));}
function mountSettingsPage(module){
  if(settingsPage||activeView!=='settings'||profileLocked()||$('#safetyModal').open||!activeGun||activeGun.needsDetails)return;
  try{settingsPage=module.mountSettingsPage($('#settingsView'),{onBack:()=>goBack(),onAction:id=>settingsHandlers.get(id)?.(),onPreference:id=>settingsHandlers.get(id)?.()});}
  catch(error){showError(error);return;}
  renderPreferences();
}
function loadDrillsPageModule(){return drillsPagePromise||=afterPaint(()=>{renderLegacyDrills();return import('../apps/web/src/app/drillsPage.tsx');});}
function mountDrillsPage(module){
  if(drillsPage||activeView!=='drills'||profileLocked()||$('#safetyModal').open)return;
  const limited=!CAPABILITIES.customDrillCreation&&!customDrills.length;
  try{drillsPage=module.mountDrillsPage($('#drillsView'),{...drillCards(),sequenceFull:CAPABILITIES.advancedGraphs,collectionHidden:limited,customTabHidden:limited,customSelected:customDrillCollectionSelected,createHidden:!customDrillCollectionSelected||!CAPABILITIES.customDrillCreation,onBack:()=>goBack(),onCollection:selectDrillCollection,onCreate:()=>customEditor.open()},id=>{if(!practiceController.locked())practiceController.open(id).catch(showError);});}
  catch(error){showError(error);return;}
  try{customEditor.connectView(module.mountCustomDrillFields);}catch(error){showError(error);}
}
async function chooseDrill(id) {
  if (profileLocked() || !activeGun || activeGun.needsDetails) return;
  const drill = currentDrill(id);
  if (!drill) return;
  preferenceState.pending = true;
  renderLiveButton(); renderClassCards();
  try {
    await setGunSetting('selectedDrill', id, activeGun.id);
  } catch (error) { showError(error); return; }
  finally { preferenceState.pending = false; renderLiveButton(); renderClassCards(); }
  await sessionController.open(drill).catch(showError);
}
function renderCustomCatalog() {
  if(drillsPage){const view=drillCards();drillsPage.update({customs:view.customs,emptyCustom:view.emptyCustom});selectDrillCollection(customDrillCollectionSelected,false);return;}
  renderLegacyDrills();
}
async function saveEditedCustomDrill(drill, gunId) {
  await saveCustomDrill(drill, gunId);
  customDrills = await getCustomDrills(gunId);
  const selected = $('#drillSelect').value;
  renderLiveOptions(selected);
  renderCustomCatalog(); resetDrill();
}

function titleFor(label) { return labelMeta[label] ? translate('common',`sound.${label}`) : translate('common','sound.unknown'); }
let localizedAudioStatusPromise;
const localizedAudioStatus=()=>localizedAudioStatusPromise??=import('./localizedAudioStatus.js');
function setStatus(text) { void localizedAudioStatus().then(module=>informationPages.setStatus(module.translateAudioStatus(text))).catch(()=>informationPages.setStatus(text)); }
function setMessage(text = '') {
  $('#appMessage').textContent = text;
  $('#appMessage').classList.toggle('hidden', !text);
}
function renderDeviceCheck(){const secure=window.isSecureContext,microphone=!!navigator.mediaDevices?.getUserMedia;settingsText('deviceCheck',`${translate('common',secure?'runtimeMain.secureConnection':'runtimeMain.insecureConnection')} · ${translate('common',microphone?'runtimeMain.microphoneApiAvailable':'runtimeMain.microphoneApiUnavailable')} · ${translate('common','runtimeMain.localStorageOnly')}`);}
function renderInstallStatus(){const standalone=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;settingsText('installStatus',translate('common',standalone?'runtimeMain.installStatusInstalled':'runtimeMain.installStatusNotInstalled'));}
function renderSettingsOutcome(){const outcome=$('#soundResetOutcome');if(outcome?.textContent?.trim()&&activeGun&&!activeGun.needsDetails)settingsText('soundResetOutcome',translate('common','runtimeMain.soundResetOutcome',{gun:activeGun.name}));}
function renderSafetySummary(){$('#safetySummaryState').textContent=$('#safetyAck').checked?translate('common','shellSafety.confirmed'):translate('common','shellSafety.required');}
function renderSafetyDisclosure(){
  const summary=$('.safety-disclosure summary'),summaryLabel=summary?.childNodes[0];
  if(summaryLabel?.nodeType===Node.TEXT_NODE)summaryLabel.textContent=translate('common','shellSafety.summary')+' ';
  setNodeText($('#safety-title'),translate('common','shellSafety.heading'));
  setNodeText($('.safety-card p'),translate('common','shellSafety.instructions'));
  const acknowledgement=$('#safetyAck').closest('label');
  const acknowledgementText=[...acknowledgement.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);
  if(acknowledgementText)acknowledgementText.textContent=' '+translate('common','shellSafety.disclosureAcknowledgement');
  renderSafetySummary();
}
async function refreshLocalizedViews(){
  await refreshAppShellLocale();
  gunLibraryCoordinator.refreshSetup();
  renderGunControls();renderPreferences();renderInstallStatus();renderDeviceCheck();renderSettingsOutcome();renderSafetyDisclosure();
  renderClassCards();renderDrillCatalog();renderCustomCatalog();renderLiveButton();renderDrill();updateSequenceDescription();
  await Promise.all([practiceController?.refresh(),sessionController?.refresh()]);practiceGuideController?.refreshLocale();soundCheckController?.updateLocale?.();
  if(activeView==='home')renderHome().catch(showError);
  if(activeView==='history')await renderHistory();
}
function ensureSafe(action) { return safetyGate.ensure(action); }
function setBusy(next) {
  busy = next;
  settingsDisabled('resetModelBtn',next);
  historyDisabled('clearHistoryBtn',next);
  renderLearningLocks();
  renderGunControls();
  renderPreferences();
}
function getCounts() { return trainingCounts(examples); }

function renderModelNotice(notice,noticeHidden){if(learnPage)learnPage.update({notice,noticeHidden});else{$('#modelNotice').textContent=notice;$('#modelNotice').classList.toggle('hidden',noticeHidden);}}
function learningProps(){
  const counts=getCounts();
  const calibrationMessages=createCalibrationCatalogMessages();
  const soundMessages={sampleProgress:(count,maximum,summary)=>translate('learn','soundCard.progress',{count:formatLocaleNumber(count),maximum:formatLocaleNumber(maximum),summary}),imageAlt:sound=>translate('learn','soundCard.imageAlt',{sound}),record:sound=>translate('learn','soundCard.record',{sound}),train:translate('learn','soundCard.train'),sampleLimit:translate('learn','soundCard.sampleLimit'),replace:sound=>translate('learn','soundCard.replace',{sound}),reset:sound=>translate('learn','soundCard.reset',{sound}),recognize:sound=>translate('learn','soundCard.recognize',{sound}),recognizeLabel:translate('learn','soundCard.recognizeLabel'),primary:translate('learn','soundCard.primary'),optional:translate('learn','soundCard.optional'),limitReached:translate('learn','soundCard.limitReached'),recommendedReached:translate('learn','soundCard.recommendedReached'),ready:translate('learn','soundCard.ready'),minimumRemaining:count=>translate('learn','soundCard.minimumRemaining',{count:formatLocaleNumber(count)}),replaceLabel:translate('learn','soundCard.replaceLabel'),resetLabel:translate('learn','soundCard.resetLabel')};
  return{locked:profileLocked(),triggerQuality:profileQuality?.assessTriggerProfile(examples),onSoundCheck:()=>{if(triggerReady())switchView('soundCheck');else setMessage(translate('common','runtimeMain.learnTriggerFirst',{count:MIN_EXAMPLES_PER_CLASS}));},cards:['trigger',...labels.filter(label=>label!=='trigger')].map(label=>({
    label,meta:labelMetaFor(label),messages:soundMessages,count:counts[label],maxExamples:MAX_EXAMPLES_PER_CLASS,minExamples:MIN_EXAMPLES_PER_CLASS,recommendedExamples:RECOMMENDED_EXAMPLES_PER_CLASS,locked:profileLocked(),
    onRecord:()=>recordExample(label),onReplace:()=>replaceSoundProfile(label),onReset:()=>resetSoundProfile(label),optional:label!=='trigger',enabled:enabledSoundLabels.includes(label),onToggle:enabled=>toggleOptionalSound(label,enabled),
  })),calibrationProps:{counts:Object.fromEntries(['reset','noise','cue'].map(kind=>[kind,calibration.filter(row=>row.kind===kind).length])),maximum:MAX_EXAMPLES_PER_CLASS,locked:profileLocked(),messages:calibrationMessages,
    onRecord:kind=>{if(!profileLocked())recordCalibration(kind);},onReset:kind=>resetCalibration(kind,calibrationMessages.categories[kind].title),
  }};
}
function renderLearningLocks() {
  const counts = getCounts(), locked = profileLocked() || !activeGun || activeGun.needsDetails;
  if(learnPage){learnPage.update({locked});return;}
  document.querySelectorAll('.class-card[data-sound-label]').forEach(card => {
    const count = counts[card.getAttribute('data-sound-label')] || 0;
    card.querySelector('.record-example').disabled = locked || count >= MAX_EXAMPLES_PER_CLASS;
    card.querySelector('.replace-class').disabled = locked || !count;
    card.querySelector('.reset-class').disabled = locked || !count;
  });
}

function renderClassCards() {
  const counts = getCounts();
  if (activeView === 'learn' && learnPage) learnPage.update(learningProps());
  else if (activeView === 'learn') {
    const host = $('#classCards');
    host.replaceChildren();
    const optionalHost = $('#optionalClassCards');
    optionalHost.replaceChildren();
    for (const label of ['trigger', ...labels.filter(label => label !== 'trigger')]) {
      const count = counts[label];
      (label === 'trigger' ? host : optionalHost).append(soundCard({
        label, meta: labelMetaFor(label), count,
        maxExamples: MAX_EXAMPLES_PER_CLASS,
        minExamples: MIN_EXAMPLES_PER_CLASS,
        recommendedExamples: RECOMMENDED_EXAMPLES_PER_CLASS,
        locked: profileLocked(),messages:{sampleProgress:(amount,maximum,summary)=>translate('learn','soundCard.progress',{count:formatLocaleNumber(amount),maximum:formatLocaleNumber(maximum),summary}),imageAlt:sound=>translate('learn','soundCard.imageAlt',{sound}),record:sound=>translate('learn','soundCard.record',{sound}),train:translate('learn','soundCard.train'),sampleLimit:translate('learn','soundCard.sampleLimit'),replace:sound=>translate('learn','soundCard.replace',{sound}),reset:sound=>translate('learn','soundCard.reset',{sound}),recognize:sound=>translate('learn','soundCard.recognize',{sound}),recognizeLabel:translate('learn','soundCard.recognizeLabel'),primary:translate('learn','soundCard.primary'),optional:translate('learn','soundCard.optional'),limitReached:translate('learn','soundCard.limitReached'),recommendedReached:translate('learn','soundCard.recommendedReached'),ready:translate('learn','soundCard.ready'),minimumRemaining:amount=>translate('learn','soundCard.minimumRemaining',{count:formatLocaleNumber(amount)}),replaceLabel:translate('learn','soundCard.replaceLabel'),resetLabel:translate('learn','soundCard.resetLabel')},
        onRecord: () => recordExample(label), onReplace:()=>replaceSoundProfile(label),
        onReset: () => resetSoundProfile(label), optional: label !== 'trigger', enabled: enabledSoundLabels.includes(label),
        onToggle: enabled => toggleOptionalSound(label, enabled)
      }));
    }
    profileQuality?.renderTriggerProfile(examples,document,(key,parameters)=>translate('learn',key,parameters));
    renderCalibrationCards();
  }
  renderListeningReadiness(counts);
}

async function toggleOptionalSound(label, enabled) {
  if (profileLocked() || label === 'trigger') return;
  preferenceState.pending = true;
  const previous = enabledSoundLabels;
  try {
    enabledSoundLabels = normalizeEnabledLabels(enabled ? [...new Set([...enabledSoundLabels, label])] : enabledSoundLabels.filter(item => item !== label));
    renderLiveButton(); renderClassCards();
    await setGunSetting('enabledSoundLabels', enabledSoundLabels, ownerId());
  } catch (error) { enabledSoundLabels = previous; showError(error); }
  finally { preferenceState.pending = false; renderLiveButton(); renderClassCards(); }
}
function renderCalibrationCards() {
  if(learnPage){learnPage.update({calibrationProps:learningProps().calibrationProps});return;}
  const host=$('#calibrationCards');materializeStaticCatalog(host);
  const messages=createCalibrationCatalogMessages();
  for (const card of host.children) {
    const record = card.querySelector('[data-calibration-kind]');
    const kind=record.dataset.calibrationKind;
    const count = calibration.filter(row => row.kind === record.dataset.calibrationKind).length;
    const text = card.querySelector('p');
    card.querySelector('h3').textContent=messages.categories[kind].title;
    text.dataset.description=messages.categories[kind].description;
    text.textContent=calibrationProgressMessage(kind, count, MAX_EXAMPLES_PER_CLASS);
    record.textContent=messages.train;
    card.querySelector('.secondary').textContent=messages.reset;
    record.disabled = profileLocked() || count >= MAX_EXAMPLES_PER_CLASS;
    card.querySelector('.secondary').disabled = profileLocked() || !count;
  }
}
function bindCalibrationActions() {
  $('#calibrationCards').addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || profileLocked()) return;
    const card = button.closest('.calibration-card');
    const kind = card.querySelector('[data-calibration-kind]').dataset.calibrationKind;
    if (button.dataset.calibrationKind) { recordCalibration(kind); return; }
    const title = card.querySelector('h3').textContent;
    await resetCalibration(kind,title);
  });
}
async function resetCalibration(kind,title){
  if(profileLocked() || !confirm(translate('common','runtimeMain.removeCalibration',{title})))return;
  setBusy(true);
  try{await clearCalibrationExamples(kind,ownerId());calibration=await getCalibrationExamples(ownerId());}
  catch(error){showError(error);}finally{setBusy(false);renderClassCards();}
}
async function recordCalibration(kind) {
  const gunId = ownerId();
  await capture(async () => {
    const sample=await recordProfileFeature();
    await addCalibrationExample(kind,sample.features,gunId,{spectralFeatures:sample.spectralFeatures}); calibration = await getCalibrationExamples(gunId);
    setStatus(translate('common','runtimeMain.calibrationSaved')); renderClassCards();
  });
}

async function resetSoundProfile(label) {
  if (profileLocked() || !labels.includes(label)) return;
  if (!confirm(translate('common','runtimeMain.resetSoundProfile',{sound:titleFor(label)}))) return;
  setBusy(true);
  try {
    const gunId = ownerId();
    await clearExamplesForLabel(label, gunId);
    examples = await getExamples(gunId);
    setStatus(translate('common','runtimeMain.soundProfileReset',{sound:titleFor(label)}));
    setMessage(translate('common','runtimeMain.soundExamplesRemoved',{sound:titleFor(label),gun:activeGun.name}));
  } catch(error) {showError(error);}
  finally {setBusy(false);renderClassCards();}
}

async function replaceSoundProfile(label){
  const module=await import('./optional/profileCapture.js');
  return module.replaceSoundProfile(label,profileLocked(),labels,confirm,titleFor,ownerId,capture,recordProfileFeature,replaceExamplesForLabel,getExamples,value=>{examples=value;},setStatus,setMessage);
}

function renderDrillCatalog() {
  if(drillsPage){drillsPage.update({builtIns:drillCards().builtIns});return;}
  renderLegacyPracticeCatalog();
  const host = $('#drillCatalog');
  host.replaceChildren();
  const titleKeys={'rack-trigger':'rack','mag-trigger':'magazine','draw-mag-trigger':'drawMagazine'};
  for (const item of SEQUENCE_DRILLS) {
    const titleKey=titleKeys[item.id];
    const drill=titleKey?{...item,title:translate('drills',`cards.builtInTitles.${titleKey}`)}:item;
    host.append(drillCard({
      drill, titleFor,
      description:translate('drills','cards.sequence',{count:formatLocaleNumber(item.steps.length)}),startLabel:translate('drills','cards.start'),
      onChoose: () => chooseDrill(item.id)
    }));
  }
}

function routeFor(name) { const route={ view: name, preset:name==='session'?sessionController?.selectionId?.():undefined, guideId:name==='practiceGuide'?practiceGuideController?.current()?.id:undefined, mode:name==='practice'?practiceController?.practiceMode?.():undefined, gunId: activeGun?.id || null,
  context: name === 'practiceGuide' ? practiceGuideController?.current()?.contextKey : name === 'practice' ? practiceController?.routeKey() : name === 'session' ? sessionController?.routeKey() : null };const locale=typeof preferenceState!=='undefined'?preferenceState.language:'en';if(locale!=='en')route.locale=locale;return route; }
function resolveRoute(route) {
  const resolved=resolveRouteView(route,[activeGun,practiceController,sessionController,practiceGuideController]);
  const locale=route.locale??'en';
  if(typeof preferenceState!=='undefined'&&locale!==preferenceState.language){return loadLocale(locale).then(()=>{preferenceState.language=locale;return setSetting('language',locale);}).then(async()=>{await refreshLocalizedViews();return routeFor(resolved);});}
  return routeFor(resolved);
}
function switchView(name) { return screenNavigation ? screenNavigation.navigate(routeFor(name)) : displayView(name); }
function goBack(fallback = 'home') { return screenNavigation ? screenNavigation.back(routeFor(fallback)) : switchView(fallback); }
function displayView(name) {
  if (busy || profileLoading || !PAGE_IDS.includes(name)) return;
  if(name==='practice')practiceController?.restoreSetupDraft();
  if (name !== 'practice' && practiceController?.hasUnsavedResults()) {
    showError(Object.assign(new Error('Practice results are not saved. Keep this review open and retry.'), {code:'PRACTICE_RESULTS_UNSAVED'}));
    return;
  }
  if ((!activeGun || activeGun.needsDetails) && !['gunSetup','guns','settings','about','contact'].includes(name) && !(name==='practiceGuide'&&practiceGuideController?.current()?.publicEntry)) { openGunSetup(activeGun); setMessage(translate('common','runtimeMain.setupGunToContinue')); return; }
  if (name === 'recognize') { liveValue("drillSelect",''); resetDrill(); }
  const initialDisplay = document.body.dataset.view === 'loading';
  // Scroll APIs flush layout. Reset the already-painted old screen before any
  // view/style writes; a new document already starts at the top. Flushing after
  // changing data-view temporarily laid out the outgoing Home screen on startup.
  if (!initialDisplay) window.scrollTo({top:0,behavior:'instant'});
  informationPages.show(name);
  if(name==='home' && document.body.dataset.view!=='loading' && !homePage && !homePagePending){
    homePagePending=loadProfilePages().then(module=>{if(!profileLocked() && !$('#safetyModal').open)homePage=module.mountHomePage($('#homeView'),view=>switchView(view));}).catch(showError).finally(()=>{homePagePending=null;});
  }
  if(name==='practice'||name==='session')void practiceGuideController.prepare().catch(()=>{});
  const previousView=activeView;
  if(previousView==='soundCheck'&&name!=='soundCheck'&&soundCheckController){soundCheckController.dispose();soundCheckController=null;}
  activeView=name;
  if(appURLs && location.pathname!==metadataPath){const identity=parseAppPath(location.pathname)??routeFor(name);document.title=appTitleFor(identity,(namespace,key)=>translate(namespace,key));if(canonicalLink)canonicalLink.href='https://easydryfire.com'+location.pathname;document.querySelector('meta[name=robots]')?.setAttribute('content',isIndexableAppPath(location.pathname)?'index, follow':'noindex, nofollow');metadataPath=location.pathname;}
  document.body.dataset.view = name;
  if(previousView!==name) document.getElementById(previousView+'View').classList.add('hidden');
  document.getElementById(name+'View').classList.toggle('hidden',false);
  setMessage();
  if(name==='practiceGuide'){
    preparePageWhenActive('practiceGuide',()=>import('../apps/web/src/app/guideContents.tsx'),module=>{try{practiceGuideController.connectView(module.mountGuideContents);practiceGuideController.connectPage(module.mountGuidePage);}catch(error){showError(error);}});
  }
  if(name==='session'){
    preparePageWhenActive('session',()=>import('../apps/web/src/app/sequenceContents.tsx'),module=>{try{sessionController.connectView(module.mountSequenceContents);sessionController.connectPage(module.mountSequencePage,guideHandlers.get('sessionGuideLink'));}catch(error){showError(error);}});
  }
  if(name==='practice'){
    // Mount/update the retained page before restoring the draft. A delayed
    // first mount can otherwise paint its initial setup after the restore.
    preparePageWhenActive('practice',()=>import('../apps/web/src/app/practiceContents.tsx'),module=>{try{practiceController.connectView(module.mountPracticeContents);practiceController.connectPage(module.mountPracticePage,guideHandlers.get('practiceGuideLink'));practiceController.restoreSetupDraft();}catch(error){showError(error);}});
  }
  if(name==='drills'){
    $('#practiceCatalog').firstElementChild.tagName==='TEMPLATE'&&practiceController.renderCatalog();
    const drillsModule=preparePageModule('drills',loadDrillsPageModule);
    if(drillsModule)mountDrillsPage(drillsModule);
    else if(drillsPagePromise)void drillsPagePromise.then(mountDrillsPage).catch(showError);
  }
  if(name==='recognize'){
    // Startup no longer downloads the optional Live Listen renderers on Home.
    // Refresh the lightweight first-entry page before its React enhancement.
    renderListeningReadiness();
    renderLiveButton();
    renderDrill();
    const connectLivePage=()=>{
      if(livePage||!livePageModule||activeView!=='recognize'||profileLocked()||$('#safetyModal').open)return;
      try{livePage=livePageModule.mountLiveListenPage($('#recognizeView'),{onBack:()=>goBack(),onAction:id=>liveHandlers.get(id)?.(),onChange:id=>liveHandlers.get(id)?.()});}catch(error){showError(error);}
    };
    if(livePageModule)connectLivePage();
    else if(!livePagePending)livePagePending=import('../apps/web/src/app/liveListenPage.tsx').then(module=>{livePageModule=module;connectLivePage();}).catch(showError).finally(()=>{livePagePending=null;});
  }
  if(name==='learn'){
    import('./profileQuality.js').then(module=>{profileQuality=module;renderClassCards();}).catch(showError);
    const connectLearnPage=module=>{if(learnPage||activeView!=='learn'||profileLocked()||$('#safetyModal').open)return;try{learnPage=module.mountLearnPage($('#learnView'),{...learningProps(),onBack:()=>goBack(),onTestLearnedSounds:()=>switchView('recognize')});}catch(error){showError(error);}};
    if(learnPageModule)connectLearnPage(learnPageModule);
    else if(!learnPagePending)learnPagePending=afterPaint(()=>import('../apps/web/src/app/learnPage.tsx')).then(module=>{learnPageModule=module;connectLearnPage(module);}).catch(showError).finally(()=>{learnPagePending=null;});
    renderClassCards();
  }
  if(name==='soundCheck'){
    if(!triggerReady()){switchView('learn');setMessage(translate('common','runtimeMain.learnTriggerFirst',{count:MIN_EXAMPLES_PER_CLASS}));return;}
    if(!soundCheckController&&!soundCheckPending&&!profileLocked())soundCheckPending=Promise.all([import('../apps/web/src/app/soundCheckPage.tsx'),import('./soundCheckController.js')]).then(([pageModule,module])=>{if(activeView!=='soundCheck'||profileLocked()||soundCheckController)return;soundCheckPage ||= pageModule.mountSoundCheckPage($('#soundCheckView'),activeGun?.name,preferenceState.measurementSystem);soundCheckController=module.createSoundCheckController({doc:document,startContinuousListening,examples,calibration,enabledLabels:enabledSoundLabels,audioPreferences:preferenceState.audio,onError:showError,startGuard:action=>ensureSafe(action)});}).catch(showError).finally(()=>{soundCheckPending=null;});
  }
  if(name==='history'){
    const historyModule=preparePageModule('history',()=>import('../apps/web/src/app/historyPage.tsx'));
    if(historyModule)mountHistoryPage(historyModule);
    if(historyPage && !profileLocked() && !$('#safetyModal').open){try{progressView?.prepare();}catch(error){showError(error);}}
    renderHistory().catch(showError);
  }
  // loadActiveGun already rendered this first snapshot; later visits refresh it.
  if(name==='home' && !initialDisplay)renderHome().catch(showError);
  if(name==='guns')renderGunLibrary().catch(showError);
  if(name==='settings'){
    // Restore/help already work natively before onboarding; prepare React after a valid gun exists.
    const settingsModule=activeGun && !activeGun.needsDetails && preparePageModule('settings',loadSettingsPageModule);
    if(settingsModule)mountSettingsPage(settingsModule);
    else if(settingsPagePromise)void settingsPagePromise.then(mountSettingsPage).catch(showError);
    renderPreferences();
  }
}

function renderDistances(distances){
 if(!livePage&&activeView!=='recognize')return;
 void import('./optional/renderLegacyDistances.js').then(({renderLegacyDistances})=>{const rows=renderLegacyDistances(document,labels,distances,titleFor,!livePage,translate('live-listen','result.notLearned'));if(livePage)livePage.update({distances:rows});}).catch(showError);
}
function renderDrill(){
 if(!livePage&&activeView!=='recognize')return;
 const drill=currentDrill($('#drillSelect').value),state=drillState;
 void import('./optional/renderLegacyLiveDrill.js').then(({renderLegacyLiveDrill})=>{const message=(key,parameters={})=>translate('live-listen',key,Object.fromEntries(Object.entries(parameters).map(([name,value])=>[name,['count','current','total'].includes(name)?formatLocaleNumber(Number(value)):value])));const view=renderLegacyLiveDrill(document,drill,state,titleFor,!livePage,message);if(livePage)livePage.update(view);}).catch(showError);
}

function resetDrill() {
  const id = $('#drillSelect').value;
  drillState = id ? createDrillState(id, customDrills) : null;
  renderDrill();
}

function recordDrillPrediction(result) {
  if (!drillState) return null;
  const before = drillState;
  const after = advanceDrill(before, result.label, customDrills);
  return {
    before,
    after,
    id: after.drillId,
    outcome: after.lastOutcome,
    position: before.stepIndex,
    completed: after.lastOutcome === 'completed',
  };
}

function showError(error) {
  console.error(error);
  setStatus(translate('common','runtimeMain.attention'));
  void localizedAudioStatus().then(module=>setMessage(module.translateApplicationError(error))).catch(()=>setMessage(translate('common','runtimeErrors.unexpected')));
}

async function capture(action) {
  if (profileLocked() || !activeGun || activeGun.needsDetails || !ensureSafe(() => capture(action))) return;
  setMessage();
  setBusy(true);
  try { await action(); }
  catch (error) { showError(error); }
  finally { setBusy(false); renderClassCards(); }
}

async function recordProfileFeature(){
  const module=await import('./optional/profileCapture.js');
  return module.recordProfileFeature(recordFeatureVector,setStatus,preferenceState.audio,reportAudioProcessing);
}

async function recordExample(label) {
  const gunId = ownerId();
  await capture(async () => {
    const sample=await recordProfileFeature();
    await addExample(label,sample.features,gunId,{spectralFeatures:sample.spectralFeatures});
    examples = await getExamples(gunId);
    setStatus(translate('common','runtimeMain.sampleSaved',{sound:titleFor(label)}));
  });
}

function showRecognition(result, event) {
  latestEventId = event?.id ?? null;
  liveDisabled("verifyLatestBtn",!event);
  liveDisabled("latestActual",!event);
  liveHidden("predictionEmpty",true);
  liveHidden("predictionCard",false);
  liveText("predictionLabel",result.label ? titleFor(result.label) : translate('live-listen','result.unknown'));
  liveText("predictionConfidence",result.label
    ? translate('live-listen','result.closestMatch')
    : translate('live-listen','result.noReliableMatch'));
  liveText("predictionScore",`${formatLocaleNumber(result.score)}/100`);
  liveValue("latestActual",'');
  renderDistances(result.distances);
}

async function savePrediction(features, token = null, gunId = ownerId(), prediction = undefined) {
  const result = prediction === undefined ? classify(examples, features, recognitionOptions(calibration, enabledSoundLabels)) : prediction;
  if (!result) throw Object.assign(new Error('Training data is invalid.'),{code:'TRAINING_DATA_INVALID'});
  if (token !== null && token !== liveToken) return;
  const drillMatch = token !== null ? recordDrillPrediction(result) : null;
  const event = await addEvent({
    label: result.label, score: result.score,
    ...(drillMatch ? { drillId: drillMatch.id, drillOutcome: drillMatch.outcome,
      drillPosition: drillMatch.position, drillCompleted: drillMatch.completed } : {}),
  }, gunId);
  if (token !== null && token !== liveToken) return;
  if (drillMatch) { drillState = drillMatch.after; renderDrill(); }
  showRecognition(result, event);
  setStatus(token !== null ? translate('common','runtimeMain.liveListening') : (result.label ? translate('common','runtimeMain.matchedSound',{sound:titleFor(result.label)}) : translate('common','runtimeMain.unknownSound')));
  if (token !== null) {
    if (!event) {
      ignoredEventCount += 1;
      liveText("eventCounter",translate('live-listen','capture.eventCounts',{detected:formatLocaleNumber(sessionEventCount),discarded:formatLocaleNumber(ignoredEventCount)}));
      return;
    }
    sessionEventCount += 1;
    liveText("eventCounter",translate('live-listen','capture.eventCounts',{detected:formatLocaleNumber(sessionEventCount),discarded:formatLocaleNumber(ignoredEventCount)}));
    const nameText=result.label?titleFor(result.label):translate('live-listen','result.unknown');
    let detailText=translate('live-listen','timeline.event',{count:formatLocaleNumber(sessionEventCount),score:formatLocaleNumber(result.score),time:formatLocaleDate(event.createdAt,{hour:'numeric',minute:'2-digit'})});
    if(drillMatch){
      if(drillMatch.outcome==='completed')detailText+=translate('live-listen','timeline.drillCompleted');
      else if(drillMatch.outcome==='incorrect')detailText+=translate('live-listen','timeline.drillOutOfOrder',{outcome:translate('live-listen','mode.outOfOrder')});
      else if(drillMatch.outcome==='unknown')detailText+=translate('live-listen','timeline.drillOutOfOrder',{outcome:translate('live-listen','mode.unknown')});
      else if(drillMatch.outcome==='matched')detailText+=translate('live-listen','timeline.drillMatched');
    }
    if(livePage)livePage.prepend({name:nameText,detail:detailText});
    else{const list=$('#sessionTimeline'),row=document.createElement('li'),name=document.createElement('strong'),detail=document.createElement('span');name.textContent=nameText;detail.textContent=detailText;row.append(name,detail);list.prepend(row);while(list.children.length>12)list.lastElementChild.remove();}
  }
}

async function recognize() {
  if (!triggerReady()) {
    switchView('learn');
    setMessage($('#trainingSummary').textContent);
    return;
  }
  const gunId = ownerId();
  await capture(async () => {
    const features = await recordFeatureVector(setStatus, { audioPreferences:preferenceState.audio, onProcessing: reportAudioProcessing });
    await savePrediction(features, null, gunId);
  });
}

function renderLiveButton(refreshPractice = true) {
  const listening = !!liveSession;
  const timed = !!sessionController?.locked() || !!practiceController?.locked();
  liveText("listenBtn",translate('live-listen',listening?'capture.stop':'capture.start'));
  liveText("listeningIndicator",listening ? translate('live-listen','capture.activeIndicator') : (livePendingStart ? translate('live-listen','capture.connecting') : translate('live-listen','capture.inactive')));
  liveClass("listeningIndicator","is-live",listening);
  liveClass("listenBtn","listening",listening);
  liveDisabled("sensitivity",listening || livePendingStart || profileLoading || timed);
  liveDisabled("drillSelect",listening || livePendingStart || profileLoading || timed);
  liveDisabled("resetDrillBtn",listening || livePendingStart);
  settingsDisabled('resetModelBtn',busy || profileLoading || listening || livePendingStart || timed);
  historyDisabled('clearHistoryBtn',busy || profileLoading || listening || livePendingStart || timed);
  renderLearningLocks();
  renderGunControls();
  renderPreferences();
  if (refreshPractice) practiceController?.refresh();
  if(drillsPage)drillsPage.update({practiceDisabled:profileLocked()});else document.querySelectorAll('#practiceCatalog button').forEach(button => { button.disabled = profileLocked(); });
}

async function stopLive() {
  liveToken += 1;
  const running = liveSession;
  liveSession = null;
  livePendingStart = false;
  renderLiveButton();
  liveLevel('0%');
  liveText("listenNote",translate('live-listen','capture.stoppedNote'));
  if (running) await running.stop();
  setStatus(translate('common','runtimeMain.ready'));
  renderClassCards();
}

async function toggleLive() {
  if (liveSession) { await stopLive(); return; }
  if (profileLocked() || !activeGun || activeGun.needsDetails || !ensureSafe(() => toggleLive())) return;
  if (!triggerReady()) {
    switchView('learn');
    setMessage(translate('common','runtimeMain.learnRequired',{count:MIN_EXAMPLES_PER_CLASS}));
    return;
  }
  const token = ++liveToken;
  const gunId = ownerId();
  livePendingStart = true;
  sessionEventCount = 0;
  ignoredEventCount = 0;
  resetDrill();
  clearLiveTimeline();
  liveText("eventCounter",translate('live-listen','capture.eventCounter'));
  setMessage();
  renderLiveButton();
  try {
    const session = await startContinuousListening({
      sensitivity: $('#sensitivity').value,
      audioPreferences:preferenceState.audio,
      onProcessing: reportAudioProcessing,
      onState: status => { if (token === liveToken) setStatus(status); },
      onLevel: level => { if (token === liveToken) liveLevel(`${level}%`); },
      onError: error => {
        if (token !== liveToken) return;
        void stopLive().then(() => showError(error));
      },
      onEvent: (pcm, sampleRate) => {
        // Serialize classification/database writes while audio capture continues.
        eventQueue = eventQueue.then(async () => {
          if (token !== liveToken) return;
          let prediction;
          try { prediction = recognizeRecording(examples, pcm, sampleRate, recognitionOptions(calibration, enabledSoundLabels)); }
          catch {
            ignoredEventCount += 1;
            liveText("eventCounter",translate('live-listen','capture.eventCounts',{detected:formatLocaleNumber(sessionEventCount),discarded:formatLocaleNumber(ignoredEventCount)}));
            return;
          } // Ignore clipped/unclear candidate transients without stopping.
          await savePrediction(null, token, gunId, prediction);
        }).catch(error => {
          if (token === liveToken) showError(error);
        });
      },
    });
    if (token !== liveToken) { await session.stop(); return; }
    liveSession = session;
    liveText("listenNote",translate('live-listen','capture.activeNote'));
    setStatus(translate('common','runtimeMain.liveListening'));
  } catch (error) {
    if (token === liveToken) showError(error);
  } finally {
    if (token === liveToken) livePendingStart = false;
    renderLiveButton();
    renderClassCards();
  }
}

async function renderHome() {
  const token = ++homeRenderToken;
  const gunId = activeGun?.id;
  const rows = gunId ? await getEvents(gunId) : [];
  if (token !== homeRenderToken || gunId !== activeGun?.id) return;
  const stats = evaluateEvents(rows);
  const accuracy = stats.accuracy === null ? '—' : `${Math.round(stats.accuracy * 100)}%`;
  if(homePage)homePage.update({events:rows.length,accuracy});
  else { $('#homeEvents').textContent = String(rows.length); $('#homeAccuracy').textContent = accuracy; }
}

async function renderHistory() {
  const token = ++historyRenderToken;
  const gunId = activeGun?.id;
  const isCurrent = () => token === historyRenderToken && gunId === activeGun?.id;
  const rows = gunId ? await getEvents(gunId) : [];
  if (!isCurrent()) return;
  const sessions = await sessionController.renderSavedSessions(gunId, isCurrent, !historyPage);
  if (!isCurrent()) return;
  if (CAPABILITIES.advancedGraphs) {
    if (typeof __FULL_PREVIEW__ !== 'undefined' && __FULL_PREVIEW__ && activeView === 'history' && !progressView) {
      // Saved text renders independently; a late chart may only paint its current owner.
      void import('./optional/progressView.js').then(({ createProgressView }) => {
        if (!isCurrent() || activeView !== 'history' || !CAPABILITIES.advancedGraphs) return;
        progressView ||= createProgressView(document, { enabled: () => CAPABILITIES.advancedGraphs, onError: showError, message: (key,parameters) => translate('history',`progress.${key}`,parameters), locale: () => preferenceState.language });
        progressView.render(sessions || [], gunId);
      }).catch(() => {
        if (!isCurrent() || activeView !== 'history' || !CAPABILITIES.advancedGraphs) return;
        showError(Object.assign(new Error('Progress charts failed. Your saved history is still available.'), {code:'PROGRESS_CHARTS_UNAVAILABLE'}));
      });
    } else progressView?.render(sessions || [], gunId);
  } else if(progressView)progressView.clear();else $('#progressContent').replaceChildren();
  historyRows=rows;historySessions=sessions||[];historyOwner=gunId;
  if(!historyPage&&activeView==='history'&&historyOwner===activeGun?.id&&!profileLocked()&&!$('#safetyModal').open){
    const pending=historyPagePending??=import('../apps/web/src/app/historyPage.tsx');
    void pending.then(module=>{
      if(historyPagePending===pending)historyPagePending=null;
      if(isCurrent()&&activeView==='history'&&historyOwner===activeGun?.id&&!profileLocked()&&!$('#safetyModal').open)mountHistoryPage(module);
    }).catch(error=>{if(historyPagePending===pending)historyPagePending=null;showError(error);});
  }
  if(!historyPage&&activeView==='history'&&isCurrent()){const module=legacyHistoryRenderer||=await import('./optional/renderLegacyHistory.js');if(!historyPage&&activeView==='history'&&isCurrent()){module.renderEvaluation(document,rows);module.renderHistoryList(document,rows,{labels,titleFor,drillTitleFor:id=>currentDrill(id)?.title,onVerify:async(id,value)=>{await verifyEvent(id,value||null,gunId);await renderHistory();},onDelete:async row=>{await deleteEvent(row.id,gunId);await renderHistory();historyText('historyClearOutcome',translate('common','runtimeMain.historyEventDeleted'));},onError:showError});}}
  if(homePage)homePage.update({events:rows.length}); else $('#homeEvents').textContent = String(rows.length);
  if(historyPage){historyPage.setResults({rows,sessions:historySessions,stats:evaluateEvents(rows),gunId});return;}
}

async function redirectForStoredLanguage(saved){const locale=normalizeLocale(saved);if(saved!==locale)await setSetting('language',locale);if(location.pathname!=='/'||locale==='en')return false;location.replace(`/${locale}/`);return true;}

async function init() {
  bindCalibrationActions();
  const previewPreparation = typeof __FULL_PREVIEW__ !== 'undefined' && __FULL_PREVIEW__
    ? import('./optional/previewTesting.js').then(async module => {
      await module.retirePreviewShell({ serviceWorker: navigator.serviceWorker, caches: window.caches, origin: location.origin });
      return module;
    })
    : null;
  customEditor = createCustomDrillEditor({ doc: document, getCapabilities: () => CAPABILITIES, getContext: () => ({ activeGun, customDrills }), locked: profileLocked,
    titleFor, setBusy, onSave: saveEditedCustomDrill, onMessage: setMessage, onError: showError });
  screenNavigation = createScreenNavigation({ history: window.history, events: window, initial: routeFor('home'), resolve: resolveRoute, urlFor:appURLs?(route=>{const path=(pendingEntry&&route.view==='gunSetup'?appPathFor({...pendingEntry,locale:route.locale}):appPathFor(route))+location.search;return path===location.pathname+location.search?undefined:path;}):undefined,
    show: route => displayView(route.view), canLeave: () => !busy && !profileLoading && !preferenceState.pending && !practiceController?.hasUnsavedResults() && !sessionController?.hasUnsavedResults(),
    beforeLeave: async () => { practiceGuideController?.pause(); safetyGate?.cancel(); if (liveSession || livePendingStart) await stopLive();
      if (sessionController?.locked()) await sessionController.interrupt('navigation');
      if (practiceController?.locked()) await practiceController.interrupt('navigation'); }, onError: showError });
  safetyGate = createSafetyGate({ dialog: $('#safetyModal'), checkbox: $('#safetyModalAck'), confirmButton: $('#safetyConfirmBtn'), cancelButton: $('#safetyCancelBtn'),
    isConfirmed: () => $('#safetyAck').checked, confirmState: () => { $('#safetyAck').checked = true; $('#safetyAck').dispatchEvent(new Event('change')); },
    identity: () => `${activeGun?.id}|${activeView}`, onError: showError });
  practiceGuideController = createPracticeGuideBridge({ onBack: parent => {const guide=practiceGuideController.current();if(guide?.publicEntry){const target=setupForGuide(guide.id);if(target)openAppEntry(target).catch(showError);}else{if(parent==='practice')practiceController?.restoreSetupDraft();goBack(parent);}}, onNavigate: () => switchView('practiceGuide'), onError: showError });
  document.addEventListener('click',navigateAppLink);
  for (const [id, parent] of [['practiceGuideLink', 'practice'], ['sessionGuideLink', 'session']]) {
    const handler=event => {
      if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      void practiceGuideController.open(() => {
        if (activeView !== parent || profileLocked() || $('#safetyModal').open) return null;
        const context = (parent === 'practice' ? practiceController : sessionController).guideContext();
        return context?.gunId === activeGun?.id ? context : null;
      });
    };guideHandlers.set(id,handler);$('#'+id).addEventListener('click',event=>{
      const ownerView=parent==='practice'?'practiceView':'sessionView';
      if(!$('#'+ownerView).hasAttribute(parent==='practice'?'data-react-practice':'data-react-session-page'))handler(event);
    });
  }
  darkPreference?.addEventListener?.('change', () => { if (preferenceState.theme === 'system') applyAppearance(); });
  bindSettings('appearance','change',preferenceActions.appearance);
  bindSettings('measurementSystem','change',preferenceActions.measurementSystem);
  bindSettings('language','change',preferenceActions.language);
  bindSettings('vibrationFeedback','change',preferenceActions.vibration);
  for(const [id,key] of [['noiseFilter','noiseFilter'],['autoGainControl','autoGain']])bindSettings(id,'change',()=>preferenceActions.audio(id,key));
  $('#gunForm').addEventListener('submit', event => { submitGun(event).catch(showError); });
  document.querySelectorAll('[name="gunTypeChoice"]').forEach(input => input.addEventListener('change', () => { if (input.checked) $('#gunType').value = input.value; }));
  $('#gunSwitcherBtn').addEventListener('click', () => { if (!profileLocked()) switchView('guns'); });
  $('#addGunBtn').addEventListener('click', () => openGunSetup());
  $('#cancelGunSetupBtn').addEventListener('click', () => switchView('guns'));
  for (const id of ['restoreGunBackupBtn', 'gunLibraryBackupBtn']) $('#'+id).addEventListener('click', () => switchView('settings'));
  $('#builtInDrillsTab').addEventListener('click', () => selectDrillCollection(false));
  $('#customDrillsTab').addEventListener('click', () => selectDrillCollection(true));
  document.querySelectorAll('[data-back]:not([data-r-back])').forEach(button => button.addEventListener('click', () => goBack()));
  $('#homeLearnBtn').addEventListener('click', () => switchView('learn'));
  $('#homeDrillsBtn').addEventListener('click', () => switchView('drills'));
  $('#homeHistoryBtn').addEventListener('click', () => switchView('history'));
  $('#runSoundCheckBtn').addEventListener('click',()=>{if(triggerReady())switchView('soundCheck');else setMessage(translate('common','runtimeMain.learnTriggerFirst',{count:MIN_EXAMPLES_PER_CLASS}));});
  $('#learnListenBtn').addEventListener('click', () => switchView('recognize'));
  bindLive('changeDrillBtn','click', () => switchView('drills'));
  renderDrillCatalog();
  bindLive('listenBtn','click', toggleLive);
  bindLive('drillSelect','change', () => { if (profileLocked()) return; resetDrill(); setGunSetting('selectedDrill', $('#drillSelect').value, ownerId()).catch(showError); });
  bindLive('sensitivity','change', () => { if (profileLocked()) return; setGunSetting('sensitivity', $('#sensitivity').value, ownerId()).catch(showError); });
  bindLive('resetDrillBtn','click', resetDrill);
  resetDrill();
  bindSettings('importBtn','click', () => $('#importFile').click());
  bindSettings('exportBtn','click', async () => {
    try {
      await sessionController?.flush();
      await practiceController?.flush();
      const data = JSON.stringify(await exportBackup(), null, 2);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `dry-fire-with-ease-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setMessage(translate('common','runtimeMain.backupPrepared'));
    } catch (error) { showError(error); }
  });
  $('#importFile').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (profileLocked()) { setMessage(translate('common','runtimeMain.backupLocked')); return; }
    if (file.size > 10 * 1024 * 1024) { setMessage(translate('common','runtimeMain.backupTooLarge')); return; }
    if (!confirm(translate('common','runtimeMain.replaceBackup'))) return;
    setBusy(true);
    try {
      await eventQueue;
      await sessionController?.flush();
      await practiceController?.flush();
      const {restoreBackup}=await import('./storage/restoreBackup.js');
      const result = await restoreBackup(JSON.parse(await file.text()));
      await loadActiveGun();
      await renderHistory();
      setBusy(false);
      if (!activeGun || activeGun.needsDetails) openGunSetup(activeGun);
      else if(pendingEntry&&pendingEntry.view!=='home')await openEntry();else {pendingEntry=null;switchView('home');}
      setMessage(translate('common','runtimeMain.backupRestored',result));
    } catch (error) { showError(error); }
    finally { setBusy(false); renderClassCards(); }
  });
  bindLive('singleShotBtn','click', recognize);
  bindLive('verifyLatestBtn','click', async () => {
    const actual = $('#latestActual').value;
    if (!latestEventId || !ACTUAL_CLASSES.includes(actual)) {
      setMessage(translate('common','runtimeMain.chooseActualSound'));
      return;
    }
    try {
      await verifyEvent(latestEventId, actual, ownerId());
      setMessage(translate('common','runtimeMain.verificationSaved'));
    } catch (error) { showError(error); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (liveSession || livePendingStart)) void stopLive();
    if (document.hidden && sessionController?.locked()) sessionController.interrupt('background').catch(showError);
    if (document.hidden && practiceController?.locked()) practiceController.interrupt('background').catch(showError);
    if (document.hidden && soundCheckController?.locked?.()) soundCheckController.stop().catch(showError);
  });
  window.addEventListener('pagehide', () => {
    if (liveSession || livePendingStart) void stopLive();
    if (sessionController?.locked()) sessionController.interrupt('pagehide').catch(() => {});
    if (practiceController?.locked()) practiceController.interrupt('pagehide').catch(() => {});
    if (soundCheckController?.locked?.()) soundCheckController.stop().catch(() => {});
  });
  $('#safetyAck').addEventListener('change', () => {
    renderSafetySummary();
    if (!$('#safetyAck').checked && (liveSession || livePendingStart)) void stopLive();
    if (!$('#safetyAck').checked && sessionController?.locked()) sessionController.interrupt('safety-check').catch(showError);
    if (!$('#safetyAck').checked && practiceController?.locked()) practiceController.interrupt('safety-check').catch(showError);
    if (!$('#safetyAck').checked && soundCheckController?.locked?.()) soundCheckController.stop().catch(showError);
  });
  bindSettings('resetModelBtn','click', async () => {
    if (profileLocked() || !activeGun || activeGun.needsDetails || !confirm(translate('common','runtimeMain.confirmSoundReset',{gun:activeGun?.name??''}))) return;
    setBusy(true);
    try {
      await clearExamples(ownerId());
      examples = [];
      calibration = [];
      if(learnPage)learnPage.update({noticeHidden:true});else $('#modelNotice').classList.add('hidden');
      setStatus(translate('common','runtimeMain.soundsReset'));
      setMessage(translate('common','runtimeMain.soundResetMessage',{gun:activeGun.name}));
      settingsText('soundResetOutcome',translate('common','runtimeMain.soundResetOutcome',{gun:activeGun.name}));
      renderDrillCatalog();
      renderCustomCatalog();
      await renderHome();
    } catch (error) { showError(error); }
    finally { setBusy(false); renderClassCards(); }
  });
  bindSettings('resetLibraryBtn','click', async () => {
    if (profileLocked() || !confirm(translate('common','runtimeMain.confirmDeleteData'))) return;
    setBusy(true);
    try {
      await eventQueue;
      await sessionController?.flush();
      await practiceController?.flush();
      await resetLibrary();
      if(appURLs)window.history.replaceState(null,'','/');
      window.location.reload();
    } catch (error) { showError(error); setBusy(false); }
  });
  bindHistory('clearHistoryBtn', async () => {
    if (profileLocked() || !activeGun || activeGun.needsDetails || !confirm(translate('common','runtimeMain.confirmClearHistory',{gun:activeGun?.name??''}))) return;
    const gunId = ownerId();
    setBusy(true);
    historyRenderToken += 1;
    homeRenderToken += 1;
    try {
      await gunLibraryCoordinator.flush();
      await clearEvents(gunId);
      latestEventId = null;
      sessionEventCount = 0;
      ignoredEventCount = 0;
      liveHidden("predictionCard",true);
      liveHidden("predictionEmpty",false);
      clearLiveTimeline();
      liveText("eventCounter",translate('live-listen','capture.eventCounter'));
      resetDrill();
      await renderHistory();
      await renderHome();
      setStatus(translate('common','runtimeMain.historyCleared'));
      historyText('historyClearOutcome',translate('common','runtimeMain.historyClearedOutcome',{gun:activeGun.name}));
    }
    catch (error) { showError(error); }
    finally { setBusy(false); }
  });
  bindHistory('clearSessionsBtn', async () => {
    if (profileLocked() || !activeGun || activeGun.needsDetails || !confirm(translate('common','runtimeMain.confirmClearSessions',{gun:activeGun?.name??''}))) return;
    const gunId = ownerId();
    setBusy(true);
    historyRenderToken += 1;
    try {
      await gunLibraryCoordinator.flush();
      await clearSessions(gunId);
      sessionController?.reset();
      practiceController?.reset();
      await renderHistory();
      setStatus(translate('common','runtimeMain.sessionsCleared'));
      historyText('sessionsClearOutcome',translate('common','runtimeMain.sessionsClearedOutcome',{gun:activeGun.name}));
    } catch (error) { showError(error); }
    finally { setBusy(false); }
  });
  $('#maxResults').addEventListener('change', async event => {
    if (profileLocked()) return;
    try { const max = readNumberInput(event.target); const gunId = ownerId(); await setGunSetting('maxResults', max, gunId); await trimEvents(max, gunId); await renderHistory(); }
    catch (error) { showError(error); }
  });
  renderInstallStatus();
  renderDeviceCheck();
  if (previewPreparation) {
    const { createPreviewTesting } = await previewPreparation;
    let storage;
    try { storage = window.localStorage; } catch { /* Simulation works without preference storage. */ }
    const applyPresentation = () => {
      const full = CAPABILITIES.advancedGraphs;
      document.documentElement.dataset.featureEdition = CAPABILITIES.edition;
      gunLibraryCoordinator.setNotice(full ? 'full' : 'public');
      if(drillsPage)drillsPage.update({sequenceFull:full});else updateSequenceDescription();
      informationPages.setFull(full);
    };
    previewTesting = createPreviewTesting({ doc: document, storage,
      locked: () => profileLocked() || !!practiceController?.hasUnsavedResults() || $('#safetyModal').open || !$('#customDrillForm').classList.contains('hidden'),
      onMessage: setMessage, onChange: capabilities => {
        CAPABILITIES = capabilities; applyPresentation(); selectDrillCollection(false);
        renderGunControls(); renderPreferences(); renderHistory().catch(showError);
      } });
    CAPABILITIES = previewTesting.capabilities; applyPresentation();
  }
  const recovered = [];
  const library=await getLibraryOverview();
  if(await redirectForStoredLanguage(library.storedLanguage??'en'))return;
  for (const gun of library.guns) recovered.push(...await recoverInterruptedSessions(gun.id));
  await loadActiveGun(library);
  renderSafetyDisclosure();
  renderLiveButton();
  if (!activeGun || activeGun.needsDetails) {if(pendingEntry&&(['settings','about','contact','guns','gunSetup'].includes(pendingEntry.view)||pendingEntry.view==='practiceGuide'&&pendingEntry.guideId!=='sequence-custom'))await openEntry();else {await applyRouteLocale({locale:pendingEntry?.locale});openGunSetup(activeGun);}}
  else if (pendingEntry && pendingEntry.view !== 'home') await openEntry();
  else { const entry=pendingEntry;pendingEntry=null;await applyRouteLocale({locale:entry?.locale});switchView('home'); }
  const recoveredForGun = recovered.find(record => record.gunId === activeGun?.id);
  if (recoveredForGun && !activeGun?.needsDetails) {
    if (recoveredForGun.kind === 'practice') await practiceController.showRecord(recoveredForGun);
    else await sessionController.showRecord(recoveredForGun);
  }
  setStatus(translate('common','runtimeMain.ready'));
  appStarted=true;
  if (practiceController) afterPaint(practiceController.renderCatalog).catch(showError);
}

const informationPages = createInformationBridge({ onBack: () => goBack(), onError: showError, onNavigate: name => { if (screenNavigation) switchView(name); },onLocaleChange:locale=>preferenceActions.language(locale),
  canEnhance: () => !profileLocked() && !$('#safetyModal').open });
init().catch(showError);

// HTTPS-hosted web builds can reopen offline after an initial successful load.
// Capacitor packages the web bundle itself, so don't register a worker there.
const isNative = typeof globalThis.Capacitor?.isNativePlatform === 'function' && globalThis.Capacitor.isNativePlatform();
if (!(typeof __FULL_PREVIEW__ !== 'undefined' && __FULL_PREVIEW__) && !import.meta.env.DEV && !isNative && 'serviceWorker' in navigator && location.protocol === 'https:') {
  registerReleaseWorker({serviceWorker:navigator.serviceWorker,onError:error=>console.warn('Offline caching unavailable:',error)});
}
