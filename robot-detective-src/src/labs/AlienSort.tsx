import {useEffect,useState} from 'react';
import {CreatureArt} from '../components/CreatureArt';
import {useGame} from '../game/GameProvider';
import {LEVELS,randomAlien,type LevelId} from '../missions';

const SECONDS=30;

/** The designer factory's challenge: sort as many random aliens as you can before time runs out. */
export function AlienSort({level}:{level:LevelId}){
  const {state,dispatch}=useGame();
  const mission=LEVELS[level],best=state.sortBest[level]??0;
  const [round,setRound]=useState<{left:number;score:number;alien:ReturnType<typeof randomAlien>;missed:string}|null>(null);
  const playing=!!round&&round.left>0;
  useEffect(()=>{
    if(!playing)return;
    const timer=window.setInterval(()=>setRound(r=>r&&{...r,left:r.left-1}),1000);
    return ()=>window.clearInterval(timer);
  },[playing]);
  useEffect(()=>{if(round?.left===0)dispatch({type:'sortScore',level,score:round.score});},[round?.left]);
  function pick(id:string){
    setRound(r=>{
      if(!r)return r;
      const truth=mission.familyOf(r.alien.features),right=id===truth;
      return {...r,score:r.score+(right?1:0),alien:randomAlien(mission),
        missed:right?'':`Oops! That one was ${mission.families.find(f=>f.id===truth)!.name}.`};
    });
  }
  if(!state.completed.includes(level))return <section className="block sorter"><h3>Alien sorting</h3><p>Pass this level to unlock the random alien game.</p></section>;
  return <section className="block sorter">
    <h3>Alien sorting</h3>
    {playing?<>
      <p className="sort-score"><span>{round.left} seconds</span><span>Score {round.score}</span></p>
      <CreatureArt creature={round.alien} size={170}/>
      <div className="row">{mission.families.map(f=><button key={f.id} className="btn btn-label btn-big" style={{borderColor:f.colour}} onClick={()=>pick(f.id)}>{f.name}</button>)}</div>
      <p role="status">{round.missed}</p>
    </>:<>
      {round?<p className="guess" role="status">You sorted {round.score} {round.score===1?'alien':'aliens'}!</p>
        :<p>Sort as many aliens as you can in {SECONDS} seconds. One point each.</p>}
      {best>0&&<p>Your best: {best}</p>}
      <button className="btn btn-lamp btn-big" onClick={()=>setRound({left:SECONDS,score:0,alien:randomAlien(mission),missed:''})}>Random alien</button>
    </>}
  </section>;
}
