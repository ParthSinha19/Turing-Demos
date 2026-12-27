import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import Creature from './Creature.jsx';
import { creatureLabel } from './label.js';

/** Frames the whole play area between the panels at the top and bottom of the screen. */
function Camera({ frame, tall, inset }) {
  const { camera, size } = useThree();
  const { x, far, near, lift: steep } = frame;
  const [wideTop, wideBottom] = inset;
  useEffect(() => {
    const points = [-x, x].flatMap((px) => [[px, 0, near], [px, 0, far], [px, 2, far]]).map((p) => new THREE.Vector3(...p));
    // On narrow screens the panels sit above and below the world, so it needs no room for them.
    const narrow = window.innerWidth <= 700;
    const top = narrow ? 40 : wideTop;
    const bottom = narrow ? 30 : wideBottom;
    const safeHeight = Math.max(200, size.height - top - bottom);
    const aim = new THREE.Vector3(0, 0.4, (near + far) / 2);
    const lift = steep || (tall ? 0.8 : 0.57); // tall or crowded scenes look down more steeply, so rows don't hide each other
    const bounds = (distance) => {
      camera.clearViewOffset();
      camera.position.set(0, distance * lift, distance * Math.sqrt(1 - lift * lift)).add(aim);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const seen = points.map((p) => p.clone().project(camera));
      const xs = seen.map((p) => ((p.x + 1) / 2) * size.width);
      const ys = seen.map((p) => ((1 - p.y) / 2) * size.height);
      return { width: Math.max(...xs) - Math.min(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    };
    let low = 6;
    let high = 110;
    for (let i = 0; i < 24; i += 1) {
      const middle = (low + high) / 2;
      const box = bounds(middle);
      if (box.width > size.width * 0.95 || box.bottom - box.top > safeHeight) low = middle; else high = middle;
    }
    const box = bounds(high);
    camera.setViewOffset(size.width, size.height, 0, (box.top + box.bottom) / 2 - (top + safeHeight / 2), size.width, size.height);
  }, [camera, size, x, far, near, steep, tall, wideTop, wideBottom]);
  return null;
}

function Camp({ color, lit, still, seed }) {
  const flame = useRef();
  useFrame(({ clock }) => {
    if (flame.current && !still) flame.current.scale.y = 1 + Math.sin(clock.elapsedTime * 9 + seed) * 0.18;
  });
  return <>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.62, 0.78, 36]} /><meshBasicMaterial color={color} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} rotation={[0, (i * Math.PI) / 3, Math.PI / 2]} position={[0, 0.1, 0]}>
      <cylinderGeometry args={[0.09, 0.09, 0.85, 8]} /><meshStandardMaterial color="#6d4a5c" />
    </mesh>)}
    {lit && <>
      <group ref={flame} position={[0, 0.2, 0]}>
        <mesh position={[0, 0.35, 0]}><coneGeometry args={[0.28, 0.75, 14]} /><meshBasicMaterial color="#ffab52" /></mesh>
        <mesh position={[0, 0.27, 0.06]}><coneGeometry args={[0.16, 0.45, 12]} /><meshBasicMaterial color="#fff0a1" /></mesh>
      </group>
      <pointLight position={[0, 1.2, 0]} color="#ffb060" intensity={10} distance={6} />
    </>}
  </>;
}

function Gate({ color, lit, still }) {
  return <>
    {[-1.15, 1.15].map((x) => <mesh key={x} position={[x, 1, 0]}><cylinderGeometry args={[0.14, 0.2, 2, 14]} /><meshStandardMaterial color="#c9ccff" /></mesh>)}
    <mesh position={[0, 2, 0]}><torusGeometry args={[1.15, 0.14, 12, 40, Math.PI]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={lit ? 1 : 0.35} /></mesh>
    <mesh position={[0, 1.3, -0.05]}><planeGeometry args={[2.2, 2.6]} /><meshBasicMaterial color={color} transparent opacity={lit ? 0.3 : 0.12} depthWrite={false} /></mesh>
    {lit && !still && <Sparkles count={14} scale={[2, 1.5, 0.4]} position={[0, 2.4, 0]} size={4} speed={0.2} color="#fff0a1" />}
  </>;
}

const point = new THREE.Vector3();

/** A tappable place (a gate or a campfire) with its name button kept above it. */
function Zone({ zone, tags, still }) {
  useFrame(({ camera, size }) => {
    const tag = tags.current.get(zone.key);
    if (!tag) return;
    point.set(zone.pos[0], zone.kind === 'gate' ? 3.35 : 2.3, zone.pos[1] + (zone.kind === 'gate' ? 0 : -1.1)).project(camera);
    tag.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`;
    tag.style.visibility = 'visible';
  });
  const Shape = zone.kind === 'gate' ? Gate : Camp;
  return <group position={[zone.pos[0], 0, zone.pos[1]]}
    onClick={zone.onSelect && ((event) => { event.stopPropagation(); zone.onSelect(); })}>
    <Shape color={zone.color} lit={zone.lit} still={still} seed={zone.pos[0]} />
  </group>;
}

function Ground({ color }) {
  const plants = [[-9.2, -2, '#5ce4dd'], [9.4, -1.5, '#ff91c8'], [-8, -6.5, '#a78bfa'], [8, -6.8, '#b7ef72'], [-10, 2.5, '#ffc96b'], [10, 3, '#75aaff'], [-3, -9, '#ff91c8'], [3.4, -9.2, '#5ce4dd']];
  return <group>
    <mesh position={[0, -1.02, -1]}><cylinderGeometry args={[12, 9, 2, 56]} /><meshStandardMaterial color="#3b3a86" roughness={0.95} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -1]}><circleGeometry args={[11.6, 56]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
    {plants.map(([x, z, leaf]) => <group key={`${x}${z}`} position={[x, 0, z]}>
      <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.07, 0.14, 1.1, 8]} /><meshStandardMaterial color="#7a78c4" /></mesh>
      <mesh position={[0, 1.2, 0]}><sphereGeometry args={[0.34, 18, 14]} /><meshStandardMaterial color={leaf} emissive={leaf} emissiveIntensity={0.45} /></mesh>
    </group>)}
  </group>;
}

/**
 * The little planet every mission is played on.
 * creatures: [{ alien, spot: [x, z], tag, example, selected, refused, onSelect }]
 * zones:     [{ key, kind: 'gate' | 'camp', pos, color, lit, label, detail, active, onSelect }]
 */
export default function World({ creatures, zones = [], pad, frame, ground = '#4a5aa8', tall, still, inset = [120, 90] }) {
  const tags = useRef(new Map());
  const keep = (id) => (node) => { if (node) tags.current.set(id, node); else tags.current.delete(id); };
  return <>
    <Canvas dpr={[1, 1.75]} camera={{ fov: 40 }}>
      <color attach="background" args={['#0d1033']} />
      <fog attach="fog" args={['#0d1033', 45, 110]} />
      <Camera frame={frame} tall={tall} inset={inset} />
      <hemisphereLight args={['#dfe4ff', '#3a2d6b', 1.5]} />
      <directionalLight position={[5, 9, 7]} intensity={1.6} />
      <Stars radius={60} depth={25} count={700} factor={3} fade speed={0} />
      <Ground color={ground} />
      {pad && <group position={[pad[0], 0, pad[1]]}>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9, 1.15, 48]} /><meshBasicMaterial color="#72e8df" /></mesh>
        <mesh position={[0, 1.1, 0]}><cylinderGeometry args={[1.1, 1.1, 2.2, 36, 1, true]} /><meshBasicMaterial color="#72e8df" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      </group>}
      {zones.map((zone) => <Zone key={zone.key} zone={zone} tags={tags} still={still} />)}
      {creatures.map((c) => <Creature key={c.alien.id} alien={c.alien} spot={c.spot} tags={tags} still={still}
        selected={c.selected} mood={c.refused ? 'no' : ''} onSelect={c.onSelect} />)}
    </Canvas>
    <div className="creature-tags">
      {zones.map((zone) => zone.label && <button key={zone.key} ref={keep(zone.key)} type="button" data-help={zone.key} aria-disabled={!zone.onSelect}
        className={`creature-tag zone-tag ${zone.active ? 'is-selected' : ''}`} style={{ '--zone': zone.color }} onClick={zone.onSelect}>
        <b>{zone.label}</b>{zone.detail && <small>{zone.detail}</small>}
      </button>)}
      {creatures.map((c) => c.tag && (c.example
        ? <span key={`${c.alien.id}-example`} ref={keep(c.alien.id)} data-help={c.alien.id} className="creature-tag creature-tag--example">{c.tag}</span>
        : <button key={c.alien.id} ref={keep(c.alien.id)} type="button" data-help={c.alien.id} className={`creature-tag ${c.small ? 'creature-tag--small' : ''} ${c.selected ? 'is-selected' : ''}`} aria-label={creatureLabel(c.alien)} onClick={() => c.onSelect?.(c.alien)}>{c.tag}</button>))}
    </div>
  </>;
}
