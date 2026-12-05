import {jest} from '@jest/globals';
import {createPreferenceState,createPreferenceActions} from '../src/preferenceCoordinator.js';
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};};
function setup(){const state=createPreferenceState(),ports={read:jest.fn(id=>id==='appearance'?{value:'system'}:id==='measurementSystem'?{value:'imperial'}:id==='language'?{value:'de'}:{checked:true}),locked:()=>state.pending,owner:()=> 'a',activeOwner:jest.fn(()=> 'a'),saveDevice:jest.fn(async()=>{}),saveGun:jest.fn(async()=>{}),render:jest.fn(),refresh:jest.fn(),applyTheme:jest.fn(),applyMeasurements:jest.fn(),applyLocale:jest.fn(async()=>{}),reload:jest.fn(async()=>{}),error:jest.fn(),message:jest.fn()};return{state,ports,actions:createPreferenceActions(state,ports)};}
test('pending audio writes preserve the captured previous snapshot and roll back on failure',async()=>{
 const {state,ports,actions}=setup(),write=deferred(),previous=state.audio;ports.saveGun.mockReturnValue(write.promise);
 const pending=actions.audio('noiseFilter','noiseFilter');expect(state.pending).toBe(true);expect(ports.saveGun).toHaveBeenCalledWith('audioPreferences',expect.objectContaining({noiseFilter:true}),'a');expect(previous.noiseFilter).toBe(false);
 write.reject(Error('write failed'));await pending;expect(state.audio).toBe(previous);expect(state.pending).toBe(false);expect(ports.error).toHaveBeenCalledTimes(1);expect(ports.refresh).toHaveBeenCalledTimes(2);
});
test('a completed write cannot replace another gun snapshot and locked inputs do not write',async()=>{
 const {state,ports,actions}=setup(),write=deferred();ports.saveGun.mockReturnValue(write.promise);const pending=actions.audio('noiseFilter','noiseFilter');const changed={noiseFilter:false,autoGain:true};state.audio=changed;ports.activeOwner.mockReturnValue('b');write.resolve();await pending;expect(state.audio).toBe(changed);expect(state.pending).toBe(false);expect(ports.message).not.toHaveBeenCalled();
 state.pending=true;await actions.audio('autoGainControl','autoGain');expect(ports.saveGun).toHaveBeenCalledTimes(1);
});
test('saved audio preference reports a stable message key for the active locale',async()=>{
 const {ports,actions}=setup();await actions.audio('noiseFilter','noiseFilter');expect(ports.message).toHaveBeenCalledWith('audio.savedNotice');
});
test('device failures preserve committed appearance and reload vibration preferences',async()=>{
 const {state,ports,actions}=setup();ports.saveDevice.mockRejectedValue(Error('offline'));await actions.appearance();expect(state.theme).toBe('dark');expect(ports.applyTheme).not.toHaveBeenCalled();
 ports.reload.mockImplementation(async()=>{state.vibration=false;});await actions.vibration();expect(ports.reload).toHaveBeenCalledTimes(1);expect(state.vibration).toBe(false);expect(ports.error).toHaveBeenCalledTimes(2);
 ports.read.mockReturnValue({value:'invalid'});await actions.appearance();expect(ports.saveDevice).toHaveBeenCalledTimes(2);
});
test('measurement units persist as a normalized device preference and refresh visible measurements',async()=>{
 const {state,ports,actions}=setup();expect(state.measurementSystem).toBe('metric');await actions.measurementSystem();
 expect(ports.saveDevice).toHaveBeenCalledWith('measurementSystem','imperial');expect(state.measurementSystem).toBe('imperial');expect(ports.applyMeasurements).toHaveBeenCalledTimes(1);expect(ports.render).toHaveBeenCalledTimes(1);
 ports.read.mockReturnValue({value:'unknown'});await actions.measurementSystem();expect(ports.saveDevice).toHaveBeenCalledTimes(1);
});
test('language changes persist before applying the selected locale and roll back on failure',async()=>{
 const {state,ports,actions}=setup(),audio=state.audio;await actions.language();expect(ports.saveDevice).toHaveBeenCalledWith('language','de');expect(ports.applyLocale).toHaveBeenCalledWith('de');expect(state.language).toBe('de');expect(state.audio).toBe(audio);expect(ports.saveGun).not.toHaveBeenCalled();expect(ports.render).toHaveBeenCalledTimes(1);
 ports.read.mockReturnValue({value:'nl'});ports.applyLocale.mockRejectedValueOnce(Error('locale unavailable'));await actions.language();expect(state.language).toBe('de');expect(ports.saveDevice).toHaveBeenLastCalledWith('language','de');expect(ports.error).toHaveBeenCalledTimes(1);
 ports.read.mockReturnValue({value:'en'});await actions.language();expect(ports.saveDevice).toHaveBeenLastCalledWith('language','en');expect(state.language).toBe('en');
 ports.read.mockReturnValue({value:'fr'});await actions.language();expect(ports.applyLocale).toHaveBeenCalledTimes(4);
});
test('bottom language choice uses the same persisted preference and localized route callback as Settings',async()=>{
 const {state,ports,actions}=setup();await actions.language('nl');
 expect(ports.saveDevice).toHaveBeenCalledWith('language','nl');expect(state.language).toBe('nl');expect(ports.applyLocale).toHaveBeenCalledWith('nl');expect(ports.render).toHaveBeenCalledTimes(1);
});
