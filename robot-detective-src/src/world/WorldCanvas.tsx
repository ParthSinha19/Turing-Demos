import {createContext,useContext,useEffect,useRef,useState,type MutableRefObject,type ReactNode} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Vector3,type Group} from 'three';
import {Companion} from './Companion';
import {MapView} from './MapView';
import {SceneBoundary} from './SceneBoundary';
import {PlaceList} from './PlaceList';
import {hasWebGL,watchContext} from './webgl';
import {clampToRadius,keyDirection,spotAt,step,tapHere,visit,zoomFor,type Spot,type Vec2} from './movement';
import {SETTINGS,type Level} from './quality';

const WalkTo=createContext<(p:Vec2)=>void>(()=>{});
/** Scene objects use this to send the robot somewhere when clicked. */
export const useWalkTo=()=>useContext(WalkTo);

const SPEED=5;
/** Camera height, distance behind the robot, and how far ahead it looks. */
export interface View { height:number; back:number; ahead:number; follow:number; }
const CLOSE:View={height:10,back:12,ahead:1.5,follow:0.6};
function Player({target,held,position,spots,onEnter,area,start,still,view}:{target:MutableRefObject<Vec2|null>;held:MutableRefObject<Map<string,Vec2>>;
  spots:Spot[];onEnter:(id:string)=>void;area:number;start:Vec2;still:boolean;view:View;position:MutableRefObject<Vec2>}){
  const ref=useRef<Group>(null),inside=useRef<string|null>(spotAt(start,spots)?.id??null);
  const camera=useThree(s=>s.camera),look=useRef(new Vector3(start.x,1,start.z));
  const size=useThree(s=>s.size),zoom=zoomFor(size.width/size.height);
  useFrame((_,delta)=>{
    const dt=Math.min(delta,0.05);
    let p=position.current,dx=0,dz=0;
    held.current.forEach(d=>{dx+=d.x;dz+=d.z;});
    if(dx||dz){target.current=null;const n=Math.hypot(dx,dz);p={x:p.x+dx/n*SPEED*dt,z:p.z+dz/n*SPEED*dt};}
    else if(target.current){p=step(p,target.current,SPEED,dt);if(p.x===target.current.x&&p.z===target.current.z)target.current=null;}
    p=clampToRadius(p,area);
    const robot=ref.current;
    if(robot){
      const mx=p.x-position.current.x,mz=p.z-position.current.z;
      if(mx||mz)robot.rotation.y=Math.atan2(mx,mz);
      robot.position.set(p.x,0,p.z);
    }
    position.current=p;
    const seen=visit(p,spots,inside.current,!!target.current);
    inside.current=seen.inside;
    if(seen.enter){held.current.clear();onEnter(seen.enter);}
    const ease=still?1:1-Math.pow(0.001,dt);
    camera.position.lerp(new Vector3(p.x*view.follow,view.height*zoom,p.z*view.follow+view.back*zoom),ease);
    look.current.lerp(new Vector3(p.x*view.follow,0.8,p.z*view.follow-view.ahead),ease);
    camera.lookAt(look.current);
  });
  return <group ref={ref} position={[start.x,0,start.z]}><Companion still={still}/></group>;
}

export interface WorldProps { spots:Spot[]; paused:boolean; onEnter:(id:string)=>void; quality:Level; reducedMotion:boolean;
  children?:ReactNode; area?:number; start?:Vec2; sky?:string; ground?:string; view?:View; }

export function WorldCanvas({spots,paused,onEnter,quality,reducedMotion,children,area=11,start={x:0,z:2},sky='#1A0F3D',ground='#2b1a63',view=CLOSE}:WorldProps){
  const [webgl,setWebgl]=useState(hasWebGL);
  const position=useRef<Vec2>(start),target=useRef<Vec2|null>(null),held=useRef(new Map<string,Vec2>());
  useEffect(()=>{
    if(paused){held.current.clear();target.current=null;return;}
    const down=(e:KeyboardEvent)=>{const d=keyDirection(e);if(d){e.preventDefault();held.current.set(e.key.toLowerCase(),d);}};
    const up=(e:KeyboardEvent)=>{held.current.delete(e.key.toLowerCase());};
    const blur=()=>held.current.clear();
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return ()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
  },[paused]);
  if(!webgl)return <MapView spots={spots} onEnter={onEnter}/>;
  const set=SETTINGS[quality];
  const walkTo=(p:Vec2)=>{
    const here=tapHere(position.current,p,spots);
    if(here){target.current=null;onEnter(here.id);return;}
    target.current=clampToRadius(p,area);
  };
  return <SceneBoundary fallback={<MapView spots={spots} onEnter={onEnter}/>}><div className="world">
    <Canvas key={quality} dpr={set.dpr} shadows={set.shadows} frameloop={paused?'never':'always'} camera={{fov:45,position:[0,view.height,view.back]}}
      gl={{antialias:quality!=='low',powerPreference:'high-performance'}} fallback={<p>3D is not available.</p>}
      onCreated={({gl})=>watchContext(gl.domElement,()=>setWebgl(false))}>
      <WalkTo.Provider value={walkTo}>
        <color attach="background" args={[sky]}/>
        <fog attach="fog" args={[sky,30,58]}/>
        <hemisphereLight args={['#cdbdff','#2a1a55',1.1]}/>
        <directionalLight position={[6,10,4]} intensity={1.6} color="#fff0d0" castShadow={set.shadows} shadow-mapSize={[1024,1024]}
          shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}/>
        <mesh rotation={[-Math.PI/2,0,0]} receiveShadow onClick={e=>{e.stopPropagation();walkTo({x:e.point.x,z:e.point.z});}}>
          <circleGeometry args={[area+1,64]}/><meshStandardMaterial color={ground} roughness={0.9}/>
        </mesh>
        {children}
        <Player position={position} target={target} held={held} spots={spots} onEnter={onEnter} area={area} start={start} still={reducedMotion} view={view}/>
      </WalkTo.Provider>
    </Canvas>
    <PlaceList spots={spots} onEnter={onEnter}/>
    <p className="world-help">Tap the ground to move, or use the arrow keys or W A S D.</p>
  </div></SceneBoundary>;
}
