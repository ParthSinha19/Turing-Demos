import {describe,it,expect,beforeEach,vi,afterEach} from 'vitest';
import {loadGame,saveGame,STORAGE_KEY} from '../src/save/storage';
import {gameReducer,initialState,modelOf} from '../src/game/store';
import {academy} from '../src/missions';

beforeEach(()=>localStorage.clear());
afterEach(()=>vi.restoreAllMocks());
describe('saving',()=>{
  it('round-trips progress and a working model',()=>{
    const c=academy.pool[0];
    let s=gameReducer(initialState(),{type:'label',scope:'academy',creatureId:c.id,categoryId:'moon'});
    s=gameReducer(s,{type:'train',scope:'academy'});
    expect(saveGame(s)).toBe(true);
    const loaded=loadGame();
    expect(loaded.state).toEqual(s);expect(modelOf(loaded.state.benches.academy)!.predict(c.features).label).toBe('moon');
  });
  it.each(['{broken','[]','{"schema":1}','{"schema":2,"benches":{}}','null'])('starts fresh from %s',raw=>{
    localStorage.setItem(STORAGE_KEY,raw);expect(loadGame().state).toEqual(initialState());
  });
  it('reports when it cannot write',()=>{
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('full');});
    expect(saveGame(initialState())).toBe(false);expect(loadGame().canSave).toBe(false);
  });
  it('imports only custom creatures from the old save and leaves it alone',()=>{
    const creature={id:'custom-1',name:'Mine',features:academy.pool[0].features};
    const old=JSON.stringify({schema:1,customCreatures:[creature,{bad:true}],completed:[1,2],examples:[{id:'x'}]});
    localStorage.setItem('robot-detective-v1',old);
    const {state}=loadGame();
    expect(state.custom).toEqual([creature]);expect(state.completed).toEqual([]);expect(state.benches.academy.examples).toEqual([]);
    expect(localStorage.getItem('robot-detective-v1')).toBe(old);
  });
});
