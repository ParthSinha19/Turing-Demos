import {describe,it,expect,beforeEach,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {academy} from '../src/missions';
import {FEATURE_KEYS,type Creature} from '../src/learning/types';
import {trainTree} from '../src/learning/classifiers';
import {explainPrediction,selectLine} from '../src/helper/select';
import {gameReducer,initialState,type Action,type GameState} from '../src/game/store';
import {loadGame,STORAGE_KEY} from '../src/save/storage';
import {FamilyFiles} from '../src/labs/shared';
import {visit,tapHere,type Spot} from '../src/world/movement';
import {hasWebGL} from '../src/world/webgl';
import {SceneBoundary} from '../src/world/SceneBoundary';
import {Panel} from '../src/app/Panel';

beforeEach(()=>localStorage.clear());
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});

const run=(actions:Action[],from:GameState=initialState())=>actions.reduce(gameReducer,from);
const train:Action={type:'train',scope:'academy'};
const test:Action={type:'runFairTest',scope:'academy'};
const truth=(c:Creature)=>academy.familyOf(c.features);
const labelAs=(c:Creature,id=truth(c)):Action=>({type:'label',scope:'academy',creatureId:c.id,categoryId:id});
const swapped:Record<string,string>={moon:'moss',moss:'ember',ember:'moon'};

describe('C1 family files make the names learnable',()=>{
  it('gives two known members per family that share only their horns',()=>{
    const vector=(c:Creature)=>FEATURE_KEYS.map(k=>c.features[k]).join('|');
    const taken=new Set([...academy.pool,...academy.testSet].map(vector));
    for(const f of academy.families){
      const [a,b,...rest]=academy.guides.filter(c=>truth(c)===f.id);
      expect(rest).toEqual([]);
      expect(FEATURE_KEYS.filter(k=>a.features[k]===b.features[k])).toEqual(['horns']);
    }
    for(const g of academy.guides)expect(taken.has(vector(g))).toBe(false);
  });
  it('shows them by family',()=>{
    render(<FamilyFiles/>);
    for(const f of academy.families)expect(screen.getByRole('group',{name:`Known ${f.name}`})).toBeInTheDocument();
  });
  it('points at wrong labels, not at missing data, when a mislabelled robot fails',()=>{
    const s=run([...academy.pool.map(c=>labelAs(c,swapped[truth(c)])),train,test]);
    expect(selectLine(s,'test').id).toBe('failed-labels');
  });
});
describe('I1 3D failures fall back',()=>{
  it('needs WebGL 2, which is what three.js asks for',()=>{
    vi.stubGlobal('WebGLRenderingContext',function(){});
    vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockImplementation(((kind:string)=>kind==='webgl'?{}:null) as never);
    expect(hasWebGL()).toBe(false);
  });
  it('shows the fallback when the scene throws',()=>{
    vi.spyOn(console,'error').mockImplementation(()=>{});
    const Broken=():never=>{throw new Error('no context');};
    render(<SceneBoundary fallback={<p>map instead</p>}><Broken/></SceneBoundary>);
    expect(screen.getByText('map instead')).toBeInTheDocument();
  });
});
describe('I2 damaged saves',()=>{
  const good=()=>run([{type:'collect',creatureId:academy.pool[0].id},labelAs(academy.pool[0]),train]);
  it.each<[string,unknown]>([['stats',null],['stats',{predictions:'x'}],['quality','ultra'],['ageBand','y99'],['tutorials',null],['tutorials',{academy:{step:-3}}],
    ['notes',[null]],['journal',[7]],['collected',[null,{}]],['custom',[{}]],['completed',['nope']],['achievements',[{}]],['lastEvent',5],['reducedMotion','yes']])
  ('repairs %s = %j and keeps the rest',(field,value)=>{
    localStorage.setItem(STORAGE_KEY,JSON.stringify({...good(),[field]:value}));
    const {state}=loadGame(),fresh=initialState() as unknown as Record<string,unknown>;
    expect((state as unknown as Record<string,unknown>)[field]).toEqual(field==='collected'?[]:fresh[field]);
    expect(state.benches.academy.examples).toHaveLength(1);
  });
  it('repairs damaged parts of a workbench',()=>{
    const s=good();
    localStorage.setItem(STORAGE_KEY,JSON.stringify({...s,benches:{...s.benches,academy:{...s.benches.academy,algorithm:'magic',fairTest:{},examples:[...s.benches.academy.examples,null]}}}));
    const bench=loadGame().state.benches.academy;
    expect([bench.algorithm,bench.fairTest,bench.examples.length]).toEqual(['tree',null,1]);
  });
});
describe('I3-I4 tapping',()=>{
  const spots:Spot[]=[{id:'near',label:'n',position:{x:0,z:0},radius:1},{id:'far',label:'f',position:{x:5,z:0},radius:1}];
  it('does not stop at places passed on the way to a tapped one',()=>{
    expect(visit({x:0,z:0},spots,null,true)).toEqual({inside:null,enter:null});
    expect(visit({x:5,z:0},spots,null,false)).toEqual({inside:'far',enter:'far'});
    expect(visit({x:5,z:0},spots,'far',false)).toEqual({inside:'far',enter:null});
  });
  it('opens a place tapped again while standing on it',()=>{
    expect(tapHere({x:0.4,z:0},{x:0,z:0},spots)?.id).toBe('near');
    expect(tapHere({x:3,z:0},{x:0,z:0},spots)).toBeNull();
  });
});
describe('I8 the sandbox has its own voice and events',()=>{
  const own=()=>run([{type:'addCategory',name:'Zappers',colour:'#000000'}]);
  it('talks about the sandbox robot in the sandbox',()=>{
    const s=run([labelAs(academy.pool[0]),train,{type:'unlabel',scope:'academy',creatureId:academy.pool[0].id}],own());
    expect(selectLine(s,'training','sandbox').id).toMatch(/^sandbox/);
  });
  it('keeps sandbox events out of the case',()=>{
    let s=own();const id=s.benches.sandbox.categories[0].id;
    s=run([{type:'collect',creatureId:academy.pool[0].id},{type:'label',scope:'sandbox',creatureId:academy.pool[0].id,categoryId:id},
      {type:'train',scope:'sandbox'},{type:'predict',scope:'sandbox',creatureId:academy.pool[0].id}],s);
    expect(s.stats.predictions).toBe(0);expect(s.lastEvent).toMatchObject({scope:'sandbox'});
    expect(selectLine(run([{type:'predict',scope:'sandbox',creatureId:academy.pool[0].id}],own()),'test').id).not.toBe('untrained');
  });
});
describe('I9-I10 truthful explanations',()=>{
  it('says it had no example when it meets a value it never saw',()=>{
    const two=academy.pool.filter(c=>truth(c)!=='ember').map(c=>({id:c.id,creature:c,label:truth(c)}));
    const p=trainTree(two,academy.families)(academy.pool.find(c=>truth(c)==='ember')!.features);
    for(const band of ['y34','y56','y78'] as const)expect(explainPrediction(p,band,academy.families)).toMatch(/never seen/);
  });
  it('stops celebrating once the model is out of date',()=>{
    const s=run([...academy.pool.map(c=>labelAs(c)),train,test,{type:'unlabel',scope:'academy',creatureId:academy.pool[0].id}]);
    expect(selectLine(s,'test').id).toBe('stale');
  });
});
describe('I11 panel focus',()=>{
  it('takes focus back when its content changes, and Escape still closes it',()=>{
    const close=vi.fn();
    const view=render(<Panel title="Settings" onClose={close}><button>hold</button></Panel>);
    screen.getByText('hold').focus();
    view.rerender(<Panel title="Teacher Notes" onClose={close}><p>notes</p></Panel>);
    expect(screen.getByRole('dialog')).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});expect(close).toHaveBeenCalled();
  });
});
