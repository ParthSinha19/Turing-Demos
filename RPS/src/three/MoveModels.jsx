import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Toon, roundedBox, useGeometry, damp } from './toon.jsx';
import CuteFace from './CuteFace.jsx';

/** Hash a position so shared vertices get identical offsets (no cracks in the rock). */
function jitter(x, y, z) {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return n - Math.floor(n) - 0.5;
}

export function Rock({ mood = 'happy' }) {
  const geometry = useGeometry(() => {
    let g = new THREE.IcosahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const k = 1 + jitter(x, y, z) * 0.22;
      pos.setXYZ(i, x * k * 1.08, y * k * 0.88, z * k);
    }
    g.computeVertexNormals(); // non-indexed → flat, chunky facets
    return g;
  });
  const bump = useGeometry(() => new THREE.IcosahedronGeometry(0.34, 0));
  return (
    <group>
      <Toon geometry={geometry} color="#bdb5ab" outline={0.055} />
      <Toon geometry={bump} color="#cfc8be" outline={0.04} position={[-0.7, 0.62, 0.15]} rotation={[0.4, 0.6, 0]} />
      <Toon geometry={bump} color="#a39b91" outline={0.04} position={[0.78, -0.45, 0.3]} scale={0.7} rotation={[0.9, 0.1, 0.3]} />
      <CuteFace mood={mood} position={[0, 0.05, 0.93]} scale={1.15} />
    </group>
  );
}

export function Paper({ mood = 'happy' }) {
  const sheet = useGeometry(() => roundedBox(1.7, 2.15, 0.16, 0.08));
  const line = useGeometry(() => new THREE.BoxGeometry(1, 0.09, 0.02));
  const fold = useGeometry(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.5, 0);
    s.lineTo(0, -0.5);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  });
  return (
    <group rotation={[0, 0, -0.06]}>
      <Toon geometry={sheet} color="#ffffff" outline={0.05} />
      <mesh geometry={fold} position={[0.35, 1.07, 0.09]}>
        <meshBasicMaterial color="#cfe0ff" />
      </mesh>
      {[-0.55, -0.8, -1.0].map((y, i) => (
        <mesh key={y} geometry={line} position={[i === 2 ? -0.18 : 0, y, 0.09]} scale={[i === 2 ? 0.8 : 1.25, 1, 1]}>
          <meshBasicMaterial color="#8bb8ff" />
        </mesh>
      ))}
      <CuteFace mood={mood} position={[0, 0.35, 0.1]} scale={1.1} />
    </group>
  );
}

export function Scissors({ mood = 'happy', snipping = true }) {
  const a = useRef();
  const b = useRef();
  const blade = useGeometry(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0);
    s.lineTo(0.17, 0);
    s.lineTo(0.12, 1.5);
    s.lineTo(-0.05, 1.82);
    s.lineTo(-0.17, 1.4);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 });
  });
  const ring = useGeometry(() => new THREE.TorusGeometry(0.34, 0.11, 12, 28));
  const hub = useGeometry(() => new THREE.CylinderGeometry(0.34, 0.34, 0.2, 28));
  const arm = useGeometry(() => new THREE.CylinderGeometry(0.1, 0.1, 0.8, 10));

  useFrame(({ clock }, dt) => {
    const open = snipping ? 0.28 + Math.sin(clock.elapsedTime * 5) * 0.12 : 0.3;
    if (a.current) a.current.rotation.z = damp(a.current.rotation.z, open, 14, dt);
    if (b.current) b.current.rotation.z = damp(b.current.rotation.z, -open, 14, dt);
  });

  const Half = ({ innerRef, flip }) => (
    <group ref={innerRef}>
      <Toon geometry={blade} color="#e6edf5" outline={0.04} position={[0, 0.1, flip ? -0.05 : -0.05]} />
      <Toon geometry={arm} color="#ff6b8b" outline={0.04} position={[flip ? 0.0 : 0.0, -0.3, 0]} />
      <Toon geometry={ring} color="#ff6b8b" outline={0.045} position={[0, -0.95, 0]} />
    </group>
  );

  return (
    <group position={[0, -0.1, 0]} scale={0.95}>
      <Half innerRef={a} />
      <Half innerRef={b} flip />
      <Toon geometry={hub} color="#ffc93c" outline={0.045} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.05, 0.08]} />
      <CuteFace mood={mood} position={[0, 0.07, 0.2]} scale={0.6} gap={0.32} />
    </group>
  );
}

/** Pick the right model by name. */
export default function MoveModel({ move, mood = 'happy', ...props }) {
  return (
    <group {...props}>
      {move === 'rock' && <Rock mood={mood} />}
      {move === 'paper' && <Paper mood={mood} />}
      {move === 'scissors' && <Scissors mood={mood} />}
    </group>
  );
}

/** Mystery box shown while nobody has revealed yet. */
export function MysteryBox({ color = '#6c4dff' }) {
  const box = useGeometry(() => roundedBox(1.6, 1.6, 1.6, 0.3, 4));
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.font = '800 200px "Baloo 2", "Trebuchet MS", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.strokeStyle = '#1b2559';
    g.lineWidth = 16;
    g.strokeText('?', 128, 138);
    g.fillText('?', 128, 138);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group>
      <Toon geometry={box} color={color} outline={0.055} />
      <mesh position={[0, 0, 0.82]}>
        <planeGeometry args={[1.2, 1.2]} />
        <meshBasicMaterial map={texture} transparent />
      </mesh>
    </group>
  );
}
