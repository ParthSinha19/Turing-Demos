'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const pythonChallenges = JSON.parse(fs.readFileSync(path.join(root, 'backend/data/python_challenges.json'), 'utf8'));

const html = fs.readFileSync(path.join(root, 'chess-bot-creator.html'), 'utf8');
const pagesEntryPath = path.join(root, 'index.html');
assert.ok(fs.existsSync(pagesEntryPath), 'GitHub Pages needs an index.html in the published game folder.');
const pagesEntry = fs.readFileSync(pagesEntryPath, 'utf8');
assert.equal(pagesEntry, html, 'index.html must stay in sync with the canonical chess-bot-creator.html source.');
assert.doesNotMatch(pagesEntry, /<(?:script|link)\b[^>]+(?:src|href)=["']\//i, 'Frontend assets must use relative paths so project Pages URLs work.');
for (const match of pagesEntry.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
  const asset = match[1];
  if (/^(?:#|data:|https?:|mailto:|tel:|javascript:)/i.test(asset)) continue;
  const assetPath = path.resolve(root, asset.split(/[?#]/, 1)[0]);
  assert.ok(assetPath.startsWith(root + path.sep), `Asset path escapes the game folder: ${asset}`);
  assert.ok(fs.existsSync(assetPath), `GitHub Pages entry references a missing asset: ${asset}`);
}
const css = fs.readFileSync(path.join(root, 'css/app.css'), 'utf8');
for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
  const asset = match[1].trim();
  if (/^(?:data:|https?:|#)/i.test(asset)) continue;
  const assetPath = path.resolve(root, 'css', asset);
  assert.ok(assetPath.startsWith(root + path.sep), `CSS asset path escapes the game folder: ${asset}`);
  assert.ok(fs.existsSync(assetPath), `CSS references a missing local asset: ${asset}`);
}
const appMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(appMatch, 'The integrated HTML must contain the application script.');
const app = appMatch[1];
const requiredScripts = [
  'backend/js/engine-adapter.js',
  'backend/js/bot-api.js',
  'backend/js/bots.js',
  'backend/js/block-interpreter.js',
  'backend/js/workshop-adapter.js',
  'backend/js/python-client.js',
  'backend/js/simulation.js',
  'backend/js/browser-entry.js'
];
for (const file of requiredScripts) {
  assert.ok(fs.existsSync(path.join(root, file)), `Missing frontend dependency ${file}`);
  assert.ok(html.includes(`src="${file}"`), `HTML does not load ${file}`);
}
const chessIndex = html.indexOf('vendor/chess.min.js');
const backendIndex = html.indexOf(`src="${requiredScripts[0]}"`);
const inlineIndex = html.indexOf('<script>', backendIndex);
assert.ok(chessIndex >= 0 && chessIndex < backendIndex && backendIndex < inlineIndex, 'chess.js, backend scripts and application script must load in that order.');

for (const token of [
  'new BACKEND.Engine.ChessEngine()',
  'BACKEND.API.validateUci',
  'new BACKEND.Bots.StrategicBot()',
  'new BACKEND.Bots.MinimaxBot',
  'new BACKEND.Blocks.BlockProgramBot',
  'BACKEND.Workshop.compileBarebonesProgram',
  'new BACKEND.Python.PythonBot',
  'BACKEND.Simulation.playMatch',
  'BACKEND.Simulation.runRoundRobin',
  'function undoMove()',
  'function replayLastGame()',
  'function addStructuredRule()',
  'function runPythonMissionDemo()',
  'function runTournamentMissionDemo()',
  'function loadPythonChallenges()',
  'function loadPythonChallenge()',
  "fetch('backend/data/python_challenges.json'"
]) assert.ok(app.includes(token), `Expected integration behaviour is missing: ${token}`);

assert.ok(html.includes('onkeydown=') && html.includes('role="button"') && html.includes('tabindex="0"'), 'Strategy chips should support keyboard activation.');
assert.ok(html.includes('role="tablist"') && html.includes('aria-selected="false"'), 'Workshop modes should expose keyboard-operable tab semantics.');
assert.ok(html.includes('prefers-reduced-motion:reduce'), 'Motion should respect the reduced-motion preference.');
assert.ok(app.includes("opponentType === 'botVsBot'"), 'Bot-vs-bot boards must not accept competing manual moves.');
assert.ok(app.includes('signal: controller.signal'), 'Starting a new match or replay must cancel stale bot simulation work.');
assert.ok(app.includes('saveData.assistedChoices.protectValuablePieces = profile.settings.protectValuablePieces !== false'), 'Loading a saved Assisted bot must restore its defensive settings.');
assert.ok(!app.includes("addEventListener('change', newGame)"), 'Opponent changes must not register a duplicate game-start handler.');

for (const requiredId of ['board', 'moveHistory', 'botName', 'savedBotsSelect', 'dropzone', 'structuredRules', 'ruleFeedback', 'settingProtectValuable', 'settingAvoidAttacked', 'settingProtectKing', 'pythonChallengeSelect', 'pythonChallengeInfo', 'codeArea', 'labResults', 'tournamentResult', 'missionList']) {
  assert.ok(html.includes(`id="${requiredId}"`), `Missing UI element #${requiredId}`);
}

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
assert.deepEqual([...new Set(duplicates)], [], `Duplicate HTML ids found: ${[...new Set(duplicates)].join(', ')}`);

const missionStart = app.indexOf('const missions = [');
const missionEnd = app.indexOf('\n];', missionStart) + 3;
assert.ok(missionStart >= 0 && missionEnd > missionStart, 'Could not locate the mission data.');
const missionSource = app.slice(missionStart, missionEnd).replace('const missions =', 'globalThis.missions =');
const missionContext = {};
vm.runInNewContext(missionSource, missionContext, { timeout: 1000 });
const missions = missionContext.missions;
assert.equal(missions.length, 6, 'Expected six integrated missions for Years 3–6.');
assert.equal(pythonChallenges.version, 1);
assert.equal(pythonChallenges.challenges.length, 6, 'Expected six progressive Python challenges.');
assert.ok(pythonChallenges.challenges.every((challenge) => challenge.starter_code && challenge.hint && challenge.success_criteria?.length), 'Every Python challenge needs starter code, a hint and success criteria.');
assert.ok(app.includes('new BACKEND.Python.PythonBot'), 'Programmer Mode must route code through the Python client, not browser eval.');
assert.doesNotMatch(app, /\beval\s*\(|new Function\s*\(/, 'Student code must not be evaluated in the page.');
for (const mission of missions) {
  for (const field of ['objective', 'do', 'dont', 'why', 'activities', 'hint', 'challenge', 'repeat', 'assessment', 'steps']) {
    assert.ok(mission[field] != null, `Mission ${mission.id} is missing ${field}.`);
  }
  assert.ok(mission.steps.length >= 2, `Mission ${mission.id} needs a repeatable multi-step demonstration.`);
  assert.ok(mission.steps.every((step) => typeof step.text === 'string' && step.text.length > 10), `Mission ${mission.id} has an incomplete demonstration step.`);
  assert.ok(Array.isArray(mission.assessment.options) && mission.assessment.options.length >= 2, `Mission ${mission.id} needs assessment options.`);
  assert.ok(mission.assessment.answer >= 0 && mission.assessment.answer < mission.assessment.options.length, `Mission ${mission.id} has an invalid assessment answer.`);
}

const handlers = [...html.matchAll(/on(?:click|change|dragstart|drop)="([A-Za-z_$][\w$]*)\(/g)].map((match) => match[1]);
const exported = new Set([...app.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)].map((match) => match[1]));
for (const handler of new Set(handlers)) {
  assert.ok(exported.has(handler), `Inline UI handler ${handler} is not exported to the page.`);
}

console.log('✓ integrated HTML loads all backend scripts in dependency order');
console.log('✓ frontend calls real chess engine, bot, block, Python and simulation APIs');
console.log('✓ Bare-Bones rule builder, six mission records and six Python challenges pass curriculum checks');
console.log('✓ UI IDs and inline handlers pass static consistency checks');
console.log('✓ GitHub Pages index.html and all local frontend/CSS assets resolve');
