import { forwardRef, type ReactNode } from "react";
import * as THREE from "three";
import type { Coat } from "./species";

export type Vec = [number, number, number];

// One geometry of each kind, scaled per use, so eighteen animals stay cheap.
const ball = new THREE.SphereGeometry(1, 20, 16);
const cone = new THREE.ConeGeometry(1, 1, 10);
const tube = new Map<number, THREE.CylinderGeometry>();

function taper(ratio: number) {
  const key = Math.round(ratio * 20) / 20;
  let g = tube.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(1, key, 1, 14, 1, true);
    tube.set(key, g);
  }
  return g;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** Paints a coat pattern once per colour; returns nothing where there is no canvas. */
function coatTexture(coat: Coat, base: string, mark: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined" || coat === "skin") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let s = 7;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  if (coat === "zebra") {
    ctx.fillStyle = mark;
    for (let y = 8; y < 256; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.07 + y) * 5);
      for (let x = 256; x >= 0; x -= 32) ctx.lineTo(x, y + 12 + Math.sin(x * 0.05 + y) * 5);
      ctx.fill();
    }
  } else if (coat === "giraffe") {
    ctx.fillStyle = mark;
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * 32 + (row % 2) * 16 + rand() * 6;
        const cy = row * 32 + 16 + rand() * 6;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const r = 11 + rand() * 4;
          ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        ctx.fill();
      }
    }
  }

  // Short strokes read as hair or feather barbs.
  const length = coat === "feathers" ? 9 : 5;
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(255,255,255,0.13)" : "rgba(30,18,8,0.13)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 2, y + length * (0.5 + rand()));
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface Paint {
  color: string;
  coat?: Coat;
  mark?: string;
  rough?: number;
}

function material({ color, coat, mark = "#2b2420", rough = 0.86 }: Paint) {
  const key = `${color}|${coat ?? ""}|${mark}|${rough}`;
  let m = materials.get(key);
  if (!m) {
    const map = coat ? coatTexture(coat, color, mark) : null;
    m = new THREE.MeshStandardMaterial({ color: map ? "#ffffff" : color, map, roughness: rough });
    materials.set(key, m);
  }
  return m;
}

/** A smooth ellipsoid, the basic lump of muscle, skull or feathers. */
export function Blob({
  at = [0, 0, 0],
  size,
  paint,
  rotate,
  children,
}: {
  at?: Vec;
  size: Vec;
  paint: Paint;
  rotate?: Vec;
  children?: ReactNode;
}) {
  return (
    <group position={at} rotation={rotate ?? [0, 0, 0]}>
      <mesh geometry={ball} material={material(paint)} scale={size} castShadow dispose={null} />
      {children}
    </group>
  );
}

/** A rounded, tapering section hanging from its joint down (or out) to `length`. */
export function Segment({
  length,
  r0,
  r1,
  paint,
}: {
  length: number;
  r0: number;
  r1: number;
  paint: Paint;
}) {
  const mat = material(paint);
  return (
    <>
      <mesh geometry={ball} material={mat} scale={r0} dispose={null} />
      <mesh
        geometry={taper(r1 / r0)}
        material={mat}
        position={[0, -length / 2, 0]}
        scale={[r0, length, r0]}
        castShadow
        dispose={null}
      />
      <mesh geometry={ball} material={mat} position={[0, -length, 0]} scale={r1} dispose={null} />
    </>
  );
}

export function Spike({
  at,
  rotate,
  r,
  height,
  paint,
}: {
  at: Vec;
  rotate?: Vec;
  r: number;
  height: number;
  paint: Paint;
}) {
  return (
    <mesh
      geometry={cone}
      material={material(paint)}
      position={at}
      rotation={rotate ?? [0, 0, 0]}
      scale={[r, height, r]}
      castShadow
      dispose={null}
    />
  );
}

/** Dark glossy eye with a catchlight. The group's y scale is used to blink. */
export const Eye = forwardRef<THREE.Group, { at: Vec; r?: number; iris?: string }>(function Eye(
  { at, r = 0.036, iris = "#2a170b" },
  ref,
) {
  return (
    <group ref={ref} position={at}>
      <Blob size={[r, r, r]} paint={{ color: iris, rough: 0.08 }} />
      <Blob at={[0, 0, r * 0.45]} size={[r * 0.62, r * 0.62, r * 0.62]} paint={EYE_BLACK} />
      <Blob
        at={[r * 0.3, r * 0.38, r * 0.98]}
        size={[r * 0.2, r * 0.2, r * 0.2]}
        paint={CATCHLIGHT}
      />
    </group>
  );
});

const EYE_BLACK: Paint = { color: "#0b0705", rough: 0.05 };
const CATCHLIGHT: Paint = { color: "#ffffff", rough: 0.2 };
