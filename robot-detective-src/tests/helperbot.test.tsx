import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {GameProvider} from '../src/game/GameProvider';
import {initialState,type GameState} from '../src/game/store';
import {saveGame} from '../src/save/storage';
import {HelperBot} from '../src/helper/HelperBot';

const show=(change:Partial<GameState>)=>{saveGame({...initialState(),...change});render(<GameProvider><HelperBot place="hq"/></GameProvider>);};
beforeEach(()=>localStorage.clear());
afterEach(cleanup);
const speech=()=>screen.queryByText(/detective|classifier/i);

describe('helper bot',()=>{
  it('speaks unprompted to Years 3–4',()=>{show({ageBand:'y34'});expect(speech()).toBeInTheDocument();});
  it('waits to be asked by older pupils',()=>{
    show({ageBand:'y78'});expect(speech()).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Ask your robot'}));expect(speech()).toBeInTheDocument();
  });
  it('steps in for Years 5–6 after two failed tests',()=>{
    show({ageBand:'y56',stats:{predictions:0,failedTests:2,relabels:0}});expect(speech()).toBeInTheDocument();
  });
  it('gives the hint only when asked',()=>{
    saveGame({...initialState(),ageBand:'y34'});render(<GameProvider><HelperBot place="training"/></GameProvider>);
    expect(screen.queryByText('Every family needs examples.')).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Give me a hint'}));
    expect(screen.getByText('Every family needs examples.')).toBeInTheDocument();
  });
});
