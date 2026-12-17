import { getRoundResult, assertMove } from './rules.js';
import { Random } from '../utils/random.js';

function makePlayerStats() {
  return { wins: 0, losses: 0, draws: 0 };
}

function getDecision(player, context, submittedMove) {
  if (submittedMove !== undefined) {
    return { move: assertMove(submittedMove), predictedOpponentMove: null, explanation: 'Move submitted by the player.' };
  }

  if (typeof player.chooseDecision === 'function') {
    const decision = player.chooseDecision(context);
    const normalized = typeof decision === 'string' ? { move: decision } : decision;
    if (!normalized || !normalized.move) {
      throw new TypeError(`Player ${player.id} returned an invalid decision.`);
    }
    return {
      ...normalized,
      move: assertMove(normalized.move),
      predictedOpponentMove: normalized.predictedOpponentMove ?? null
    };
  }

  if (typeof player.chooseMove === 'function') {
    return {
      move: assertMove(player.chooseMove(context)),
      predictedOpponentMove: null
    };
  }

  throw new TypeError(`Player ${player.id} needs a submitted move, chooseDecision(), or chooseMove().`);
}

async function getDecisionAsync(player, context, submittedMove) {
  if (submittedMove !== undefined) {
    return { move: assertMove(submittedMove), predictedOpponentMove: null, explanation: 'Move submitted by the player.' };
  }

  if (typeof player.chooseDecision === 'function') {
    const decision = await player.chooseDecision(context);
    const normalized = typeof decision === 'string' ? { move: decision } : decision;
    if (!normalized || !normalized.move) {
      throw new TypeError(`Player ${player.id} returned an invalid decision.`);
    }
    return {
      ...normalized,
      move: assertMove(normalized.move),
      predictedOpponentMove: normalized.predictedOpponentMove ?? null
    };
  }

  if (typeof player.chooseMove === 'function') {
    return {
      move: assertMove(await player.chooseMove(context)),
      predictedOpponentMove: null
    };
  }

  throw new TypeError(`Player ${player.id} needs a submitted move, chooseDecision(), or chooseMove().`);
}

export class Match {
  constructor({ players, bestOf = 3, rounds, seed = 1, matchId = `match-${Date.now()}` }) {
    if (!Array.isArray(players) || players.length !== 2) {
      throw new TypeError('A match requires exactly two players.');
    }
    const fixedRounds = rounds !== undefined;
    if (fixedRounds && (!Number.isInteger(rounds) || rounds < 1)) {
      throw new RangeError('rounds must be a positive integer.');
    }
    if (!fixedRounds && (!Number.isInteger(bestOf) || bestOf < 1 || bestOf % 2 === 0)) {
      throw new RangeError('bestOf must be a positive odd integer.');
    }
    if (!players[0]?.id || !players[1]?.id || players[0].id === players[1].id) {
      throw new TypeError('Players must have distinct, non-empty ids.');
    }

    this.id = matchId;
    this.players = players;
    this.matchType = fixedRounds ? 'fixed-rounds' : 'best-of';
    this.bestOf = fixedRounds ? null : bestOf;
    this.maxRounds = fixedRounds ? rounds : bestOf;
    this.targetWins = fixedRounds ? null : Math.floor(bestOf / 2) + 1;
    this.random = new Random(seed);
    this.rounds = [];
    this.stats = {
      [players[0].id]: makePlayerStats(),
      [players[1].id]: makePlayerStats()
    };
    this.status = 'active';
    this.winnerId = null;
    this.startedAt = new Date().toISOString();
    this.finishedAt = null;
  }

  getPlayerContext(playerIndex) {
    const player = this.players[playerIndex];
    const opponent = this.players[1 - playerIndex];
    const ownKey = playerIndex === 0 ? 'moveA' : 'moveB';
    const opponentKey = playerIndex === 0 ? 'moveB' : 'moveA';
    const ownHistory = this.rounds.map((round) => round[ownKey]);
    const opponentHistory = this.rounds.map((round) => round[opponentKey]);

    return {
      matchId: this.id,
      round: this.rounds.length + 1,
      bestOf: this.bestOf,
      maxRounds: this.maxRounds,
      matchType: this.matchType,
      ownHistory,
      opponentHistory,
      history: structuredClone(this.rounds),
      ownStats: { ...this.stats[player.id] },
      opponentStats: { ...this.stats[opponent.id] },
      playerId: player.id,
      opponentId: opponent.id,
      random: this.random.next.bind(this.random)
    };
  }

  playRound(submittedMoves = {}) {
    if (this.status !== 'active') throw new Error('This match has already finished.');

    const decisionA = getDecision(this.players[0], this.getPlayerContext(0), submittedMoves.playerA);
    const decisionB = getDecision(this.players[1], this.getPlayerContext(1), submittedMoves.playerB);
    return this.recordRound(decisionA, decisionB);
  }

  async playRoundAsync(submittedMoves = {}) {
    if (this.status !== 'active') throw new Error('This match has already finished.');

    // Resolve in stable seat order. Both contexts share the seeded random
    // stream, so concurrent decisions could otherwise consume random values
    // in a timing-dependent order when one bot is Worker-backed.
    const decisionA = await getDecisionAsync(this.players[0], this.getPlayerContext(0), submittedMoves.playerA);
    const decisionB = await getDecisionAsync(this.players[1], this.getPlayerContext(1), submittedMoves.playerB);
    return this.recordRound(decisionA, decisionB);
  }

  recordRound(decisionA, decisionB) {
    const result = getRoundResult(decisionA.move, decisionB.move);
    const playerAId = this.players[0].id;
    const playerBId = this.players[1].id;

    if (result.outcome === 'draw') {
      this.stats[playerAId].draws += 1;
      this.stats[playerBId].draws += 1;
    } else {
      const winnerId = result.winner === 'a' ? playerAId : playerBId;
      const loserId = result.loser === 'a' ? playerAId : playerBId;
      this.stats[winnerId].wins += 1;
      this.stats[loserId].losses += 1;
    }

    const record = {
      round: this.rounds.length + 1,
      moveA: decisionA.move,
      moveB: decisionB.move,
      outcome: result.outcome,
      winnerId: result.winner === 'a' ? playerAId : result.winner === 'b' ? playerBId : null,
      predictions: {
        [playerAId]: decisionA.predictedOpponentMove,
        [playerBId]: decisionB.predictedOpponentMove
      },
      explanations: {
        [playerAId]: decisionA.explanation ?? null,
        [playerBId]: decisionB.explanation ?? null
      },
      scores: {
        [playerAId]: { ...this.stats[playerAId] },
        [playerBId]: { ...this.stats[playerBId] }
      }
    };
    this.rounds.push(record);

    this.updateStatus();
    return { ...structuredClone(record), status: this.status, matchWinnerId: this.winnerId };
  }

  reset({ seed = 1, matchId = `match-${Date.now()}` } = {}) {
    this.id = matchId;
    this.random = new Random(seed);
    this.rounds = [];
    this.stats = {
      [this.players[0].id]: makePlayerStats(),
      [this.players[1].id]: makePlayerStats()
    };
    this.status = 'active';
    this.winnerId = null;
    this.startedAt = new Date().toISOString();
    this.finishedAt = null;
    return this;
  }

  updateStatus() {
    if (!this.targetWins && this.rounds.length >= this.maxRounds) {
      this.status = 'completed';
      const [playerA, playerB] = this.players;
      const winsA = this.stats[playerA.id].wins;
      const winsB = this.stats[playerB.id].wins;
      this.winnerId = winsA > winsB ? playerA.id : winsB > winsA ? playerB.id : null;
      this.finishedAt = new Date().toISOString();
      return;
    }

    for (const player of this.players) {
      if (this.targetWins && this.stats[player.id].wins >= this.targetWins) {
        this.status = 'completed';
        this.winnerId = player.id;
        this.finishedAt = new Date().toISOString();
        return;
      }
    }

    if (this.rounds.length >= this.maxRounds) {
      this.status = 'completed';
      const [playerA, playerB] = this.players;
      const winsA = this.stats[playerA.id].wins;
      const winsB = this.stats[playerB.id].wins;
      this.winnerId = winsA > winsB ? playerA.id : winsB > winsA ? playerB.id : null;
      this.finishedAt = new Date().toISOString();
    }
  }

  playToCompletion() {
    while (this.status === 'active') this.playRound();
    return this.getSummary();
  }

  async playToCompletionAsync() {
    while (this.status === 'active') await this.playRoundAsync();
    return this.getSummary();
  }

  getSummary() {
    return {
      id: this.id,
      status: this.status,
      bestOf: this.bestOf,
      maxRounds: this.maxRounds,
      matchType: this.matchType,
      winnerId: this.winnerId,
      players: this.players.map((player) => ({
        id: player.id,
        name: player.name ?? player.id,
        stats: { ...this.stats[player.id] }
      })),
      rounds: structuredClone(this.rounds),
      startedAt: this.startedAt,
      finishedAt: this.finishedAt
    };
  }

  static replay(records) {
    return new ReplaySession(records);
  }
}

export class GameEngine {
  createMatch(options) {
    return new Match(options);
  }

  resolveRound(moveA, moveB) {
    return getRoundResult(moveA, moveB);
  }
}

export class ReplaySession {
  constructor(records) {
    if (!Array.isArray(records)) throw new TypeError('Replay records must be an array.');
    this.records = records.map((record) => {
      const result = getRoundResult(record.moveA, record.moveB);
      return { ...structuredClone(record), outcome: result.outcome };
    });
    this.index = -1;
  }

  get current() {
    return this.index >= 0 ? structuredClone(this.records[this.index]) : null;
  }

  get isFinished() {
    return this.index >= this.records.length - 1;
  }

  next() {
    if (this.index >= this.records.length - 1) return null;
    this.index += 1;
    return this.current;
  }

  previous() {
    if (this.index <= 0) return null;
    this.index -= 1;
    return this.current;
  }

  seek(roundIndex) {
    if (!Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= this.records.length) {
      throw new RangeError('Replay round index is outside the recorded match.');
    }
    this.index = roundIndex;
    return this.current;
  }

  reset() {
    this.index = -1;
    return this.current;
  }
}
