import {describe,it,expect,beforeEach,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,within} from '@testing-library/react';
import {GameProvider,useGame} from '../src/game/GameProvider';
import {initialState,type GameState} from '../src/game/store';
import {saveGame} from '../src/save/storage';
import {CreatureLab} from '../src/labs/CreatureLab';
import {TrainingLab} from '../src/labs/TrainingLab';
import {TestStation} from '../src/labs/TestStation';
import {FieldNotes} from '../src/labs/FieldNotes';
import {academy} from '../src/missions';
import type {ReactNode} from 'react';

const seed=(change:Partial<GameState>)=>saveGame({...initialState(),ageBand:'y56',...change});
const show=(ui:ReactNode)=>render(<GameProvider>{ui}</GameProvider>);
const all=academy.pool.map(c=>c.id);
const first=academy.pool[0];
function Trained(){
  const {dispatch}=useGame();
  return <button onClick={()=>{academy.pool.forEach(c=>dispatch({type:'label',scope:'academy',creatureId:c.id,categoryId:academy.familyOf(c.features)}));dispatch({type:'train',scope:'academy'});}}>setup</button>;
}
beforeEach(()=>localStorage.clear());
afterEach(cleanup);

describe('Creature and Training labs',()=>{
  it('shows labels from the Creature Lab as training evidence, then tracks staleness',()=>{
    seed({collected:[first.id]});
    show(<><CreatureLab scope="academy"/><TrainingLab scope="academy"/></>);
    fireEvent.click(screen.getByRole('button',{name:`Label ${first.name} as Moonwalkers`}));
    expect(screen.getByRole('heading',{name:/Moonwalkers.*1/})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Train robot'}));
    expect(screen.getByText(/up to date/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(`Family for ${first.name}`),{target:{value:'ember'}});
    expect(screen.getByText(/Train again/)).toBeInTheDocument();
  });
  it('offers the method choice only to Years 7–8',()=>{
    seed({ageBand:'y34'});show(<TrainingLab scope="academy"/>);
    expect(screen.queryByLabelText('Method')).toBeNull();cleanup();
    seed({ageBand:'y78'});show(<TrainingLab scope="academy"/>);
    expect(screen.getByLabelText('Method')).toBeInTheDocument();
  });
  it('lets the sandbox make its own categories without marking right or wrong',()=>{
    seed({collected:[first.id]});show(<CreatureLab scope="sandbox"/>);
    fireEvent.change(screen.getByLabelText('New category name'),{target:{value:'Zappers'}});
    fireEvent.click(screen.getByRole('button',{name:'Add category'}));
    fireEvent.click(screen.getByRole('button',{name:`Label ${first.name} as Zappers`}));
    expect(screen.queryByText(/correct|wrong/i)).toBeNull();
  });
  it('marks the things the tutorial points at',()=>{
    seed({collected:[first.id]});
    const {container}=show(<><CreatureLab scope="academy"/><TrainingLab scope="academy"/></>);
    for(const id of ['collect','label','train'])expect(container.querySelector(`[data-tutorial="${id}"]`)).not.toBeNull();
  });
});
describe('Test Station',()=>{
  const open=()=>{seed({collected:all.slice(0,3)});show(<><Trained/><TestStation scope="academy"/></>);fireEvent.click(screen.getByText('setup'));};
  it('hides the truth until the child judges the robot',()=>{
    open();
    fireEvent.change(screen.getByLabelText('Creature to test'),{target:{value:first.id}});
    fireEvent.click(screen.getByRole('button',{name:'Ask the robot'}));
    expect(screen.queryByText(/It belongs to/)).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'The robot is right'}));
    expect(screen.getByText(/It belongs to/)).toBeInTheDocument();
  });
  it('never offers hidden test creatures for single tries',()=>{
    open();
    const options=within(screen.getByLabelText('Creature to test')).getAllByRole('option').map(o=>o.textContent);
    for(const c of academy.testSet)expect(options).not.toContain(c.name);
  });
  it('runs the fair test and shows the table to Years 7–8 only',()=>{
    open();fireEvent.click(screen.getByRole('button',{name:'Run fair test'}));
    expect(screen.getByText(/9 of 9/)).toBeInTheDocument();expect(screen.queryByRole('table')).toBeNull();cleanup();localStorage.clear();
    seed({ageBand:'y78'});show(<><Trained/><TestStation scope="academy"/></>);fireEvent.click(screen.getByText('setup'));
    fireEvent.click(screen.getByRole('button',{name:'Run fair test'}));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
describe('Field Notes',()=>{
  it('keeps a note after reopening',()=>{
    seed({});show(<FieldNotes/>);
    fireEvent.change(screen.getByLabelText('Your note'),{target:{value:'Horns matter'}});
    fireEvent.click(screen.getByRole('button',{name:'Save note'}));cleanup();
    show(<FieldNotes/>);expect(screen.getByText('Horns matter')).toBeInTheDocument();
  });
});
