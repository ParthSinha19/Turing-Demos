import {useEffect,useState} from 'react';
import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import {LEVELS} from '../missions';
import {TUTORIALS} from './steps';

export function Tutorial(){
  const {state,dispatch}=useGame();
  const level=state.level,steps=TUTORIALS[level];
  const {step:index,done:replay}=state.tutorials[level]??{step:0,done:false},step=steps[index];
  const [small,setSmall]=useState(false);
  const go=(n:number)=>dispatch({type:'setTutorial',level,step:n,done:replay||n>=steps.length});
  const finished=!!step&&!replay&&step.done(state);
  useEffect(()=>{if(finished)go(index+1);});
  // Point at the controls for this step without blocking anything else.
  useEffect(()=>{
    if(!step?.target||small)return;
    const found=step.target.split(' ').flatMap(id=>Array.from(document.querySelectorAll(`[data-tutorial="${id}"]`)));
    found.forEach(el=>el.classList.add('tutorial-target'));
    return ()=>found.forEach(el=>el.classList.remove('tutorial-target'));
  });
  if(!step)return null;
  if(small)return <button className="btn btn-lamp tutorial-call" onClick={()=>setSmall(false)}>Show tutorial</button>;
  const demo=step.demo,example=LEVELS[level].pool[0];
  return <aside className="tutorial" aria-label="Tutorial">
    <p className="tutorial-count">Step {index+1} of {steps.length}</p>
    <h2>{step.title}</h2>
    <p aria-live="polite">{step.text[state.ageBand??'y56']}</p>
    {demo&&<div className="demo">
      <figure className="demo-wrong"><CreatureArt creature={example} size={56}/><figcaption><strong>✗ Not like this</strong> {demo.wrong} {demo.why}</figcaption></figure>
      <figure className="demo-right"><CreatureArt creature={example} size={56}/><figcaption><strong>✓ Do this</strong> {demo.right}</figcaption></figure>
    </div>}
    <div className="row">
      {(step.manual||replay)&&<button className="btn btn-lamp" onClick={()=>go(index+1)}>Next</button>}
      {replay&&index>0&&<button className="btn" onClick={()=>go(index-1)}>Back</button>}
      <button className="btn btn-quiet" onClick={()=>setSmall(true)}>Minimise</button>
      {replay&&<button className="btn btn-quiet" onClick={()=>go(steps.length)}>Skip tutorial</button>}
    </div>
  </aside>;
}
