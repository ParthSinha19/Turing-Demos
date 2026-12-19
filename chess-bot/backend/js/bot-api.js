/* Shared, read-only contract supplied to every bot implementation. */
(function (root, factory) {
  const engineApi = typeof module === 'object' && module.exports ? require('./engine-adapter.js') : root.ChessBotEngine;
  const api = factory(engineApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotAPI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (EngineAPI) {
  'use strict';
  if (!EngineAPI) throw new Error('Load engine-adapter.js before bot-api.js.');

  const INTERNAL_ENGINE = Symbol.for('chess-bot-creator.engine');

  function deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
    return value;
  }

  function createContext(engine, options = {}) {
    if (!engine || typeof engine.snapshot !== 'function') throw new TypeError('createContext expects a ChessEngine.');
    const position = deepFreeze(engine.snapshot({ analyze: options.analyze !== false }));
    const context = {
      apiVersion: '1.0',
      position,
      legalMoves: position.legal_moves,
      getTurn: () => position.turn,
      getFen: () => position.fen,
      pieceAt: (square) => position.board[square] || null,
      getPieces: (color) => position.pieces.filter((piece) => !color || piece.color === color),
      fork: () => createContext(engine.fork(), options),
      toJSON: () => ({
        fen: position.fen,
        turn: position.turn,
        board: position.board,
        pieces: position.pieces,
        legal_moves: position.legal_moves,
        in_check: position.in_check,
        status: position.status,
        move_number: position.move_number
      })
    };
    Object.defineProperty(context, INTERNAL_ENGINE, { value: engine, enumerable: false, configurable: false, writable: false });
    return Object.freeze(context);
  }

  function getInternalEngine(context) {
    return context && context[INTERNAL_ENGINE] ? context[INTERNAL_ENGINE] : null;
  }

  function validateUci(context, candidate) {
    const uci = typeof candidate === 'string' ? candidate : (candidate && (candidate.uci || candidate.move));
    if (typeof uci !== 'string') return { ok: false, error: 'Bot must return a UCI move string, for example "e2e4".' };
    const legal = context.legalMoves.find((move) => move.uci === uci);
    return legal ? { ok: true, move: legal } : { ok: false, error: `The bot returned ${uci}, which is not a legal move in this position.` };
  }

  return Object.freeze({ createContext, getInternalEngine, validateUci, deepFreeze, INTERNAL_ENGINE });
});
