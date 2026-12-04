import test from 'node:test';
import assert from 'node:assert/strict';
import { Graph, DijkstraSession, NavigationPlanner, EngineEventBus } from '../dist/index.js';
import { sampleGraph } from './helpers.mjs';

test('Dijkstra selects routes according to the explicitly requested metric', () => {
  const graph = new Graph(sampleGraph());
  const distance = new DijkstraSession(graph, 'A', 'D', 'distance').runToCompletion();
  const time = new DijkstraSession(graph, 'A', 'D', 'time').runToCompletion();
  const cost = new DijkstraSession(graph, 'A', 'D', 'cost').runToCompletion();
  assert.deepEqual(distance.pathNodeIds, ['A', 'B', 'D']);
  assert.equal(distance.totalCost, 3);
  assert.deepEqual(time.pathNodeIds, ['A', 'C', 'D']);
  assert.equal(time.totalCost, 3);
  assert.deepEqual(cost.pathNodeIds, ['A', 'B', 'D']);
  assert.equal(cost.totalCost, 3);
});

test('Dijkstra publishes tentative distance changes and intermediate selections', () => {
  const bus = new EngineEventBus('session', 'run');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const session = new DijkstraSession(new Graph(sampleGraph()), 'A', 'D', 'distance', bus);
  session.step();
  assert.equal(session.state.currentNodeId, 'A');
  assert.ok(events.some((event) => event.type === 'DISTANCE_UPDATED' && event.payload.nodeId === 'B'));
  const result = session.runToCompletion();
  assert.equal(result.reachable, true);
  assert.equal(events.at(-1).type, 'SEARCH_COMPLETED');
});

test('road closure leads to a recalculated alternative route', () => {
  const graph = new Graph(sampleGraph());
  const planner = new NavigationPlanner(graph);
  const original = planner.shortestWeightedPath('A', 'D', 'distance');
  assert.deepEqual(original.pathNodeIds, ['A', 'B', 'D']);
  planner.blockRoad('AB');
  const alternative = planner.recalculateRoute('A', 'D', 'distance');
  assert.deepEqual(alternative.pathNodeIds, ['A', 'C', 'D']);
  planner.unblockRoad('AB');
  assert.deepEqual(planner.shortestWeightedPath('A', 'D', 'distance').pathNodeIds, ['A', 'B', 'D']);
});

test('unweighted shortest path minimises number of edges', () => {
  const graph = new Graph({
    nodes: ['A', 'B', 'C', 'D'].map((id) => ({ id })),
    edges: [
      { id: 'AB', source: 'A', target: 'B' },
      { id: 'BD', source: 'B', target: 'D' },
      { id: 'AC', source: 'A', target: 'C' },
      { id: 'CD', source: 'C', target: 'D' },
    ],
  });
  const result = new NavigationPlanner(graph).shortestUnweightedPath('A', 'D');
  assert.equal(result.pathNodeIds.length, 3);
  assert.equal(result.totalCost, 2);
});

test('Dijkstra rejects a missing metric instead of substituting another weight', () => {
  const graph = new Graph({ nodes: [{ id: 'A' }, { id: 'B' }], edges: [{ id: 'AB', source: 'A', target: 'B', weights: { distance: 3 } }] });
  assert.throws(() => new DijkstraSession(graph, 'A', 'B', 'time').runToCompletion(), /does not define the 'time' metric/);
});

test('unreachable targets return an explicit unreachable result', () => {
  const graph = new Graph({ nodes: [{ id: 'A' }, { id: 'B' }], edges: [] });
  const result = new DijkstraSession(graph, 'A', 'B', 'distance').runToCompletion();
  assert.equal(result.reachable, false);
  assert.deepEqual(result.pathNodeIds, []);
  assert.equal(result.totalCost, null);
});

test('Dijkstra reset clears prior state and begins a new event run', () => {
  const bus = new EngineEventBus('session', 'initial');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const session = new DijkstraSession(new Graph(sampleGraph()), 'A', 'D', 'distance', bus);
  session.runToCompletion();
  const firstRun = events.at(-1).runId;
  session.reset();
  assert.equal(session.state.completed, false);
  assert.deepEqual(session.state.exploredNodeIds, []);
  session.step();
  assert.notEqual(events.at(-1).runId, firstRun);
});

test('Dijkstra path reconstruction retains the exact selected parallel edge', () => {
  const graph = new Graph({
    nodes: [{ id: 'A' }, { id: 'B' }],
    edges: [
      { id: 'slow-road', source: 'A', target: 'B', weights: { distance: 9 } },
      { id: 'fast-road', source: 'A', target: 'B', weights: { distance: 2 } },
    ],
  });
  const result = new DijkstraSession(graph, 'A', 'B', 'distance').runToCompletion();
  assert.deepEqual(result.pathEdgeIds, ['fast-road']);
  assert.equal(result.totalCost, 2);
});
