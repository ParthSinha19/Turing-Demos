import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

// Where the face sits, per body shape: [height, depth]. Matches the geometry below.
const FACE = { round: [0.82, 0.64], oval: [0.95, 0.5], square: [0.78, 0.6], triangle: [0.62, 0.6] };
const TOP = { round: 1.3, oval: 1.6, square: 1.28, triangle: 1.55 };
const SIDE = { round: 0.62, oval: 0.48, square: 0.6, triangle: 0.5 };

function coneProfile() {
  return [[0, 0], [0.55, 0.02], [0.78, 0.16], [0.74, 0.34], [0.5, 0.72], [0.24, 1.2], [0.12, 1.38], [0, 1.42]]
    .map(([x, y]) => new THREE.Vector2(x, y));
}

/** The outline is the clue in mission 1, so each shape must read clearly from the front. */
function Body({ shape, color }) {
  const points = useMemo(coneProfile, []);
  const material = <meshStandardMaterial color={color} roughness={0.55} />;
  if (shape === 'square') return <RoundedBox args={[1.2, 1.15, 1.1]} radius={0.14} position={[0, 0.68, 0]}>{material}</RoundedBox>;
  if (shape === 'triangle') return <mesh position={[0, 0.1, 0]}><latheGeometry args={[points, 32]} />{material}</mesh>;
  const oval = shape === 'oval';
  return <mesh position={[0, oval ? 0.85 : 0.72, 0]} scale={oval ? [0.76, 1.22, 0.76] : [1, 0.98, 1]}>
    <sphereGeometry args={[0.66, 32, 24]} />{material}
  </mesh>;
}

function Features({ alien, still }) {
  const wings = useRef([]);
  useFrame(({ clock }) => {
    if (still) return;
    wings.current.forEach((wing, i) => { if (wing) wing.rotation.y = (i ? -1 : 1) * Math.sin(clock.elapsedTime * 5) * 0.28; });
  });
  const [eyeY, eyeZ] = FACE[alien.shape];
  const eyeX = alien.eyes === 1 ? [0] : alien.eyes === 2 ? [-0.21, 0.21] : [-0.27, 0, 0.27];
  const eye = alien.eyes === 1 ? 0.2 : alien.eyes === 2 ? 0.155 : 0.12;
  const top = TOP[alien.shape];
  return <>
    {eyeX.map((x) => <group key={x} position={[x, eyeY, eyeZ - Math.abs(x) * 0.2]}>
      <mesh><sphereGeometry args={[eye, 20, 16]} /><meshStandardMaterial color="#fffdf8" roughness={0.3} /></mesh>
      <mesh position={[0, -0.01, eye * 0.82]}><sphereGeometry args={[eye * 0.45, 14, 12]} /><meshBasicMaterial color="#1c1838" /></mesh>
    </group>)}
    <mesh position={[0, eyeY - 0.27, eyeZ + 0.02]} rotation={[0, 0, Math.PI]}>
      <torusGeometry args={[0.1, 0.022, 8, 20, Math.PI]} /><meshBasicMaterial color="#2a2250" />
    </mesh>
    {alien.antennae && [-1, 1].map((side) => <group key={side} position={[side * 0.16, top - 0.08, 0]} rotation={[0, 0, side * -0.38]}>
      <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.028, 0.028, 0.45, 8]} /><meshStandardMaterial color="#cfd0ff" /></mesh>
      <mesh position={[0, 0.48, 0]}><sphereGeometry args={[0.09, 14, 12]} /><meshStandardMaterial color="#ffd37e" emissive="#ffb347" emissiveIntensity={0.7} /></mesh>
    </group>)}
    {alien.wings && [-1, 1].map((side, i) => <group key={side} ref={(node) => { wings.current[i] = node; }} position={[side * SIDE[alien.shape], 0.75, -0.15]}>
      <mesh position={[side * 0.34, 0.12, 0]} rotation={[0, 0, side * 0.45]} scale={[0.42, 0.25, 0.05]}>
        <sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color="#dff8ff" emissive="#7fd8ff" emissiveIntensity={0.25} transparent opacity={0.82} />
      </mesh>
    </group>)}
    {[-0.22, 0.22].map((x) => <mesh key={x} position={[x, 0.07, 0.2]} scale={[1, 0.55, 1.35]}>
      <sphereGeometry args={[0.15, 14, 10]} /><meshStandardMaterial color={alien.colorHex} roughness={0.7} />
    </mesh>)}
  </>;
}

/** Just the alien, standing on the origin, for scenes that move it their own way. */
export function AlienModel({ alien, still }) {
  return <><Body shape={alien.shape} color={alien.colorHex} /><Features alien={alien} still={still} /></>;
}

const point = new THREE.Vector3();

/**
 * One alien. It hops towards `spot` whenever that changes. Its name tag is ordinary page HTML
 * (so keyboards, screen readers and the helper can reach it) that is moved to follow it.
 */
export default function Creature({ alien, spot, tags, selected, mood, onSelect, still }) {
  const group = useRef();
  const body = useRef();
  const start = useRef(spot);
  const phase = Number(alien.id.slice(-2));
  useFrame(({ clock, camera, size }, delta) => {
    const node = group.current;
    const [x, z] = spot;
    const dx = x - node.position.x;
    const dz = z - node.position.z;
    const far = Math.hypot(dx, dz);
    const ease = still ? 1 : 1 - Math.exp(-delta * 2.6);
    node.position.x += dx * ease;
    node.position.z += dz * ease;
    const t = clock.elapsedTime * (far > 0.15 ? 11 : 2) + phase;
    body.current.position.y = still ? 0 : far > 0.15 ? Math.abs(Math.sin(t)) * 0.35 : Math.sin(t) * 0.035;
    body.current.rotation.z = still || mood !== 'no' ? 0 : Math.sin(clock.elapsedTime * 22) * 0.12;
    const tag = tags.current.get(alien.id);
    if (tag) {
      point.set(node.position.x, 0, node.position.z + 0.95).project(camera);
      tag.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px) translate(-50%, -50%)`;
      tag.style.visibility = 'visible';
    }
  });
  const choose = onSelect && ((event) => { event.stopPropagation?.(); onSelect(alien); });
  return <group ref={group} position={[start.current[0], 0, start.current[1]]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
      <circleGeometry args={[0.72, 32]} /><meshBasicMaterial color="#05061a" transparent opacity={0.35} depthWrite={false} />
    </mesh>
    {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
      <ringGeometry args={[0.76, 0.9, 40]} /><meshBasicMaterial color="#ffd37e" />
    </mesh>}
    <group ref={body} onClick={choose}
      onPointerOver={choose && ((event) => { event.stopPropagation(); document.body.style.cursor = 'pointer'; })}
      onPointerOut={() => { document.body.style.cursor = ''; }}>
      <AlienModel alien={alien} still={still} />
    </group>
  </group>;
}
