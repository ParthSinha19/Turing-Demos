import { GameEngine } from '../game/Match.js';
import { MOVES } from '../game/rules.js';

function createBot(factory, idSuffix) {
  const bot = factory();
  if (!bot || typeof bot.chooseMove !== 'function' && typeof bot.chooseDecision !== 'function') {
    throw new TypeError('A bot factory must return a bot with chooseMove() or chooseDecision().');
  }
  bot.id = `${bot.id ?? 'bot'}-${idSuffix}`;
  return bot;
}

function disposeBots(...bots) {
  for (const bot of bots) {
    try { bot?.dispose?.(); } catch { /* disposal must not hide a match result */ }
  }
}

export class Simulator {
  constructor({ seed = 1 } = {}) {
    this.seed = seed;
    this.engine = new GameEngine();
  }

  runMatch({ botAFactory, botBFactory, bestOf = 5, matchIndex = 0 }) {
    const botA = createBot(botAFactory, `${matchIndex}-a`);
    const botB = createBot(botBFactory, `${matchIndex}-b`);
    const match = this.engine.createMatch({
      players: [botA, botB],
      bestOf,
      seed: this.seed + matchIndex,
      matchId: `simulation-${matchIndex + 1}`
    });
    return match.playToCompletion();
  }

  runSeries({ botAFactory, botBFactory, matches = 100, bestOf = 5, alternateSeats = true } = {}) {
    if (!Number.isInteger(matches) || matches < 1) throw new RangeError('matches must be a positive integer.');
    const results = [];
    let aWins = 0;
    let bWins = 0;
    let draws = 0;

    for (let index = 0; index < matches; index += 1) {
      const swap = alternateSeats && index % 2 === 1;
      const summary = this.runMatch({
        botAFactory: swap ? botBFactory : botAFactory,
        botBFactory: swap ? botAFactory : botBFactory,
        bestOf,
        matchIndex: index
      });
      const firstId = summary.players[0].id;
      const winner = summary.winnerId;
      if (!winner) draws += 1;
      else if ((!swap && winner === firstId) || (swap && winner !== firstId)) aWins += 1;
      else bWins += 1;
      results.push({ ...summary, originalSeatSwapped: swap });
    }

    return {
      matches,
      bestOf,
      totals: { aWins, bWins, draws },
      rates: {
        aWinRate: aWins / matches,
        bWinRate: bWins / matches,
        drawRate: draws / matches
      },
      results
    };
  }

  async runMatchAsync({ botAFactory, botBFactory, bestOf = 5, matchIndex = 0 }) {
    let botA;
    let botB;
    try {
      botA = createBot(botAFactory, `${matchIndex}-a`);
      botB = createBot(botBFactory, `${matchIndex}-b`);
      const match = this.engine.createMatch({
        players: [botA, botB],
        bestOf,
        seed: this.seed + matchIndex,
        matchId: `simulation-${matchIndex + 1}`
      });
      return await match.playToCompletionAsync();
    } finally {
      disposeBots(botA, botB);
    }
  }

  async runSeriesAsync({ botAFactory, botBFactory, matches = 100, bestOf = 5, alternateSeats = true } = {}) {
    if (!Number.isInteger(matches) || matches < 1) throw new RangeError('matches must be a positive integer.');
    const results = [];
    let aWins = 0;
    let bWins = 0;
    let draws = 0;

    for (let index = 0; index < matches; index += 1) {
      const swap = alternateSeats && index % 2 === 1;
      const summary = await this.runMatchAsync({
        botAFactory: swap ? botBFactory : botAFactory,
        botBFactory: swap ? botAFactory : botBFactory,
        bestOf,
        matchIndex: index
      });
      const firstId = summary.players[0].id;
      const winner = summary.winnerId;
      if (!winner) draws += 1;
      else if ((!swap && winner === firstId) || (swap && winner !== firstId)) aWins += 1;
      else bWins += 1;
      results.push({ ...summary, originalSeatSwapped: swap });
    }

    return {
      matches,
      bestOf,
      totals: { aWins, bWins, draws },
      rates: {
        aWinRate: aWins / matches,
        bWinRate: bWins / matches,
        drawRate: draws / matches
      },
      results
    };
  }

  async evaluateBotAsync({ botFactory, opponents, matchesPerOpponent = 100, bestOf = 5 } = {}) {
    if (!Array.isArray(opponents) || opponents.length === 0) {
      throw new TypeError('At least one baseline opponent is required.');
    }

    const evaluations = [];
    for (const opponent of opponents) {
      const moveCounts = Object.fromEntries(MOVES.map((move) => [move, 0]));
      let wins = 0;
      let losses = 0;
      let draws = 0;
      let predictionCount = 0;
      let correctPredictions = 0;
      let roundCount = 0;

      for (let matchIndex = 0; matchIndex < matchesPerOpponent; matchIndex += 1) {
        const swap = matchIndex % 2 === 1;
        let candidate;
        let rival;
        try {
          candidate = createBot(botFactory, `candidate-${matchIndex}`);
          rival = createBot(opponent.factory, `opponent-${matchIndex}`);
          const players = swap ? [rival, candidate] : [candidate, rival];
          const candidateSeat = swap ? 1 : 0;
          const match = this.engine.createMatch({
            players,
            bestOf,
            seed: this.seed + matchIndex,
            matchId: `evaluation-${opponent.name}-${matchIndex + 1}`
          });
          const summary = await match.playToCompletionAsync();
          if (!summary.winnerId) draws += 1;
          else if (summary.winnerId === candidate.id) wins += 1;
          else losses += 1;

          for (const round of summary.rounds) {
            const candidateMove = candidateSeat === 0 ? round.moveA : round.moveB;
            const rivalMove = candidateSeat === 0 ? round.moveB : round.moveA;
            moveCounts[candidateMove] += 1;
            roundCount += 1;
            const prediction = round.predictions[candidate.id];
            if (prediction) {
              predictionCount += 1;
              if (prediction === rivalMove) correctPredictions += 1;
            }
          }
        } finally {
          disposeBots(candidate, rival);
        }
      }

      evaluations.push({
        opponent: opponent.name,
        matches: matchesPerOpponent,
        wins,
        losses,
        draws,
        winRate: wins / matchesPerOpponent,
        lossRate: losses / matchesPerOpponent,
        drawRate: draws / matchesPerOpponent,
        rounds: roundCount,
        moveFrequencies: moveCounts,
        predictionCount,
        predictionAccuracy: predictionCount ? correctPredictions / predictionCount : null
      });
    }

    const totalMatches = evaluations.reduce((sum, item) => sum + item.matches, 0);
    const totalWins = evaluations.reduce((sum, item) => sum + item.wins, 0);
    const totalLosses = evaluations.reduce((sum, item) => sum + item.losses, 0);
    const totalDraws = evaluations.reduce((sum, item) => sum + item.draws, 0);
    return {
      totalMatches,
      totals: { wins: totalWins, losses: totalLosses, draws: totalDraws },
      rates: {
        winRate: totalWins / totalMatches,
        lossRate: totalLosses / totalMatches,
        drawRate: totalDraws / totalMatches
      },
      opponents: evaluations
    };
  }

  evaluateBot({ botFactory, opponents, matchesPerOpponent = 100, bestOf = 5 } = {}) {
    if (!Array.isArray(opponents) || opponents.length === 0) {
      throw new TypeError('At least one baseline opponent is required.');
    }

    const evaluations = opponents.map((opponent, opponentIndex) => {
      const candidateFactory = () => {
        const bot = botFactory();
        bot.id = 'candidate-bot';
        return bot;
      };
      const series = this.runSeries({
        botAFactory: candidateFactory,
        botBFactory: opponent.factory,
        matches: matchesPerOpponent,
        bestOf,
        alternateSeats: true
      });
      const moveCounts = Object.fromEntries(MOVES.map((move) => [move, 0]));
      let predictionCount = 0;
      let correctPredictions = 0;
      let roundCount = 0;

      for (const match of series.results) {
        const botIsFirst = match.players[0].id.startsWith('candidate-');
        const candidateId = match.players.find((player) => player.id.startsWith('candidate-'))?.id;
        if (!candidateId) continue;
        for (const round of match.rounds) {
          const candidateMove = botIsFirst ? round.moveA : round.moveB;
          const opponentMove = botIsFirst ? round.moveB : round.moveA;
          moveCounts[candidateMove] += 1;
          roundCount += 1;
          const prediction = round.predictions[candidateId];
          if (prediction) {
            predictionCount += 1;
            if (prediction === opponentMove) correctPredictions += 1;
          }
        }
      }

      return {
        opponent: opponent.name,
        matches: series.matches,
        wins: series.totals.aWins,
        losses: series.totals.bWins,
        draws: series.totals.draws,
        winRate: series.rates.aWinRate,
        lossRate: series.rates.bWinRate,
        drawRate: series.rates.drawRate,
        rounds: roundCount,
        moveFrequencies: moveCounts,
        predictionCount,
        predictionAccuracy: predictionCount ? correctPredictions / predictionCount : null
      };
    });

    const totalMatches = evaluations.reduce((sum, item) => sum + item.matches, 0);
    const totalWins = evaluations.reduce((sum, item) => sum + item.wins, 0);
    const totalLosses = evaluations.reduce((sum, item) => sum + item.losses, 0);
    const totalDraws = evaluations.reduce((sum, item) => sum + item.draws, 0);
    return {
      totalMatches,
      totals: { wins: totalWins, losses: totalLosses, draws: totalDraws },
      rates: {
        winRate: totalWins / totalMatches,
        lossRate: totalLosses / totalMatches,
        drawRate: totalDraws / totalMatches
      },
      opponents: evaluations
    };
  }
}
