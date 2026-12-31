import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';

/** The robot companion: a hovering lantern-bot with a gold searchlight. */
export function Companion({still=false}:{still?:boolean}){
  const body=useRef<Group>(null);
  useFrame(({clock})=>{if(body.current&&!still)body.current.position.y=Math.sin(clock.elapsedTime*2.2)*0.08;});
  return <group>
    <group ref={body}>
      <mesh position={[0,0.85,0]} castShadow><capsuleGeometry args={[0.36,0.3,6,16]}/><meshStandardMaterial color="#F2EDFC" roughness={0.35} metalness={0.2}/></mesh>
      <mesh position={[0,1.55,0]} castShadow><sphereGeometry args={[0.42,24,20]}/><meshStandardMaterial color="#5426B5" roughness={0.3} metalness={0.3}/></mesh>
      <mesh position={[0,1.55,0.3]} scale={[1,0.62,0.5]}><sphereGeometry args={[0.32,20,16]}/><meshStandardMaterial color="#120a2e" roughness={0.15}/></mesh>
      {[-0.12,0.12].map(x=><mesh key={x} position={[x,1.57,0.47]}><sphereGeometry args={[0.055,12,10]}/><meshBasicMaterial color="#2EC4B6"/></mesh>)}
      <mesh position={[0,2.08,0]}><cylinderGeometry args={[0.025,0.025,0.25,8]}/><meshStandardMaterial color="#B78AFF"/></mesh>
      <mesh position={[0,2.25,0]}><sphereGeometry args={[0.09,12,10]}/><meshBasicMaterial color="#FFC857"/></mesh>
      <mesh position={[0,0.9,0.36]}><circleGeometry args={[0.11,20]}/><meshBasicMaterial color="#FFC857"/></mesh>
      {[-0.52,0.52].map(x=><mesh key={x} position={[x,0.9,0]} castShadow><sphereGeometry args={[0.12,14,12]}/><meshStandardMaterial color="#B78AFF"/></mesh>)}
    </group>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.04,0]}><ringGeometry args={[0.45,0.62,32]}/><meshBasicMaterial color="#FFC857" transparent opacity={0.55}/></mesh>
  </group>;
}
