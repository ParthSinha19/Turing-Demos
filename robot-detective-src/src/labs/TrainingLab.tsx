import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import {isStale,type Scope} from '../game/store';
import {FEATURE_KEYS,type Algorithm} from '../learning/types';
import {canChooseClues,isLevel} from '../missions';
import {FEATURE_LABELS} from '../learning/creatures';
import {SandboxCategories,Witnesses} from './shared';

export function TrainingLab({scope}:{scope:Scope}){
  const {state,dispatch}=useGame();
  const bench=state.benches[scope],{categories,examples,model,ignore}=bench;
  const patterns=new Map<string,Set<string>>();
  examples.forEach(e=>{const key=FEATURE_KEYS.map(k=>e.creature.features[k]).join('|');patterns.set(key,(patterns.get(key)??new Set()).add(e.label));});
  const conflicts=[...patterns.values()].filter(s=>s.size>1).length;
  const few=examples.length?categories.filter(c=>examples.filter(e=>e.label===c.id).length<2):[];
  const status=!model?'Your robot has not been trained yet.':isStale(bench)?'Your evidence or method changed. Train again.':`Model ${model.version} is up to date. It learned from ${model.examples.length} examples.`;
  return <div className="lab">
    <SandboxCategories scope={scope}/>
    <section className="block">
      <h3>Evidence your robot will learn from</h3>
      {!examples.length&&<p>Nothing labelled yet. Label creatures in the Creature Lab first.</p>}
      {categories.map(c=>{
        const mine=examples.filter(e=>e.label===c.id);
        return <div className="group" key={c.id} style={{borderColor:c.colour}}>
          <h4>{c.name} <span className="count">{mine.length}</span></h4>
          <ul>{mine.map(e=><li key={e.id} className="row">
            {isLevel(scope)&&<Witnesses creatureId={e.creature.id} level={scope}/>}
            <CreatureArt creature={e.creature} size={52}/><span className="grow">{e.creature.name}</span>
            <select aria-label={`Family for ${e.creature.name}`} value={e.label} onChange={ev=>dispatch({type:'label',scope,creatureId:e.creature.id,categoryId:ev.target.value})}>
              {categories.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select>
            <button className="btn btn-quiet" aria-label={`Remove ${e.creature.name}`} onClick={()=>dispatch({type:'unlabel',scope,creatureId:e.creature.id})}>Remove</button>
          </li>)}</ul>
        </div>;
      })}
      {few.length>0&&<p className="warn">Fewer than two examples: {few.map(c=>c.name).join(', ')}.</p>}
      {conflicts>0&&<p className="warn">Identical creatures have different labels. Your robot cannot tell them apart.</p>}
    </section>
    <section className="block">
      {(canChooseClues(scope)||state.ageBand==='y78'&&scope!=='islands')&&<fieldset className="clues">
        <legend>Which clues may your robot use?</legend>
        {FEATURE_KEYS.map(k=><label key={k} className="row check"><input type="checkbox" checked={!ignore.includes(k)} onChange={()=>dispatch({type:'toggleFeature',scope,feature:k})}/> {FEATURE_LABELS[k]}</label>)}
      </fieldset>}
      {(state.ageBand==='y78'||bench.algorithm!=='tree')&&<label className="field">Method
        <select value={bench.algorithm} onChange={e=>dispatch({type:'setAlgorithm',scope,algorithm:e.target.value as Algorithm})}>
          <option value="tree">Decision tree (asks about one feature at a time)</option>
          <option value="knn">Nearest neighbour (compares with similar examples)</option>
        </select></label>}
      <button className="btn btn-lamp" data-tutorial="train" onClick={()=>dispatch({type:'train',scope})}>Train robot</button>
      <p role="status">{state.lastEvent?.type==='blocked'&&state.lastEvent.reason==='empty'&&state.lastEvent.scope===scope?'Label at least one creature before training.':status}</p>
    </section>
  </div>;
}
