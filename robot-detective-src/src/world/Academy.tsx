import {LEVELS,type LevelId} from '../missions';
import {THEMES} from './themes';
import {Creature3D} from './Creature3D';
import {Label} from './Label';
import {Scenery} from './Scenery';
import {useWalkTo} from './WorldCanvas';
import type {Spot,Vec2} from './movement';

// Two rings of creatures, leaving the front clear for the lab benches.
export const creatureAt=(i:number):Vec2=>{
  const outer=i%2===1,angle=(175+Math.floor(i/2)*23.75)*Math.PI/180,r=outer?9.4:5.6;
  return {x:Math.cos(angle)*r,z:Math.sin(angle)*r-0.5};
};
const BENCHES=[
  {id:'hq',label:'Back to Headquarters',position:{x:0,z:9.5},colour:'#F2EDFC'},
  {id:'creature',label:'Creature Lab station',position:{x:-7,z:4},colour:'#2EC4B6'},
  {id:'training',label:'Training Lab station',position:{x:-3.5,z:6},colour:'#FFC857'},
  {id:'test',label:'Test Station',position:{x:3.5,z:6},colour:'#FF7A5C'},
  {id:'notes',label:'Detective journal',position:{x:7,z:4},colour:'#B78AFF'},
];
const BOAT={x:10.2,z:2};
/** The creatures that can be met: the far island's join once the child has sailed there. */
const present=(level:LevelId,explored:boolean)=>[...LEVELS[level].pool,...(explored?LEVELS[level].expedition??[]:[])];
export const academySpots=(collected:string[],level:LevelId='academy',explored=false):Spot[]=>[
  ...present(level,explored).map((c,i)=>({id:c.id,label:`${collected.includes(c.id)?'Visit':'Scan'} ${c.name}`,position:creatureAt(i),radius:1})),
  ...(LEVELS[level].expedition&&!explored?[{id:'boat',label:'Sail to the far island',position:BOAT,radius:1.1}]:[]),
  ...BENCHES.map(b=>({id:b.id,label:b.label,position:b.position,radius:1.1})),
];

export function Academy({level,explored,collected,scenery,still}:{level:LevelId;explored:boolean;collected:string[];scenery:number;still:boolean}){
  const walkTo=useWalkTo(),theme=THEMES[level];
  return <group>
    {present(level,explored).map((c,i)=>{const p=creatureAt(i),scanned=collected.includes(c.id);
      return <group key={c.id}>
        <Creature3D creature={c} position={[p.x,0,p.z]} still={still} scanned={scanned} onClick={()=>walkTo(p)}/>
        {scanned&&<Label text={c.name} position={[p.x,2.2,p.z]}/>}
      </group>;})}
    {LEVELS[level].expedition&&!explored&&<group position={[BOAT.x,0,BOAT.z]} onClick={e=>{e.stopPropagation();walkTo(BOAT);}}>
      <mesh position={[0,0.35,0]} castShadow><boxGeometry args={[1.5,0.5,0.8]}/><meshStandardMaterial color="#8a5a33" flatShading/></mesh>
      <mesh position={[0,1.3,0]}><coneGeometry args={[0.55,1.4,3]}/><meshStandardMaterial color="#ffffff" flatShading/></mesh>
      <Label text="Sail to the far island" position={[0,2.5,0]}/>
    </group>}
    {theme.water&&<mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.05,0]}><circleGeometry args={[60,48]}/><meshStandardMaterial color="#2f8fb0"/></mesh>}
    {BENCHES.map(b=><group key={b.id} position={[b.position.x,0,b.position.z]} onClick={e=>{e.stopPropagation();walkTo(b.position);}}>
      <mesh position={[0,0.3,0]} castShadow><cylinderGeometry args={[0.7,0.85,0.6,6]}/><meshStandardMaterial color="#5426B5" flatShading/></mesh>
      <mesh position={[0,0.63,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[0.35,0.62,6]}/><meshBasicMaterial color={b.colour}/></mesh>
      <Label text={b.label.replace(' station','')} position={[0,1.5,0]}/>
    </group>)}
    <Scenery count={scenery*theme.density} inner={12.5} outer={22} colours={theme.scenery} shape={theme.shape}/>
    {theme.lamps&&[-9,-3,3,9].map(x=><group key={x} position={[x,0,-11]}>
      <mesh position={[0,1.6,0]}><cylinderGeometry args={[0.08,0.08,3.2,8]}/><meshStandardMaterial color="#4a3526"/></mesh>
      <mesh position={[0,3.4,0]}><sphereGeometry args={[0.4,16,12]}/><meshBasicMaterial color="#fff0b0"/></mesh>
    </group>)}
  </group>;
}
