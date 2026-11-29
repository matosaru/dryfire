import {interpolateShellMessage,labelsFor} from './renderAppShell';
import type {Catalog} from '../localization/runtime.ts';

test('shell message interpolation substitutes supplied values and leaves missing optional values blank',()=>{
 expect(interpolateShellMessage('Copyright {{year}} · {{owner}}',{year:2026})).toBe('Copyright 2026 · ');
 expect(interpolateShellMessage('Optional {{owner}}')).toBe('Optional ');
});

test('shell label generation rejects missing shared messages',()=>{
 expect(()=>labelsFor({common:{}} as Catalog)).toThrow('Missing shared shell message: header.home');
});
