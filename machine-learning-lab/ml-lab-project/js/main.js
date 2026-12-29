import { $, $$, esc, toast, dialog, speak } from './ui/dom.js';
import { fern, dotBot } from './ui/art.js';
import { demoFor } from './ui/demo.js';
import * as motion from './ui/motion.js';
import { coachStep } from './ui/coach.js';
import { loadStore, save, profile, profileNames, useProfile, openProfile, deleteProfile, storageWorks } from './core/store.js';
import { loadDataset } from './core/data.js';
import { newProgress, defaultPrep, partsFor, experiment, signature, resolved } from './core/mission.js';
import { trainingRows, problemWith } from './core/experiment.js';
import { findMission, missionsFor, PRACTICE } from './content/missions.js';
import { LEVELS } from './content/levels.js';
import { DISCOVERIES } from './content/discoveries.js';
import { drawMap, walkTo, step, nearRoom, ROOMS } from './world/map.js';
import board from './stations/board.js';
import discovery from './stations/discovery.js';
import workshop from './stations/workshop.js';
import training from './stations/training.js';
import testing from './stations/testing.js';
import investigate from './stations/investigate.js';
import cluster from './stations/cluster.js';
import report from './stations/report.js';
import notebook from './stations/notebook.js';

const STATIONS = Object.fromEntries([board, discovery, workshop, training, testing, investigate, cluster, report, notebook].map((s) => [s.id, s]));
const app = { station: null, missionId: null, data: null, ui: {}, resultCache: null, landing: null, leaving: false };

const mission = () => {
  if (!app.missionId) return null;
  const m = findMission(app.missionId);
  // The practice tour borrows the child's own style of workshop.
  return m.id === 'practice' && profile().level !== 'junior' ? { ...m, faults: { mislabel: 1 } } : m;
};
const level = () => (app.missionId === 'practice' && profile().level !== 'junior' ? 'researcher' : profile().level);
const progress = () => (app.missionId ? (profile().missions[app.missionId] ||= newProgress()) : null);
const touring = () => app.missionId === 'practice' && !profile().tourDone;

function ensurePrep() {
  const p = progress();
  if (p && !p.prep && app.data) p.prep = defaultPrep(mission(), level(), partsFor(mission(), app.data.rows));
}

const ctx = {
  get profile() { return profile(); },
  get mission() { return mission(); },
  get data() { return app.data; },
  get progress() { return progress(); },
  get level() { return level(); },
  get station() { return app.station; },
  get next() { return nextRoom(); },
  get ui() { return (app.ui[`${app.missionId}|${app.station}`] ||= {}); },
  get actions() { return STATIONS[app.station].actions; },
  parts: () => partsFor(mission(), app.data.rows, progress().prep),
  result() {
    const p = progress();
    if (!p.prep || p.trainedSig !== signature(p.prep)) return null;
    const key = `${app.missionId}|${level()}|${p.trainedSig}`;
    if (app.resultCache?.key !== key) app.resultCache = { key, value: experiment(mission(), app.data, p.prep) };
    return app.resultCache.value;
  },
  save,
  update() { save(); renderStation(); renderHud(); renderCoach(); },
  refreshFooter() {
    const holder = document.createElement('div');
    holder.innerHTML = STATIONS[app.station].render(ctx);
    const fresh = $('.next', holder), old = $('#station-body .next');
    if (fresh && old) old.replaceWith(fresh);
    renderCoach();
  },
  go: (id) => go(id),
  setMission: (id) => setMission(id),
  award(ids) {
    const fresh = ids.filter((i) => DISCOVERIES[i] && !profile().discoveries.includes(i));
    if (!fresh.length) return;
    profile().discoveries.push(...fresh);
    save();
    const [e, title] = DISCOVERIES[fresh[fresh.length - 1]];
    toast(`${e} New discovery: ${title}${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ''}`);
  },
};

async function setMission(id) {
  const m = findMission(id);
  try {
    app.data = id === 'practice' ? PRACTICE.data : await loadDataset(m.dataset);
  } catch (error) {
    return dialog(`<h3>The data could not be loaded</h3><p>${esc(error.message)}</p><p>Open the game through a web server (not as a file) and try again.</p>`, [{ label: 'OK' }]);
  }
  app.missionId = id;
  app.resultCache = null;
  profile().lastMission = id;
  ensurePrep();
  save();
  if (app.station) { renderStation(); renderCoach(); }
  renderHud();
}

function ready() {
  const p = progress();
  if (!p?.prep || !p.discovered) return false;
  const parts = ctx.parts(), m = mission();
  const feats = app.data.spec.columns.filter((c) => p.prep.features.includes(c.name));
  if (level() === 'junior' && parts.box.some((r) => !p.prep.include.includes(r.id))) return false;
  return !problemWith(trainingRows(parts, resolved(p.prep, parts), feats).rows, p.prep.features) && !!m;
}

function open(id) {
  const p = progress();
  if (id === 'board' || id === 'notebook') return true;
  if (id === 'cluster') return profile().level !== 'junior' && !touring() && (profile().unlockAll || missionsFor(profile().level).some((m) => profile().missions[m.id]?.done));
  if (!p) return false;
  if (id === 'discovery') return p.briefed;
  if (id === 'workshop') return p.discovered;
  if (id === 'training') return ready();
  if (id === 'testing') return !!ctx.result() && !ctx.result().problem;
  if (id === 'investigate') return p.runs.length > 0;
  if (id === 'report') return p.runs.length > 0;
  return false;
}

/** The room the story is pointing at. */
function nextRoom() {
  // Where the child has just been sent wins, so footprints and buttons always agree.
  if (app.want && open(app.want)) return app.want;
  const p = progress();
  if (!p || !p.briefed) return 'board';
  if (p.done) return app.missionId === 'practice' ? 'notebook' : 'board';
  if (!p.discovered) return 'discovery';
  const trained = p.prep && p.trainedSig === signature(p.prep);
  if (!trained) return 'workshop';
  if (p.testedSig !== p.trainedSig) return 'testing';
  return 'investigate';
}

function lockedMessage(id) {
  if (id === 'cluster') return profile().level === 'junior' ? 'The Cluster Garden opens for older researchers.' : 'Finish your first mission to open the Cluster Garden.';
  return 'Not open yet. Follow the glowing footprints.';
}

function go(id) {
  if (touring() && app.station && id !== app.station) {
    // Tutorial: the child walks there themselves.
    app.want = id;
    return showMap();
  }
  app.want = id;
  if (id === 'report') return enter(id);
  if (app.station) showMap(false);
  walkTo(id, enter);
}

async function enter(id) {
  if (!open(id)) return toast(lockedMessage(id));
  const station = STATIONS[id];
  app.station = id;
  app.want = null;
  if (id !== 'board' && id !== 'notebook' && id !== 'cluster') ensurePrep();
  const panel = $('#station');
  const room = $('#map').hidden ? null : $(`#map [data-room="${id}"]`);
  motion.stop(panel);
  panel.hidden = false;
  if (station.enter) await station.enter(ctx);
  renderStation(true);
  motion.originAt(panel, room);
  const opening = motion.openPanel(panel);
  // The map stays underneath until the room has covered it.
  const hideMap = () => { if (app.station) $('#map').hidden = true; };
  if (opening) opening.finished.then(hideMap, () => {}); else hideMap();
  renderHud();
  renderCoach();
  $('#station-title').focus();
  const demo = station.demoId ? station.demoId(ctx) : station.demo;
  if (demo && !profile().seen[demo] && !touring()) { profile().seen[demo] = 1; save(); demoFor(demo); }
}

function renderStation(top = false) {
  if (!app.station) return;
  const station = STATIONS[app.station];
  const body = $('#station-body');
  const y = body.scrollTop;
  const a = document.activeElement?.closest?.('#station-body [data-act]');
  const focus = a ? `[data-act="${a.dataset.act}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}` : null;
  $('#station-title').textContent = station.title;
  const before = top ? null : motion.positions(body, '.spec[data-id]');
  body.innerHTML = station.render(ctx);
  station.after?.(ctx);
  body.scrollTop = top ? 0 : y;
  if (before) motion.glide(body, '.spec[data-id]', before);
  if (focus && !top) $(focus, body)?.focus({ preventScroll: true });
}

function showMap(focus = true) {
  app.station = null;
  const panel = $('#station');
  $('#map').hidden = false;
  renderMap();
  if (!panel.hidden) {
    motion.originAt(panel, null);
    motion.closePanel(panel, () => { if (!app.station) panel.hidden = true; });
  }
  renderHud();
  renderCoach();
  if (focus) $(`[data-room="${nextRoom()}"]`)?.focus();
}

function renderMap() {
  const p = profile();
  drawMap($('#map'), {
    open,
    next: nextRoom(),
    blooms: missionsFor(p.level).filter((m) => p.missions[m.id]?.done).length * 2,
    onEnter: enter,
  });
}

function renderHud() {
  const p = profile();
  if (!p) return;
  const list = missionsFor(p.level);
  const done = list.filter((m) => p.missions[m.id]?.done).length;
  const m = mission();
  const pr = progress();
  const steps = pr ? [['Explore', pr.discovered], ['Prepare', !!pr.trainedSig], ['Train', !!pr.trainedSig], ['Test', pr.runs.length > 0], ['Investigate', pr.cases.length > 0], ['Improve', pr.runs.length > 1], ['Submit', pr.done]] : [];
  $('#objective').innerHTML = m ? `<strong>${m.icon} ${esc(m.title)}</strong><ol class="loop">${steps.map(([t, ok]) => `<li class="${ok ? 'done' : ''}">${t}</li>`).join('')}</ol>` : '<strong>Choose a mission at the Mission Board</strong>';
  $('#who').textContent = `${LEVELS[p.level].emoji} ${p.name} · ${done}/${list.length} missions`;
}

function renderCoach() {
  $$('.coach-target').forEach((e) => e.classList.remove('coach-target'));
  const box = $('#coach');
  const s = touring() ? coachStep(ctx) : null;
  box.hidden = !s;
  document.body.classList.toggle('coaching', !!s);
  if (!s) return;
  // Slide in only when there is something new to say.
  if (box.dataset.text !== s.text) motion.fadeIn(box, 250, 10);
  box.dataset.text = s.text;
  box.innerHTML = `${fern(54)}<div><p>${esc(s.text)}</p><button class="link" data-coach="say">🔊 Read</button> <button class="link" data-coach="demo">Show me</button> ${s.finish ? '<button class="btn" data-coach="finish">Start real missions</button>' : '<button class="link" data-coach="skip">Skip tour</button>'}</div>`;
  box.onclick = (e) => {
    const b = e.target.closest('[data-coach]');
    if (!b) return;
    if (b.dataset.coach === 'say') speak(s.text);
    else if (b.dataset.coach === 'demo') demoFor({ discovery: 'discovery', workshop: level() === 'junior' ? 'sorting' : 'labels', training: 'training', testing: 'testing', investigate: 'investigation' }[app.station] || 'walk');
    else endTour();
  };
  if (s.sel) placeCoach(box, $(s.sel));
}

/** Highlights the target, brings it into view and keeps the bubble off it. */
function placeCoach(box, target) {
  box.classList.remove('left', 'high');
  if (!target) return;
  target.classList.add('coach-target');
  target.scrollIntoView?.({ block: 'nearest' });
  const hits = () => {
    const a = box.getBoundingClientRect(), b = target.getBoundingClientRect();
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  };
  for (const spot of [['left'], ['high'], ['left', 'high']]) {
    if (!hits()) return;
    box.classList.remove('left', 'high');
    box.classList.add(...spot);
  }
}

async function endTour() {
  profile().tourDone = true;
  app.missionId = null;
  app.data = null;
  save();
  showMap();
  await setMission(missionsFor(profile().level)[0].id);
  renderMap();
}

async function startTour() {
  profile().tourDone = false;
  delete profile().missions.practice;
  Object.keys(app.ui).filter((k) => k.startsWith('practice|')).forEach((k) => delete app.ui[k]);
  await setMission('practice');
  showMap();
}

async function begin() {
  const p = profile();
  document.body.dataset.level = p.level;
  app.landing?.stop();
  $('#title').hidden = true;
  $('#game').hidden = false;
  $('#station').hidden = true;
  $('#map').hidden = false;
  motion.fadeIn($('#game'), 320);
  app.ui = {};
  app.want = null;
  app.station = null;
  app.missionId = null;
  if (new URLSearchParams(location.search).get('unlock') === 'all') p.unlockAll = true;
  if (!p.tourDone) {
    await setMission('practice');
    showMap();
    dialog(`${fern(96)}${dotBot('ok', 96)}<h3>Welcome to the Glasshouse Institute</h3><p>I’m Dr Fern, and this is Dot. Dot can learn from examples, but knows nothing yet. Your first job: teach Dot to recognise things.</p>`, [
      { label: '🚶 Take the walking tour', run: () => renderCoach() },
      { label: 'Skip the tour', quiet: true, run: endTour },
    ]);
  } else {
    const last = p.lastMission && p.lastMission !== 'practice' ? p.lastMission : missionsFor(p.level).find((m) => !p.missions[m.id]?.done)?.id || missionsFor(p.level)[0].id;
    await setMission(last);
    showMap();
  }
}

function renderTitle() {
  app.station = null;
  $('#game').hidden = true;
  $('#title').hidden = false;
  delete document.body.dataset.level;
  app.landing?.start();
  const names = profileNames();
  $('#levels').innerHTML = Object.values(LEVELS).map((l) => `<button class="level-card" data-level="${l.id}" type="submit" value="${l.id}"><span>${l.emoji}</span><strong>${l.name}</strong><em>${l.years}</em><p>${l.blurb}</p></button>`).join('');
  $('#returning').innerHTML = names.length ? `<h3>Carry on researching</h3>${names.map((n) => `<span class="saved"><button class="chip" data-open="${esc(n)}">${esc(n)}</button><button class="chip x" data-delete="${esc(n)}" aria-label="Delete ${esc(n)}">✕</button></span>`).join('')}` : '';
  if (!storageWorks()) toast('This browser is blocking storage, so progress will not be kept after closing.');
}

// One fly-through at a time, then in.
async function stepInside(openChosenProfile) {
  if (app.leaving) return;
  app.leaving = true;
  const hero = $('.hero');
  if (app.landing) {
    motion.closePanel(hero, () => {});
    await app.landing.dive();
  }
  openChosenProfile();
  await begin();
  motion.stop(hero);
  app.leaving = false;
}

/** The 3D scene is a bonus: the page works without it. */
async function startLanding() {
  try {
    const { createLanding } = await import('./world/landing.js');
    app.landing = createLanding($('#dome'));
    if (!$('#title').hidden) app.landing.start();
    $('#levels').addEventListener('pointerover', () => app.landing.hop());
  } catch (error) {
    console.warn('3D landing scene unavailable:', error.message);
    $('#dome').hidden = true;
  }
}

function wire() {
  $('#start-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const lv = e.submitter?.value;
    if (!lv) return;
    stepInside(() => useProfile($('#name').value.trim().slice(0, 24) || 'Researcher', lv));
  });
  $('#returning').addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-delete]');
    if (o) stepInside(() => openProfile(o.dataset.open));
    if (d) dialog(`<h3>Delete “${esc(d.dataset.delete)}”?</h3><p>All of this researcher’s progress and reports on this computer will be removed.</p>`, [{ label: 'Keep', quiet: true }, { label: 'Delete', run: () => { deleteProfile(d.dataset.delete); renderTitle(); } }]);
  });
  const body = $('#station-body');
  const act = (name, el) => STATIONS[app.station]?.actions[name]?.call(STATIONS[app.station].actions, ctx, el);
  body.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) act(el.dataset.act, el); });
  body.addEventListener('keydown', (e) => { const el = e.target.closest('g[data-act]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(el.dataset.act, el); } });
  body.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el) act(el.dataset.change, el); });
  body.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (el) act(el.dataset.input, el); });
  body.addEventListener('dragstart', (e) => { const el = e.target.closest?.('[draggable="true"]'); if (el) e.dataTransfer.setData('text/plain', el.dataset.id); });
  body.addEventListener('dragover', (e) => { if (e.target.closest('[data-drop]')) e.preventDefault(); });
  body.addEventListener('drop', (e) => {
    const zone = e.target.closest('[data-drop]');
    const id = e.dataTransfer.getData('text/plain');
    if (!zone || !id) return;
    e.preventDefault();
    if (zone.dataset.drop) ctx.actions.sort(ctx, id, zone.dataset.drop);
    else ctx.actions.unsort(ctx, { dataset: { id } });
  });
  $('#close-station').addEventListener('click', () => showMap());
  $('#btn-home').addEventListener('click', () => { document.body.classList.remove('coaching'); $('#coach').hidden = true; renderTitle(); });
  $('#btn-board').addEventListener('click', () => (touring() ? toast('Finish or skip the tour first.') : go('board')));
  $('#btn-book').addEventListener('click', () => (touring() ? toast('Your notebook opens at the end of the tour.') : go('notebook')));
  $('#btn-help').addEventListener('click', () => dialog('<h3>Need a hand?</h3><p>Follow the glowing footprints. Every room has a “Show me” button.</p>', [
    { label: 'Show me how to move', run: () => demoFor('walk') },
    { label: 'Take the walking tour again', quiet: true, run: startTour },
    { label: 'Close', quiet: true },
  ]));
  $('#station-demo').addEventListener('click', () => {
    const s = STATIONS[app.station];
    demoFor((s.demoId ? s.demoId(ctx) : s.demo) || 'walk');
  });
  document.addEventListener('keydown', (e) => {
    if ($('#game').hidden || $('#dialog').open) return;
    if (app.station) { if (e.key === 'Escape') showMap(); return; }
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[e.key];
    if (move) {
      e.preventDefault();
      const near = step(...move);
      $('#map-hint').textContent = near ? `Press Enter to go into the ${near === 'board' ? 'Mission Board' : ROOMS.find((r) => r.id === near).name}.` : 'Walk to a door.';
    } else if (e.key === 'Enter' && !e.target.closest?.('button, [data-room]')) {
      const near = nearRoom();
      if (near) enter(near);
    }
  });
}

loadStore();
wire();
renderTitle();
startLanding();
