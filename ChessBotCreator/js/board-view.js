/*
 * BoardView — one chessboard that draws itself in 3D (Three.js) or as a flat,
 * keyboard-accessible grid. Used by the Arena, the tutorial and the mission
 * demonstrations. It only draws; the chess.js adapter owns the rules.
 */
(function (root) {
  'use strict';

  const FILES = 'abcdefgh';
  const GLYPH = { p: '\u265F', n: '\u265E', b: '\u265D', r: '\u265C', q: '\u265B', k: '\u265A' };
  const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const views = new Set();
  const settings = { prefer3D: true, quality: 'auto' };
  try {
    const stored = localStorage.getItem('cbc-view');
    if (stored === 'flat') settings.prefer3D = false;
    const q = localStorage.getItem('cbc-quality');
    if (q === 'low' || q === 'high') settings.quality = q;
  } catch (_) { /* ignore */ }

  class BoardView {
    constructor(host, opts = {}) {
      this.host = host;
      this.opts = { compact: false, orbit: true, coords: true, label: 'Chessboard', ...opts };
      this.engine = null;
      this.marks = {};
      this.orientation = 'w';
      this.focusSq = 'e2';
      this.board3d = null;
      this.failed3d = false;
      this.lastRendered = null;
      host.classList.add('board-host');
      this.stage = document.createElement('div');
      this.stage.className = 'bv-stage';
      this.stage.hidden = true;
      this.flat = opts.flatEl || host.querySelector('.bv-flat') || document.createElement('div');
      this.flat.classList.add('bv-flat');
      this.flat.setAttribute('role', 'grid');
      this.flat.setAttribute('aria-label', this.opts.label);
      host.prepend(this.stage);
      if (!this.flat.parentNode) host.appendChild(this.flat);
      this.ro = new ResizeObserver(() => { if (this.pending && host.clientWidth > 0) { this.pending = false; this.refresh(); } });
      this.ro.observe(host);
      views.add(this);
    }

    static get prefer3D() { return settings.prefer3D; }
    static set prefer3D(v) {
      settings.prefer3D = !!v;
      try { localStorage.setItem('cbc-view', v ? '3d' : 'flat'); } catch (_) { /* ignore */ }
      views.forEach((view) => view.refresh());
    }
    static get supports3D() { return !!(root.ChessBoard3D && root.ChessBoard3D.supported()); }
    static set quality(q) {
      settings.quality = q;
      try { localStorage.setItem('cbc-quality', q); } catch (_) { /* ignore */ }
      views.forEach((view) => view.rebuild3D());
    }
    static get quality() { return settings.quality; }

    get is3D() { return !!this.board3d; }
    use3D() { return settings.prefer3D && !this.failed3d && BoardView.supports3D; }

    ensure3D() {
      if (this.board3d || !this.use3D() || this.host.clientWidth === 0) return;
      this.board3d = root.ChessBoard3D.createBoard(this.stage, {
        compact: this.opts.compact, orbit: this.opts.orbit, coords: this.opts.coords, quality: settings.quality,
        onSquare: (sq) => this.opts.onSquare && this.opts.onSquare(sq),
        onHover: (sq) => this.opts.onHover && this.opts.onHover(sq),
        onFail: () => { this.failed3d = true; this.destroy3D(); this.refresh(); }
      });
      if (!this.board3d) { this.failed3d = true; return; }
      this.board3d.setOrientation(this.orientation);
      this.lastRendered = null;
    }
    destroy3D() { if (this.board3d) { this.board3d.destroy(); this.board3d = null; } }
    rebuild3D() { this.destroy3D(); this.refresh(); }

    /** engine: ChessEngine, marks: {selected, targets:[{sq,capture}], last:[a,b], check, hint:[]} */
    render(engine, marks = {}) {
      this.engine = engine; this.marks = marks;
      if (this.host.clientWidth === 0) { this.pending = true; return; }
      if (this.use3D()) {
        this.ensure3D();
        if (this.board3d) {
          this.stage.hidden = false; this.flat.hidden = true;
          this.board3d.sync(engine.board());
          this.board3d.setMarks(marks);
          this.host.dataset.mode = '3d';
          return;
        }
      }
      this.destroy3D();
      this.stage.hidden = true; this.flat.hidden = false;
      this.host.dataset.mode = 'flat';
      this.renderFlat();
    }
    refresh() { if (this.engine) this.render(this.engine, this.marks); }
    setMarks(marks) { this.marks = marks || {}; this.refresh(); }
    setOrientation(color) {
      this.orientation = color === 'b' ? 'b' : 'w';
      if (this.board3d) this.board3d.setOrientation(this.orientation);
      if (!this.board3d) this.refresh();
    }
    resetView() { if (this.board3d) this.board3d.resetView(); }
    celebrate(square) { if (this.board3d) this.board3d.bounce(square); }
    shake(square) { if (this.board3d) this.board3d.wiggle(square); }

    renderFlat() {
      const eng = this.engine; const m = this.marks;
      const rows = eng.board();
      const targets = new Map((m.targets || []).map((t) => [t.sq, t]));
      const last = new Set(m.last || []); const hint = new Set(m.hint || []);
      const prev = this.lastRendered; this.lastRendered = {};
      const flip = this.orientation === 'b';
      const frag = document.createDocumentFragment();
      for (let r = 0; r < 8; r += 1) {
        for (let f = 0; f < 8; f += 1) {
          const row = flip ? 7 - r : r; const file = flip ? 7 - f : f;
          const sq = FILES[file] + String(8 - row);
          const piece = rows[row][file];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `sq ${(row + file) % 2 === 0 ? 'light' : 'dark'}`;
          b.dataset.square = sq;
          b.setAttribute('role', 'gridcell');
          b.tabIndex = sq === this.focusSq ? 0 : -1;
          const desc = piece ? `${piece.color === 'w' ? 'white' : 'black'} ${NAME[piece.type]}` : 'empty';
          const tg = targets.get(sq);
          b.setAttribute('aria-label', `${sq}, ${desc}${tg ? (tg.capture ? ', can capture here' : ', you can move here') : ''}${m.selected === sq ? ', selected' : ''}`);
          if (piece) {
            const g = document.createElement('span');
            g.className = `piece ${piece.color}`;
            g.textContent = GLYPH[piece.type] + '\uFE0E';
            b.appendChild(g);
            const key = piece.color + piece.type;
            this.lastRendered[sq] = key;
            if (prev && prev[sq] !== key && last.has(sq)) b.classList.add('landed');
          }
          if (m.selected === sq) b.classList.add('sel');
          if (last.has(sq)) b.classList.add('last');
          if (hint.has(sq)) b.classList.add('hint');
          if (m.check === sq) b.classList.add('check');
          if (tg) b.classList.add(tg.capture ? 'capture' : 'move');
          if (this.opts.coords) {
            if (f === 0) { const i = document.createElement('i'); i.className = 'co co-r'; i.textContent = String(8 - row); b.appendChild(i); }
            if (r === 7) { const i = document.createElement('i'); i.className = 'co co-f'; i.textContent = FILES[file]; b.appendChild(i); }
          }
          b.onclick = () => { this.focusSq = sq; this.keepFocus = true; this.opts.onSquare && this.opts.onSquare(sq); };
          b.onkeydown = (e) => this.onKey(e, sq);
          b.onpointerenter = () => this.opts.onHover && this.opts.onHover(sq);
          frag.appendChild(b);
        }
      }
      this.flat.replaceChildren(frag);
      if (this.keepFocus) { const el = this.flat.querySelector(`[data-square="${this.focusSq}"]`); if (el) el.focus(); this.keepFocus = false; }
    }

    onKey(e, sq) {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const flip = this.orientation === 'b' ? -1 : 1;
      const f = FILES.indexOf(sq[0]) + d[0] * flip; const r = Number(sq[1]) + d[1] * flip;
      if (f < 0 || f > 7 || r < 1 || r > 8) return;
      this.focusSq = FILES[f] + r;
      const el = this.flat.querySelector(`[data-square="${this.focusSq}"]`);
      this.flat.querySelectorAll('.sq').forEach((s) => { s.tabIndex = -1; });
      if (el) { el.tabIndex = 0; el.focus(); }
    }

    destroy() {
      this.ro.disconnect(); views.delete(this);
      this.destroy3D();
      this.stage.remove();
    }
  }

  root.BoardView = BoardView;
})(window);
