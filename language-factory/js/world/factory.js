// The persistent isometric factory world. Knows nothing about levels or saving:
// the app tells it which chapters are unlocked / how many levels are done (setStatuses),
// and levels can ask it to show things happening (sendTokens, pulse, celebrate).
import { THREE, box, cyl, sphere, toon, glow, labelSprite, tokenBlock, easeInOut } from './helpers.js';
import { MACHINES, makeBot } from './machines.js';

const WORDS = ['the', 'cat', 'sat', 'on', 'a', 'mat', 'dog', 'ran', 'fast', 'big', 'red', 'ball', '.'];
const STAGE_COLOURS = ['#ffffff', '#ffe3a3', '#bff0e8', '#e4d4ff', '#ffc9d4', '#c9f2c7', '#fff3b0', '#c9e4ff', '#ffd3b0', '#e8d0ff', '#fff0a0'];
const CAM_DIR = new THREE.Vector3(1, 0.9, 1).normalize();
const SIN_EL = CAM_DIR.y;
const BOUNDS = { x: [-14, 18], z: [-9, 11] };

export function createFactoryWorld({ canvas, chapters, onPick = () => {}, onHover = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141a3a);
  scene.fog = new THREE.Fog(0x141a3a, 55, 110);

  const VIEW_H = 30;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const target = new THREE.Vector3(2, 0, 2);
  let zoom = 1;
  let fitZoom = 1;
  let reduced = false;
  let paused = false;

  /* ------------------------------------------------ lights */
  scene.add(new THREE.AmbientLight(0xbfc9ff, 0.85));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.0);
  sun.position.set(14, 24, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 26, bottom: -26, near: 1, far: 80 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7aa2ff, 0.7);
  rim.position.set(-14, 10, -10);
  scene.add(rim);

  /* ------------------------------------------------ floor */
  const floor = new THREE.Mesh(new THREE.BoxGeometry(46, 0.6, 28), toon(0x232c63));
  floor.position.set(2, -0.3, 1); floor.receiveShadow = true; scene.add(floor);
  const tiles = document.createElement('canvas'); tiles.width = tiles.height = 128;
  const tctx = tiles.getContext('2d'); tctx.fillStyle = '#2a3470'; tctx.fillRect(0, 0, 128, 128);
  tctx.fillStyle = '#2f3a7c'; tctx.fillRect(0, 0, 64, 64); tctx.fillRect(64, 64, 64, 64);
  const tileTex = new THREE.CanvasTexture(tiles); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(23, 14); tileTex.colorSpace = THREE.SRGBColorSpace;
  const floorTop = new THREE.Mesh(new THREE.PlaneGeometry(46, 28), new THREE.MeshToonMaterial({ map: tileTex }));
  floorTop.rotation.x = -Math.PI / 2; floorTop.position.set(2, 0.005, 1); floorTop.receiveShadow = true; scene.add(floorTop);
  // department zones
  const encZone = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshBasicMaterial({ color: 0x3a86ff, transparent: true, opacity: 0.12 }));
  encZone.rotation.x = -Math.PI / 2; encZone.position.set(-3, 0.02, 1); scene.add(encZone);
  const decZone = new THREE.Mesh(new THREE.PlaneGeometry(8, 20), new THREE.MeshBasicMaterial({ color: 0xc77dff, transparent: true, opacity: 0.16 }));
  decZone.rotation.x = -Math.PI / 2; decZone.position.set(16, 0.02, 1); scene.add(decZone);
  const encSign = labelSprite('ENCODER DEPARTMENT', { size: 70, bg: '#3a86ff', fg: '#fff', scale: 0.013 }); encSign.position.set(-3, 5.5, -9.5); scene.add(encSign);
  const decSign = labelSprite('DECODER DEPARTMENT', { size: 70, bg: '#9b5de5', fg: '#fff', scale: 0.013 }); decSign.position.set(14, 5.5, -9.5); scene.add(decSign);
  const memSign = labelSprite('🧠 encoder memory →', { size: 46, bg: '#fff9ec', scale: 0.014 }); memSign.position.set(2, 1.4, 9.8); scene.add(memSign);

  /* ------------------------------------------------ belts (the path language travels) */
  const byIndex = chapters.map((c) => new THREE.Vector3(c.station.x, 0, c.station.z));
  // waypoints: each has `need` = chapter index that must be unlocked for the belt leading to it to run
  const path = [
    { p: byIndex[0], need: 0 }, { p: byIndex[1], need: 1 }, { p: byIndex[2], need: 2 }, { p: byIndex[3], need: 3 },
    { p: byIndex[4], need: 4 }, { p: byIndex[5], need: 5 }, { p: byIndex[6], need: 6 }, { p: byIndex[7], need: 7 },
    { p: new THREE.Vector3(byIndex[7].x, 0, 9.2), need: 8 }, { p: new THREE.Vector3(byIndex[8].x, 0, 9.2), need: 8 },
    { p: byIndex[8], need: 8 }, { p: byIndex[9], need: 9 },
  ];
  const chapterWaypoint = chapters.map((_, i) => path.findIndex((w) => w.p === byIndex[i]));
  const stripeCanvas = document.createElement('canvas'); stripeCanvas.width = 64; stripeCanvas.height = 64;
  const sc = stripeCanvas.getContext('2d'); sc.fillStyle = '#2d3463'; sc.fillRect(0, 0, 64, 64); sc.fillStyle = '#3d4684'; sc.fillRect(0, 0, 32, 64);
  const belts = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i].p, b = path[i + 1].p;
    const len = a.distanceTo(b);
    const tex = new THREE.CanvasTexture(stripeCanvas); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(len / 1.1, 1); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 1.15), new THREE.MeshToonMaterial({ map: tex }));
    mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.position.y = 0.09;
    mesh.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x);
    mesh.receiveShadow = true;
    for (const s of [-1, 1]) {
      const rail = box(len, 0.3, 0.1, 0x8993c9, 0, 0.12, s * 0.62, { out: false }); mesh.add(rail);
    }
    scene.add(mesh);
    belts.push({ mesh, tex, need: path[i + 1].need, len, a, b });
  }

  /* ------------------------------------------------ stations */
  const stations = new Map();
  const hitMeshes = [];
  chapters.forEach((ch, i) => {
    const col = new THREE.Color(ch.colour);
    const group = new THREE.Group();
    group.position.set(ch.station.x, 0, ch.station.z);
    const plat = box(4.8, 0.35, 4.2, 0xe9e2d0, 0, 0.17, 0); group.add(plat);
    const trim = box(4.9, 0.12, 4.3, col.getHex(), 0, 0.38, 0, { out: false }); group.add(trim);
    const machine = (MACHINES[ch.id] || MACHINES.ch01)(col.getHex());
    machine.group.position.set(0, 0.4, -1.1);
    group.add(machine.group);

    const label = labelSprite(String(ch.number), { size: 72, bg: ch.colour, fg: '#ffffff', scale: 0.016, pad: 30 });
    label.position.set(0, 5.2, 0); group.add(label);
    const icon = labelSprite(ch.icon, { size: 90, bg: null, scale: 0.014 }); icon.position.set(0, 6.2, 0); group.add(icon);

    // lamps = levels completed
    const lamps = [];
    for (let k = 0; k < ch.levelIds.length; k++) {
      const l = sphere(0.13, toon(0x59608f), -2.0 + k * 0.44, 0.62, 1.85, { out: false });
      group.add(l); lamps.push(l);
    }
    // locked tarp + padlock
    const tarp = new THREE.Group();
    const cover = box(3.6, 1.5, 3.0, 0x4a5388, 0, 1.15, -0.2); tarp.add(cover);
    const lump = box(1.6, 0.9, 1.6, 0x56609a, 0, 2.2, -0.4, { out: false }); tarp.add(lump);
    const lock = labelSprite('🔒', { size: 110, bg: null, scale: 0.012 }); lock.position.set(0, 3.0, 1.0); tarp.add(lock);
    group.add(tarp);
    // mastery ring
    const gold = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.09, 8, 48), glow(0xffd166, 0.9)); gold.rotation.x = Math.PI / 2; gold.position.y = 0.5; gold.visible = false; group.add(gold);
    // bot
    const bot = makeBot(col.getHex()); bot.group.position.set(-1.9, 0.4, 0.4); bot.group.scale.setScalar(0.9); group.add(bot.group);
    // invisible click target
    const hit = new THREE.Mesh(new THREE.BoxGeometry(5, 6, 4.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 3; hit.userData.chapterId = ch.id; group.add(hit); hitMeshes.push(hit);

    scene.add(group);
    stations.set(ch.id, { ch, i, group, machine, tarp, lamps, gold, bot, plat, label, mood: 0, shake: 0, unlocked: false, done: 0, scaleAnim: 1, hover: 0 });
  });

  /* ------------------------------------------------ tokens riding the belts */
  const tokens = [];
  let spawnTimer = 0;
  function furthestUnlocked() { let f = -1; stations.forEach((s) => { if (s.unlocked) f = Math.max(f, s.i); }); return f; }
  function stageColour(wpIndex) {
    let stage = 0; path.forEach((w, i) => { if (i <= wpIndex && chapters.some((c, ci) => chapterWaypoint[ci] === i)) stage++; });
    return STAGE_COLOURS[Math.min(stage, STAGE_COLOURS.length - 1)];
  }
  function spawnToken(word, wp = 0, opts = {}) {
    const mesh = tokenBlock(word, stageColour(wp));
    const t = { mesh, seg: wp, u: 0, speed: opts.speed || 2.0, word, custom: !!opts.custom, delay: opts.delay || 0, maxSeg: opts.maxSeg ?? Infinity, colour: opts.colour };
    mesh.visible = t.delay <= 0; mesh.scale.setScalar(0.01);
    if (opts.colour) mesh.material = tokenBlock(word, opts.colour).material;
    scene.add(mesh); tokens.push(t); return t;
  }
  function killToken(t) { scene.remove(t.mesh); tokens.splice(tokens.indexOf(t), 1); }

  function updateTokens(dt) {
    for (const t of [...tokens]) {
      if (t.delay > 0) { t.delay -= dt; if (t.delay <= 0) t.mesh.visible = true; else continue; }
      const belt = belts[t.seg];
      if (!belt || t.seg >= t.maxSeg || (!t.custom && !stations.get(chapters[Math.min(belt.need, chapters.length - 1)].id)?.unlocked)) {
        t.mesh.scale.multiplyScalar(0.8); if (t.mesh.scale.x < 0.05) killToken(t); continue;
      }
      t.u += (t.speed * dt) / belt.len;
      if (t.u >= 1) {
        t.seg++; t.u = 0;
        if (!t.custom) { const nm = tokenBlock(t.word, stageColour(t.seg)); t.mesh.material = nm.material; }
        if (t.seg < path.length) { const idx = chapterWaypoint.indexOf(t.seg); if (idx >= 0) { const st = stations.get(chapters[idx].id); if (st) st.scaleAnim = 1.12; } }
        continue;
      }
      const p = belt.a.clone().lerp(belt.b, t.u);
      const dir = belt.b.clone().sub(belt.a);
      t.mesh.position.set(p.x, 0.5 + Math.sin(t.u * Math.PI) * 0.04, p.z);
      t.mesh.rotation.y = Math.atan2(-dir.z, dir.x);
      const grow = Math.min(1, t.mesh.scale.x + dt * 4);
      t.mesh.scale.setScalar(grow);
    }
  }

  /* ------------------------------------------------ effects: rings and confetti */
  const effects = [];
  function ringEffect(pos, colour) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 40), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y = 0.5; scene.add(m);
    effects.push({ life: 0, max: 0.8, update(k) { m.scale.setScalar(1 + k * 5); m.material.opacity = 0.9 * (1 - k); }, dispose() { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } });
  }
  function confetti(pos, count = 70) {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(count * 3), colArr = new Float32Array(count * 3), vel = [];
    const palette = [0xff6b6b, 0xffd166, 0x2ec4b6, 0x3a86ff, 0xc77dff, 0xffffff].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) {
      posArr.set([pos.x, pos.y + 2, pos.z], i * 3);
      const c = palette[i % palette.length]; colArr.set([c.r, c.g, c.b], i * 3);
      vel.push(new THREE.Vector3((Math.random() - 0.5) * 7, 5 + Math.random() * 6, (Math.random() - 0.5) * 7));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true }));
    scene.add(pts);
    effects.push({ life: 0, max: 2.2, update(k, dt) { const a = geo.attributes.position; for (let i = 0; i < count; i++) { vel[i].y -= 14 * dt; a.setXYZ(i, a.getX(i) + vel[i].x * dt, Math.max(0.1, a.getY(i) + vel[i].y * dt), a.getZ(i) + vel[i].z * dt); } a.needsUpdate = true; pts.material.opacity = 1 - k * k; }, dispose() { scene.remove(pts); geo.dispose(); pts.material.dispose(); } });
  }

  /* ------------------------------------------------ camera */
  const right = new THREE.Vector3(1, 0, -1).normalize();
  const fwd = new THREE.Vector3(-1, 0, -1).normalize();
  let tween = null;
  function clampTarget(v) { v.x = Math.min(BOUNDS.x[1], Math.max(BOUNDS.x[0], v.x)); v.z = Math.min(BOUNDS.z[1], Math.max(BOUNDS.z[0], v.z)); return v; }
  function applyCamera() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, aspect = w / h;
    const vh = VIEW_H / zoom, vw = vh * aspect;
    camera.left = -vw / 2; camera.right = vw / 2; camera.top = vh / 2; camera.bottom = -vh / 2;
    camera.position.copy(target).addScaledVector(CAM_DIR, 60);
    camera.lookAt(target); camera.updateProjectionMatrix();
  }
  function computeFit() {
    const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    fitZoom = Math.max(0.3, Math.min(1.15, (aspect * VIEW_H) / 44, 1));
  }
  function flyTo(tx, tz, z, ms = 700) {
    const to = clampTarget(new THREE.Vector3(tx, 0, tz));
    if (reduced) { target.copy(to); zoom = z; applyCamera(); return; }
    tween = { t: 0, ms, from: target.clone(), to, z0: zoom, z1: z };
  }
  function visibleH() { return VIEW_H / zoom; }

  let drag = null; const pointers = new Map(); let pinch0 = 0, pinchZoom0 = 1;
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); pinchZoom0 = zoom; drag = null; }
    else drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    tween = null;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; zoom = Math.min(2.4, Math.max(fitZoom * 0.7, pinchZoom0 * (Math.hypot(a.x - b.x, a.y - b.y) / pinch0))); return; }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      if (drag.moved) {
        const k = visibleH() / (canvas.clientHeight || 1);
        target.addScaledVector(right, -dx * k * 0.75).addScaledVector(fwd, dy * k * 1.15); clampTarget(target);
        drag.x = e.clientX; drag.y = e.clientY; canvas.style.cursor = 'grabbing';
      }
      return;
    }
    hoverAt(e);
  });
  const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  function pickAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hitMeshes, false)[0];
    return hit ? hit.object.userData.chapterId : null;
  }
  let hovered = null;
  function hoverAt(e) {
    const id = pickAt(e);
    if (id !== hovered) { hovered = id; canvas.style.cursor = id ? 'pointer' : 'grab'; }
    onHover(id, e.clientX, e.clientY);
  }
  canvas.addEventListener('pointerup', (e) => {
    const wasDrag = drag && drag.moved; pointers.delete(e.pointerId); canvas.style.cursor = hovered ? 'pointer' : 'grab';
    if (drag && !wasDrag) { const id = pickAt(e); if (id) onPick(id); }
    drag = null;
  });
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); drag = null; });
  canvas.addEventListener('pointerleave', () => { hovered = null; onHover(null); });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.min(2.4, Math.max(fitZoom * 0.7, zoom * (e.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });
  canvas.style.cursor = 'grab';

  /* ------------------------------------------------ public API */
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); computeFit(); applyCamera();
  }
  window.addEventListener('resize', resize);

  function setStatuses(map) {
    stations.forEach((s, id) => {
      const st = map[id] || { unlocked: false, done: 0, mastered: false };
      const justUnlocked = st.unlocked && !s.unlocked && s.initialised;
      s.unlocked = st.unlocked; s.done = st.done; s.initialised = true;
      s.tarp.visible = !st.unlocked; s.machine.group.visible = st.unlocked; s.bot.group.visible = st.unlocked;
      s.gold.visible = !!st.mastered;
      s.lamps.forEach((l, k) => { l.material = k < st.done ? glow(0x4cff9a, 1.0) : toon(0x59608f); });
            if (justUnlocked) { confetti(s.group.position, 90); ringEffect(s.group.position, 0xffd166); s.mood = 3; s.scaleAnim = 1.2; }
    });
    // belts run only where the destination is unlocked
    belts.forEach((b) => { const st = [...stations.values()].find((s) => s.i === Math.min(b.need, chapters.length - 1)); b.active = !!(st && st.unlocked); b.mesh.material.color.set(b.active ? 0xffffff : 0x666b8c); });
  }

  const clock = new THREE.Clock(); let time = 0;
  function frame() {
    requestAnimationFrame(frame);
    if (paused || document.hidden) { clock.getDelta(); return; }
    const raw = Math.min(clock.getDelta(), 0.05); const dt = reduced ? raw * 0.35 : raw; time += dt;
    if (tween) { tween.t += raw * 1000; const k = Math.min(1, tween.t / tween.ms), e = easeInOut(k); target.lerpVectors(tween.from, tween.to, e); zoom = tween.z0 + (tween.z1 - tween.z0) * e; if (k >= 1) tween = null; }
    applyCamera();
    belts.forEach((b) => { if (b.active) b.tex.offset.x -= dt * 1.5 / 1.1 * (reduced ? 0.4 : 1); });
    stations.forEach((s) => {
      if (s.unlocked) s.machine.tick(time + s.i, dt);
      s.bot.tick(time + s.i * 2, s.mood > 0 ? 'cheer' : 'work'); if (s.mood > 0) s.mood -= raw;
      s.scaleAnim += (1 - s.scaleAnim) * Math.min(1, raw * 8); s.plat.scale.set(1, s.scaleAnim, 1);
      if (s.shake > 0) { s.shake -= raw; s.group.position.x = s.ch.station.x + Math.sin(time * 70) * 0.12 * (s.shake > 0 ? 1 : 0); } else s.group.position.x = s.ch.station.x;
      s.gold.rotation.z += raw * 0.6;
            const targetScale = hovered === s.ch.id ? 1.04 : 1; s.hover += (targetScale - s.hover) * Math.min(1, raw * 10); s.group.scale.setScalar(s.hover || 1);
    });
    spawnTimer -= dt;
    if (spawnTimer <= 0 && furthestUnlocked() >= 0) { if (tokens.filter((t) => !t.custom).length < 12) spawnToken(WORDS[(Math.random() * WORDS.length) | 0], 0); spawnTimer = 2.2 + Math.random(); }
    updateTokens(dt);
    for (const f of [...effects]) { f.life += raw; f.update(Math.min(1, f.life / f.max), raw); if (f.life >= f.max) { f.dispose(); effects.splice(effects.indexOf(f), 1); } }
    renderer.render(scene, camera);
  }

  resize(); zoom = fitZoom; applyCamera(); frame();

  return {
    setStatuses, resize,
    setReducedMotion(v) { reduced = !!v; },
    setPaused(v) { paused = !!v; },
    resetView() { flyTo(2, 2, fitZoom); },
    /** Fly to a chapter. screenUp (0..0.4) pushes the station toward the top of the screen so a panel can sit below it. */
    focusChapter(id, { zoom: z = 1.25, screenUp = 0 } = {}) {
      const s = stations.get(id); if (!s) return;
      const shift = (VIEW_H / z) * screenUp / SIN_EL;
      const downGround = fwd.clone().multiplyScalar(-1);
      flyTo(s.group.position.x + downGround.x * shift, s.group.position.z + downGround.z * shift - 1, z);
    },
    /** Show words riding the belt out of a chapter's machine (used by levels as live feedback). */
    sendTokens(words, chapterId, { colour } = {}) {
      const s = stations.get(chapterId); if (!s) return;
      const wp = chapterWaypoint[s.i];
      words.slice(0, 8).forEach((w, i) => spawnToken(w, Math.min(wp, belts.length - 1), { custom: true, delay: i * 0.4, maxSeg: wp + 1, speed: 3, colour }));
    },
    pulse(chapterId, kind = 'good') {
      const s = stations.get(chapterId); if (!s) return;
      ringEffect(s.group.position, kind === 'good' ? 0x4cff9a : 0xff4d6d);
      if (kind === 'good') s.mood = 1.4; else s.shake = 0.35;
    },
    celebrate(chapterId) { const s = stations.get(chapterId); if (!s) return; confetti(s.group.position, 80); s.mood = 3; s.scaleAnim = 1.18; },
    dispose() { window.removeEventListener('resize', resize); renderer.dispose(); },
  };
}
