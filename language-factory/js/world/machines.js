// One animated machine model per chapter. Each builder returns { group, tick(t, dt) }.
// Models are built from primitives so there are no asset downloads (works on any static host).
import { THREE, box, cyl, sphere, toon, glow, labelSprite } from './helpers.js';

const INK = 0x2a3160;
const METAL = 0xb9c2e8;
const DARK = 0x39406b;

function g() { return new THREE.Group(); }

function inputFactory(c) {
  const group = g();
  group.add(box(3.2, 1.1, 1.8, 0xf4efe4, 0, 0.55, 0));
  group.add(box(3.2, 0.25, 1.8, c, 0, 1.2, 0));
  // hopper full of blocks
  group.add(cyl(0.9, 0.45, 0.9, METAL, -0.9, 1.9, 0, 4));
  for (let i = 0; i < 3; i++) group.add(box(0.5, 0.3, 0.3, [0xffd166, 0x8ecae6, 0xffafcc][i], -1.1 + i * 0.3, 2.4 + i * 0.05, 0.1 - i * 0.1, { out: false }));
  // saw blade on a swinging arm
  const arm = g(); arm.position.set(0.6, 2.4, 0);
  arm.add(box(0.2, 1.2, 0.2, DARK, 0, -0.5, 0));
  const blade = g(); blade.position.set(0, -1.15, 0);
  const disc = cyl(0.55, 0.55, 0.08, 0xdfe6ff, 0, 0, 0, 24); disc.rotation.x = Math.PI / 2; blade.add(disc);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = box(0.16, 0.16, 0.08, 0xdfe6ff, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0, { out: false });
    tooth.rotation.z = a; blade.add(tooth);
  }
  arm.add(blade); group.add(arm);
  const sparks = sphere(0.12, glow(0xffd166, 1.2), 0.6, 1.3, 0.9, { out: false }); group.add(sparks);
  return { group, tick(t) { arm.position.y = 2.4 + Math.sin(t * 3) * 0.1; blade.rotation.z = -t * 14; sparks.visible = Math.sin(t * 6) > 0; } };
}

function meaningWorkshop(c) {
  const group = g();
  group.add(cyl(1.5, 1.7, 0.5, 0xf4efe4, 0, 0.25, 0, 28));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.32 }));
  dome.position.y = 0.5; group.add(dome);
  const orbs = [];
  const cols = [0xff6b6b, 0xff9f1c, 0x2ec4b6, 0x3a86ff, 0x9b5de5];
  cols.forEach((col, i) => { const s = sphere(0.22, glow(col, 0.5), 0, 1.2, 0); orbs.push(s); group.add(s); });
  return { group, tick(t) { orbs.forEach((o, i) => { const a = t * (0.6 + i * 0.12) + i * 1.3; const r = 0.5 + (i % 3) * 0.28; o.position.set(Math.cos(a) * r, 1.1 + Math.sin(t * 1.3 + i) * 0.25 + (i % 2) * 0.3, Math.sin(a) * r); }); } };
}

function positioningDept(c) {
  const group = g();
  group.add(box(3.4, 0.3, 2, 0xf4efe4, 0, 0.15, 0));
  const posts = [];
  for (let i = 0; i < 5; i++) {
    const p = box(0.4, 0.6 + i * 0.3, 0.4, i % 2 ? c : 0xffd166, -1.4 + i * 0.7, 0.3 + (0.6 + i * 0.3) / 2, 0);
    group.add(p); posts.push(p);
    const lbl = labelSprite(String(i + 1), { size: 54, scale: 0.01, pad: 14 }); lbl.position.set(-1.4 + i * 0.7, 1.15 + i * 0.3, 0.3); group.add(lbl);
  }
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.07, 8, 32), glow(0x9b5de5, 0.8));
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 32), glow(0x2ec4b6, 0.8));
  ringA.position.set(0, 2.5, 0); ringB.position.set(0, 2.5, 0); group.add(ringA, ringB);
  return { group, tick(t) { ringA.rotation.set(t * 0.9, t * 0.5, 0); ringB.rotation.set(0, t * 1.3, t * 0.7); posts.forEach((p, i) => { p.scale.y = 1 + Math.sin(t * 2 + i * 0.8) * 0.06; }); } };
}

function attentionRoom(c) {
  const group = g();
  group.add(box(3.4, 0.8, 2, 0xf4efe4, 0, 0.4, 0));
  group.add(box(3.4, 0.2, 2, c, 0, 0.9, 0));
  const nodes = [[-1.2, 1.8, 0], [-0.4, 2.6, 0.3], [0.5, 1.9, -0.2], [1.3, 2.7, 0.2]].map((p, i) => {
    const s = sphere(0.24, glow([0xffd166, 0x8ecae6, 0xffafcc, 0xb8f2a3][i], 0.6), ...p); group.add(s); return s;
  });
  const beams = [];
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i].position, b = nodes[j].position;
    const len = a.distanceTo(b);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, len, 6), glow(0xffffff, 0.8));
    beam.position.copy(a).add(b).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(beam); beams.push(beam);
  }
  const lamp = cyl(0.12, 0.38, 0.5, METAL, 0, 3.3, 0); group.add(lamp);
  return { group, tick(t) { beams.forEach((b, i) => { const k = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.1); b.scale.x = b.scale.z = 0.4 + k * 1.6; }); nodes.forEach((n, i) => { n.position.y += Math.sin(t * 2 + i) * 0.002; }); } };
}

function multiHead(c) {
  const group = g();
  group.add(cyl(0.9, 1.1, 1.2, 0xf4efe4, 0, 0.6, 0, 20));
  group.add(cyl(1.4, 1.4, 0.2, c, 0, 0.1, 0, 28));
  const heads = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const h = g(); h.position.set(Math.cos(a) * 1.05, 1.55, Math.sin(a) * 1.05);
    h.add(sphere(0.38, [0xff6b6b, 0x3a86ff, 0xffd166, 0x2ec4b6][i], 0, 0, 0));
    for (const s of [-1, 1]) { h.add(sphere(0.12, 0xffffff, s * 0.15, 0.08, 0.3, { out: false })); h.add(sphere(0.06, 0x1d2340, s * 0.15, 0.08, 0.4, { out: false })); }
    h.rotation.y = -a + Math.PI / 2; heads.push(h); group.add(h);
  }
  return { group, tick(t) { heads.forEach((h, i) => { h.position.y = 1.55 + Math.sin(t * 2 + i * 1.6) * 0.1; h.children[0].rotation.y = Math.sin(t * 1.5 + i) * 0.4; }); } };
}

function processingWorkshop(c) {
  const group = g();
  group.add(box(3.4, 0.5, 2, 0xf4efe4, 0, 0.25, 0));
  group.add(cyl(0.3, 1.0, 0.9, METAL, -1.1, 1.0, 0, 4)); // funnel in
  group.add(box(1.3, 1.0, 1.3, c, 0, 1.0, 0));
  group.add(cyl(1.0, 0.3, 0.9, METAL, 1.1, 1.0, 0, 4)); // funnel out
  const pistonA = cyl(0.25, 0.25, 1.2, DARK, 0, 2.4, 0.3);
  const pistonB = cyl(0.25, 0.25, 1.2, DARK, 0, 2.4, -0.3);
  group.add(pistonA, pistonB);
  return { group, tick(t) { pistonA.position.y = 2.2 + Math.max(0, Math.sin(t * 3)) * -0.5; pistonB.position.y = 2.2 + Math.max(0, -Math.sin(t * 3)) * -0.5; } };
}

function stabilityStation(c) {
  const group = g();
  group.add(box(3.2, 0.4, 2, 0xf4efe4, 0, 0.2, 0));
  const tri = cyl(0.7, 0.7, 1.4, c, 0, 1.1, 0, 3); group.add(tri);
  const beam = g(); beam.position.set(0, 2.0, 0);
  beam.add(box(3.0, 0.15, 0.4, DARK, 0, 0, 0));
  beam.add(box(0.7, 0.55, 0.7, 0xff6b6b, -1.2, 0.35, 0));
  beam.add(box(0.7, 0.55, 0.7, 0x2ec4b6, 1.2, 0.35, 0));
  group.add(beam);
  const dial = cyl(0.55, 0.55, 0.15, 0xffffff, 1.25, 1.0, 0.95); dial.rotation.x = Math.PI / 2; group.add(dial);
  const needle = box(0.06, 0.45, 0.05, 0xe5484d, 1.25, 1.12, 1.08, { out: false }); group.add(needle);
  return { group, tick(t) { const wob = Math.sin(t * 1.4) * 0.12 * Math.exp(-((t % 8) * 0.25)); beam.rotation.z = wob + Math.sin(t * 0.7) * 0.03; needle.rotation.z = -wob * 5; } };
}

function encoderTower(c) {
  const group = g();
  const cols = [0xf4efe4, c, 0xffffff];
  const slabs = [];
  for (let i = 0; i < 3; i++) { const s = box(2.8 - i * 0.35, 0.8, 1.8 - i * 0.2, cols[i], 0, 0.4 + i * 0.9, 0); slabs.push(s); group.add(s); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 36), glow(0xffd166, 0.9)); ring.rotation.x = Math.PI / 2; group.add(ring);
  const ant = cyl(0.05, 0.05, 1.0, METAL, 0, 3.3, 0, 8); group.add(ant);
  const bulb = sphere(0.14, glow(0xff4d6d, 1), 0, 3.85, 0); group.add(bulb);
  return { group, tick(t) { ring.position.y = 0.9 + ((t * 0.5) % 1) * 2; ring.scale.setScalar(1 - ((t * 0.5) % 1) * 0.3); bulb.scale.setScalar(0.8 + Math.abs(Math.sin(t * 3)) * 0.5); } };
}

function decoderTower(c) {
  const group = g();
  group.add(box(3.0, 0.6, 2.0, 0xf4efe4, 0, 0.3, 0));
  group.add(box(2.4, 1.8, 1.6, c, 0, 1.5, 0));
  const shutters = [];
  for (let i = 0; i < 4; i++) { const s = box(2.2, 0.2, 0.1, DARK, 0, 0.95 + i * 0.4, 0.86); shutters.push(s); group.add(s); }
  const out = box(0.9, 0.12, 0.6, 0xffffff, 1.9, 0.9, 0); group.add(out);
  const tip = cyl(0, 0.3, 0.4, 0xffd166, 2.55, 0.9, 0, 4); tip.rotation.z = -Math.PI / 2; group.add(tip);
  return { group, tick(t) { shutters.forEach((s, i) => { s.position.x = Math.sin(t * 1.2 + i * 0.7) * 0.15; s.scale.x = 0.85 + 0.15 * Math.sin(t + i); }); tip.position.x = 2.5 + Math.sin(t * 3) * 0.1; } };
}

function completeTransformer(c) {
  const group = g();
  group.add(box(3.6, 0.4, 2.2, 0xf4efe4, 0, 0.2, 0));
  group.add(box(1.0, 2.2, 1.4, 0x2ec4b6, -1.2, 1.5, 0));
  group.add(box(1.0, 2.2, 1.4, 0xc77dff, 1.2, 1.5, 0));
  group.add(box(2.0, 0.35, 0.5, c, 0, 2.2, 0));
  const gear = g(); gear.position.set(0, 1.1, 1.0);
  const disc = cyl(0.6, 0.6, 0.2, 0xffd166, 0, 0, 0, 16); disc.rotation.x = Math.PI / 2; gear.add(disc);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const tooth = box(0.2, 0.22, 0.2, 0xffd166, Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0, { out: false }); tooth.rotation.z = a; gear.add(tooth); }
  group.add(gear);
  const star = sphere(0.3, glow(0xffd166, 1), 0, 3.2, 0); group.add(star);
  return { group, tick(t) { gear.rotation.z = -t * 1.4; star.position.y = 3.2 + Math.sin(t * 2) * 0.15; star.scale.setScalar(1 + Math.sin(t * 4) * 0.1); } };
}

export const MACHINES = {
  ch01: inputFactory, ch02: meaningWorkshop, ch03: positioningDept, ch04: attentionRoom, ch05: multiHead,
  ch06: processingWorkshop, ch07: stabilityStation, ch08: encoderTower, ch09: decoderTower, ch10: completeTransformer,
};

/** A little worker robot with an expressive face. */
export function makeBot(colour = 0xff9f1c) {
  const group = g();
  const body = box(0.55, 0.6, 0.45, colour, 0, 0.55, 0);
  const head = g(); head.position.y = 1.15;
  head.add(box(0.7, 0.5, 0.55, 0xf4efe4, 0, 0, 0));
  for (const s of [-1, 1]) { head.add(sphere(0.11, 0xffffff, s * 0.17, 0.03, 0.28, { out: false })); head.add(sphere(0.055, 0x1d2340, s * 0.17, 0.03, 0.36, { out: false })); }
  head.add(cyl(0.03, 0.03, 0.3, METAL, 0, 0.4, 0, 6));
  head.add(sphere(0.07, glow(0xff4d6d, 1), 0, 0.58, 0, { out: false }));
  const armL = box(0.16, 0.5, 0.16, METAL, -0.4, 0.6, 0); const armR = box(0.16, 0.5, 0.16, METAL, 0.4, 0.6, 0);
  const wheel = cyl(0.28, 0.28, 0.5, DARK, 0, 0.14, 0); wheel.rotation.z = Math.PI / 2;
  group.add(body, head, armL, armR, wheel);
  return { group, head, armL, armR, tick(t, mood = 'work') { head.rotation.y = Math.sin(t * 1.3) * 0.4; if (mood === 'cheer') { armL.rotation.z = Math.sin(t * 12) * 0.6 + 2.2; armR.rotation.z = -Math.sin(t * 12) * 0.6 - 2.2; group.position.y = Math.abs(Math.sin(t * 8)) * 0.3; } else { armL.rotation.z = Math.sin(t * 4) * 0.4; armR.rotation.z = -Math.sin(t * 4 + 1) * 0.4; group.position.y = 0; } } };
}
