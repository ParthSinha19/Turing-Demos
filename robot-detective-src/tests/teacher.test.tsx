import {describe,it,expect,beforeEach,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup,act} from '@testing-library/react';
import {GameProvider} from '../src/game/GameProvider';
import {initialState} from '../src/game/store';
import {loadGame,saveGame} from '../src/save/storage';
import {TEACHER_NOTES} from '../src/teacher/notes';
import {TeacherView} from '../src/teacher/TeacherView';
import {Settings} from '../src/app/Settings';

beforeEach(()=>{localStorage.clear();saveGame({...initialState(),ageBand:'y56',collected:['ac-1'],tutorial:{step:8,done:true}});});
afterEach(()=>{cleanup();vi.useRealTimers();});

describe('teacher notes',()=>{
  it('fills every field for headquarters and the Academy',()=>{
    for(const note of Object.values(TEACHER_NOTES))for(const value of Object.values(note)){
      const items=typeof value==='string'?[value]:Array.isArray(value)?value:Object.values(value);
      expect(items.length).toBeGreaterThan(0);for(const i of items)expect(JSON.stringify(i).length).toBeGreaterThan(4);
    }
  });
  it('follows the current place and lists what the robot says there',()=>{
    render(<TeacherView place="academy"/>);
    expect(screen.getByText(TEACHER_NOTES.academy.objectives[0])).toBeInTheDocument();
    expect(screen.getByText(/Wrong labels teach wrong patterns/)).toBeInTheDocument();
  });
});
describe('settings',()=>{
  it('opens teacher notes only after a two second hold',()=>{
    vi.useFakeTimers();const open=vi.fn();
    render(<GameProvider><Settings onTeacher={open}/></GameProvider>);
    const button=screen.getByRole('button',{name:/Teacher notes/});
    fireEvent.pointerDown(button);act(()=>{vi.advanceTimersByTime(500);});fireEvent.pointerUp(button);act(()=>{vi.advanceTimersByTime(3000);});
    expect(open).not.toHaveBeenCalled();
    fireEvent.keyDown(button,{key:'Enter'});act(()=>{vi.advanceTimersByTime(2000);});
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('asks before resetting',()=>{
    render(<GameProvider><Settings onTeacher={()=>{}}/></GameProvider>);
    fireEvent.click(screen.getByRole('button',{name:'Reset progress'}));
    expect(loadGame().state.collected).toEqual(['ac-1']);
    fireEvent.click(screen.getByRole('button',{name:'Yes, delete everything'}));
    expect(loadGame().state.collected).toEqual([]);
  });
  it('changes age group and replays the tutorial',()=>{
    render(<GameProvider><Settings onTeacher={()=>{}}/></GameProvider>);
    fireEvent.change(screen.getByLabelText('Age group'),{target:{value:'y78'}});
    fireEvent.click(screen.getByRole('button',{name:'Replay tutorial'}));
    expect(loadGame().state.ageBand).toBe('y78');expect(loadGame().state.tutorials.academy).toEqual({step:0,done:true});
  });
});
