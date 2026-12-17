import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import Mascot3D from './Mascot3D.jsx';
import MoveModel from './MoveModels.jsx';
import { damp } from './toon.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';

const ORBIT = [
  { move: 'rock', angle: 0, scale: 0.62 },
  { move: 'paper', angle: (Math.PI * 2) / 3, scale: 0.6 },
  { move: 'scissors', angle: (Math.PI * 4) / 3, scale: 0.62 }
];

function Orbit() {
  const group = useRef();
  const { calm } = useCalm();
  const { size } = useThree();
  const wide = size.width / size.height > 1.15;
  const radius = wide ? 3.6 : 2.0;
  const items = useRef([]);

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    if (group.current) {
      group.current.rotation.x = damp(group.current.rotation.x, calm ? 0 : -pointer.y * 0.12, 4, dt);
      group.current.rotation.y = damp(group.current.rotation.y, calm ? 0 : pointer.x * 0.18, 4, dt);
    }
    ORBIT.forEach((o, i) => {
      const el = items.current[i];
      if (!el) return;
      const a = o.angle + (calm ? 0 : t * 0.45);
      el.position.set(Math.cos(a) * radius, 0.6 + (calm ? 0 : Math.sin(t * 1.6 + i * 2) * 0.22), Math.sin(a) * radius * 0.45 + 0.6);
      el.rotation.y = calm ? 0 : Math.sin(t * 0.8 + i) * 0.4;
      el.rotation.z = calm ? 0 : Math.sin(t * 1.1 + i) * 0.1;
    });
  });

  return (
    <group ref={group}>
      <group position={[0, wide ? -0.5 : -0.6, 0]} scale={wide ? 1.2 : 1}>
        <Mascot3D mood="excited" wave look />
      </group>
      {ORBIT.map((o, i) => (
        <group key={o.move} ref={(el) => (items.current[i] = el)} scale={wide ? o.scale : o.scale * 0.8}>
          <MoveModel move={o.move} mood="happy" />
        </group>
      ))}
    </group>
  );
}

export default function HeroScene() {
  return <Orbit />;
}
