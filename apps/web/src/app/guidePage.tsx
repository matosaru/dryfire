import {PracticeGuidePage,type PracticeGuidePageProps} from '../pages/PracticeGuidePage';
import {RetainedNode} from '@dryfire/ui/RetainedNode';
import {mountRetainedPage} from './retainedPage';
import {translate} from '../localization/runtime.ts';
import {sessionUiLabels} from './sessionUiLabels.ts';
type Model={texts:Record<string,string>;sequence:{label:string;text:string}[];steps:string[];early:boolean;sequenceHidden:boolean;examplesHidden:boolean};
const textIds=['practiceGuideKind','practiceGuideName','practiceGuidePurpose','practiceGuideCurrentSetup','practiceGuideExampleNote','practiceGuideMeasures','practiceGuideExpect','practiceGuideRequires'];
export function mountGuidePage(host:HTMLElement,callbacks:Pick<PracticeGuidePageProps,'onBack'|'onAction'>){
 const get=(id:string)=>host.querySelector<HTMLElement>('#'+id)!;
 const figure=host.querySelector<HTMLElement>('.guide-media')!;
 const localizeExample=()=>{
  const labels=sessionUiLabels(key=>translate('common',key));
  const set=(selector:string,key:keyof typeof labels)=>{const node=figure.querySelector<HTMLElement>(selector);if(node)node.textContent=labels[key];};
  const setGuide=(selector:string,key:string)=>{const node=figure.querySelector<HTMLElement>(selector);if(node)node.textContent=translate('practice-guide',key);};
  setGuide('#practiceGuideExampleLabel','exampleDisclosure');setGuide('figcaption span','exampleCaption');
  const play=figure.querySelector<HTMLElement>('#practiceGuidePlayBtn');if(play)play.textContent=translate('practice-guide','playExample');
  set('#example-practiceCompletedLabel','attempts');set('.practice-counters > div:nth-child(2) > span','shots');set('#example-practiceRemainingLabel','left');
  set('#example-practiceStopBtn','stop');set('.practice-level-label span','microphoneInput');
  figure.querySelector('#example-practiceLevelMeter')?.setAttribute('aria-label',labels.microphoneLevel);
  set('.practice-level-value span','relativeLevel');
  const practiceTime=figure.querySelector<HTMLElement>('#example-practiceElapsed')?.parentElement;
  const practiceTimeText=practiceTime&&[...practiceTime.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);if(practiceTimeText)practiceTimeText.textContent=labels.activeTime+' ';
  const actions=[['example-practicePauseBtn','pause'],['example-practiceResumeBtn','resume'],['example-practiceNextBtn','nextRepetition'],['example-practiceEndBtn','endPractice'],['example-practiceRetryBtn','retrySaving'],['example-practiceRepeatBtn','repeatPractice'],['example-practiceDoneBtn','backDrills'],['example-pauseSessionBtn','pause'],['example-resumeSessionBtn','resume'],['example-endSessionBtn','endSession'],['example-repeatSessionBtn','repeatSession'],['example-backToDrillsBtn','backDrills']] as const;
  for(const[id,key]of actions)set(`#${id}`,key);
  set('#example-practiceResults .empty-state','noAttempt');
  figure.querySelector('.session-progress')?.setAttribute('aria-label',labels.sessionProgress);
  set('.session-progress > div:first-child > span','completed');set('.session-progress > div:last-child > span','left');set('.session-countdown-panel > .eyebrow','currentRepetition');
  figure.querySelector('#example-sessionProgressMeter')?.setAttribute('aria-label',labels.completedRepetitions);
  set('#example-sessionLatestTitle','latestRepetition');set('#example-sessionLatestResult .muted.small','latestEmpty');
  const sessionNote=figure.querySelector<HTMLElement>('#example-sessionRun .session-timing-note');if(sessionNote)sessionNote.textContent=labels.pauseNote;
  set('#example-sessionRecordsTitle','repetitionResults');set('#example-sessionResultList .empty-state','noRepetition');
  const sequenceNote=figure.querySelector<HTMLElement>('#example-sessionReview .session-timing-note');if(sequenceNote)sequenceNote.textContent=labels.sessionTimingNote;
 };
 localizeExample();
 let texts=Object.fromEntries(textIds.map(id=>[id,get(id).textContent!]));
 const initial:Model={texts,sequence:[...get('practiceGuideSequence').querySelectorAll<HTMLElement>('[data-sound]')].map(node=>({label:node.dataset.sound!,text:node.textContent!})),steps:[...get('practiceGuideSteps').children].map(node=>node.textContent!),early:get('practiceGuideEarlyBtn').getAttribute('aria-pressed')==='true',sequenceHidden:get('practiceGuideSequence').classList.contains('hidden'),examplesHidden:get('practiceGuideExamples').classList.contains('hidden')};
 const view=mountRetainedPage(host,initial,state=><PracticeGuidePage {...callbacks} {...state} sequence={state.sequence.map((step,index)=><li key={index} className="drill-step" data-sound={step.label}>{step.text}</li>)} steps={state.steps.map((step,index)=><li key={index}>{step}</li>)} example={<RetainedNode node={figure}/>}/>,'data-react-guide');
 return{update(next:Partial<Model>){if(next.texts){texts={...texts,...next.texts};next={...next,texts};}localizeExample();view.update(next);},dispose:view.dispose};
}
