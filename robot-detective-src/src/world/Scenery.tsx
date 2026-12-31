import {useLayoutEffect,useRef} from 'react';
import {Color,Object3D,type InstancedMesh} from 'three';

/** Instanced cones and pebbles round the edge of an area: one draw call each. */
export function Scenery({count,inner,outer,colours,shape}:{count:number;inner:number;outer:number;colours:string[];shape:'tree'|'crystal'|'crate'}){
  const ref=useRef<InstancedMesh>(null);
  useLayoutEffect(()=>{
    const mesh=ref.current;if(!mesh)return;
    const item=new Object3D(),colour=new Color();
    for(let i=0;i<count;i++){
      const angle=i*2.39996,r=inner+((i*0.618)%1)*(outer-inner),size=0.6+((i*0.381)%1)*1.1;
      item.position.set(Math.cos(angle)*r,size*0.6,Math.sin(angle)*r);
      // Keep the front low so nothing hides the robot from the camera.
      item.scale.setScalar(Math.sin(angle)*r>inner*0.6?size*0.35:size);
      item.rotation.set(0,angle,0);item.updateMatrix();
      mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,colour.set(colours[i%colours.length]));
    }
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  },[count,inner,outer,colours]);
  return <instancedMesh ref={ref} args={[undefined,undefined,count]} key={count}>
    {shape==='tree'?<coneGeometry args={[0.55,1.5,7]}/>:shape==='crate'?<boxGeometry args={[1.1,1.3,0.8]}/>:<octahedronGeometry args={[0.6]}/>}
    <meshStandardMaterial roughness={0.8} flatShading/>
  </instancedMesh>;
}
