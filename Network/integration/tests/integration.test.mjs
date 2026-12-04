import test from 'node:test';
import assert from 'node:assert/strict';
import { createRealFrontendPort, productionCurriculum, validateProductionCurriculum } from '../dist/index.js';

function level(id) {
  const found = productionCurriculum.levels.find((item) => item.id === id);
  assert.ok(found, `Missing curriculum level ${id}`);
  return found;
}

function collect(port) {
  const events = [];
  port.subscribe((event) => events.push(event));
  return events;
}

function runToMissionUpdate(port, events, maxSteps = 300) {
  const startIndex = events.length;
  port.reset();
  for (let i = 0; i < maxSteps && !events.slice(startIndex).some((event) => event.type === 'MISSION_STATE_UPDATED'); i += 1) {
    port.step();
  }
  return events.slice(startIndex).filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1);
}

test('production curriculum contains six worlds and 36 unique levels', () => {
  assert.equal(productionCurriculum.worlds.length, 6);
  assert.equal(productionCurriculum.levels.length, 36);
  assert.equal(new Set(productionCurriculum.levels.map((item) => item.id)).size, 36);
  assert.deepEqual(validateProductionCurriculum(), []);
});

test('all 36 curriculum levels initialise and step without engine errors', () => {
  assert.equal(productionCurriculum.levels.length, 36);
  for (const authoredLevel of productionCurriculum.levels) {
    const port = createRealFrontendPort(authoredLevel);
    const events = collect(port);
    port.reset();
    port.step();
    assert.equal(
      events.some((event) => event.type === 'ERROR_OCCURRED'),
      false,
      `${authoredLevel.id} emitted an engine error`,
    );
    port.dispose();
  }
});

test('real BFS events drive an engine-verified first mission completion', () => {
  const port = createRealFrontendPort(level('ie-01-first-footbridge'));
  const events = collect(port);
  const update = runToMissionUpdate(port, events);
  assert.equal(update?.payload.completed, true);
  assert.ok(events.some((event) => event.type === 'NODE_VISITED'));
  assert.ok(events.some((event) => event.type === 'PATH_FOUND'));
  assert.ok(events.some((event) => event.type === 'ASSESSMENT_UPDATED'));
  port.dispose();
});

test('strategy conditions remain unmet until the learner explicitly chooses the strategy', () => {
  const port = createRealFrontendPort(level('ie-02-pebble-bay-treasure'));
  const events = collect(port);
  const first = runToMissionUpdate(port, events);
  assert.equal(first?.payload.completed, false);
  port.selectAlgorithm('bfs');
  const second = runToMissionUpdate(port, events);
  assert.equal(second?.payload.completed, true);
  port.dispose();
});

test('Dijkstra metric and path events are mapped to the frontend event envelope', () => {
  const port = createRealFrontendPort(level('rm-01-shortest-isnt-fastest'));
  const events = collect(port);
  runToMissionUpdate(port, events);
  const path = events.find((event) => event.type === 'PATH_FOUND');
  assert.ok(path);
  assert.ok(Array.isArray(path.payload.edgeIds));
  assert.equal(path.payload.metric, 'time');
  assert.ok(events.some((event) => event.type === 'DISTANCE_UPDATED'));
  port.dispose();
});

test('road changes use the engine planner and normalise route-recalculation payloads', () => {
  const port = createRealFrontendPort(level('rm-04-traffic-controller'));
  const events = collect(port);
  port.reset();
  for (let i = 0; i < 300 && !events.some((event) => event.type === 'SEARCH_COMPLETED'); i += 1) port.step();
  const graph = level('rm-04-traffic-controller').graph;
  const candidate = graph.edges.find((edge) => !edge.blocked);
  assert.ok(candidate);
  port.setEdgeBlocked(candidate.id, true);
  const recalculated = events.findLast((event) => event.type === 'ROUTE_RECALCULATED');
  assert.ok(recalculated);
  assert.ok(Array.isArray(recalculated.payload.nodeIds));
  assert.ok(Array.isArray(recalculated.payload.edgeIds));
  port.dispose();
});


test('geometry-only worlds initialise the real engine and require a learner-submitted position', () => {
  const port = createRealFrontendPort(level('sd-01-find-the-signal'));
  const events = collect(port);
  const initial = runToMissionUpdate(port, events);
  assert.equal(initial?.payload.completed, false);
  port.submitPosition({ x: 4, y: 3 });
  const submitted = events.filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1);
  assert.equal(submitted?.payload.completed, true);
  assert.ok(events.some((event) => event.type === 'GRAPH_INITIALISED'));
  port.dispose();
});

test('numeric answers are evaluated against the authored tolerance', () => {
  const port = createRealFrontendPort(level('gc-04-scale-switch'));
  const events = collect(port);
  const initial = runToMissionUpdate(port, events);
  assert.equal(initial?.payload.completed, false);
  port.submitNumericAnswer('real-distance', 12.2);
  const submitted = events.filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1);
  assert.equal(submitted?.payload.completed, true);
  port.dispose();
});

test('generic curriculum choices require an explicit learner submission', () => {
  const port = createRealFrontendPort(level('nc-01-friendship-web'));
  const events = collect(port);
  const initial = runToMissionUpdate(port, events);
  assert.equal(initial?.payload.completed, false);
  port.submitChoice('most-direct-connections', 'start');
  const submitted = events.filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1);
  assert.equal(submitted?.payload.completed, true);
  port.dispose();
});


test('representative missions complete across Network City and Grid City using curriculum conditions', () => {
  const network = createRealFrontendPort(level('nc-01-friendship-web'));
  const networkEvents = collect(network);
  const networkInitial = runToMissionUpdate(network, networkEvents);
  assert.equal(networkInitial?.payload.completed, false);
  network.submitChoice('most-direct-connections', 'start');
  assert.equal(networkEvents.filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1)?.payload.completed, true);
  network.dispose();

  const grid = createRealFrontendPort(level('gc-01-meet-at-the-park'));
  const gridEvents = collect(grid);
  const gridInitial = runToMissionUpdate(grid, gridEvents);
  assert.equal(gridInitial?.payload.completed, false);
  grid.submitPosition({ x: 4, y: 3 });
  assert.equal(gridEvents.filter((event) => event.type === 'MISSION_STATE_UPDATED').at(-1)?.payload.completed, true);
  grid.dispose();
});

test('representative Navigator HQ mission requires explicit BFS choice and engine path evidence', () => {
  const port = createRealFrontendPort(level('nhq-01-island-network'));
  const events = collect(port);
  const beforeChoice = runToMissionUpdate(port, events);
  assert.equal(beforeChoice?.payload.completed, false);
  port.selectAlgorithm('bfs');
  const afterChoice = runToMissionUpdate(port, events);
  assert.equal(afterChoice?.payload.completed, true);
  port.dispose();
});

test('weighted route mission completes only after the learner chooses its configured metric', () => {
  const port = createRealFrontendPort(level('rm-01-shortest-isnt-fastest'));
  const events = collect(port);
  const beforeChoice = runToMissionUpdate(port, events);
  assert.equal(beforeChoice?.payload.completed, false);
  port.selectMetric('time');
  const afterChoice = runToMissionUpdate(port, events);
  assert.equal(afterChoice?.payload.completed, true);
  port.dispose();
});


test('assessment independence reflects actual hint use rather than hint availability', () => {
  const withoutHint = createRealFrontendPort(level('ie-01-first-footbridge'));
  const firstEvents = collect(withoutHint);
  runToMissionUpdate(withoutHint, firstEvents);
  const independent = firstEvents.filter((event) => event.type === 'ASSESSMENT_UPDATED').at(-1);
  assert.equal(independent?.payload.independentlyCompleted, true);
  withoutHint.dispose();

  const withHint = createRealFrontendPort(level('ie-01-first-footbridge'));
  const secondEvents = collect(withHint);
  withHint.recordHintUsed();
  runToMissionUpdate(withHint, secondEvents);
  const supported = secondEvents.filter((event) => event.type === 'ASSESSMENT_UPDATED').at(-1);
  assert.equal(supported?.payload.independentlyCompleted, false);
  assert.equal(supported?.payload.hintsUsed, 1);
  withHint.dispose();
});

test('unsupported network-cost extension never produces a fabricated completion', () => {
  const port = createRealFrontendPort(level('rm-05-cheapest-connection'));
  const events = collect(port);
  const update = runToMissionUpdate(port, events);
  assert.equal(update?.payload.completed, false);
  const condition = update.payload.conditions.find((item) => item.type === 'network-cost-at-most');
  assert.equal(condition?.satisfied, false);
  assert.match(condition?.explanation ?? '', /not implemented/);
  port.dispose();
});

test('Space Detective angle rays use the real engine triangulation estimate and residual error', () => {
  const port = createRealFrontendPort(level('sd-03-angle-detectives'));
  const events = collect(port);
  const update = runToMissionUpdate(port, events);
  assert.equal(update?.payload.completed, false);
  const estimate = events.findLast((event) => event.type === 'POSITION_ESTIMATED');
  assert.ok(estimate, 'expected Agent 1 to publish POSITION_ESTIMATED');
  assert.ok(Math.abs(estimate.payload.position.x - 4) < 0.01);
  assert.ok(Math.abs(estimate.payload.position.y - 4) < 0.01);
  assert.equal(typeof estimate.payload.residualError, 'number');
  port.submitPosition({ x: 4, y: 4 });
  const submitted = events.findLast((event) => event.type === 'MISSION_STATE_UPDATED');
  assert.equal(submitted?.payload.completed, true);
  port.dispose();
});
