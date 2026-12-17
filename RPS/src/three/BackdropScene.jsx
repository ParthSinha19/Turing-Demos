import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Toon, useGeometry } from './toon.jsx';

const COLORS = ['#ffc93c', '#ff5d73', '#1fc8b0', '#6c4dff', '#4cc9f0', '#ffffff', '#ff9f43'];

/* Seeded random so the layout is the same on every load. */
function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function Shape({ kind, geometry, color, outline }) {
  return <Toon geometry={geometry} color={color} outline={outline} outlineColor="#6f7bc2" />;
}

/** Slow-drifting toy shapes behind the whole app, with soft pointer parallax. */
export default function BackdropScene() {
  const group = useRef();
  const pointer = useRef({ x: 0, y: 0 });
  const items = useRef([]);

  const geos = {
    sphere: useGeometry(() => new THREE.SphereGeometry(0.5, 20, 16)),
    octa: useGeometry(() => new THREE.OctahedronGeometry(0.55, 0)),
    torus: useGeometry(() => new THREE.TorusGeometry(0.42, 0.17, 12, 24)),
    cone: useGeometry(() => new THREE.ConeGeometry(0.45, 0.9, 5)),
    box: useGeometry(() => new THREE.BoxGeometry(0.7, 0.7, 0.7)),
    star: useGeometry(() => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? 0.6 : 0.27;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    })
  };

  const layout = useMemo(() => {
    const r = rng(42);
    const kinds = Object.keys(geos);
    return Array.from({ length: 18 }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      return {
        kind: kinds[i % kinds.length],
        color: COLORS[(i * 3) % COLORS.length],
        x: side * (6 + r() * 6),
        y: (r() - 0.5) * 9,
        z: -2 - r() * 7,
        scale: 0.55 + r() * 0.9,
        spin: (r() - 0.5) * 0.5,
        phase: r() * Math.PI * 2,
        depth: 0.3 + r() * 0.7
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    layout.forEach((item, i) => {
      const el = items.current[i];
      if (!el) return;
      el.position.x = THREE.MathUtils.damp(el.position.x, item.x + pointer.current.x * item.depth * 0.9, 2.5, dt);
      el.position.y = item.y + Math.sin(t * 0.5 + item.phase) * 0.45 + pointer.current.y * item.depth * 0.5;
      el.rotation.x += item.spin * dt;
      el.rotation.y += item.spin * 1.3 * dt;
    });
  });

  return (
    <group ref={group}>
      {layout.map((item, i) => (
        <group key={i} ref={(el) => (items.current[i] = el)} position={[item.x, item.y, item.z]} scale={item.scale}>
          <Shape kind={item.kind} geometry={geos[item.kind]} color={item.color} outline={0.05} />
        </group>
      ))}
    </group>
  );
}
