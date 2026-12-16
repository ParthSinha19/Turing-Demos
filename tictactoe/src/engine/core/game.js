import { GameError, invariant } from './errors.js';

export const GAME_ID = 'tic-tac-toe';
export const GAME_VERSION = 1;
export const DEFAULT_SETTINGS = Object.freeze({
  boardSize: 3,
  winLength: 3,
  startingPlayer: 'X',
  symbols: Object.freeze(['X', 'O']),
});

function validateSettings(input = {}) {
  invariant(input && typeof input === 'object' && !Array.isArray(input), 'INVALID_SETTINGS', 'Game settings must be an object.');
  invariant(input.symbols === undefined || Array.isArray(input.symbols), 'INVALID_SYMBOLS', 'symbols must be an array.');
  const settings = {
    boardSize: input.boardSize ?? DEFAULT_SETTINGS.boardSize,
    winLength: input.winLength ?? DEFAULT_SETTINGS.winLength,
    startingPlayer: input.startingPlayer ?? DEFAULT_SETTINGS.startingPlayer,
    symbols: [...(input.symbols ?? DEFAULT_SETTINGS.symbols)],
  };

  invariant(settings.boardSize === 3, 'UNSUPPORTED_BOARD_SIZE', 'This module supports a 3×3 board.', { boardSize: settings.boardSize });
  invariant(Number.isInteger(settings.winLength) && settings.winLength >= 2 && settings.winLength <= 3,
    'INVALID_WIN_LENGTH', 'winLength must be 2 or 3 on a 3×3 board.', { winLength: settings.winLength });
  invariant(Array.isArray(settings.symbols) && settings.symbols.length === 2,
    'INVALID_SYMBOLS', 'Exactly two player symbols are required.');
  invariant(settings.symbols.every((symbol) => typeof symbol === 'string' && symbol.length > 0 && symbol.length <= 8),
    'INVALID_SYMBOLS', 'Player symbols must be non-empty strings of up to 8 characters.');
  invariant(settings.symbols[0] !== settings.symbols[1], 'INVALID_SYMBOLS', 'Player symbols must be different.');
  invariant(settings.symbols.includes(settings.startingPlayer), 'INVALID_STARTING_PLAYER',
    'startingPlayer must be one of the configured symbols.', { startingPlayer: settings.startingPlayer });
  return settings;
}

export function createGameState(settingsInput = {}) {
  const settings = validateSettings(settingsInput);
  return {
    gameId: GAME_ID,
    gameVersion: GAME_VERSION,
    settings,
    board: Array(9).fill(null),
    currentPlayer: settings.startingPlayer,
    status: 'active',
    winner: null,
    loser: null,
    winningLine: null,
    moves: [],
  };
}

export function getLegalMoves(state) {
  if (!state || state.status !== 'active') return [];
  const legal = [];
  for (let index = 0; index < 9; index += 1) {
    if (state.board[index] === null) legal.push(index);
  }
  return legal;
}

export function getWinningLine(board, symbol, settingsInput = {}) {
  const settings = validateSettings(settingsInput);
  invariant(Array.isArray(board) && board.length === 9, 'INVALID_BOARD', 'A 3×3 board array is required.');
  const directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  const size = settings.boardSize;
  const target = settings.winLength;

  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== symbol) continue;
    const row = Math.floor(index / size);
    const col = index % size;
    for (const [dr, dc] of directions) {
      const endRow = row + (target - 1) * dr;
      const endCol = col + (target - 1) * dc;
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      const line = [];
      let matches = true;
      for (let step = 0; step < target; step += 1) {
        const r = row + step * dr;
        const c = col + step * dc;
        const cell = board[r * size + c];
        if (cell !== symbol) { matches = false; break; }
        line.push(r * size + c);
      }
      if (matches) return line;
    }
  }
  return null;
}

export function getWinningMoves(board, symbol, settingsInput = {}) {
  const settings = validateSettings(settingsInput);
  invariant(Array.isArray(board) && board.length === 9, 'INVALID_BOARD', 'A 3×3 board array is required.');
  const moves = [];
  for (let index = 0; index < 9; index += 1) {
    if (board[index] !== null) continue;
    const next = board.slice();
    next[index] = symbol;
    if (getWinningLine(next, symbol, settings)) moves.push(index);
  }
  return moves;
}

export function getOutcome(state) {
  if (state.status === 'active') return { status: 'active', winner: null, loser: null, winningLine: null };
  return {
    status: state.status,
    winner: state.winner,
    loser: state.loser ?? null,
    winningLine: state.winningLine ? [...state.winningLine] : null,
  };
}

/** Apply a legal move immutably. `decision` is optional bot-explanation metadata. */
export function applyMove(state, move, options = {}) {
  invariant(state && Array.isArray(state.board) && state.board.length === 9 && state.settings?.symbols?.length === 2,
    'INVALID_STATE', 'A valid Tic-Tac-Toe game state is required.');
  invariant(state.status === 'active', 'GAME_OVER', 'No moves can be made after the game has ended.', { status: state.status });
  invariant(state.settings.symbols.includes(state.currentPlayer), 'INVALID_STATE', 'The current player is not configured.');

  const index = typeof move === 'number' ? move : move?.index;
  invariant(Number.isInteger(index) && index >= 0 && index < 9,
    'INVALID_MOVE', 'Move must be a board index from 0 to 8.', { move });
  invariant(state.board[index] === null, 'OCCUPIED_CELL', 'That square is already occupied.', { index });

  const player = state.currentPlayer;
  const board = state.board.slice();
  board[index] = player;
  const winningLine = getWinningLine(board, player, state.settings);
  const isDraw = !winningLine && board.every((cell) => cell !== null);
  const otherPlayer = state.settings.symbols.find((symbol) => symbol !== player);
  const moveRecord = {
    index,
    player,
    turn: state.moves.length + 1,
  };
  if (options.decision) moveRecord.decision = cloneSerializable(options.decision);

  return {
    ...state,
    board,
    currentPlayer: winningLine || isDraw ? null : otherPlayer,
    status: winningLine ? 'won' : isDraw ? 'draw' : 'active',
    winner: winningLine ? player : null,
    loser: winningLine ? otherPlayer : null,
    winningLine: winningLine ? [...winningLine] : null,
    moves: [...state.moves, moveRecord],
  };
}

export function getObservation(state, player = state.currentPlayer) {
  invariant(state && state.status === 'active', 'GAME_OVER', 'Cannot observe a finished game.');
  invariant(state.settings.symbols.includes(player), 'INVALID_PLAYER', 'Unknown player symbol.', { player });
  const opponent = state.settings.symbols.find((symbol) => symbol !== player);
  // Observations expose public moves only, never another bot's private decision trace.
  const moves = state.moves.map(({ index, player: movePlayer, turn }) => Object.freeze({ index, player: movePlayer, turn }));
  const ownMoves = Object.freeze(moves.filter((move) => move.player === player));
  const opponentMoves = Object.freeze(moves.filter((move) => move.player === opponent));
  const lastMove = moves.length ? Object.freeze({ ...moves[moves.length - 1] }) : null;
  return Object.freeze({
    gameId: GAME_ID,
    gameVersion: GAME_VERSION,
    settings: Object.freeze({ ...state.settings, symbols: Object.freeze([...state.settings.symbols]) }),
    board: Object.freeze([...state.board]),
    ownMark: player,
    opponentMark: opponent,
    currentPlayer: state.currentPlayer,
    legalMoves: Object.freeze(getLegalMoves(state)),
    moveNumber: state.moves.length + 1,
    ownMoves,
    opponentMoves,
    moveHistory: Object.freeze(moves),
    lastMove,
  });
}

export function replayMoves(record, options = {}) {
  invariant(record && record.gameId === GAME_ID, 'INVALID_REPLAY', 'Replay record is not a Tic-Tac-Toe match.');
  const maxMoves = options.maxMoves ?? record.moves?.length ?? 0;
  invariant(Number.isInteger(maxMoves) && maxMoves >= 0, 'INVALID_REPLAY_LIMIT', 'maxMoves must be a non-negative integer.');
  let state = createGameState(record.settings ?? {});
  const moves = record.moves ?? [];
  for (let i = 0; i < Math.min(maxMoves, moves.length); i += 1) {
    const item = moves[i];
    if (state.status !== 'active') break;
    if (item.player && item.player !== state.currentPlayer) {
      throw new GameError('INVALID_REPLAY_TURN', 'Replay contains a move by the wrong player.', { turn: i + 1, expected: state.currentPlayer, received: item.player });
    }
    state = applyMove(state, item.index, { decision: item.decision });
  }
  return state;
}

export function cloneSerializable(value) {
  if (value === undefined) return undefined;
  return JSON.parse(JSON.stringify(value));
}
