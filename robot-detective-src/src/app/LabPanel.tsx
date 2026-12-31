import {useGame} from '../game/GameProvider';
import type {Scope} from '../game/store';
import type {LevelId} from '../missions';
import {CreatureLab} from '../labs/CreatureLab';
import {FieldNotes} from '../labs/FieldNotes';
import {TestStation} from '../labs/TestStation';
import {TrainingLab} from '../labs/TrainingLab';

export function LabPanel({lab,scope,onScope:setScope,onTravel}:{lab:'creature'|'training'|'test'|'notes';scope:Scope;onScope:(s:Scope)=>void;onTravel:(to:LevelId|'hq')=>void}){
  const {state}=useGame();
  if(lab==='notes')return <FieldNotes/>;
  return <>
    <div className="scope" role="group" aria-label="What are you working on?">
      <button className="btn" aria-pressed={scope!=='sandbox'} onClick={()=>setScope(state.level)}>Case evidence</button>
      <button className="btn" aria-pressed={scope==='sandbox'} onClick={()=>setScope('sandbox')}>My own categories</button>
    </div>
    {lab==='creature'?<CreatureLab key={scope} scope={scope}/>:lab==='training'?<TrainingLab key={scope} scope={scope}/>
      :<TestStation key={scope} scope={scope} onTravel={onTravel}/>}
  </>;
}
