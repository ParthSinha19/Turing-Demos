import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import MoveModel, { MysteryBox } from './MoveModels.jsx';
import Mascot3D from './Mascot3D.jsx';
import Burst from './Burst.jsx';
import { Toon, BlobShadow, useGeometry, damp } from './toon.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';

const BASE_SCALE = { rock: 0.95, paper: 0.78, scissors: 0.8, box: 0.9 };

/** One side of the arena. Hidden "?" box → shake → reveal → clash → win/lose/draw reaction. */
function Fighter({ side, move, phase, role, roundKey, color }) {
  const { calm } = useCalm();
  const group = useRef();
  const clock = useRef(0);

  useEffect(() => {
    clock.current = 0;
  }, [phase, roundKey]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    clock.current += dt;
    const t = calm ? 10 : clock.current;
    const k = calm ? 1000 : 1;
    let x = side * 2.7;
    let y = 1.05 + (calm ? 0 : Math.sin(clock.current * 2 + side) * 0.06);
    let rz = 0;
    let s = 1;
    let lam = 8;

    if (phase === 'revealing') {
      const pump = Math.abs(Math.sin(Math.PI * Math.min(t, 0.9) * 3.4));
      x = side * 2.1;
      y = 1.05 + (t < 0.95 ? pump * 0.55 : 0);
      rz = Math.sin(t * 20) * 0.08 * side;
      lam = 22;
    } else if (phase === 'revealed') {
      lam = 18;
      if (t < 0.16) {
        x = side * 1.1;
      } else if (role === 'win') {
        const u = t - 0.16;
        x = side * 1.55;
        y = 1.05 + 0.4 * Math.abs(Math.sin(u * 6)) * Math.max(0, 1 - u / 1.6);
        s = 1.14;
        lam = 10;
      } else if (role === 'lose') {
        x = side * 3.6;
        y = 0.75;
        rz = side * 0.85;
        s = 0.9;
        lam = 7;
      } else {
        const u = t - 0.16;
        x = side * 1.95;
        y = 1.05 + 0.18 * Math.abs(Math.sin(u * 7)) * Math.max(0, 1 - u / 1);
        lam = 9;
      }
    }

    g.position.x = damp(g.position.x, x, lam * k, dt);
    g.position.y = damp(g.position.y, y, lam * k, dt);
    g.rotation.z = damp(g.rotation.z, rz, lam * k, dt);
    const ns = damp(g.scale.x, s, 12 * k, dt);
    g.scale.set(ns, ns, ns);
  });

  const mood = role === 'win' ? 'excited' : role === 'lose' ? 'sad' : role === 'draw' ? 'thinking' : 'happy';
  const showMove = phase === 'revealed' && move;

  return (
    <group ref={group} position={[side * 2.7, 1.05, 0.4]} rotation={[0, side > 0 ? -0.3 : 0.3, 0]}>
      {showMove ? (
        <group scale={BASE_SCALE[move]}>
          <MoveModel move={move} mood={mood} />
        </group>
      ) : (
        <group scale={BASE_SCALE.box}>
          <MysteryBox color={color} />
        </group>
      )}
    </group>
  );
}

function Floor() {
  const disc = useGeometry(() => new THREE.CylinderGeometry(5.4, 5.6, 0.5, 48));
  const inner = useGeometry(() => new THREE.CylinderGeometry(4.5, 4.5, 0.06, 48));
  const ring = useGeometry(() => new THREE.TorusGeometry(3.1, 0.07, 8, 64));
  const pad = useGeometry(() => new THREE.CylinderGeometry(1.35, 1.35, 0.06, 32));
  return (
    <group position={[0, -0.28, 0]}>
      <Toon geometry={disc} color="#ffd66b" outline={0.05} />
      <mesh geometry={inner} position={[0, 0.27, 0]}>
        <meshBasicMaterial color="#fff1b8" />
      </mesh>
      <mesh geometry={ring} position={[0, 0.31, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <meshBasicMaterial color="#1b2559" />
      </mesh>
      <mesh geometry={pad} position={[-2.7, 0.3, 0.4]}>
        <meshBasicMaterial color="#cfc4ff" />
      </mesh>
      <mesh geometry={pad} position={[2.7, 0.3, 0.4]}>
        <meshBasicMaterial color="#ffc2cb" />
      </mesh>
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const distance = Math.max(10.5, 6.2 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect));
    camera.position.set(0, 3.2, distance);
    camera.lookAt(0, 0.9, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function ArenaStage({ phase = 'choosing', humanMove, botMove, outcome, roundKey = 0, celebrateKey = 0, matchOver = false }) {
  const { calm } = useCalm();
  const [impact, setImpact] = useState(0);

  useEffect(() => {
    if (phase !== 'revealed' || calm) return undefined;
    const id = setTimeout(() => setImpact((n) => n + 1), 150);
    return () => clearTimeout(id);
  }, [phase, roundKey, calm]);

  const humanRole = outcome === 'win' ? 'win' : outcome === 'lose' ? 'lose' : outcome === 'draw' ? 'draw' : null;
  const botRole = outcome === 'win' ? 'lose' : outcome === 'lose' ? 'win' : outcome === 'draw' ? 'draw' : null;
  const fizzMood = phase !== 'revealed' ? 'happy' : outcome === 'win' ? 'excited' : outcome === 'lose' ? 'sad' : 'thinking';

  return (
    <>
      <Rig />
      <Floor />
      <group position={[0, 0.05, -2.8]} scale={0.62}>
        <Mascot3D mood={matchOver && outcome === 'win' ? 'excited' : fizzMood} wave={phase === 'choosing'} look={false} />
      </group>
      <BlobShadow size={2.6} position={[-2.7, 0.06, 0.4]} opacity={0.6} />
      <BlobShadow size={2.6} position={[2.7, 0.06, 0.4]} opacity={0.6} />
      <Fighter side={-1} move={humanMove} phase={phase} role={humanRole} roundKey={roundKey} color="#6c4dff" />
      <Fighter side={1} move={botMove} phase={phase} role={botRole} roundKey={roundKey} color="#ff5d73" />
      {!calm && <Burst trigger={impact} count={26} origin={[0, 1.2, 0.9]} power={0.7} spread={1.1} />}
      {!calm && <Burst trigger={celebrateKey} count={90} origin={[0, 2.2, 0.6]} power={1.5} spread={1.9} />}
    </>
  );
}
