/** @jest-environment jsdom */
import '@dryfire/testing/setup';
import {localizeRetainedSetup,registerRetainedSetupLocalization} from './retainedSetup';

test('retained setup localization safely handles absent optional markup for both forms',()=>{
 const root=document.createElement('section');
 expect(()=>localizeRetainedSetup(root,'practice')).not.toThrow();
 expect(()=>localizeRetainedSetup(root,'sequence')).not.toThrow();
});

test('retained setup registration returns a safe locale subscription cleanup',()=>{
 const root=document.createElement('section');
 const dispose=registerRetainedSetupLocalization(root,'sequence');
 expect(dispose).toEqual(expect.any(Function));
 expect(()=>dispose()).not.toThrow();
});
