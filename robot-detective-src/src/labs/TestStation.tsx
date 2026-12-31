import {useState} from 'react';
import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import {isStale,predictFor,totalPoints,truthFor,type Scope} from '../game/store';
import {FEATURE_LABELS} from '../learning/creatures';
import {FEATURE_KEYS,type FeatureKey} from '../learning/types';
import {explainPrediction} from '../helper/explain';
import {isLevel,LEVEL_IDS,LEVELS,starsFor,type LevelId} from '../missions';
import {familyName,useDiscovered} from './shared';

export function TestStation({scope,onTravel}:{scope:Scope;onTravel?:(to:LevelId|'hq')=>void}){
  const {state,dispatch}=useGame();
  const creatures=useDiscovered(),bench=state.benches[scope],band=state.ageBand??'y56';
  const [chosen,setChosen]=useState(''),[asked,setAsked]=useState(''),[judged,setJudged]=useState<boolean|null>(null);
  const creature=creatures.find(c=>c.id===chosen)??creatures[0];
  const stamp=creature?`${creature.id}:${bench.model?.version}:${bench.datasetVersion}:${bench.algorithm}`:'';
  const prediction=creature&&asked===stamp?predictFor(state,scope,creature):null;
  const truth=creature?truthFor(scope,creature):null;
  const blocked=!bench.model?'Train your robot first.':isStale(bench)?'Your evidence or method changed. Train again before testing.':'';
  function ask(){
    if(!creature)return;
    dispatch({type:'predict',scope,creatureId:creature.id});
    setAsked(stamp);setJudged(null);
  }
  const result=bench.fairTest;
  const mission=isLevel(scope)?LEVELS[scope]:null;
  const earned=mission&&result?starsFor(result.correct,result.total,mission.passMark):0;
  // The last case is not finished until the rule has been explained.
  const explain=scope==='final'&&earned>0&&!state.completed.includes('final');
  const stars=explain?0:earned;
  const [picked,setPicked]=useState<FeatureKey[]>([]);
  const next=mission?LEVEL_IDS[LEVEL_IDS.indexOf(scope as LevelId)+1]:undefined;
  return <div className="lab">
    <section className="block" data-tutorial="test">
      <h3>Try one creature</h3>
      {!creature?<p>Discover a creature first.</p>:<>
        <CreatureArt creature={creature} size={150}/>
        <label className="field">Creature to test<select value={creature.id} onChange={e=>setChosen(e.target.value)}>
          {creatures.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button className="btn btn-lamp" onClick={ask}>Ask the robot</button>
      </>}
      {blocked&&<p role="status">{blocked}</p>}
      {prediction&&<div className="finding" aria-live="polite">
        <p className="guess">I think this is {familyName(bench.categories,prediction.label)}.</p>
        <p>{explainPrediction(prediction,band,bench.categories)}</p>
        {truth!==null&&(judged===null?<div className="row">
          <button className="btn" onClick={()=>setJudged(true)}>The robot is right</button>
          <button className="btn" onClick={()=>setJudged(false)}>The robot is wrong</button>
        </div>:<p><strong>It belongs to {familyName(bench.categories,truth)}.</strong> {judged===(truth===prediction.label)?'You judged it correctly.':'Look at it again. What clue decides the family?'}</p>)}
      </div>}
    </section>
    {mission&&<section className="block" data-tutorial="fair-test">
      <h3>Fair test</h3>
      <p>Nine hidden creatures your robot never learns from. Get {mission.passMark} right to pass the level.</p>
      <button className="btn btn-lamp" onClick={()=>dispatch({type:'runFairTest',scope})}>Run fair test</button>
      {band!=='y34'&&bench.history.length>1&&<table className="matrix"><caption>Your attempts</caption>
        <thead><tr><th scope="col">Attempt</th><th scope="col">Examples</th><th scope="col">Correct</th></tr></thead>
        <tbody>{bench.history.map((h,i)=><tr key={i}><th scope="row">{i+1}</th><td>{h.examples}</td><td>{h.correct} of 9</td></tr>)}</tbody></table>}
      {result&&<>
        <p className="guess" role="status">{result.correct} of {result.total} correct</p>
        {explain&&<fieldset className="clues">
          <legend>You passed the test. Now explain it: which two clues decide the family?</legend>
          {FEATURE_KEYS.map(k=><label key={k} className="row check"><input type="checkbox" checked={picked.includes(k)}
            onChange={()=>setPicked(picked.includes(k)?picked.filter(f=>f!==k):[...picked,k])}/> {FEATURE_LABELS[k]}</label>)}
          <button className="btn btn-lamp" disabled={picked.length!==2} onClick={()=>dispatch({type:'conclude',features:picked})}>Give my answer</button>
          {state.lastEvent?.type==='wrong-conclusion'&&<p role="status">Not quite. Test creatures that differ in one clue only, then try again.</p>}
        </fieldset>}
        {stars>0&&<div className="level-up" role="group" aria-label="Level complete">
          <p className="stars" aria-label={`${stars} of 3 stars`}>{'★'.repeat(stars)}<span>{'★'.repeat(3-stars)}</span></p>
          <p><strong>Level {mission.number} complete!</strong> +{result.correct*10} points</p>
          {next?<button className="btn btn-lamp btn-big" onClick={()=>onTravel?.(next)}>Travel to {LEVELS[next].title}</button>
            :<><p className="guess">All six cases solved. The detective network is working again!</p><p>Final score: {totalPoints(state)} points</p><button className="btn btn-lamp" onClick={()=>onTravel?.('hq')}>Back to Headquarters</button></>}
        </div>}
        <ul className="results">{result.predictions.map(p=><li key={p.creature.id}>
          <CreatureArt creature={p.creature} size={64}/>
          <span>{p.correct?'✓ Right':'✗ Wrong'}: robot said {familyName(bench.categories,p.predicted)}{p.correct?'':`, it is ${familyName(bench.categories,p.actual)}`}</span>
        </li>)}</ul>
        {band==='y78'&&<table className="matrix"><caption>Rows are the real family, columns are the robot's answer</caption>
          <thead><tr><th/>{bench.categories.map(c=><th key={c.id} scope="col">{c.name}</th>)}</tr></thead>
          <tbody>{bench.categories.map(c=><tr key={c.id}><th scope="row">{c.name}</th>{bench.categories.map(p=><td key={p.id}>{result.matrix[c.id]?.[p.id]??0}</td>)}</tr>)}</tbody></table>}
      </>}
    </section>}
  </div>;
}
