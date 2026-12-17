import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const INK = '#1b2559';

/* A 4-step gradient gives MeshToonMaterial that cartoon cel-shaded look. */
let gradient = null;
export function gradientMap() {
  if (!gradient) {
    const data = new Uint8Array([105, 175, 232, 255]);
    gradient = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
    gradient.minFilter = THREE.NearestFilter;
    gradient.magFilter = THREE.NearestFilter;
    gradient.needsUpdate = true;
  }
  return gradient;
}

/* Inverted-hull outline: back faces pushed out along their normals. */
const outlineCache = new Map();
export function outlineMaterial(thickness, color = INK) {
  const key = `${thickness}|${color}`;
  if (!outlineCache.has(key)) {
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uThickness = { value: thickness };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uThickness;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * uThickness;');
    };
    mat.customProgramCacheKey = () => 'rps-outline';
    outlineCache.set(key, mat);
  }
  return outlineCache.get(key);
}

function smoothCopy(geometry) {
  const copy = geometry.clone();
  copy.deleteAttribute('normal');
  copy.deleteAttribute('uv');
  const merged = mergeVertices(copy, 1e-3);
  merged.computeVertexNormals();
  copy.dispose();
  return merged;
}

/** Build a geometry once and dispose it when the component unmounts. */
export function useGeometry(factory, deps = []) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geometry = useMemo(factory, deps);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

export const roundedBox = (w, h, d, r = 0.12, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));

/**
 * A cel-shaded mesh with an ink outline.
 * <Toon geometry={g} color="#fff" outline={0.04} />
 */
export function Toon({ geometry, color = '#ffffff', outline = 0.045, outlineColor = INK, emissive, emissiveIntensity = 1, children, ...props }) {
  const outlineGeo = useMemo(() => (outline > 0 ? smoothCopy(geometry) : null), [geometry, outline]);
  useEffect(() => () => outlineGeo?.dispose(), [outlineGeo]);
  return (
    <group {...props}>
      <mesh geometry={geometry}>
        <meshToonMaterial color={color} gradientMap={gradientMap()} emissive={emissive || '#000000'} emissiveIntensity={emissive ? emissiveIntensity : 0} />
      </mesh>
      {outlineGeo && (
        <mesh geometry={outlineGeo}>
          <primitive object={outlineMaterial(outline, outlineColor)} attach="material" />
        </mesh>
      )}
      {children}
    </group>
  );
}

/* Soft blob shadow texture, created once. */
let blobTexture = null;
export function getBlobTexture() {
  if (!blobTexture) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(27,37,89,0.55)');
    grad.addColorStop(0.6, 'rgba(27,37,89,0.2)');
    grad.addColorStop(1, 'rgba(27,37,89,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    blobTexture = new THREE.CanvasTexture(c);
    blobTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return blobTexture;
}

export const BlobShadow = React.forwardRef(function BlobShadow({ size = 2, opacity = 1, ...props }, ref) {
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} {...props}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={getBlobTexture()} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
});

export const damp = THREE.MathUtils.damp;
