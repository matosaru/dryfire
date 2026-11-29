import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {PracticePage} from '../pages/PracticePage';
import {SequencePage} from '../pages/SequencePage';
import {PracticeGuidePage} from '../pages/PracticeGuidePage';
import {LocalizationProvider} from '../localization/react.ts';
import english from '../localization/generated/catalog.en.ts';
/** Trusted build-only numeric slots are expanded by the existing compiler. */
export function renderSessionPage(id:'practice'|'session'|'practiceGuide'){
 const page=id==='practice'?<PracticePage/>:id==='session'?<SequencePage/>:<PracticeGuidePage/>;
 // These shells are emitted before the browser loads its async message chunk.
 // Keep the default English document useful and stable until route localization.
 return renderToStaticMarkup(createElement(LocalizationProvider,{value:{locale:'en',catalog:english},children:page}));
}
