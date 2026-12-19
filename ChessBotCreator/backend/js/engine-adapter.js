/*
 * Chess Bot Creator — chess.js compatibility adapter
 *
 * The existing app loads chess.js 0.13.4 as window.Chess. This adapter keeps
 * that no-build integration working while also supporting current chess.js
 * releases when passed in explicitly. The chess rules themselves remain the
 * responsibility of chess.js; this file does not reimplement move legality.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PIECE_VALUES = Object.freeze({ p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 });
  const FILES = 'abcdefgh';

  function method(game, names, fallback) {
    for (const name of names) {
      if (game && typeof game[name] === 'function') return !!game[name]();
    }
    return typeof fallback === 'function' ? !!fallback() : !!fallback;
  }

  function squareToCoords(square) {
    if (typeof square !== 'string' || !/^[a-h][1-8]$/.test(square)) return null;
    return { file: FILES.indexOf(square[0]), rank: Number(square[1]) - 1 };
  }

  function coordsToSquare(file, rank) {
    if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
    return FILES[file] + String(rank + 1);
  }

  function boardToMap(board) {
    const map = Object.create(null);
    for (let row = 0; row < 8; row += 1) {
      for (let file = 0; file < 8; file += 1) {
        const piece = board[row] && board[row][file];
        if (!piece) continue;
        map[FILES[file] + String(8 - row)] = { type: piece.type, color: piece.color };
      }
    }
    return map;
  }

  function isSquareAttacked(board, square, byColor) {
    const target = squareToCoords(square);
    if (!target || !Array.isArray(board) || (byColor !== 'w' && byColor !== 'b')) return false;
    const map = boardToMap(board);
    const sign = byColor === 'w' ? 1 : -1;

    for (const [fromSquare, piece] of Object.entries(map)) {
      if (piece.color !== byColor) continue;
      const from = squareToCoords(fromSquare);
      const dx = target.file - from.file;
      const dy = target.rank - from.rank;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (piece.type === 'p') {
        if (absX === 1 && dy === sign) return true;
        continue;
      }
      if (piece.type === 'n') {
        if ((absX === 1 && absY === 2) || (absX === 2 && absY === 1)) return true;
        continue;
      }
      if (piece.type === 'k') {
        if (Math.max(absX, absY) === 1) return true;
        continue;
      }

      const diagonal = absX === absY && absX > 0;
      const straight = (dx === 0) !== (dy === 0);
      const canSlide = (piece.type === 'q' && (diagonal || straight)) || (piece.type === 'r' && straight) || (piece.type === 'b' && diagonal);
      if (!canSlide) continue;

      const stepX = Math.sign(dx);
      const stepY = Math.sign(dy);
      let file = from.file + stepX;
      let rank = from.rank + stepY;
      let blocked = false;
      while (file !== target.file || rank !== target.rank) {
        const sq = coordsToSquare(file, rank);
        if (sq && map[sq]) { blocked = true; break; }
        file += stepX;
        rank += stepY;
      }
      if (!blocked) return true;
    }
    return false;
  }

  function normalizeMove(move) {
    if (!move) return null;
    const flags = String(move.flags || '');
    const isCapture = !!move.captured || flags.includes('c') || flags.includes('e');
    const isEnPassant = flags.includes('e');
    const isCastle = flags.includes('k') || flags.includes('q') || /^O-O/.test(move.san || '');
    const uci = String(move.from || '') + String(move.to || '') + (move.promotion || '');
    return Object.freeze({
      from: move.from,
      to: move.to,
      uci,
      san: move.san || '',
      color: move.color || null,
      piece: move.piece || null,
      captured: move.captured || null,
      promotion: move.promotion || null,
      flags,
      is_capture: isCapture,
      is_en_passant: isEnPassant,
      is_castling: isCastle,
      is_promotion: !!move.promotion || flags.includes('p')
    });
  }

  function parseUci(uci) {
    if (typeof uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbnQRBN]?$/.test(uci)) {
      throw new TypeError('Move must be UCI text such as "e2e4" or "a7a8q".');
    }
    return {
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci.length === 5 ? { promotion: uci[4].toLowerCase() } : {})
    };
  }

  class ChessEngine {
    constructor(options = {}) {
      const ChessClass = options.ChessClass || (typeof globalThis !== 'undefined' && globalThis.Chess);
      if (typeof ChessClass !== 'function') {
        throw new Error('Chess.js is not loaded. Load chess.js before the Chess Bot Creator backend, or pass options.ChessClass.');
      }
      this.ChessClass = ChessClass;
      this._game = options.fen ? new ChessClass(options.fen) : new ChessClass();
      this._initialFen = options.fen || this._game.fen();
      if (options.pgn) this.loadPgn(options.pgn);
    }

    fen() { return this._game.fen(); }
    turn() { return this._game.turn(); }
    board() { return this._game.board(); }
    get(square) { return this._game.get(square); }
    legalMoves(options = {}) {
      const args = { verbose: true };
      if (options.square) args.square = options.square;
      return this._game.moves(args).map(normalizeMove).filter(Boolean);
    }

    move(moveInput) {
      const input = typeof moveInput === 'string' ? parseUci(moveInput) : moveInput;
      if (!input || typeof input !== 'object') throw new TypeError('Move must be a UCI string or a {from, to, promotion?} object.');
      try {
        const result = this._game.move({ from: input.from, to: input.to, ...(input.promotion ? { promotion: String(input.promotion).toLowerCase() } : {}) });
        return normalizeMove(result);
      } catch (_) {
        // chess.js 0.13.x throws for illegal moves; newer releases may return null.
        // Keep the adapter contract stable across both behaviours.
        return null;
      }
    }

    undo() {
      const result = this._game.undo();
      return normalizeMove(result);
    }

    reset() {
      this._game = new this.ChessClass(this._initialFen);
      return this;
    }

    loadFen(fen) {
      if (typeof fen !== 'string') throw new TypeError('FEN must be a string.');
      const result = this._game.load(fen);
      this._initialFen = fen;
      return result !== false;
    }

    loadPgn(pgn) {
      if (typeof pgn !== 'string') throw new TypeError('PGN must be a string.');
      let result;
      if (typeof this._game.loadPgn === 'function') result = this._game.loadPgn(pgn);
      else if (typeof this._game.load_pgn === 'function') result = this._game.load_pgn(pgn);
      else throw new Error('This chess.js version does not expose PGN loading.');
      return result !== false;
    }

    pgn() { return this._game.pgn(); }

    history() {
      try {
        return this._game.history({ verbose: true }).map(normalizeMove).filter(Boolean);
      } catch (_) {
        return this._game.history().slice();
      }
    }

    replay(moves, options = {}) {
      if (!Array.isArray(moves)) throw new TypeError('Replay expects an array of UCI strings or move objects.');
      const replayEngine = new ChessEngine({ ChessClass: this.ChessClass, fen: options.fen || this._initialFen });
      const applied = [];
      for (let index = 0; index < moves.length; index += 1) {
        try {
          const move = replayEngine.move(moves[index]);
          if (!move) throw new Error('Illegal move.');
          applied.push(move);
        } catch (error) {
          return { ok: false, index, applied, error: error.message, engine: replayEngine };
        }
      }
      return { ok: true, applied, engine: replayEngine };
    }

    isCheck() { return method(this._game, ['isCheck', 'in_check']); }
    isCheckmate() { return method(this._game, ['isCheckmate', 'in_checkmate']); }
    isStalemate() { return method(this._game, ['isStalemate', 'in_stalemate']); }
    isThreefoldRepetition() { return method(this._game, ['isThreefoldRepetition', 'in_threefold_repetition']); }
    isInsufficientMaterial() { return method(this._game, ['isInsufficientMaterial', 'insufficient_material']); }
    isFiftyMoveDraw() {
      for (const name of ['isDrawByFiftyMoves', 'in_fifty_move_rule']) {
        if (this._game && typeof this._game[name] === 'function') return !!this._game[name]();
      }
      const halfMoveClock = Number(this.fen().split(' ')[4] || 0);
      return halfMoveClock >= 100;
    }
    isDraw() { return method(this._game, ['isDraw', 'in_draw']); }
    isGameOver() { return method(this._game, ['isGameOver', 'game_over']); }

    status() {
      if (this.isCheckmate()) return { state: 'checkmate', gameOver: true, inCheck: false, winner: this.turn() === 'w' ? 'b' : 'w', message: 'Checkmate' };
      if (this.isStalemate()) return { state: 'stalemate', gameOver: true, inCheck: false, winner: null, message: 'Stalemate — the game is a draw' };
      if (this.isThreefoldRepetition()) return { state: 'draw-repetition', gameOver: true, inCheck: false, winner: null, message: 'Draw by threefold repetition' };
      if (this.isFiftyMoveDraw()) return { state: 'draw-fifty-move', gameOver: true, inCheck: false, winner: null, message: 'Draw by the fifty-move rule' };
      if (this.isInsufficientMaterial()) return { state: 'draw-insufficient-material', gameOver: true, inCheck: false, winner: null, message: 'Draw by insufficient material' };
      if (this.isDraw()) return { state: 'draw', gameOver: true, inCheck: false, winner: null, message: 'Draw' };
      if (this.isGameOver()) return { state: 'game-over', gameOver: true, inCheck: false, winner: null, message: 'Game over' };
      if (this.isCheck()) return { state: 'check', gameOver: false, inCheck: true, winner: null, message: 'King in check' };
      return { state: 'active', gameOver: false, inCheck: false, winner: null, message: this.turn() === 'w' ? 'White to move' : 'Black to move' };
    }

    fork() { return new ChessEngine({ ChessClass: this.ChessClass, fen: this.fen() }); }

    threatenedPieces(color) {
      const board = this.board();
      const enemy = color === 'w' ? 'b' : 'w';
      const map = boardToMap(board);
      return Object.entries(map)
        .filter(([square, piece]) => piece.color === color && isSquareAttacked(board, square, enemy))
        .map(([square, piece]) => ({ square, type: piece.type, color: piece.color, value: PIECE_VALUES[piece.type] || 0 }));
    }

    analyzeLegalMoves() {
      const board = this.board();
      const mover = this.turn();
      const enemy = mover === 'w' ? 'b' : 'w';
      const map = boardToMap(board);
      const threatenedBefore = new Set(this.threatenedPieces(mover).map((piece) => piece.square));
      return this.legalMoves().map((move) => {
        const fromPiece = map[move.from];
        const post = this.fork();
        post.move(move.uci);
        const postBoard = post.board();
        const destinationAttacked = isSquareAttacked(postBoard, move.to, enemy);
        const destinationProtected = isSquareAttacked(postBoard, move.to, mover);
        const resultingPiece = post.get(move.to);
        const capturedValue = move.captured ? (PIECE_VALUES[move.captured] || 0) : 0;
        const movingValue = fromPiece ? (PIECE_VALUES[fromPiece.type] || 0) : 0;
        return Object.freeze({
          ...move,
          moving_piece_value: movingValue,
          captured_piece_value: capturedValue,
          piece_under_threat: threatenedBefore.has(move.from),
          is_safe: !destinationAttacked,
          destination_attacked: destinationAttacked,
          destination_protected: destinationProtected,
          resulting_piece: resultingPiece ? { type: resultingPiece.type, color: resultingPiece.color } : null,
          gives_check: post.isCheck()
        });
      });
    }

    snapshot(options = {}) {
      const board = this.board();
      const pieces = [];
      const map = boardToMap(board);
      for (const [square, piece] of Object.entries(map)) pieces.push({ square, ...piece, value: PIECE_VALUES[piece.type] || 0 });
      const legalMoves = options.analyze === false ? this.legalMoves() : this.analyzeLegalMoves();
      return {
        fen: this.fen(),
        turn: this.turn(),
        board: map,
        board_rows: board.map((row) => row.map((piece) => piece ? { type: piece.type, color: piece.color } : null)),
        pieces,
        legal_moves: legalMoves,
        in_check: this.isCheck(),
        status: this.status(),
        move_number: Number(this.fen().split(' ')[5] || 1),
        history_length: this.history().length
      };
    }
  }

  return Object.freeze({
    ChessEngine,
    PIECE_VALUES,
    squareToCoords,
    coordsToSquare,
    boardToMap,
    isSquareAttacked,
    normalizeMove,
    parseUci
  });
});
