import {describe,it,expect,beforeEach,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import App from '../src/app/App';
import {GameProvider} from '../src/game/GameProvider';

const start=()=>render(<GameProvider><App/></GameProvider>);
beforeEach(()=>localStorage.clear());
afterEach(()=>{cleanup();vi.restoreAllMocks();});

describe('app shell',()=>{
  it('starts in the Academy with the most help, without asking the year',async()=>{
    start();
    fireEvent.click(screen.getByRole('button',{name:'Start investigation'}));
    expect(await screen.findByRole('heading',{name:'Detective Academy'})).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('robot-detective-v2')!).ageBand).toBe('y34');
  });
  it('closes a panel with Escape and returns focus to the opener',async()=>{
    start();
    fireEvent.click(screen.getByRole('button',{name:'Start investigation'}));
    const opener=await screen.findByRole('button',{name:'Field Notes'});
    opener.focus();fireEvent.click(opener);
    expect(screen.getByRole('dialog',{name:'Field Notes'})).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'),{key:'Escape'});
    expect(screen.queryByRole('dialog')).toBeNull();expect(opener).toHaveFocus();
  });
  it('says when progress cannot be saved',()=>{
    vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('no');});
    start();
    expect(screen.getByText(/Progress is not being saved/)).toBeInTheDocument();
  });
});

describe('worlds (map view)',()=>{
  const toHq=async()=>{start();fireEvent.click(screen.getByRole('button',{name:'Start investigation'}));await screen.findByRole('heading',{name:'Detective Academy'});fireEvent.click(screen.getByRole('button',{name:'Back to Headquarters'}));};
  it('keeps every gateway after the first locked until it is earned',async()=>{
    await toHq();
    for(const name of ['Forest of Lookalikes','Forgotten Laboratory','Crystal Caves','Unknown Islands','Final Investigation'])
      expect(screen.getByRole('button',{name:new RegExp(name)})).toBeDisabled();
  });
  it('collects a creature in the Academy and shows it in a lab opened over the world',async()=>{
    await toHq();
    fireEvent.click(screen.getByRole('button',{name:'Detective Academy'}));
    expect(screen.getByRole('heading',{name:'Detective Academy'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Scan Pip'}));
    expect(screen.getByRole('complementary',{name:'Scan of Pip'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Creature Lab'}));
    expect(screen.getByRole('dialog',{name:'Creature Lab'})).toHaveTextContent('Pip');
    expect(screen.getByRole('heading',{name:'Detective Academy'})).toBeInTheDocument();
  });
});
