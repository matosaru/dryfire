/** @jest-environment jsdom */
import '@testing-library/jest-dom';
import {fireEvent,render,screen} from '@testing-library/react';
import {jest} from '@jest/globals';
import {HistoryDeleteControl} from './index.ts';

test('opens a labelled delete confirmation and keeps cancel separate from confirm',()=>{
 const onOpen=jest.fn(),onConfirm=jest.fn(),onCancel=jest.fn();
 const props={open:false,triggerLabel:'Delete saved session',confirmationLabel:'Delete this session?',confirmLabel:'Confirm delete',cancelLabel:'Cancel delete',groupLabel:'Delete session confirmation',confirmText:'Delete',cancelText:'Cancel',onOpen,onConfirm,onCancel};
 const view=render(<HistoryDeleteControl {...props}/>);
 fireEvent.click(screen.getByRole('button',{name:'Delete saved session'}));expect(onOpen).toHaveBeenCalledTimes(1);
 view.rerender(<HistoryDeleteControl {...props} open/>);
 expect(screen.getByRole('group',{name:'Delete session confirmation'})).toHaveTextContent('Delete this session?');
 fireEvent.click(screen.getByRole('button',{name:'Cancel delete'}));expect(onCancel).toHaveBeenCalledTimes(1);
 fireEvent.click(screen.getByRole('button',{name:'Confirm delete'}));expect(onConfirm).toHaveBeenCalledTimes(1);
});
