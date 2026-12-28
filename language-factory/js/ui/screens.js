// Screens: title, map, chapter, level, settings and the completion dialog.
import { mascotSay } from './mascot.js';
import { runLevel, kindForLevel, esc } from './levelRunner.js';
import { sfx, setSoundEnabled } from './sfx.js';

const stars = (n, of = 3) => '★'.repeat(n) + '☆'.repeat(of - n);

export function createScreens(app) {
  const screen = document.getElementById('screen');
  const hud = document.getElementById('hud');
  const toasts = document.getElementById('toasts');
  let disposeLevel = null;
  const campaignId = app.campaignId;

  function clear() {
    if (disposeLevel) { disposeLevel(); disposeLevel = null; }
    screen.innerHTML = '';
    screen.scrollTop = 0;
    screen.classList.remove('is-level-screen');
    screen.removeAttribute('tabindex');
    screen.removeAttribute('role');
    screen.removeAttribute('aria-label');
    document.getElementById('tooltip').style.display = 'none';
  }
  function toast(text, cls = '') {
    const t = document.createElement('div'); t.className = `toast ${cls}`; t.textContent = text; toasts.appendChild(t);
    setTimeout(() => t.remove(), 4200);
  }

  /* ---------------------------------------------------------- HUD */
  function renderHud() {
    const d = app.depth;
    hud.innerHTML = `
      <button class="logo" type="button" id="hud-home" aria-label="Go to the factory map"><span class="cog">⚙️</span><span class="word">The Language Factory</span></button>
      <span class="spacer"></span>
      <span class="pill" title="Stars earned">⭐ <span id="hud-stars">${app.save.totalStars()}</span></span>
      <div class="depth-switch" role="group" aria-label="How much detail do you want to see?">
        <button type="button" data-depth="discover" aria-pressed="${d === 'discover'}" title="Discover: play with the machines"><span>🔭</span><span class="lbl">Discover</span></button>
        <button type="button" data-depth="engineer" aria-pressed="${d === 'engineer'}" title="Engineer: change settings and build"><span>🔧</span><span class="lbl">Engineer</span></button>
        <button type="button" data-depth="inspect" aria-pressed="${d === 'inspect'}" title="Inspect: see the real numbers"><span>🔬</span><span class="lbl">Inspect</span></button>
      </div>
      <button class="btn icon small" type="button" id="hud-settings" aria-label="Settings" title="Settings">⚙️</button>`;
    hud.querySelector('#hud-home').onclick = () => { sfx.click(); app.nav('#map'); };
    hud.querySelector('#hud-settings').onclick = () => { sfx.click(); openSettings(); };
    hud.querySelectorAll('[data-depth]').forEach((b) => { b.onclick = () => { sfx.click(); app.setDepth(b.dataset.depth); }; });
  }

  /* ---------------------------------------------------------- Title */
  function renderTitle() {
    clear(); app.world && (app.world.resetView(), 0);
    const first = !app.save.state.campaigns[campaignId] || Object.keys(app.save.state.campaigns[campaignId].completed).length === 0;
    const el = document.createElement('div'); el.className = 'screen-center';
    el.innerHTML = `<div class="card title-card fade-in">
      <div id="title-mascot"></div>
      <h1>The Language Factory</h1>
      <p class="tag">${esc(app.campaign.tagline)}</p>
      <label for="pname" class="sr-only">Your name</label>
      <input id="pname" type="text" maxlength="20" placeholder="Your engineer name" value="${first ? '' : esc(app.save.state.player.name)}" autocomplete="off">
      <div class="row">
        <button class="btn primary" id="play" type="button">${first ? '▶ Start building' : '▶ Continue'}</button>
        <button class="btn" id="how" type="button">❓ How to play</button>
      </div>
      <p style="margin-top:14px;font-size:.9rem;color:var(--ink-soft)">${esc(app.campaign.title)} · 10 chapters · works offline once loaded</p>
      <div data-turing-slot></div>
    </div>`;
    screen.appendChild(el);
    const m = mascotSay(first ? "Hello, engineer! I'm <b>Bolt</b>. This factory can turn words into meaning, but its machines are broken. Will you help me fix them?" : `Welcome back, <b>${esc(app.save.state.player.name)}</b>! The machines missed you.`, { mood: 'cheer', colour: '#ff9f1c' });
    el.querySelector('#title-mascot').appendChild(m);
    el.querySelector('#play').onclick = () => { sfx.click(); const n = el.querySelector('#pname').value.trim(); if (n) app.save.setPlayerName(n); app.nav('#map'); };
    el.querySelector('#how').onclick = () => { sfx.click(); openHow(); };
    el.querySelector('#pname').addEventListener('keydown', (e) => { if (e.key === 'Enter') el.querySelector('#play').click(); });
  }

  function openHow() {
    modal(`<h2>How to play</h2>
      <div style="text-align:left">
        <p>🏭 <b>The factory</b> shows every machine. Drag to look around, scroll or pinch to zoom, and tap a machine to visit it.</p>
        <p>🛠️ Each machine has <b>10 levels</b>. Finish <b>any 3</b> to open the next machine.</p>
        <p>🔭🔧🔬 Use the <b>Discover / Engineer / Inspect</b> buttons to see more detail whenever you are ready.</p>
        <p>💡 Stuck? Press <b>Hint</b>. Mistakes are fine. Engineers learn by trying things.</p>
      </div><button class="btn primary" data-close type="button">Got it!</button>`);
  }

  /* ---------------------------------------------------------- Map */
  function chapterStatuses() {
    const map = {};
    app.chapters.forEach((c) => { map[c.id] = app.progression.chapterStatus(campaignId, c.id); });
    return map;
  }
  function renderMap() {
    clear();
    app.world && app.world.resetView();
    const st = chapterStatuses();
    const hint = document.createElement('div'); hint.className = 'map-hint';
    hint.textContent = 'Tap a machine, or pick one below. Drag to look around.'; screen.appendChild(hint);
    const rib = document.createElement('nav'); rib.id = 'ribbon'; rib.setAttribute('aria-label', 'Chapters');
    app.chapters.forEach((c) => {
      const s = st[c.id];
      const b = document.createElement('button'); b.type = 'button'; b.className = `chip ${s.unlocked ? '' : 'locked'}`; b.style.setProperty('--chapter', c.colour);
      b.setAttribute('aria-label', `Chapter ${c.number}: ${c.title}. ${s.unlocked ? `${s.done} of ${s.total} levels done` : 'Locked'}`);
      b.innerHTML = `<span class="n">${c.icon} Chapter ${c.number}${c.department === 'decoder' ? ' · Decoder' : c.department === 'encoder' ? ' · Encoder' : ' · Both'}</span><span class="t">${esc(c.title)}</span>${s.unlocked ? `<span class="bar"><i style="width:${(s.done / s.total) * 100}%"></i></span>` : '<span class="lock">🔒</span>'}`;
      b.onclick = () => { sfx.click(); app.nav(`#chapter/${c.id}`); };
      rib.appendChild(b);
    });
    screen.appendChild(rib);
  }

  /* ---------------------------------------------------------- Chapter */
  function renderChapter(chId) {
    clear();
    const ch = app.registry.getChapter(chId);
    if (!ch) return app.nav('#map');
    const st = app.progression.chapterStatus(campaignId, chId);
    if (!st.unlocked) {
      toast(`Finish ${st.needed} levels in the chapter before to open this one.`);
      return app.nav('#map');
    }
    app.world && app.world.focusChapter(chId, { zoom: 1.0, screenUp: 0.3 });
    const el = document.createElement('div'); el.className = 'chapter-viewport';
    const idx = app.chapters.findIndex((c) => c.id === chId);
    const next = app.chapters[idx + 1];
    const tiles = ch.levelIds.map((lid, i) => {
      const n = i + 1, kind = kindForLevel(n), rec = app.save.levelRecord(campaignId, chId, lid), exists = app.registry.hasLevel(chId, lid);
      return `<button class="level-tile ${rec ? 'done' : ''} ${exists ? '' : 'soon'}" type="button" data-lid="${lid}" ${exists ? '' : 'aria-disabled="true"'} aria-label="Level ${n}: ${esc(ch.levelTitles[i])}. ${exists ? (rec ? `Done with ${rec.stars} stars` : 'Not done yet') : 'Coming soon'}">
        <span class="num">${n}</span><span class="name">${esc(ch.levelTitles[i])}</span><span class="kind">${kind.icon} ${kind.label}</span>
        <span class="stars" aria-hidden="true">${exists ? (rec ? stars(rec.stars) : '☆☆☆') : '🚧 being built'}</span></button>`;
    }).join('');
    el.innerHTML = `<section class="card chapter-card fade-in" style="--chapter:${ch.colour}">
      <div class="chapter-head"><div class="big-icon" aria-hidden="true">${ch.icon}</div>
        <div style="flex:1"><h2 style="margin:0">Chapter ${ch.number}: ${esc(ch.title)}</h2><div class="sub">${esc(ch.subtitle)}</div></div>
        <button class="btn small" id="ch-map" type="button">🗺️ Factory map</button></div>
      <div id="ch-mascot"></div>
      <div class="progress-note">${st.done >= st.needed ? (next ? `✅ You have opened <b>${esc(next.title)}</b>! Keep going here, or go and visit it.` : '✅ Chapter complete path done!') : `Finish <b>${st.needed - st.done}</b> more level${st.needed - st.done === 1 ? '' : 's'} (any!) to open ${next ? `<b>${esc(next.title)}</b>` : 'the next chapter'}.`} <span style="float:right">${st.done}/${st.total} done</span></div>
      <div class="level-grid" role="list">${tiles}</div>
    </section>`;
    screen.appendChild(el);
    el.querySelector('#ch-mascot').appendChild(mascotSay(`<b>${esc(ch.concept)}.</b> ${esc(ch.kidSummary)}`, { colour: ch.colour }));
    el.querySelector('#ch-map').onclick = () => { sfx.click(); app.nav('#map'); };
    el.querySelectorAll('.level-tile').forEach((b) => {
      b.onclick = () => {
        if (b.classList.contains('soon')) { sfx.bad(); toast('The engineers are still building this level!'); return; }
        sfx.click(); app.nav(`#level/${chId}/${b.dataset.lid}`);
      };
    });
  }

  /* ---------------------------------------------------------- Level */
  async function renderLevel(chId, lvId) {
    clear();
    const ch = app.registry.getChapter(chId);
    if (!ch || !app.progression.isLevelPlayable(campaignId, chId, lvId)) { toast('That level is still locked.'); return app.nav('#map'); }
    const n = ch.levelIds.indexOf(lvId) + 1;
    app.world && app.world.focusChapter(chId, { zoom: 1.0, screenUp: 0.27 });
    screen.classList.add('is-level-screen');
    screen.tabIndex = 0;
    screen.setAttribute('role', 'region');
    screen.setAttribute('aria-label', 'Level exercise. Scroll to see all instructions and activities.');
    const wrap = document.createElement('div'); wrap.className = 'level-viewport';
    wrap.setAttribute('aria-label', 'Level workspace');
    const host = document.createElement('div'); host.className = 'level-host'; wrap.appendChild(host); screen.appendChild(wrap);
    host.innerHTML = '<div class="card" style="margin:auto">Loading the machine…</div>';
    const { level, error } = await app.registry.loadLevel(chId, lvId);
    if (!level) {
      host.innerHTML = `<div class="card" style="margin:auto;text-align:center"><div id="m"></div><p>${esc(error)}</p><button class="btn primary" id="b" type="button">Back to the chapter</button></div>`;
      host.querySelector('#m').appendChild(mascotSay('Oh no, this part is missing!', { mood: 'oops', colour: ch.colour }));
      host.querySelector('#b').onclick = () => app.nav(`#chapter/${chId}`); return;
    }
    host.innerHTML = '';
    const inner = document.createElement('div'); inner.className = 'level-root'; host.appendChild(inner);
    disposeLevel = runLevel({
      root: inner, level, chapter: ch, levelNumber: n, app,
      onExit: () => app.nav(`#chapter/${chId}`),
      onComplete: ({ stars: s, message }) => {
        const unlocked = app.progression.completeLevel(campaignId, chId, lvId, s);
        app.refreshWorld(); renderHud();
        app.world && app.world.celebrate(chId);
        showComplete({ ch, n, lvId, stars: s, message, unlockedChapterId: unlocked });
      },
    });
  }

  function showComplete({ ch, n, lvId, stars: s, message, unlockedChapterId }) {
    const nextLv = ch.levelIds.find((id, i) => i + 1 > n && app.registry.hasLevel(ch.id, id) && !app.save.isLevelComplete(campaignId, ch.id, id)) || ch.levelIds.find((id) => id !== lvId && app.registry.hasLevel(ch.id, id) && !app.save.isLevelComplete(campaignId, ch.id, id));
    const unlockedCh = unlockedChapterId ? app.registry.getChapter(unlockedChapterId) : null;
    if (unlockedCh) { sfx.unlock(); toast(`🎉 ${unlockedCh.title} is now open!`, 'unlock'); }
    const m = modal(`<div class="big-stars" aria-label="${s} out of 3 stars">${'★'.repeat(s)}<span class="off">${'★'.repeat(3 - s)}</span></div>
      <h2>Machine repaired!</h2><p>${message}</p>
      <div class="reward">💡 A new lamp lights up on the ${esc(ch.title)} machine.${unlockedCh ? `<br>🔓 <b>${esc(unlockedCh.title)}</b> is unlocked!` : ''}</div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        ${nextLv ? '<button class="btn primary" data-next type="button">Next level ▶</button>' : ''}
        <button class="btn" data-chapter type="button">All levels</button>
        ${unlockedCh ? '<button class="btn good" data-visit type="button">Visit new machine</button>' : ''}
      </div>`, { dismissible: false });
    const on = (sel, fn) => { const b = m.querySelector(sel); if (b) b.onclick = () => { sfx.click(); m.remove(); fn(); }; };
    on('[data-next]', () => app.nav(`#level/${ch.id}/${nextLv}`));
    on('[data-chapter]', () => app.nav(`#chapter/${ch.id}`));
    on('[data-visit]', () => app.nav(`#chapter/${unlockedChapterId}`));
  }

  /* ---------------------------------------------------------- Settings & modal */
  function modal(html, { dismissible = true } = {}) {
    const back = document.createElement('div'); back.className = 'modal-back'; back.setAttribute('role', 'dialog'); back.setAttribute('aria-modal', 'true');
    back.innerHTML = `<div class="card fade-in">${html}</div>`;
    document.body.appendChild(back);
    back.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => { sfx.click(); back.remove(); }; });
    if (dismissible) back.addEventListener('pointerdown', (e) => { if (e.target === back) back.remove(); });
    const first = back.querySelector('button, input'); first && first.focus();
    back.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dismissible) back.remove(); });
    return back;
  }
  function openSettings() {
    const s = app.save.state.settings;
    const m = modal(`<h2>Settings</h2><div class="settings-list">
      <label class="toggle"><input type="checkbox" data-k="sound" ${s.sound ? 'checked' : ''}> 🔊 Sound effects</label>
      <label class="toggle"><input type="checkbox" data-k="largeText" ${s.largeText ? 'checked' : ''}> 🔠 Bigger text</label>
      <label class="toggle"><input type="checkbox" data-k="reducedMotion" ${s.reducedMotion ? 'checked' : ''}> 🐢 Calmer movement</label>
      <label class="toggle"><input type="checkbox" data-k="highContrast" ${s.highContrast ? 'checked' : ''}> 🌗 Stronger contrast</label>
      <label class="toggle"><input type="checkbox" data-k="teacherMode" ${s.teacherMode ? 'checked' : ''}> 🍎 Teacher mode: open every chapter</label>
      <button class="btn small" id="reset" type="button">🗑️ Erase my progress</button>
    </div><button class="btn primary" data-close type="button">Done</button>`);
    m.querySelectorAll('input[data-k]').forEach((i) => i.addEventListener('change', () => { app.save.setSetting(i.dataset.k, i.checked); app.applySettings(); app.refreshWorld(); }));
    const r = m.querySelector('#reset'); let armed = false;
    r.onclick = () => { if (!armed) { armed = true; r.textContent = '⚠️ Press again to really erase everything'; r.classList.add('selected'); return; } app.save.reset(); app.applySettings(); app.refreshWorld(); m.remove(); renderHud(); app.nav('#title'); };
  }

  return { renderHud, renderTitle, renderMap, renderChapter, renderLevel, toast };
}
