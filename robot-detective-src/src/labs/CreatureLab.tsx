import {useState,type FormEvent} from 'react';
import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import type {Scope} from '../game/store';
import {FEATURE_LABELS,FEATURE_OPTIONS,newId} from '../learning/creatures';
import {FEATURE_KEYS,type CreatureFeatures} from '../learning/types';
import {AlienSort} from './AlienSort';
import {LEVELS} from '../missions';
import {FamilyFiles,Features,SandboxCategories,useDiscovered,Witnesses} from './shared';

const DEFAULT_LOOK:CreatureFeatures={colour:'violet',eyes:'two',antennae:'one',horns:'none',tail:'curly',pattern:'spots',body:'round',limbs:'four'};

export function CreatureLab({scope}:{scope:Scope}){
  const {state,dispatch}=useGame();
  const creatures=useDiscovered(),bench=state.benches[scope];
  const unlockedSort=scope!=='sandbox'&&state.completed.includes(scope);
  const [name,setName]=useState(''),[look,setLook]=useState(DEFAULT_LOOK);
  function create(e:FormEvent){
    e.preventDefault();
    dispatch({type:'addCreature',creature:{id:newId('custom'),name:name.trim()||'Mystery creature',features:{...look}}});
    setName('');
  }
  return <div className="lab">
    <SandboxCategories scope={scope}/>
    {/* The challenge comes first once earned, so nobody has to scroll for it. */}
    {scope!=='sandbox'&&unlockedSort&&<AlienSort level={scope}/>}
    {scope!=='sandbox'&&<div className="block"><FamilyFiles level={scope}/></div>}
    {scope!=='sandbox'&&LEVELS[scope].expedition&&<section className="block">
      <h3>The far island</h3>
      {state.explored.includes(scope)?<p>You have sailed there. New creatures are waiting to be scanned.</p>
        :<><p>So far you have only met creatures from one island.</p><button className="btn btn-lamp" onClick={()=>dispatch({type:'explore'})}>Sail to the far island</button></>}
    </section>}
    <section className="block" data-tutorial="collect">
      <h3>Your collection ({creatures.length})</h3>
      {!creatures.length&&<p>No creatures yet. Walk up to one and scan it.</p>}
      <ul className="specimens">{creatures.map((c,i)=>{
        const label=bench.examples.find(e=>e.creature.id===c.id)?.label;
        return <li key={c.id}>
          <CreatureArt creature={c} size={104}/>
          <div>
            <h4>{c.name}</h4>
            {scope!=='sandbox'&&<Witnesses creatureId={c.id} level={scope}/>}
            {state.custom.some(x=>x.id===c.id)&&<button className="btn btn-quiet" aria-label={`Delete ${c.name}`} onClick={()=>dispatch({type:'removeCreature',creatureId:c.id})}>Delete</button>}
            <details><summary>Look closely</summary><Features creature={c}/></details>
            <div className="row" data-tutorial={i===0?'label':undefined}>{bench.categories.map(cat=>
              <button key={cat.id} className="btn btn-label" style={{borderColor:cat.colour}} aria-pressed={label===cat.id}
                aria-label={`Label ${c.name} as ${cat.name}`} onClick={()=>dispatch({type:'label',scope,creatureId:c.id,categoryId:cat.id})}>
                {label===cat.id?'✓ ':''}{cat.name}</button>)}</div>
            {!bench.categories.length&&<p>Add a category first.</p>}
          </div>
        </li>;
      })}</ul>
    </section>
    {scope!=='sandbox'&&!unlockedSort&&<AlienSort level={scope}/>}
    <details className="block">
      <summary>Invent your own creature</summary>
      <form className="creator" onSubmit={create}>
        <CreatureArt creature={{name:name||'New creature',features:look}} size={140}/>
        <label className="field">Creature name<input value={name} maxLength={32} onChange={e=>setName(e.target.value)}/></label>
        {FEATURE_KEYS.map(k=><label className="field" key={k}>{FEATURE_LABELS[k]}
          <select value={look[k]} onChange={e=>setLook({...look,[k]:e.target.value})}>{FEATURE_OPTIONS[k].map(v=><option key={v} value={v}>{FEATURE_LABELS[v]}</option>)}</select></label>)}
        <button className="btn" type="submit">Add to collection</button>
      </form>
    </details>
  </div>;
}
