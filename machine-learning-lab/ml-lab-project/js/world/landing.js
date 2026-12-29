// The 3D landing scene: Dot inside the glass dome, sorting specimens into three pods.
// Purely decorative. If WebGL is missing, the page keeps its painted background and works as before.
import * as THREE from '../../vendor/three.min.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 4;
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function dome() {
  const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(4.3, 2), 1).attributes.position.array;
  const upper = [];
  for (let i = 0; i < edges.length; i += 6) if (edges[i + 1] > -0.2 && edges[i + 4] > -0.2) upper.push(...edges.slice(i, i + 6));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(upper, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8fe8c8, transparent: true, opacity: 0.28 }));
}

function robot() {
  const dot = new THREE.Group();
  const head = new THREE.Group();
  head.position.y = 1.35;
  dot.add(head);
  mesh(head, new THREE.SphereGeometry(0.82, 40, 28), mat(0xf6f1e4)).scale.set(1.08, 0.94, 0.96);
  mesh(head, new THREE.SphereGeometry(0.62, 32, 20), mat(0x10302d, { roughness: 0.2 }), 0, 0.02, 0.32).scale.set(1.05, 0.62, 0.9);
  const eyes = [-0.21, 0.21].map((x) => mesh(head, new THREE.SphereGeometry(0.09, 16, 12), glow(0x7ff0d0), x, 0.04, 0.87));
  mesh(head, new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), mat(0x2b5d55), 0, 0.93, 0);
  const leaf = mesh(head, new THREE.SphereGeometry(0.22, 20, 12), mat(0x6cc56a), 0.17, 1.15, 0);
  leaf.scale.set(1.25, 0.34, 0.7);
  leaf.rotation.z = 0.45;
  mesh(dot, new THREE.CapsuleGeometry(0.3, 0.16, 6, 20), mat(0x2b7a5b), 0, 0.48, 0);
  [-0.22, 0.22].forEach((x) => mesh(dot, new THREE.CapsuleGeometry(0.09, 0.2, 4, 10), mat(0x1d4a43), x, 0.14, 0));
  return { dot, head, eyes };
}

const KINDS = [
  { color: 0xe8554d, pod: [-2.45, 0, 0.9], make(g) { mesh(g, new THREE.SphereGeometry(0.22, 24, 16), mat(0xe8554d)); mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), mat(0x6b4a2b), 0, 0.26, 0); } },
  { color: 0x6cc56a, pod: [0, 0, 2.45], make(g) { const l = mesh(g, new THREE.SphereGeometry(0.27, 24, 16), mat(0x6cc56a)); l.scale.set(0.62, 1.15, 0.22); } },
  { color: 0xffc94d, pod: [2.45, 0, 0.9], make(g) { mesh(g, new THREE.DodecahedronGeometry(0.23), mat(0xffc94d, { flatShading: true })); } },
];

export function createLanding(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const world = new THREE.Group();
  scene.add(world, new THREE.HemisphereLight(0xdff7ff, 0x1c4034, 2.1));
  const sun = new THREE.DirectionalLight(0xfff0cc, 1.9);
  sun.position.set(3, 6, 5);
  scene.add(sun);

  world.add(dome());
  mesh(world, new THREE.CylinderGeometry(4.35, 4.55, 0.35, 48), mat(0x1f5246), 0, -0.2, 0);
  mesh(world, new THREE.CylinderGeometry(1.05, 1.15, 0.14, 40), mat(0x2f7a63), 0, 0.02, 0);
  const scan = mesh(world, new THREE.TorusGeometry(1.15, 0.025, 8, 64), glow(0x7ff0d0, 0.6), 0, 0.12, 0);
  scan.rotation.x = Math.PI / 2;

  const { dot, head, eyes } = robot();
  world.add(dot);

  const pods = KINDS.map((k) => {
    const pod = new THREE.Group();
    pod.position.set(...k.pod);
    mesh(pod, new THREE.CylinderGeometry(0.5, 0.38, 0.45, 28, 1, true), mat(k.color, { side: THREE.DoubleSide }), 0, 0.22, 0);
    mesh(pod, new THREE.CircleGeometry(0.4, 28), mat(0x10302d), 0, 0.05, 0).rotation.x = -Math.PI / 2;
    world.add(pod);
    return pod;
  });

  // Planting round the back of the dome.
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.56 + (i / 15) * 0.88), r = 3.5 + (i % 3) * 0.22, h = 0.55 + ((i * 7) % 5) * 0.17;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    mesh(world, i % 2 ? new THREE.ConeGeometry(0.28, h * 1.5, 7) : new THREE.IcosahedronGeometry(h * 0.48, 0), mat([0x3d8f63, 0x57ab6b, 0x2f7a63][i % 3], { flatShading: true }), x, i % 2 ? h * 0.72 : h * 0.4, z);
  }

  const motes = new THREE.BufferGeometry();
  motes.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 90 }, (_, i) => [Math.sin(i * 12.9) * 4, ((i * 0.37) % 3.6) + 0.2, Math.cos(i * 7.3) * 4]).flat(), 3));
  const fireflies = new THREE.Points(motes, new THREE.PointsMaterial({ color: 0xffe6a3, size: 0.045, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  world.add(fireflies);

  // Three specimens take turns: drift in, get scanned, arc into the matching pod.
  const CYCLE = 6;
  const specimens = KINDS.map((k, i) => {
    const g = new THREE.Group();
    k.make(g);
    world.add(g);
    return { g, k, offset: (i * CYCLE) / 3 };
  });
  const from = new THREE.Vector3(), over = new THREE.Vector3(0, 2.75, 1.15), to = new THREE.Vector3();

  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let dive = null, hop = -9, last = 0, time = 0, wide = true;

  const onMove = (e) => { look.tx = (e.clientX / innerWidth) * 2 - 1; look.ty = (e.clientY / innerHeight) * 2 - 1; };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = w > 900;
    // On a wide screen the words sit on the left, so slide the dome to the right.
    if (wide) camera.setViewOffset(w, h, -w * 0.21, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    draw();
  }

  function draw() {
    const t = time;
    for (const s of specimens) {
      const p = ((t + s.offset) % CYCLE) / CYCLE;
      from.set(Math.sin(s.offset * 2) * 3.4, 3.1, -1.4);
      to.set(...s.k.pod).setY(0.3);
      if (p < 0.34) s.g.position.lerpVectors(from, over, out(p / 0.34));
      else if (p < 0.56) s.g.position.set(over.x, over.y + Math.sin((p - 0.34) * 28) * 0.05, over.z);
      else if (p < 0.86) {
        const q = inOut((p - 0.56) / 0.3);
        s.g.position.lerpVectors(over, to, q).y += Math.sin(q * Math.PI) * 0.7;
      } else s.g.position.copy(to);
      s.g.scale.setScalar(p < 0.08 ? 0.6 + (p / 0.08) * 0.4 : p > 0.86 ? Math.max(0.001, 1 - (p - 0.86) / 0.1) : 1);
      s.g.rotation.set(t * 0.5, t * 0.9, 0);
      if (p > 0.34 && p < 0.56) {
        const q = (p - 0.34) / 0.22;
        scan.position.y = 0.12 + q * 2.9;
        scan.material.color.setHex(s.k.color);
      }
    }
    pods.forEach((pod, i) => {
      const p = ((t + specimens[i].offset) % CYCLE) / CYCLE;
      const landed = p > 0.86 && p < 0.96 ? Math.sin(((p - 0.86) / 0.1) * Math.PI) : 0;
      pod.scale.set(1 + landed * 0.08, 1 - landed * 0.06, 1 + landed * 0.08);
    });
    const since = t - hop;
    dot.position.y = since < 0.5 ? Math.sin((since / 0.5) * Math.PI) * 0.3 : Math.sin(t * 1.6) * 0.03;
    head.rotation.set(look.y * 0.18, look.x * 0.45, 0);
    eyes.forEach((e) => (e.scale.y = t % 4.2 < 0.12 ? 0.15 : 1));
    fireflies.rotation.y = t * 0.04;
    world.rotation.y = look.x * 0.16;

    const dist = wide ? 15.5 : 13.5 / Math.min(1, camera.aspect);
    camera.position.set(look.x * 0.5, 4.3 - look.y * 0.4, dist);
    camera.lookAt(0, 1.45, 0);
    if (dive) {
      const q = inOut(Math.min(1, dive.t));
      camera.position.lerp(from.set(0, 1.55, 2.6), q);
      camera.lookAt(0, 1.45, 0);
    }
    renderer.render(scene, camera);
  }

  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    time += dt;
    // Ease the gaze towards the pointer so it has weight.
    look.x += (look.tx - look.x) * Math.min(1, dt * 4);
    look.y += (look.ty - look.y) * Math.min(1, dt * 4);
    if (dive) dive.t += dt / 0.8;
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    start() {
      dive = null;
      last = 0;
      resize();
      if (calm()) { time = 2.4; return draw(); }
      addEventListener('pointermove', onMove);
      renderer.setAnimationLoop(frame);
    },
    stop() {
      renderer.setAnimationLoop(null);
      removeEventListener('pointermove', onMove);
    },
    hop() { if (time - hop > 0.6) hop = time; },
    /** Fly into the dome. Resolves when the screen should change. */
    dive() {
      if (calm()) return Promise.resolve();
      dive = { t: 0 };
      return new Promise((done) => setTimeout(done, 620));
    },
  };
}
