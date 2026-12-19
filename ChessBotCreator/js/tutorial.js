/*
 * First-run tutorial — "Meet Rookie".
 * A short, hands-on tour: board names → pieces → your first move → how a bot
 * picks a move (using the real BasicBot scoring) → a spotlight tour of the app.
 * Everything on the boards is driven by the real chess.js adapter.
 */
(function (root) {
  'use strict';

  const FILES = 'abcdefgh';
  const PIECES = [
    { t: 'p', name: 'Pawn', fen: 'k7/8/8/8/8/3p4/4P3/7K w - - 0 1', at: 'e2', text: 'Pawns walk <b>forward</b>: one square, or two on their first move. They <b>capture diagonally</b>. Tap a dot to watch it move!' },
    { t: 'n', name: 'Knight', fen: 'k7/8/8/8/3N4/8/8/7K w - - 0 1', at: 'd4', text: 'Knights move in an <b>L-shape</b>. They are the only pieces that can <b>jump over</b> others!' },
    { t: 'b', name: 'Bishop', fen: 'k7/8/8/8/3B4/8/8/7K w - - 0 1', at: 'd4', text: 'Bishops slide <b>diagonally</b>, as far as they like. Each bishop stays on one colour.' },
    { t: 'r', name: 'Rook', fen: 'k7/8/8/8/3R4/8/8/7K w - - 0 1', at: 'd4', text: 'Rooks slide in <b>straight lines</b>: up, down, left or right.' },
    { t: 'q', name: 'Queen', fen: 'k7/8/8/8/3Q4/8/8/7K w - - 0 1', at: 'd4', text: 'The queen is a rook and a bishop in one. The <b>most powerful</b> piece!' },
    { t: 'k', name: 'King', fen: 'k7/8/8/8/3K4/8/8/8 w - - 0 1', at: 'd4', text: 'The king moves <b>one square</b> in any direction. Keep it safe: if the king is trapped, the game is over!' }
  ];
  const GLYPH = { p: '\u265F', n: '\u265E', b: '\u265D', r: '\u265C', q: '\u265B', k: '\u265A' };
  const BRAIN_FEN = 'rnbqkbnr/pppp1ppp/8/8/3pP3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3';
  const TOUR = [
    { view: 'arena', title: 'Play', text: 'Play real chess against a friend or a bot. Stuck? Press <b>Hint</b>.' },
    { view: 'workshop', title: 'Build', text: 'This is where you <b>make your own bot</b> with easy settings, blocks or Python.' },
    { view: 'lab', title: 'Lab', text: 'Test your bot in lots of games and see how often it wins.' },
    { view: 'tournament', title: 'Tournament', text: 'Your bot plays every other bot. Who will be champion?' },
    { view: 'curriculum', title: 'Missions', text: 'Step-by-step missions with mini games and quizzes. Start with Mission 1!' }
  ];

  let S = null;
  let cfg = { go() {}, onDone() {} };

  function B() { return root.ChessBotBackend; }
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function say(html, mood = 'happy') {
    return `<div class="say"><div class="say-av rookie-bob">${UI.rookie(mood)}</div><div class="say-bubble"><span class="say-name">${UI.ROOKIE_NAME}</span><div id="tutSay">${html}</div></div></div>`;
  }
  function task(id, text) {
    return `<div class="tut-task" id="${id}"><span class="tick">${UI.icon('check')}</span><span id="${id}Txt">${text}</span></div>`;
  }
  function marksFor(engine, selected, extra = {}) {
    const targets = [];
    if (selected) {
      const seen = new Set();
      engine.legalMoves({ square: selected }).forEach((m) => { if (!seen.has(m.to)) { seen.add(m.to); targets.push({ sq: m.to, capture: m.is_capture }); } });
    }
    return { selected, targets, ...extra };
  }
  function newEngine(fen) { return new (B().Engine.ChessEngine)(fen ? { fen } : {}); }
  function sayNow(html, mood) {
    const el = document.getElementById('tutSay'); if (el) el.innerHTML = html;
    const av = S.root.querySelector('.say-av'); if (av && mood) av.innerHTML = UI.rookie(mood);
  }
  function markDone(id, text) {
    const el = document.getElementById(id); if (!el || el.classList.contains('done')) return;
    el.classList.add('done');
    if (text) document.getElementById(id + 'Txt').innerHTML = text;
    S.done[S.i] = true; UI.sfx('success'); updateNav();
  }

  /* ----------------------------------------------------------- steps */
  const STEPS = [
    {
      title: 'Hello, I am Rookie!', next: "Let's go!", noGoal: true,
      enter() {
        S.engine = newEngine(); drawBoard(); S.onSquare = null;
        return say("I'm a chess robot. In about 2 minutes you will learn how chess works. Then you'll <b>teach me how to think</b>!") +
          `<ol class="reasoning" style="margin:0;padding-left:1.3em;display:grid;gap:6px;font-size:1rem"><li>Learn the board and the pieces</li><li>Make your first move</li><li>See how a bot picks its move</li></ol>
           <p class="reasoning" style="margin:0">Tip: drag the board to spin it. ${UI.icon('cube')}</p>`;
      }
    },
    {
      title: 'Every square has a name', goal: 'board',
      enter() {
        S.engine = newEngine(); S.wrong = 0; drawBoard();
        S.onSquare = (sq) => {
          showHover(sq);
          if (S.done[1]) return;
          if (sq === 'e4') { drawBoard({ selected: 'e4' }); sayNow('Yes! <b>e4</b> is column <b>e</b>, row <b>4</b>. You can name any square now.', 'cheer'); markDone('tutT1', 'You found e4!'); return; }
          S.wrong += 1;
          sayNow(`That one is <b>${sq}</b>. Letter first, then number. Find <b>e4</b>: column <b>e</b>, row <b>4</b>.`, 'think');
          UI.sfx('click');
          if (S.wrong >= 2) drawBoard({ hint: ['e4'] });
        };
        return say('Look at the letters <b>a–h</b> along the bottom and the numbers <b>1–8</b> up the side. A square’s name is its <b>letter</b> then its <b>number</b>.') + task('tutT1', 'Tap the square called <b>e4</b>');
      }
    },
    {
      title: 'Meet the pieces', goal: 'pieces',
      enter() {
        S.seen = new Set(); S.pick = null;
        const picker = `<div class="piece-picker" role="group" aria-label="Choose a piece">${PIECES.map((p) => `<button type="button" class="pp" data-p="${p.t}" aria-pressed="false" aria-label="${p.name}">${GLYPH[p.t]}\uFE0E</button>`).join('')}</div>`;
        setTimeout(() => choosePiece('n'), 0);
        return say('<span id="tutPieceText"></span>') + picker + task('tutT2', 'Look at <b>4</b> different pieces <span id="tutCount">(0 of 4)</span>');
      },
      bind() {
        S.root.querySelectorAll('.pp').forEach((b) => { b.onclick = () => choosePiece(b.dataset.p); });
      }
    },
    {
      title: 'Your first move', goal: 'move',
      enter() {
        S.engine = newEngine(); S.selected = null; S.busy = false;
        drawBoard({ hint: ['e2', 'e4'] });
        S.onSquare = playSquare;
        return say('You are <b>White</b>. Tap a piece to see where it can go, then tap a <b>green dot</b>. Try the pawn on <b>e2</b>!') + task('tutT3', 'Make <b>any</b> move');
      }
    },
    {
      title: 'How does a bot choose?', goal: 'brain', next: 'Next',
      enter() {
        S.engine = newEngine(BRAIN_FEN); S.onSquare = null; S.brain = { cap: false, safe: false, centre: false, toggled: false, ran: false };
        drawBoard();
        const sw = (k, label, sub) => `<label class="switch"><input type="checkbox" data-k="${k}"><span class="track"></span><span>${label}<small>${sub}</small></span></label>`;
        setTimeout(refreshBrain, 0);
        return say('A bot looks at <b>every move it is allowed to make</b> and gives each one a <b>score</b>. Then it plays the best score. <b>You</b> decide what earns points!', 'think') +
          `<div style="display:grid;gap:8px">${sw('cap', 'Love capturing', '+ points for taking pieces')}${sw('safe', 'Stay safe', '+ points for safe squares')}${sw('centre', 'Control the centre', '+ points for middle squares')}</div>
           <div class="brain" id="brainList" aria-live="polite"></div>
           <button class="btn btn-warn" id="brainGo" type="button">${UI.icon('bot')} Let Rookie move</button>` +
          task('tutT4', 'Flip a switch, then press <b>Let Rookie move</b>');
      },
      bind() {
        S.root.querySelectorAll('[data-k]').forEach((inp) => {
          inp.onchange = () => { S.brain[inp.dataset.k] = inp.checked; S.brain.toggled = true; UI.sfx('click'); drawBoard(); refreshBrain(); };
        });
        document.getElementById('brainGo').onclick = brainMove;
      }
    },
    {
      title: 'Your toolbox', tour: true, noGoal: true
    },
    {
      title: "You're ready!", finish: true, noGoal: true
    }
  ];

  /* -------------------------------------------------------- board helpers */
  function drawBoard(extra = {}) {
    const m = marksFor(S.engine, S.selected, extra);
    const hist = S.engine.history();
    if (hist.length && !extra.noLast) { const l = hist[hist.length - 1]; m.last = [l.from, l.to]; }
    S.view.render(S.engine, m);
  }
  function showHover(sq) {
    const el = S.root.querySelector('#tutHover'); if (el) el.textContent = sq ? sq : '\u00a0';
  }
  function choosePiece(t) {
    const p = PIECES.find((x) => x.t === t);
    S.engine = newEngine(p.fen); S.selected = p.at; S.pick = t; S.seen.add(t);
    drawBoard();
    S.onSquare = (sq) => {
      showHover(sq);
      if (S.hopping) return;
      const tg = S.engine.legalMoves({ square: p.at }).find((m) => m.to === sq);
      if (!tg) { UI.sfx('click'); return; }
      S.hopping = true;
      const m = S.engine.move(tg.uci); UI.sfx(m && m.is_capture ? 'capture' : 'move');
      S.selected = null; drawBoard();
      setTimeout(() => { S.engine.undo(); S.selected = p.at; drawBoard({ noLast: true }); S.hopping = false; }, 1100);
    };
    S.root.querySelectorAll('.pp').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.p === t)); b.classList.toggle('seen', S.seen.has(b.dataset.p)); });
    const txt = document.getElementById('tutPieceText'); if (txt) txt.innerHTML = `<b>${p.name}</b>. ${p.text}`;
    const c = document.getElementById('tutCount'); if (c) c.textContent = `(${Math.min(S.seen.size, 4)} of 4)`;
    UI.sfx('pop');
    if (S.seen.size >= 4) markDone('tutT2', 'You met the pieces!');
  }
  function playSquare(sq) {
    if (S.busy || S.engine.isGameOver()) return;
    showHover(sq);
    if (S.selected) {
      const cand = S.engine.legalMoves({ square: S.selected }).filter((m) => m.to === sq);
      if (cand.length) {
        const mv = S.engine.move((cand.find((m) => m.promotion === 'q') || cand[0]).uci);
        UI.sfx(mv.is_capture ? 'capture' : 'move');
        S.selected = null; drawBoard();
        sayNow(`Nice! You played <b>${esc(mv.san)}</b>. Now I'll reply…`, 'think');
        markDone('tutT3', 'You made a legal move!');
        S.busy = true;
        setTimeout(() => botReply(), 900);
        return;
      }
    }
    const piece = S.engine.get(sq);
    if (piece && piece.color === S.engine.turn()) { S.selected = sq; UI.sfx('click'); drawBoard(); } else { S.selected = null; drawBoard(); }
  }
  function botReply() {
    if (!S || S.i !== 3) return;
    const bot = new (B().Bots.StrategicBot)();
    const ctx = B().API.createContext(S.engine);
    const uci = bot.chooseMove(ctx);
    if (uci) {
      const mv = S.engine.move(uci); UI.sfx(mv.is_capture ? 'capture' : 'move');
      drawBoard();
      sayNow(`I played <b>${esc(mv.san)}</b>. Keep playing if you like, then press <b>Next</b>.`, 'happy');
    }
    S.busy = false;
  }

  /* ---------------------------------------------------------- bot brain */
  function brainBot() {
    const b = S.brain;
    return new (B().Bots.BasicBot)({
      name: 'Rookie',
      settings: {
        randomLegalMove: false, preferCaptures: b.cap, safeCaptures: b.safe && b.cap, protectValuablePieces: false,
        prioritiseCentre: b.centre, developMinorPieces: false, avoidAttackedSquares: b.safe, protectKing: false
      }
    });
  }
  function refreshBrain() {
    const bot = brainBot();
    const ctx = B().API.createContext(S.engine);
    const scored = ctx.legalMoves.map((m) => ({ m, s: bot.score(m, ctx.position) })).sort((a, b) => b.s - a.s);
    const top = scored.slice(0, 4);
    const max = Math.max(...top.map((x) => x.s)); const min = Math.min(...top.map((x) => x.s), 0);
    const range = Math.max(0.0001, max - min);
    const tied = Math.abs(scored[0].s - scored[Math.min(3, scored.length - 1)].s) < 0.0001;
    const list = document.getElementById('brainList'); if (!list) return;
    list.innerHTML = top.map((x, i) => `<div class="cand ${i === 0 && !tied ? 'best' : ''}"><span>${esc(x.m.san)}</span><div class="tr"><i style="width:${tied ? 12 : Math.max(8, ((x.s - min) / range) * 100)}%"></i></div><span class="sc">${x.s.toFixed(1)}</span></div>`).join('') +
      `<p class="reasoning" style="margin:4px 0 0">${tied ? 'All the top moves have the same score, so I would pick one <b>at random</b>.' : `Best score: <b>${esc(top[0].m.san)}</b>.`} (${scored.length} legal moves checked)</p>`;
  }
  function brainMove() {
    const bot = brainBot();
    const ctx = B().API.createContext(S.engine);
    const uci = bot.chooseMove(ctx);
    const move = ctx.legalMoves.find((m) => m.uci === uci);
    if (!move) return;
    S.brain.ran = true;
    S.engine.move(uci); UI.sfx(move.is_capture ? 'capture' : 'move');
    drawBoard();
    sayNow(`${esc(bot.explain(move, ctx))}<br><small class="muted">Change a switch and I'll choose differently.</small>`, move.is_capture ? 'cheer' : 'happy');
    if (S.brain.toggled) markDone('tutT4', 'You changed how the bot thinks!');
    setTimeout(() => { if (S && S.i === 4) { S.engine = newEngine(BRAIN_FEN); drawBoard(); refreshBrain(); } }, 1700);
  }

  /* ------------------------------------------------------------- tour */
  function runTour(n) {
    S.root.hidden = true;
    clearTour();
    const t = TOUR[n]; const target = document.querySelector(`#nav [data-view="${t.view}"]`);
    cfg.go(t.view);
    const spot = document.createElement('div'); spot.className = 'spot'; spot.id = 'tutSpot';
    const card = document.createElement('div'); card.className = 'spot-card'; card.id = 'tutSpotCard';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'App tour');
    card.innerHTML = `<div class="say"><div class="say-av">${UI.rookie('happy')}</div><div class="say-bubble"><span class="say-name">${t.title} · ${n + 1}/${TOUR.length}</span>${t.text}</div></div>
      <div class="tut-foot" style="margin-top:14px"><button type="button" class="btn btn-ghost btn-sm" data-t="back">Back</button><button type="button" class="btn btn-primary btn-sm" data-t="next">${n === TOUR.length - 1 ? 'Finish' : 'Next'}</button></div>`;
    document.body.append(spot, card);
    const place = () => {
      if (!target) return;
      const r = target.getBoundingClientRect(); const pad = 6;
      Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
      const cw = card.offsetWidth || 320; const ch = card.offsetHeight || 170;
      const bottomBar = r.top > window.innerHeight * 0.6;
      let left = bottomBar ? Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), window.innerWidth - cw - 12) : r.right + 18;
      let top = bottomBar ? r.top - ch - 18 : Math.min(Math.max(12, r.top - 20), window.innerHeight - ch - 12);
      if (!bottomBar && left + cw > window.innerWidth - 12) left = Math.max(12, window.innerWidth - cw - 12);
      Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
    };
    requestAnimationFrame(place); setTimeout(place, 60);
    S.tourResize = place; window.addEventListener('resize', place);
    card.querySelector('[data-t="next"]').onclick = () => { UI.sfx('click'); clearTour(); if (n === TOUR.length - 1) { cfg.go('welcome'); S.root.hidden = false; show(S.i + 1); } else runTour(n + 1); };
    card.querySelector('[data-t="back"]').onclick = () => { UI.sfx('click'); clearTour(); if (n === 0) { cfg.go('welcome'); S.root.hidden = false; show(S.i - 1); } else runTour(n - 1); };
    card.querySelector('[data-t="next"]').focus();
  }
  function clearTour() {
    ['tutSpot', 'tutSpotCard'].forEach((id) => { const e = document.getElementById(id); if (e) e.remove(); });
    if (S && S.tourResize) { window.removeEventListener('resize', S.tourResize); S.tourResize = null; }
  }

  /* ------------------------------------------------------------ frame */
  function updateNav() {
    const step = STEPS[S.i];
    const back = S.root.querySelector('[data-act="back"]'); const next = S.root.querySelector('[data-act="next"]');
    back.hidden = S.i === 0;
    const needsGoal = !step.noGoal && !S.done[S.i];
    next.innerHTML = needsGoal ? 'Skip this step' : `${step.next || 'Next'} ${UI.icon('right')}`;
    next.classList.toggle('btn-primary', !needsGoal); next.classList.toggle('btn-ghost', needsGoal);
    S.root.querySelector('.tut-foot').hidden = !!step.finish;
    S.root.querySelectorAll('.dots i').forEach((d, i) => { d.className = i === S.i ? 'on' : i < S.i ? 'past' : ''; });
  }
  function show(i) {
    S.i = Math.max(0, Math.min(STEPS.length - 1, i));
    const step = STEPS[S.i];
    S.selected = null; S.onSquare = null; S.hopping = false; S.busy = false;
    const body = S.root.querySelector('#tutBody');
    if (step.tour) { updateNav(); runTour(0); return; }
    if (step.finish) {
      S.engine = newEngine(); drawBoard();
      body.innerHTML = `<h2 id="tutTitle">${step.title}</h2>` + say('You learned the board, the pieces and how a bot chooses. Now pick what to do next:', 'cheer') +
        `<div style="display:grid;gap:12px">
          <button type="button" class="btn btn-primary btn-lg" data-end="mission">${UI.icon('flag')} Start Mission 1</button>
          <button type="button" class="btn btn-lg" data-end="build">${UI.icon('wrench')} Build my first bot</button>
          <button type="button" class="btn btn-ghost btn-lg" data-end="play">${UI.icon('pawn')} Just play chess</button></div>`;
      body.querySelectorAll('[data-end]').forEach((b) => { b.onclick = () => finish(b.dataset.end); });
      UI.sfx('win'); UI.confetti(0.8); updateNav();
      return;
    }
    const html = step.enter();
    body.innerHTML = `<h2 id="tutTitle">${step.title}</h2>${html}`;
    if (step.bind) step.bind();
    updateNav();
    showHover(null);
    const first = body.querySelector('input,.pp') || S.root.querySelector('[data-act="next"]');
    if (first && first.focus) first.focus({ preventScroll: true });
  }
  function finish(action) {
    close(true);
    cfg.onDone(action);
  }
  function close(done) {
    if (!S) return;
    clearTour();
    document.removeEventListener('keydown', S.keys, true);
    if (S.view) S.view.destroy();
    S.root.remove();
    const back = S.returnFocus;
    S = null;
    if (done !== 'silent') cfg.onClose && cfg.onClose();
    if (back && back.focus) back.focus();
  }

  function start(options = {}) {
    if (S) return;
    const BackendReady = B() && root.BoardView && root.UI;
    if (!BackendReady) return;
    const el = document.createElement('div');
    el.className = 'tut'; el.id = 'tutorial';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tutTitle');
    el.innerHTML = `<div class="tut-panel">
      <div class="tut-stage"><div class="tut-board"><div class="board-host" id="tutHost"><div class="bv-flat"></div></div></div><div class="tut-hover" id="tutHover" aria-hidden="true">&nbsp;</div></div>
      <div class="tut-side">
        <div class="tut-top"><div class="dots" aria-hidden="true">${STEPS.map(() => '<i></i>').join('')}</div><button type="button" class="link-btn" data-act="skip">Skip tutorial</button></div>
        <div class="tut-body" id="tutBody"></div>
        <div class="tut-foot"><button type="button" class="btn btn-ghost" data-act="back">${UI.icon('left')} Back</button><button type="button" class="btn btn-primary" data-act="next">Next</button></div>
      </div></div>`;
    document.body.appendChild(el);
    S = { root: el, i: 0, done: {}, returnFocus: document.activeElement, engine: null, selected: null };
    S.view = new root.BoardView(el.querySelector('#tutHost'), {
      compact: true, orbit: true, label: 'Tutorial chessboard',
      onSquare: (sq) => S && S.onSquare && S.onSquare(sq),
      onHover: (sq) => { if (S && S.i !== 0) showHover(sq); }
    });
    el.querySelector('[data-act="skip"]').onclick = () => { cfg.onSkip && cfg.onSkip(); close(); };
    el.querySelector('[data-act="back"]').onclick = () => { UI.sfx('click'); show(S.i - 1); };
    el.querySelector('[data-act="next"]').onclick = () => { UI.sfx('click'); show(S.i + 1); };
    S.keys = (e) => {
      if (!S || S.root.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); cfg.onSkip && cfg.onSkip(); close(); return; }
      if (e.key === 'Tab') {
        const f = [...S.root.querySelectorAll('button:not([hidden]):not(:disabled),input,[tabindex="0"]')].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const a = f[0]; const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', S.keys, true);
    requestAnimationFrame(() => show(options.from || 0));
  }

  root.Tutorial = {
    init(options) { cfg = { ...cfg, ...options }; },
    start,
    get open() { return !!S; }
  };
})(window);
