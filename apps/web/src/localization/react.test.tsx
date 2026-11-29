/** @jest-environment jsdom */
import '@dryfire/testing/setup';
import {jest} from '@jest/globals';

test('roots mounted while the English catalog loads refresh when its messages arrive',async()=>{
 await jest.isolateModulesAsync(async()=>{
  const [{act,createElement},{createRoot},{useLocaleMessages},{loadLocale}]=await Promise.all([
   import('react'),import('react-dom/client'),import('./react.ts'),import('./runtime.ts'),
  ]);
  function Probe(){const {t}=useLocaleMessages('practice-guide');return createElement('p',null,t('exampleDisclosure'));}
  const host=document.createElement('div');document.body.append(host);Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  const root=createRoot(host);
  try{
   await act(async()=>{root.render(createElement(Probe));});
   expect(host.textContent).toContain('⟦practice-guide.exampleDisclosure⟧');
   await act(async()=>{await loadLocale('en');});
   expect(host.textContent).toBe('SIMULATED EXAMPLE · NO LIVE MICROPHONE · NOTHING IS SAVED');
  }finally{
   await act(async()=>{root.unmount();});
   host.remove();
  }
 });
});
