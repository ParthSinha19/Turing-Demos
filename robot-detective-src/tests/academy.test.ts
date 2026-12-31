import {describe,it,expect} from 'vitest';
import {academy,MISSIONS} from '../src/missions';
import {trainClassifier} from '../src/learning/classifiers';
import {evaluate} from '../src/learning/evaluation';
import {FEATURE_KEYS,type Creature,type Example} from '../src/learning/types';

const truth=(c:Creature):Example=>({id:`e-${c.id}`,creature:c,label:academy.familyOf(c.features)});
const vector=(c:Creature)=>FEATURE_KEYS.map(k=>c.features[k]).join('|');
function score(examples:Example[]){
  const predict=trainClassifier(academy.algorithm,examples,academy.families);
  const model={version:1,datasetVersion:1,algorithm:academy.algorithm,trainedAt:'t',examples,categories:academy.families,predict};
  return evaluate(model,academy.testSet.map(creature=>({creature,actual:academy.familyOf(creature.features)})),1).correct;
}
function sampleRuns(runs:number,perFamily:number){
  let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  return Array.from({length:runs},()=>score(academy.families.flatMap(f=>academy.pool.filter(c=>academy.familyOf(c.features)===f.id)
    .map(c=>({c,r:rand()})).sort((a,b)=>a.r-b.r).slice(0,perFamily).map(x=>truth(x.c)))));
}
describe('Detective Academy',()=>{
  it('names families by horn shape',()=>{const f=academy.pool[0].features;
    expect(['none','curved','spiky'].map(horns=>academy.familyOf({...f,horns}))).toEqual(['moon','moss','ember']);});
  it('is perfect when trained on the whole pool',()=>{expect(score(academy.pool.map(truth))).toBe(9);});
  it('fails when taught only one family',()=>{expect(score(academy.pool.filter(c=>academy.familyOf(c.features)==='moon').map(truth))).toBe(3);});
  it('is usually passable with four examples per family',()=>{expect(sampleRuns(100,4).filter(s=>s>=academy.passMark).length).toBeGreaterThanOrEqual(80);});
  it('has six pool and three test creatures per family, all distinct',()=>{
    expect(academy.pool).toHaveLength(18);expect(academy.testSet).toHaveLength(9);
    for(const f of academy.families){expect(academy.pool.filter(c=>academy.familyOf(c.features)===f.id)).toHaveLength(6);
      expect(academy.testSet.filter(c=>academy.familyOf(c.features)===f.id)).toHaveLength(3);}
    const all=[...academy.pool,...academy.testSet];
    expect(new Set(all.map(vector)).size).toBe(27);expect(new Set(all.map(c=>c.name)).size).toBe(27);expect(new Set(all.map(c=>c.id)).size).toBe(27);
  });
  it('lists six missions with every level open',()=>{expect(MISSIONS.map(m=>m.number)).toEqual([1,2,3,4,5,6]);
    expect(MISSIONS.filter(m=>m.available).map(m=>m.id)).toEqual(['academy','lookalikes','laboratory','caves','islands','final']);});
});
