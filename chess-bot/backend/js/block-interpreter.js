/* Interpreter for the child-facing visual block language. */
(function (root, factory) {
  const botsApi = typeof module === 'object' && module.exports ? require('./bots.js') : root.ChessBotBots;
  const botApi = typeof module === 'object' && module.exports ? require('./bot-api.js') : root.ChessBotAPI;
  const api = factory(botsApi, botApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotBlocks = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Bots, BotAPI) {
  'use strict';
  if (!Bots || !BotAPI) throw new Error('Load bots.js and bot-api.js before block-interpreter.js.');

  const MAX_BLOCKS = 80;
  const MAX_DEPTH = 12;
  const MAX_REPEAT = 5;
  const CONDITIONS = new Set([
    'hasCapture', 'canCapture', 'moveIsCapture', 'hasSafeCapture', 'moveIsSafe',
    'pieceUnderThreat', 'destinationProtected', 'destinationAttacked', 'kingInCheck',
    'givesCheck', 'capturesHigherValue', 'pieceIsPawn', 'pieceIsKnight', 'pieceIsBishop',
    'pieceIsRook', 'pieceIsQueen', 'pieceIsKing', 'moveToCentre', 'materialAhead', 'materialBehind'
  ]);
  const ACTIONS = new Set([
    'preferCaptures', 'preferSafeCaptures', 'moveToSafety', 'protectValuablePieces',
    'moveToCenter', 'developMinorPieces', 'protectKing', 'avoidAttackedSquares',
    'preferChecks', 'preferDefendedSquares', 'preferLowRisk', 'captureHighestValue'
  ]);

  function validateProgram(program) {
    const errors = [];
    const warnings = [];
    let count = 0;
    if (!program || typeof program !== 'object' || program.type !== 'program') {
      return { ok: false, errors: ['The program must start with a Program block.'], warnings };
    }
    if (program.version !== 1) errors.push('This block program version is not supported.');
    if (!Array.isArray(program.blocks)) errors.push('The Program block needs a blocks list.');

    function visit(block, depth, path) {
      count += 1;
      if (count > MAX_BLOCKS) { errors.push(`Too many blocks. Use ${MAX_BLOCKS} or fewer.`); return; }
      if (depth > MAX_DEPTH) { errors.push(`Block nesting is too deep at ${path}.`); return; }
      if (!block || typeof block !== 'object') { errors.push(`Invalid block at ${path}.`); return; }
      if (block.type === 'if') {
        checkCondition(block.condition, `${path}.condition`);
        if (!Array.isArray(block.then)) errors.push(`IF block at ${path} needs a THEN list.`);
        if (block.else !== undefined && !Array.isArray(block.else)) errors.push(`ELSE at ${path} must be a list.`);
        (block.then || []).forEach((child, i) => visit(child, depth + 1, `${path}.then[${i}]`));
        (block.else || []).forEach((child, i) => visit(child, depth + 1, `${path}.else[${i}]`));
      } else if (block.type === 'repeat') {
        const times = Number(block.times);
        if (!Number.isInteger(times) || times < 1 || times > MAX_REPEAT) errors.push(`REPEAT at ${path} must be between 1 and ${MAX_REPEAT}.`);
        if (!Array.isArray(block.blocks)) errors.push(`REPEAT at ${path} needs a blocks list.`);
        (block.blocks || []).forEach((child, i) => visit(child, depth + 1, `${path}.blocks[${i}]`));
      } else if (block.type === 'strategy') {
        if (!ACTIONS.has(block.strategy)) errors.push(`Unknown strategy "${block.strategy}" at ${path}.`);
        if (block.weight !== undefined && (!Number.isFinite(Number(block.weight)) || Number(block.weight) < 0 || Number(block.weight) > 20)) {
          errors.push(`Strategy weight at ${path} must be from 0 to 20.`);
        }
      } else {
        errors.push(`Unknown block type "${block.type}" at ${path}.`);
      }
    }

    function checkCondition(condition, path) {
      if (!condition || typeof condition !== 'object') { errors.push(`Missing condition at ${path}.`); return; }
      if (condition.type === 'and' || condition.type === 'or') {
        if (!Array.isArray(condition.conditions) || condition.conditions.length < 2) errors.push(`${condition.type.toUpperCase()} at ${path} needs at least two conditions.`);
        (condition.conditions || []).forEach((child, i) => checkCondition(child, `${path}.conditions[${i}]`));
      } else if (condition.type === 'not') {
        checkCondition(condition.condition, `${path}.condition`);
      } else if (condition.type === 'condition') {
        if (!CONDITIONS.has(condition.name)) errors.push(`Unknown condition "${condition.name}" at ${path}.`);
      } else {
        errors.push(`Unknown condition block at ${path}.`);
      }
    }

    if (Array.isArray(program.blocks)) program.blocks.forEach((block, i) => visit(block, 0, `blocks[${i}]`));
    if (Array.isArray(program.blocks) && program.blocks.length === 0) warnings.push('The Program has no strategy blocks; the bot will use its fallback move.');
    return { ok: errors.length === 0, errors, warnings, blockCount: count };
  }

  function materialBalance(position) {
    const white = Bots.materialTotal(position.pieces, 'w');
    const black = Bots.materialTotal(position.pieces, 'b');
    return position.turn === 'w' ? white - black : black - white;
  }

  function evaluateCondition(condition, move, position) {
    if (condition.type === 'and') return condition.conditions.every((child) => evaluateCondition(child, move, position));
    if (condition.type === 'or') return condition.conditions.some((child) => evaluateCondition(child, move, position));
    if (condition.type === 'not') return !evaluateCondition(condition.condition, move, position);
    const fromPiece = position.board[move.from] || {};
    switch (condition.name) {
      case 'hasCapture': return position.legal_moves.some((candidate) => candidate.is_capture);
      case 'canCapture':
      case 'moveIsCapture': return !!move.is_capture;
      case 'hasSafeCapture': return position.legal_moves.some((candidate) => candidate.is_capture && candidate.is_safe);
      case 'moveIsSafe': return move.is_safe !== false;
      case 'pieceUnderThreat': return !!move.piece_under_threat;
      case 'destinationProtected': return !!move.destination_protected;
      case 'destinationAttacked': return !!move.destination_attacked;
      case 'kingInCheck': return !!position.in_check;
      case 'givesCheck': return !!move.gives_check;
      case 'capturesHigherValue': return !!move.captured && (Bots.materialTotal(position.pieces, position.turn === 'w' ? 'b' : 'w') > 0) &&
        ((move.captured_piece_value || 0) > (move.moving_piece_value || 0));
      case 'pieceIsPawn': return fromPiece.type === 'p';
      case 'pieceIsKnight': return fromPiece.type === 'n';
      case 'pieceIsBishop': return fromPiece.type === 'b';
      case 'pieceIsRook': return fromPiece.type === 'r';
      case 'pieceIsQueen': return fromPiece.type === 'q';
      case 'pieceIsKing': return fromPiece.type === 'k';
      case 'moveToCentre': return Bots.centreValue(move.to) > Bots.centreValue(move.from);
      case 'materialAhead': return materialBalance(position) > 0;
      case 'materialBehind': return materialBalance(position) < 0;
      default: return false;
    }
  }

  class BlockProgramBot {
    constructor(options = {}) {
      this.id = options.id || 'block-program';
      this.name = options.name || 'Block Program Bot';
      this.kind = 'block';
      this.program = options.program || { type: 'program', version: 1, blocks: [] };
      this.fallback = options.fallback || 'preferLowRisk';
      this.lastDebug = null;
      const validation = validateProgram(this.program);
      if (!validation.ok) throw new Error(validation.errors.join(' '));
    }

    chooseMove(context) {
      const result = this.test(context);
      this.lastDebug = result;
      return result.move ? result.move.uci : null;
    }

    test(context) {
      const validation = validateProgram(this.program);
      if (!validation.ok) return { ok: false, errors: validation.errors, move: null, scores: [], trace: [] };
      const scores = new Map(context.legalMoves.map((move) => [move.uci, 0]));
      const trace = [];
      const blocks = this.program.blocks.map((block, index) => ({ block, index }))
        .sort((a, b) => (Number(b.block.priority) || 0) - (Number(a.block.priority) || 0) || a.index - b.index);

      for (const { block, index } of blocks) {
        this._execute(block, context, scores, trace, `rule ${index + 1}`, 0, 1);
      }
      const fallbackApplied = [...scores.values()].every((score) => score === 0);
      if (fallbackApplied) {
        for (const move of context.legalMoves) {
          scores.set(move.uci, scores.get(move.uci) + Bots.scoreAction(this.fallback, move, context.position));
        }
        trace.push(`No rule changed a score, so fallback "${this.fallback}" was used.`);
      }
      const ranked = context.legalMoves.map((move) => ({ move, score: scores.get(move.uci) || 0 }))
        .sort((a, b) => b.score - a.score || a.move.uci.localeCompare(b.move.uci));
      const top = ranked[0];
      return {
        ok: true,
        move: top ? top.move : null,
        scores: ranked.slice(0, 8).map((item) => ({ uci: item.move.uci, score: Number(item.score.toFixed(3)) })),
        trace,
        fallbackApplied,
        validation
      };
    }

    _execute(block, context, scores, trace, path, depth, inheritedPriority) {
      if (depth > MAX_DEPTH) return;
      if (block.type === 'strategy') {
        const priority = Math.max(0, Math.min(20, Number(block.priority) || inheritedPriority || 1));
        const weight = Math.max(0, Math.min(20, Number(block.weight) || 1));
        for (const move of context.legalMoves) {
          const delta = Bots.scoreAction(block.strategy, move, context.position, { weight: priority * weight });
          scores.set(move.uci, (scores.get(move.uci) || 0) + delta);
        }
        trace.push(`${path}: applied ${block.strategy} (priority ${priority}, weight ${weight}).`);
        return;
      }
      if (block.type === 'if') {
        const matching = context.legalMoves.filter((move) => evaluateCondition(block.condition, move, context.position));
        const nonMatching = context.legalMoves.filter((move) => !evaluateCondition(block.condition, move, context.position));
        trace.push(`${path}: IF matched ${matching.length} of ${context.legalMoves.length} legal moves.`);
        for (const child of block.then || []) {
          this._executeForSubset(child, matching, context, scores, trace, `${path} THEN`, depth + 1, inheritedPriority);
        }
        for (const child of block.else || []) {
          this._executeForSubset(child, nonMatching, context, scores, trace, `${path} ELSE`, depth + 1, inheritedPriority);
        }
        return;
      }
      if (block.type === 'repeat') {
        const times = Math.max(1, Math.min(MAX_REPEAT, Number(block.times) || 1));
        trace.push(`${path}: REPEAT ${times} time(s).`);
        for (let i = 0; i < times; i += 1) {
          for (const child of block.blocks || []) this._execute(child, context, scores, trace, `${path} repeat ${i + 1}`, depth + 1, inheritedPriority);
        }
      }
    }

    _executeForSubset(block, subset, context, scores, trace, path, depth, inheritedPriority) {
      if (!subset.length || depth > MAX_DEPTH) return;
      if (block.type === 'strategy') {
        const priority = Math.max(0, Math.min(20, Number(block.priority) || inheritedPriority || 1));
        const weight = Math.max(0, Math.min(20, Number(block.weight) || 1));
        for (const move of subset) {
          scores.set(move.uci, (scores.get(move.uci) || 0) + Bots.scoreAction(block.strategy, move, context.position, { weight: priority * weight }));
        }
        trace.push(`${path}: applied ${block.strategy} to ${subset.length} move(s).`);
      } else if (block.type === 'repeat') {
        const times = Math.max(1, Math.min(MAX_REPEAT, Number(block.times) || 1));
        for (let i = 0; i < times; i += 1) {
          for (const child of block.blocks || []) this._executeForSubset(child, subset, context, scores, trace, `${path} repeat ${i + 1}`, depth + 1, inheritedPriority);
        }
      } else if (block.type === 'if') {
        const matching = subset.filter((move) => evaluateCondition(block.condition, move, context.position));
        const nonMatching = subset.filter((move) => !evaluateCondition(block.condition, move, context.position));
        for (const child of block.then || []) this._executeForSubset(child, matching, context, scores, trace, `${path} THEN`, depth + 1, inheritedPriority);
        for (const child of block.else || []) this._executeForSubset(child, nonMatching, context, scores, trace, `${path} ELSE`, depth + 1, inheritedPriority);
      }
    }

    explain() {
      if (!this.lastDebug) return 'This bot follows the blocks in its Program, from highest priority to lowest.';
      const first = this.lastDebug.trace[0] || 'No blocks ran.';
      return `${first} ${this.lastDebug.fallbackApplied ? 'The fallback strategy was needed.' : 'The programmed rules affected the move scores.'}`;
    }
  }

  return Object.freeze({ BlockProgramBot, validateProgram, evaluateCondition, CONDITIONS: [...CONDITIONS], ACTIONS: [...ACTIONS] });
});
