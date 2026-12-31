import type {Spot} from './movement';

/** Flat stand-in for the 3D world, used when WebGL is missing or lost. */
export function MapView({spots,onEnter}:{spots:Spot[];onEnter:(id:string)=>void}){
  const reach=Math.max(8,...spots.map(s=>Math.max(Math.abs(s.position.x),Math.abs(s.position.z))));
  const pct=(v:number)=>`${50+v/reach*40}%`;
  return <div className="map-view">
    <p className="map-note">Map view. Choose a place to visit.</p>
    <div className="map">{spots.map(s=><button key={s.id} className="map-spot" disabled={s.locked} style={{left:pct(s.position.x),top:pct(s.position.z)}} onClick={()=>onEnter(s.id)}>
      {s.label}{s.locked?' (locked)':''}</button>)}</div>
  </div>;
}
