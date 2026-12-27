import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AlienModel } from './Creature.jsx';
import { ALIENS } from '../data/aliens.js';

// The five worlds of the story, left to right, each with one of its creatures standing on top.
const WORLDS = [
  { x: -8, y: -0.5, r: 1.15, color: '#4fc4bd', ring: false, alien: ALIENS[0] },
  { x: -4, y: 0.35, r: 1.3, color: '#e8895f', ring: true, alien: ALIENS[4] },
  { x: 0, y: -0.2, r: 1.65, color: '#6b62d6', ring: false, alien: ALIENS[6] },
  { x: 4, y: 0.35, r: 1.3, color: '#5f86e8', ring: true, alien: ALIENS[9] },
  { x: 8, y: -0.5, r: 1.15, color: '#d9a44e', ring: false, alien: ALIENS[17] },
];

// Creatures that share a body shape, so each close-up shows one family.
const FAMILY = ['round', 'square', 'triangle', 'oval', 'round'].map((shape, i) => ALIENS.filter((a) => a.shape === shape).slice(i % 3, (i % 3) + 3));

// One creature of each kind: what the storm left behind.
const MIXED = [[0, 4, 2], [1, 7, 3], [2, 5, 6], [3, 8, 4], [6, 9, 17]].map((ids) => ids.map((i) => ALIENS[i]));

function Camera({ halfWidth, halfHeight, lookY }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const halfTan = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(halfWidth / (halfTan * (size.width / size.height)), halfHeight / halfTan);
    camera.position.set(0, lookY + 0.8, distance);
    camera.lookAt(0, lookY, 0);
  }, [camera, size, halfWidth, halfHeight, lookY]);
  return null;
}

function Globe({ color, radius, ring, seed, still }) {
  const globe = useRef();
  useFrame((_, delta) => { if (!still) globe.current.rotation.y += delta * 0.12; });
  return <>
    <group ref={globe} rotation={[0.25, seed, 0]}>
      <mesh><sphereGeometry args={[radius, 48, 36]} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>
      {[[1, 0.4, 0.3], [-0.5, -0.6, 0.9], [-0.8, 0.5, -0.6]].map(([x, y, z]) => <mesh key={`${x}${z}`} position={[x * radius * 0.74, y * radius * 0.74, z * radius * 0.74]}>
        <sphereGeometry args={[radius * 0.3, 20, 16]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.22} />
      </mesh>)}
    </group>
    {ring && <mesh rotation={[1.95, 0.2, 0]}><torusGeometry args={[radius * 1.55, radius * 0.045, 10, 90]} /><meshStandardMaterial color="#d9ccff" emissive="#8b7fe0" emissiveIntensity={0.5} /></mesh>}
  </>;
}

function Planet({ world, index, still, locked }) {
  return <group position={[world.x, world.y, 0]}>
    <Globe color={locked ? '#4a4d78' : world.color} radius={world.r} ring={world.ring} seed={index} still={still} />
    {!locked && <group position={[0, world.r - 0.08, 0.25]} scale={0.8}><AlienModel alien={world.alien} still={still} /></group>}
  </group>;
}

/** One creature on the close-up planet: tumbled by the storm, or happily back home. */
function Friend({ alien, index, mood, radius, still }) {
  const body = useRef();
  const angle = (index - 1) * 0.74;
  const storm = mood === 'storm';
  const reach = radius + (storm ? [0.7, 1.15, 0.5][index] : -0.06);
  const tilt = storm ? [0.75, -0.45, -0.9][index] : -angle * 0.7;
  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime * (storm ? 1.1 : 3) + index * 2;
    body.current.position.y = storm ? Math.sin(t) * 0.14 : Math.abs(Math.sin(t)) * 0.22;
    body.current.rotation.z = storm ? Math.sin(t * 0.7) * 0.2 : 0;
  });
  return <group position={[Math.sin(angle) * reach, Math.cos(angle) * reach, 0.8]} rotation={[0, 0, tilt]}>
    <group ref={body} scale={1.05}><AlienModel alien={alien} still={still} /></group>
  </group>;
}

function CloseUp({ index, mood, still }) {
  const world = WORLDS[index];
  const radius = 1.7;
  return <>
    <Camera halfWidth={3.5} halfHeight={3.7} lookY={1.15} />
    <Globe color={world.color} radius={radius} ring={world.ring} seed={index} still={still} />
    {(mood === 'storm' ? MIXED : FAMILY)[index].map((alien, i) => <Friend key={alien.id} alien={alien} index={i} mood={mood} radius={radius} still={still} />)}
    <group position={[-3.1, 2.4, -2.5]}><Globe color={WORLDS[(index + 2) % 5].color} radius={0.55} seed={1} still={still} /></group>
    <group position={[3, -0.7, -2]}><Globe color={WORLDS[(index + 4) % 5].color} radius={0.4} seed={2} still={still} /></group>
  </>;
}

export default function GalaxyWorld({ still, focus, mood = 'home', locked = [], label = 'Five colourful worlds, each with a little creature waiting' }) {
  return <Canvas dpr={[1, 1.75]} camera={{ fov: 34, position: [0, 1.2, 24] }} role="img" aria-label={label}>
    <hemisphereLight args={['#dfe4ff', '#3a2d6b', 1.35]} />
    <directionalLight position={[5, 7, 8]} intensity={1.8} />
    {focus === undefined
      ? <><Camera halfWidth={9.8} halfHeight={3.6} lookY={0.4} />{WORLDS.map((world, index) => <Planet key={world.x} world={world} index={index} still={still} locked={locked[index]} />)}</>
      : <CloseUp index={focus} mood={mood} still={still} />}
  </Canvas>;
}
