import type {AppLocale} from '../localization/runtime.ts';

type LocalizedShellCopy={
 header:Record<'home'|'about'|'contact'|'settings'|'information'|'beta',string>;
 navigation:Record<'home'|'learn'|'drills'|'history',string>;
 languageLabel:string;
 languageOptions:Record<'en'|'de'|'nl',string>;
 navigationLabel:string;
 footer:{privacy:string;copyright:string};
 gunImageAlt:string;
 safety:{title:string;description:string;limitation:string;acknowledgement:string;confirm:string;cancel:string;summary:string;confirmed:string;required:string;heading:string;instructions:string;disclosureAcknowledgement:string};
};
type Translate=(namespace:string,key:string,parameters?:Record<string,string|number>)=>string;

export function localizedShellCopy(t:Translate):LocalizedShellCopy{return{
 header:Object.fromEntries(['home','about','contact','settings','information','beta'].map(key=>[key,t('common',`header.${key}`)])) as LocalizedShellCopy['header'],
 navigation:Object.fromEntries(['home','learn','drills','history'].map(key=>[key,t('common',`navigation.${key}`)])) as LocalizedShellCopy['navigation'],
 languageLabel:t('common','navigation.language'),
 languageOptions:{en:t('common','navigation.languages.en'),de:t('common','navigation.languages.de'),nl:t('common','navigation.languages.nl')},
 navigationLabel:t('common','navigation.label'),
 footer:{privacy:t('common','footer.dataDisclosure'),copyright:t('common','footer.copyright',{year:new Date().getFullYear()})},
 gunImageAlt:t('common','shellGun.imageAlt',{type:'{{type}}'}),
 safety:{title:t('common','shellSafety.dialogTitle'),description:t('common','shellSafety.dialogDescription'),limitation:t('common','shellSafety.dialogLimitation'),acknowledgement:t('common','shellSafety.acknowledgement'),confirm:t('common','shellSafety.confirm'),cancel:t('common','shellSafety.cancel'),summary:t('common','shellSafety.summary'),confirmed:t('common','shellSafety.confirmed'),required:t('common','shellSafety.required'),heading:t('common','shellSafety.heading'),instructions:t('common','shellSafety.instructions'),disclosureAcknowledgement:t('common','shellSafety.disclosureAcknowledgement')},
};}

function setLabel(element:Element|null,label:string){if(!element)return;element.removeAttribute('title');element.setAttribute('aria-label',label);}
function setLabelText(label:HTMLLabelElement|null,text:string){
 if(!label)return;
 const node=[...label.childNodes].find(child=>child.nodeType===Node.TEXT_NODE);
 if(node)node.textContent=` ${text}`;
}
function setControlLabel(element:Element|null,label:string){
 if(!element)return;
 const tooltip=element.querySelector('.header-tooltip');
 if(tooltip)tooltip.textContent=label;
 setLabel(element,label);
}

/** Updates the server-rendered, immediately usable shell before an optional React owner mounts. */
export function localizeAppShell(doc:Document,locale:AppLocale,copy:LocalizedShellCopy,pathFor:(view:'home'|'about'|'contact'|'settings',locale:AppLocale)=>string){
 const home=doc.getElementById('brandHome');
 setLabel(home,copy.header.home);
 setLabel(doc.querySelector('.beta-badge'),copy.header.beta);
 const activeGunImage=doc.getElementById('activeGunImage') as HTMLImageElement|null;if(activeGunImage){const type=doc.getElementById('activeGunType')?.textContent?.trim()||'gun';activeGunImage.alt=copy.gunImageAlt.replace('{{type}}',type);}
 if(home)home.setAttribute('href',pathFor('home',locale));
 for(const view of ['about','contact','settings'] as const){
  const control=doc.getElementById(view==='settings'?'settingsShortcut':`${view}Btn`);
  setControlLabel(control,copy.header[view]);
  if(control instanceof HTMLAnchorElement)control.href=pathFor(view,locale);
 }
 const informationNav=doc.querySelector<HTMLElement>('.header-links');
 if(informationNav)informationNav.setAttribute('aria-label',copy.header.information);
 const navigation=doc.querySelector<HTMLElement>('.tabs');
 if(navigation){
  navigation.setAttribute('aria-label',copy.navigationLabel);
  for(const view of ['home','learn','drills','history'] as const){
   const control=navigation.querySelector<HTMLElement>(`.tab[data-view="${view}"]`);
   const label=copy.navigation[view];
   if(!control)continue;
   const node=[...control.childNodes].find(child=>child.nodeType===Node.TEXT_NODE);
   if(node)node.textContent=label;
  }
  const language=navigation.querySelector<HTMLSelectElement>('#languageSwitcher');
  if(language){language.setAttribute('aria-label',copy.languageLabel);for(const option of [...language.options])if(option.value in copy.languageOptions)option.textContent=copy.languageOptions[option.value as 'en'|'de'|'nl'];language.value=locale;const code=navigation.querySelector<HTMLElement>('.language-code');if(code)code.textContent=locale.toUpperCase();}
 }
 const footer=doc.querySelector<HTMLElement>('footer');
 const privacy=footer&&[...footer.childNodes].find(child=>child.nodeType===Node.TEXT_NODE&&child.textContent?.trim());
 if(privacy)privacy.textContent=copy.footer.privacy;
 const copyright=footer?.querySelector('.copyright');
 if(copyright)copyright.textContent=copy.footer.copyright;
 doc.getElementById('safetyModalTitle')?.replaceChildren(doc.createTextNode(copy.safety.title));
 const setText=(selector:string,text:string)=>{const element=doc.querySelector(selector);if(element)element.textContent=text;};
 setText('#safetyModalDescription',copy.safety.description);
 const limitation=doc.querySelector('.safety-modal .muted.small');if(limitation)limitation.textContent=copy.safety.limitation;
 setLabelText(doc.querySelector<HTMLLabelElement>('.safety-modal .checkbox-row'),copy.safety.acknowledgement);
 setText('#safetyConfirmBtn',copy.safety.confirm);setText('#safetyCancelBtn',copy.safety.cancel);
 const summary=doc.querySelector('.safety-disclosure summary');
 const summaryText=summary&&[...summary.childNodes].find(child=>child.nodeType===Node.TEXT_NODE);
 if(summaryText)summaryText.textContent=`${copy.safety.summary} `;
 setText('#safety-title',copy.safety.heading);
 const safetyInstructions=doc.querySelector('.safety-card p');if(safetyInstructions)safetyInstructions.textContent=copy.safety.instructions;
 setLabelText(doc.querySelector<HTMLLabelElement>('.safety-card .checkbox-row'),copy.safety.disclosureAcknowledgement);
 const safetyAck=doc.getElementById('safetyAck');
 setText('#safetySummaryState',safetyAck instanceof HTMLInputElement&&safetyAck.checked?copy.safety.confirmed:copy.safety.required);
}
