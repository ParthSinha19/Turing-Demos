import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGeometry } from './toon.jsx';

/** Mouth shapes per mood. Everything is unlit (MeshBasicMaterial) so it reads clearly. */
function useMouth(mood) {
  return useGeometry(() => {
    if (mood === 'excited') {
      const shape = new THREE.Shape();
      shape.absarc(0, 0.03, 0.2, Math.PI, Math.PI * 2, false);
      shape.closePath();
      return new THREE.ShapeGeometry(shape, 16);
    }
    const curves = {
      happy: new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.2, 0, 0), new THREE.Vector3(0, -0.22, 0), new THREE.Vector3(0.2, 0, 0)),
      sad: new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.17, -0.07, 0), new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0.17, -0.07, 0)),
      thinking: new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.14, -0.02, 0), new THREE.Vector3(0, 0.0, 0), new THREE.Vector3(0.14, 0.04, 0)),
      neutral: new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.14, 0, 0), new THREE.Vector3(0, -0.04, 0), new THREE.Vector3(0.14, 0, 0))
    };
    return new THREE.TubeGeometry(curves[mood] || curves.happy, 14, 0.032, 6, false);
  }, [mood]);
}

const EYES = {
  happy: { l: [1, 1.25], r: [1, 1.25], y: 0 },
  excited: { l: [1.25, 1.55], r: [1.25, 1.55], y: 0.02 },
  thinking: { l: [0.9, 0.55], r: [1.1, 1.45], y: 0 },
  sad: { l: [1, 1.1], r: [1, 1.1], y: -0.03 },
  neutral: { l: [1, 1.2], r: [1, 1.2], y: 0 }
};

const eyeGeo = new THREE.SphereGeometry(0.1, 16, 12);
const shineGeo = new THREE.SphereGeometry(0.03, 8, 8);
const browGeo = new THREE.BoxGeometry(0.2, 0.045, 0.02);

/**
 * Blinking cartoon face. Eyes, brows and mouth change with `mood`.
 * Put it in front of any surface: <CuteFace position={[0,0,0.7]} />.
 */
export default function CuteFace({ mood = 'happy', color = '#1b2559', shine = '#ffffff', gap = 0.36, scale = 1, blink = true, mouthColor, ...props }) {
  const eyes = useRef();
  const mouth = useMouth(mood);
  const cfg = EYES[mood] || EYES.happy;
  const blinkState = useRef({ next: 1.5 + Math.random() * 2, until: 0 });

  useFrame(({ clock }) => {
    if (!eyes.current || !blink) return;
    const t = clock.elapsedTime;
    const b = blinkState.current;
    if (t > b.next) {
      b.until = t + 0.12;
      b.next = t + 2.4 + Math.random() * 2.6;
    }
    eyes.current.scale.y = THREE.MathUtils.lerp(eyes.current.scale.y, t < b.until ? 0.08 : 1, 0.5);
  });

  const mouthMat = useMemo(() => new THREE.MeshBasicMaterial({ color: mouthColor || color, side: THREE.DoubleSide }), [mouthColor, color]);

  return (
    <group scale={scale} {...props}>
      <group ref={eyes} position={[0, cfg.y, 0]}>
        {[-1, 1].map((side) => {
          const s = side < 0 ? cfg.l : cfg.r;
          return (
            <group key={side} position={[side * gap, 0, 0]} scale={[s[0], s[1], 0.5]}>
              <mesh geometry={eyeGeo}>
                <meshBasicMaterial color={color} />
              </mesh>
              {mood !== 'sad' && (
                <mesh geometry={shineGeo} position={[0.03, 0.045, 0.08]}>
                  <meshBasicMaterial color={shine} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
      {mood === 'sad' && (
        <>
          <mesh geometry={browGeo} position={[-gap, 0.2, 0]} rotation={[0, 0, -0.45]} material={mouthMat} />
          <mesh geometry={browGeo} position={[gap, 0.2, 0]} rotation={[0, 0, 0.45]} material={mouthMat} />
        </>
      )}
      {mood === 'thinking' && <mesh geometry={browGeo} position={[gap, 0.24, 0]} rotation={[0, 0, 0.2]} material={mouthMat} />}
      <mesh geometry={mouth} position={[0, -0.3, 0]} material={mouthMat} />
    </group>
  );
}
