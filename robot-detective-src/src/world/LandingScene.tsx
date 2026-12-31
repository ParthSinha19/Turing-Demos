import {useRef} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import type {Group} from 'three';
import {academy} from '../missions';
import {Companion} from './Companion';
import {Creature3D} from './Creature3D';
import {Scenery} from './Scenery';
import {DAY,THEMES} from './themes';
import type {Level} from './quality';
import {SETTINGS} from './quality';

// Creatures peeping round the edges, leaving the middle for the words and the robot.
const WELCOMERS:[number,number][]=[[-6.5,0],[-4.2,-4],[-1,-6],[2,-5],[6.5,-3],[7.5,1]];

function Field({still,scenery}:{still:boolean;scenery:number}){
  const sky=useRef<Group>(null);
  // On an upright screen the text fills the middle, so the robot stands below it.
  const upright=useThree(s=>s.size.width<s.size.height);
  useFrame(({clock,camera,pointer})=>{
    if(still)return;
    if(sky.current)sky.current.position.y=Math.sin(clock.elapsedTime*0.6)*0.12;
    camera.position.x+=(pointer.x*0.6-camera.position.x)*0.03;
    camera.lookAt(0,2,-4);
  });
  return <>
    <color attach="background" args={[DAY.sky]}/>
    <fog attach="fog" args={[DAY.sky,18,42]}/>
    <hemisphereLight args={['#ffffff','#3f7a4f',1.3]}/>
    <directionalLight position={[5,8,6]} intensity={1.6} color="#fff0d0"/>
    <group ref={sky}><mesh position={[8,8,-16]}><circleGeometry args={[1.6,48]}/><meshBasicMaterial color="#FFE27A" fog={false}/></mesh></group>
    <mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[30,64]}/><meshStandardMaterial color={DAY.ground}/></mesh>
    <group position={[0,0,-4]}><Scenery count={scenery} inner={11} outer={18} colours={THEMES.academy.scenery} shape="tree"/></group>
    {WELCOMERS.map(([x,z],i)=><Creature3D key={i} creature={academy.pool[i]} position={[x,0,z]} still={still} scanned={false} onClick={()=>{}}/>)}
    <group position={upright?[0.7,-0.3,4]:[3.4,0,1]} scale={upright?0.95:1.5} rotation={[0,-0.35,0]}>
      <Companion still={still}/>
    </group>
  </>;
}

export default function LandingScene({quality,still}:{quality:Level;still:boolean}){
  return <Canvas dpr={SETTINGS[quality].dpr} frameloop={still?'demand':'always'} camera={{fov:42,position:[0,3,11]}} gl={{powerPreference:'high-performance'}}>
    <Field still={still} scenery={SETTINGS[quality].scenery}/>
  </Canvas>;
}
