import {LEVELS,type LevelId} from '../missions';
import {LINES} from '../helper/lines';
import {TEACHER_NOTES} from './notes';

const BAND_LABELS={y34:'Years 3–4',y56:'Years 5–6',y78:'Years 7–8'} as const;
const List=({title,items}:{title:string;items:string[]})=><section><h3>{title}</h3><ul>{items.map(i=><li key={i}>{i}</li>)}</ul></section>;

export function TeacherView({place}:{place:'hq'|LevelId}){
  const note=TEACHER_NOTES[place],spoken=place==='hq'?'hq':'academy';
  const lines=LINES.filter(l=>l.place==='any'||(Array.isArray(l.place)?l.place.includes(spoken):l.place===spoken));
  return <article className="teacher">
    <p className="teacher-flag">For teachers. {place==='hq'?'Headquarters':`Mission ${LEVELS[place].number}: ${LEVELS[place].title}`}</p>
    <List title="Curriculum objectives" items={note.objectives}/>
    <List title="Concepts taught" items={note.concepts}/>
    <section><h3>Key vocabulary</h3><dl>{note.vocabulary.map(v=><div key={v.term}><dt>{v.term}</dt><dd>{v.meaning}</dd></div>)}</dl></section>
    <List title="What pupils should understand" items={note.understand}/>
    <List title="What pupils do" items={note.activities}/>
    <List title="Common misconceptions" items={note.misconceptions}/>
    <List title="Discussion questions" items={note.questions}/>
    <section><h3>Differentiation</h3><dl>{(['y34','y56','y78'] as const).map(b=><div key={b}><dt>{BAND_LABELS[b]}</dt><dd>{note.differentiation[b]}</dd></div>)}</dl></section>
    <List title="Lesson length" items={[note.duration]}/>
    <List title="Extension activities" items={note.extensions}/>
    <List title="Assessment opportunities" items={note.assessment}/>
    <section><h3>What the robot says here</h3>
      <table><thead><tr><th>Concept</th><th>Years 3–4</th><th>Years 5–6</th><th>Years 7–8</th></tr></thead>
        <tbody>{lines.map(l=><tr key={l.id}><td>{l.concept}</td><td>{l.text.y34}</td><td>{l.text.y56}</td><td>{l.text.y78}</td></tr>)}</tbody></table></section>
  </article>;
}
