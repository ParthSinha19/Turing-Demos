import {MISSIONS,unlocked,type MissionId} from '../missions';
import {THEMES} from './themes';
import {Label} from './Label';
import {Scenery} from './Scenery';
import {useWalkTo} from './WorldCanvas';
import type {Spot} from './movement';

const GATE_ANGLES=[-160,-132,-104,-76,-48,-20];
const gateAt=(i:number)=>({x:Math.cos(GATE_ANGLES[i]*Math.PI/180)*9,z:Math.sin(GATE_ANGLES[i]*Math.PI/180)*9});
export const STATIONS=[
  {id:'creature',label:'Creature Lab station',position:{x:-7.5,z:1.5},colour:'#2EC4B6'},
  {id:'training',label:'Training Lab station',position:{x:-4.5,z:5.5},colour:'#FFC857'},
  {id:'test',label:'Test Station',position:{x:4.5,z:5.5},colour:'#FF7A5C'},
  {id:'notes',label:'Detective journal',position:{x:7.5,z:1.5},colour:'#B78AFF'},
];
export const hqSpots=(completed:MissionId[]=[]):Spot[]=>[
  ...MISSIONS.map((m,i)=>({id:m.id,label:m.title,position:gateAt(i),radius:1.4,locked:!unlocked(completed,m.id)})),
  ...STATIONS.map(s=>({id:s.id,label:s.label,position:s.position,radius:1.1})),
];

/** Each gateway has its own silhouette so a child can find a world without reading. */
function Landmark({id,dim}:{id:MissionId;dim:boolean}){
  const paint=(colour:string,glow='#000000')=><meshStandardMaterial color={dim?'#a9b4bd':colour} emissive={dim?'#000000':glow} roughness={0.6} flatShading/>;
  const box=(p:[number,number,number],s:[number,number,number],c:string)=><mesh position={p} castShadow><boxGeometry args={s}/>{paint(c)}</mesh>;
  const cone=(p:[number,number,number],r:number,h:number,c:string,sides=8)=><mesh position={p} castShadow><coneGeometry args={[r,h,sides]}/>{paint(c)}</mesh>;
  switch(id){
    case 'academy':return <group>{box([-0.8,0.9,0],[0.4,1.8,0.4],'#F2EDFC')}{box([0.8,0.9,0],[0.4,1.8,0.4],'#F2EDFC')}{box([0,1.95,0],[2.3,0.3,0.6],'#FFC857')}{cone([0,2.55,0],1.3,0.9,'#5426B5',4)}</group>;
    case 'lookalikes':return <group>{[-0.8,0,0.8].map((x,i)=><group key={x}>{box([x,0.4,0],[0.2,0.8,0.2],'#7a5038')}{cone([x,i===1?1.8:1.35,0],0.55,i===1?2:1.3,'#2f9e78')}</group>)}</group>;
    case 'laboratory':return <group>{box([0,0.55,0],[1.9,1.1,1.2],'#8a93a8')}<mesh position={[0,1.1,0]}><sphereGeometry args={[0.75,16,10,0,Math.PI*2,0,Math.PI/2]}/>{paint('#9fd8e8','#123c46')}</mesh>{box([0.75,1.7,0],[0.22,1.1,0.22],'#b4491f')}</group>;
    case 'caves':return <group>{[[-0.7,0.7,0.45],[0,1.3,0.65],[0.7,0.85,0.5]].map(([x,y,r])=><mesh key={x} position={[x,y,0]} scale={[0.7,1.6,0.7]} castShadow><octahedronGeometry args={[r]}/>{paint('#7fe0ff','#1b4a7a')}</mesh>)}</group>;
    case 'islands':return <group>{cone([0,0.3,0],1.3,0.6,'#e8c879',12)}{box([0,1.3,0],[0.45,1.8,0.45],'#F2EDFC')}{box([0,1.5,0],[0.5,0.35,0.5],'#d9534f')}{cone([0,2.5,0],0.45,0.6,'#d9534f')}</group>;
    case 'final':return <group>{box([0,1.3,0],[1.3,2.6,1.1],'#32127A')}{[-0.5,0,0.5].map(x=><group key={x}>{box([x,2.75,0],[0.25,0.35,1.1],'#32127A')}</group>)}<mesh position={[0,1.9,0.58]}><circleGeometry args={[0.35,20]}/><meshBasicMaterial color={dim?'#554885':'#FFC857'}/></mesh></group>;
  }
}

export function Headquarters({completed,scenery}:{completed:MissionId[];scenery:number}){
  const walkTo=useWalkTo();
  return <group>
    {MISSIONS.map((m,i)=>{const p=gateAt(i),done=completed.includes(m.id),open=unlocked(completed,m.id);
      return <group key={m.id} position={[p.x,0,p.z]} onClick={e=>{e.stopPropagation();if(open)walkTo(p);}}>
        <group rotation={[0,Math.atan2(-p.x,-p.z),0]}><Landmark id={m.id} dim={!open}/></group>
        {!open&&<group position={[0,3.1,0]}><mesh><boxGeometry args={[0.4,0.32,0.16]}/><meshBasicMaterial color="#8d86ad"/></mesh><mesh position={[0,0.2,0]}><torusGeometry args={[0.13,0.04,8,14,Math.PI]}/><meshBasicMaterial color="#8d86ad"/></mesh></group>}
        {done&&<mesh position={[0,6,0]}><cylinderGeometry args={[0.12,0.3,6,10,1,true]}/><meshBasicMaterial color="#FFC857" transparent opacity={0.45}/></mesh>}
        <Label text={done?`${m.title} ✓`:m.title} position={[0,i%2?4.2:3.6,0]} dim={!open}/>
      </group>;})}
    {STATIONS.map(s=><group key={s.id} position={[s.position.x,0,s.position.z]} onClick={e=>{e.stopPropagation();walkTo(s.position);}}>
      <mesh position={[0,0.3,0]} castShadow><cylinderGeometry args={[0.75,0.9,0.6,6]}/><meshStandardMaterial color="#4a2d9c" flatShading/></mesh>
      <mesh position={[0,0.63,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[0.4,0.68,6]}/><meshBasicMaterial color={s.colour}/></mesh>
      <Label text={s.label.replace(' station','')} position={[0,1.6,0]}/>
    </group>)}
    {/* The case board: one card per case, lit once closed. */}
    <group position={[0,0,-11]}>
      <mesh position={[0,1.6,0]}><boxGeometry args={[7,3,0.2]}/><meshStandardMaterial color="#6b4a32"/></mesh>
      {MISSIONS.map((m,i)=><mesh key={m.id} position={[(i%3-1)*2,2.3-Math.floor(i/3)*1.3,0.12]}><planeGeometry args={[1.5,1]}/><meshBasicMaterial color={completed.includes(m.id)?'#FFC857':'#d9d2ee'}/></mesh>)}
    </group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.02,0]}><ringGeometry args={[3.4,3.6,64]}/><meshBasicMaterial color="#B78AFF" transparent opacity={0.6}/></mesh>
    <Scenery count={scenery} inner={13} outer={22} colours={THEMES.academy.scenery} shape="tree"/>
  </group>;
}
