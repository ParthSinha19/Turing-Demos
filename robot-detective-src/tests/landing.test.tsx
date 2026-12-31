import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import App from '../src/app/App';
import {GameProvider} from '../src/game/GameProvider';
import {initialState} from '../src/game/store';
import {saveGame} from '../src/save/storage';
import {MISSIONS} from '../src/missions';

const start=()=>render(<GameProvider><App/></GameProvider>);
beforeEach(()=>localStorage.clear());
afterEach(cleanup);

describe('landing page',()=>{
  it('offers to start on a fresh device and lists the six cases',()=>{
    start();
    expect(screen.getByRole('button',{name:'Start investigation'})).toBeInTheDocument();
    for(const m of MISSIONS)expect(screen.getByRole('heading',{name:m.title})).toBeInTheDocument();
  });
  it('offers to continue when there is progress',()=>{
    saveGame({...initialState(),ageBand:'y56',collected:['ac-1']});start();
    expect(screen.getByRole('button',{name:'Continue investigation'})).toBeInTheDocument();
  });
  it('opens with a branded loading screen',()=>{
    start();
    expect(screen.getByRole('img',{name:'Turing Education'})).toBeInTheDocument();
  });
});
