'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { FakeChess } = require('./fake-chess.js');
const backend = require('../backend/js/index.js');
const { Engine, API, Bots, Blocks, Workshop, Python, Simulation } = backend;

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    process.stdout.write(`✓ ${name}\n`);
  } catch (error) {
    failed += 1;
    process.stderr.write(`✗ ${name}\n  ${error.stack || error}\n`);
  }
}
async function testAsync(name, fn) {
  try {
    await fn();
    passed += 1;
    process.stdout.write(`✓ ${name}\n`);
  } catch (error) {
    failed += 1;
    process.stderr.write(`✗ ${name}\n  ${error.stack || error}\n`);
  }
}

const engine = new Engine.ChessEngine({ ChessClass: FakeChess });

test('engine adapter exposes legal, verbose moves', () => {
  const moves = engine.legalMoves();
  assert.ok(moves.length >= 3);
  assert.ok(moves.some((move) => move.uci === 'e2e4'));
  assert.equal(moves[0].is_capture, false);
});

test('engine applies, undoes and replays UCI moves', () => {
  const move = engine.move('e2e4');
  assert.equal(move.uci, 'e2e4');
  assert.equal(engine.turn(), 'b');
  assert.equal(engine.undo().uci, 'e2e4');
  assert.equal(engine.turn(), 'w');
  const replay = engine.replay(['e2e4', 'e7e5', 'g1f3']);
  assert.equal(replay.ok, true);
  assert.equal(replay.applied.length, 3);
  assert.equal(replay.engine.turn(), 'b');
});

test('engine adapter converts chess.js illegal-move exceptions into null', () => {
  class ThrowingChess extends FakeChess {
    move(input) {
      const result = super.move(input);
      if (!result) throw new Error('Invalid move');
      return result;
    }
  }
  const throwingEngine = new Engine.ChessEngine({ ChessClass: ThrowingChess });
  assert.equal(throwingEngine.move('e2e8'), null);
  assert.equal(throwingEngine.turn(), 'w');
});

test('engine reset returns to the supplied initial FEN', () => {
  engine.move('e2e4');
  engine.reset();
  assert.equal(engine.turn(), 'w');
  assert.ok(engine.legalMoves().some((move) => move.uci === 'e2e4'));
});

test('attack-map helper detects rook, pawn and knight attacks', () => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[0][0] = { type: 'r', color: 'w' }; // a8
  board[1][2] = { type: 'p', color: 'w' }; // c7 attacks b8,d8
  board[6][5] = { type: 'n', color: 'b' }; // f2 attacks d1,d3,e4,g4,h1,h3,e0,g0
  assert.equal(Engine.isSquareAttacked(board, 'a4', 'w'), true);
  assert.equal(Engine.isSquareAttacked(board, 'b8', 'w'), true);
  assert.equal(Engine.isSquareAttacked(board, 'e4', 'b'), true);
  assert.equal(Engine.isSquareAttacked(board, 'h7', 'w'), false);
});

test('attack-map helper terminates when a queen is not aligned with the target', () => {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null));
  board[0][3] = { type: 'q', color: 'w' }; // d8
  assert.equal(Engine.isSquareAttacked(board, 'e6', 'w'), false); // knight-jump away, not on a line
  assert.equal(Engine.isSquareAttacked(board, 'd1', 'w'), true);
});

test('context is immutable and exposes serialisable position fields', () => {
  const context = API.createContext(engine);
  assert.equal(Object.isFrozen(context), true);
  assert.equal(Object.isFrozen(context.position), true);
  assert.equal(context.toJSON().turn, 'w');
  assert.ok(context.position.legal_moves.length > 0);
  assert.equal(context.pieceAt('e2').type, 'p');
});

test('shared API rejects a move that is not legal in the current context', () => {
  const context = API.createContext(engine);
  assert.equal(API.validateUci(context, 'e2e4').ok, true);
  assert.equal(API.validateUci(context, 'e2e8').ok, false);
});

test('basic bot supports strategy settings and legal random mode', () => {
  const context = API.createContext(engine);
  const bot = new Bots.BasicBot({ settings: { randomLegalMove: true }, random: () => 0 });
  const move = bot.chooseMove(context);
  assert.ok(context.legalMoves.some((item) => item.uci === move));
});

test('strategic bot scores candidate moves and returns a legal choice', () => {
  const context = API.createContext(engine);
  const bot = new Bots.StrategicBot({ random: () => 0 });
  const move = bot.chooseMove(context);
  assert.ok(context.legalMoves.some((item) => item.uci === move));
});

test('block program validates IF/ELSE, AND/OR, REPEAT and strategy blocks', () => {
  const program = {
    type: 'program', version: 1,
    blocks: [{
      type: 'if',
      condition: { type: 'and', conditions: [
        { type: 'condition', name: 'pieceUnderThreat' },
        { type: 'condition', name: 'moveIsSafe' }
      ] },
      then: [{ type: 'strategy', strategy: 'moveToSafety' }],
      else: [{
        type: 'if',
        condition: { type: 'or', conditions: [
          { type: 'condition', name: 'moveIsCapture' },
          { type: 'condition', name: 'givesCheck' }
        ] },
        then: [{ type: 'repeat', times: 2, blocks: [{ type: 'strategy', strategy: 'preferSafeCaptures' }] }],
        else: [{ type: 'strategy', strategy: 'moveToCenter' }]
      }]
    }]
  };
  assert.equal(Blocks.validateProgram(program).ok, true);
  const bot = new Blocks.BlockProgramBot({ program });
  const context = API.createContext(engine);
  const result = bot.test(context);
  assert.equal(result.ok, true);
  assert.ok(context.legalMoves.some((item) => item.uci === result.move.uci));
  assert.ok(result.trace.length > 0);
});

test('block program rejects unsafe repeat counts and unknown strategies', () => {
  const result = Blocks.validateProgram({
    type: 'program', version: 1,
    blocks: [{ type: 'repeat', times: 500, blocks: [{ type: 'strategy', strategy: 'invented' }] }]
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length >= 2);
});

test('Bare-Bones rule builder compiles AND/OR/NOT, THEN/ELSE and bounded REPEAT blocks', () => {
  const compiled = Workshop.compileBarebonesProgram({
    barebonesOrder: ['Capture best piece', 'Protect king'],
    structuredRules: [
      { conditionA: 'pieceUnderThreat', logic: 'and', conditionB: 'moveIsSafe', thenStrategy: 'moveToSafety', elseStrategy: 'moveToCenter', repeat: 2, priority: 9 },
      { conditionA: 'moveIsCapture', logic: 'not', conditionB: '', thenStrategy: 'preferChecks', elseStrategy: '', repeat: 1, priority: 6 },
      { conditionA: 'moveIsCapture', logic: 'or', conditionB: 'givesCheck', thenStrategy: 'preferSafeCaptures', elseStrategy: 'preferLowRisk', repeat: 3, priority: 4 }
    ]
  });
  assert.equal(compiled.validation.ok, true);
  assert.equal(compiled.program.blocks.length, 5);
  assert.equal(compiled.program.blocks[0].condition.type, 'and');
  assert.equal(compiled.program.blocks[0].then[0].type, 'repeat');
  assert.equal(compiled.program.blocks[1].condition.type, 'not');
  assert.equal(compiled.program.blocks[1].then[0].times, 1, 'REPEAT 1 remains an explicit repeat block.');
  assert.equal(compiled.program.blocks[2].condition.type, 'or');
  const bot = new Blocks.BlockProgramBot({ program: compiled.program });
  const result = bot.test(API.createContext(new Engine.ChessEngine({ ChessClass: FakeChess })));
  assert.equal(result.ok, true);
  assert.ok(result.move);
  assert.ok(result.trace.some((line) => line.includes('IF matched')));
});

test('Bare-Bones compiler rejects unrecognised chips, conditions and unbounded repeats', () => {
  assert.throws(() => Workshop.compileBarebonesProgram({ barebonesOrder: ['Make up a move'] }), /Unknown strategy chip/);
  assert.throws(() => Workshop.compileBarebonesProgram({ structuredRules: [{ conditionA: 'fakeCondition', logic: 'and', conditionB: 'moveIsSafe', thenStrategy: 'moveToSafety', repeat: 1, priority: 8 }] }), /Unknown rule condition/);
  assert.throws(() => Workshop.compileBarebonesProgram({ structuredRules: [{ conditionA: 'pieceUnderThreat', logic: 'not', thenStrategy: 'moveToSafety', repeat: 6, priority: 8 }] }), /REPEAT must be between 1 and 5/);
});

test('minimax bot uses alpha-beta search and returns a legal move', () => {
  const context = API.createContext(engine);
  const bot = new Bots.MinimaxBot({ depth: 2, maxNodes: 300, timeLimitMs: 500, random: () => 0 });
  const move = bot.chooseMove(context);
  assert.ok(context.legalMoves.some((item) => item.uci === move));
  assert.ok(bot.lastSearchStats.nodes > 0);
});

test('bot factory creates the requested level', () => {
  const basic = Simulation.createBotFromProfile({ level: 'basic', settings: { preferCaptures: true } });
  const block = Simulation.createBotFromProfile({ mode: 'barebones', program: { type: 'program', version: 1, blocks: [] } });
  const python = Simulation.createBotFromProfile({ mode: 'programmer', code: 'def choose_move(position): return position["legal_moves"][0]["uci"]' });
  assert.equal(basic.kind, 'basic');
  assert.equal(block.kind, 'block');
  assert.equal(python.kind, 'python');
});

(async () => {
  await testAsync('Python client accepts a server-selected legal move', async () => {
    const context = API.createContext(engine);
    const bot = new Python.PythonBot({
      code: 'def choose_move(position): return position["legal_moves"][0]["uci"]',
      fetch: async (_url, request) => {
        const data = JSON.parse(request.body);
        return { ok: true, json: async () => ({ ok: true, move: data.position.legal_moves[0].uci, output: 'tested' }) };
      }
    });
    const move = await bot.chooseMove(context);
    assert.ok(context.legalMoves.some((item) => item.uci === move));
    assert.equal(bot.lastOutput, 'tested');
  });

  await testAsync('Python client rejects a server response outside the legal list', async () => {
    const context = API.createContext(engine);
    const bot = new Python.PythonBot({
      code: 'def choose_move(position): return "e2e8"',
      fetch: async () => ({ ok: true, json: async () => ({ ok: true, move: 'e2e8' }) })
    });
    await assert.rejects(() => bot.chooseMove(context), /not a legal move/);
  });

  await testAsync('match runner validates every bot move and records a replay', async () => {
    const result = await Simulation.playMatch({
      EngineClass: Engine.ChessEngine,
      ChessClass: FakeChess,
      white: new Bots.RandomBot({ random: () => 0 }),
      black: new Bots.RandomBot({ random: () => 0 }),
      maxPlies: 6
    });
    assert.equal(result.plies, 6);
    assert.equal(result.termination, 'move-limit');
    assert.equal(result.history.length, 6);
    assert.ok(result.finalFen);
  });

  await testAsync('human-vs-bot orchestration accepts human input and bot responses through the same engine', async () => {
    const bot = new Bots.RandomBot({ id: 'opponent', random: () => 0 });
    const result = await Simulation.playHumanVsBot({
      ChessClass: FakeChess,
      bot,
      humanColor: 'w',
      getHumanMove: async (context) => context.legalMoves[0].uci,
      maxPlies: 4
    });
    assert.equal(result.plies, 4);
    assert.equal(result.termination, 'move-limit');
    assert.equal(result.history[0].actor, 'human');
    assert.equal(result.history[1].actor, 'bot');
    assert.equal(result.history[1].botId, 'opponent');
  });

  await testAsync('human-vs-bot rejects an invalid human move without changing the board', async () => {
    const result = await Simulation.playHumanVsBot({
      ChessClass: FakeChess,
      bot: new Bots.RandomBot({ random: () => 0 }),
      humanColor: 'w',
      getHumanMove: async () => 'e2e8'
    });
    assert.equal(result.ok, false);
    assert.equal(result.termination, 'invalid-human-move');
    assert.equal(result.plies, 0);
    assert.match(result.error, /not a legal move/);
  });

  await testAsync('round-robin tournament swaps colours and creates standings', async () => {
    const bots = [new Bots.RandomBot({ random: () => 0 }), new Bots.BasicBot({ random: () => 0 })];
    const result = await Simulation.runRoundRobin({ bots, gamesPerPair: 2, ChessClass: FakeChess, maxPlies: 4 });
    assert.equal(result.gamesPlayed, 2);
    assert.equal(result.matches[0].white, bots[0].id);
    assert.equal(result.matches[1].white, bots[1].id);
    assert.equal(result.standings.length, 2);
  });

  let ChessClass = null;
  let chessSource = 'installed chess.js package';
  try {
    const chessModule = require('chess.js');
    ChessClass = chessModule.Chess || chessModule;
  } catch (_) {
    // GitHub Pages uses the committed browser bundle. Load that same file when
    // the optional npm development dependency is not installed (for example offline).
    try {
      const browserContext = { window: {} };
      const vendoredChess = fs.readFileSync(path.join(__dirname, '../vendor/chess.min.js'), 'utf8');
      vm.runInNewContext(vendoredChess, browserContext, { timeout: 1000, filename: 'vendor/chess.min.js' });
      ChessClass = browserContext.window.Chess;
      chessSource = 'vendored browser chess.js';
    } catch (error) {
      process.stderr.write(`Could not load the vendored chess.js engine: ${error.stack || error}\n`);
    }
  }
  if (typeof ChessClass !== 'function') {
    failed += 1;
    process.stderr.write('✗ real chess.js integration: no usable chess.js engine found\n');
  } else {
    try {
      const real = new Engine.ChessEngine({ ChessClass });
      const legal = new Set(real.legalMoves().map((move) => move.uci));
      assert.ok(legal.has('e2e4'));
      assert.ok(legal.has('g1f3'));
      real.move('e2e4'); real.move('e7e5'); real.move('g1f3');
      assert.equal(real.history().length, 3);
      assert.equal(real.undo().uci, 'g1f3');
      process.stdout.write(`✓ ${chessSource} smoke test (start moves and undo)\n`);
      passed += 1;
      const { runRealChessIntegration } = require('./real-chess-integration.js');
      const checks = runRealChessIntegration(ChessClass);
      for (const name of checks) {
        process.stdout.write(`✓ ${chessSource}: ${name}\n`);
        passed += 1;
      }
    } catch (error) {
      failed += 1;
      process.stderr.write(`✗ real chess.js integration\n  ${error.stack || error}\n`);
    }
  }

  process.stdout.write(`\nJavaScript tests: ${passed} passed, ${failed} failed.\n`);
  process.exitCode = failed ? 1 : 0;
})();
