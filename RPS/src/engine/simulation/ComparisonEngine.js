import { Simulator } from './Simulator.js';

export class ComparisonEngine {
  constructor({ seed = 1 } = {}) {
    this.simulator = new Simulator({ seed });
  }

  compare({ versions, matchesPerPair = 100, bestOf = 5 } = {}) {
    if (!Array.isArray(versions) || versions.length < 2) {
      throw new TypeError('At least two bot versions are required for comparison.');
    }

    const standings = versions.map((version) => ({
      id: version.id,
      name: version.name,
      version: version.version ?? '1.0.0',
      matches: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      points: 0
    }));
    const matchups = [];

    for (let left = 0; left < versions.length; left += 1) {
      for (let right = left + 1; right < versions.length; right += 1) {
        const a = versions[left];
        const b = versions[right];
        const series = this.simulator.runSeries({
          botAFactory: a.factory,
          botBFactory: b.factory,
          matches: matchesPerPair,
          bestOf,
          alternateSeats: true
        });
        const entryA = standings[left];
        const entryB = standings[right];
        entryA.matches += matchesPerPair;
        entryB.matches += matchesPerPair;
        entryA.wins += series.totals.aWins;
        entryA.losses += series.totals.bWins;
        entryA.draws += series.totals.draws;
        entryB.wins += series.totals.bWins;
        entryB.losses += series.totals.aWins;
        entryB.draws += series.totals.draws;
        entryA.points += series.totals.aWins * 3 + series.totals.draws;
        entryB.points += series.totals.bWins * 3 + series.totals.draws;
        matchups.push({ a: a.name, b: b.name, totals: series.totals, rates: series.rates });
      }
    }

    standings.sort((a, b) => b.points - a.points || b.wins - a.wins);
    return { standings, matchups, matchesPerPair, bestOf };
  }

  async compareAsync({ versions, matchesPerPair = 100, bestOf = 5 } = {}) {
    if (!Array.isArray(versions) || versions.length < 2) {
      throw new TypeError('At least two bot versions are required for comparison.');
    }
    const standings = versions.map((version) => ({
      id: version.id,
      name: version.name,
      version: version.version ?? '1.0.0',
      matches: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      points: 0
    }));
    const matchups = [];

    for (let left = 0; left < versions.length; left += 1) {
      for (let right = left + 1; right < versions.length; right += 1) {
        const a = versions[left];
        const b = versions[right];
        const series = await this.simulator.runSeriesAsync({
          botAFactory: a.factory,
          botBFactory: b.factory,
          matches: matchesPerPair,
          bestOf,
          alternateSeats: true
        });
        const entryA = standings[left];
        const entryB = standings[right];
        entryA.matches += matchesPerPair;
        entryB.matches += matchesPerPair;
        entryA.wins += series.totals.aWins;
        entryA.losses += series.totals.bWins;
        entryA.draws += series.totals.draws;
        entryB.wins += series.totals.bWins;
        entryB.losses += series.totals.aWins;
        entryB.draws += series.totals.draws;
        entryA.points += series.totals.aWins * 3 + series.totals.draws;
        entryB.points += series.totals.bWins * 3 + series.totals.draws;
        matchups.push({ a: a.name, b: b.name, totals: series.totals, rates: series.rates });
      }
    }
    standings.sort((a, b) => b.points - a.points || b.wins - a.wins);
    return { standings, matchups, matchesPerPair, bestOf };
  }

}
