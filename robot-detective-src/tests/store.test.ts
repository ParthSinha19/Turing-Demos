import {describe,it,expect} from 'vitest';
import {gameReducer,initialState,isStale,modelOf,type Action,type GameState} from '../src/game/store';
import {academy} from '../src/missions';

const run=(actions:Action[],from:GameState=initialState())=>actions.reduce(gameReducer,from);
const labelAll:Action[]=academy.pool.map(c=>({type:'label',scope:'academy',creatureId:c.id,categoryId:academy.familyOf(c.features)}));
const train:Action={type:'train',scope:'academy'};
const test:Action={type:'runFairTest',scope:'academy'};
const first=academy.pool[0];
const bench=(s:GameState)=>s.benches.academy;

describe('game reducer',()=>{
  it('keeps one example per creature and the newest label wins',()=>{
    const s=run([{type:'label',scope:'academy',creatureId:first.id,categoryId:'moss'},{type:'label',scope:'academy',creatureId:first.id,categoryId:'moss'},{type:'label',scope:'academy',creatureId:first.id,categoryId:'ember'}]);
    expect(bench(s).examples.map(e=>e.label)).toEqual(['ember']);
  });
  it('says whether a label is right',()=>{
    const s=run([{type:'label',scope:'academy',creatureId:first.id,categoryId:academy.familyOf(first.features)}]);
    expect(s.lastEvent).toMatchObject({type:'labelled',correct:true});
  });
  it('marks the model stale and clears the test when evidence changes',()=>{
    const s=run([...labelAll,train,test,{type:'unlabel',scope:'academy',creatureId:first.id}]);
    expect(isStale(bench(s))).toBe(true);expect(bench(s).fairTest).toBeNull();
  });
  it('keeps the old model when there is nothing to train on',()=>{
    const s=run([...labelAll,train,...academy.pool.map(c=>({type:'unlabel',scope:'academy',creatureId:c.id}) as Action),train]);
    expect(bench(s).model?.version).toBe(1);expect(s.lastEvent).toMatchObject({type:'blocked',reason:'empty'});
  });
  it('blocks a prediction before training',()=>{
    expect(run([{type:'predict',scope:'academy',creatureId:first.id}]).lastEvent).toMatchObject({type:'blocked',reason:'untrained'});
  });
  it('does not test or solve with a stale model',()=>{
    const s=run([...labelAll,train,{type:'unlabel',scope:'academy',creatureId:first.id},test]);
    expect(s.lastEvent).toMatchObject({type:'blocked',reason:'stale'});expect(s.completed).toEqual([]);
  });
  it('solves the case with a good model',()=>{
    const s=run([...labelAll,train,test]);
    expect(s.completed).toEqual(['academy']);expect(s.lastEvent).toMatchObject({type:'solved'});expect(bench(s).fairTest?.correct).toBe(9);
  });
  it('never takes a test creature as training data',()=>{
    const before=initialState();
    expect(gameReducer(before,{type:'label',scope:'academy',creatureId:academy.testSet[0].id,categoryId:'moon'})).toBe(before);
  });
  it('rehydrates a working model',()=>{
    const s=run([...labelAll,train]);
    expect(modelOf(bench(s))!.predict(first.features).label).toBe(academy.familyOf(first.features));
  });
  it('has no right answers in the sandbox',()=>{
    let s=run([{type:'addCategory',name:'Zappers',colour:'#000000'}]);
    const id=s.benches.sandbox.categories[0].id;
    s=run([{type:'label',scope:'sandbox',creatureId:first.id,categoryId:id}],s);
    expect(s.lastEvent).toMatchObject({type:'labelled',correct:null});expect(bench(s).examples).toEqual([]);
  });
});
