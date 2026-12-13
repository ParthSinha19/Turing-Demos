// Shared three.js helpers: toon materials, outlines, text sprites, tiny primitives.
import * as THREE from '../../vendor/three.module.js';

let gradient;
function toonGradient() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...opts }));
  }
  return matCache.get(key);
}
export const glow = (color, intensity = 0.9) => new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: intensity, gradientMap: toonGradient() });

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0d1030, side: THREE.BackSide });

/** Add a chunky cartoon outline (inverted hull) to a mesh. */
export function outline(mesh, thickness = 0.05) {
  const o = new THREE.Mesh(mesh.geometry, outlineMat);
  o.scale.setScalar(1 + thickness / Math.max(0.3, mesh.geometry.boundingSphere ? mesh.geometry.boundingSphere.radius : 1));
  o.userData.isOutline = true;
  mesh.add(o);
  return mesh;
}

export function box(w, h, d, color, x = 0, y = 0, z = 0, { out = true, castShadow = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'object' ? color : toon(color));
  m.position.set(x, y, z);
  m.castShadow = castShadow; m.receiveShadow = true;
  if (out) outline(m, 0.07);
  return m;
}
export function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 20, { out = true } = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'object' ? color : toon(color));
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (out) outline(m, 0.07);
  return m;
}
export function sphere(r, color, x = 0, y = 0, z = 0, { out = true } = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), typeof color === 'object' ? color : toon(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  if (out) outline(m, 0.06);
  return m;
}

const spriteTexCache = new Map();
/** Text label as a sprite (always faces the camera). */
export function labelSprite(text, { size = 64, fg = '#1d2340', bg = '#fff9ec', border = '#1d2340', pad = 22, scale = 0.014 } = {}) {
  const key = [text, size, fg, bg, border].join('|');
  let entry = spriteTexCache.get(key);
  if (!entry) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const font = `700 ${size}px Fredoka, "Trebuchet MS", ui-rounded, system-ui, sans-serif`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + pad * 2;
    const h = size + pad;
    c.width = w; c.height = h;
    ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    if (bg) {
      ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 8;
      const r = h / 2.4;
      ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, r); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = fg; ctx.fillText(text, w / 2, h / 2 + 3);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    entry = { tex, w, h };
    spriteTexCache.set(key, entry);
  }
  const mat = new THREE.SpriteMaterial({ map: entry.tex, transparent: true, depthWrite: false, depthTest: false });
  const s = new THREE.Sprite(mat);
  s.renderOrder = 10;
  s.scale.set(entry.w * scale, entry.h * scale, 1);
  return s;
}

const tokenTexCache = new Map();
/** A word block that carries a label on every side. */
export function tokenBlock(word, color = '#ffffff') {
  const key = word + color;
  let mats = tokenTexCache.get(key);
  if (!mats) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#1d2340'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 246, 118);
    ctx.fillStyle = '#1d2340'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let fs = 64; ctx.font = `700 ${fs}px Fredoka, "Trebuchet MS", system-ui, sans-serif`;
    while (ctx.measureText(word).width > 220 && fs > 20) { fs -= 4; ctx.font = `700 ${fs}px Fredoka, "Trebuchet MS", system-ui, sans-serif`; }
    ctx.fillText(word, 128, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
    const plain = toon(color);
    mats = [m, m, m, plain, m, m];
    tokenTexCache.set(key, mats);
  }
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 0.5), mats);
  mesh.castShadow = true;
  return mesh;
}

export const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export { THREE };
