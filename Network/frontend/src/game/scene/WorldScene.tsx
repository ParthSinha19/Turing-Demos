import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector3, type Group } from 'three';
import type { OrbitControls as OrbitControlsType } from 'three-stdlib';
import house from '@/assets/models/village-house.glb.asset.json';
import city from '@/assets/models/city-building.glb.asset.json';
import trees from '@/assets/models/island-trees.glb.asset.json';
import truck from '@/assets/models/delivery-truck.glb.asset.json';
import type { LevelConfig, WorldId } from '../contracts';
import type { VisualState } from '../adapters/events';
import { Model } from './Model';
import { scenePalette, type ScenePalette } from './palette';
export type Quality = 'high' | 'medium' | 'low';
export interface CameraCommand { mode: 'isometric' | 'top' | 'zoom-in' | 'zoom-out' | 'reset'; serial: number }
interface Props { world: WorldId; level: LevelConfig; visual: VisualState; selected: string | null; onSelect(id: string): void; onEdge(id: string): void; menu?: boolean; reduced: boolean; quality: Quality; cameraCommand: CameraCommand }
function Surface({ palette }: { palette: ScenePalette }) {
 const texture = useMemo(() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const context = c.getContext('2d');
  if (context) { context.fillStyle = palette.water; context.fillRect(0, 0, 128, 128); context.strokeStyle = palette['deep-water']; context.globalAlpha = 0.12;
   for (let y = 0; y < 128; y += 16) { context.beginPath(); context.moveTo(0, y); context.bezierCurveTo(40, y - 5, 80, y + 5, 128, y); context.stroke(); }
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(24, 24); t.colorSpace = SRGBColorSpace; return t;
 }, [palette]);
 useEffect(() => () => texture.dispose(), [texture]);
 return <mesh rotation-x={-Math.PI / 2} position={[0, -0.5, 0]} receiveShadow><planeGeometry args={[160, 160]} /><meshStandardMaterial map={texture} roughness={0.4} metalness={0.08} /></mesh>;
}
function Bridge({ a, b, color, palette, blocked, onClick }: { a: Vector3; b: Vector3; color: string; palette: ScenePalette; blocked: boolean; onClick(): void }) {
 const length = a.distanceTo(b); const center = a.clone().add(b).multiplyScalar(0.5); const angle = Math.atan2(b.x - a.x, b.z - a.z);
 return <group position={[center.x, 0.16, center.z]} rotation-y={angle} onClick={e => { e.stopPropagation(); onClick(); }}>
 <mesh receiveShadow><boxGeometry args={[0.58, 0.13, length]} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>
 {[-0.29, 0.29].map(x => <group key={x}><mesh position={[x, 0.21, 0]}><boxGeometry args={[0.06, 0.07, length]} /><meshStandardMaterial color={palette.rail} /></mesh>{[-0.4, 0, 0.4].map(z => <mesh key={z} position={[x, 0.05, z * length]}><boxGeometry args={[0.07, 0.35, 0.07]} /><meshStandardMaterial color={palette.rail} /></mesh>)}</group>)}
 {blocked && <mesh position={[0, 0.4, 0]} rotation-z={0.3}><boxGeometry args={[0.8, 0.18, 0.15]} /><meshStandardMaterial color={palette.accent} /></mesh>}
 </group>;
}
function Beacon({ palette, space = false }: { palette: ScenePalette; space?: boolean }) {
 return <group><mesh position={[0, 0.7, 0]} castShadow><cylinderGeometry args={[0.18, 0.38, 1.4, 12]} /><meshStandardMaterial color={palette.paper} roughness={0.7} /></mesh><mesh position={[0, 1.38, 0]}><cylinderGeometry args={[0.28, 0.28, 0.22, 12]} /><meshStandardMaterial color={palette.accent} /></mesh><mesh position={[0, 1.65, 0]} castShadow>{space ? <sphereGeometry args={[0.25, 12, 8]} /> : <coneGeometry args={[0.42, 0.4, 12]} />}<meshStandardMaterial color={palette.ink} metalness={0.3} roughness={0.5} /></mesh></group>;
}
function Explorer({ target, palette, reduced, vehicle }: { target: Vector3; palette: ScenePalette; reduced: boolean; vehicle: boolean }) {
 const ref = useRef<Group>(null);
 useFrame((_, dt) => { if (!ref.current) return; if (reduced) ref.current.position.copy(target); else ref.current.position.lerp(target, 1 - Math.exp(-5 * Math.min(dt, 0.05))); });
 return <group ref={ref} position={[-5, 0.6, 2]}>{vehicle ? <Suspense fallback={null}><Model url={truck.url} height={0.65} /></Suspense> : <mesh position={[0, 0.26, 0]}><sphereGeometry args={[0.18, 12, 8]} /><meshStandardMaterial color={palette.accent} /></mesh>}<mesh rotation-x={-Math.PI / 2}><ringGeometry args={[0.28, 0.37, 24]} /><meshBasicMaterial color={palette.accent} /></mesh></group>;
}
function CameraRig({ command, reduced, menu }: { command: CameraCommand; reduced: boolean; menu: boolean }) {
 const controls = useRef<OrbitControlsType>(null); const { camera, size } = useThree();
 const baseZoom = size.width < 600 ? 23 : 45;
 useEffect(() => { camera.zoom = baseZoom; camera.updateProjectionMatrix(); }, [baseZoom, camera]);
 const destination = useRef<Vector3 | null>(null);
 useEffect(() => {
  if (command.mode === 'zoom-in' || command.mode === 'zoom-out') { camera.zoom = Math.min(100, Math.max(22, camera.zoom * (command.mode === 'zoom-in' ? 1.2 : 1 / 1.2))); camera.updateProjectionMatrix(); }
  else { const next = command.mode === 'top' ? new Vector3(0, 23, 0.01) : new Vector3(14, 16, 20); destination.current = next; controls.current?.target.set(0, 0, 0); if (command.mode === 'reset') { camera.zoom = baseZoom; camera.updateProjectionMatrix(); } }
 }, [command, camera, baseZoom]);
 useFrame((_, dt) => { const next = destination.current; if (!next) return; if (reduced) camera.position.copy(next); else camera.position.lerp(next, 1 - Math.exp(-7 * Math.min(dt, 0.05))); controls.current?.update(); if (camera.position.distanceTo(next) < 0.03) destination.current = null; });
 return <OrbitControls ref={controls} makeDefault autoRotate={menu && !reduced} autoRotateSpeed={0.3} enableDamping={!reduced} minZoom={22} maxZoom={100} minPolarAngle={0.01} maxPolarAngle={Math.PI / 2.5} maxDistance={40} onStart={() => { destination.current = null; }} onChange={() => { const c = controls.current; if (c) { c.target.x = Math.min(5, Math.max(-5, c.target.x)); c.target.z = Math.min(5, Math.max(-5, c.target.z)); } }} />;
}
function World({ world, level, visual, selected, onSelect, onEdge, menu, reduced, palette }: Props & { palette: ScenePalette }) {
 const isSpace = world === 'space-detective'; const isCity = world === 'network-city' || world === 'grid-city' || world === 'route-masters';
 const nodes = level.graph?.nodes ?? [];
 const rawBearings = level.environment.visualMetadata?.['bearingMeasurements'];
 const bearingLines = Array.isArray(rawBearings) ? rawBearings.flatMap((measurement, index) => {
  if (typeof measurement !== 'object' || measurement === null) return [];
  const item = measurement as Record<string, unknown>;
  const originId = item['originId']; const angleDegrees = item['angleDegrees'];
  if (typeof originId !== 'string' || typeof angleDegrees !== 'number' || !Number.isFinite(angleDegrees)) return [];
  const anchor = level.geometry?.referencePoints?.find(point => point.id === originId);
  if (!anchor) return [];
  const angle = angleDegrees * Math.PI / 180;
  const from = new Vector3(anchor.position.x, 0.2, anchor.position.y);
  const to = new Vector3(anchor.position.x + Math.cos(angle) * 12, 0.2, anchor.position.y + Math.sin(angle) * 12);
  return [{ id: `${originId}-${index}`, from, to, color: index === 0 ? palette.accent : palette.visited }];
 }) : [];
 const positions = useMemo(() => new Map(nodes.map(n => [n.id, new Vector3(n.position?.x ?? 0, 0.2, n.position?.y ?? 0)])), [nodes]);
 const current = positions.get(visual.currentNode ?? 'harbour')?.clone() ?? new Vector3(-5, 0.6, 2); current.y = 0.65;
 return <group>
 {!isSpace && <Surface palette={palette} />}
 {isSpace && <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, 0]} receiveShadow><circleGeometry args={[14, 48]} /><meshStandardMaterial color={palette.space} roughness={0.9} /></mesh>}
 {world === 'grid-city' && <gridHelper args={[16, 8, palette.rail, palette['deep-water']]} position={[0, -0.3, 0]} />}
 {(level.graph?.edges ?? []).map(e => { const a = positions.get(e.source); const b = positions.get(e.target); if (!a || !b) return null; const blocked = visual.blocked.includes(e.id); const lit = visual.path.includes(e.id) || visual.traversed.includes(e.id); return <group key={e.id}><Bridge a={a} b={b} color={blocked ? palette.accent : lit ? palette.visited : palette.path} palette={palette} blocked={blocked} onClick={() => onEdge(e.id)} />{world === 'route-masters' && !menu && <Html center position={[(a.x + b.x) / 2, 0.8, (a.z + b.z) / 2]}><span className="edge-label">{e.weights?.time ?? '—'} min{blocked ? ' · Closed' : ''}</span></Html>}</group>; })}
 {nodes.map((n, i) => { const pos = positions.get(n.id); if (!pos) return null;
  const visited = visual.visited.includes(n.id); const discovered = visual.discovered.includes(n.id); const component = visual.components.findIndex(c => c.includes(n.id));
  const landColor = isSpace ? palette.moon : isCity ? palette.sand : palette.land;
  return <group key={n.id} position={[pos.x, 0, pos.z]} onClick={e => { e.stopPropagation(); onSelect(n.id); }}>
   <mesh position={[0, -0.32, 0]} receiveShadow castShadow><cylinderGeometry args={[isCity ? 1.35 : 1.6, isCity ? 1.3 : 1.25, 0.7, isCity ? 4 : 9]} /><meshStandardMaterial color={palette.rock} flatShading /></mesh>
   <mesh position={[0, 0.04, 0]} receiveShadow><cylinderGeometry args={[isCity ? 1.42 : 1.66, isCity ? 1.4 : 1.57, 0.14, isCity ? 4 : 12]} /><meshStandardMaterial color={landColor} roughness={0.95} flatShading /></mesh>
   {!isSpace && !isCity && <mesh rotation-x={-Math.PI / 2} position={[0, 0.12, 0]}><ringGeometry args={[1.5, 1.65, 24]} /><meshStandardMaterial color={palette.sand} /></mesh>}
   {i === 5 || isSpace ? <group position={[0.1, 0.14, -0.25]}><Beacon palette={palette} space={isSpace} /></group> : <Suspense fallback={null}><Model url={isCity ? city.url : house.url} height={isCity ? 1.8 : 1.1} position={[0.1, 0.13, -0.25]} rotation={0.5} /></Suspense>}
   {!isSpace && <Suspense fallback={null}><Model url={trees.url} height={1.1} position={[-0.75, 0.14, -0.55]} rotation={i} /></Suspense>}
   {isSpace && <mesh position={[-0.6, 0.15, 0.4]}><dodecahedronGeometry args={[0.4]} /><meshStandardMaterial color={palette.rock} flatShading /></mesh>}
   <mesh rotation-x={-Math.PI / 2} position={[0.3, 0.15, 0.6]}><ringGeometry args={[selected === n.id ? 0.38 : 0.2, selected === n.id ? 0.47 : 0.3, 24]} /><meshBasicMaterial color={visited ? palette.visited : discovered ? palette.discovered : component === 1 ? palette.accent : palette.paper} /></mesh>
   {!menu && <Html center position={[0, 2.25, 0]}><span className={`node-label ${selected === n.id ? 'selected' : ''}`}>{visited ? '✓ ' : discovered ? '○ ' : ''}{n.id}{world === 'grid-city' ? ` (${n.position?.x}, ${n.position?.y})` : ''}{visual.costs[n.id] !== undefined ? ` · ${visual.costs[n.id]}` : ''}</span></Html>}
  </group>;
 })}
 {isSpace && (level.geometry?.referencePoints ?? []).filter(r => r.measuredDistance !== undefined).map((r, i) => <mesh key={r.id} rotation-x={-Math.PI / 2} position={[r.position.x, 0.18 + i * 0.01, r.position.y]}><ringGeometry args={[Math.max(0, (r.measuredDistance ?? 0) - 0.035), r.measuredDistance ?? 0, 64]} /><meshBasicMaterial color={i === 0 ? palette.accent : i === 1 ? palette.visited : palette.discovered} transparent opacity={0.7} /></mesh>)}
 {isSpace && bearingLines.map(line => <Line key={line.id} points={[line.from, line.to]} color={line.color} lineWidth={2} transparent opacity={0.72} />)}
 {isSpace && visual.position && <group position={[visual.position.x, 0.22, visual.position.y]}><mesh rotation-x={-Math.PI / 2}><ringGeometry args={[0.3, 0.4, 32]} /><meshBasicMaterial color={palette.accent} /></mesh><Html center position={[0, 0.8, 0]}><span className="edge-label">Signal · error {visual.residualError?.toFixed(2) ?? '—'}</span></Html></group>}
 {world === 'navigator-hq' && <group position={[0, 0.2, -0.4]}><mesh castShadow><cylinderGeometry args={[0.5, 1.1, 2, 6]} /><meshStandardMaterial color={palette.building} /></mesh><mesh position={[0, 1.5, 0]}><octahedronGeometry args={[0.6]} /><meshStandardMaterial color={palette.accent} metalness={0.4} roughness={0.3} /></mesh></group>}
 <Explorer target={current} palette={palette} reduced={reduced} vehicle={world === 'grid-city' || world === 'route-masters'} />
 </group>;
}
function Ready({ signal }: { signal(): void }) { const done = useRef(false); useFrame(() => { if (!done.current) { done.current = true; signal(); } }); return null; }
export default function WorldScene(props: Props) {
 const palette = useMemo(scenePalette, []); const wrapper = useRef<HTMLDivElement>(null);
 return <div className={`world-canvas ${props.menu ? 'menu-canvas' : ''}`} ref={wrapper} aria-label={`${props.world} interactive 3D world`}>
 <Canvas orthographic camera={{ position: [14, 16, 20], zoom: 45, near: 0.1, far: 250 }} dpr={props.quality === 'high' ? [1, 1.5] : 1} shadows={props.quality !== 'low'} gl={{ antialias: props.quality !== 'low', alpha: true }}>
  <ambientLight intensity={0.8} /><hemisphereLight args={[palette.paper, palette['deep-water'], 1.2]} />
  <directionalLight position={[-8, 18, 8]} intensity={3} castShadow={props.quality !== 'low'} shadow-mapSize={props.quality === 'high' ? [1024, 1024] : [512, 512]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-normalBias={0.04} />
  <Environment resolution={64}><Lightformer intensity={1.5} position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[15, 15, 1]} /><Lightformer color={palette.water} intensity={1} position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[20, 8, 1]} /></Environment>
  <World {...props} palette={palette} /><CameraRig command={props.cameraCommand} reduced={props.reduced} menu={props.menu ?? false} />
  <Suspense fallback={null}><Model url={trees.url} height={0.01} position={[0, -5, 0]} /><Ready signal={() => { if (wrapper.current) wrapper.current.dataset['sceneReady'] = '1'; }} /></Suspense>
 </Canvas></div>;
}
