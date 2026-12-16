import { GameError, invariant } from './errors.js';
import { applyMove, createGameState, getObservation, replayMoves, cloneSerializable } from './game.js';
import { createRng } from './random.js';

function validatePlayerMap(players, symbols) {
  invariant(players && typeof players === 'object', 'INVALID_PLAYERS', 'A player definition for each symbol is required.');
  const normalized = {};
  for (const symbol of symbols) {
    const player = players[symbol];
    invariant(player && (player.type === 'human' || player.type === 'bot'),
      'INVALID_PLAYER', `Player ${symbol} must be a human or bot.`, { symbol });
    if (player.type === 'bot') {
      invariant(player.bot && typeof player.bot.chooseMove === 'function',
        'INVALID_BOT', `Player ${symbol} is missing a bot with chooseMove().`, { symbol });
    }
    normalized[symbol] = player.type === 'bot'
      ? { type: 'bot', name: player.name ?? player.bot.name ?? `Bot ${symbol}`, bot: player.bot }
      : { type: 'human', name: player.name ?? `Player ${symbol}` };
  }
  return normalized;
}

export function inferMatchMode(players) {
  const types = Object.values(players).map((player) => player.type);
  if (types.every((type) => type === 'human')) return 'human-vs-human';
  if (types.every((type) => type === 'bot')) return 'bot-vs-bot';
  return 'human-vs-bot';
}

/** Shared live-match controller for human/human, human/bot and bot/bot play. */
export function createMatchController({ players, settings = {}, seed = 1, id, onMove } = {}) {
  let state = createGameState(settings);
  const playerMap = validatePlayerMap(players, state.settings.symbols);
  const mode = inferMatchMode(playerMap);
  const rng = createRng(seed);
  const matchId = id ?? `ttt-${Date.now().toString(36)}-${Math.floor(rng() * 1e9).toString(36)}`;

  function cloneState(source) {
    return {
      ...source,
      settings: { ...source.settings, symbols: [...source.settings.symbols] },
      board: [...source.board],
      winningLine: source.winningLine ? [...source.winningLine] : null,
      moves: source.moves.map((move) => ({ ...move, ...(move.decision ? { decision: cloneSerializable(move.decision) } : {}) })),
    };
  }

  function snapshot() {
    return {
      id: matchId,
      mode,
      state: cloneState(state),
      players: Object.fromEntries(Object.entries(playerMap).map(([symbol, player]) => [symbol, {
        type: player.type,
        name: player.name,
        botId: player.bot?.id ?? null,
      }])),
    };
  }

  function commitMove(index, decision) {
    state = applyMove(state, index, { decision });
    const latest = state.moves[state.moves.length - 1];
    const safeState = cloneState(state);
    onMove?.(safeState.moves[safeState.moves.length - 1], safeState);
    return snapshot();
  }

  function submitHumanMove(index) {
    invariant(state.status === 'active', 'GAME_OVER', 'The game has ended.');
    const player = playerMap[state.currentPlayer];
    invariant(player.type === 'human', 'NOT_HUMAN_TURN', 'It is not a human player’s turn.', { currentPlayer: state.currentPlayer });
    return commitMove(index, null);
  }

  async function playBotTurn() {
    invariant(state.status === 'active', 'GAME_OVER', 'The game has ended.');
    const symbol = state.currentPlayer;
    const player = playerMap[symbol];
    invariant(player.type === 'bot', 'NOT_BOT_TURN', 'It is not a bot player’s turn.', { currentPlayer: symbol });
    const observation = getObservation(state, symbol);
    const rawDecision = await player.bot.chooseMove(observation, {
      rng,
      seed,
      matchId,
      player: symbol,
      opponent: observation.opponentMark,
      turn: observation.moveNumber,
    });
    const decision = typeof rawDecision === 'number' ? { move: rawDecision } : rawDecision;
    const move = decision?.move ?? decision?.index;
    if (!Number.isInteger(move) || !observation.legalMoves.includes(move)) {
      throw new GameError('BOT_ILLEGAL_MOVE', `${player.name} returned an illegal move.`, {
        botId: player.bot.id,
        move,
        legalMoves: observation.legalMoves,
        rawDecision,
      });
    }
    return commitMove(move, {
      botId: player.bot.id ?? null,
      botName: player.name,
      ruleId: decision.ruleId ?? null,
      explanation: decision.explanation ?? 'The bot selected a legal move.',
      trace: decision.trace ?? [],
    });
  }

  async function runBotsToEnd({ maxMoves = 9 } = {}) {
    let count = 0;
    while (state.status === 'active' && count < maxMoves) {
      const current = playerMap[state.currentPlayer];
      if (current.type !== 'bot') break;
      await playBotTurn();
      count += 1;
    }
    return snapshot();
  }

  function exportHistory() {
    return {
      schemaVersion: 1,
      gameId: state.gameId,
      gameVersion: state.gameVersion,
      matchId,
      mode,
      seed,
      settings: { ...state.settings, symbols: [...state.settings.symbols] },
      players: Object.fromEntries(Object.entries(playerMap).map(([symbol, player]) => [symbol, {
        type: player.type,
        name: player.name,
        botId: player.bot?.id ?? null,
        botVersion: player.bot?.version ?? null,
      }])),
      moves: state.moves.map((move) => ({ ...move, ...(move.decision ? { decision: cloneSerializable(move.decision) } : {}) })),
      result: { status: state.status, winner: state.winner, loser: state.loser, winningLine: state.winningLine ? [...state.winningLine] : null },
    };
  }

  function replay({ throughMove } = {}) {
    const record = exportHistory();
    const count = throughMove ?? record.moves.length;
    return replayMoves(record, { maxMoves: count });
  }

  return {
    getSnapshot: snapshot,
    getState: () => cloneState(state),
    submitHumanMove,
    playBotTurn,
    runBotsToEnd,
    exportHistory,
    replay,
  };
}
