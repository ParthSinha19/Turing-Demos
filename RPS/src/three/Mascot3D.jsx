import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Toon, BlobShadow, roundedBox, useGeometry, damp } from './toon.jsx';
import CuteFace from './CuteFace.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';

const PALETTES = {
  fizz: { body: '#1fc8b0', head: '#2fd9c0', screen: '#16204f', accent: '#ffc93c', ear: '#ff5d73', eye: '#eafffb', hand: '#ff5d73' },
  rival: { body: '#ff6b8b', head: '#ff849f', screen: '#2a1238', accent: '#6c4dff', ear: '#ffc93c', eye: '#fff0f3', hand: '#ffc93c' }
};

/**
 * Fizz, the 3D helper bot — built from rounded boxes with a cel-shaded ink outline.
 * mood: happy | excited | thinking | sad | neutral
 */
export default function Mascot3D({ mood = 'happy', palette = 'fizz', wave = false, look = true, ...props }) {
  const { calm } = useCalm();
  const p = PALETTES[palette] || PALETTES.fizz;
  const floatRef = useRef();
  const headRef = useRef();
  const armL = useRef();
  const armR = useRef();
  const ball = useRef();
  const flame = useRef();
  const shadow = useRef();

  const bodyGeo = useGeometry(() => roundedBox(1.3, 1.05, 1.0, 0.32, 4));
  const headGeo = useGeometry(() => roundedBox(1.95, 1.5, 1.4, 0.44, 4));
  const screenGeo = useGeometry(() => roundedBox(1.58, 1.05, 0.14, 0.16, 3));
  const earGeo = useGeometry(() => new THREE.CylinderGeometry(0.24, 0.24, 0.3, 20));
  const stalkGeo = useGeometry(() => new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8));
  const ballGeo = useGeometry(() => new THREE.SphereGeometry(0.19, 20, 16));
  const beltGeo = useGeometry(() => new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24));
  const armGeo = useGeometry(() => new THREE.CapsuleGeometry(0.15, 0.42, 6, 12));
  const handGeo = useGeometry(() => new THREE.SphereGeometry(0.2, 16, 12));
  const jetGeo = useGeometry(() => new THREE.CylinderGeometry(0.4, 0.28, 0.24, 20));
  const flameGeo = useGeometry(() => new THREE.ConeGeometry(0.2, 0.5, 14));
  const cheekGeo = useGeometry(() => new THREE.CircleGeometry(0.12, 16));
  const k = calm ? 1000 : 1;

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    const excited = mood === 'excited';
    const sad = mood === 'sad';
    const thinking = mood === 'thinking';

    if (floatRef.current) {
      const hop = excited && !calm ? Math.abs(Math.sin(t * 5)) * 0.28 : 0;
      const targetY = (calm ? 0 : Math.sin(t * 1.8) * 0.07) + hop + (sad ? -0.12 : 0);
      floatRef.current.position.y = damp(floatRef.current.position.y, targetY, 10 * k, dt);
      if (shadow.current) {
        const s = 1 - Math.min(0.35, floatRef.current.position.y * 0.6);
        shadow.current.scale.set(s, s, s);
      }
    }
    if (headRef.current) {
      const tx = look && !calm ? pointer.x * 0.5 : 0;
      const ty = look && !calm ? -pointer.y * 0.22 : 0;
      headRef.current.rotation.y = damp(headRef.current.rotation.y, tx, 5 * k, dt);
      headRef.current.rotation.x = damp(headRef.current.rotation.x, ty + (sad ? 0.28 : 0), 5 * k, dt);
      headRef.current.rotation.z = damp(headRef.current.rotation.z, thinking ? 0.16 : sad ? -0.05 : 0, 6 * k, dt);
    }
    const waving = (wave || excited) && !calm;
    if (armR.current) {
      const target = waving ? 2.5 + Math.sin(t * 9) * 0.45 : thinking ? 2.0 : sad ? 0.1 : 0.32;
      armR.current.rotation.z = damp(armR.current.rotation.z, target, 9 * k, dt);
    }
    if (armL.current) {
      const target = excited && !calm ? -2.5 - Math.sin(t * 9 + 1) * 0.45 : sad ? -0.1 : -0.32;
      armL.current.rotation.z = damp(armL.current.rotation.z, target, 9 * k, dt);
    }
    if (ball.current) {
      ball.current.position.y = 1.2 + (calm ? 0 : Math.sin(t * 3.2) * 0.05);
      ball.current.scale.setScalar(1 + (excited && !calm ? Math.sin(t * 12) * 0.12 : 0));
    }
    if (flame.current && !calm) flame.current.scale.set(1, 0.85 + Math.sin(t * 28) * 0.2, 1);
  });

  return (
    <group {...props}>
      <BlobShadow ref={shadow} size={3.2} position={[0, -1.15, 0]} />
      <group ref={floatRef}>
        {/* hover jet */}
        <Toon geometry={jetGeo} color="#3a4580" outline={0.04} position={[0, -0.72, 0]} />
        <mesh ref={flame} geometry={flameGeo} position={[0, -1.08, 0]} rotation={[Math.PI, 0, 0]}>
          <meshBasicMaterial color="#ffb02e" />
        </mesh>

        {/* body */}
        <Toon geometry={bodyGeo} color={p.body} outline={0.05} position={[0, 0, 0]} />
        <Toon geometry={beltGeo} color={p.accent} outline={0.035} position={[0, -0.02, 0.5]} rotation={[Math.PI / 2, 0, 0]} />

        {/* arms */}
        <group ref={armL} position={[-0.82, 0.22, 0]} rotation={[0, 0, -0.32]}>
          <Toon geometry={armGeo} color={p.body} outline={0.04} position={[0, -0.32, 0]} />
          <Toon geometry={handGeo} color={p.hand} outline={0.04} position={[0, -0.68, 0]} />
        </group>
        <group ref={armR} position={[0.82, 0.22, 0]} rotation={[0, 0, 0.32]}>
          <Toon geometry={armGeo} color={p.body} outline={0.04} position={[0, -0.32, 0]} />
          <Toon geometry={handGeo} color={p.hand} outline={0.04} position={[0, -0.68, 0]} />
        </group>

        {/* head */}
        <group ref={headRef} position={[0, 1.3, 0]}>
          <Toon geometry={headGeo} color={p.head} outline={0.055} />
          <Toon geometry={earGeo} color={p.ear} outline={0.04} position={[-1.05, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} />
          <Toon geometry={earGeo} color={p.ear} outline={0.04} position={[1.05, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} />
          <Toon geometry={screenGeo} color={p.screen} outline={0.03} position={[0, 0, 0.66]} />
          <mesh geometry={cheekGeo} position={[-0.58, -0.22, 0.745]}>
            <meshBasicMaterial color="#ff5d73" transparent opacity={0.55} />
          </mesh>
          <mesh geometry={cheekGeo} position={[0.58, -0.22, 0.745]}>
            <meshBasicMaterial color="#ff5d73" transparent opacity={0.55} />
          </mesh>
          <CuteFace mood={mood} color={p.eye} shine={p.screen} mouthColor={p.eye} position={[0, 0.12, 0.76]} gap={0.4} scale={1.25} />
          {/* antenna */}
          <Toon geometry={stalkGeo} color="#8a93c7" outline={0.03} position={[0, 0.98, 0]} />
          <group ref={ball} position={[0, 1.2, 0]}>
            <Toon geometry={ballGeo} color={p.accent} emissive={p.accent} emissiveIntensity={0.55} outline={0.04} />
          </group>
        </group>
      </group>
    </group>
  );
}
