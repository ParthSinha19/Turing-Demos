/* Baseline chess bots and the shared bot interface. */
(function (root, factory) {
  const engineApi = typeof module === 'object' && module.exports ? require('./engine-adapter.js') : root.ChessBotEngine;
  const botApi = typeof module === 'object' && module.exports ? require('./bot-api.js') : root.ChessBotAPI;
  const api = factory(engineApi, botApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotBots = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (EngineAPI, BotAPI) {
  'use strict';
  if (!EngineAPI || !BotAPI) throw new Error('Load engine-adapter.js and bot-api.js before bots.js.');

  const VALUES = EngineAPI.PIECE_VALUES;
  const CENTRE = new Set(['c3','d3','e3','f3','c4','d4','e4','f4','c5','d5','e5','f5','c6','d6','e6','f6']);

  function defaultRandom() { return Math.random(); }
  function chooseRandom(items, random = defaultRandom) {
    return items.length ? items[Math.floor(Math.max(0, Math.min(0.999999999, random())) * items.length)] : null;
  }
  function centreValue(square) {
    if (!square || !/^[a-h][1-8]$/.test(square)) return 0;
    const file = 'abcdefgh'.indexOf(square[0]);
    const rank = Number(square[1]) - 1;
    const distance = Math.abs(3.5 - file) + Math.abs(3.5 - rank);
    return 7 - distance;
  }
  function materialTotal(pieces, color) {
    return pieces.filter((piece) => piece.color === color).reduce((sum, piece) => sum + (VALUES[piece.type] || 0), 0);
  }

  function scoreAction(strategy, move, position, options = {}) {
    const pieces = position.pieces || [];
    const myColor = position.turn;
    const fromPiece = position.board[move.from] || pieces.find((piece) => piece.square === move.from);
    const moveValue = move.moving_piece_value || (fromPiece ? VALUES[fromPiece.type] : 0);
    const captureValue = move.captured_piece_value || (move.captured ? VALUES[move.captured] || 0 : 0);
    const safe = move.is_safe !== false;
    const centreGain = centreValue(move.to) - centreValue(move.from);
    const fromThreatened = !!move.piece_under_threat;
    const isMinor = fromPiece && (fromPiece.type === 'n' || fromPiece.type === 'b');
    const homeRank = myColor === 'w' ? '1' : '8';
    const isDeveloping = isMinor && move.from[1] === homeRank && move.to[1] !== homeRank;
    const isKingMove = fromPiece && fromPiece.type === 'k';
    const isCapture = !!move.is_capture;
    const weight = Number.isFinite(options.weight) ? options.weight : 1;

    switch (strategy) {
      case 'preferCaptures':
      case 'captureHighestValue':
        return (isCapture ? 10 + captureValue / 100 : 0) * weight;
      case 'preferSafeCaptures':
        return (isCapture && safe ? 14 + captureValue / 80 : isCapture ? -2 : 0) * weight;
      case 'moveToSafety':
        return (fromThreatened && safe ? 13 + moveValue / 250 : fromThreatened && !safe ? -4 : 0) * weight;
      case 'protectValuablePieces':
        return ((fromThreatened && safe ? 8 + moveValue / 100 : 0) + (move.destination_protected ? 1.5 : 0)) * weight;
      case 'moveToCenter':
      case 'prioritiseCentre':
        return centreGain * 1.4 * weight;
      case 'developMinorPieces':
        return (isDeveloping ? 4 : 0) * weight;
      case 'protectKing':
        return (isKingMove && !safe ? -6 : isKingMove && safe ? 0.5 : 0) * weight;
      case 'avoidAttackedSquares':
        return (safe ? 1.5 : -(3 + moveValue / 120)) * weight;
      case 'preferChecks':
        return (move.gives_check ? 5 : 0) * weight;
      case 'preferDefendedSquares':
        return (move.destination_protected ? 3 : 0) * weight;
      case 'preferLowRisk':
        return (safe ? 2 : -(2 + moveValue / 100)) * weight;
      default:
        return 0;
    }
  }

  function explainMove(move) {
    if (!move) return 'There are no legal moves.';
    const reasons = [];
    if (move.is_capture) reasons.push(`captures a ${move.captured || 'piece'}`);
    if (move.piece_under_threat && move.is_safe) reasons.push('moves a threatened piece to safety');
    if (CENTRE.has(move.to)) reasons.push('moves toward the centre');
    if (move.gives_check) reasons.push('puts the other king in check');
    if (!move.is_safe) reasons.push('lands on a square an opponent may attack');
    return reasons.length ? `The bot chose ${move.uci} because it ${reasons.join(' and ')}.` : `The bot chose ${move.uci} as its best available move under its rules.`;
  }

  class RandomBot {
    constructor(options = {}) {
      this.id = options.id || 'random';
      this.name = options.name || 'Random Legal-Move Bot';
      this.kind = 'baseline';
      this.random = options.random || defaultRandom;
    }
    chooseMove(context) { return chooseRandom(context.legalMoves, this.random)?.uci || null; }
    explain(move) { return move ? `The bot picked ${move.uci} randomly from the legal moves. It never invents an illegal move.` : 'There are no legal moves.'; }
  }

  class StrategicBot {
    constructor(options = {}) {
      this.id = options.id || 'strategic';
      this.name = options.name || 'Strategic Bot';
      this.kind = 'baseline';
      this.random = options.random || defaultRandom;
      this.profile = Object.assign({
        preferCaptures: true,
        protectValuablePieces: true,
        prioritiseCentre: true,
        developMinorPieces: true,
        avoidAttackedSquares: true,
        safeCaptures: true,
        protectKing: true
      }, options.profile || {});
    }
    chooseMove(context) {
      const scored = context.legalMoves.map((move) => ({
        move,
        score: this.score(move, context.position)
      }));
      scored.sort((a, b) => b.score - a.score);
      if (!scored.length) return null;
      const topScore = scored[0].score;
      const ties = scored.filter((item) => Math.abs(item.score - topScore) < 0.0001);
      return chooseRandom(ties, this.random).move.uci;
    }
    score(move, position) {
      const p = this.profile;
      let score = 0;
      if (p.preferCaptures) score += scoreAction(p.safeCaptures ? 'preferSafeCaptures' : 'preferCaptures', move, position);
      if (p.protectValuablePieces) score += scoreAction('protectValuablePieces', move, position);
      if (p.prioritiseCentre) score += scoreAction('moveToCenter', move, position);
      if (p.developMinorPieces) score += scoreAction('developMinorPieces', move, position);
      if (p.avoidAttackedSquares) score += scoreAction('avoidAttackedSquares', move, position);
      if (p.protectKing) score += scoreAction('protectKing', move, position);
      if (move.gives_check) score += 2.5;
      // A small tie-breaker makes tests repeatable when a seeded RNG is supplied.
      return score;
    }
    explain(move) { return explainMove(move); }
  }

  class BasicBot extends StrategicBot {
    constructor(options = {}) {
      const settings = Object.assign({
        randomLegalMove: false,
        preferCaptures: true,
        protectValuablePieces: true,
        prioritiseCentre: true,
        safeCaptures: true,
        developMinorPieces: false,
        avoidAttackedSquares: true,
        protectKing: true
      }, options.settings || options.profile || {});
      super({ ...options, id: options.id || 'basic-profile', name: options.name || 'My Basic Bot', profile: settings });
      this.kind = 'basic';
      this.settings = settings;
    }
    chooseMove(context) {
      if (this.settings.randomLegalMove) return chooseRandom(context.legalMoves, this.random)?.uci || null;
      return super.chooseMove(context);
    }
    explain(move) {
      if (this.settings.randomLegalMove) return move ? `Your bot picked ${move.uci} randomly from all legal moves.` : 'There are no legal moves.';
      return super.explain(move);
    }
  }

  function evaluatePosition(engine, perspective) {
    const position = engine.snapshot({ analyze: false });
    const sign = (color) => color === perspective ? 1 : -1;
    let score = 0;
    for (const piece of position.pieces) {
      const value = VALUES[piece.type] || 0;
      score += sign(piece.color) * value;
      const centre = centreValue(piece.square);
      if (piece.type !== 'k') score += sign(piece.color) * centre * (piece.type === 'p' ? 1.6 : 0.42);
      if (piece.type === 'p') {
        const advancement = piece.color === 'w' ? Number(piece.square[1]) - 2 : 7 - Number(piece.square[1]);
        score += sign(piece.color) * advancement * 3;
      }
    }
    const whiteThreats = engine.threatenedPieces('w').length;
    const blackThreats = engine.threatenedPieces('b').length;
    score += (blackThreats - whiteThreats) * 18 * (perspective === 'w' ? 1 : -1);
    if (engine.isCheck()) score += engine.turn() === perspective ? -35 : 35;
    return score;
  }

  class MinimaxBot {
    constructor(options = {}) {
      this.id = options.id || 'minimax';
      this.name = options.name || 'Look-Ahead Minimax Bot';
      this.kind = 'baseline';
      this.depth = Math.max(1, Math.min(4, Number(options.depth) || 2));
      this.maxNodes = Math.max(100, Math.min(100000, Number(options.maxNodes) || 18000));
      this.timeLimitMs = Math.max(25, Math.min(5000, Number(options.timeLimitMs) || 1200));
      this.random = options.random || defaultRandom;
      this.lastSearchStats = { nodes: 0, depth: this.depth, elapsedMs: 0 };
    }

    chooseMove(context) {
      const root = BotAPI.getInternalEngine(context);
      if (!root) throw new Error('MinimaxBot requires a context created by ChessBotAPI.createContext().');
      const legal = context.legalMoves;
      if (!legal.length) return null;
      const perspective = root.turn();
      const started = Date.now();
      const state = { nodes: 0, stopped: false, started, maxNodes: this.maxNodes, timeLimitMs: this.timeLimitMs };
      let alpha = -Infinity;
      let bestScore = -Infinity;
      let bestMoves = [];
      for (const move of legal) {
        if (state.stopped) break;
        const child = root.fork();
        child.move(move.uci);
        const score = this._search(child, this.depth - 1, alpha, Infinity, perspective, state);
        if (score > bestScore) { bestScore = score; bestMoves = [move]; }
        else if (Math.abs(score - bestScore) < 0.0001) bestMoves.push(move);
        alpha = Math.max(alpha, score);
      }
      this.lastSearchStats = { nodes: state.nodes, depth: this.depth, elapsedMs: Date.now() - started, stopped: state.stopped };
      return (chooseRandom(bestMoves.length ? bestMoves : legal, this.random) || legal[0]).uci;
    }

    _search(engine, depth, alpha, beta, perspective, state) {
      state.nodes += 1;
      if (state.nodes >= state.maxNodes || Date.now() - state.started >= state.timeLimitMs) state.stopped = true;
      const status = engine.status();
      if (status.state === 'checkmate') return engine.turn() === perspective ? -100000 + state.nodes : 100000 - state.nodes;
      if (status.gameOver) return 0;
      if (depth <= 0 || state.stopped) return evaluatePosition(engine, perspective);

      const moves = engine.legalMoves();
      if (engine.turn() === perspective) {
        let value = -Infinity;
        for (const move of moves) {
          const child = engine.fork();
          child.move(move.uci);
          value = Math.max(value, this._search(child, depth - 1, alpha, beta, perspective, state));
          alpha = Math.max(alpha, value);
          if (beta <= alpha || state.stopped) break;
        }
        return value;
      }
      let value = Infinity;
      for (const move of moves) {
        const child = engine.fork();
        child.move(move.uci);
        value = Math.min(value, this._search(child, depth - 1, alpha, beta, perspective, state));
        beta = Math.min(beta, value);
        if (beta <= alpha || state.stopped) break;
      }
      return value;
    }

    explain(move) { return move ? `The bot searched up to ${this.depth} move layer(s) ahead and compared the resulting positions. It searched ${this.lastSearchStats.nodes} positions.` : 'There are no legal moves.'; }
  }

  function createBaselineBots(options = {}) {
    return [
      new RandomBot({ ...(options.random || {}), id: 'random', name: 'Random Bot' }),
      new StrategicBot({ ...(options.strategic || {}), id: 'strategic', name: 'Strategic Bot' }),
      new MinimaxBot({ ...(options.minimax || {}), id: 'minimax', name: 'Minimax Bot' })
    ];
  }

  return Object.freeze({
    RandomBot,
    StrategicBot,
    BasicBot,
    MinimaxBot,
    createBaselineBots,
    chooseRandom,
    centreValue,
    scoreAction,
    evaluatePosition,
    explainMove,
    materialTotal
  });
});
