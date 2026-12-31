import {useEffect,useId,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

export function Panel({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null),id=useId();
  // Read during render: the page behind is made inert in the same commit, which can drop focus.
  const [opener]=useState(()=>document.activeElement as HTMLElement|null);
  useEffect(()=>{
    ref.current?.focus();
    return ()=>opener?.focus();
  },[opener]);
  // New content in the same panel can remove the focused button; take focus back.
  useEffect(()=>{ref.current?.focus();},[title]);
  function keys(e:KeyboardEvent){
    if(e.key==='Escape'){e.stopPropagation();onClose();return;}
    if(e.key!=='Tab')return;
    const items=ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,textarea,[href],summary,[tabindex="0"]');
    if(!items?.length)return;
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey&&(document.activeElement===first||document.activeElement===ref.current)){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  return <div className="panel" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref} onKeyDown={keys}>
    <header className="panel-head"><h2 id={id}>{title}</h2><button className="btn btn-quiet" onClick={onClose}>Close</button></header>
    <div className="panel-body" tabIndex={0}>{children}</div>
  </div>;
}
