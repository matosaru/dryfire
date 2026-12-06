/** @jest-environment jsdom */
import '@dryfire/testing/setup';
import { jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BottomNavigation } from './BottomNavigation.tsx';

test('the four primary navigation buttons retain their vocabulary, order and exact destination callbacks', async () => {
  const onNavigate = jest.fn();
  render(<BottomNavigation onNavigate={onNavigate} />);
  const buttons = screen.getAllByRole('button');
  expect(buttons.map(node => node.textContent)).toEqual(['Home', 'Learn', 'Drills', 'History']);
  for (const button of buttons) await userEvent.setup().click(button);
  expect(onNavigate.mock.calls).toEqual([['home'], ['learn'], ['drills'], ['history']]);
  expect(document.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(4);
});

test.each(['home', 'learn', 'drills', 'recognize', 'history', 'session', 'practice', 'practiceGuide', 'settings', 'about', 'contact', 'guns', 'gunSetup'])('%s selects only its existing main-navigation parent', view => {
  render(<BottomNavigation view={view} />);
  const expected = ['session', 'practice', 'practiceGuide'].includes(view) ? 'drills' : view;
  for (const button of screen.getAllByRole('button')) {
    const current = button.getAttribute('data-view') === expected;
    expect(button.getAttribute('aria-current')).toBe(current ? 'page' : null);
    expect(button.classList.contains('active')).toBe(current);
  }
});

test('disabled/loading navigation cannot fire callbacks and preserves focused nodes on a route update', async () => {
  const onNavigate = jest.fn();
  const { rerender } = render(<BottomNavigation disabled onNavigate={onNavigate} />);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Drills' }));
  expect(onNavigate).not.toHaveBeenCalled();
  rerender(<BottomNavigation view="learn" onNavigate={onNavigate} />);
  await userEvent.setup().tab(); await userEvent.setup().keyboard('{Enter}');
  expect(onNavigate).toHaveBeenLastCalledWith('home');
  const focused = document.activeElement;
  rerender(<BottomNavigation view="practiceGuide" onNavigate={onNavigate} />);
  expect(document.activeElement).toBe(focused);
});

test('prerendered navigation does not require application services', async () => {
  render(<BottomNavigation />);
  await userEvent.setup().click(screen.getByRole('button', { name: 'Learn' }));
});

test('language selector displays the active locale, exposes translated accessible name and emits supported choices',async()=>{
 const onLocaleChange=jest.fn(),view=render(<BottomNavigation locale="de" languageLabel="Sprache" onLocaleChange={onLocaleChange}/>);
 const select=view.getByRole('combobox',{name:'Sprache'});
 expect(select).toHaveValue('de');expect(view.container.querySelector('.language-code')).toHaveTextContent('DE');
 expect([...select.querySelectorAll('option')].map(option=>option.textContent)).toEqual(['English','Deutsch','Nederlands']);
 await userEvent.setup().selectOptions(select,'nl');expect(onLocaleChange).toHaveBeenCalledWith('nl');
 expect(view.container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(5);
});

test('language selector follows the shared navigation lock without being marked as a route',()=>{
 const view=render(<BottomNavigation locale="en" disabled/>),select=view.getByRole('combobox',{name:'Language'});
 expect(select).toBeDisabled();expect(select).not.toHaveAttribute('aria-current');
});

test('static localized pages get a reusable link-based language menu with equivalent destinations',async()=>{
 const hrefs={en:'/home/',de:'/de/',nl:'/nl/'};
 const view=render(<BottomNavigation locale="nl" languageLabel="Taal" languageOptions={{en:'English',de:'Deutsch',nl:'Nederlands'}} languageLinks={hrefs}/>);
 const menu=view.getByRole('group',{name:'Taal'});
 expect(view.container.querySelector('.tabs')).toHaveClass('tabs-with-language');
 expect(view.queryByRole('combobox')).toBeNull();
 expect(view.getByRole('link',{name:'English'})).toHaveAttribute('href','/home/');
 expect(view.getByRole('link',{name:'Deutsch'})).toHaveAttribute('href','/de/');
 expect(view.getByRole('link',{name:'Nederlands'})).toHaveAttribute('href','/nl/');
 expect(view.getByRole('link',{name:'Nederlands'})).toHaveAttribute('aria-current','page');
 await userEvent.setup().click(view.getByText('NL'));
 expect(menu.closest('details')).toHaveAttribute('open');
});

test('public navigation links keep the four-column layout and selected-item semantics',()=>{const hrefs={home:'/app/',learn:'/app/learn/',drills:'/app/drills/',history:'/app/history/'};const v=render(<BottomNavigation view="practice" hrefs={hrefs}/>);expect(v.container.querySelector('.tabs')).not.toHaveClass('tabs-with-language');expect(v.getByRole('link',{name:'Drills'})).toHaveAttribute('aria-current','page');expect(v.getByRole('link',{name:'Home'})).toHaveAttribute('href','/app/');expect(v.queryByRole('button')).toBeNull();});
