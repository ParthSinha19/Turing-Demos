import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const COLORS = ['#ffc93c', '#ff5d73', '#1fc8b0', '#6c4dff', '#4cc9f0', '#ffffff'];

/**
 * Confetti / sparkle burst. Increase `trigger` to fire it again.
 * Pure InstancedMesh — one draw call, no textures.
 */
export default function Burst({ trigger = 0, count = 42, origin = [0, 1, 0.6], power = 1, spread = 1 }) {
  const mesh = useRef();
  const state = useMemo(
    () => ({
      p: new Float32Array(count * 3),
      v: new Float32Array(count * 3),
      r: new Float32Array(count * 3),
      life: 0,
      active: false
    }),
    [count]
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!trigger || !mesh.current) return;
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (2.2 + Math.random() * 3.6) * power;
      state.p.set(origin, i * 3);
      state.v[i * 3] = Math.cos(angle) * speed * spread;
      state.v[i * 3 + 1] = 2.5 + Math.random() * 4 * power;
      state.v[i * 3 + 2] = (Math.random() - 0.3) * speed * 0.6;
      state.r[i * 3] = Math.random() * 6;
      state.r[i * 3 + 1] = Math.random() * 6;
      state.r[i * 3 + 2] = Math.random() * 6;
      mesh.current.setColorAt(i, new THREE.Color(COLORS[i % COLORS.length]));
    }
    mesh.current.instanceColor.needsUpdate = true;
    state.life = 0;
    state.active = true;
    mesh.current.visible = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !state.active) return;
    const step = Math.min(dt, 0.05);
    state.life += step;
    const fade = Math.max(0, 1 - Math.max(0, state.life - 0.9) / 0.7);
    for (let i = 0; i < count; i += 1) {
      state.v[i * 3 + 1] -= 11 * step;
      state.p[i * 3] += state.v[i * 3] * step;
      state.p[i * 3 + 1] += state.v[i * 3 + 1] * step;
      state.p[i * 3 + 2] += state.v[i * 3 + 2] * step;
      dummy.position.set(state.p[i * 3], state.p[i * 3 + 1], state.p[i * 3 + 2]);
      dummy.rotation.set(state.r[i * 3] + state.life * 6, state.r[i * 3 + 1] + state.life * 5, state.r[i * 3 + 2]);
      dummy.scale.setScalar(0.16 * fade + 0.0001);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    if (state.life > 1.7) {
      state.active = false;
      m.visible = false;
      for (let i = 0; i < count; i += 1) {
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} visible={false}>
      <boxGeometry args={[1, 0.6, 0.12]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}
