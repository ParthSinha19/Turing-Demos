import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {GameProvider,useGame} from '../src/game/GameProvider';
import {initialState,type GameState} from '../src/game/store';
import {loadGame,saveGame} from '../src/save/storage';
import {TUTORIALS} from '../src/tutorial/steps';
import {Tutorial} from '../src/tutorial/Tutorial';
import {labelAll,run,solve,solveUpTo} from './solve';

const [first,second]=TUTORIALS.academy;
const stored=(change:Partial<GameState>)=>saveGame({...initialState(),ageBand:'y56',...change});
function Do(){const {dispatch}=useGame();return <button onClick={()=>labelAll('academy').forEach(dispatch)}>do</button>;}
const show=()=>render(<GameProvider><Do/><Tutorial/></GameProvider>);
beforeEach(()=>localStorage.clear());
afterEach(cleanup);

describe('tutorial',()=>{
  it('moves on when the child does the step',()=>{
    stored({});show();
    expect(screen.getByRole('heading',{name:first.title})).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Skip tutorial'})).toBeNull();
    fireEvent.click(screen.getByText('do'));
    expect(screen.getByRole('heading',{name:second.title})).toBeInTheDocument();
    expect(loadGame().state.tutorials.academy?.step).toBe(1);
  });
  it('drops an unread opening card once the level is solved',()=>{
    stored({...solve(solveUpTo('lookalikes'),'lookalikes'),ageBand:'y56'});show();
    expect(screen.queryByRole('heading',{name:TUTORIALS.lookalikes[0].title})).toBeNull();
  });
  it('asks for the explanation once the final test is passed',()=>{
    const passed=run(solveUpTo('final'),[{type:'setLevel',level:'final'},...labelAll('final'),{type:'train',scope:'final'},{type:'runFairTest',scope:'final'}]);
    stored({...passed,ageBand:'y56',tutorials:{final:{step:1,done:false}}});show();
    expect(screen.getByRole('heading',{name:TUTORIALS.final[2].title})).toBeInTheDocument();
  });
  it('replays step by step without racing ahead or clearing evidence',()=>{
    stored({...run(initialState(),labelAll('academy')),ageBand:'y56',tutorials:{academy:{step:0,done:true}}});show();
    fireEvent.click(screen.getByRole('button',{name:'Next'}));
    expect(screen.getByRole('heading',{name:second.title})).toBeInTheDocument();
    expect(loadGame().state.benches.academy.examples).toHaveLength(18);
    fireEvent.click(screen.getByRole('button',{name:'Skip tutorial'}));
    expect(screen.queryByRole('heading',{name:second.title})).toBeNull();
  });
});
