import type {Spot} from './movement';

/** Keyboard and screen-reader route to everything in the 3D world. */
export function PlaceList({spots,onEnter}:{spots:Spot[];onEnter:(id:string)=>void}){
  return <nav className="place-list" aria-label="Places you can visit">
    <details><summary data-tutorial="places">Places</summary>
      <ul>{spots.map(s=><li key={s.id}><button className="btn" disabled={s.locked} onClick={()=>onEnter(s.id)}>{s.label}{s.locked?' (coming soon)':''}</button></li>)}</ul>
    </details>
  </nav>;
}
