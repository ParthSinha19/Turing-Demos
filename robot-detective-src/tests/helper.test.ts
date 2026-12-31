import {describe,it,expect} from 'vitest';
import {explainPrediction,selectLine,LINES} from '../src/helper/select';
import {gameReducer,initialState,modelOf,type Action,type GameState} from '../src/game/store';
import {academy} from '../src/missions';

const run=(actions:Action[],from:GameState=initialState())=>actions.reduce(gameReducer,from);
const pool=academy.pool;
const label=(i:number,right=true):Action=>{const c=pool[i],truth=academy.familyOf(c.features);
  return {type:'label',scope:'academy',creatureId:c.id,categoryId:right?truth:academy.families.find(f=>f.id!==truth)!.id};};
const all=pool.map((_,i)=>label(i));
const train:Action={type:'train',scope:'academy'};
const moonOnly=pool.map((c,i)=>academy.familyOf(c.features)==='moon'?label(i):null).filter(Boolean) as Action[];

describe('helper lines',()=>{
  const cases:[string,Action[],Parameters<typeof selectLine>[1]][]=[
    ['welcome',[],'hq'],
    ['collect',[],'academy'],
    ['first-label',[label(0)],'training'],
    ['wrong-label',[label(0,false)],'training'],
    ['one-family',[...moonOnly,train],'training'],
    ['unbalanced',[...moonOnly,label(1),label(2),train],'training'],
    ['untrained',[{type:'predict',scope:'academy',creatureId:pool[0].id}],'test'],
    ['stale',[...all,train,{type:'unlabel',scope:'academy',creatureId:pool[0].id},{type:'runFairTest',scope:'academy'}],'test'],
    ['seen-before',[...all,train,{type:'predict',scope:'academy',creatureId:pool[0].id}],'test'],
    ['failed-test',[...moonOnly,train,{type:'runFairTest',scope:'academy'}],'test'],
    ['solved',[...all,train,{type:'runFairTest',scope:'academy'}],'test'],
  ];
  it.each(cases)('picks %s',(id,actions,place)=>{expect(selectLine(run(actions),place).id).toBe(id);});
  it('always has something to say',()=>{
    for(const place of ['hq','academy','creature','training','test','notes','settings','teacher'] as const)expect(selectLine(initialState(),place).id).toBeTruthy();
  });
  it('speaks to all three age groups',()=>{
    for(const line of LINES)for(const band of ['y34','y56','y78'] as const){
      expect(line.text[band].length).toBeGreaterThan(0);if(line.hint)expect(line.hint[band].length).toBeGreaterThan(0);}
  });
  it('never says which family a creature is in',()=>{
    const text=JSON.stringify(LINES.map(l=>[l.text,l.hint]));
    for(const c of pool)for(const f of academy.families)expect(text).not.toMatch(new RegExp(`${c.name}[^.]*${f.name}`));
  });
  it('explains a tree prediction with the clue it used',()=>{
    const s=run([...all,train]),p=modelOf(s.benches.academy)!.predict(pool[0].features);
    for(const band of ['y34','y56','y78'] as const)expect(explainPrediction(p,band,academy.families).toLowerCase()).toContain('horns');
  });
});
