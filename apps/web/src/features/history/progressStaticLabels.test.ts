/** @jest-environment jsdom */
import {updateProgressStaticLabels} from './progressStaticLabels';

const labels={title:'Practice progress',compareLabel:'Compare drill / settings',rangeLabel:'Time range',trendDisclosure:'Trends describe recognized audio timing.',compareAriaLabel:'Comparable drill and settings',rangeAll:'All saved sessions',range7:'Last 7 days',range30:'Last 30 days'};
const fragment=()=>{const root=document.createElement('div');root.innerHTML='<section id="progressSection"><h3 id="progressTitle"></h3><span id="progressGroupLabel"></span><select id="progressGroup" aria-label=""><option value="one"></option></select><span id="progressRangeLabel"></span><select id="progressRange"><option value="0"></option><option value="7"></option><option value="30"></option></select><p id="progressDisclosure"></p></section>';return root;};

test('localizes retained progress controls and updates them when locale changes',()=>{
 const root=fragment();
 updateProgressStaticLabels(root,key=>labels[key as keyof typeof labels]);
 expect(root.querySelector('#progressTitle')?.textContent).toBe(labels.title);
 expect(root.querySelector('#progressGroupLabel')?.textContent).toBe(labels.compareLabel);
 expect(root.querySelector('#progressRangeLabel')?.textContent).toBe(labels.rangeLabel);
 expect(root.querySelector('#progressGroup')?.getAttribute('aria-label')).toBe(labels.compareAriaLabel);
 expect([...root.querySelectorAll('#progressRange option')].map(option=>option.textContent)).toEqual([labels.rangeAll,labels.range7,labels.range30]);
 expect(root.querySelector('#progressDisclosure')?.textContent).toBe(labels.trendDisclosure);
 updateProgressStaticLabels(root,key=>`DE ${labels[key as keyof typeof labels]}`);
 expect(root.querySelector('#progressTitle')?.textContent).toBe(`DE ${labels.title}`);
 expect(root.querySelector('#progressDisclosure')?.textContent).toBe(`DE ${labels.trendDisclosure}`);
});

test('does nothing when the page has no progress section',()=>{expect(()=>updateProgressStaticLabels(document.createElement('div'),()=>'' )).not.toThrow();});

test('updates available labels when optional retained controls are absent',()=>{const root=document.createElement('div');root.innerHTML='<section id="progressSection"><h3 id="progressTitle"></h3></section>';updateProgressStaticLabels(root,key=>labels[key as keyof typeof labels]);expect(root.querySelector('#progressTitle')?.textContent).toBe(labels.title);});
