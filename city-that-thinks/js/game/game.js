// Game orchestration: level flow (briefing → reflect), three play modes, progress and rewards.
import * as A from '../core/algorithms.js';
import { runProgram } from '../core/vm.js';
import { loadSolution } from '../blocks/definitions.js';
import { BlockEditor } from '../blocks/editor.js';
import { CHAPTERS, allLevels, findLevel, resolveCfg, fill } from '../levels/index.js';
import { checkProgram } from '../levels/checks.js';
import { Playback } from './playback.js';
import { store } from './state.js';
import { audio } from './audio.js';
import { avatar, CHARS } from './characters.js';
import { miniDS, diagram } from './concepts.js';
import { showTrace, animateStep, stepDelay, askStep, buildQuiz, neighbourTask, routeTask, loopTask, DS_KIND, DS_LABEL } from './tasks.js';

const md = s => (s || '').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PH = { briefing: 'Brief', discover: 'Discover', observe: 'Observe', predict: 'Predict', play: 'Play', challenge: 'Challenge', reflect: 'Reflect' };
const FULL = ['briefing', 'discover', 'observe', 'predict', 'play', 'challenge', 'reflect'], FINAL = ['briefing', 'discover', 'play', 'reflect'];
const ALGOS = { bfs: A.bfs, dfs: A.dfs, dijkstra: A.dijkstra, astar: A.astar, prim: A.prim, kruskal: A.kruskal };
const MODES = { explorer: 'Explorer', programmer: 'Programmer', engineer: 'Engineer' };

export class Game {
  constructor({ g, map, renderer }) {
    this.g = g; this.map = map; this.r = renderer; this.$ = (s, r = document) => r.querySelector(s); this.pb = new Playback(); this.token = 0; this.task = null;
    this.editor = new BlockEditor(this.$('#editor'), () => { this.run.dirty = true; });
    this.r.hooks.onNodeClick = id => this.nodeClick(id); this.r.hooks.onEdgeClick = id => this.edgeClick(id); this.r.hooks.onHover = (n, e) => this.hover(n, e);
    this.r.hooks.onBackgroundClick = () => { if (!this.task) this.clearSelection(); };
    this.pb.onUi = () => this.updatePlaybar(); this.bindChrome(); store.load(); audio.muted = store.data.muted; this.mode = store.data.mode || 'explorer'; this.syncMode(); this.updateProgress(); this.openMap(true);
  }
  /* ================= chrome ================= */
  bindChrome() {
    const $ = this.$;
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => this.setMode(b.dataset.mode)));
    $('#btn-map').onclick = () => this.openMap(); $('#btn-sound').onclick = () => { audio.muted = !audio.muted; store.data.muted = audio.muted; store.save(); this.syncMode(); };
    $('#cam-left').onclick = () => this.r.rotate(-Math.PI / 8); $('#cam-right').onclick = () => this.r.rotate(Math.PI / 8); $('#cam-in').onclick = () => this.r.zoomBy(1.25); $('#cam-out').onclick = () => this.r.zoomBy(.8); $('#cam-tilt').onclick = () => this.r.tiltBy(this.r.tilt > .7 ? -.25 : .12); $('#cam-home').onclick = () => this.r.home();
    $('#pb-play').onclick = () => this.pb.toggle(); $('#pb-step').onclick = () => { this.pb.pause(); this.pb.step(); }; $('#pb-back').onclick = () => this.pb.back(); $('#pb-reset').onclick = () => { this.pb.reset(); this.editor.highlight(null); };
    $('#pb-speed').oninput = e => { this.pb.speed = +e.target.value; };
    const cv = $('#city'); cv.addEventListener('keydown', e => this.canvasKey(e));
    $('#map-close').onclick = () => $('#mapdlg').close(); $('#unlock').onchange = e => { store.data.unlockAll = e.target.checked; store.save(); this.openMap(); }; $('#reset-progress').onclick = () => { if (confirm('Erase all progress on this device?')) { store.reset(); this.updateProgress(); this.openMap(); } };
    document.addEventListener('keydown', e => { if (e.target.closest('input,select,textarea')) return; if (e.key === ' ' && !e.target.closest('button,[role=button],canvas') && !$('#playbar').hidden) { e.preventDefault(); this.pb.toggle(); } });
  }
  setMode(m) { this.mode = m; store.data.mode = m; store.save(); this.syncMode(); if (this.lv && (this.phase === 'play' || this.phase === 'challenge')) this.goPhase(this.phase); this.toast(`${MODES[m]} mode`); }
  syncMode() { document.querySelectorAll('[data-mode]').forEach(b => { const on = b.dataset.mode === this.mode; b.setAttribute('aria-checked', on); b.classList.toggle('on', on); }); this.$('#btn-sound').textContent = audio.muted ? '🔇' : '🔊'; this.$('#btn-sound').setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound'); }
  toast(t) { const el = this.$('#toast'); el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); this.$('#live').textContent = t; }
  say(text, kind = 'tip') { const fb = this.$('#fb'); fb.className = 'feedback ' + kind; fb.innerHTML = md(text); this.$('#live').textContent = fb.textContent; if (kind === 'good') fb.animate([{ transform: 'scale(.97)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' }); }
  hover(n, e) { const tip = this.$('#tip'); if (!n && !e) { tip.hidden = true; return; } if (n) { const nd = this.g.nodes.get(n), d = this.map.districts.find(x => x.id === nd.district); const deg = this.g.roads(n, this.cfg || { twoWay: true }).length; tip.innerHTML = `<strong>${nd.name}</strong><span>${d.name}</span><span>${deg} road${deg === 1 ? '' : 's'} out</span>`; const p = this.r.screenPos(n); tip.style.left = p.x + 'px'; tip.style.top = (p.y - 64) + 'px'; tip.hidden = false; }
    else { const ed = this.g.edges.get(e); tip.innerHTML = `<strong>${this.g.name(ed.from)} ${ed.directed && this.cfg?.twoWay === false ? '→' : '—'} ${this.g.name(ed.to)}</strong><span>weight ${ed.weight}${ed.directed && this.cfg?.twoWay === false ? ' · one-way' : ''}${this.cfg?.blocked?.has(e) ? ' · CLOSED' : ''}</span>`; const a = this.g.nodes.get(ed.from), b = this.g.nodes.get(ed.to); const p = this.r.screenPos(ed.from), q = this.r.screenPos(ed.to); tip.style.left = (p.x + q.x) / 2 + 'px'; tip.style.top = (p.y + q.y) / 2 - 40 + 'px'; tip.hidden = false; } }
  canvasKey(e) {
    const ids = [...this.g.nodes.keys()]; const k = e.key; let i = ids.indexOf(this.r.kbNode);
    if (k === 'ArrowLeft') this.r.rotate(-.2); else if (k === 'ArrowRight') this.r.rotate(.2); else if (k === 'ArrowUp') this.r.tiltBy(.06); else if (k === 'ArrowDown') this.r.tiltBy(-.06); else if (k === '+' || k === '=') this.r.zoomBy(1.15); else if (k === '-') this.r.zoomBy(.87);
    else if (k === 'n' || k === 'N' || k === ']') { this.r.kbNode = ids[(i + 1) % ids.length]; this.announceNode(); } else if (k === 'p' || k === 'P' || k === '[') { this.r.kbNode = ids[(i - 1 + ids.length) % ids.length]; this.announceNode(); }
    else if (k === 'Enter' && this.r.kbNode) this.nodeClick(this.r.kbNode); else if (k === 'Escape') { this.r.kbNode = null; this.clearSelection(); } else if (k === '0') this.r.home(); else return; e.preventDefault();
  }
  announceNode() { const id = this.r.kbNode, n = this.g.nodes.get(id); const nb = this.g.neighbours(id, this.cfg || { twoWay: true }).map(x => this.g.name(x)); this.$('#live').textContent = `${n.name}. Neighbours: ${nb.join(', ')}. Press Enter to choose.`; this.r.focus(id, 1.3); }
  /* ================= progress ================= */
  unlocked(lv) { if (store.data.unlockAll) return true; const all = allLevels(); const i = all.findIndex(x => x.id === lv.id); return i <= 0 || store.done(all[i - 1].id); }
  updateProgress() {
    const all = allLevels(), got = all.reduce((s, l) => s + store.starCount(l.id), 0), max = all.length * 3, pct = Math.round(got / max * 100);
    this.$('#power-fill').style.width = pct + '%'; this.$('#power-txt').textContent = pct + '%'; this.$('#stars-txt').textContent = got;
    const lit = {}; for (const d of this.map.districts) lit[d.id] = .3;
    for (const c of CHAPTERS) { const n = c.levels.filter(l => store.done(l.id)).length; const f = .3 + .7 * n / c.levels.length; if (c.restores === 'all') { if (n === c.levels.length) for (const d of this.map.districts) lit[d.id] = Math.max(lit[d.id], .8); } else lit[c.restores] = Math.max(lit[c.restores], f); }
    this.r.setLit(lit);
  }
  openMap(first) {
    const dlg = this.$('#mapdlg'), body = this.$('#map-body'); body.innerHTML = '';
    CHAPTERS.forEach(c => { const card = document.createElement('section'); card.className = 'chap-card'; const dc = this.map.districts.find(d => d.id === c.district)?.color || [120, 160, 255];
      card.style.setProperty('--dc', dc.join(',')); card.innerHTML = `<div class="chap-icon" aria-hidden="true">${c.icon}</div><div><h3>${c.id}. ${c.title}</h3><p>${c.subtitle}</p></div><div class="lv-list"></div>`;
      c.levels.forEach(l => { const b = document.createElement('button'); const ok = this.unlocked(l); b.className = 'lv-btn' + (store.done(l.id) ? ' done' : ''); b.disabled = !ok; const st = store.stars(l.id); b.innerHTML = `<span class="lv-name">${l.final ? '★ ' : ''}${l.title}</span><span class="lv-stars" aria-label="${st.filter(Boolean).length} of 3 stars">${st.map(x => x ? '★' : '☆').join('')}</span>${ok ? '' : '<span class="lock">🔒 locked</span>'}`; b.onclick = () => { dlg.close(); this.openLevel(l.id); }; card.querySelector('.lv-list').append(b); });
      body.append(card); });
    this.$('#unlock').checked = !!store.data.unlockAll; if (!dlg.open) dlg.showModal(); if (first) this.r.home();
  }
  /* ================= level flow ================= */
  openLevel(id) {
    this.lv = findLevel(id); this.token++; this.run = { predOK: 0, predN: 0, mistakes: 0, hints: 0, revealed: false, solved: false, mastered: false, failedRuns: 0, hintIdx: 0, final: {} };
    this.phases = this.lv.final ? FINAL : FULL; this.editor.clear(); this.editorReady = false; this.goPhase('briefing');
  }
  cleanup() { this.token++; this.pb.pause(); this.task = null; this.r.clearWalkers(); this.r.interactive = true; document.body.classList.remove('has-dock'); this.$('#playbar').hidden = true; this.$('#ds').hidden = true; this.$('#q').innerHTML = ''; this.$('#dock').hidden = true; this.$('#fb').className = 'feedback'; this.$('#fb').textContent = ''; this.r.kbNode = null; this.$('#tip').hidden = true; }
  goPhase(p) {
    this.cleanup(); this.phase = p; const lv = this.lv, ch = lv.chapter || CHAPTERS.find(c => c.levels.includes(lv)); this.$('#chap').textContent = `Chapter ${ch.id} · ${ch.title}`; this.$('#lvtitle').textContent = lv.title;
    const ol = this.$('#phases'); ol.innerHTML = ''; this.phases.forEach((x, i) => { const li = document.createElement('li'); const idx = this.phases.indexOf(p); li.className = i < idx ? 'past' : i === idx ? 'now' : ''; li.innerHTML = `<button ${i > idx ? 'disabled' : ''} aria-current="${i === idx}">${PH[x]}</button>`; li.firstChild.onclick = () => this.goPhase(x); ol.append(li); });
    const c = this.$('#content'); c.innerHTML = ''; c.scrollTop = 0; this.nav([]); this['ph_' + p]();
  }
  nav(btns) { const n = this.$('#nav'); n.innerHTML = ''; btns.forEach(b => { const e = document.createElement('button'); e.className = 'btn' + (b.alt ? ' alt' : ''); e.textContent = b.t; e.disabled = !!b.disabled; e.onclick = b.fn; if (b.id) e.id = b.id; n.append(e); }); }
  nextPhase() { const i = this.phases.indexOf(this.phase); this.goPhase(this.phases[i + 1]); }
  stage(raw, opts = {}) {
    const cfg = resolveCfg(this.g, raw); this.cfg = cfg; this.r.resetVis(); const V = this.r.vis; V.start = cfg.start; V.goal = cfg.goal; V.blocked = new Set(raw.blocked || []); V.showWeights = !!(raw.showWeights || opts.weights); V.dimNodes = new Set(); V.dimmed = new Set();
    if (cfg.only) { for (const n of this.g.nodes.keys()) if (!cfg.only.includes(n)) V.dimNodes.add(n); for (const e of cfg.blocked) if (!V.blocked.has(e)) V.dimmed.add(e); }
    V.hideArrows = cfg.twoWay; this.r.interactive = true; if (!opts.keepCam) this.r.home(); return cfg;
  }
  fillT(t, cfg = this.cfg) { return md(fill(t, this.g, cfg || this.cfg)); }
  clearSelection() { const V = this.r.vis; V.selected = new Set(); this.r.selectedNode = null; }
  nodeClick(id) { audio.pop(); if (this.task) return this.task.onNode(id); this.exploreNode(id); }
  edgeClick(id) { if (this.task) return this.task.onEdge(id); const e = this.g.edges.get(id); this.say(`**${this.g.name(e.from)} ${e.directed && this.cfg?.twoWay === false ? '→' : '—'} ${this.g.name(e.to)}**: weight ${e.weight}${this.cfg?.blocked?.has(id) ? ', currently closed' : ''}.`, 'tip'); }
  exploreNode(id) { const V = this.r.vis, cfg = this.cfg || { twoWay: true, blocked: new Set() }, nb = this.g.neighbours(id, cfg); V.selected = new Set(nb); this.r.selectedNode = id; const n = this.g.nodes.get(id);
    this.say(`**${n.name}** has **${nb.length}** neighbour${nb.length === 1 ? '' : 's'}: ${nb.map(x => this.g.name(x)).join(', ') || 'none'}.`, 'tip'); this.r.burst(n.x, n.y, 2, [255, 210, 90], 10); }
  /* ---------- DS strip + playbar ---------- */
  renderDS(kind, list, tr, i) {
    const ds = this.$('#ds'); if (!kind) { ds.hidden = true; return; } ds.hidden = false; ds.querySelector('.ds-title').textContent = DS_LABEL[kind]; const lane = ds.querySelector('.ds-lane'); lane.innerHTML = ''; const info = i >= 0 ? tr.steps[i]?.frontierInfo : null;
    if (!list.length) lane.innerHTML = '<span class="empty">empty</span>'; list.forEach((n, k) => { const c = document.createElement('span'); c.className = 'chip' + (k === 0 ? ' first' : ''); const f = info?.find(x => x.node === n); c.textContent = this.g.name(n) + (f ? ` · ${kind === 'astar' ? f.f.toFixed(1) : f.g}` : ''); c.title = this.g.name(n); lane.append(c); });
    ds.querySelector('.ds-note').textContent = kind === 'queue' ? 'new places join the back' : kind === 'stack' ? 'new places go on top' : 'cheapest comes out first';
  }
  updatePlaybar() { const pb = this.pb; this.$('#pb-play').textContent = pb.playing ? '⏸' : '▶'; this.$('#pb-play').setAttribute('aria-label', pb.playing ? 'Pause' : 'Play'); this.$('#pb-count').textContent = `${Math.max(0, pb.i + 1)} / ${pb.n}`; }
  showBar(on) { this.$('#playbar').hidden = !on; }

  /* ================= phases ================= */
  speech(lines, who) { const c = CHARS[who] || CHARS.pixel; const w = document.createElement('div'); w.className = 'speech'; w.innerHTML = `<div class="avatar">${avatar(who)}</div><div class="bubbles"><div class="who">${c.name}<small>${c.role}</small></div>${lines.map((l, i) => `<p class="bubble" style="--i:${i}">${this.fillT(l)}</p>`).join('')}</div>`; return w; }
  ph_briefing() {
    const lv = this.lv, c = this.$('#content'); const raw = lv.cfg; const cfg = this.stage(raw); this.r.home();
    c.append(this.speech(lv.briefing, lv.speaker)); const goal = document.createElement('div'); goal.className = 'mission'; goal.innerHTML = `<span class="m-ic">🎯</span><div><strong>Mission</strong><span>${lv.final ? 'Restore CIVIC in four stages.' : this.fillT(lv.play.text || lv.title)}</span></div>`; c.append(goal);
    if (lv.cfg.goal) { this.say(`Start: **${this.g.name(cfg.start)}**. Destination: **${this.g.name(cfg.goal)}**.`, 'tip'); }
    this.nav([{ t: 'Start investigating', fn: () => this.nextPhase() }]);
  }
  ph_discover() {
    const lv = this.lv, d = lv.discover, c = this.$('#content'); const cfg = this.stage(lv.cfg, { keepCam: false }); this.r.home(); const sec = document.createElement('div'); sec.className = 'discover'; sec.innerHTML = `<h3>${d.h}</h3>${d.body.map(b => `<p>${md(b)}</p>`).join('')}`; c.append(sec);
    if (['queue', 'stack', 'pq'].includes(d.concept)) c.append(miniDS(d.concept)); else c.append(diagram(d.concept));
    if (['graph', 'oneway', 'blocked', 'weights'].includes(d.concept)) { this.r.vis.hideArrows = false; this.say('Tap places or roads on the map to explore. Drag to rotate the city!', 'tip'); }
    this.task = { onNode: id => this.exploreNode(id), onEdge: id => this.edgeClick(id) }; this.task = null;
    this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase('briefing') }, { t: lv.final ? 'Begin' : 'Watch it work', fn: () => this.nextPhase() }]);
  }
  ph_observe() {
    const lv = this.lv, c = this.$('#content'), cfg = this.stage(lv.cfg); const tok = this.token; const info = document.createElement('div'); info.innerHTML = `<p class="lead">Watch ${lv.algo ? 'the algorithm' : 'the city'} work. Press play, or step through one move at a time.</p><div class="steptext" id="steptext" aria-live="polite">Ready.</div>`; c.append(info);
    if (!lv.algo) { const nb = this.g.neighbours(cfg.start, cfg); this.r.vis.selected = new Set(nb); this.r.vis.start = cfg.start; this.$('#steptext').innerHTML = md(`The glowing places are the neighbours of **${this.g.name(cfg.start)}**${cfg.twoWay ? '' : '. Follow the arrows: only roads that lead **out** count'}.`); this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase('discover') }, { t: 'Test my prediction', fn: () => this.nextPhase() }]); return; }
    const tr = ALGOS[lv.algo](this.g, cfg); this.tr = tr; this.showBar(true);
    this.pb.load(tr.steps.length, (i, anim) => { showTrace(this, tr, i, cfg); if (anim && i >= 0) animateStep(this, tr, i); const st = this.$('#steptext'); if (st) st.innerHTML = i < 0 ? 'Ready.' : `<span class="stepno">Step ${i + 1}</span> ${md(tr.steps[i].text)}`; }, i => stepDelay(tr, i), () => { this.$('#cont')?.removeAttribute('disabled'); if (tr.path) { this.say(`Route found: **${tr.path.map(n => this.g.name(n)).join(' → ')}**${tr.cost != null ? ` (cost ${tr.cost})` : ` (${tr.path.length - 1} roads)`}.`, 'good'); this.r.spawnWalker(tr.path, lv.algo === 'dfs' ? 'bot' : 'truck', { speed: 3.4 }); audio.good(); } else if (!cfg.goal) this.say('Done: everything reachable has been visited.', 'good'); });
    this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase('discover') }, { t: 'Test my prediction', id: 'cont', fn: () => this.nextPhase() }]); setTimeout(() => { if (tok === this.token) this.pb.play(); }, 700);
  }
  async ph_predict() {
    const lv = this.lv, c = this.$('#content'), cfg = this.stage(lv.cfg), tok = this.token; const wrap = document.createElement('div'); wrap.innerHTML = `<p class="lead">Predict what happens next. Right answers earn stars of understanding.</p><div id="qprog" class="qprog"></div>`; c.append(wrap);
    this.run.predOK = 0; this.run.predN = 0; const prog = this.$('#qprog'); const fin = () => { this.say(`Predictions: **${this.run.predOK} of ${this.run.predN}** right on the first try.`, this.run.predOK / Math.max(1, this.run.predN) >= .6 ? 'good' : 'tip'); this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase('observe') }, { t: 'Play', fn: () => this.nextPhase() }]); if (this.run.predOK === this.run.predN) { audio.win(); this.r.confetti(50); } };
    if (lv.quiz) { for (let qi = 0; qi < lv.quiz.length; qi++) { const q = buildQuiz(this, lv.quiz[qi], cfg); if (!q) continue; this.stage({ ...lv.cfg, blocked: [...(lv.cfg.blocked || []), ...(lv.quiz[qi].blocked || [])] }, { keepCam: true }); const V = this.r.vis; V.selected = new Set(q.sel || []); V.good = new Set(); prog.textContent = `Question ${qi + 1} of ${lv.quiz.length}`; this.$('#q').innerHTML = `<p class="q-text">${md(q.text)}</p><div class="q-btns"></div>`; this.qa = q.ans; const res = await new Promise(resolve => { let first = true; q.opts.forEach(o => { const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = o; b.onclick = () => { if (o === q.ans) { audio.good(); this.say('Correct! ' + q.why, 'good'); if (q.hl) V.good = new Set(q.hl); resolve(first); } else { first = false; audio.bad(); this.say('Not quite. Think again, then try another answer.', 'bad'); b.disabled = true; } }; this.$('#q .q-btns').append(b); }); }); if (tok !== this.token) return; this.run.predN++; if (res) this.run.predOK++; this.$('#q').innerHTML = `<button class="btn small next-q">${qi < lv.quiz.length - 1 ? 'Next question' : 'Finish'}</button>`; await new Promise(r => { this.$('.next-q').onclick = r; }); if (tok !== this.token) return; } this.$('#q').innerHTML = ''; fin(); return; }
    const tr = ALGOS[lv.algo](this.g, cfg), n = tr.steps.length, want = Math.min(lv.predict || 3, Math.max(1, n - 1)); const idx = []; for (let k = 0; k < want; k++) idx.push(Math.min(n - 1, 1 + Math.floor(k * (n - 1) / want))); const set = [...new Set(idx)]; this.showBar(false); this.r.vis.start = cfg.start; showTrace(this, tr, -1, cfg); let cur = -1;
    for (let qi = 0; qi < set.length; qi++) { const target = set[qi]; while (cur < target - 1) { cur++; showTrace(this, tr, cur, cfg); animateStep(this, tr, cur); await sleep(cur < target - 3 ? 350 : 600); if (tok !== this.token) return; }
      prog.textContent = `Prediction ${qi + 1} of ${set.length}`; showTrace(this, tr, target - 1, cfg); const r = await askStep(this, tr, target, { prompt: lv.algo === 'prim' || lv.algo === 'kruskal' ? '' : 'Which place is visited <strong>next</strong>?' }); if (tok !== this.token) return; this.run.predN++; if (r.firstTry) this.run.predOK++; cur = target; showTrace(this, tr, cur, cfg); animateStep(this, tr, cur); await sleep(1200); if (tok !== this.token) return; }
    showTrace(this, tr, n - 1, cfg); fin();
  }
  ph_play() { if (this.lv.final) return this.finalFlow(); this.playLike(this.lv.cfg, 'play'); }
  ph_challenge() { this.playLike(this.lv.challenge.cfg, 'challenge'); }
  async playLike(raw, which) {
    const lv = this.lv, c = this.$('#content'), tok = this.token; const cfg = this.stage(raw); const spec = lv.play, isCh = which === 'challenge'; const text = isCh ? lv.challenge.text : (this.mode === 'explorer' ? spec.text : spec.blocks.text);
    const wrap = document.createElement('div'); wrap.innerHTML = `<div class="mode-pill">${MODES[this.mode]} mode</div><p class="lead">${this.fillT(text, cfg)}</p>`; c.append(wrap);
    const back = { t: 'Back', alt: true, fn: () => this.goPhase(which === 'play' ? 'predict' : 'play') };
    if (this.mode !== 'explorer') { this.blocksMode(which, raw, cfg, back); return; }
    this.nav([back, { t: 'Hint', alt: true, fn: () => this.hintExplorer() }]); let res; const task = spec.task;
    if (task === 'neighbours') res = await neighbourTask(this, cfg, 'nb'); else if (task === 'reach') res = await neighbourTask(this, cfg, 'reach'); else if (task === 'route') res = await routeTask(this, cfg, spec.goal);
    else if (task === 'loop') { if (A.loopEdges(this.g, cfg).size >= 3) res = await loopTask(this, cfg); else { const q = buildQuiz(this, { type: 'loop', a: cfg.start }, cfg); this.r.vis.selected = new Set([cfg.start]); res = await this.simpleQuiz(q, tok); } }
    else if (task === 'decide') res = await this.decide(spec.algo, cfg, tok);
    if (tok !== this.token || !res) return; this.complete(which, res.mistakes);
  }
  simpleQuiz(q, tok) { this.qa = q.ans; return new Promise(resolve => { this.$('#q').innerHTML = `<p class="q-text">${md(q.text)}</p><div class="q-btns"></div>`; let m = 0; q.opts.forEach(o => { const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = o; b.onclick = () => { if (o === q.ans) { audio.good(); this.say('Correct! ' + q.why, 'good'); resolve({ mistakes: m }); } else { m++; audio.bad(); b.disabled = true; this.say('Not quite. Try another answer.', 'bad'); } }; this.$('#q .q-btns').append(b); }); }); }
  async decide(algo, cfg, tok) {
    let picks = [], i = 0, mistakes = 0; let tr = ALGOS[algo](this.g, { ...cfg, picks }); this.showBar(false); showTrace(this, tr, -1, cfg); const prog = document.createElement('div'); prog.className = 'qprog'; this.$('#content').append(prog);
    while (i < tr.steps.length) { prog.textContent = `Step ${i + 1} of ${tr.steps.length}`; showTrace(this, tr, i - 1, cfg); const r = await askStep(this, tr, i); if (tok !== this.token) return null; mistakes += r.mistakes;
      if (algo !== 'kruskal' && r.extra != null && r.extra !== (tr.steps[i].node ?? tr.steps[i].edge)) { picks[i] = r.extra; tr = ALGOS[algo](this.g, { ...cfg, picks }); }
      showTrace(this, tr, i, cfg); animateStep(this, tr, i); if (tr.steps[i].found) break; await sleep(750); if (tok !== this.token) return null; i++; }
    if (tr.path) { this.r.spawnWalker(tr.path, algo === 'dfs' ? 'bot' : 'truck', { speed: 3.4 }); }
    if (algo === 'prim' || algo === 'kruskal') this.say(`Network complete! Total cost: **${tr.total}**. Every place is connected with no loops.`, 'good');
    return { mistakes };
  }
  hintExplorer() { const t = this.lv.play.task, h = { neighbours: 'A neighbour shares a road with the start. Look for roads touching it.', reach: 'Follow roads outward from the start. Closed roads (red barriers) stop you.', route: 'Look at the roads leaving each place. Try a few routes and compare.', loop: 'A loop is a ring of roads. Look for four-sided shapes.', decide: 'Look at the structure on the map: which glowing place has waited longest (queue), is on top (stack), or is cheapest?' }[t]; this.run.hints++; this.say(h, 'tip'); }
  complete(which, mistakes) {
    audio.win(); this.r.confetti(70); if (which === 'play') { this.run.solved = true; this.run.playMistakes = mistakes; } else { this.run.mastered = true; this.run.chMistakes = mistakes; }
    const last = which === (this.lv.challenge ? 'challenge' : 'play'); this.say(which === 'play' ? 'Level solved! Ready for a new situation?' : 'Challenge complete! You can apply it anywhere.', 'good'); this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase(which === 'play' ? 'predict' : 'play') }, { t: which === 'play' ? 'Take the challenge' : 'Reflect', fn: () => this.nextPhase() }]);
  }
  /* ---------- block modes ---------- */
  blocksMode(which, raw, cfg, back) {
    const lv = this.lv, spec = lv.final ? { palette: lv.stages.palette, solution: lv.stages.solution, check: lv.stages.routeCheck, hints: lv.stages.hints } : lv.play.blocks; const tok = this.token; document.body.classList.add('has-dock'); this.$('#dock').hidden = false; this.showBar(true);
    if (!this.editorReady || this.editorKey !== lv.id) { this.editor.setPalette(spec.palette); this.editor.load(this.mode === 'programmer' ? loadSolution(spec.solution, true) : []); this.editorReady = true; this.editorKey = lv.id; this.editorMode = this.mode; }
    else if (this.editorMode !== this.mode) { this.editor.setPalette(spec.palette); this.editor.load(this.mode === 'programmer' ? loadSolution(spec.solution, true) : []); this.editorMode = this.mode; }
    const goalTxt = cfg.goal ? ` Goal: **${this.g.name(cfg.goal)}**.` : ''; this.say(`Build your program, then press **Run**.${goalTxt}`, 'tip'); this.r.vis.start = cfg.start; const done = which === 'play' ? this.run.solved : this.run.mastered;
    const ctl = this.$('#dock-ctl'); ctl.innerHTML = `<button class="btn" id="b-run">▶ Run</button><button class="btn alt small" id="b-step">Step</button><button class="btn alt small" id="b-clear">Clear</button><button class="btn alt small" id="b-hint">Hint</button><button class="btn alt small" id="b-bp">Blueprint</button><span class="dock-note" id="dock-note"></span>`;
    const evalRes = (res) => { const ck = checkProgram(spec.check, this.g, cfg, res); this.$('#dock-note').textContent = ''; if (ck.ok) { this.say(ck.msgs[0].text + ' ' + (which === 'play' ? '' : ''), 'good'); this.finishBlocks(which); } else { this.run.failedRuns++; this.run.mistakes++; this.say(ck.msgs.map(m => m.text).join(' '), 'bad'); audio.bad(); if (this.run.failedRuns >= 2 && this.mode === 'engineer' && !this.run.hintOffered) { this.run.hintOffered = true; this.$('#dock-note').textContent = 'Hints are now unlocked.'; } } };
    const run = (stepMode) => { this.pb.pause(); const prog = this.editor.getProgram(); if (!prog.length) return this.say('Your program is empty. Drag blocks in from the palette.', 'bad'); const res = runProgram(this.g, prog, cfg); const evs = res.events.filter(e => ['take', 'visit', 'add', 'dist', 'parent', 'found', 'loop', 'error', 'make', 'edge'].includes(e.t)); this.res = res; const V = this.r.vis;
      this.pb.load(evs.length, (i, anim) => this.showEvents(evs, i, cfg, anim), i => ({ take: 520, visit: 300, add: 190, edge: 120 })[evs[i].t] ?? 80, () => { this.editor.highlight(null); evalRes(res); if (res.path) { this.r.spawnWalker(res.path, 'truck', { speed: 3.6 }); } }); if (!stepMode) this.pb.play(); else this.pb.step(); };
    this.$('#b-run').onclick = () => run(false); this.$('#b-step').onclick = () => { if (!this.pb.n || this.pb.atEnd) run(true); else this.pb.step(); };
    this.$('#b-clear').onclick = () => { this.editor.load(this.mode === 'programmer' ? loadSolution(spec.solution, true) : []); this.pb.reset(); this.r.resetVis(); this.stage(raw, { keepCam: true }); };
    this.$('#b-hint').onclick = () => { if (this.mode === 'engineer' && this.run.failedRuns < 2 && !this.run.hintOffered) return this.say('Try running your program first. Hints unlock after two attempts in Engineer mode.', 'tip'); const h = spec.hints || []; const i = Math.min(this.run.hintIdx++, h.length - 1); this.run.hints++; this.say(`Hint ${i + 1}: ${h[i] || 'Compare your program with the algorithm description in the Discover step.'}`, 'tip'); };
    this.$('#b-bp').onclick = () => { if (confirm('Show the finished program? You will not earn the mastery star for this level.')) { this.run.revealed = true; this.editor.load(loadSolution(spec.solution, false)); this.say('This is one correct program. Run it and follow the highlighted blocks.', 'tip'); } };
    this.nav([back, ...(done ? [{ t: which === 'play' ? 'Take the challenge' : 'Reflect', fn: () => this.nextPhase() }] : [])]);
  }
  finishBlocks(which) {
    audio.win(); this.r.confetti(60); if (this.lv.final) { this.run.final.routed = true; this.finalNext(); return; } if (which === 'play') this.run.solved = true; else this.run.mastered = true;
    this.nav([{ t: 'Back', alt: true, fn: () => this.goPhase(which === 'play' ? 'predict' : 'play') }, { t: which === 'play' ? 'Take the challenge' : 'Reflect', fn: () => this.nextPhase() }]);
  }
  showEvents(evs, i, cfg, anim) {
    const V = this.r.vis, g = this.g; V.visited = new Set(); V.frontier = new Set(); V.current = null; V.edges = new Map(); V.labels = new Map(); V.order = new Map(); const parent = new Map(); let kind = null, fr = [], dst = new Map(), found = null, active = null;
    for (let k = 0; k <= i; k++) { const e = evs[k]; if (e.t === 'make') { kind = e.kind; fr = []; } if (e.frontier) fr = e.frontier; if (e.t === 'visit') { if (!V.visited.has(e.node)) { V.visited.add(e.node); V.order.set(e.node, V.visited.size); } } if (e.t === 'take') V.current = e.node; if (e.t === 'parent') parent.set(e.node, e.from); if (e.t === 'dist') dst.set(e.node, e.value); if (e.t === 'found') found = e.node; if (e.t === 'edge') active = [e.from, e.to]; if (e.t === 'loop') V.current = e.node; }
    fr.forEach(n => { if (!V.visited.has(n)) V.frontier.add(n); }); for (const n of V.visited) { const p = parent.get(n); if (p != null) { const ed = g.edgeBetween(p, n); if (ed) V.edges.set(ed.id, 'tree'); } } for (const [n, v] of dst) V.labels.set(n, v);
    if (found && this.res?.path && i >= evs.length - 1) for (let k = 0; k + 1 < this.res.path.length; k++) V.edges.set(g.edgeBetween(this.res.path[k], this.res.path[k + 1]).id, 'path');
    const ev = evs[i]; if (ev && active && ev.t === 'edge') { const ed = g.edgeBetween(active[0], active[1]); if (ed) V.edges.set(ed.id, 'active'); }
    this.editor.highlight(ev?.block); const dk = kind === 'queue' ? 'queue' : kind === 'stack' ? 'stack' : kind; this.renderDS(kind ? dk : null, fr, { steps: [] }, -1);
    if (ev?.t === 'error') this.say(ev.msg, 'bad'); if (anim && ev) { if (ev.t === 'take' && ev.from) { this.r.clearWalkers(); this.r.spawnWalker([ev.from, ev.node], 'pulse', { speed: 5 }); audio.tick(); } if (ev.t === 'loop') { audio.good(); this.r.burst(this.g.nodes.get(ev.node).x, this.g.nodes.get(ev.node).y, 1, [320, 90, 62], 24); } }
  }
  /* ---------- reflect ---------- */
  ph_reflect() {
    const lv = this.lv, c = this.$('#content'); const r = this.run; this.stage(lv.cfg, { keepCam: false }); this.r.home();
    const understand = r.predN ? r.predOK / r.predN >= .6 : true, solved = lv.final ? !!r.final.routed : r.solved, master = lv.final ? !!(r.final.routed && !r.revealed && r.final.mistakes <= 4) : (r.mastered && !r.revealed);
    const stars = lv.final ? [!!(r.final.diagnosed && r.final.chosenOK >= 4), solved, master] : [understand, solved && (this.mode === 'explorer' ? (r.playMistakes ?? 0) <= 3 : true), master && (this.mode === 'explorer' ? (r.chMistakes ?? 0) <= 3 : true)];
    store.record(lv.id, stars); this.updateProgress();
    const rf = lv.reflect; const box = document.createElement('div'); box.className = 'reflect'; box.innerHTML = `<div class="star-row" aria-label="${stars.filter(Boolean).length} of 3 stars">${stars.map((s, i) => `<span class="star ${s ? 'on' : ''}" style="--i:${i}">★</span>`).join('')}</div><div class="star-names"><span>Understood</span><span>Solved</span><span>Mastered</span></div><h3>Why it works</h3><p>${md(rf.why)}</p><ul class="takeaways">${rf.takeaways.map(t => `<li>${md(t)}</li>`).join('')}</ul>`; c.append(box);
    const goalLv = lv.cfg?.goal && lv.algo && ['bfs', 'dfs', 'dijkstra', 'astar'].includes(lv.algo); if (goalLv || lv.final) { const cfg = resolveCfg(this.g, lv.final ? { ...lv.cfg, blocked: [], showWeights: true } : lv.cfg); const rows = ['bfs', 'dfs', 'dijkstra', 'astar'].map(a => { const t = ALGOS[a](this.g, cfg); return `<tr class="${a === lv.algo ? 'me' : ''}"><th>${{ bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', astar: 'A*' }[a]}</th><td>${t.order.length}</td><td>${t.path ? t.path.length - 1 : '-'}</td><td>${t.path ? A.pathCost(this.g, t.path) : '-'}</td></tr>`; }).join(''); const cmp = document.createElement('div'); cmp.className = 'compare'; cmp.innerHTML = `<h3>Compare the algorithms</h3><p class="muted">Same trip, ${this.g.name(cfg.start)} to ${this.g.name(cfg.goal)}.</p><table><thead><tr><th></th><th>Places explored</th><th>Roads</th><th>Cost</th></tr></thead><tbody>${rows}</tbody></table>`; c.append(cmp); }
    audio.win(); setTimeout(() => this.r.confetti(80), 200); const all = allLevels(), i = all.findIndex(x => x.id === lv.id), nx = all[i + 1];
    const power = all.reduce((s, l) => s + store.starCount(l.id), 0); this.say(`CIVIC power: **${Math.round(power / (all.length * 3) * 100)}%**. ${lv.final ? 'The city is awake. Well done, engineer!' : 'Another part of the city lights up.'}`, 'good');
    this.nav([{ t: 'Replay', alt: true, fn: () => this.openLevel(lv.id) }, { t: nx ? 'Next mission' : 'Mission map', fn: () => nx ? this.openLevel(nx.id) : this.openMap() }, { t: 'Mission map', alt: true, fn: () => this.openMap() }]);
  }
  /* ---------- final challenge ---------- */
  async finalFlow() {
    const lv = this.lv, S = lv.stages, tok = this.token, c = this.$('#content'); const F = this.run.final; F.mistakes = 0; F.chosenOK = 0; const head = document.createElement('div'); head.className = 'final-head'; c.append(head);
    const setHead = n => { head.innerHTML = `<ol class="fstages">${['Diagnose', 'Reconnect', 'Route', 'Choose'].map((t, i) => `<li class="${i < n ? 'past' : i === n ? 'now' : ''}">${t}</li>`).join('')}</ol>`; };
    this.finalNext = () => { this.finalResolve?.(); };
    // 1 diagnose
    setHead(0); let cfg = this.stage({ ...lv.cfg, blocked: S.storm }); this.r.home(); this.say('A storm closed these roads (red barriers). Study the damage.', 'tip');
    const qs = [{ type: 'components' }, { type: 'reachable', a: 'PO', b: 'FS' }]; let ok = true;
    for (let k = 0; k < qs.length; k++) { const q = buildQuiz(this, qs[k], cfg); this.r.vis.selected = new Set(q.sel || []); const res = await this.simpleQuiz(q, tok); if (tok !== this.token) return; if (res.mistakes) { ok = false; F.mistakes += res.mistakes; } await sleep(900); }
    F.diagnosed = ok; this.r.vis.good = new Set(); const comps = A.components(this.g, cfg);
    // 2 reconnect
    setHead(1); this.$('#q').innerHTML = ''; const base = { start: lv.cfg.start, blocked: new Set(S.storm), twoWay: true }; const open = new Set([...this.g.edges.keys()].filter(x => !base.blocked.has(x))); const tr = A.kruskal(this.g, base, { includeBlocked: true, preJoined: open });
    this.$('#content').append(Object.assign(document.createElement('p'), { className: 'lead', innerHTML: 'Repair the cheapest set of roads that reconnects every group (Kruskal). Each closed road is considered from cheapest to most expensive.' })); const V = this.r.vis, chosen = [];
    for (let i = 0; i < tr.steps.length; i++) { const s = tr.steps[i]; const r = await askStep(this, { ...tr, steps: tr.steps }, i); if (tok !== this.token) return; F.mistakes += r.mistakes; if (s.accept) { V.blocked.delete(s.edge); V.edges.set(s.edge, 'tree'); chosen.push(s.edge); this.r.burst(this.g.nodes.get(this.g.edges.get(s.edge).from).x, this.g.nodes.get(this.g.edges.get(s.edge).from).y, 1, [140, 90, 58], 18); } else V.edges.set(s.edge, 'rejected'); await sleep(500); }
    this.say(`Reconnected! You repaired **${chosen.length}** roads for a total cost of **${tr.total}**.`, 'good'); audio.win(); await sleep(1400); if (tok !== this.token) return;
    // 3 route
    setHead(2); const remaining = S.storm.filter(x => !chosen.includes(x)); const raw = { ...S.route, blocked: remaining, showWeights: true }; cfg = this.stage(raw, { weights: true }); this.r.vis.edges = new Map(); this.$('#q').innerHTML = ''; this.r.vis.start = cfg.start; this.r.vis.goal = cfg.goal;
    this.$('#content').append(Object.assign(document.createElement('p'), { className: 'lead', innerHTML: this.fillT(S.routeText, cfg) })); await sleep(0);
    if (this.mode === 'explorer') { const res = await routeTask(this, cfg, 'cheapest'); if (tok !== this.token) return; F.mistakes += res.mistakes; F.routed = true; }
    else { await new Promise(resolve => { this.finalResolve = resolve; this.blocksMode('play', raw, cfg, { t: 'Back', alt: true, fn: () => this.goPhase('discover') }); }); this.finalResolve = null; if (tok !== this.token) return; this.cleanupDockOnly(); }
    audio.win(); await sleep(900); if (tok !== this.token) return;
    // 4 choose
    setHead(3); this.stage(lv.cfg, { keepCam: false }); this.r.home(); this.$('#q').innerHTML = ''; const OPT = { bfs: 'BFS', dfs: 'DFS', dijkstra: 'Dijkstra', astar: 'A*', mst: 'Minimum spanning tree' };
    for (let k = 0; k < S.scenarios.length; k++) { const sc = S.scenarios[k]; let first = true; const okSet = sc.answer === 'search' ? ['bfs', 'dfs'] : [sc.answer];
      this.$('#q').innerHTML = `<div class="scenario"><p class="q-text"><strong>Problem ${k + 1} of ${S.scenarios.length}.</strong> ${md(sc.text)}</p><div class="q-btns opts"></div></div>`; this.say('Which algorithm fits best?', 'tip');
      await new Promise(resolve => { Object.entries(OPT).forEach(([id, t]) => { const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = t; b.onclick = () => { if (okSet.includes(id)) { audio.good(); resolve(); } else { first = false; F.mistakes++; audio.bad(); b.disabled = true; this.say('Not the best fit. Think about what the problem asks for.', 'bad'); } }; this.$('#q .opts').append(b); }); });
      if (tok !== this.token) return; const reasons = [{ t: sc.reason, ok: true }, ...sc.wrong.map(t => ({ t, ok: false }))].sort((a, b) => (a.t.length * 7 % 5) - (b.t.length * 7 % 5)); this.$('#q .q-text').insertAdjacentHTML('afterend', '<p class="q-text">Why does it fit?</p>'); this.$('#q .opts').innerHTML = '';
      await new Promise(resolve => { reasons.forEach(rs => { const b = document.createElement('button'); b.className = 'btn alt wide'; b.textContent = rs.t; b.onclick = () => { if (rs.ok) { audio.good(); this.say('Exactly!', 'good'); resolve(); } else { first = false; F.mistakes++; audio.bad(); b.disabled = true; this.say('That is not why. Look at what the algorithm actually does.', 'bad'); } }; this.$('#q .opts').append(b); }); });
      if (first) F.chosenOK++; await sleep(500); if (tok !== this.token) return; }
    this.$('#q').innerHTML = ''; this.r.confetti(200); audio.win(); this.say('**CIVIC is back online!** Every district is lit.', 'good'); setHead(4); this.nav([{ t: 'See the results', fn: () => this.goPhase('reflect') }]);
  }
  cleanupDockOnly() { this.$('#dock').hidden = true; document.body.classList.remove('has-dock'); this.showBar(false); }
}
