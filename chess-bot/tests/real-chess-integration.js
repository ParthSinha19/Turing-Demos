'use strict';
const assert = require('node:assert/strict');
const { ChessEngine } = require('../backend/js/engine-adapter.js');

function runRealChessIntegration(ChessClass) {
  const report = [];
  function check(name, fn) { fn(); report.push(name); }

  check('castling is generated and reversible', () => {
    const engine = new ChessEngine({ ChessClass, fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' });
    const castles = engine.legalMoves().filter((move) => move.is_castling).map((move) => move.uci);
    assert.ok(castles.includes('e1g1'));
    assert.ok(castles.includes('e1c1'));
    assert.equal(engine.move('e1g1').is_castling, true);
    assert.equal(engine.get('g1').type, 'k');
    assert.equal(engine.get('f1').type, 'r');
    engine.undo();
    assert.equal(engine.get('e1').type, 'k');
  });

  check('en passant is generated and applied', () => {
    const engine = new ChessEngine({ ChessClass, fen: '8/8/8/3pP3/8/8/8/4K2k w - d6 0 1' });
    const move = engine.legalMoves().find((candidate) => candidate.uci === 'e5d6');
    assert.ok(move);
    assert.equal(move.is_en_passant, true);
    assert.equal(move.is_capture, true);
    engine.move('e5d6');
    assert.equal(engine.get('d5'), null);
    assert.equal(engine.get('d6').type, 'p');
  });

  check('promotion variants are legal and selected promotion is applied', () => {
    const engine = new ChessEngine({ ChessClass, fen: '7k/P7/8/8/8/8/8/7K w - - 0 1' });
    const promotions = engine.legalMoves().filter((move) => move.from === 'a7' && move.to === 'a8');
    assert.deepEqual(new Set(promotions.map((move) => move.promotion)), new Set(['q', 'r', 'b', 'n']));
    const promoted = engine.move('a7a8n');
    assert.equal(promoted.promotion, 'n');
    assert.equal(engine.get('a8').type, 'n');
  });

  check('checkmate and stalemate are distinguished', () => {
    const mate = new ChessEngine({ ChessClass, fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1' });
    assert.equal(mate.isCheckmate(), true);
    assert.equal(mate.status().state, 'checkmate');
    const stale = new ChessEngine({ ChessClass, fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' });
    assert.equal(stale.isStalemate(), true);
    assert.equal(stale.status().state, 'stalemate');
  });

  check('threefold repetition is detected', () => {
    const engine = new ChessEngine({ ChessClass });
    for (const uci of ['g1f3','g8f6','f3g1','f6g8','g1f3','g8f6','f3g1','f6g8']) {
      assert.ok(engine.move(uci), `expected legal move ${uci}`);
    }
    assert.equal(engine.isThreefoldRepetition(), true);
    assert.equal(engine.isDraw(), true);
  });

  check('fifty-move rule is detected', () => {
    const engine = new ChessEngine({ ChessClass, fen: '7k/8/8/8/8/8/8/KR6 w - - 99 51' });
    assert.ok(engine.move('b1b2'));
    assert.equal(engine.isFiftyMoveDraw(), true);
    assert.equal(engine.isDraw(), true);
  });

  check('insufficient material is detected', () => {
    const engine = new ChessEngine({ ChessClass, fen: '8/8/8/8/8/8/4k3/6K1 w - - 0 1' });
    assert.equal(engine.isInsufficientMaterial(), true);
    assert.equal(engine.isDraw(), true);
  });

  return report;
}

module.exports = { runRealChessIntegration };
