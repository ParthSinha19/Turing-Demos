import {useMemo,useState} from 'react';
import {useGame} from '../game/GameProvider';
import {totalPoints,type Scope} from '../game/store';
import {Signature} from '../brand/Signature';
import {HelperBot} from '../helper/HelperBot';
import {Tutorial} from '../tutorial/Tutorial';
import {isLevel,LEVELS,unlocked,type LevelId} from '../missions';
import {DAY,THEMES} from '../world/themes';
import {Academy,academySpots} from '../world/Academy';
import {Headquarters,hqSpots} from '../world/Headquarters';
import {resolveQuality,SETTINGS,thisDevice} from '../world/quality';
import {WorldCanvas} from '../world/WorldCanvas';
import {LabPanel} from './LabPanel';
import {Panel} from './Panel';
import {ScanCard} from './ScanCard';
import {Settings} from './Settings';
import {TeacherView} from '../teacher/TeacherView';
import type {PanelId} from './App';

const TITLES:Record<Exclude<PanelId,null>,string>={creature:'Creature Lab',training:'Training Lab',test:'Test Station',notes:'Field Notes',settings:'Settings',teacher:'Teacher Notes'};
const LABS=['creature','training','test','notes'] as const;
const isLab=(id:string):id is typeof LABS[number]=>(LABS as readonly string[]).includes(id);

export function GameScreen(){
  const {state,dispatch}=useGame();
  // A new detective starts in the first level; headquarters becomes the map once it is passed.
  const [inHq,setInHq]=useState(state.completed.length>0);
  const place=inHq?'hq':'academy',level=LEVELS[state.level],theme=inHq?DAY:THEMES[state.level];
  const [panel,setPanel]=useState<PanelId>(null);
  const [scanned,setScanned]=useState<string|null>(null);
  const [sandbox,setSandbox]=useState(false);
  const scope:Scope=sandbox?'sandbox':state.level;
  const quality=resolveQuality(state.quality,thisDevice());
  const still=state.reducedMotion||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const spots=useMemo(()=>inHq?hqSpots(state.completed):academySpots(state.collected,state.level,state.explored.includes(state.level)),[inHq,state.collected,state.completed,state.level,state.explored]);
  const creature=[...level.pool,...level.expedition??[]].find(c=>c.id===scanned);
  function travel(to:LevelId|'hq'){
    setPanel(null);setScanned(null);setSandbox(false);
    if(to==='hq'){setInHq(true);return;}
    dispatch({type:'setLevel',level:to});setInHq(false);
  }
  function enter(id:string){
    if(isLab(id)){setPanel(id);return;}
    if(isLevel(id)){if(unlocked(state.completed,id))travel(id);return;}
    if(id==='hq'){travel('hq');return;}
    if(id==='boat'){dispatch({type:'explore'});return;}
    if([...level.pool,...level.expedition??[]].some(c=>c.id===id)){dispatch({type:'collect',creatureId:id});setScanned(id);}
  }
  return <main className={`game game-${place}`}>
    <div className="game-layer" {...(panel?{inert:''}:{})}>
      <header className="hud">
        <h1>{inHq?'Headquarters':level.title}</h1>
        <p className="points">★ {totalPoints(state)} points</p>
        <nav aria-label="Labs">{LABS.map(id=><button key={id} className="btn" data-tutorial={`open-${id}`} onClick={()=>setPanel(id)}>{TITLES[id]}</button>)}
          <button className="btn btn-quiet" onClick={()=>setPanel('settings')}>Settings</button></nav>
      </header>
      <WorldCanvas key={inHq?'hq':state.level} spots={spots} paused={!!panel} onEnter={enter} quality={quality} reducedMotion={still}
        start={place==='hq'?{x:0,z:2}:{x:0,z:7.6}} view={place==='hq'?{height:15,back:15,ahead:3,follow:0.35}:undefined}
        sky={theme.sky} ground={theme.ground}>
        {place==='hq'?<Headquarters completed={state.completed} scenery={SETTINGS[quality].scenery}/>
          :<Academy level={state.level} explored={state.explored.includes(state.level)} collected={state.collected} scenery={SETTINGS[quality].scenery} still={still}/>}
      </WorldCanvas>
      {creature&&!panel&&<ScanCard creature={creature} onClose={()=>setScanned(null)}/>}
      {!inHq&&!panel&&!creature&&<Tutorial key={`tutorial-${state.level}`}/>}
      <HelperBot place={place}/>
      <Signature left/>
    </div>
    {panel&&<Panel title={TITLES[panel]} onClose={()=>setPanel(null)}>
      {isLab(panel)?<>{!inHq&&<Tutorial key={`tutorial-${state.level}`}/>}<HelperBot place={panel} scope={panel==='notes'?state.level:scope}/><LabPanel lab={panel} scope={scope} onScope={s=>setSandbox(s==='sandbox')} onTravel={travel}/></>
        :panel==='teacher'?<TeacherView place={inHq?'hq':state.level}/>:<Settings onTeacher={()=>setPanel('teacher')}/>}
    </Panel>}
  </main>;
}
