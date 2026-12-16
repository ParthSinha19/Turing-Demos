import { createMatchController } from '../core/match.js';
import { DEFAULT_SETTINGS } from '../core/game.js';
import { normalizeSeed } from '../core/random.js';
import { invariant } from '../core/errors.js';

function createStats(bot) {
  return {
    botId: bot.id ?? bot.name,
    name: bot.name ?? bot.id ?? 'Unnamed bot',
    wins: 0,
    losses: 0,
    draws: 0,
    games: 0,
    winRate: 0,
    drawRate: 0,
    points: 0,
  };
}

function finalizeStats(stats) {
  for (const item of Object.values(stats)) {
    item.winRate = item.games ? item.wins / item.games : 0;
    item.drawRate = item.games ? item.draws / item.games : 0;
    item.points = item.wins * 3 + item.draws;
  }
  return stats;
}

function countResult(statsA, statsB, winner, botAMark) {
  statsA.games += 1;
  statsB.games += 1;
  if (!winner) {
    statsA.draws += 1;
    statsB.draws += 1;
  } else {
    const botAWon = winner === botAMark;
    if (botAWon) { statsA.wins += 1; statsB.losses += 1; }
    else { statsB.wins += 1; statsA.losses += 1; }
  }
}

export async function runSingleBotMatch({ botA, botB, botAIsFirstMark = true, settings = {}, seed = 1, id } = {}) {
  invariant(botA && typeof botA.chooseMove === 'function' && botB && typeof botB.chooseMove === 'function',
    'INVALID_BOTS', 'Both match participants must implement chooseMove().');
  const symbols = settings.symbols ?? DEFAULT_SETTINGS.symbols;
  const firstMark = symbols[0];
  const secondMark = symbols[1];
  const botAMark = botAIsFirstMark ? firstMark : secondMark;
  const players = botAIsFirstMark
    ? { [firstMark]: { type: 'bot', bot: botA }, [secondMark]: { type: 'bot', bot: botB } }
    : { [firstMark]: { type: 'bot', bot: botB }, [secondMark]: { type: 'bot', bot: botA } };
  const match = createMatchController({ players, settings, seed, id });
  const snapshot = await match.runBotsToEnd({ maxMoves: 9 });
  if (snapshot.state.status === 'active') throw new Error('Bot-vs-bot simulation stopped before the game ended.');
  return {
    history: match.exportHistory(),
    result: { status: snapshot.state.status, winner: snapshot.state.winner, loser: snapshot.state.loser, winningLine: snapshot.state.winningLine },
    moves: snapshot.state.moves.length,
    botAMark,
  };
}

export async function simulateBatch({
  botA,
  botB,
  games = 100,
  swapSides = true,
  settings = {},
  seed = 1,
  includeMatches = false,
} = {}) {
  invariant(botA && typeof botA.chooseMove === 'function' && botB && typeof botB.chooseMove === 'function', 'INVALID_BOTS', 'botA and botB must implement chooseMove().');
  invariant(Number.isInteger(games) && games > 0 && games <= 10_000, 'INVALID_GAME_COUNT', 'games must be an integer between 1 and 10,000.');
  const stats = { A: createStats(botA), B: createStats(botB) };
  const matches = [];
  const baseSeed = normalizeSeed(seed);
  for (let index = 0; index < games; index += 1) {
    const botAIsFirstMark = !swapSides || index % 2 === 0;
    const matchSeed = (baseSeed + Math.imul(index + 1, 0x9E3779B1)) >>> 0;
    const result = await runSingleBotMatch({ botA, botB, botAIsFirstMark, settings, seed: matchSeed, id: `sim-${baseSeed.toString(16)}-${index + 1}` });
    countResult(stats.A, stats.B, result.result.winner, result.botAMark);
    if (includeMatches) matches.push({ index: index + 1, botAIsFirstMark, ...result });
  }
  return {
    schemaVersion: 1,
    gameId: 'tic-tac-toe',
    seed: baseSeed,
    games,
    swapSides,
    stats: finalizeStats(stats),
    matches: includeMatches ? matches : undefined,
  };
}

export async function evaluateAgainstBaselines(bot, baselines, options = {}) {
  invariant(Array.isArray(baselines) && baselines.length > 0, 'NO_BASELINES', 'At least one baseline bot is required.');
  const results = [];
  for (let index = 0; index < baselines.length; index += 1) {
    const baseline = baselines[index];
    const result = await simulateBatch({
      botA: bot,
      botB: baseline,
      games: options.gamesPerBaseline ?? 100,
      swapSides: options.swapSides ?? true,
      settings: options.settings,
      seed: (normalizeSeed(options.seed ?? 1) + index * 7919) >>> 0,
    });
    results.push({ opponent: { id: baseline.id, name: baseline.name }, ...result });
  }
  return { bot: { id: bot.id, name: bot.name, version: bot.version }, results };
}

export async function compareBotVersions(versions, options = {}) {
  invariant(Array.isArray(versions) && versions.length >= 2, 'NOT_ENOUGH_VERSIONS', 'At least two bot versions are required.');
  const table = versions.map((bot) => ({ botId: bot.id, name: bot.name, version: bot.version, wins: 0, losses: 0, draws: 0, games: 0, points: 0 }));
  const matchups = [];
  let pairIndex = 0;
  for (let i = 0; i < versions.length; i += 1) {
    for (let j = i + 1; j < versions.length; j += 1) {
      const result = await simulateBatch({
        botA: versions[i], botB: versions[j],
        games: options.gamesPerPair ?? 50,
        swapSides: options.swapSides ?? true,
        settings: options.settings,
        seed: (normalizeSeed(options.seed ?? 1) + pairIndex * 104729) >>> 0,
      });
      const a = result.stats.A;
      const b = result.stats.B;
      Object.assign(table[i], addStats(table[i], a));
      Object.assign(table[j], addStats(table[j], b));
      matchups.push({ botA: versions[i].id, botB: versions[j].id, result });
      pairIndex += 1;
    }
  }
  table.forEach((item) => {
    item.winRate = item.games ? item.wins / item.games : 0;
    item.drawRate = item.games ? item.draws / item.games : 0;
  });
  table.sort((a, b) => b.points - a.points || b.winRate - a.winRate || b.draws - a.draws);
  return { rankings: table, matchups };
}

function addStats(target, source) {
  return {
    wins: target.wins + source.wins,
    losses: target.losses + source.losses,
    draws: target.draws + source.draws,
    games: target.games + source.games,
    points: target.points + source.points,
  };
}
