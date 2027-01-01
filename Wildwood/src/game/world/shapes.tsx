import { useMemo } from "react";
import * as THREE from "three";

type Vec = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);

/** A tapered cylinder running exactly from one point to another, so joints always meet. */
export function Limb({
  from,
  to,
  r0,
  r1,
  color,
}: {
  from: Vec;
  to: Vec;
  r0: number;
  r1: number;
  color: string;
}) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const dir = new THREE.Vector3(...to).sub(a);
    const length = dir.length();
    return {
      position: a.addScaledVector(dir, 0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
      length,
    };
  }, [from, to]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow receiveShadow>
      <cylinderGeometry args={[r1, r0, length, 8]} />
      <meshStandardMaterial color={color} roughness={0.93} />
    </mesh>
  );
}

let blobTexture: THREE.CanvasTexture | null = null;

function softDot(): THREE.CanvasTexture | null {
  if (blobTexture || typeof document === "undefined") return blobTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.55, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  blobTexture = new THREE.CanvasTexture(canvas);
  return blobTexture;
}

export const getSoftDot = softDot;

/** Soft contact shade that grounds an object, even with shadows switched off. */
export function GroundShade({ r, opacity = 0.34 }: { r: number; opacity?: number }) {
  return (
    <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial
        map={softDot()}
        color="#1c2a14"
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
}
