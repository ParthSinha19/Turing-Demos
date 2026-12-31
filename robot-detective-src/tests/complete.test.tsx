import {describe,expect,it,beforeEach,afterEach} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {GameProvider} from '../src/game/GameProvider';
import {totalPoints,type GameState} from '../src/game/store';
import {LEVELS,LEVEL_IDS,MISSIONS,randomAlien} from '../src/missions';
import {loadGame,saveGame} from '../src/save/storage';
import {selectLine} from '../src/helper/select';
import {TUTORIALS} from '../src/tutorial/steps';
import {Tutorial} from '../src/tutorial/Tutorial';
import {TrainingLab} from '../src/labs/TrainingLab';
import {TestStation} from '../src/labs/TestStation';
import {CreatureLab} from '../src/labs/CreatureLab';
import {TEACHER_NOTES} from '../src/teacher/notes';
import {everyone,labelAll,run,solve,solveUpTo} from './solve';

beforeEach(()=>localStorage.clear());
afterEach(cleanup);
const seed=(s:GameState)=>saveGame({...s,ageBand:s.ageBand??'y34'});
const attempt=(s:GameState,id:'lookalikes'|'caves'|'islands')=>run(s,[{type:'train',scope:id},{type:'runFairTest',scope:id}]).benches[id].fairTest!.correct;

describe('all six levels',()=>{
  it('are open in order and can each be solved',()=>{
    expect(LEVEL_IDS).toEqual(MISSIONS.map(m=>m.id));
    expect(MISSIONS.every(m=>m.available)).toBe(true);
    let s=solveUpTo('academy');
    for(const id of LEVEL_IDS){
      s=solve(s,id);
      expect(s.benches[id].fairTest?.correct,id).toBe(9);
      expect(s.completed,id).toContain(id);
    }
    expect(totalPoints(s)).toBe(540);
    const ids=LEVEL_IDS.flatMap(id=>[...everyone(id),...LEVELS[id].testSet,...LEVELS[id].guides].map(c=>c.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('forest: the robot follows colour until the child switches it off',()=>{
    const s=run(solveUpTo('lookalikes'),[{type:'setLevel',level:'lookalikes'},...labelAll('lookalikes')]);
    expect(attempt(s,'lookalikes')).toBeLessThan(7);
    expect(attempt(run(s,[{type:'toggleFeature',scope:'lookalikes',feature:'colour'}]),'lookalikes')).toBe(9);
  });
  it('caves: witnesses disagree, and believing the first one fails',()=>{
    const s=run(solveUpTo('caves'),[{type:'setLevel',level:'caves'}]);
    const records=s.benches.caves.examples,claims=LEVELS.caves.witnesses!;
    expect(records.length).toBeGreaterThan(8);
    for(const e of records){const pair=claims[e.creature.id];expect(new Set(pair).size).toBe(2);expect(pair).toContain(LEVELS.caves.familyOf(e.creature.features));expect(e.label).toBe(pair[0]);}
    expect(attempt(s,'caves')).toBeLessThan(7);
  });
  it('islands: home creatures alone do not generalise',()=>{
    const s=run(solveUpTo('islands'),[{type:'setLevel',level:'islands'},...labelAll('islands',LEVELS.islands.pool)]);
    expect(attempt(s,'islands')).toBeLessThan(7);
    expect(s.explored).toEqual([]);
    const far=run(s,[{type:'explore'},...labelAll('islands',LEVELS.islands.expedition!)]);
    expect(far.explored).toEqual(['islands']);
    expect(attempt(far,'islands')).toBe(9);
  });
  it('final: passing is not enough until both clues are named',()=>{
    let s=run(solveUpTo('final'),[{type:'setLevel',level:'final'},...labelAll('final'),{type:'train',scope:'final'},{type:'runFairTest',scope:'final'}]);
    expect(s.completed).not.toContain('final');
    s=run(s,[{type:'conclude',features:['colour','tail']}]);
    expect(s.completed).not.toContain('final');
    expect(selectLine(s,'test').id).toBe('wrong-conclusion');
    s=run(s,[{type:'conclude',features:[...LEVELS.final.clue].reverse()}]);
    expect(s.completed).toContain('final');
  });
  it('make random aliens that belong to a family on every level',()=>{
    for(const id of LEVEL_IDS)for(let i=0;i<60;i++){
      const alien=randomAlien(LEVELS[id],()=>(i*0.137)%1);
      expect(LEVELS[id].families.map(f=>f.id)).toContain(LEVELS[id].familyOf(alien.features));
    }
  });
  it('survive a reload, including switched-off clues and the voyage',()=>{
    const s=run(solve(solve(solveUpTo('lookalikes'),'lookalikes'),'laboratory'),[{type:'setTutorial',level:'caves',step:2,done:false}]);
    saveGame(run(s,[{type:'setLevel',level:'caves'}]));
    const back=loadGame().state;
    expect(back.benches.lookalikes.ignore).toEqual(['colour']);
    expect(back.benches.lookalikes.model?.ignore).toEqual(['colour']);
    expect(back.tutorials.caves).toEqual({step:2,done:false});
    expect(back.level).toBe('caves');
    localStorage.setItem('robot-detective-v2',JSON.stringify({...s,explored:[7,'islands'],tutorials:{caves:null},benches:{...s.benches,caves:{ignore:'all'}}}));
    const bad=loadGame().state;
    expect([bad.explored,bad.tutorials,bad.benches.caves.ignore]).toEqual([['islands'],{},[]]);
  });
  it('have teacher notes each',()=>{for(const id of LEVEL_IDS)expect(TEACHER_NOTES[id].objectives.length).toBeGreaterThan(0);});
});

describe('a short tutorial on every level',()=>{
  it('has three steps, one wrong-way example, and never names a clue',()=>{
    for(const id of LEVEL_IDS){
      const steps=TUTORIALS[id];
      expect(steps,id).toHaveLength(3);
      expect(steps.some(x=>x.demo),id).toBe(true);
      expect(JSON.stringify(steps.map(x=>[x.title,x.text,x.demo]))).not.toMatch(/horn|head|antenna|limb|\beyes?\b|pattern|colour/i);
    }
  });
  it('can be completed step by step on every level',()=>{
    for(const id of LEVEL_IDS){
      const done=solve(solveUpTo(id),id);
      for(const step of TUTORIALS[id])if(!step.manual)expect(step.done(done),`${id}:${step.id}`).toBe(true);
    }
  });
  it('starts afresh on a new level and can be replayed',()=>{
    seed(run(solve(solveUpTo('academy'),'academy'),[{type:'setTutorial',level:'academy',step:3,done:true},{type:'setLevel',level:'lookalikes'}]));
    render(<GameProvider><Tutorial/></GameProvider>);
    expect(screen.getByRole('heading',{name:TUTORIALS.lookalikes[0].title})).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 3/)).toBeInTheDocument();
  });
});

describe('controls the new levels need',()=>{
  it('lets the forest child switch clues off',()=>{
    seed(run(solveUpTo('lookalikes'),[{type:'setLevel',level:'lookalikes'}]));
    render(<GameProvider><TrainingLab scope="lookalikes"/></GameProvider>);
    fireEvent.click(screen.getByRole('checkbox',{name:'Body colour'}));
    expect(loadGame().state.benches.lookalikes.ignore).toEqual(['colour']);
  });
  it('shows both witnesses in the caves',()=>{
    seed(run(solveUpTo('caves'),[{type:'setLevel',level:'caves'}]));
    render(<GameProvider><TrainingLab scope="caves"/></GameProvider>);
    expect(screen.getAllByText(/One witness says .+, another says/).length).toBeGreaterThan(8);
  });
  it('offers the voyage on the islands',()=>{
    seed(run(solveUpTo('islands'),[{type:'setLevel',level:'islands'}]));
    render(<GameProvider><CreatureLab scope="islands"/></GameProvider>);
    fireEvent.click(screen.getByRole('button',{name:'Sail to the far island'}));
    expect(loadGame().state.explored).toEqual(['islands']);
  });
  it('asks for the two clues at the end and then awards the case',()=>{
    seed(run(solveUpTo('final'),[{type:'setLevel',level:'final'},...labelAll('final'),{type:'train',scope:'final'},{type:'runFairTest',scope:'final'}]));
    render(<GameProvider><TestStation scope="final"/></GameProvider>);
    for(const name of ['Horns','Eyes'])fireEvent.click(screen.getByRole('checkbox',{name}));
    fireEvent.click(screen.getByRole('button',{name:'Give my answer'}));
    expect(screen.getByText(/All six cases solved/)).toBeInTheDocument();
  });
  it('deletes an invented creature and ignores an exact double',()=>{
    render(<GameProvider><CreatureLab scope="academy"/></GameProvider>);
    fireEvent.click(screen.getByText('Invent your own creature'));
    const add=screen.getByRole('button',{name:'Add to collection'});
    fireEvent.click(add);fireEvent.click(add);
    expect(loadGame().state.custom).toHaveLength(1);
    fireEvent.click(screen.getByRole('button',{name:'Delete Mystery creature'}));
    expect(loadGame().state.custom).toHaveLength(0);
  });
});

describe('comparing datasets',()=>{
  const two=()=>run(solveUpTo('laboratory'),[{type:'setLevel',level:'laboratory'},{type:'train',scope:'laboratory'},{type:'runFairTest',scope:'laboratory'},
    ...labelAll('laboratory'),{type:'train',scope:'laboratory'},{type:'runFairTest',scope:'laboratory'}]);
  it('keeps each attempt and shows older pupils before and after',()=>{
    seed({...two(),ageBand:'y56'});
    expect(loadGame().state.benches.laboratory.history.map(h=>[h.examples,h.correct])).toEqual([[6,3],[18,9]]);
    render(<GameProvider><TestStation scope="laboratory"/></GameProvider>);
    expect(screen.getByRole('table',{name:'Your attempts'})).toHaveTextContent('18');
  });
  it('leaves it out for the youngest',()=>{
    seed({...two(),ageBand:'y34'});
    render(<GameProvider><TestStation scope="laboratory"/></GameProvider>);
    expect(screen.queryByRole('table',{name:'Your attempts'})).toBeNull();
  });
});
