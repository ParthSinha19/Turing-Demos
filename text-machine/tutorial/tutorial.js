/**
 * Tutorial engine: welcome and finish dialogs, coach panel, highlighting and
 * action checking. Modelled on the Part 1 (Chatbot) tutorial.
 *
 * It only observes the page. The one app control it presses is a stage button,
 * when the learner goes back or returns to a stage.
 */
(function () {
  'use strict';

  const content = window.TextMachineTutorial;
  const signature = window.TuringSignature;
  if (!content || !signature) return;

  const SEEN_KEY = 'ailab_textmachine_tutorial_seen_v1';
  const { steps, stages } = content;
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = () => { try { return !!localStorage.getItem(SEEN_KEY); } catch (e) { return false; } };
  const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} };
  const replay = document.getElementById('tutorialBtn');

  let index = 0, completed = new Set(), coach = null, ui = {}, timer = 0, minimised = false;

  /* ---------- Reading the app ---------- */
  const navButtons = () => Array.from(document.querySelectorAll('.stages .navbtn'));
  function currentStage() {
    if (document.querySelector('.welcome')) return 'welcome';
    const i = navButtons().findIndex(b => b.classList.contains('current'));
    return i >= 0 ? i : 'reflect';
  }
  function goToStage(stage) {
    if (stage === 'welcome') {
      const reset = document.querySelector('.sidebar .btn.ghost.wide');
      if (reset) reset.click();
    } else if (navButtons()[stage]) navButtons()[stage].click();
  }

  /* ---------- DOM helpers ---------- */
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'html') node.innerHTML = v;          // only ever fed our own wording
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    node.append(...children);
    return node;
  }
  function button(className, text, onclick) {
    const node = el('button', { type: 'button', class: className, text });
    node.onclick = onclick;
    return node;
  }
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const focusReplay = () => replay.focus({ preventScroll: true });

  /* ---------- Welcome and finish dialogs ---------- */
  function showDialog(copy, onStart, onSkip) {
    const body = copy.paragraphs.map(p => el('p', { html: p }));
    if (copy.recap) body.push(el('ul', {}, copy.recap.map(r => el('li', { html: r }))));
    if (copy.task) body.push(el('div', { class: 'tl-task' }, [
      el('span', { class: 'tl-task-label', text: copy.task.title }),
      el('p', { class: 'tl-task-text', text: copy.task.intro }),
      el('ol', {}, copy.task.items.map(item => el('li', { html: item })))
    ]));
    const dialog = el('dialog', { class: 'tl-dialog', 'aria-labelledby': 'tl-dialog-title' });
    const close = then => { dialog.close(); dialog.remove(); then(); };
    const start = button('tl-btn tl-primary', copy.start, () => close(onStart));
    const actions = [start];
    if (copy.skip) actions.unshift(button('tl-btn tl-quiet', copy.skip, () => close(onSkip)));
    dialog.append(
      el('h2', { id: 'tl-dialog-title', text: copy.title }), ...body,
      el('div', { class: 'tl-dialog-actions' }, actions),
      el('div', { class: 'tl-dialog-sign' }, [signature.create()])
    );
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(onSkip || onStart); });
    document.body.appendChild(dialog);
    dialog.showModal();
    start.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  function welcome() {
    end();
    showDialog(content.welcome, () => { markSeen(); begin(); }, () => { markSeen(); focusReplay(); });
  }

  /* ---------- Coach panel ---------- */
  function buildCoach() {
    ui.progress = el('ol', { class: 'tl-progress', 'aria-label': 'Tutorial progress' },
      stages.map((name, i) => el('li', { title: name }, [el('span', { text: i + 1 })])));
    ui.count = el('p', { class: 'tl-count' });
    ui.title = el('h2', { class: 'tl-title', tabindex: '-1' });
    ui.text = el('p', { class: 'tl-text' });
    ui.taskLabel = el('span', { class: 'tl-task-label' });
    ui.taskText = el('p', { class: 'tl-task-text' });
    ui.go = button('tl-btn tl-soft', '', () => { goToStage(steps[index].stage); tick(); });
    ui.task = el('div', { class: 'tl-task', role: 'status', 'aria-live': 'polite' }, [ui.taskLabel, ui.taskText, ui.go]);
    ui.back = button('tl-btn tl-quiet', '← Back', () => move(-1));
    ui.next = button('tl-btn tl-primary', 'Next →', () => move(1));
    ui.skip = button('tl-link', 'Skip this step', () => move(1));
    ui.min = button('tl-min', '', () => setMinimised(!minimised));
    const body = el('div', { class: 'tl-body', id: 'tl-body' }, [
      ui.count, ui.title, ui.text, ui.task,
      el('div', { class: 'tl-nav' }, [ui.back, ui.skip, ui.next]),
      el('div', { class: 'tl-foot' }, [signature.create(), button('tl-link', 'Skip tutorial', () => { end(); focusReplay(); })])
    ]);
    ui.min.setAttribute('aria-controls', 'tl-body');
    coach = el('aside', { class: 'tl-coach', 'aria-label': 'Tutorial' },
      [el('div', { class: 'tl-head' }, [ui.progress, ui.min]), body]);
    coach.addEventListener('keydown', e => { if (e.key === 'Escape') { setMinimised(true); ui.min.focus(); } });
    ui.ring = el('div', { class: 'tl-ring', 'aria-hidden': 'true' });
    document.body.prepend(coach);      // first in the page, so keyboard users reach it first
    document.body.append(ui.ring);
    document.body.classList.add('tl-open');
  }

  function setMinimised(value) {
    minimised = value;
    coach.classList.toggle('tl-minimised', value);
    document.body.classList.toggle('tl-compact', value);
    ui.min.textContent = value ? 'Show tutorial' : 'Hide';
    ui.min.setAttribute('aria-expanded', String(!value));
    place();
  }

  /* ---------- Steps ---------- */
  function begin() {
    index = 0;
    completed = new Set();
    buildCoach();
    setMinimised(false);
    goToStage(steps[0].stage);
    enterStep();
    timer = setInterval(tick, 250);
  }

  function move(direction) {
    let next = index + direction;
    // Going back passes over the "press Next" steps, which have nothing left to do.
    while (direction < 0 && next > 0 && steps[next].moves) next--;
    if (next >= steps.length) { end(); return showDialog(content.finish, focusReplay); }
    if (next < 0) return;
    index = next;
    if (direction < 0 || !steps[index].moves) goToStage(steps[index].stage);
    enterStep();
    ui.title.focus({ preventScroll: true });
  }

  function enterStep() {
    const s = steps[index];
    const stage = s.stage === 'welcome' ? 0 : s.stage;
    Array.from(ui.progress.children).forEach((li, i) => {
      li.classList.toggle('tl-current', i === stage);
      li.classList.toggle('tl-past', i < stage);
    });
    ui.count.textContent = `Step ${index + 1} of ${steps.length} · ${stages[stage]}`;
    ui.title.textContent = s.title;
    ui.text.innerHTML = s.text;
    ui.back.disabled = index === 0;
    refresh();
    setTimeout(() => { if (coach && !minimised) scrollTo_(target()); }, 350);
  }

  // A step stays complete once the action has been seen.
  function isDone() {
    const s = steps[index];
    if (completed.has(index) || !s.task) return true;
    const done = s.moves ? currentStage() === s.to : currentStage() === s.stage && s.done();
    if (done) completed.add(index);
    return done;
  }

  function refresh() {
    const s = steps[index];
    const done = isDone();
    const away = !done && currentStage() !== s.stage;
    ui.task.hidden = !s.task;
    ui.task.classList.toggle('tl-done', !!s.task && done);
    setText(ui.taskLabel, done ? '✓ Done' : 'Your turn');
    setText(ui.taskText, s.task || '');
    ui.go.hidden = !away;
    if (away) setText(ui.go, `Back to ${s.stage === 'welcome' ? 'the start' : stages[s.stage]}`);
    ui.next.disabled = !done;
    ui.skip.hidden = done;
    setText(ui.next, index === steps.length - 1 ? 'Finish' : 'Next →');
    place();
  }

  function tick() {
    if (!coach) return;
    const s = steps[index];
    if (s.moves && !completed.has(index) && isDone()) return move(1);
    refresh();
  }

  function end() {
    clearInterval(timer);
    if (coach) { coach.remove(); ui.ring.remove(); }
    coach = null;
    ui = {};
    document.body.classList.remove('tl-open', 'tl-compact');
    document.body.style.removeProperty('--tl-height');
  }

  /* ---------- Highlighting ---------- */
  function target() {
    if (currentStage() !== steps[index].stage) return null;
    const node = document.querySelector(steps[index].target);
    return node && node.getClientRects().length ? node : null;
  }

  function place() {
    if (!coach) return;
    document.body.style.setProperty('--tl-height', coach.offsetHeight + 24 + 'px');
    const node = minimised ? null : target();
    ui.ring.classList.toggle('tl-on', !!node);
    if (!node) return;
    const r = node.getBoundingClientRect();
    // Keep the ring inside the column that scrolls, so that it never covers the header or footer.
    const box = node.closest('.workspace, .inspector');
    const c = box && getComputedStyle(box).overflowY === 'auto' ? box.getBoundingClientRect() : null;
    const top = Math.max(r.top - 6, c ? c.top : -Infinity);
    const bottom = Math.min(r.bottom + 6, c ? c.bottom : Infinity);
    ui.ring.classList.toggle('tl-on', bottom > top);
    Object.assign(ui.ring.style, {
      left: r.left - 6 + 'px', top: top + 'px',
      width: r.width + 12 + 'px', height: Math.max(0, bottom - top) + 'px'
    });
    ui.ring.classList.toggle('tl-attention', !ui.task.classList.contains('tl-done'));
  }

  function scrollTo_(node) {
    if (!node) return;
    const r = node.getBoundingClientRect();
    const bottom = innerHeight - (matchMedia('(max-width: 899px)').matches ? coach.offsetHeight : 0);
    if (r.top >= 8 && r.bottom <= bottom - 8) return;
    node.scrollIntoView({ block: r.height < bottom / 2 ? 'center' : 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', () => { if (coach) setTimeout(tick, 0); }, true);
  addEventListener('scroll', place, { passive: true, capture: true });   // the app scrolls inside its own columns
  addEventListener('resize', place);

  replay.onclick = welcome;
  if (!seen()) welcome();
})();
