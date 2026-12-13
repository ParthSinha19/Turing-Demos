// The reusable level shell. A level definition only supplies story, hints and a mount() function;
// this shell supplies the briefing, demo, feedback, hints, stars, inspector drawer and completion flow.
import { mascotSay } from './mascot.js';
import { sfx } from './sfx.js';

export const KINDS = [
  { id: 'discover', icon: '🔭', label: 'Discover' },
  { id: 'build', icon: '🔧', label: 'Build' },
  { id: 'experiment', icon: '🧪', label: 'Experiment' },
  { id: 'diagnose', icon: '🩺', label: 'Diagnose' },
  { id: 'challenge', icon: '🏆', label: 'Challenge' },
  { id: 'mastery', icon: '👑', label: 'Mastery' },
];
/** Level number (1-10) -> kind, following the curriculum design. */
export function kindForLevel(n) {
  if (n <= 2) return KINDS[0];
  if (n <= 4) return KINDS[1];
  if (n <= 6) return KINDS[2];
  if (n <= 8) return KINDS[3];
  return n === 9 ? KINDS[4] : KINDS[5];
}

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * @param {object} p { root, level, chapter, levelNumber, app, onExit, onComplete }
 *   app: { world, depthGet(), depthSubscribe(cb) -> unsubscribe }
 */
export function runLevel({ root, level, chapter, levelNumber, app, onExit, onComplete }) {
  const kind = level.kind ? KINDS.find((k) => k.id === level.kind) || kindForLevel(levelNumber) : kindForLevel(levelNumber);
  root.style.setProperty('--chapter', chapter.colour);
  root.innerHTML = `
    <div class="level-wrap fade-in">
      <section class="card level-card" aria-labelledby="lv-title">
        <div class="level-top">
          <button class="btn small" id="lv-back" type="button">⬅ ${esc(chapter.title)}</button>
          <h2 id="lv-title">${levelNumber}. ${esc(level.title)}</h2>
          <span class="kindtag">${kind.icon} ${kind.label}</span>
        </div>
        <div class="level-body">
          <div id="lv-brief"></div>
          <div class="goal" id="lv-goal"></div>
          <div class="stage" id="lv-demo-stage" hidden><h3>👀 Watch the machine</h3><div id="lv-demo"></div></div>
          <div class="stage"><h3>🛠️ Your turn</h3><div id="lv-activity"></div>
            <div class="feedback info" id="lv-feedback" role="status" aria-live="polite">Have a go! There are no wrong clicks, only experiments.</div>
            <div class="level-actions">
              ${level.demo ? '<button class="btn small" id="lv-show" type="button">👀 Show me how</button>' : ''}
              <button class="btn small" id="lv-hint" type="button">💡 Hint</button>
              <button class="btn small ghost" id="lv-reset" type="button">↺ Start again</button>
            </div>
          </div>
          <details class="why"><summary>🤔 Why does the factory need this?</summary><div id="lv-why"></div></details>
          <div class="inspector d-inspect" id="lv-inspector" hidden></div>
        </div>
      </section>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const b = level.briefing || {};
  $('#lv-brief').appendChild(mascotSay(b.story || '', { mood: b.mood || 'happy', colour: chapter.colour }));
  $('#lv-goal').innerHTML = b.goal || 'Finish the job to repair this machine.';
  $('#lv-why').innerHTML = `<p>${b.why || ''}</p>${b.term ? `<p><b>Proper name:</b> ${b.term}</p>` : ''}`;

  let mistakes = 0, hintsUsed = 0, done = false, inspectorFn = null, cleanup = null;
  const activity = $('#lv-activity');
  const fb = $('#lv-feedback');

  const ctx = {
    el: activity, chapter, levelNumber,
    get depth() { return app.depthGet(); },
    onDepthChange: (cb) => app.depthSubscribe(cb),
    esc,
    sfx,
    world: {
      sendTokens: (words, o) => app.world && app.world.sendTokens(words, chapter.id, o),
      pulse: (k) => app.world && app.world.pulse(chapter.id, k),
    },
    say(html, mood = 'happy') { const old = $('#lv-brief .mascot-row'); const neu = mascotSay(html, { mood, colour: chapter.colour }); old.replaceWith(neu); },
    feedback(kind, html) { fb.className = `feedback ${kind}`; fb.innerHTML = html; if (kind === 'bad') { fb.classList.add('shake'); setTimeout(() => fb.classList.remove('shake'), 350); } },
    good(html) { sfx.good(); ctx.world.pulse('good'); ctx.feedback('good', html); },
    mistake(html) { mistakes++; sfx.bad(); ctx.world.pulse('bad'); ctx.feedback('bad', html); },
    info(html) { ctx.feedback('info', html); },
    get mistakes() { return mistakes; },
    /** Provide a function returning inspector HTML (shown in Inspect depth). */
    setInspector(fn) { inspectorFn = fn; ctx.refreshInspector(); },
    refreshInspector() {
      const el = $('#lv-inspector'); if (!el) return;
      if (!inspectorFn) { el.hidden = true; return; }
      try { el.innerHTML = inspectorFn(); el.hidden = false; } catch (e) { el.innerHTML = '<h4>Inspector</h4><p>Nothing to show yet.</p>'; }
    },
    success({ message } = {}) {
      if (done) return; done = true;
      const stars = mistakes === 0 && hintsUsed === 0 ? 3 : mistakes <= 2 && hintsUsed <= 1 ? 2 : 1;
      sfx.win();
      onComplete({ stars, message: message || b.win || 'The machine hums happily. Great engineering!' });
    },
  };

  $('#lv-back').addEventListener('click', () => { sfx.click(); onExit(); });
  const hints = level.hints || [];
  $('#lv-hint').addEventListener('click', () => {
    sfx.click();
    if (!hints.length) return ctx.info('Look carefully at the goal at the top. You can do it!');
    const h = hints[Math.min(hintsUsed, hints.length - 1)]; hintsUsed++;
    ctx.say(h, 'think');
  });
  const showBtn = $('#lv-show');
  if (showBtn) showBtn.addEventListener('click', () => {
    sfx.click(); const st = $('#lv-demo-stage'); st.hidden = false; $('#lv-demo').innerHTML = '';
    try { level.demo($('#lv-demo'), ctx); } catch { $('#lv-demo').textContent = 'The demonstration machine is being repaired.'; }
    st.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  const start = () => {
    if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } }
    activity.innerHTML = ''; ctx.info('Have a go! There are no wrong clicks, only experiments.');
    try { cleanup = level.mount(ctx); } catch (e) { console.error(e); activity.innerHTML = '<p>This machine has a fault. Please tell your teacher.</p>'; }
  };
  $('#lv-reset').addEventListener('click', () => { sfx.click(); start(); });
  const unsub = app.depthSubscribe(() => ctx.refreshInspector());
  start();

  return () => { unsub && unsub(); if (typeof cleanup === 'function') { try { cleanup(); } catch { /* ignore */ } } };
}
