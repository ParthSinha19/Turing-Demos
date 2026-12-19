/*
 * Chess Bot Creator — 3D board (Three.js)
 *
 * Source file. Bundled by `npm run build:vendor` into vendor/board3d.bundle.js,
 * which exposes window.ChessBoard3D. The page works without this bundle: the
 * app falls back to its accessible 2D board.
 *
 * This module only DRAWS. Chess rules stay in the chess.js adapter.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const FILES = 'abcdefgh';
const REDUCED = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ palette */
const COL = {
  light: 0xd2f0c2, dark: 0x22362a, slab: 0x0b0e0c, trim: 0xa3f07b,
  white: 0xffffff, black: 0x181e21, ringW: 0xc9efb9, ringB: 0x8cf453,
  select: 0xa3f07b, last: 0xe3fb8f, check: 0xff5b4a, hint: 0xffd166, capture: 0xff6b57, dot: 0x63e23c
};

/* ----------------------------------------------------------------- geometry */
const geoCache = {};
function profileGeometry(points, segments = 44) {
  const v = points.map(([x, y]) => new THREE.Vector2(x, y));
  const curve = new THREE.SplineCurve(v);
  const smooth = curve.getPoints(points.length * 5).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  return new THREE.LatheGeometry(smooth, segments);
}
const BASE = [[0, 0], [0.33, 0], [0.36, 0.03], [0.36, 0.08], [0.31, 0.12], [0.27, 0.16]];

function bundle(parts) {
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  flat.forEach((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); });
  const merged = mergeGeometries(flat, false);
  merged.computeBoundingSphere();
  return merged;
}
function sphereAt(r, x, y, z) { const g = new THREE.SphereGeometry(r, 20, 14); g.translate(x, y, z); return g; }
function boxAt(w, h, d, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; }

function buildKnightHead() {
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.15);
  s.lineTo(0.27, 0.15);
  s.splineThru([[0.29, 0.34], [0.18, 0.52], [0.24, 0.64], [0.38, 0.71], [0.43, 0.81], [0.34, 0.92], [0.2, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.lineTo(0.14, 1.2);
  s.lineTo(0.03, 1.08);
  s.splineThru([[-0.1, 1.02], [-0.22, 0.82], [-0.3, 0.56], [-0.3, 0.34]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.085, bevelSegments: 6, curveSegments: 18 });
  g.translate(0, 0, -0.1);
  return g;
}

function pieceGeometry(type) {
  if (geoCache[type]) return geoCache[type];
  let g;
  switch (type) {
    case 'p':
      g = bundle([
        profileGeometry([...BASE, [0.2, 0.24], [0.15, 0.36], [0.13, 0.44], [0.2, 0.5], [0.2, 0.54], [0.13, 0.58], [0.05, 0.6], [0, 0.6]]),
        sphereAt(0.19, 0, 0.73, 0)
      ]);
      break;
    case 'r': {
      const parts = [profileGeometry([...BASE, [0.28, 0.2], [0.22, 0.3], [0.2, 0.6], [0.24, 0.82], [0.3, 0.87], [0.32, 0.91], [0.32, 1.0], [0.1, 1.0], [0, 1.0]])];
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        parts.push(boxAt(0.17, 0.15, 0.12, Math.sin(a) * 0.235, 1.07, Math.cos(a) * 0.235, a));
      }
      g = bundle(parts);
      break;
    }
    case 'n': {
      g = bundle([profileGeometry([...BASE, [0.28, 0.17], [0.18, 0.18], [0, 0.18]]), buildKnightHead()]);
      break;
    }
    case 'b':
      g = bundle([
        profileGeometry([...BASE, [0.24, 0.2], [0.15, 0.34], [0.12, 0.5], [0.2, 0.56], [0.2, 0.6], [0.13, 0.64], [0.2, 0.78], [0.22, 0.92], [0.17, 1.06], [0.08, 1.16], [0, 1.18]]),
        sphereAt(0.075, 0, 1.25, 0)
      ]);
      break;
    case 'q': {
      const parts = [profileGeometry([...BASE, [0.26, 0.2], [0.17, 0.4], [0.14, 0.62], [0.22, 0.78], [0.2, 0.84], [0.14, 0.88], [0.2, 1.0], [0.3, 1.14], [0.31, 1.2], [0.27, 1.24], [0.1, 1.22], [0, 1.22]])];
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        parts.push(sphereAt(0.05, Math.sin(a) * 0.27, 1.26, Math.cos(a) * 0.27));
      }
      parts.push(sphereAt(0.1, 0, 1.36, 0));
      g = bundle(parts);
      break;
    }
    case 'k': {
      g = bundle([
        profileGeometry([...BASE, [0.27, 0.2], [0.18, 0.4], [0.15, 0.64], [0.23, 0.8], [0.21, 0.86], [0.15, 0.9], [0.22, 1.02], [0.29, 1.16], [0.29, 1.24], [0.2, 1.32], [0.1, 1.36], [0, 1.37]]),
        boxAt(0.1, 0.36, 0.1, 0, 1.55, 0),
        boxAt(0.28, 0.1, 0.1, 0, 1.6, 0)
      ]);
      break;
    }
    default: g = new THREE.SphereGeometry(0.3, 16, 12);
  }
  geoCache[type] = g;
  return g;
}

let ringGeo; let eyeGeo;
function sharedRing() { return ringGeo || (ringGeo = new THREE.TorusGeometry(0.335, 0.02, 8, 48).rotateX(Math.PI / 2).translate(0, 0.075, 0)); }
function sharedEye() { return eyeGeo || (eyeGeo = new THREE.SphereGeometry(0.034, 10, 8)); }

const matCache = {};
function pieceMaterials() {
  if (matCache.w) return matCache;
  matCache.w = new THREE.MeshPhysicalMaterial({ color: COL.white, roughness: 0.3, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  matCache.b = new THREE.MeshPhysicalMaterial({ color: COL.black, roughness: 0.24, metalness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  matCache.rw = new THREE.MeshBasicMaterial({ color: COL.ringW, toneMapped: false });
  matCache.rb = new THREE.MeshBasicMaterial({ color: COL.ringB, toneMapped: false });
  matCache.eye = new THREE.MeshBasicMaterial({ color: 0x0b0e0c });
  matCache.eyeB = new THREE.MeshBasicMaterial({ color: 0xa3f07b, toneMapped: false });
  return matCache;
}

function makePiece(type, color, faceX = 0) {
  const m = pieceMaterials();
  const group = new THREE.Group();
  const body = new THREE.Mesh(pieceGeometry(type), color === 'w' ? m.w : m.b);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const ring = new THREE.Mesh(sharedRing(), color === 'w' ? m.rw : m.rb);
  group.add(ring);
  if (type === 'n') {
    // Knights face the opponent. The head profile points along +x.
    // Face the opponent, angled a little toward the middle so the head is visible.
    body.rotation.y = faceX <= 0 ? -0.55 : Math.PI + 0.55;
    const eyeMat = color === 'w' ? m.eye : m.eyeB;
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(sharedEye(), eyeMat);
      // rotate (x,z) offsets with the body
      const ox = 0.25; const oz = 0.2 * side;
      const ry = body.rotation.y;
      eye.position.set(ox * Math.cos(ry) + oz * Math.sin(ry), 0.95, -ox * Math.sin(ry) + oz * Math.cos(ry));
      group.add(eye);
    });
  }
  group.userData.type = type;
  group.userData.color = color;
  return group;
}

/* ----------------------------------------------------------------- helpers */
const sqXZ = (sq) => ({ x: FILES.indexOf(sq[0]) - 3.5, z: 3.5 - (Number(sq[1]) - 1) });
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 96;
  const x = c.getContext('2d');
  x.font = '800 64px Lexend, "Segoe UI", system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#a3f07b';
  x.fillText(text, 48, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(163,240,123,0.55)');
  g.addColorStop(0.55, 'rgba(163,240,123,0.12)');
  g.addColorStop(1, 'rgba(163,240,123,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeEnvironment(renderer) {
  const envScene = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), new THREE.MeshBasicMaterial({ color: 0x0d1a10, side: THREE.BackSide }));
  envScene.add(room);
  const panel = (w, h, color, intensity, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); envScene.add(m);
  };
  panel(14, 8, 0xffffff, 3.2, [-8, 10, 6], [0, 0, 0]);
  panel(10, 6, 0xb9ffa0, 2.2, [9, 5, -9], [0, 0, 0]);
  panel(16, 3, 0xe9fff0, 1.6, [0, 3, 12], [0, 0, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  room.geometry.dispose();
  return rt.texture;
}

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) { return false; }
}

function lowEnd() {
  const mem = navigator.deviceMemory || 8;
  const cores = navigator.hardwareConcurrency || 8;
  return mem <= 2 || cores <= 2;
}

/* ===================================================================== Board */
class Board3D {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = { compact: false, orbit: true, coords: true, quality: 'auto', ...opts };
    this.low = this.opts.quality === 'low' || (this.opts.quality === 'auto' && lowEnd());
    this.pieces = Object.create(null);
    this.marks = {};
    this.tweens = [];
    this.fx = [];
    this.hoverSq = null;
    this.visible = true;
    this.destroyed = false;
    this.dirty = true;
    this.running = false;
    this.last = 0;
    this.flipped = false;
    this.cam = { az: 0, azT: 0, pol: 0.8, polT: 0.8, dist: 13, distT: 13, base: 13 };
    this._init();
  }

  _init() {
    const el = this.container;
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.low, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.shadowMap.enabled = !this.low;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'board3d-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.style.touchAction = this.opts.orbit && !this.opts.compact ? 'none' : 'pan-y';
    el.appendChild(this.canvas);
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.opts.onFail && this.opts.onFail('context-lost'); });

    this.scene = new THREE.Scene();
    if (!this.low) this.scene.environment = makeEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.75;
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 80);

    this._lights();
    this._buildBoard();
    this._buildMarks();
    this._labels();
    this._events();

    this.ro = new ResizeObserver(() => this._resize());
    this.ro.observe(el);
    this.io = new IntersectionObserver((entries) => {
      this.visible = entries.some((e) => e.isIntersecting);
      if (this.visible) this.requestRender();
    });
    this.io.observe(el);
    this._resize();
  }

  _lights() {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xdfffe0, 0x0a140c, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(-5, 10, 7);
    if (!this.low) {
      key.castShadow = true;
      key.shadow.mapSize.set(this.opts.compact ? 1024 : 2048, this.opts.compact ? 1024 : 2048);
      Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 30 });
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.03;
      key.shadow.radius = 3;
    }
    s.add(key);
    const rim = new THREE.DirectionalLight(0x8dff5a, 1.3);
    rim.position.set(6, 5, -9);
    s.add(rim);
  }

  _buildBoard() {
    const root = new THREE.Group();
    this.scene.add(root);
    this.root = root;

    // slab with rounded corners
    const r = 0.38; const half = 4.38;
    const shape = new THREE.Shape();
    shape.moveTo(-half + r, -half);
    shape.lineTo(half - r, -half); shape.quadraticCurveTo(half, -half, half, -half + r);
    shape.lineTo(half, half - r); shape.quadraticCurveTo(half, half, half - r, half);
    shape.lineTo(-half + r, half); shape.quadraticCurveTo(-half, half, -half, half - r);
    shape.lineTo(-half, -half + r); shape.quadraticCurveTo(-half, -half, -half + r, -half);
    const slabGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3 });
    slabGeo.rotateX(-Math.PI / 2);
    slabGeo.translate(0, -0.4, 0);
    const slab = new THREE.Mesh(slabGeo, new THREE.MeshStandardMaterial({ color: COL.slab, roughness: 0.35, metalness: 0.5 }));
    slab.receiveShadow = true;
    root.add(slab);

    // glowing trim around the playing area
    const trimMat = new THREE.MeshBasicMaterial({ color: COL.trim, toneMapped: false });
    [[8.1, 0.03, 0.06, 0, 4.03], [8.1, 0.03, 0.06, 0, -4.03]].forEach(([w, h, d, x, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat); m.position.set(x, 0.0, z); root.add(m);
    });
    [[0.06, 0.03, 8.1, 4.03, 0], [0.06, 0.03, 8.1, -4.03, 0]].forEach(([w, h, d, x, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat); m.position.set(x, 0.0, z); root.add(m);
    });

    // squares
    this.tiles = Object.create(null);
    this.pickables = [];
    const lightMat = new THREE.MeshStandardMaterial({ color: COL.light, roughness: 0.55, metalness: 0.0 });
    const darkMat = new THREE.MeshStandardMaterial({ color: COL.dark, roughness: 0.5, metalness: 0.05 });
    const sqGeo = new THREE.BoxGeometry(1, 0.1, 1);
    for (let f = 0; f < 8; f += 1) {
      for (let rk = 1; rk <= 8; rk += 1) {
        const sq = FILES[f] + rk;
        const { x, z } = sqXZ(sq);
        const mesh = new THREE.Mesh(sqGeo, (f + rk) % 2 === 1 ? lightMat : darkMat);
        mesh.position.set(x, 0.03, z);
        mesh.receiveShadow = true;
        mesh.userData.sq = sq;
        root.add(mesh);
        this.pickables.push(mesh);
        this.tiles[sq] = { mesh, x, z };
      }
    }

    // floor shadow + underglow
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.ShadowMaterial({ opacity: 0.38 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.46; floor.receiveShadow = true;
    this.scene.add(floor);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -0.47;
    this.scene.add(glow);
  }

  _buildMarks() {
    const flat = new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2);
    const dot = new THREE.CircleGeometry(0.17, 28).rotateX(-Math.PI / 2);
    const dotBack = new THREE.CircleGeometry(0.22, 28).rotateX(-Math.PI / 2);
    const ring = new THREE.RingGeometry(0.34, 0.47, 36).rotateX(-Math.PI / 2);
    const mk = (geo, color, opacity, y) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      m.position.y = y; m.visible = false; m.renderOrder = 2; return m;
    };
    for (const sq of Object.keys(this.tiles)) {
      const t = this.tiles[sq];
      t.hl = mk(flat, COL.select, 0.5, 0.082);
      t.dotBack = mk(dotBack, 0x06100a, 0.35, 0.083);
      t.dot = mk(dot, COL.dot, 0.95, 0.084);
      t.ring = mk(ring, COL.capture, 0.95, 0.084);
      [t.hl, t.dotBack, t.dot, t.ring].forEach((m) => { m.position.x = t.x; m.position.z = t.z; this.root.add(m); });
    }
  }

  _labels() {
    if (this._labelGroup) { this.root.remove(this._labelGroup); this._labelGroup.traverse((o) => { if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); }); }
    if (!this.opts.coords) return;
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2);
    const spin = this.flipped ? Math.PI : 0;
    const edgeZ = this.flipped ? -4.2 : 4.2;
    const edgeX = this.flipped ? 4.2 : -4.2;
    for (let i = 0; i < 8; i += 1) {
      const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: labelTexture(FILES[i]), transparent: true, depthWrite: false, toneMapped: false }));
      f.position.set(i - 3.5, 0.0, edgeZ); f.rotation.y = spin; g.add(f);
      const rk = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: labelTexture(String(i + 1)), transparent: true, depthWrite: false, toneMapped: false }));
      rk.position.set(edgeX, 0.0, 3.5 - i); rk.rotation.y = spin; g.add(rk);
    }
    this.root.add(g);
    this._labelGroup = g;
  }

  /* ------------------------------------------------------------- input */
  _events() {
    const c = this.canvas;
    this.raycaster = new THREE.Raycaster();
    this.ptr = new THREE.Vector2();
    this.drag = null;
    this._pointers = new Map();

    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pointers.size === 1) this.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
      if (this._pointers.size === 2) { this.drag = null; this._pinch = this._pinchDist(); this._pinchBase = this.cam.distT; }
    });
    c.addEventListener('pointermove', (e) => {
      if (this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this._pointers.size === 2 && this.opts.orbit && !this.opts.compact) {
        const d = this._pinchDist();
        this.cam.distT = clamp(this._pinchBase * (this._pinch / d), this.cam.base * 0.6, this.cam.base * 1.25);
        this.requestRender();
        return;
      }
      if (this.drag) {
        const dx = e.clientX - this.drag.x; const dy = e.clientY - this.drag.y;
        if (!this.drag.moved && Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) > 6) this.drag.moved = true;
        if (this.drag.moved && this.opts.orbit) {
          const base = this.flipped ? Math.PI : 0;
          this.cam.azT = clamp(this.cam.azT - dx * 0.006, base - 0.9, base + 0.9);
          this.cam.polT = clamp(this.cam.polT - dy * 0.005, 0.35, 1.3);
          this.drag.x = e.clientX; this.drag.y = e.clientY;
          this.requestRender();
        }
      } else if (e.pointerType === 'mouse') {
        this._hover(e);
      }
    });
    const up = (e) => {
      const d = this.drag;
      this._pointers.delete(e.pointerId);
      if (d && !d.moved && this._pointers.size === 0) {
        const sq = this._pick(e);
        if (sq && this.opts.onSquare) this.opts.onSquare(sq);
      }
      if (this._pointers.size === 0) this.drag = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', (e) => { this._pointers.delete(e.pointerId); this.drag = null; });
    c.addEventListener('pointerleave', () => this._setHover(null));
    c.addEventListener('wheel', (e) => {
      if (!this.opts.orbit || this.opts.compact) return;
      e.preventDefault();
      this.cam.distT = clamp(this.cam.distT * (1 + Math.sign(e.deltaY) * 0.07), this.cam.base * 0.6, this.cam.base * 1.25);
      this.requestRender();
    }, { passive: false });
    c.addEventListener('dblclick', () => this.resetView());
  }
  _pinchDist() { const p = [...this._pointers.values()]; return Math.max(10, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)); }

  _pick(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ptr, this.camera);
    const targets = [...this.pickables];
    for (const sq in this.pieces) targets.push(this.pieces[sq].group);
    const hits = this.raycaster.intersectObjects(targets, true);
    for (const h of hits) {
      let o = h.object;
      while (o) {
        if (o.userData && o.userData.sq) return o.userData.sq;
        o = o.parent;
      }
    }
    return null;
  }
  _hover(e) {
    const sq = this._pick(e);
    this._setHover(sq);
  }
  _setHover(sq) {
    if (sq === this.hoverSq) return;
    this.hoverSq = sq;
    this.canvas.style.cursor = sq ? 'pointer' : 'default';
    if (this.opts.onHover) this.opts.onHover(sq);
    this._applyMarks();
  }

  /* -------------------------------------------------------------- camera */
  _resize() {
    if (this.destroyed) return;
    const w = this.container.clientWidth; const h = this.container.clientHeight;
    if (!w || !h) return;
    const pr = Math.min(window.devicePixelRatio || 1, this.low ? 1 : (this.opts.compact ? 1.75 : 2));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const R = 5.25;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const fit = R / Math.sin(Math.min(vFov, hFov) / 2);
    const prev = this.cam.base;
    this.cam.base = fit;
    this.cam.distT = this.cam.distT === prev || !prev ? fit : this.cam.distT * (fit / prev);
    if (!this._camInit) { this.cam.dist = this.cam.distT; this._camInit = true; }
    this.requestRender();
  }
  resetView() {
    this.cam.azT = this.flipped ? Math.PI : 0;
    this.cam.polT = this.opts.compact ? 0.82 : 0.8;
    this.cam.distT = this.cam.base;
    this.requestRender();
  }
  setOrientation(color) {
    const flipped = color === 'b';
    if (flipped === this.flipped) return;
    this.flipped = flipped;
    this._labels();
    this.cam.azT = flipped ? Math.PI : 0;
    this.requestRender();
  }
  topDown(on) { this.cam.polT = on ? 0.18 : 0.8; this.requestRender(); }

  /* ------------------------------------------------------------ pieces */
  _spawn(sq, type, color) {
    const group = makePiece(type, color, -Math.sign(sqXZ(sq).x));
    const { x, z } = sqXZ(sq);
    group.position.set(x, 0.08, z);
    group.userData.sq = sq;
    this.root.add(group);
    const rec = { group, type, color };
    this.pieces[sq] = rec;
    return rec;
  }
  _drop(rec) { this.root.remove(rec.group); }

  sync(rows, opts = {}) {
    const next = Object.create(null);
    rows.forEach((row, r) => row.forEach((p, f) => { if (p) next[FILES[f] + (8 - r)] = { type: p.type, color: p.color }; }));
    const cur = this.pieces;
    const removed = []; const added = [];
    const all = new Set([...Object.keys(cur), ...Object.keys(next)]);
    all.forEach((sq) => {
      const a = cur[sq]; const b = next[sq];
      if (a && b && a.type === b.type && a.color === b.color) return;
      if (a) removed.push(sq);
      if (b) added.push(sq);
    });
    if (!removed.length && !added.length) { this.requestRender(); return; }

    const instant = opts.instant || !this._synced;
    this._synced = true;
    if (instant) {
      this._finishTweens();
      removed.forEach((sq) => { this._drop(cur[sq]); delete cur[sq]; });
      added.forEach((sq) => this._spawn(sq, next[sq].type, next[sq].color));
      this.requestRender();
      return;
    }
    this._finishTweens();

    const dist = (a, b) => Math.hypot(sqXZ(a).x - sqXZ(b).x, sqXZ(a).z - sqXZ(b).z);
    const pairs = [];
    const freeRemoved = new Set(removed); const freeAdded = new Set(added);
    // Same piece type + colour moves.
    const cand = [];
    removed.forEach((rs) => added.forEach((as) => {
      if (cur[rs].type === next[as].type && cur[rs].color === next[as].color) cand.push([dist(rs, as), rs, as]);
    }));
    cand.sort((a, b) => a[0] - b[0]);
    cand.forEach(([, rs, as]) => { if (freeRemoved.has(rs) && freeAdded.has(as)) { pairs.push({ from: rs, to: as }); freeRemoved.delete(rs); freeAdded.delete(as); } });
    // Promotion: a leftover pawn of the same colour becomes another piece.
    const promos = [];
    [...freeAdded].forEach((as) => {
      const rs = [...freeRemoved].find((s) => cur[s].type === 'p' && cur[s].color === next[as].color && next[as].type !== 'p' && Math.abs(Number(s[1]) - Number(as[1])) <= 1);
      if (rs) { promos.push({ from: rs, to: as }); freeRemoved.delete(rs); freeAdded.delete(as); }
    });

    const movers = [...pairs, ...promos].map((p) => ({ ...p, rec: cur[p.from] }));
    // Detach movers from the map first so captured pieces on target squares stay addressable.
    movers.forEach((m) => { delete cur[m.from]; });
    const captured = [...freeRemoved].map((sq) => ({ sq, rec: cur[sq] }));
    captured.forEach((c) => { delete cur[c.sq]; });

    let longest = 0;
    movers.forEach((m) => {
      const a = sqXZ(m.from); const b = sqXZ(m.to);
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      const dur = clamp(240 + d * 75, 280, 620);
      longest = Math.max(longest, dur);
      const hop = m.rec.type === 'n' ? 1.0 : clamp(0.28 + d * 0.03, 0.28, 0.5);
      m.rec.group.userData.sq = m.to;
      this._tween(dur, (p) => {
        const e = easeInOut(p);
        m.rec.group.position.x = a.x + (b.x - a.x) * e;
        m.rec.group.position.z = a.z + (b.z - a.z) * e;
        m.rec.group.position.y = 0.08 + Math.sin(Math.PI * p) * hop;
      }, () => {
        m.rec.group.position.set(b.x, 0.08, b.z);
        cur[m.to] = m.rec;
        if (m.rec.type !== next[m.to].type) {
          this._drop(m.rec);
          const fresh = this._spawn(m.to, next[m.to].type, next[m.to].color);
          this._pop(fresh.group);
          this._burst(b.x, b.z, 0xa3f07b);
        }
      });
    });
    // Captured pieces: wait for the capturing piece to land, then pop away.
    captured.forEach((c) => {
      const { x, z } = sqXZ(c.sq);
      this._tween(260, (p) => {
        const e = easeOut(p);
        c.rec.group.scale.setScalar(1 - e);
        c.rec.group.position.y = 0.08 + e * 0.7;
        c.rec.group.rotation.y += 0.25;
      }, () => { this._drop(c.rec); this._burst(x, z, c.rec.color === 'w' ? 0xf3fdee : 0x8cf453); }, movers.length ? longest * 0.62 : 0);
    });
    // Pieces that simply appear (undo restoring a capture, new position).
    freeAdded.forEach((sq) => {
      const rec = this._spawn(sq, next[sq].type, next[sq].color);
      this._pop(rec.group, longest * 0.6);
    });
    this.requestRender();
  }

  _pop(group, delay = 0) {
    group.scale.setScalar(0.01);
    this._tween(260, (p) => { const e = easeOut(p); group.scale.setScalar(0.01 + 0.99 * (e + Math.sin(Math.PI * e) * 0.12)); }, () => group.scale.setScalar(1), delay);
  }

  bounce(sq) {
    const rec = this.pieces[sq]; if (!rec) return;
    this._tween(900, (p) => { rec.group.position.y = 0.08 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.55 * (1 - p * 0.4); rec.group.rotation.y = p * Math.PI * 2; }, () => { rec.group.position.y = 0.08; rec.group.rotation.y = 0; });
  }
  wiggle(sq) {
    const rec = this.pieces[sq]; if (!rec) return;
    this._tween(420, (p) => { rec.group.rotation.z = Math.sin(p * Math.PI * 4) * 0.12 * (1 - p); }, () => { rec.group.rotation.z = 0; });
  }

  _burst(x, z, color) {
    if (REDUCED()) return;
    for (let i = 0; i < 10; i += 1) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 + Math.random() * 0.04, 0), new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false }));
      const a = Math.random() * Math.PI * 2; const s = 1 + Math.random() * 1.6;
      m.position.set(x, 0.3, z); this.root.add(m);
      this.fx.push({ m, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 2, life: 0, max: 0.55 + Math.random() * 0.25 });
    }
    this.requestRender();
  }

  /* ------------------------------------------------------------- marks */
  setMarks(marks = {}) { this.marks = marks; this._applyMarks(); }
  _applyMarks() {
    const m = this.marks;
    const targets = new Map((m.targets || []).map((t) => [t.sq, t]));
    const last = new Set(m.last || []);
    const hint = new Set(m.hint || []);
    this.pulsing = false;
    for (const sq in this.tiles) {
      const t = this.tiles[sq];
      let hl = null; let op = 0;
      if (last.has(sq)) { hl = COL.last; op = 0.38; }
      if (m.selected === sq) { hl = COL.select; op = 0.6; }
      if (hint.has(sq)) { hl = COL.hint; op = 0.6; this.pulsing = true; }
      if (m.check === sq) { hl = COL.check; op = 0.7; this.pulsing = true; }
      const tg = targets.get(sq);
      if (tg && tg.capture) { hl = COL.capture; op = 0.38; }
      if (!hl && this.hoverSq === sq && this.opts.hover !== false) { hl = 0xffffff; op = 0.16; }
      t.hl.visible = !!hl;
      if (hl) { t.hl.material.color.setHex(hl); t.hl.material.opacity = op; t.hl.userData.base = op; t.hl.userData.pulse = hint.has(sq) || m.check === sq; }
      t.dot.visible = t.dotBack.visible = !!tg && !tg.capture;
      t.ring.visible = !!tg && !!tg.capture;
      if (t.dot.visible || t.ring.visible) this.pulsing = true;
    }
    this.requestRender();
  }

  /* -------------------------------------------------------------- loop */
  _tween(dur, update, done, delay = 0) {
    this.tweens.push({ t0: performance.now() + delay, dur: REDUCED() ? Math.min(dur, 90) : dur, update, done });
    this.requestRender();
  }
  _finishTweens() {
    const list = this.tweens; this.tweens = [];
    list.forEach((t) => { t.update(1); t.done && t.done(); });
    this.fx.forEach((f) => this.root.remove(f.m)); this.fx = [];
  }
  requestRender() {
    this.dirty = true;
    if (!this.running && !this.destroyed) { this.running = true; requestAnimationFrame((t) => this._tick(t)); }
  }
  _tick(now) {
    if (this.destroyed) return;
    if (!this.visible || document.hidden) { this.running = false; return; }
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    const tNow = performance.now();
    // tweens
    let active = false;
    this.tweens = this.tweens.filter((t) => {
      if (tNow < t.t0) { active = true; return true; }
      const p = Math.min(1, (tNow - t.t0) / t.dur);
      t.update(p);
      if (p >= 1) { t.done && t.done(); return false; }
      active = true; return true;
    });
    // particles
    this.fx = this.fx.filter((f) => {
      f.life += dt; f.vy -= 9 * dt;
      f.m.position.x += f.vx * dt; f.m.position.z += f.vz * dt; f.m.position.y += f.vy * dt;
      f.m.material.opacity = Math.max(0, 1 - f.life / f.max);
      if (f.life >= f.max) { this.root.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); return false; }
      return true;
    });
    // pulsing marks
    const pulse = 0.5 + 0.5 * Math.sin(tNow / 260);
    if (this.pulsing) {
      for (const sq in this.tiles) {
        const t = this.tiles[sq];
        if (t.hl.visible && t.hl.userData.pulse) t.hl.material.opacity = t.hl.userData.base * (0.55 + 0.45 * pulse);
        if (t.dot.visible) { const s = 0.9 + 0.12 * pulse; t.dot.scale.set(s, 1, s); }
        if (t.ring.visible) { const s = 0.96 + 0.06 * pulse; t.ring.scale.set(s, 1, s); }
      }
    }
    // camera easing
    const k = 1 - Math.pow(0.0015, dt || 0.016);
    const c = this.cam;
    c.az += (c.azT - c.az) * k; c.pol += (c.polT - c.pol) * k; c.dist += (c.distT - c.dist) * k;
    const settled = Math.abs(c.azT - c.az) < 0.0008 && Math.abs(c.polT - c.pol) < 0.0008 && Math.abs(c.distT - c.dist) < 0.005;
    if (settled) { c.az = c.azT; c.pol = c.polT; c.dist = c.distT; }
    this.camera.position.set(
      c.dist * Math.sin(c.pol) * Math.sin(c.az),
      c.dist * Math.cos(c.pol),
      c.dist * Math.sin(c.pol) * Math.cos(c.az)
    );
    this.camera.lookAt(0, 0.25, 0.15);
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;
    if (active || this.fx.length || !settled || this.pulsing) {
      this.running = true;
      requestAnimationFrame((t) => this._tick(t));
    } else {
      this.running = false;
    }
  }

  destroy() {
    this.destroyed = true;
    this.ro && this.ro.disconnect();
    this.io && this.io.disconnect();
    this.scene.traverse((o) => {
      if (o.geometry && !Object.values(geoCache).includes(o.geometry) && o.geometry !== ringGeo && o.geometry !== eyeGeo) o.geometry.dispose();
      if (o.material && !Object.values(matCache).includes(o.material)) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
    if (this.scene.environment) this.scene.environment.dispose();
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (_) { /* ignore */ }
    this.canvas.remove();
  }
}

/* ===================================================================== Stage
 * A small decorative scene: pieces floating over a glowing disc. Used on the
 * Home screen. Pointer movement gently tilts the scene.                       */
class Stage {
  constructor(container, items) {
    this.container = container;
    this.low = lowEnd();
    this.items = items;
    this.destroyed = false; this.visible = true; this.running = false;
    this.tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.low, alpha: true });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = false;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.canvas.className = 'board3d-canvas';
    container.appendChild(this.canvas);
    this.scene = new THREE.Scene();
    if (!this.low) this.scene.environment = makeEnvironment(this.renderer);
    this.scene.environmentIntensity = 0.9;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 60);
    this.camera.position.set(0, 3.2, 11.5);
    this.camera.lookAt(0, 1.0, 0);
    this.scene.add(new THREE.HemisphereLight(0xdfffe0, 0x0a140c, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-4, 8, 6); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x8dff5a, 2.2); rim.position.set(5, 4, -6); this.scene.add(rim);

    this.root = new THREE.Group(); this.scene.add(this.root);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.3, 64), new THREE.MeshStandardMaterial({ color: 0x0b0e0c, roughness: 0.35, metalness: 0.6 }));
    disc.position.y = -0.15; this.root.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.28, 0.04, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.trim, toneMapped: false }));
    ring.position.y = 0.0; this.root.add(ring);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.02, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: COL.trim, transparent: true, opacity: 0.35, toneMapped: false }));
    inner.position.y = 0.0; this.root.add(inner);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, toneMapped: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -0.32; this.scene.add(glow);

    this.pieces = items.map((it) => {
      const g = makePiece(it.type, it.color);
      g.scale.setScalar(it.scale || 1);
      g.position.set(it.x || 0, it.y || 0, it.z || 0);
      g.userData.cfg = it;
      this.root.add(g);
      return g;
    });

    this.ro = new ResizeObserver(() => this._resize()); this.ro.observe(container);
    this.io = new IntersectionObserver((e) => { this.visible = e.some((x) => x.isIntersecting); if (this.visible) this._kick(); }); this.io.observe(container);
    this._move = (e) => {
      const r = container.getBoundingClientRect();
      this.tilt.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      this.tilt.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
    };
    window.addEventListener('pointermove', this._move, { passive: true });
    this._resize();
    this._kick();
  }
  _resize() {
    const w = this.container.clientWidth; const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.low ? 1 : 1.75));
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.position.z = clamp(11.5 * (1.15 / Math.min(1.15, this.camera.aspect)), 11.5, 19);
    this.camera.updateProjectionMatrix();
    this._kick();
  }
  _kick() { if (!this.running && !this.destroyed) { this.running = true; requestAnimationFrame((t) => this._tick(t)); } }
  _tick(now) {
    if (this.destroyed) return;
    if (!this.visible || document.hidden) { this.running = false; return; }
    const t = now / 1000;
    const still = REDUCED();
    this.tilt.x += (this.tilt.tx - this.tilt.x) * 0.06; this.tilt.y += (this.tilt.ty - this.tilt.y) * 0.06;
    this.root.rotation.y = this.tilt.x * 0.25;
    this.root.rotation.x = this.tilt.y * 0.05;
    this.pieces.forEach((g, i) => {
      const c = g.userData.cfg;
      if (still) { g.rotation.y = c.rot || 0; return; }
      g.rotation.y = (c.rot || 0) + (c.spin ? t * c.spin : Math.sin(t * 0.6 + i) * 0.35);
      g.position.y = (c.y || 0) + (c.bob ? Math.sin(t * c.bob + i * 2) * 0.18 : 0);
    });
    this.renderer.render(this.scene, this.camera);
    if (still) { this.running = false; return; }
    requestAnimationFrame((n) => this._tick(n));
  }
  destroy() {
    this.destroyed = true;
    window.removeEventListener('pointermove', this._move);
    this.ro.disconnect(); this.io.disconnect();
    if (this.scene.environment) this.scene.environment.dispose();
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (_) { /* ignore */ }
    this.canvas.remove();
  }
}

window.ChessBoard3D = {
  version: 1,
  supported: webglOk,
  createBoard(container, opts) {
    if (!webglOk()) return null;
    try { return new Board3D(container, opts); } catch (error) { console.warn('3D board unavailable:', error); return null; }
  },
  createStage(container, items) {
    if (!webglOk()) return null;
    try { return new Stage(container, items); } catch (error) { console.warn('3D stage unavailable:', error); return null; }
  }
};
window.dispatchEvent(new Event('chessboard3d-ready'));
