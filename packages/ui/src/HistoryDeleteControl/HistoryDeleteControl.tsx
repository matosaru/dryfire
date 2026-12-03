import './HistoryDeleteControl.css';
export type HistoryDeleteControlProps={
 open:boolean;
 triggerLabel:string;
 confirmationLabel:string;
 confirmLabel:string;
 cancelLabel:string;
 groupLabel:string;
 confirmText:string;
 cancelText:string;
 disabled?:boolean;
 onOpen:()=>void;
 onConfirm:()=>void;
 onCancel:()=>void;
};

/** Accessible inline confirmation shared by individual History delete actions. */
export function HistoryDeleteControl({open,triggerLabel,confirmationLabel,confirmLabel,cancelLabel,groupLabel,confirmText,cancelText,disabled=false,onOpen,onConfirm,onCancel}:HistoryDeleteControlProps){
 return open
  ? <div className="history-delete-confirm" role="group" aria-label={groupLabel}>
     <span>{confirmationLabel}</span>
     <button type="button" className="button danger" disabled={disabled} aria-label={confirmLabel} onClick={onConfirm}>{confirmText}</button>
     <button type="button" className="button secondary" disabled={disabled} aria-label={cancelLabel} onClick={onCancel}>{cancelText}</button>
    </div>
  : <button type="button" className="history-delete-button" disabled={disabled} aria-label={triggerLabel} onClick={onOpen}>{confirmText}</button>;
}
