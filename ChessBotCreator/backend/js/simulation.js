/* Headless match runner, bot registry and tournament evaluation. */
(function (root, factory) {
  const engineApi = typeof module === 'object' && module.exports ? require('./engine-adapter.js') : root.ChessBotEngine;
  const botApi = typeof module === 'object' && module.exports ? require('./bot-api.js') : root.ChessBotAPI;
  const botsApi = typeof module === 'object' && module.exports ? require('./bots.js') : root.ChessBotBots;
  const blocksApi = typeof module === 'object' && module.exports ? require('./block-interpreter.js') : root.ChessBotBlocks;
  const pythonApi = typeof module === 'object' && module.exports ? require('./python-client.js') : root.ChessBotPython;
  const api = factory(engineApi, botApi, botsApi, blocksApi, pythonApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotSimulation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (EngineAPI, BotAPI, Bots, Blocks, Python) {
  'use strict';
  if (!EngineAPI || !BotAPI || !Bots || !Blocks || !Python) throw new Error('Load the Chess Bot Creator backend modules before simulation.js.');

  class BotRegistry {
    constructor() { this._bots = new Map(); }
    register(bot) {
      if (!bot || typeof bot.id !== 'string' || typeof bot.chooseMove !== 'function') throw new TypeError('A bot needs an id and chooseMove(context).');
      this._bots.set(bot.id, bot);
      return bot;
    }
    get(id) { return this._bots.get(id) || null; }
    list() { return [...this._bots.values()]; }
    remove(id) { return this._bots.delete(id); }
  }

  function createBotFromProfile(profile = {}, options = {}) {
    const requestedLevel = profile.level || profile.mode || 'basic';
    const level = ({ assisted: 'basic', barebones: 'blocks', programmer: 'python', block: 'blocks' })[requestedLevel] || requestedLevel;
    if (level === 'basic') {
      return new Bots.BasicBot({
        id: profile.id || 'my-bot',
        name: profile.name || 'My Bot',
        settings: profile.settings || profile.choices || {},
        random: options.random
      });
    }
    if (level === 'blocks') {
      return new Blocks.BlockProgramBot({
        id: profile.id || 'block-bot',
        name: profile.name || 'My Block Bot',
        program: profile.program,
        fallback: profile.fallback
      });
    }
    if (level === 'python') {
      return new Python.PythonBot({
        id: profile.id || 'python-bot',
        name: profile.name || 'My Python Bot',
        code: profile.code,
        endpoint: profile.endpoint,
        timeoutMs: profile.timeoutMs,
        fetch: options.fetch
      });
    }
    if (level === 'strategic') return new Bots.StrategicBot({ ...profile, random: options.random });
    if (level === 'minimax') return new Bots.MinimaxBot({ ...profile, random: options.random });
    if (level === 'random') return new Bots.RandomBot({ ...profile, random: options.random });
    throw new Error(`Unknown bot profile level: ${level}`);
  }

  function normaliseResult(result, context) {
    return BotAPI.validateUci(context, result);
  }

  async function playMatch(options = {}) {
    const EngineClass = options.EngineClass || EngineAPI.ChessEngine;
    const engine = options.engine || new EngineClass({ ...(options.ChessClass ? { ChessClass: options.ChessClass } : {}), ...(options.fen ? { fen: options.fen } : {}) });
    const white = options.white;
    const black = options.black;
    if (!white || !black) throw new TypeError('playMatch needs a white bot and a black bot.');
    const maxPlies = Math.max(1, Math.min(1000, Number(options.maxPlies) || 240));
    const history = [];
    const started = Date.now();
    let aborted = false;

    for (let ply = 0; ply < maxPlies && !engine.status().gameOver; ply += 1) {
      if (options.signal && options.signal.aborted) { aborted = true; break; }
      const color = engine.turn();
      const bot = color === 'w' ? white : black;
      const context = BotAPI.createContext(engine);
      const rawChoice = await bot.chooseMove(context, { ply, color, signal: options.signal });
      const checked = normaliseResult(rawChoice, context);
      if (!checked.ok) {
        return {
          ok: false,
          result: color === 'w' ? '0-1' : '1-0',
          termination: 'illegal-bot-move',
          error: `${bot.name || bot.id}: ${checked.error}`,
          winner: color === 'w' ? 'b' : 'w',
          history,
          finalFen: engine.fen(),
          plies: history.length,
          elapsedMs: Date.now() - started
        };
      }
      const applied = engine.move(checked.move.uci);
      if (!applied) {
        return { ok: false, result: '1/2-1/2', termination: 'engine-rejected-move', error: `The engine rejected ${checked.move.uci}.`, history, finalFen: engine.fen(), plies: history.length };
      }
      const record = {
        ply: history.length + 1,
        moveNumber: Math.ceil((history.length + 1) / 2),
        color,
        botId: bot.id,
        botName: bot.name || bot.id,
        ...applied,
        explanation: typeof bot.explain === 'function' ? bot.explain(applied, context) : ''
      };
      history.push(record);
      if (typeof options.onPly === 'function') await options.onPly(record, engine.snapshot({ analyze: false }));
    }

    const status = engine.status();
    let result = '1/2-1/2';
    let winner = null;
    let termination = status.state;
    if (status.state === 'checkmate') {
      winner = status.winner;
      result = winner === 'w' ? '1-0' : '0-1';
    } else if (!status.gameOver && history.length >= maxPlies) {
      termination = 'move-limit';
    } else if (aborted) {
      termination = 'aborted';
    }
    return {
      ok: !aborted,
      result,
      termination,
      winner,
      history,
      finalFen: engine.fen(),
      finalPgn: engine.pgn(),
      plies: history.length,
      elapsedMs: Date.now() - started,
      status
    };
  }

  /*
   * Human-vs-Bot orchestration. The UI supplies getHumanMove so it can wait
   * for a click/tap/keyboard choice without placing rendering code in backend.
   * The callback returns a UCI string; the shared validator and chess engine
   * still own legality and state changes.
   */
  async function playHumanVsBot(options = {}) {
    const EngineClass = options.EngineClass || EngineAPI.ChessEngine;
    const engine = options.engine || new EngineClass({ ...(options.ChessClass ? { ChessClass: options.ChessClass } : {}), ...(options.fen ? { fen: options.fen } : {}) });
    const bot = options.bot;
    const humanColor = options.humanColor === 'b' ? 'b' : 'w';
    const getHumanMove = options.getHumanMove;
    if (!bot || typeof bot.chooseMove !== 'function') throw new TypeError('playHumanVsBot needs a bot with chooseMove(context).');
    if (typeof getHumanMove !== 'function') throw new TypeError('playHumanVsBot needs getHumanMove(context, turnInfo).');
    const maxPlies = Math.max(1, Math.min(1000, Number(options.maxPlies) || 240));
    const history = [];
    const started = Date.now();
    let aborted = false;

    for (let ply = 0; ply < maxPlies && !engine.status().gameOver; ply += 1) {
      if (options.signal && options.signal.aborted) { aborted = true; break; }
      const color = engine.turn();
      const context = BotAPI.createContext(engine);
      const isHuman = color === humanColor;
      const actor = isHuman ? 'human' : 'bot';
      let rawChoice;
      if (isHuman) {
        rawChoice = await getHumanMove(context, { ply, color, signal: options.signal });
        if (rawChoice == null) { aborted = true; break; }
      } else {
        rawChoice = await bot.chooseMove(context, { ply, color, signal: options.signal });
      }

      const checked = normaliseResult(rawChoice, context);
      if (!checked.ok) {
        return {
          ok: false,
          result: isHuman ? null : (color === 'w' ? '0-1' : '1-0'),
          termination: isHuman ? 'invalid-human-move' : 'illegal-bot-move',
          error: `${isHuman ? 'Human' : (bot.name || bot.id)}: ${checked.error}`,
          winner: isHuman ? null : (color === 'w' ? 'b' : 'w'),
          history,
          finalFen: engine.fen(),
          plies: history.length,
          elapsedMs: Date.now() - started
        };
      }
      const applied = engine.move(checked.move.uci);
      if (!applied) {
        return { ok: false, result: null, termination: 'engine-rejected-move', error: `The engine rejected ${checked.move.uci}.`, history, finalFen: engine.fen(), plies: history.length };
      }
      const record = {
        ply: history.length + 1,
        moveNumber: Math.ceil((history.length + 1) / 2),
        color,
        actor,
        botId: isHuman ? null : bot.id,
        botName: isHuman ? 'Human' : (bot.name || bot.id),
        ...applied,
        explanation: isHuman ? 'Human player move.' : (typeof bot.explain === 'function' ? bot.explain(applied, context) : '')
      };
      history.push(record);
      if (typeof options.onPly === 'function') await options.onPly(record, engine.snapshot({ analyze: false }));
    }

    const status = engine.status();
    let result = '1/2-1/2';
    let winner = null;
    let termination = status.state;
    if (status.state === 'checkmate') {
      winner = status.winner;
      result = winner === 'w' ? '1-0' : '0-1';
    } else if (!status.gameOver && history.length >= maxPlies) {
      termination = 'move-limit';
    } else if (aborted) {
      termination = 'aborted';
    }
    return {
      ok: !aborted,
      result,
      termination,
      winner,
      history,
      finalFen: engine.fen(),
      finalPgn: engine.pgn(),
      plies: history.length,
      elapsedMs: Date.now() - started,
      status
    };
  }

  async function runRoundRobin(options = {}) {
    const bots = options.bots || [];
    if (bots.length < 2) throw new TypeError('Round-robin tournaments need at least two bots.');
    const gamesPerPair = Math.max(1, Math.min(10, Number(options.gamesPerPair) || 2));
    const rows = new Map(bots.map((bot) => [bot.id, { id: bot.id, name: bot.name || bot.id, played: 0, wins: 0, draws: 0, losses: 0, points: 0, whiteWins: 0, blackWins: 0, plies: 0 }]));
    const matches = [];
    for (let i = 0; i < bots.length; i += 1) {
      for (let j = i + 1; j < bots.length; j += 1) {
        for (let gameIndex = 0; gameIndex < gamesPerPair; gameIndex += 1) {
          const flip = gameIndex % 2 === 1;
          const white = flip ? bots[j] : bots[i];
          const black = flip ? bots[i] : bots[j];
          const match = await playMatch({ ...options, white, black, onPly: undefined });
          matches.push({ white: white.id, black: black.id, ...match });
          const whiteRow = rows.get(white.id);
          const blackRow = rows.get(black.id);
          whiteRow.played += 1; blackRow.played += 1;
          whiteRow.plies += match.plies || 0; blackRow.plies += match.plies || 0;
          if (match.result === '1-0') {
            whiteRow.wins += 1; whiteRow.whiteWins += 1; whiteRow.points += 1;
            blackRow.losses += 1;
          } else if (match.result === '0-1') {
            blackRow.wins += 1; blackRow.blackWins += 1; blackRow.points += 1;
            whiteRow.losses += 1;
          } else {
            whiteRow.draws += 1; blackRow.draws += 1; whiteRow.points += 0.5; blackRow.points += 0.5;
          }
        }
      }
    }
    const standings = [...rows.values()].map((row) => ({
      ...row,
      averagePlies: row.played ? Number((row.plies / row.played).toFixed(1)) : 0,
      scorePercent: row.played ? Number((row.points / row.played * 100).toFixed(1)) : 0
    })).sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
    return { matches, standings, champion: standings[0] || null, gamesPlayed: matches.length };
  }

  return Object.freeze({ BotRegistry, createBotFromProfile, playMatch, playHumanVsBot, runRoundRobin });
});
