import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import type {Creature} from '../learning/types';
import {FamilyFiles,Features,Witnesses} from '../labs/shared';

export function ScanCard({creature,onClose}:{creature:Creature;onClose:()=>void}){
  const {state,dispatch}=useGame();
  const bench=state.benches[state.level],label=bench.examples.find(e=>e.creature.id===creature.id)?.label;
  return <aside className="scan-card" aria-label={`Scan of ${creature.name}`}>
    <header><h2>{creature.name}</h2><button className="btn btn-quiet" onClick={onClose}>Close scan</button></header>
    <CreatureArt creature={creature} size={130}/>
    <Features creature={creature}/>
    <Witnesses creatureId={creature.id} level={state.level}/>
    <p>Which family do you think this is?</p>
    <div className="row">{bench.categories.map(c=><button key={c.id} className="btn btn-label" style={{borderColor:c.colour}} aria-pressed={label===c.id}
      aria-label={`Label ${creature.name} as ${c.name}`} onClick={()=>dispatch({type:'label',scope:state.level,creatureId:creature.id,categoryId:c.id})}>{label===c.id?'✓ ':''}{c.name}</button>)}</div>
    <FamilyFiles level={state.level}/>
  </aside>;
}
