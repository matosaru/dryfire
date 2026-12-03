import {renderSessionPage} from './renderSessionPages.tsx';

test.each([
 ['practice','Start Practice'],
 ['session','Start Session'],
 ['practiceGuide','SIMULATED EXAMPLE · NO LIVE MICROPHONE · NOTHING IS SAVED'],
] as const)('static %s shell is readable before the browser locale chunk loads',(_id,expected)=>{
 const html=renderSessionPage(_id);
 expect(html).toContain(expected);
 expect(html).not.toContain('⟦');
});
