type Translate=(namespace:string,key:string)=>string;

/** Localizes the server-rendered Settings island before its optional React owner loads. */
export function localizeStaticSettings(doc:Document,t:Translate,locale:'en'|'de'|'nl'='en'){
 const root=doc.getElementById('settingsView');
 if(!root)return;
 const message=(key:string)=>t('settings',key);
 const set=(selector:string,key:string)=>{const node=root.querySelector<HTMLElement>(selector);if(node)node.textContent=message(key);};
 set('#settings-title','page.title');set('.section-head .eyebrow','page.eyebrow');
 const back=root.querySelector<HTMLButtonElement>('.section-head .back-button');
 if(back){const label=t('common','navigation.back');back.setAttribute('aria-label',label);back.setAttribute('title',label);}
 const gunContext=root.querySelector<HTMLElement>('.gun-context');
 if(gunContext){
  const prefix=[...gunContext.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);
  const suffix=[...gunContext.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).at(-1);
  if(prefix)prefix.textContent=message('gunContext.prefix');
  if(suffix&&suffix!==prefix)suffix.textContent=message('gunContext.suffix');
 }
 const summary=root.querySelector<HTMLElement>('.install-details summary');
 if(summary){const text=[...summary.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);if(text)text.textContent=message('installation.summary')+' ';}
 set('.install-badge','installation.badge');set('.install-card h3','installation.title');set('.install-card .small.muted','installation.disclaimer');
 const install=root.querySelector('.install-card ol');
 if(install){
  const rows=[...install.querySelectorAll('li')];
  const setLine=(index:number,before:string,bold:string,after?:string)=>{const row=rows[index];if(!row)return;const text=[...row.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE);const strong=row.querySelector('strong');if(text[0])text[0].textContent=message(before);if(strong)strong.textContent=message(bold);if(after&&text[1])text[1].textContent=message(after);};
  setLine(0,'installation.stepOneBefore','installation.safari');
  setLine(1,'installation.stepTwoBefore','installation.share','installation.stepTwoAfter');
  setLine(2,'installation.stepThreeBefore','installation.addToHome','installation.stepThreeAfter');
  const row=rows[3],strong=row?.querySelectorAll('strong'),text=row&&[...row.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE);
  if(row&&strong&&text){if(text[0])text[0].textContent=message('installation.stepFourBefore');if(strong[0])strong[0].textContent=message('installation.openAsWebApp');if(text[1])text[1].textContent=message('installation.stepFourMiddle');if(strong[1])strong[1].textContent=message('installation.add');if(text[2])text[2].textContent=message('installation.stepFourAfter');}
 }
 const sections=[...root.querySelectorAll<HTMLElement>('.settings-group')].filter(section=>section.id!=='previewTestingSection');
 const sectionKeys=['learnedSounds','backup','audio','preferences','deleteData','device'];
 const sectionTitles=['learnedSounds.title','backup.title','audio.title','preferences.title','deleteData.title','device.title'];
 sections.forEach((section,index)=>{const heading=section.querySelector('h3');if(heading)heading.textContent=message(sectionTitles[index]);const key=sectionKeys[index];if(!key)return;
  const paragraphs=[...section.querySelectorAll<HTMLElement>(':scope > p')];
  const paragraphKeys:Record<string,string[]>={learnedSounds:['learnedSounds.description'],backup:['backup.description','backup.importNote'],audio:['audio.note'],preferences:['language.description','preferences.vibrationNote'],deleteData:['deleteData.description'],device:[]};
  (paragraphKeys[key]??[]).forEach((messageKey,paragraphIndex)=>{const paragraph=paragraphs[paragraphIndex];if(!paragraph||paragraph.id==='soundResetSummary'||paragraph.id==='soundResetOutcome'||paragraph.id==='installStatus'||paragraph.id==='deviceCheck')return;paragraph.textContent=message(messageKey);});
 });
 const actionKeys:Record<string,string>={resetModelBtn:'learnedSounds.reset',exportBtn:'backup.export',importBtn:'backup.import',resetLibraryBtn:'deleteData.action'};
 for(const[id,key]of Object.entries(actionKeys)){const node=root.querySelector<HTMLElement>(`#${id}`),label=node?.querySelectorAll<HTMLElement>('span')[1];if(label)label.textContent=message(key);else if(node&&id==='resetLibraryBtn')node.textContent=message(key);}
 const choices:Record<string,string[]>={appearance:['preferences.dark','preferences.light','preferences.system'],measurementSystem:['preferences.metric','preferences.imperial'],language:['language.english','language.german','language.dutch']};
 const labels:Record<string,string>={appearance:'preferences.appearance',measurementSystem:'preferences.units',language:'language.label'};
 for(const[id,keys]of Object.entries(choices)){
  const label=root.querySelector<HTMLElement>(`label[for="${id}"] > span`);if(label)label.textContent=message(labels[id]);
  root.querySelectorAll<HTMLSelectElement>(`#${id} option`).forEach((option,index)=>{if(keys[index])option.textContent=message(keys[index]);});
 }
 const toggleKeys:{id:string;label:string}[]=[{id:'noiseFilter',label:'audio.noiseFilter'},{id:'autoGainControl',label:'audio.autoGain'},{id:'vibrationFeedback',label:'preferences.vibration'}];
 for(const {id,label}of toggleKeys){const row=root.querySelector<HTMLElement>(`label[for="${id}"]`),title=row?.querySelector('strong');if(title)title.textContent=message(label);}
 const language=root.querySelector<HTMLSelectElement>('#language');if(language)language.value=locale;
}
