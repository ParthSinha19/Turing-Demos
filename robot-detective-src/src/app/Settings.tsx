import {useEffect,useRef,useState} from 'react';
import {useGame} from '../game/GameProvider';
import type {AgeBand,Quality} from '../game/store';
import {BANDS} from './AgeBandPicker';

/** Holding keeps pupils out of the way. It is not security. */
function HoldButton({onHeld}:{onHeld:()=>void}){
  const timer=useRef<number>(),[holding,setHolding]=useState(false);
  const stop=()=>{window.clearTimeout(timer.current);timer.current=undefined;setHolding(false);};
  const start=()=>{if(timer.current)return;setHolding(true);timer.current=window.setTimeout(()=>{stop();onHeld();},2000);};
  useEffect(()=>stop,[]);
  const isKey=(k:string)=>k===' '||k==='Enter';
  return <button className={`btn hold ${holding?'holding':''}`} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
    onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if(isKey(e.key)){e.preventDefault();start();}}} onKeyUp={e=>{if(isKey(e.key))stop();}} onBlur={stop}>
    Teacher notes (hold for 2 seconds)</button>;
}

export function Settings({onTeacher}:{onTeacher:()=>void}){
  const {state,dispatch}=useGame();
  const [confirming,setConfirming]=useState(false),[replayed,setReplayed]=useState(false);
  return <div className="lab">
    <section className="block">
      <label className="field">Age group<select value={state.ageBand??'y56'} onChange={e=>dispatch({type:'setAgeBand',band:e.target.value as AgeBand})}>
        {BANDS.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
      <label className="field">Graphics<select value={state.quality} onChange={e=>dispatch({type:'setQuality',quality:e.target.value as Quality})}>
        <option value="auto">Choose for me</option><option value="low">Low (fastest)</option><option value="medium">Medium</option><option value="high">High</option></select></label>
      <label className="row check"><input type="checkbox" checked={state.reducedMotion} onChange={e=>dispatch({type:'setReducedMotion',value:e.target.checked})}/> Reduce movement</label>
    </section>
    <section className="block">
      <button className="btn" onClick={()=>{dispatch({type:'setTutorial',level:state.level,step:0,done:true});setReplayed(true);}}>Replay tutorial</button>
      {replayed&&<p role="status">The tutorial for your current level will play again.</p>}
    </section>
    <section className="block"><HoldButton onHeld={onTeacher}/></section>
    <section className="block">
      {!confirming?<button className="btn" onClick={()=>setConfirming(true)}>Reset progress</button>:<>
        <p>This deletes your creatures, evidence, notes and solved cases on this device.</p>
        <div className="row"><button className="btn" onClick={()=>setConfirming(false)}>Keep my progress</button>
          <button className="btn btn-danger" onClick={()=>{dispatch({type:'reset'});setConfirming(false);}}>Yes, delete everything</button></div></>}
    </section>
  </div>;
}
