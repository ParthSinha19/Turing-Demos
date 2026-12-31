import {useState,type FormEvent} from 'react';
import {useGame} from '../game/GameProvider';
import type {GameState} from '../game/store';
import {useDiscovered} from './shared';

const WORDS:{term:string;meaning:string;found:(s:GameState)=>boolean}[]=[
  {term:'Feature',meaning:'Something you can observe, such as how many eyes it has.',found:s=>s.collected.length>0},
  {term:'Label',meaning:'The answer you give an example.',found:s=>s.benches[s.level].examples.length>0},
  {term:'Training',meaning:'The robot looks for patterns in labelled examples.',found:s=>!!s.benches[s.level].model},
  {term:'Prediction',meaning:"The robot's best guess about something new.",found:s=>s.stats.predictions>0},
  {term:'Test',meaning:'Checking the robot on examples it did not learn from.',found:s=>!!s.benches[s.level].fairTest||s.completed.length>0},
];
const BADGES:Record<string,string>={'first-clue':'First clue','first-model':'First model','case-closed':'First case closed'};

export function FieldNotes(){
  const {state,dispatch}=useGame();
  const creatures=useDiscovered();
  const [text,setText]=useState('');
  function save(e:FormEvent){e.preventDefault();dispatch({type:'addNote',text});setText('');}
  const words=WORDS.filter(w=>w.found(state));
  return <div className="lab">
    <section className="block">
      <h3>Write it down</h3>
      <form onSubmit={save}>
        <label className="field">Your note<textarea rows={3} maxLength={500} value={text} onChange={e=>setText(e.target.value)} placeholder="I think the robot will… because…"/></label>
        <button className="btn" type="submit" disabled={!text.trim()}>Save note</button>
      </form>
      <ul className="notes">{state.notes.map(n=><li key={n.id}>{n.text}</li>)}</ul>
    </section>
    <section className="block"><h3>Words you have found</h3>
      {words.length?<dl>{words.map(w=><div key={w.term}><dt>{w.term}</dt><dd>{w.meaning}</dd></div>)}</dl>:<p>Explore to collect your first word.</p>}</section>
    <section className="block"><h3>Discoveries</h3><p>{creatures.length?creatures.map(c=>c.name).join(', '):'Nothing discovered yet.'}</p></section>
    <section className="block"><h3>Achievements</h3><p>{state.achievements.length?state.achievements.map(a=>BADGES[a]??a).join(', '):'None yet.'}</p></section>
    <section className="block"><h3>Investigation history</h3>
      {state.journal.length?<ul>{state.journal.map(j=><li key={j.id}>{j.text}</li>)}</ul>:<p>Train your robot to start the history.</p>}</section>
  </div>;
}
