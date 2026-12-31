import {describe,expect,it,beforeEach,vi,afterEach} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {gameReducer,initialState,totalPoints,type GameState} from '../src/game/store';
import {GameProvider} from '../src/game/GameProvider';
import {LEVELS,starsFor,unlocked,randomAlien} from '../src/missions';
import {loadGame,saveGame} from '../src/save/storage';
import {selectLine} from '../src/helper/select';
import {AlienSort} from '../src/labs/AlienSort';
import App from '../src/app/App';
import {run,solve} from './solve';

beforeEach(()=>localStorage.clear());
afterEach(()=>{cleanup();vi.useRealTimers();});

describe('levels',()=>{
  it('keeps a level shut until the one before is passed',()=>{
    expect(unlocked([],'academy')).toBe(true);
    expect(unlocked([],'lookalikes')).toBe(false);
    expect(unlocked(['academy'],'lookalikes')).toBe(true);
    expect(unlocked(['academy'],'laboratory')).toBe(false);
    expect(gameReducer(initialState(),{type:'setLevel',level:'lookalikes'}).level).toBe('academy');
  });
  it('gives the laboratory muddled, lopsided examples that fail until fixed',()=>{
    let s=solve(solve(initialState(),'academy'),'lookalikes');
    s=run(s,[{type:'setLevel',level:'laboratory'}]);
    const start=s.benches.laboratory.examples;
    expect(start.length).toBeGreaterThan(3);
    expect(start.some(e=>e.label!==LEVELS.laboratory.familyOf(e.creature.features))).toBe(true);
    s=run(s,[{type:'train',scope:'laboratory'},{type:'runFairTest',scope:'laboratory'}]);
    expect(s.benches.laboratory.fairTest!.correct).toBeLessThan(7);
    expect(selectLine(initialStateAt('laboratory'),'training').id).toBe('muddled');
  });
  it('scores stars and keeps only the best fair test per level',()=>{
    expect([6,7,8,9].map(n=>starsFor(n,9,7))).toEqual([0,1,2,3]);
    let s=solve(initialState(),'academy');
    expect(s.best.academy).toBe(9);
    expect(totalPoints(s)).toBe(90);
    s=solve(s,'academy');
    expect(totalPoints(s)).toBe(90);
    s=run(s,[{type:'sortScore',level:'academy',score:7},{type:'sortScore',level:'academy',score:4}]);
    expect(totalPoints(s)).toBe(97);
  });
  it('keeps levels and points after a reload and repairs bad values',()=>{
    let s=solve(initialState(),'academy');
    s=run(s,[{type:'setLevel',level:'lookalikes'},{type:'sortScore',level:'academy',score:5}]);
    saveGame(s);
    const back=loadGame().state;
    expect(back.level).toBe('lookalikes');
    expect(totalPoints(back)).toBe(95);
    localStorage.setItem('robot-detective-v2',JSON.stringify({...s,level:'nowhere',best:{academy:'lots'},sortBest:null}));
    const bad=loadGame().state;
    expect(bad.level).toBe('academy');
    expect(totalPoints(bad)).toBe(0);
  });
});

const initialStateAt=(level:'laboratory'):GameState=>({...initialState(),level});

describe('alien sorting',()=>{
  it('counts correct taps for thirty seconds then saves the best',()=>{
    vi.useFakeTimers();
    vi.spyOn(Math,'random').mockReturnValue(0);
    localStorage.setItem('robot-detective-v2',JSON.stringify(solve(initialState(),'academy')));
    render(<GameProvider><AlienSort level="academy"/></GameProvider>);
    fireEvent.click(screen.getByRole('button',{name:'Random alien'}));
    const truth=LEVELS.academy.families.find(f=>f.id===LEVELS.academy.familyOf(randomAlien(LEVELS.academy,()=>0).features))!;
    const wrong=LEVELS.academy.families.find(f=>f!==truth)!;
    fireEvent.click(screen.getByRole('button',{name:truth.name}));
    fireEvent.click(screen.getByRole('button',{name:truth.name}));
    fireEvent.click(screen.getByRole('button',{name:wrong.name}));
    expect(screen.getByText(new RegExp(`That one was ${truth.name}`))).toBeTruthy();
    act(()=>{vi.advanceTimersByTime(31000);});
    expect(screen.getByText(/You sorted 2/)).toBeTruthy();
    expect(screen.queryByRole('button',{name:truth.name})).toBeNull();
    vi.restoreAllMocks();
  });
  it('stays locked until the level is passed',()=>{
    render(<GameProvider><AlienSort level="academy"/></GameProvider>);
    expect(screen.queryByRole('button',{name:'Random alien'})).toBeNull();
    expect(screen.getByText(/Pass this level/)).toBeTruthy();
  });
});

describe('opening',()=>{
  it('goes from the landing page straight to the tutorial, with no year question',async()=>{
    render(<GameProvider><App/></GameProvider>);
    fireEvent.click(screen.getByRole('button',{name:'Start investigation'}));
    expect(await screen.findByRole('complementary',{name:'Tutorial'},{timeout:4000})).toBeTruthy();
    expect(screen.getByRole('heading',{level:1,name:'Detective Academy'})).toBeTruthy();
    expect(screen.queryByText('Which year are you in?')).toBeNull();
  });
});
