import {useState} from 'react';
import {useGame} from '../game/GameProvider';
import {lazy,Suspense} from 'react';
import {SceneBoundary} from '../world/SceneBoundary';
import {Landing} from './Landing';
import {Loading} from './Loading';

const GameScreen=lazy(()=>import('./GameScreen').then(m=>({default:m.GameScreen})));

export type PanelId='creature'|'training'|'test'|'notes'|'settings'|'teacher'|null;

export default function App(){
  const {state,dispatch,canSave}=useGame();
  const [screen,setScreen]=useState<'landing'|'game'>('landing');
  return <div className={state.reducedMotion?'still':undefined}>
    {!canSave&&<p className="save-warning" role="status">Progress is not being saved on this device. You can still play.</p>}
    <Loading/>
    {screen==='landing'&&<Landing onStart={()=>{
      // Straight to the tutorial: start with the most help, changeable in Settings.
      if(!state.ageBand)dispatch({type:'setAgeBand',band:'y34'});
      setScreen('game');
    }}/>}
    {screen==='game'&&<SceneBoundary fallback={<div className="waiting" role="alert"><p>The game could not load.</p><button className="btn" onClick={()=>location.reload()}>Try again</button></div>}><Suspense fallback={<p className="waiting" role="status">Opening the game…</p>}><GameScreen/></Suspense></SceneBoundary>}
  </div>;
}
