import {useRef} from 'react';
import {useFrame,type ThreeEvent} from '@react-three/fiber';
import type {Group} from 'three';
import type {Creature} from '../learning/types';

const COLOURS:Record<string,string>={violet:'#9b8be8',mint:'#5fc7a4',coral:'#f48c79',sky:'#6fc0ec',gold:'#f2c24c',berry:'#dd6aa4'};
const BONE='#fff3d6';

/** The same eight features as the drawing in CreatureArt, built from simple shapes. */
export function Creature3D({creature,position,still,onClick,scanned}:{creature:Creature;position:[number,number,number];still:boolean;scanned:boolean;onClick:()=>void}){
  const f=creature.features,ref=useRef<Group>(null),colour=COLOURS[f.colour]??'#9b8be8';
  const phase=creature.id.length+position[0];
  useFrame(({clock})=>{if(!ref.current||still)return;const t=clock.elapsedTime+phase;ref.current.position.y=Math.abs(Math.sin(t*1.7))*0.12;ref.current.rotation.y=Math.sin(t*0.5)*0.5;});
  const eyes=f.eyes==='one'?[0]:f.eyes==='two'?[-0.17,0.17]:[-0.26,0,0.26];
  const legs=f.limbs==='two'?[[-0.2,0],[0.2,0]]:f.limbs==='four'?[[-0.28,0.2],[0.28,0.2],[-0.28,-0.2],[0.28,-0.2]]:[[-0.34,0.24],[0.34,0.24],[-0.4,0],[0.4,0],[-0.34,-0.24],[0.34,-0.24]];
  const skin=<meshStandardMaterial color={colour} roughness={0.6}/>;
  return <group position={position} onClick={(e:ThreeEvent<MouseEvent>)=>{e.stopPropagation();onClick();}}>
    <group ref={ref}>
      <mesh position={[0,0.75,0]} scale={f.body==='oval'?[0.85,1.18,0.85]:[1,1,1]} castShadow>
        {f.body==='square'?<boxGeometry args={[0.9,0.9,0.8]}/>:<sphereGeometry args={[0.52,24,18]}/>}{skin}</mesh>
      {eyes.map(x=><group key={x} position={[x,0.86,0.5]}>
        <mesh><sphereGeometry args={[0.11,14,12]}/><meshBasicMaterial color="#ffffff"/></mesh>
        <mesh position={[0,0,0.09]}><sphereGeometry args={[0.05,10,8]}/><meshBasicMaterial color="#1b1730"/></mesh></group>)}
      {f.horns==='curved'&&[-1,1].map(side=><mesh key={side} position={[side*0.38,1.3,0]} rotation={[0,0,side>0?-0.5:Math.PI-1.1+0.5]} castShadow>
        <torusGeometry args={[0.26,0.085,10,18,Math.PI*0.95]}/><meshStandardMaterial color={BONE}/></mesh>)}
      {f.horns==='spiky'&&[-0.3,0,0.3].map(x=><mesh key={x} position={[x,x?1.36:1.46,0]} rotation={[0,0,-x]} castShadow>
        <coneGeometry args={[0.12,0.46,8]}/><meshStandardMaterial color={BONE}/></mesh>)}
      {f.antennae!=='none'&&(f.antennae==='one'?[0]:[-0.16,0.16]).map(x=><group key={x} position={[x,1.25,-0.2]} rotation={[-0.4,0,-x*1.5]}>
        <mesh position={[0,0.22,0]}><cylinderGeometry args={[0.022,0.022,0.45,6]}/><meshStandardMaterial color="#3b3e56"/></mesh>
        <mesh position={[0,0.47,0]}><sphereGeometry args={[0.075,10,8]}/><meshStandardMaterial color="#ffc857" emissive="#8a6414"/></mesh></group>)}
      {f.tail==='curly'&&<mesh position={[0,0.65,-0.68]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[0.2,0.075,8,20,Math.PI*1.7]}/>{skin}</mesh>}
      {(f.tail==='long'||f.tail==='stubby')&&<mesh position={[0,0.6,f.tail==='long'?-0.88:-0.6]} rotation={[-Math.PI/2.4,0,0]}>
        <capsuleGeometry args={[0.1,f.tail==='long'?0.65:0.08,4,10]}/>{skin}</mesh>}
      {f.pattern==='spots'&&[[-0.38,0.62,0.36],[0.4,0.55,0.32],[0.3,1.05,0.34],[-0.45,0.95,0]].map((p,i)=>
        <mesh key={i} position={p as [number,number,number]}><sphereGeometry args={[0.095,10,8]}/><meshStandardMaterial color="#ffffff"/></mesh>)}
      {f.pattern==='stripes'&&[0.52,0.7].map(y=><mesh key={y} position={[0,y,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.5,0.04,8,32]}/><meshStandardMaterial color="#ffffff"/></mesh>)}
      {f.pattern==='stars'&&[[-0.34,0.56,0.4],[0.36,0.66,0.38],[0,0.4,0.48]].map((p,i)=>
        <mesh key={i} position={p as [number,number,number]}><octahedronGeometry args={[0.11]}/><meshStandardMaterial color={BONE} emissive="#6b5a20"/></mesh>)}
      {legs.map(([x,z],i)=><mesh key={i} position={[x,0.17,z]} castShadow><cylinderGeometry args={[0.065,0.085,0.34,8]}/><meshStandardMaterial color="#3b3e56"/></mesh>)}
    </group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.03,0]}><ringGeometry args={[0.62,0.74,28]}/><meshBasicMaterial color={scanned?'#2EC4B6':'#ffffff'} transparent opacity={scanned?0.9:0.3}/></mesh>
  </group>;
}
