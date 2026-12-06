export type ProgressMessage=(key:string)=>string;

/** Localize the retained progress controls without taking ownership of the React chart. */
export function updateProgressStaticLabels(root:ParentNode,message:ProgressMessage){
 const section=root.querySelector<HTMLElement>('#progressSection');
 if(!section)return;
 const labels=[['progressTitle','title'],['progressGroupLabel','compareLabel'],['progressRangeLabel','rangeLabel'],['progressDisclosure','trendDisclosure']] as const;
 for(const[id,key]of labels){const node=section.querySelector<HTMLElement>(`#${id}`);if(node)node.textContent=message(key);}
 const compare=section.querySelector<HTMLSelectElement>('#progressGroup');
 if(compare)compare.setAttribute('aria-label',message('compareAriaLabel'));
 const range=section.querySelector<HTMLSelectElement>('#progressRange');
 if(range)for(const[value,key]of [['0','rangeAll'],['7','range7'],['30','range30']] as const){const option=range.querySelector<HTMLOptionElement>(`option[value="${value}"]`);if(option)option.textContent=message(key);}
}
