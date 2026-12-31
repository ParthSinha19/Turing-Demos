import {useEffect,useState} from 'react';
import {useGame} from '../game/GameProvider';
import {selectLine,type Place} from './select';
import type {Scope} from '../game/store';

export function HelperBot({place,scope='academy'}:{place:Place;scope?:Scope}){
  const {state}=useGame();
  const band=state.ageBand??'y56';
  const line=selectLine(state,place,scope);
  const eager=band==='y34'||(band==='y56'&&state.stats.failedTests>=2);
  const [open,setOpen]=useState(eager),[hint,setHint]=useState(false);
  useEffect(()=>{setHint(false);if(eager)setOpen(true);},[line.id,eager]);
  return <aside className="helper" aria-label="Your robot">
    {open&&<div className="bubble" aria-live="polite">
      <p>{line.text[band]}</p>
      {hint&&line.hint&&<p className="hint">{line.hint[band]}</p>}
      <div className="row">
        {line.hint&&!hint&&<button className="btn" onClick={()=>setHint(true)}>Give me a hint</button>}
        <button className="btn btn-quiet" onClick={()=>setOpen(false)}>Hide</button>
      </div>
    </div>}
    {!open&&<button className="btn btn-lamp helper-call" onClick={()=>setOpen(true)}>Ask your robot</button>}
  </aside>;
}
