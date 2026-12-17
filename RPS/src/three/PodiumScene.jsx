import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Toon, BlobShadow, useGeometry, roundedBox, damp } from './toon.jsx';
import Burst from './Burst.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';

const SLOTS = [
  { rank: 1, x: 0, h: 3.0, color: '#ffc93c', delay: 0.85 },
  { rank: 2, x: -3.47, h: 2.0, color: '#d5deec', delay: 0.4 },
  { rank: 3, x: 3.47, h: 1.4, color: '#f2a766', delay: 0.1 }
];

function Cup() {
  const base = useGeometry(() => new THREE.CylinderGeometry(0.42, 0.5, 0.16, 20));
  const stem = useGeometry(() => new THREE.CylinderGeometry(0.1, 0.14, 0.4, 12));
  const bowl = useGeometry(() => new THREE.CylinderGeometry(0.66, 0.32, 0.74, 24));
  const handle = useGeometry(() => new THREE.TorusGeometry(0.24, 0.06, 8, 16));
  return (
    <group>
      <Toon geometry={base} color="#e6a800" outline={0.035} position={[0, 0.08, 0]} />
      <Toon geometry={stem} color="#ffc93c" outline={0.035} position={[0, 0.36, 0]} />
      <Toon geometry={bowl} color="#ffd75e" outline={0.04} position={[0, 0.93, 0]} />
      <Toon geometry={handle} color="#ffc93c" outline={0.03} position={[-0.72, 0.98, 0]} scale={[1, 1.2, 1]} />
      <Toon geometry={handle} color="#ffc93c" outline={0.03} position={[0.72, 0.98, 0]} scale={[1, 1.2, 1]} />
    </group>
  );
}

function Medal({ color }) {
  const ring = useGeometry(() => new THREE.TorusGeometry(0.42, 0.1, 10, 24));
  const disc = useGeometry(() => new THREE.CylinderGeometry(0.34, 0.34, 0.1, 24));
  return (
    <group position={[0, 0.5, 0]}>
      <Toon geometry={disc} color={color} outline={0.035} rotation={[Math.PI / 2, 0, 0]} />
      <Toon geometry={ring} color={color} outline={0.035} />
    </group>
  );
}

function Column({ slot, active, runKey }) {
  const { calm } = useCalm();
  const group = useRef();
  const top = useRef();
  const clock = useRef(0);
  const geometry = useGeometry(() => {
    const g = roundedBox(2.4, slot.h, 2.2, 0.14, 3);
    g.translate(0, slot.h / 2, 0);
    return g;
  }, [slot.h]);

  useEffect(() => {
    clock.current = 0;
  }, [runKey]);

  useFrame((_, dt) => {
    clock.current += dt;
    const ready = calm || clock.current > slot.delay;
    const target = active && ready ? 1 : 0.04;
    const k = calm ? 1000 : 1;
    if (group.current) {
      const s = damp(group.current.scale.y, target, 7 * k, dt);
      group.current.scale.y = s;
      if (top.current) top.current.position.y = slot.h * s;
    }
  });

  return (
    <group position={[slot.x, 0, 0]}>
      <BlobShadow size={3.4} position={[0, 0.02, 0]} opacity={0.7} />
      <group ref={group} scale={[1, 0.04, 1]}>
        <Toon geometry={geometry} color={slot.color} outline={0.05} />
      </group>
      {active && (
        <group ref={top} position={[0, slot.h * 0.04, 0]} scale={slot.rank === 1 ? 1 : 0.9}>
          {slot.rank === 1 ? <Cup /> : <Medal color={slot.color} />}
        </group>
      )}
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    camera.zoom = Math.min(size.width / 10.4, size.height / 5.2);
    camera.position.set(0, 2.1, 20);
    camera.lookAt(0, 2.1, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

/** 3D podium: gold in the middle, silver left, bronze right. */
export default function PodiumScene({ count = 3, runKey = 0 }) {
  const { calm } = useCalm();
  const [fire, setFire] = useState(0);
  useEffect(() => {
    if (calm) return undefined;
    const id = setTimeout(() => setFire((n) => n + 1), 1500);
    return () => clearTimeout(id);
  }, [runKey, calm]);

  return (
    <>
      <Rig />
      {SLOTS.map((slot) => (
        <Column key={slot.rank} slot={slot} active={count >= slot.rank} runKey={runKey} />
      ))}
      {!calm && <Burst trigger={fire} count={70} origin={[0, 4.3, 0.8]} power={1.3} spread={1.8} />}
    </>
  );
}
