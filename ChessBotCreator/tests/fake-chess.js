'use strict';

// Deterministic, deliberately small chess.js test double. It tests the adapter
// contract only; real move-rule coverage is supplied by the optional suite
// against the actual chess.js dependency.
const registry = new Map();
let nextStateId = 1;

function cloneBoard(board) {
  return board.map((row) => row.map((piece) => piece ? { ...piece } : null));
}
function squareCoords(square) {
  return { file: 'abcdefgh'.indexOf(square[0]), row: 8 - Number(square[1]) };
}
function getAt(board, square) {
  const { file, row } = squareCoords(square);
  return board[row] && board[row][file] ? board[row][file] : null;
}
function setAt(board, square, piece) {
  const { file, row } = squareCoords(square);
  board[row][file] = piece ? { ...piece } : null;
}
function newBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  setAt(board, 'e1', { type: 'k', color: 'w' });
  setAt(board, 'a2', { type: 'p', color: 'w' });
  setAt(board, 'e2', { type: 'p', color: 'w' });
  setAt(board, 'g1', { type: 'n', color: 'w' });
  setAt(board, 'e8', { type: 'k', color: 'b' });
  setAt(board, 'e7', { type: 'p', color: 'b' });
  setAt(board, 'b8', { type: 'n', color: 'b' });
  return board;
}
function cloneState(state) {
  return { board: cloneBoard(state.board), turn: state.turn, history: state.history.map((m) => ({ ...m })), undo: state.undo.map((s) => ({ board: cloneBoard(s.board), turn: s.turn, move: { ...s.move } })) };
}
function storeState(state) {
  const id = `fake-state-${nextStateId++}`;
  registry.set(id, cloneState(state));
  return id;
}

class FakeChess {
  constructor(fen) {
    const state = fen && registry.has(fen)
      ? cloneState(registry.get(fen))
      : { board: newBoard(), turn: 'w', history: [], undo: [] };
    this._state = state;
    this._id = storeState(state);
  }
  _sync() { this._id = storeState(this._state); }
  fen() { return this._id; }
  turn() { return this._state.turn; }
  board() { return cloneBoard(this._state.board); }
  get(square) { const piece = getAt(this._state.board, square); return piece ? { ...piece } : null; }
  load(fen) {
    if (!registry.has(fen)) return false;
    this._state = cloneState(registry.get(fen));
    this._sync();
    return true;
  }
  _candidateMoves() {
    const b = this._state.board;
    const side = this._state.turn;
    const candidates = [];
    const add = (from, to, san) => {
      const piece = getAt(b, from);
      const target = getAt(b, to);
      if (!piece || piece.color !== side || (target && target.color === side)) return;
      candidates.push({ from, to, color: side, piece: piece.type, ...(target ? { captured: target.type } : {}), flags: target ? 'c' : 'n', san: san || `${piece.type.toUpperCase()}${to}` });
    };
    if (side === 'w') {
      if (getAt(b, 'e2')?.type === 'p') { add('e2', 'e3'); add('e2', 'e4'); }
      if (getAt(b, 'a2')?.type === 'p') add('a2', 'a3');
      if (getAt(b, 'g1')?.type === 'n') { add('g1', 'f3'); add('g1', 'h3'); }
      if (getAt(b, 'e4')?.type === 'p') add('e4', 'e5');
      if (getAt(b, 'f3')?.type === 'n') { add('f3', 'g5'); add('f3', 'h4'); }
    } else {
      if (getAt(b, 'e7')?.type === 'p') { add('e7', 'e6'); add('e7', 'e5'); }
      if (getAt(b, 'b8')?.type === 'n') { add('b8', 'c6'); add('b8', 'a6'); }
      if (getAt(b, 'e5')?.type === 'p') add('e5', 'e4');
      if (getAt(b, 'c6')?.type === 'n') { add('c6', 'd4'); add('c6', 'e5'); }
    }
    return candidates;
  }
  moves(options = {}) {
    let moves = this._candidateMoves();
    if (options.square) moves = moves.filter((move) => move.from === options.square);
    return options.verbose ? moves.map((move) => ({ ...move })) : moves.map((move) => `${move.from}${move.to}`);
  }
  move(input) {
    const move = this._candidateMoves().find((candidate) => candidate.from === input.from && candidate.to === input.to && (!input.promotion || input.promotion === 'q'));
    if (!move) return null;
    this._state.undo.push({ board: cloneBoard(this._state.board), turn: this._state.turn, move: { ...move } });
    setAt(this._state.board, move.from, null);
    setAt(this._state.board, move.to, { type: input.promotion || move.piece, color: move.color });
    this._state.history.push({ ...move });
    this._state.turn = this._state.turn === 'w' ? 'b' : 'w';
    this._sync();
    return { ...move, ...(input.promotion ? { promotion: input.promotion } : {}) };
  }
  undo() {
    const previous = this._state.undo.pop();
    if (!previous) return null;
    this._state.board = previous.board;
    this._state.turn = previous.turn;
    this._state.history.pop();
    this._sync();
    return previous.move;
  }
  history(options = {}) { return options.verbose ? this._state.history.map((m) => ({ ...m })) : this._state.history.map((m) => `${m.from}${m.to}`); }
  pgn() { return this.history().join(' '); }
  load_pgn() { return false; }
  in_check() { return false; }
  in_checkmate() { return false; }
  in_stalemate() { return this._candidateMoves().length === 0; }
  in_draw() { return this.in_stalemate(); }
  in_threefold_repetition() { return false; }
  insufficient_material() { return false; }
  in_fifty_move_rule() { return false; }
  game_over() { return this.in_checkmate() || this.in_stalemate() || this.in_draw(); }
}

module.exports = { FakeChess };
