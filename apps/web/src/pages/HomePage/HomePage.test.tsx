/** @jest-environment jsdom */
import '@dryfire/testing/setup';
import {render,screen,fireEvent,cleanup,act} from '@testing-library/react';
import {jest} from '@jest/globals';
import {HomePage} from './HomePage.tsx';
import {loadLocale} from '../../localization/runtime.ts';
afterEach(cleanup);
test('Home presents selected gun and supplied training/accuracy summaries as text',()=>{
 render(<HomePage gunName="<Test>" training="5 / 8 trigger" events={7} accuracy="75%"/>);
 expect(screen.getByText('<Test>')).toBeVisible();expect(document.querySelector('Test')).toBeNull();
 expect(screen.getByText('5 / 8 trigger')).toBeVisible();expect(screen.getByText('7')).toBeVisible();expect(screen.getByText('75%')).toBeVisible();
});
test('Home provides descriptive links to indexable practice guides',()=>{
 render(<HomePage/>);
 expect(screen.getByRole('link',{name:'practice modes'})).toHaveAttribute('href','/practice-modes/');
 expect(screen.getByRole('link',{name:'sequence drill guide'})).toHaveAttribute('href','/sequence-drills-guide/');
 expect(screen.getByRole('link',{name:'trigger click calibration guide'})).toHaveAttribute('href','/trigger-click-calibration-guide/');
});
test('Home actions dispatch one explicit main destination',()=>{
 const onNavigate=jest.fn();render(<HomePage onNavigate={onNavigate}/>);
 for(const name of ['Learn Sounds','Drills','History'])fireEvent.click(screen.getByRole('button',{name:new RegExp(name)}));
 expect(onNavigate.mock.calls).toEqual([['learn'],['drills'],['history']]);
});
test('static defaults and no-gun context preserve the existing visible controls',()=>{
 const {rerender}=render(<HomePage/>);expect(screen.getByText('0 / 32')).toBeVisible();
 for(const name of ['Learn Sounds','Drills','History'])fireEvent.click(screen.getByRole('button',{name:new RegExp(name)}));
 rerender(<HomePage contextHidden/>);expect(document.querySelector('.gun-context')).toHaveClass('hidden');
});
test('home copy follows the selected German locale',async()=>{
 await act(async()=>{await loadLocale('de');});render(<HomePage/>);
 expect(screen.getByRole('heading',{name:'Kostenlose Dry-Fire-Übungen im Browser'})).toBeVisible();
 expect(screen.getByRole('button',{name:/Töne lernen/})).toBeVisible();
 expect(screen.getByText('Trainingsbeispiele')).toBeVisible();
 await act(async()=>{await loadLocale('en');});
});
