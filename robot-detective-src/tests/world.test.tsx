import {describe,it,expect,afterEach,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {step,clampToRadius,spotAt,keyDirection,zoomFor,type Spot} from '../src/world/movement';
import {resolveQuality} from '../src/world/quality';
import {WorldCanvas} from '../src/world/WorldCanvas';
import {watchContext} from '../src/world/webgl';

afterEach(cleanup);
const spots:Spot[]=[{id:'a',label:'Training Lab',position:{x:0,z:0},radius:1},{id:'b',label:'Crystal Caves',position:{x:5,z:0},radius:1,locked:true}];
const key=(k:string,tag?:string)=>{const e=new KeyboardEvent('keydown',{key:k,bubbles:true});
  if(tag){const el=document.createElement(tag==='dialog'?'div':tag);if(tag==='dialog')el.setAttribute('role','dialog');const inner=document.createElement('button');el.append(inner);document.body.append(el);
    Object.defineProperty(e,'target',{value:tag==='dialog'?inner:el});}
  return keyDirection(e);};

describe('movement',()=>{
  it('never overshoots the target',()=>{
    expect(step({x:0,z:0},{x:1,z:0},10,1)).toEqual({x:1,z:0});
    expect(step({x:0,z:0},{x:10,z:0},2,1)).toEqual({x:2,z:0});
  });
  it('stays inside the area',()=>{expect(clampToRadius({x:30,z:40},5)).toEqual({x:3,z:4});expect(clampToRadius({x:1,z:1},5)).toEqual({x:1,z:1});});
  it('pulls the camera back on upright screens only',()=>{expect(zoomFor(16/9)).toBe(1);expect(zoomFor(0.75)).toBeGreaterThan(1.15);expect(zoomFor(0.2)).toBe(1.7);});
  it('ignores locked spots',()=>{expect(spotAt({x:0.5,z:0},spots)?.id).toBe('a');expect(spotAt({x:5,z:0},spots)).toBeNull();});
  it('reads WASD and arrows, but not while typing or in a panel',()=>{
    expect(key('w')).toEqual({x:0,z:-1});expect(key('ArrowRight')).toEqual({x:1,z:0});expect(key('q')).toBeNull();
    for(const tag of ['input','textarea','select','dialog'])expect(key('w',tag)).toBeNull();
  });
});
describe('quality',()=>{
  it('matches the device',()=>{
    expect(resolveQuality('auto',{cores:4,memory:8,coarse:false})).toBe('low');
    expect(resolveQuality('auto',{cores:12,memory:16,coarse:false})).toBe('high');
    expect(resolveQuality('auto',{cores:12,memory:16,coarse:true})).toBe('medium');
    expect(resolveQuality('auto',{coarse:false})).toBe('medium');
    expect(resolveQuality('low',{cores:64,memory:64,coarse:false})).toBe('low');
  });
});
describe('world without WebGL',()=>{
  it('offers every place as a button on a map',()=>{
    const onEnter=vi.fn();
    render(<WorldCanvas spots={spots} paused={false} onEnter={onEnter} quality="low" reducedMotion={false}/>);
    fireEvent.click(screen.getByRole('button',{name:'Training Lab'}));expect(onEnter).toHaveBeenCalledWith('a');
    expect(screen.getByRole('button',{name:/Crystal Caves/})).toBeDisabled();
    expect(screen.getByText(/map view/i)).toBeInTheDocument();
  });
});

describe('lost 3D context',()=>{
  it('falls back only when the canvas in use loses it, not one being replaced',()=>{
    const lost=vi.fn(),live=document.createElement('canvas'),old=document.createElement('canvas');
    document.body.append(live);watchContext(live,lost);watchContext(old,lost);
    old.dispatchEvent(new Event('webglcontextlost'));expect(lost).not.toHaveBeenCalled();
    live.dispatchEvent(new Event('webglcontextlost'));expect(lost).toHaveBeenCalledTimes(1);live.remove();
  });
});
