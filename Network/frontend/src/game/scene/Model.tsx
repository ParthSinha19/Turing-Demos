import { Component, useMemo, type ErrorInfo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Vector3 } from 'three';

 type ModelProps = { url: string; height?: number; position?: [number, number, number]; rotation?: number };

function LoadedModel({ url, height = 1 }: ModelProps) {
 const { scene } = useGLTF(url);
 const clone = useMemo(() => {
  const object = scene.clone(true);
  const box = new Box3().setFromObject(object); const size = box.getSize(new Vector3()); const center = box.getCenter(new Vector3());
  const scale = height / Math.max(size.y, 0.001); object.scale.setScalar(scale);
  object.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  object.traverse(child => { child.castShadow = true; child.receiveShadow = true; });
  return object;
 }, [scene, height]);
 return <primitive object={clone} />;
}

/** Local, low-poly stand-ins keep scenes usable if optional GLB files are absent. */
function ProceduralModel({ url, height = 1 }: ModelProps) {
 const name = url.split('/').pop() ?? '';
 const scale = height;
 if (name.includes('tree')) return <group scale={scale}><mesh position={[0, .35, 0]} castShadow><cylinderGeometry args={[.07,.12,.7,6]}/><meshStandardMaterial color="#806044"/></mesh><mesh position={[0,.85,0]} castShadow><coneGeometry args={[.48,.95,7]}/><meshStandardMaterial color="#477b55" flatShading/></mesh><mesh position={[0,1.25,0]} castShadow><coneGeometry args={[.34,.72,7]}/><meshStandardMaterial color="#639764" flatShading/></mesh></group>;
 if (name.includes('truck')) return <group scale={scale}><mesh position={[0,.35,0]} castShadow><boxGeometry args={[1.15,.48,.62]}/><meshStandardMaterial color="#e6a83c"/></mesh><mesh position={[.38,.68,0]} castShadow><boxGeometry args={[.42,.42,.58]}/><meshStandardMaterial color="#6b9eb5"/></mesh>{[-.35,.38].map(x=><mesh key={x} position={[x,.12,.32]} rotation-x={Math.PI/2}><cylinderGeometry args={[.14,.14,.09,12]}/><meshStandardMaterial color="#30343b"/></mesh>)}</group>;
 const city = name.includes('city-building');
 return <group scale={scale}><mesh position={[0,.55,0]} castShadow><boxGeometry args={[city?1.05:.82,1.1,city?1.05:.82]}/><meshStandardMaterial color={city?'#c7a879':'#d9b58a'} flatShading/></mesh><mesh position={[0,1.2,0]} castShadow><coneGeometry args={[city ? 0.78 : 0.68,.48,4]}/><meshStandardMaterial color={city?'#647f89':'#9c6251'} flatShading/></mesh>{[-.22,.22].map(x=><mesh key={x} position={[x,.65,.416]}><boxGeometry args={[.14,.2,.025]}/><meshStandardMaterial color="#83b5c5"/></mesh>)}</group>;
}

class AssetBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
 state = { failed: false };
 static getDerivedStateFromError() { return { failed: true }; }
 componentDidCatch(error: Error, _info: ErrorInfo) { console.warn('Optional 3D model unavailable; using local scene fallback.', error.message); }
 render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function Model(props: ModelProps) {
 const { url, position = [0,0,0], rotation = 0, height = 1 } = props;
 return <group position={position} rotation-y={rotation}>
  <AssetBoundary fallback={<ProceduralModel {...props} />}>
   <LoadedModel url={url} height={height}/>
  </AssetBoundary>
 </group>;
}
