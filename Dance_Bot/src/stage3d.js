/* The 3D stage and dancer. Purely visual: it draws the same character settings and the same pose
   frames as the flat rig in js/character.js, so the brains, moves and saved projects are untouched.
   If WebGL is missing (or ?3d=0) nothing here switches on and the flat stage is used instead.
   After editing this file run:  npm install && npm run bundle   */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const DL = window.DL;
const DK = '#1b1540';
const RAD = Math.PI / 180;

/* ---------- extra depth per move (visual only) ----------
   Each frame: [armFwdL, armFwdR, legFwdL, legFwdR, leanFwd (degrees), stepX, stepZ, armsIn (degrees)] */
const DEPTH = {
  clap: [[35, 35], [88, 88, 0, 0, 4, 0, 0, 38]], jump: [[-25, -25, 25, 25, 14], [12, 12]],
  robotarms: [[70, 0], [0, 70]], disco: [[30, -10], [-10, 30]], wave: [[0, 20], [0, 35]],
  stomp: [[20, -20, 40, 0, 6], [-20, 20, 0, 40, 6]], sway: [[10, -10], [-10, 10]],
  shuffle: [[25, -25, 30, -25], [-25, 25, -25, 30]], reachup: [[15, 15], [-8, -8, 0, 0, -6]],
  freeze: [[45, -30, 20, -15], [45, -30, 20, -15]], sleepy: [[5, 5, 0, 0, 14], [5, 5, 0, 0, 20]],
  bounce: [[15, 15, 0, 0, 10], [-10, -10]], jazz: [[45, 45], [70, 70]], snap: [[0, 65], [0, 80]],
  pointL: [[30, 0], [45, 0]], pointR: [[0, 30], [0, 45]], punch: [[85, -20, 0, 0, 8], [-20, 85, 0, 0, 8]],
  crossarms: [[70, 70, 0, 0, 0, 0, 0, 45], [80, 80, 0, 0, 0, 0, 0, 50]], hips: [[-18, -18], [-18, -18]],
  hop: [[20, 20, -10, 35, 8], [-10, -10, -10, 45]], kick: [[30, 30, 0, 75, -10], [0, 0, 0, 15]],
  stepL: [[20, -20, 0, 0, 0, -0.35], []], stepR: [[-20, 20, 0, 0, 0, 0.35], []],
  march: [[-35, 45, 60, 0], [45, -35, 0, 60]], squat: [[80, 80, 30, 30, 20], [90, 90, 40, 40, 26]],
  kneelift: [[30, -30, 0, 75], [-30, 30, 75, 0]], skip: [[60, -40, 55, -25, 8], [-40, 60, -25, 55, 8]],
  wiggle: [[20, -10], [-10, 20]], shimmy: [[55, 30, 0, 0, 8, 0, 0.1], [30, 55, 0, 0, 8, 0, -0.1]],
  crouch: [[50, 50, 0, 0, 28], [55, 55, 0, 0, 32]], stretch: [[0, 0, 0, 0, -6], [0, 0, 0, 0, -12]],
  balance: [[0, 0, 0, -45, 14], [0, 0, 0, -55, 18]], fly: [[-15, -15, -20, -20, 22], [10, 10, -10, -10, 28]],
  sneak: [[70, 40, 45, -15, 22, 0, 0.15], [40, 70, -15, 45, 22, 0, 0.3]], hero: [[10, 0, 0, 0, -6], [10, 0, 0, 0, -10]],
  monster: [[75, 75, 40, 0, 14], [75, 75, 0, 40, 14]], silly: [[55, -30, 30, -20], [-30, 55, -20, 30]],
  rope: [[25, 25, 0, 0, 6], [25, 25, 10, 10]], grapevine: [[30, -30, 0, -30, 0, -0.35, 0], [-30, 30, 30, 0, 0, 0.35, 0]],
  salsa: [[50, -20, 25, -25, 0, 0, 0.25], [-20, 50, -25, 25, 0, 0, -0.25]], ballet: [[0, 0, 0, -40], [0, 0, 0, -40]],
  moonwalk: [[-25, 35, 35, -20, 8, -0.3, 0], [35, -25, -20, 35, 8, 0.3, 0]], celebrate: [[20, 20, 0, 0, -6], [35, 35, 0, 0, -10]]
};

/* ---------- materials and little geometry helpers ---------- */
const gradient = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const toon = (color, extra) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: gradient }, extra));
const flat = (color, extra) => new THREE.MeshBasicMaterial(Object.assign({ color }, extra));
/* sticker-style outline: the back faces, pushed out along their normals */
const inkMat = new THREE.MeshBasicMaterial({ color: '#0b0326', side: THREE.BackSide });
inkMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.017;'); };

function mesh(geo, mat, x, y, z, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
  if (parent) parent.add(m); return m;
}
function solid(geo, mat, x, y, z, parent) {
  const m = mesh(geo, mat, x, y, z, parent); m.castShadow = true;
  m.add(new THREE.Mesh(geo, inkMat)); return m;
}
const ball = (r, w, h) => new THREE.SphereGeometry(r, w || 28, h || 20);
const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r == null ? Math.min(w, h, d) * 0.3 : r);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 16);
const cyl = (a, b, h, seg, open) => new THREE.CylinderGeometry(a, b, h, seg || 28, 1, !!open);
const torus = (r, t, arc) => new THREE.TorusGeometry(r, t, 10, 40, arc == null ? Math.PI * 2 : arc);
const scaled = (geo, x, y, z) => { geo.scale(x, y, z); return geo; };
const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16 });
/* lay a flat shape onto a curved surface: front(x, y) gives the depth of that surface */
function wrap(geo, x, y, front, lift) {
  geo.translate(x, y, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + front(p.getX(i), p.getY(i)) + lift);
  geo.computeVertexNormals(); return geo;
}
function textTexture(text, size) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- the dancer ----------
   Units mirror the flat rig: X = (svgX - 100) / 100, Y = (238 - svgY) / 100. */
const HEAD_Y = 1.78;
const HEAD_TOP = { robot: 0.26, round: 0.33, cat: 0.31, bunny: 0.29, alien: 0.34, emoji: 0.33, photo: 0.34 };

function makeDancer(cfg, screenMat) {
  const c = DL.Char.normalise(cfg);
  const M = toon(c.main), L = toon(c.limb), A = toon(c.accent), D = toon(DK), W = flat('#ffffff'), ink = flat(DK), pink = flat('#ff7ab6');
  const root = new THREE.Group();            // turns and steps
  const bot = new THREE.Group(); root.add(bot); // tilts and lifts, pivot at the feet
  const upper = new THREE.Group(); bot.add(upper);
  const torso = new THREE.Group(); torso.position.y = 0.66; upper.add(torso); // leans forward from the hips
  const body = new THREE.Group(); body.position.y = -0.66; torso.add(body);
  const rig = { root, bot, upper, torso, eyes: [], cape: null };

  /* legs */
  const leg = side => {
    const g = new THREE.Group(); g.position.set(side * 0.18, 0.66, 0); g.rotation.order = 'YZX'; bot.add(g);
    if (c.limbs === 'noodle') { solid(capsule(0.1, 0.38), L, 0, -0.29, 0, g); solid(scaled(ball(0.14), 1.15, 0.6, 1.4), A, 0, -0.575, 0.05, g); }
    else if (c.limbs === 'stick') { solid(capsule(0.032, 0.5), L, 0, -0.29, 0, g); solid(scaled(ball(0.11), 1.1, 0.55, 1.35), A, 0, -0.595, 0.04, g); }
    else { solid(capsule(0.082, 0.4), L, 0, -0.27, 0, g); solid(box(0.26, 0.13, 0.34, 0.06), D, 0, -0.59, 0.06, g); }
    return g;
  };
  rig.legL = leg(-1); rig.legR = leg(1);
  /* arms */
  const arm = side => {
    const g = new THREE.Group(); g.position.set(side * (c.body === 'cone' ? 0.37 : 0.45), 1.32, 0); g.rotation.order = 'YZX'; body.add(g);
    if (c.limbs === 'noodle') { solid(capsule(0.09, 0.42), L, 0, -0.25, 0, g); solid(ball(0.115), A, 0, -0.56, 0, g); }
    else if (c.limbs === 'stick') { solid(capsule(0.03, 0.54), L, 0, -0.29, 0, g); solid(ball(0.076), A, 0, -0.61, 0, g); }
    else { solid(capsule(0.072, 0.46), L, 0, -0.27, 0, g); solid(ball(0.095), D, 0, -0.58, 0, g); }
    solid(ball(0.09), L, 0, 0, 0, g);
    return g;
  };
  rig.armL = arm(-1); rig.armR = arm(1);

  /* body, with front(x, y) = depth of its front surface, used to place the chest badge */
  let front;
  if (c.body === 'blob') {
    solid(scaled(ball(1, 40, 30), 0.46, 0.47, 0.37), M, 0, 1.02, 0, body);
    front = (x, y) => 0.37 * Math.sqrt(Math.max(0.05, 1 - (x / 0.46) ** 2 - ((y - 1.02) / 0.47) ** 2));
  } else if (c.body === 'pill') {
    solid(scaled(capsule(0.36, 0.22), 1, 1, 0.82), M, 0, 1.01, 0, body);
    front = x => 0.82 * Math.sqrt(Math.max(0.01, 0.36 * 0.36 - x * x));
  } else if (c.body === 'cone') {
    const pts = [[0, 0.52], [0.46, 0.53], [0.51, 0.6], [0.48, 0.68], [0.3, 1.38], [0.24, 1.46], [0, 1.47]].map(p => new THREE.Vector2(p[0], p[1]));
    solid(new THREE.LatheGeometry(pts, 36), M, 0, 0, 0, body);
    front = (x, y) => { const r = 0.48 - (y - 0.68) / 0.7 * 0.18; return Math.sqrt(Math.max(0.01, r * r - x * x)); };
  } else {
    solid(box(0.8, 0.84, 0.52, 0.18), M, 0, 1.04, 0, body);
    front = () => 0.26;
  }

  /* chest badge */
  const badge = (geo, mat, x, y, lift) => mesh(wrap(geo, x, y, front, lift), mat, 0, 0, 0, body);
  if (c.belly === 'screen') {
    badge(new THREE.BoxGeometry(0.5, 0.32, 0.04, 16, 4, 1), D, 0, 1.15, 0.01);
    badge(new THREE.BoxGeometry(0.4, 0.22, 0.02, 16, 4, 1), screenMat, 0, 1.15, 0.035);
    [-0.15, 0, 0.15].forEach(x => badge(ball(0.045, 12, 10), D, x, 0.84, 0));
  } else if (c.belly === 'buttons') [1.24, 1.06, 0.88].forEach(y => badge(ball(0.055, 14, 12), D, 0, y, 0));
  else if (c.belly === 'star') {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.095 : 0.22; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    badge(extrude(s, 0.03), screenMat, 0, 1.08, 0.01);
  } else if (c.belly === 'heart') {
    const s = new THREE.Shape();
    s.moveTo(0, -0.18); s.bezierCurveTo(-0.3, 0, -0.22, 0.2, -0.08, 0.17); s.bezierCurveTo(-0.02, 0.16, 0, 0.1, 0, 0.1);
    s.bezierCurveTo(0, 0.1, 0.02, 0.16, 0.08, 0.17); s.bezierCurveTo(0.22, 0.2, 0.3, 0, 0, -0.18);
    badge(extrude(s, 0.03), screenMat, 0, 1.08, 0.01);
  }

  /* cape */
  if (c.cape) {
    const geo = new THREE.PlaneGeometry(1, 1.05, 10, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const down = 0.5 - p.getY(i) / 1.05;
      p.setXYZ(i, p.getX(i) * (0.74 + down * 0.5), p.getY(i), -0.3 - down * 0.2);
    }
    geo.computeVertexNormals();
    const cape = mesh(geo, toon(c.accent, { side: THREE.DoubleSide }), 0, 0.9, 0, body); cape.castShadow = true;
    rig.cape = { geo, base: Float32Array.from(p.array) };
  }

  /* head */
  const head = new THREE.Group(); head.position.y = HEAD_Y; body.add(head); rig.head = head;
  const sphereFront = (r, cy) => (x, y) => Math.sqrt(Math.max(0.004, r * r - x * x - (y - (cy || 0)) ** 2));
  let face;
  switch (c.head) {
    case 'robot':
      solid(box(0.66, 0.52, 0.5, 0.15), M, 0, 0, 0, head); face = () => 0.25;
      if (c.hat === 'none') { solid(cyl(0.028, 0.028, 0.16, 10), D, 0, 0.33, 0, head); solid(ball(0.07), screenMat, 0, 0.43, 0, head); }
      break;
    case 'round': solid(ball(0.33), M, 0, 0, 0, head); face = sphereFront(0.33); break;
    case 'cat':
      solid(ball(0.31), M, 0, 0, 0, head); face = sphereFront(0.31);
      [-1, 1].forEach(s => {
        const ear = solid(new THREE.ConeGeometry(0.14, 0.27, 4), M, s * 0.19, 0.3, 0, head); ear.rotation.set(0, Math.PI / 4, -s * 0.3);
        const inner = mesh(new THREE.ConeGeometry(0.07, 0.15, 4), A, s * 0.185, 0.285, 0.085, head); inner.rotation.z = -s * 0.3;
      });
      break;
    case 'bunny':
      solid(ball(0.31), M, 0, -0.02, 0, head); face = sphereFront(0.31, -0.02);
      [-1, 1].forEach(s => {
        const ear = solid(scaled(capsule(0.09, 0.32), 1, 1, 0.6), M, s * 0.16, 0.42, -0.02, head); ear.rotation.z = -s * 0.1;
        mesh(scaled(capsule(0.042, 0.23), 1, 1, 0.4), A, 0, 0.01, 0.05, ear);
      });
      break;
    case 'alien':
      solid(scaled(ball(1, 36, 26), 0.29, 0.34, 0.29), M, 0, 0, 0, head);
      face = (x, y) => 0.29 * Math.sqrt(Math.max(0.02, 1 - (x / 0.29) ** 2 - (y / 0.34) ** 2));
      [-1, 1].forEach(s => { const st = mesh(cyl(0.015, 0.015, 0.24, 8), D, s * 0.16, 0.38, 0, head); st.rotation.z = -s * 0.38; solid(ball(0.055), A, s * 0.2, 0.49, 0, head); });
      break;
    case 'emoji': {
      solid(ball(0.33), M, 0, 0, 0, head);
      mesh(new THREE.PlaneGeometry(0.66, 0.66), flat('#ffffff', { map: textTexture(c.emoji, Array.from(c.emoji).length > 1 ? 112 : 200), transparent: true, alphaTest: 0.05 }), 0, 0, 0.345, head);
      break;
    }
    case 'photo': {
      const coin = solid(cyl(0.35, 0.35, 0.2, 40), M, 0, 0, 0, head); coin.rotation.x = Math.PI / 2;
      const map = c.photo ? new THREE.TextureLoader().load(c.photo) : textTexture('📷', 120);
      map.colorSpace = THREE.SRGBColorSpace;
      mesh(new THREE.CircleGeometry(0.32, 40), flat('#ffffff', { map, transparent: true }), 0, 0, 0.102, head);
      break;
    }
  }

  if (face) {
    const put = (geo, mat, x, y, lift, parent) => mesh(wrap(geo, x, y, face, lift || 0), mat, 0, 0, 0, parent || head);
    if (c.head !== 'robot') [-0.23, 0.23].forEach(x => put(scaled(ball(0.05, 14, 10), 1.2, 0.75, 0.25), pink, x, -0.1, 0));
    /* each eye is its own group at eye height, so it can blink and look around */
    const eye = (x, build) => { const g = new THREE.Group(); g.position.y = 0.02; head.add(g); build(g, x); rig.eyes.push(g); };
    const onEye = (g, geo, mat, x, dy, lift) => { wrap(geo, x, 0.02 + dy, face, lift); geo.translate(0, -0.02, 0); mesh(geo, mat, 0, 0, 0, g); };
    const dot = x => eye(x, g => { onEye(g, scaled(ball(0.062, 16, 14), 1, 1.18, 0.5), ink, x, 0, 0); onEye(g, ball(0.018, 8, 8), W, x + 0.02, 0.025, 0.036); });
    const stroke = (pts, x, y, r) => put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(...pts.map(p => new THREE.Vector3(p[0], p[1], 0))), 20, r, 8), ink, x, y, 0.012);
    const arc = x => stroke([[-0.07, -0.03], [0, 0.07], [0.07, -0.03]], x, 0.01, 0.022);
    if (c.face === 'dots') { dot(-0.15); dot(0.15); }
    else if (c.face === 'happy') { arc(-0.15); arc(0.15); }
    else if (c.face === 'wink') { dot(-0.15); arc(0.15); }
    else if (c.face === 'big') [-0.15, 0.15].forEach(x => eye(x, g => {
      onEye(g, scaled(ball(0.11, 20, 16), 1, 1, 0.35), ink, x, 0, -0.008);
      onEye(g, scaled(ball(0.095, 20, 16), 1, 1, 0.4), W, x, 0, 0.004);
      onEye(g, scaled(ball(0.052, 16, 12), 1, 1, 0.5), ink, x - Math.sign(x) * 0.012, -0.008, 0.035);
      onEye(g, ball(0.018, 8, 8), W, x + 0.015, 0.02, 0.062);
    }));
    else {
      put(new THREE.BoxGeometry(0.54, 0.18, 0.05, 20, 4, 1), D, 0, 0.02, 0.012);
      eye(0, g => onEye(g, new THREE.BoxGeometry(0.46, 0.09, 0.02, 20, 2, 1), screenMat, 0, 0, 0.043));
    }
    if (c.mouth === 'smile') stroke([[-0.1, 0.02], [0, -0.07], [0.1, 0.02]], 0, -0.13, 0.019);
    else if (c.mouth === 'open') { put(scaled(ball(0.07, 18, 14), 1, 0.8, 0.3), ink, 0, -0.16, 0); put(scaled(ball(0.04, 12, 10), 1, 0.55, 0.3), pink, 0, -0.185, 0.022); }
    else if (c.mouth === 'grin') {
      const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.quadraticCurveTo(0, -0.19, 0.13, 0); s.closePath();
      put(extrude(s, 0.02), ink, 0, -0.11, 0);
      put(new THREE.BoxGeometry(0.18, 0.026, 0.02, 10, 1, 1), W, 0, -0.135, 0.032);
    } else put(new THREE.BoxGeometry(0.2, 0.042, 0.04, 8, 1, 1), ink, 0, -0.16, 0);
    if (c.glasses) {
      const z = face(0.15, 0.02) + 0.09;
      [-0.15, 0.15].forEach(x => {
        mesh(torus(0.115, 0.018), D, x, 0.02, z, head);
        mesh(new THREE.CircleGeometry(0.105, 28), flat('#ffffff', { transparent: true, opacity: 0.2, depthWrite: false }), x, 0.02, z, head);
      });
      mesh(box(0.08, 0.022, 0.022), D, 0, 0.03, z, head);
    }
  }

  /* hat */
  const t = HEAD_TOP[c.head], hat = new THREE.Group(); hat.position.y = t; head.add(hat);
  if (c.hat === 'tophat') {
    solid(cyl(0.24, 0.24, 0.045), D, 0, 0, 0, hat); solid(cyl(0.15, 0.15, 0.26), D, 0, 0.15, 0, hat); mesh(cyl(0.155, 0.155, 0.06), A, 0, 0.06, 0, hat);
  } else if (c.hat === 'party') {
    hat.rotation.z = -0.12;
    solid(new THREE.ConeGeometry(0.17, 0.4, 28), A, 0, 0.17, 0, hat);
    [[0.08, 0.133], [0.19, 0.086]].forEach(([y, r]) => { mesh(torus(r, 0.014), W, 0, y, 0, hat).rotation.x = Math.PI / 2; });
    solid(ball(0.058), toon('#ffffff'), 0, 0.39, 0, hat);
  } else if (c.hat === 'crown') {
    const gold = toon('#ffd23f', { side: THREE.DoubleSide, emissive: '#5a4200' });
    mesh(cyl(0.21, 0.19, 0.11, 30, true), gold, 0, 0.02, 0, hat).castShadow = true;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mesh(new THREE.ConeGeometry(0.055, 0.14, 8), gold, Math.sin(a) * 0.195, 0.14, Math.cos(a) * 0.195, hat); }
    mesh(ball(0.036), A, 0, 0.03, 0.215, hat);
  } else if (c.hat === 'beanie') {
    hat.position.y = t - 0.1;
    solid(scaled(new THREE.SphereGeometry(0.3, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), 1, 0.9, 1), A, 0, 0, 0, hat);
    mesh(torus(0.3, 0.045), toon('#ffffff'), 0, 0.01, 0, hat).rotation.x = Math.PI / 2;
    solid(ball(0.07), toon('#ffffff'), 0, 0.31, 0, hat);
  } else if (c.hat === 'bow') {
    hat.position.set(0.2, t - 0.05, 0.1); hat.rotation.z = -0.3;
    [-1, 1].forEach(s => { solid(new THREE.ConeGeometry(0.09, 0.17, 14), A, s * 0.09, 0, 0, hat).rotation.z = s * Math.PI / 2; });
    solid(ball(0.048), toon('#ffffff'), 0, 0, 0, hat);
  }
  if (c.headphones) {
    const w = c.head === 'robot' ? 0.37 : 0.34;
    const band = solid(torus(w, 0.035, Math.PI), A, 0, 0.02, 0, head); band.scale.y = c.hat === 'none' ? 1.08 : 1.2;
    [-1, 1].forEach(s => { solid(cyl(0.12, 0.12, 0.09, 24), A, s * w, -0.01, 0, head).rotation.z = Math.PI / 2; });
  }
  return rig;
}

function dispose(group) {
  group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const m = o.material; if (m && m !== inkMat && !m.userData.keep) { if (m.map) m.map.dispose(); m.dispose(); }
  });
}

/* ---------- the stage ---------- */
const stageEl = document.getElementById('stage'), sceneEl = document.getElementById('scene'), flatRig = document.getElementById('robot');

function start() {
  if (!stageEl || !sceneEl || !flatRig || new URLSearchParams(location.search).get('3d') === '0') return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

  const html = document.documentElement;
  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduceQ.matches || html.classList.contains('fx-off');

  const canvas = renderer.domElement;
  canvas.className = 'stage3d'; canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Your dancer on a 3D stage. Drag, or use the arrow keys, to look around.');
  sceneEl.appendChild(canvas);
  stageEl.classList.add('is3d');
  const hint = document.createElement('div');
  hint.className = 'spin-hint'; hint.textContent = '👆 Drag to look around';
  stageEl.appendChild(hint);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 40);
  const hemi = new THREE.HemisphereLight('#ffffff', '#5a3da8', 1.5); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.5);
  sun.position.set(2, 4.5, 3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1, near: 1, far: 10 });
  scene.add(sun);
  const glowLight = new THREE.PointLight('#ff58a8', 4, 7); glowLight.position.set(0, 0.5, 1.4); scene.add(glowLight);

  const keep = m => { m.userData.keep = true; return m; };
  const screenMat = keep(flat('#ff58a8'));
  const spotMat = keep(toon('#ff3d9a', { emissive: '#000000' }));
  const wallMat = keep(toon('#150742'));
  const tileMat = keep(toon('#ffffff'));

  /* --- floor of light-up tiles --- */
  const cells = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (Math.hypot(i, j) <= 5.2) cells.push([i, j]);
  const floor = new THREE.InstancedMesh(box(0.47, 0.1, 0.47, 0.025), tileMat, cells.length);
  const m4 = new THREE.Matrix4();
  cells.forEach(([i, j], k) => floor.setMatrixAt(k, m4.makeTranslation(i * 0.49, -0.05, j * 0.49)));
  floor.receiveShadow = true; scene.add(floor);
  const rim = mesh(torus(2.75, 0.06), spotMat, 0, -0.08, 0, scene); rim.rotation.x = Math.PI / 2;
  mesh(cyl(2.72, 2.85, 0.3, 48), wallMat, 0, -0.26, 0, scene);

  /* --- set pieces: each theme has its own group. Anything that gets between the camera and the
         dancer while looking around is hidden. --- */
  const pieces = [];
  const piece = (themes, x, y, z, turn) => {
    const g = new THREE.Group(); g.position.set(x, y, z); if (turn) g.rotation.y = turn;
    scene.add(g); pieces.push({ g, themes }); return g;
  };
  const speakers = [], beams = [], spinners = [], floaters = [];

  /* equaliser wall */
  const wall = piece(['club', 'lab'], 0, 0, -2.45);
  solid(box(3.7, 1.75, 0.16, 0.08), wallMat, 0, 1.15, 0, wall);
  [[3.82, 0.07, 0, 2.06], [3.82, 0.07, 0, 0.24]].forEach(([w, h, x, y]) => mesh(box(w, h, 0.2), spotMat, x, y, 0, wall));
  const barCount = 16, bars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.05), keep(flat('#ffffff')), barCount);
  const barColours = [new THREE.Color('#27e1ff'), new THREE.Color('#ffe03d'), new THREE.Color('#ff3d9a')];
  for (let i = 0; i < barCount; i++) bars.setColorAt(i, barColours[i % 3]);
  wall.add(bars);

  /* disco ball */
  const disco = piece(['club'], 1.15, 2.45, -1.3);
  const dg = new THREE.IcosahedronGeometry(0.25, 2), cols = [];
  for (let i = 0; i < dg.attributes.position.count; i += 3) { const v = 0.3 + Math.random() * 0.7; for (let k = 0; k < 3; k++) cols.push(v, v, v * 1.08); }
  dg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const discoBall = mesh(dg, flat('#ffffff', { vertexColors: true }), 0, 0, 0, disco); spinners.push([discoBall, 0.7]);
  mesh(cyl(0.01, 0.01, 0.8, 6), flat('#cfd3e6'), 0, 0.62, 0, disco);
  const glints = new THREE.Group(); disco.add(glints); spinners.push([glints, -0.35]);
  const glintMat = flat('#ffffff', { transparent: true, opacity: 0.75 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 + (i % 5) * 0.28; mesh(ball(0.016, 6, 6), glintMat, Math.cos(a) * r, -0.25 - (i % 7) * 0.22, Math.sin(a) * r, glints); }

  /* speakers */
  [-1, 1].forEach(s => {
    const g = piece(['club', 'sunset'], s * 1.9, 0, -1.25, -s * 0.45);
    solid(box(0.62, 1.15, 0.45, 0.08), toon('#23233a'), 0, 0.575, 0, g);
    [[0.82, 0.14], [0.36, 0.22]].forEach(([y, r]) => {
      const cone = new THREE.Group(); cone.position.set(0, y, 0.235); g.add(cone);
      mesh(torus(r, 0.028), spotMat, 0, 0, 0, cone);
      mesh(new THREE.CircleGeometry(r, 28), toon('#0d0d18'), 0, 0, -0.004, cone);
      mesh(scaled(ball(r * 0.4), 1, 1, 0.6), toon('#5a5a72'), 0, 0, 0, cone);
      speakers.push(cone);
    });
  });

  /* spotlights */
  [-1, 1].forEach(s => {
    const g = piece(['club', 'space'], s * 1.7, 3, -1.1);
    const geo = new THREE.ConeGeometry(0.62, 3.3, 28, 1, true); geo.translate(0, -1.65, 0);
    const cone = mesh(geo, keep(flat('#ff3d9a', { transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), 0, 0, 0, g);
    beams.push([cone, s]);
  });

  /* space: stars and planets */
  const stars = piece(['space'], 0, 0, 0);
  const sp = [];
  for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = 6 + (i % 11) * 0.4, y = ((i * 37) % 101) / 101 * 6 - 0.5; sp.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  stars.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.05 }))); spinners.push([stars, 0.015]);
  const planet = piece(['space'], -1.75, 2.0, -2.2);
  solid(ball(0.42), toon('#ff8a3d'), 0, 0, 0, planet);
  const ring = mesh(torus(0.66, 0.035), toon('#ffe03d'), 0, 0, 0, planet); ring.rotation.set(1.25, 0.25, 0);
  floaters.push([planet, 2.0, 0]);
  const moon = piece(['space'], 1.85, 1.5, -1.8);
  solid(ball(0.24), toon('#27e1ff'), 0, 0, 0, moon); floaters.push([moon, 1.5, 2]);

  /* sunset: a striped sun and palm trees */
  const sunset = piece(['sunset'], 0, 0.95, -2.9);
  [['#ffe03d', 0, 1.25], ['#ffb13d', 0.01, 0.98], ['#ff7a59', 0.02, 0.68]].forEach(([col, z, r]) => mesh(new THREE.CircleGeometry(r, 48, 0, Math.PI), flat(col), 0, -0.4, z, sunset));
  [-1, 1].forEach(s => {
    const g = piece(['sunset'], s * 2.15, 0, -1.9);
    const trunk = solid(cyl(0.07, 0.12, 1.8, 10), toon('#6a3b52'), 0, 0.9, 0, g); trunk.rotation.z = s * 0.1;
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Group(); leaf.position.set(-s * 0.09, 1.82, 0); leaf.rotation.set(0, i / 6 * Math.PI * 2, -0.45); g.add(leaf);
      solid(scaled(ball(0.34, 14, 10), 1, 0.12, 0.36), toon('#2fae73'), 0.33, 0, 0, leaf);
    }
  });

  /* forest: pines, mushrooms and fireflies */
  [[-2.2, -1.2, 1], [-1.45, -2.1, 1.3], [-0.45, -2.5, 0.85], [0.65, -2.45, 1.15], [1.6, -2.0, 0.95], [2.3, -1.0, 1.2]].forEach(([x, z, k]) => {
    const g = piece(['forest'], x, 0, z); g.scale.setScalar(k);
    solid(cyl(0.08, 0.1, 0.4, 10), toon('#6b4423'), 0, 0.2, 0, g);
    [[0.46, 0.55], [0.36, 0.9], [0.26, 1.2]].forEach(([r, y]) => solid(new THREE.ConeGeometry(r, 0.62, 12), toon(y > 1 ? '#3fc977' : '#2f9e5e'), 0, y + 0.1, 0, g));
  });
  [-1, 1].forEach(s => {
    const g = piece(['forest'], s * 1.45, 0, -0.55);
    solid(cyl(0.06, 0.08, 0.2, 12), toon('#fff3df'), 0, 0.1, 0, g);
    solid(new THREE.SphereGeometry(0.19, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon('#ff5a5a'), 0, 0.18, 0, g);
  });
  const flies = piece(['forest', 'sunset'], 0, 0, 0);
  for (let i = 0; i < 14; i++) { const a = i * 2.39996, r = 1.3 + (i % 4) * 0.35; const f = mesh(ball(0.02, 6, 6), flat('#ffe97a'), Math.cos(a) * r, 0.5 + (i % 6) * 0.33, Math.sin(a) * r, flies); floaters.push([f, f.position.y, i]); }

  /* lab: floating science shapes */
  [[-1.85, 1.6, -1.6, new THREE.TorusKnotGeometry(0.2, 0.065, 70, 10), '#27a0ff'], [1.85, 1.9, -1.6, new THREE.IcosahedronGeometry(0.28), '#ff3d9a'], [1.75, 0.55, -1.0, box(0.34, 0.34, 0.34), '#ffe03d'], [-1.75, 0.5, -0.9, ball(0.2), '#8dff3d']].forEach(([x, y, z, geo, col], i) => {
    const g = piece(['lab'], x, y, z); const s = solid(geo, toon(col), 0, 0, 0, g); spinners.push([s, 0.5]); floaters.push([g, y, i * 1.7]);
  });

  /* --- colours come from the page's own stage and theme variables --- */
  const css = (el, name, fallback) => getComputedStyle(el).getPropertyValue(name).trim() || fallback;
  const tileA = new THREE.Color(), tileB = new THREE.Color(), glow = new THREE.Color(), tmp = new THREE.Color();
  let theme = 'club';
  function recolour() {
    theme = stageEl.dataset.theme || 'club';
    tileA.set(css(stageEl, '--tile1', '#4a2bb0')); tileB.set(css(stageEl, '--tile2', '#241068'));
    wallMat.color.set(css(stageEl, '--wall', '#150742'));
    const spot = css(stageEl, '--spot', '#ff3d9a');
    spotMat.color.set(spot); spotMat.emissive.set(spot).multiplyScalar(0.35);
    beams.forEach(([b]) => { b.material.color.set(spot); b.material.opacity = theme === 'lab' ? 0.05 : 0.11; });
    pieces.forEach(p => { p.on = p.themes.includes(theme); });
    hemi.groundColor.set(theme === 'lab' ? '#c4d6f2' : '#5a3da8');
    setGlow();
  }
  function setGlow() {
    glow.set(css(html, '--glow', '#ff58a8'));
    screenMat.color.copy(glow); glowLight.color.copy(glow);
  }

  /* --- the dancer and its poses --- */
  const depthOf = new Map();
  DL.Moves.list.forEach(m => { const d = DEPTH[m.id]; if (d) { depthOf.set(m.a, d[0]); depthOf.set(m.b, d[1]); } });
  /* pose: armL, armR, legL, legR, lift, tilt, yaw, armFwdL, armFwdR, legFwdL, legFwdR, lean, stepX, stepZ, armsIn */
  const N = 15, cur = new Float64Array(N), from = new Float64Array(N), to = new Float64Array(N);
  let tweenStart = 0, tweenMs = 300, side = 1, rig = null, key = '';
  function pose(f) {
    const [la, ra, ll, rl, y, r, sx] = f, s = sx == null ? 1 : sx, d = depthOf.get(f) || [];
    if (s !== side) { to[6] += Math.PI; side = s; }
    const next = [la, ra, ll, rl, y, r, to[6], d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]];
    from.set(cur);
    for (let i = 0; i < N; i++) to[i] = next[i] || 0;
    tweenStart = performance.now();
    tweenMs = reduceQ.matches ? 0 : (parseFloat(stageEl.style.getPropertyValue('--tt')) || 300);
  }
  function setChar(cfg) {
    const k = JSON.stringify(cfg);
    if (k === key) return;
    key = k;
    if (rig) { scene.remove(rig.root); dispose(rig.root); }
    rig = makeDancer(cfg, screenMat); scene.add(rig.root);
  }
  const backOut = t => { const s = 1.4, u = t - 1; return 1 + u * u * ((s + 1) * u + s); };
  function applyPose(now, time) {
    const t = tweenMs ? Math.min(1, (now - tweenStart) / tweenMs) : 1, e = t >= 1 ? 1 : backOut(t);
    for (let i = 0; i < N; i++) cur[i] = from[i] + (to[i] - from[i]) * e;
    if (!rig) return;
    const [la, ra, ll, rl, y, r, yaw, afl, afr, lfl, lfr, lean, sx, sz, ain] = cur;
    rig.armL.rotation.set(-afl * RAD, ain * RAD, -la * RAD);
    rig.armR.rotation.set(-afr * RAD, -ain * RAD, ra * RAD);
    rig.legL.rotation.set(-lfl * RAD, 0, -ll * RAD);
    rig.legR.rotation.set(-lfr * RAD, 0, rl * RAD);
    /* a positive lift number means "down": bend the legs rather than sinking into the floor */
    const down = Math.max(0, y) / 100, legScale = 1 - Math.min(0.55, down / 0.62);
    rig.legL.scale.y = rig.legR.scale.y = legScale;
    rig.legL.position.y = rig.legR.position.y = 0.66 - down;
    rig.upper.position.y = -down;
    rig.bot.position.y = Math.max(0, -y) / 100;
    rig.bot.rotation.z = -r * RAD;
    rig.torso.rotation.x = lean * RAD;
    rig.root.rotation.y = yaw;
    rig.root.position.set(sx, 0, sz);
    const still = calm();
    if (!still) rig.upper.position.y += Math.sin(time * 3.7) * 0.018;
    const blink = !still && time % 4 > 3.88 ? 0.12 : 1;
    const look = flatRig.classList.contains('thinking') ? Math.sin(time * 10) * 0.03 : 0;
    rig.eyes.forEach(g => { g.scale.y = blink; g.position.x = look; });
    rig.head.rotation.z = look * 2.5;
    if (rig.cape) {
      const p = rig.cape.geo.attributes.position, b = rig.cape.base, amp = still ? 0 : (dancing ? 0.09 : 0.025);
      for (let i = 0; i < p.count; i++) p.setZ(i, b[i * 3 + 2] + Math.sin(time * 6 + b[i * 3] * 5) * amp * (0.5 - b[i * 3 + 1]));
      p.needsUpdate = true;
    }
  }

  /* --- looking around --- */
  const view = { yaw: 0, pitch: 0.17, wantYaw: 0, wantPitch: 0.17, turns: 0 };
  const clampPitch = v => Math.max(0.02, Math.min(0.75, v));
  let drag = null;
  const moved = d => { view.turns += Math.abs(d); if (view.turns > 0.6) { hint.classList.add('gone'); if (DL.Stage3D.onSpin) DL.Stage3D.onSpin(); } };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) * 0.012;
    view.wantYaw -= dx; view.wantPitch = clampPitch(view.wantPitch + (e.clientY - drag.y) * 0.005);
    drag = { x: e.clientX, y: e.clientY }; moved(dx);
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
  canvas.addEventListener('dblclick', () => { view.wantYaw = Math.round(view.wantYaw / (Math.PI * 2)) * Math.PI * 2; view.wantPitch = 0.17; });
  canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (!d) return;
    e.preventDefault(); view.wantYaw += d[0]; view.wantPitch = clampPitch(view.wantPitch + d[1]); moved(d[0] || d[1]);
  });

  /* --- sizing --- */
  let W = 0, H = 0;
  function resize() {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stageEl);

  /* --- reacting to the app: dance beats, theme and glow changes --- */
  let beatAt = -1e9, wasBeat = false, dancing = false;
  new MutationObserver(() => {
    const beat = stageEl.classList.contains('beat');
    dancing = stageEl.classList.contains('dancing');
    if (beat && !wasBeat) beatAt = performance.now();
    wasBeat = beat;
  }).observe(stageEl, { attributes: true, attributeFilter: ['class'] });
  /* fx.js removes and re-adds "beat" in one go, so also listen to the move caption */
  const caption = document.getElementById('now');
  if (caption) new MutationObserver(() => { if (/^Move \d/.test(caption.textContent)) beatAt = performance.now(); }).observe(caption, { childList: true });
  new MutationObserver(recolour).observe(stageEl, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(recolour).observe(html, { attributes: true, attributeFilter: ['data-theme', 'style'] });

  /* --- the loop --- */
  let visible = true, last = performance.now(), time = 0, partyTime = 0;
  if (window.IntersectionObserver) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; }).observe(stageEl);
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible || !W) return;
    const still = calm();
    time += dt;
    const party = dancing && !still;
    if (party) partyTime += dt;
    const beat = still ? 0 : Math.max(0, 1 - (now - beatAt) / 420);

    view.yaw += (view.wantYaw - view.yaw) * Math.min(1, dt * 10);
    view.pitch += (view.wantPitch - view.pitch) * Math.min(1, dt * 10);
    const yaw = view.yaw + (still ? 0 : Math.sin(time * (party ? 1.2 : 0.35)) * (party ? 0.16 : 0.05));
    const dist = 5.7 - (party ? 0.15 : 0) - beat * 0.07;
    camera.position.set(Math.sin(yaw) * Math.cos(view.pitch) * dist, 1.15 + Math.sin(view.pitch) * dist, Math.cos(yaw) * Math.cos(view.pitch) * dist);
    camera.lookAt(0, 1.1, 0);

    pieces.forEach(p => {
      const d = Math.hypot(p.g.position.x, p.g.position.z);
      p.g.visible = p.on && (d < 0.5 || (p.g.position.x * Math.sin(yaw) + p.g.position.z * Math.cos(yaw)) / d < 0.35);
    });
    for (let i = 0; i < barCount; i++) {
      const level = party ? 0.25 + 0.75 * Math.abs(Math.sin(partyTime * (3 + (i % 5)) + i * 1.7)) : 0.16 + (i % 4) * 0.04;
      m4.makeScale(1, level * 1.45, 1).setPosition(-1.65 + i * 0.22, 0.38 + level * 1.45 / 2, 0.11);
      bars.setMatrixAt(i, m4);
    }
    bars.instanceMatrix.needsUpdate = true;
    const step = Math.floor(partyTime * 2.4);
    cells.forEach(([i, j], k) => {
      tmp.copy((i + j) & 1 ? tileB : tileA);
      if (party && ((i * 7 + j * 3 + step * 5) % 9 + 9) % 9 === 0) tmp.setHSL(((step * 0.13 + (i + j) * 0.07) % 1 + 1) % 1, 0.9, 0.62);
      if (beat && Math.hypot(i, j) < 2) tmp.lerp(glow, beat * 0.75);
      floor.setColorAt(k, tmp);
    });
    floor.instanceColor.needsUpdate = true;
    if (!still) {
      spinners.forEach(([o, speed]) => { o.rotation.y += dt * speed * (party ? 2.5 : 1); });
      floaters.forEach(([o, y, phase]) => { o.position.y = y + Math.sin(time * 1.3 + phase) * 0.09; });
    }
    beams.forEach(([b, s]) => { b.rotation.z = -s * 0.42 + (still ? 0 : Math.sin(time * (party ? 2.4 : 0.7) + s) * 0.24); });
    speakers.forEach(s => s.scale.setScalar(1 + beat * 0.2));
    glowLight.intensity = (theme === 'lab' ? 1.5 : 4) + beat * 7;
    applyPose(now, time);
    renderer.render(scene, camera);
  }

  /* --- small pictures of characters for the "My dancer" tab --- */
  const portraits = new Map();
  let pScene = null;
  const pCam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  function portrait(cfg) {
    const k = JSON.stringify(cfg);
    if (portraits.has(k)) return portraits.get(k);
    if (!pScene) {
      pScene = new THREE.Scene(); pScene.add(new THREE.HemisphereLight('#ffffff', '#8a70d0', 1.8));
      const d = new THREE.DirectionalLight('#ffffff', 1.4); d.position.set(2, 3, 4); pScene.add(d);
    }
    const r = makeDancer(cfg, screenMat); r.root.rotation.y = -0.28;
    r.armL.rotation.z = -14 * RAD; r.armR.rotation.z = 14 * RAD;
    pScene.add(r.root);
    pCam.position.set(0, 1.45, 4.7); pCam.lookAt(0, 1.2, 0);
    const size = new THREE.Vector2(); renderer.getSize(size);
    renderer.setSize(120, 120, false); renderer.render(pScene, pCam);
    const url = canvas.toDataURL('image/png');
    renderer.setSize(size.x, size.y, false);
    pScene.remove(r.root); dispose(r.root);
    portraits.set(k, url);
    return url;
  }

  canvas.addEventListener('webglcontextlost', () => {
    renderer.setAnimationLoop(null);
    stageEl.classList.remove('is3d'); canvas.remove(); hint.remove(); DL.Stage3D = null;
  });

  DL.Stage3D = {
    setChar, pose, portrait, onSpin: null,
    get turns() { return view.turns; },
    /* page coordinates of the dancer, for confetti and floating notes */
    robotXY() { const r = stageEl.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; }
  };
  recolour(); resize();
  renderer.setAnimationLoop(frame);
}

start();
