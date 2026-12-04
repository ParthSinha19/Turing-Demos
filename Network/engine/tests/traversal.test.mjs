import test from 'node:test';
import assert from 'node:assert/strict';
import { Graph, TraversalSession, EngineEventBus } from '../dist/index.js';

const graphConfig = {
  nodes: ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => ({ id })),
  edges: [
    { id: 'AB', source: 'A', target: 'B' },
    { id: 'AC', source: 'A', target: 'C' },
    { id: 'BD', source: 'B', target: 'D' },
    { id: 'CE', source: 'C', target: 'E' },
    { id: 'DE', source: 'D', target: 'E' },
  ],
};

test('BFS exposes ordered intermediate state and finds the fewest-edge path', () => {
  const graph = new Graph(graphConfig);
  const events = [];
  const bus = new EngineEventBus('session', 'run', () => 10);
  bus.subscribe((event) => events.push(event));
  const session = new TraversalSession(graph, 'bfs', 'A', 'E', bus);
  assert.equal(session.state.completed, false);
  session.step();
  assert.deepEqual(session.state.discoveredNodeIds, ['A']);
  assert.deepEqual(session.state.frontierNodeIds, ['A']);
  const result = session.runToCompletion();
  assert.equal(result.state.targetFound, true);
  assert.deepEqual(result.pathNodeIds, ['A', 'C', 'E']);
  assert.equal(result.pathEdgeIds.length, 2);
  assert.ok(events.some((event) => event.type === 'FRONTIER_UPDATED'));
  assert.ok(events.some((event) => event.type === 'PATH_FOUND'));
  assert.equal(events.at(-1).type, 'SEARCH_COMPLETED');
});

test('DFS exposes backtracking and safely handles cycles', () => {
  const graph = new Graph({
    nodes: ['A', 'B', 'C', 'D'].map((id) => ({ id })),
    edges: [
      { id: 'AB', source: 'A', target: 'B' },
      { id: 'BC', source: 'B', target: 'C' },
      { id: 'CA', source: 'C', target: 'A' },
      { id: 'AD', source: 'A', target: 'D' },
    ],
  });
  const events = [];
  const bus = new EngineEventBus('session', 'run');
  bus.subscribe((event) => events.push(event));
  const result = new TraversalSession(graph, 'dfs', 'A', 'D', bus).runToCompletion();
  assert.equal(result.state.targetFound, true);
  assert.deepEqual(result.pathNodeIds, ['A', 'D']);
  assert.ok(events.some((event) => event.type === 'BACKTRACK_STARTED'));
  assert.equal(new Set(result.state.visitedNodeIds).size, result.state.visitedNodeIds.length);
});

test('traversal completes without a target on disconnected graphs', () => {
  const graph = new Graph({ nodes: [{ id: 'A' }, { id: 'B' }, { id: 'C' }], edges: [{ id: 'AB', source: 'A', target: 'B' }] });
  const result = new TraversalSession(graph, 'bfs', 'A').runToCompletion();
  assert.deepEqual(result.state.visitedNodeIds, ['A', 'B']);
  assert.equal(result.state.targetFound, false);
  assert.equal(result.state.completed, true);
});

test('reset creates a fresh run and clears traversal state', () => {
  const graph = new Graph(graphConfig);
  const events = [];
  const bus = new EngineEventBus('session', 'first');
  bus.subscribe((event) => events.push(event));
  const session = new TraversalSession(graph, 'bfs', 'A', 'F', bus);
  session.runToCompletion();
  const previousRun = events[0].runId;
  session.reset();
  assert.equal(session.state.completed, false);
  session.step();
  assert.notEqual(events.at(-1).runId, previousRun);
});

test('BFS path reconstruction retains the actual edge used in a parallel connection', () => {
  const graph = new Graph({
    nodes: [{ id: 'A' }, { id: 'B' }],
    edges: [
      { id: 'first-road', source: 'A', target: 'B' },
      { id: 'second-road', source: 'A', target: 'B' },
    ],
  });
  const result = new TraversalSession(graph, 'bfs', 'A', 'B').runToCompletion();
  assert.deepEqual(result.pathEdgeIds, ['first-road']);
});
