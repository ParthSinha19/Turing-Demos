/**
 * Tutorial engine: welcome/finish dialogs, the coach panel, highlighting,
 * the "Show me" demonstration and action checking.
 *
 * It only observes the app (DOM events + the app's saved state). It never
 * writes to the bot, and the only app controls it presses are the stage
 * buttons, when the child asks to go back to a stage.
 *
 * Storage (its own keys only):
 *   localStorage   SEEN_KEY  the welcome has been answered on this device
 *   sessionStorage RUN_KEY   where this tab is up to
 */
(function () {
  'use strict';

  const content = window.ChatbotTutorial;
  const signature = window.TuringSignature;
  if (!content || !signature) return;

  const SEEN_KEY = 'ailab_tutorial_seen_v1';
  const RUN_KEY = 'ailab_tutorial_run_v1';
  const steps = content.steps;
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const read = (store, key) => { try { return JSON.parse(store.getItem(key)); } catch (e) { return null; } };
  const write = (store, key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch (e) {} };
  const drop = (store, key) => { try { store.removeItem(key); } catch (e) {} };

  /* ---------- Reading the app ---------- */
  function appState() {
    const s = read(sessionStorage, content.stateKey) || {};
    return { bot: s.bot || {}, knowledge: s.knowledge || [], chatLog: s.chatLog || [] };
  }
  function visiblePanel() {
    const stage = content.stages.find(s => {
      const el = document.getElementById('panel-' + s.panel);
      return el && !el.classList.contains('hidden');
    });
    return stage ? stage.panel : 'build';
  }
  function goToPanel(panel) {
    const i = content.stages.findIndex(s => s.panel === panel);
    const button = document.querySelector(`.step[data-step="${i}"]`);
    if (button) button.click();
  }

  /* ---------- Run state ---------- */
  let run = null;        // { index, completed: {id: true}, memo: {} }
  let ctx = null;        // per-step context, see steps.js
  let coach = null;
  let ui = {};
  let timer = 0;
  let pendingQuestion = null;
  let wasDone = false;
  let lastPanel = null;
  let minimised = false;

  const saveRun = () => write(sessionStorage, RUN_KEY, run);
  const step = () => steps[run.index];
  const resolve = value => (typeof value === 'function' ? value(ctx) : value);

  /* ---------- Small DOM helper ---------- */
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'html') node.innerHTML = v;          // only ever fed our own wording
      else if (k === 'text') node.textContent = v;
      else if (k === 'onclick') node.onclick = v;
      else node.setAttribute(k, v);
    });
    node.append(...children);
    return node;
  }
  const button = (className, text, onclick) => el('button', { type: 'button', class: className, text, onclick });

  /* ---------- Welcome and finish dialogs ---------- */
  function showDialog(copy, onStart, onSkip) {
    const heading = el('h2', { id: 'tl-dialog-title', html: copy.title });
    const body = copy.paragraphs.map(p => el('p', { html: p }));
    if (copy.recap) body.push(el('ul', {}, copy.recap.map(r => el('li', { html: r }))));

    const dialog = el('dialog', { class: 'tl-dialog', 'aria-labelledby': 'tl-dialog-title' });
    const close = then => { dialog.close(); dialog.remove(); then(); };
    const start = button('tl-btn tl-primary', copy.start, () => close(onStart));
    const actions = [start];
    if (copy.skip) actions.unshift(button('tl-btn tl-quiet', copy.skip, () => close(onSkip)));

    dialog.append(
      heading, ...body,
      el('div', { class: 'tl-dialog-actions' }, actions),
      el('div', { class: 'tl-dialog-sign' }, [signature.create()])
    );
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(onSkip || onStart); });
    document.body.appendChild(dialog);
    dialog.showModal();
    start.focus();
  }

  function welcome() {
    end();
    const answered = () => write(localStorage, SEEN_KEY, true);
    showDialog(content.welcome, () => { answered(); begin(); }, () => { answered(); focusReplay(); });
  }

  function finish() {
    end();
    showDialog(content.finish, focusReplay);
  }

  /* ---------- Coach panel ---------- */
  function buildCoach() {
    ui.progress = el('ol', { class: 'tl-progress', 'aria-label': 'Tutorial progress' },
      content.stages.map(s => el('li', { 'data-panel': s.panel }, [el('span', { text: s.label })])));
    ui.count = el('p', { class: 'tl-count' });
    ui.title = el('h2', { class: 'tl-title', tabindex: '-1' });
    ui.text = el('p', { class: 'tl-text' });
    ui.taskLabel = el('span', { class: 'tl-task-label' });
    ui.taskText = el('p', { class: 'tl-task-text' });
    ui.status = el('p', { class: 'tl-status', role: 'status', 'aria-live': 'polite' });
    ui.announce = el('p', { class: 'tl-sr', 'aria-live': 'polite' });
    ui.demo = button('tl-btn tl-soft', 'Show me', playDemo);
    ui.go = button('tl-btn tl-soft', '', () => { goToPanel(step().panel); tick(); });
    ui.task = el('div', { class: 'tl-task' }, [ui.taskLabel, ui.taskText, ui.status, ui.announce, ui.demo, ui.go]);
    ui.back = button('tl-btn tl-quiet', '← Back', () => move(-1));
    ui.next = button('tl-btn tl-primary', 'Next →', () => move(1));
    ui.skipStep = button('tl-link', 'Skip this step', () => move(1));
    ui.min = button('tl-min', '', () => setMinimised(!minimised));

    ui.body = el('div', { class: 'tl-body', id: 'tl-body' }, [
      ui.count, ui.title, ui.text, ui.task,
      el('div', { class: 'tl-nav' }, [ui.back, ui.skipStep, ui.next]),
      el('div', { class: 'tl-foot' }, [
        signature.create(),
        button('tl-link', 'Skip tutorial', () => { end(); focusReplay(); })
      ])
    ]);
    ui.min.setAttribute('aria-controls', 'tl-body');

    coach = el('aside', { class: 'tl-coach', 'aria-label': 'Tutorial' },
      [el('div', { class: 'tl-head' }, [ui.progress, ui.min]), ui.body]);
    coach.addEventListener('keydown', e => { if (e.key === 'Escape') { setMinimised(true); ui.min.focus(); } });

    ui.ring = el('div', { class: 'tl-ring', 'aria-hidden': 'true' });
    ui.ghost = el('div', { class: 'tl-ghost', 'aria-hidden': 'true' },
      [el('span', { class: 'tl-pointer' }), el('span', { class: 'tl-bubble' })]);

    // First in the page, so keyboard users reach the instructions first.
    document.body.prepend(coach);
    document.body.append(ui.ring, ui.ghost);
    document.body.classList.add('tl-open');
  }

  function setMinimised(value) {
    minimised = value;
    coach.classList.toggle('tl-minimised', value);
    document.body.classList.toggle('tl-compact', value);
    ui.min.textContent = value ? 'Show tutorial' : 'Hide';
    ui.min.setAttribute('aria-expanded', String(!value));
    if (value) stopDemo();
    place();
  }

  /* ---------- Steps ---------- */
  function begin() {
    run = { index: 0, completed: {}, memo: {} };
    buildCoach();
    setMinimised(false);
    goToPanel(steps[0].panel);
    enterStep();
    start();
  }

  function resume(saved) {
    run = saved;
    buildCoach();
    setMinimised(false);
    enterStep();
    start();
  }

  function start() {
    clearInterval(timer);
    timer = setInterval(tick, 250);
  }

  function move(direction) {
    const index = run.index + direction;
    if (index >= steps.length) return finish();
    if (index < 0) return;
    run.index = index;
    if (direction < 0) goToPanel(steps[index].panel);
    enterStep();
    ui.title.focus({ preventScroll: true });
  }

  function enterStep() {
    stopDemo();
    ui.announce.textContent = '';
    const s = step();
    pendingQuestion = null;
    ctx = {
      state: appState,
      panel: visiblePanel,
      reply: null,
      used: new Set(),
      start: content.snapshotCards(appState()),
      memo: run.memo
    };
    saveRun();

    const stage = content.stages.findIndex(x => x.panel === s.panel);
    [...ui.progress.children].forEach((li, i) => {
      li.classList.toggle('tl-current', i === stage);
      li.classList.toggle('tl-past', i < stage);
      if (i === stage) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    ui.count.textContent = `Step ${run.index + 1} of ${steps.length}`;
    ui.title.textContent = s.title;
    ui.text.innerHTML = s.text;
    ui.back.disabled = run.index === 0;
    ui.demo.hidden = !s.demo;

    wasDone = isDone();
    lastPanel = null;
    refresh();
    scrollWhenSettled();
  }

  // A step stays complete once the action has been seen.
  function isDone() {
    const s = step();
    if (run.completed[s.id]) return true;
    if (!s.done(ctx)) return false;
    run.completed[s.id] = true;
    saveRun();
    return true;
  }

  function refresh() {
    const s = step();
    const done = isDone();
    const panel = visiblePanel();
    const away = panel !== s.panel && !done && !targetElement();

    ui.task.classList.toggle('tl-done', done);
    setText(ui.taskLabel, done ? '✓ Done' : 'Your turn');
    setText(ui.taskText, resolve(s.task));

    let status = '';
    if (done && s.doneText) status = s.doneText;
    else if (!done && ctx.reply && s.retry) status = resolve(s.retry);
    setHtml(ui.status, status);

    ui.go.hidden = !away;
    setText(ui.go, `Back to ${content.stages.find(x => x.panel === s.panel).label}`);
    ui.demo.hidden = !s.demo || done || away;
    ui.next.disabled = !done;
    ui.skipStep.hidden = done;
    setText(ui.next, run.index === steps.length - 1 ? 'Finish' : 'Next →');
    place();
  }

  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const setHtml = (node, html) => {
    if (node.dataset.html !== html) { node.dataset.html = html; node.innerHTML = html; }
  };

  function tick() {
    if (!run) return;
    readReply();
    const panel = visiblePanel();
    const changedPanel = lastPanel !== null && panel !== lastPanel;
    lastPanel = panel;
    const done = isDone();
    const justDone = done && !wasDone;
    wasDone = done;
    if (justDone) stopDemo();
    if (justDone && step().auto) return move(1);
    refresh();
    if (changedPanel) scrollWhenSettled();
    else if (justDone) revealNext();
  }

  // Notes a question as it is sent, then waits for the app to store the reply.
  function readReply() {
    if (pendingQuestion === null) return;
    const log = appState().chatLog;
    const [asked, answered] = log.slice(-2);
    if (answered && answered.role === 'bot' && asked.role === 'user' && asked.text === pendingQuestion) {
      ctx.reply = { question: asked.text, text: answered.text, trace: answered.trace || {} };
      pendingQuestion = null;
    }
  }

  function end() {
    clearInterval(timer);
    stopDemo();
    if (coach) { coach.remove(); ui.ring.remove(); ui.ghost.remove(); }
    coach = null;
    run = null;
    ui = {};
    document.body.classList.remove('tl-open', 'tl-compact');
    document.body.style.removeProperty('--tl-sheet');
    drop(sessionStorage, RUN_KEY);
  }

  /* ---------- Highlighting ---------- */
  function targetElement() {
    const s = step();
    let selector = resolve(s.target);
    if (s.goButton && visiblePanel() !== s.panel) selector = s.goButton;
    const node = document.querySelector(selector);
    return node && node.offsetParent !== null ? node : null;
  }

  function place() {
    if (!coach) return;
    const sheet = matchMedia('(max-width: 899px)').matches;
    if (sheet) document.body.style.setProperty('--tl-sheet', coach.offsetHeight + 'px');
    else document.body.style.removeProperty('--tl-sheet');

    const node = minimised ? null : targetElement();
    ui.ring.classList.toggle('tl-on', !!node);
    if (!node) return;
    const r = node.getBoundingClientRect();
    Object.assign(ui.ring.style, {
      left: r.left - 6 + 'px', top: r.top - 6 + 'px',
      width: r.width + 12 + 'px', height: r.height + 12 + 'px'
    });
    ui.ring.classList.toggle('tl-attention', !ui.task.classList.contains('tl-done'));
  }

  function scrollToElement(node) {
    if (!node) return;
    const sheet = matchMedia('(max-width: 899px)').matches;
    const foot = document.getElementById('siteFoot');
    const bottom = innerHeight - (sheet && coach ? coach.offsetHeight : 0) - (foot ? foot.offsetHeight : 0);
    const r = node.getBoundingClientRect();
    if (r.top >= 8 && r.bottom <= bottom - 8) return;
    const spare = Math.max(0, bottom - r.height);
    window.scrollBy({ top: r.top - Math.min(100, spare / 2), behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  // The app scrolls to the top when it changes stage; wait for that to finish.
  let scrollTimer = 0;
  function scrollWhenSettled() {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => { if (run && !minimised) scrollToElement(targetElement()); }, 550);
  }

  function revealNext() {
    if (coach && !ui.next.disabled) ui.next.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- "Show me": a pointer and example text; nothing is typed or saved ---------- */
  let demoTimers = [];
  const later = (fn, ms) => demoTimers.push(setTimeout(fn, ms));

  function stopDemo() {
    demoTimers.forEach(clearTimeout);
    demoTimers = [];
    if (ui.ghost) ui.ghost.classList.remove('tl-on');
  }

  function playDemo() {
    stopDemo();
    const frames = step().demo(ctx);
    const bubble = ui.ghost.querySelector('.tl-bubble');
    let at = 0;

    frames.forEach(frame => {
      const chars = [...frame.text];
      const typing = reducedMotion() ? 0 : chars.length * 35;
      later(() => {
        const node = document.querySelector(frame.target);
        if (!node) return;
        scrollToElement(node);
        later(() => {
          const r = node.getBoundingClientRect();
          const x = Math.min(Math.max(r.left + Math.min(r.width / 2, 60), 12), innerWidth - 40);
          ui.ghost.style.left = x + 'px';
          ui.ghost.style.top = r.top + r.height / 2 + 'px';
          ui.ghost.classList.toggle('tl-flip', x > innerWidth / 2);
          ui.ghost.classList.add('tl-on');
          const prefix = node.matches('input, textarea') ? 'Example: ' : '';
          bubble.textContent = reducedMotion() ? prefix + frame.text : prefix;
          if (!reducedMotion()) {
            chars.forEach((c, i) => later(() => { bubble.textContent += c; }, 250 + i * 35));
          }
        }, reducedMotion() ? 0 : 400);
      }, at);
      at += typing + 2200;
    });
    later(stopDemo, at + 400);
    ui.announce.textContent = 'Example only: ' + frames.map(f => f.text).join('. ') + '. Now you try!';
  }

  /* ---------- Watching what the child does ---------- */
  const WATCHED_CLICKS = ['.avatar-choice', '.investigate'];

  function noteQuestion() {
    const input = document.getElementById('chatInput');
    const send = document.getElementById('sendBtn');
    if (!input || !send || send.disabled || !input.value.trim()) return;
    pendingQuestion = input.value.trim();
    if (ctx) ctx.reply = null;
  }

  // Capture phase: runs before the app's own handlers clear the input.
  document.addEventListener('click', e => {
    if (!run) return;
    if (e.target.closest('#sendBtn')) noteQuestion();
    WATCHED_CLICKS.forEach(sel => { if (e.target.closest(sel)) ctx.used.add(sel); });
    setTimeout(tick, 0);
  }, true);
  document.addEventListener('keydown', e => {
    if (run && e.key === 'Enter' && e.target.id === 'chatInput') noteQuestion();
  }, true);
  document.addEventListener('change', e => {
    if (run && e.target.matches('input[type=range]')) ctx.used.add('input[type=range]');
    if (run) setTimeout(tick, 0);
  }, true);

  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);

  /* ---------- Replay button and boot ---------- */
  const replay = button('teacher-btn', 'Tutorial', welcome);
  replay.insertAdjacentHTML('afterbegin', '<svg class="icon" aria-hidden="true"><use href="#i-cap"/></svg>');
  replay.id = 'tutorialBtn';
  const actions = document.querySelector('.topbar-actions');
  if (actions) actions.prepend(replay);
  function focusReplay() { replay.focus({ preventScroll: true }); }

  const saved = read(sessionStorage, RUN_KEY);
  if (saved && steps[saved.index]) resume(saved);
  else if (!read(localStorage, SEEN_KEY)) welcome();
})();
