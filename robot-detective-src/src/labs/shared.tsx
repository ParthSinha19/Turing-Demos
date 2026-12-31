import {useState,type FormEvent} from 'react';
import {CreatureArt} from '../components/CreatureArt';
import {LEVELS,type LevelId} from '../missions';
import {useGame} from '../game/GameProvider';
import {findCreature,type Scope} from '../game/store';
import {FEATURE_LABELS} from '../learning/creatures';
import {FEATURE_KEYS,type Category,type Creature} from '../learning/types';

export const familyName=(categories:Category[],id:string)=>categories.find(c=>c.id===id)?.name??'no family';

export function useDiscovered():Creature[]{
  const {state}=useGame();
  const {pool:home,expedition=[]}=LEVELS[state.level],pool=[...home,...expedition];
  // This level's discoveries, a child's own inventions, and anything already filed here.
  const ids=new Set([...state.benches[state.level].examples.map(e=>e.creature.id),
    ...state.collected.filter(id=>pool.some(c=>c.id===id)||state.custom.some(c=>c.id===id))]);
  return [...ids].map(id=>findCreature(state,id)).filter((c):c is Creature=>!!c);
}

export function Features({creature}:{creature:Creature}){
  return <dl className="features">{FEATURE_KEYS.map(k=><div key={k}><dt>{FEATURE_LABELS[k]}</dt><dd>{FEATURE_LABELS[creature.features[k]]}</dd></div>)}</dl>;
}

export function FamilyFiles({level='academy'}:{level?:LevelId}){
  const mission=LEVELS[level];
  return <section className="files">
    <h3>Family files</h3>
    <p>These creatures are already identified. What do the two in each family share?</p>
    {mission.families.map(f=><div key={f.id} className="file" role="group" aria-label={`Known ${f.name}`} style={{borderColor:f.colour}}>
      <strong>{f.name}</strong>
      {mission.guides.filter(c=>mission.familyOf(c.features)===f.id).map(c=><CreatureArt key={c.id} creature={c} size={64}/>)}
    </div>)}
  </section>;
}

/** Both sides of a disputed record. */
export function Witnesses({creatureId,level}:{creatureId:string;level:LevelId}){
  const mission=LEVELS[level],claims=mission.witnesses?.[creatureId];
  if(!claims)return null;
  const name=(id:string)=>familyName(mission.families,id);
  // Alphabetical, so the order says nothing about who is right.
  const [a,b]=claims.map(name).sort();
  return <p className="witnesses">One witness says {a}, another says {b}.</p>;
}

export function SandboxCategories({scope}:{scope:Scope}){
  const {state,dispatch}=useGame();
  const [name,setName]=useState(''),[colour,setColour]=useState('#5426b5');
  if(scope!=='sandbox')return null;
  function add(e:FormEvent){e.preventDefault();dispatch({type:'addCategory',name,colour});setName('');}
  return <section className="block">
    <h3>Your categories</h3>
    <ul className="chips">{state.benches.sandbox.categories.map(c=><li key={c.id} style={{borderColor:c.colour}}>{c.name}
      <button className="chip-x" aria-label={`Delete ${c.name}`} onClick={()=>dispatch({type:'removeCategory',id:c.id})}>×</button></li>)}</ul>
    <form className="row" onSubmit={add}>
      <label className="field">New category name<input value={name} maxLength={28} onChange={e=>setName(e.target.value)}/></label>
      <label className="field">Colour<input type="color" value={colour} onChange={e=>setColour(e.target.value)}/></label>
      <button className="btn" type="submit">Add category</button>
    </form>
  </section>;
}
