import test from 'node:test';
import assert from 'node:assert/strict';
import { Graph, analyseNetwork, createGraph, findBridges, EngineEventBus } from '../dist/index.js';
import { sampleGraph } from './helpers.mjs';

test('graph supports mutation, cloning and isolated-node reporting', () => {
  const graph = new Graph(sampleGraph());
  assert.equal(graph.nodeCount, 6);
  assert.equal(graph.edgeCount, 6);
  assert.equal(graph.degree('B'), 3);
  assert.equal(graph.isReachable('A', 'E'), true);
  graph.addNode({ id: 'isolated' });
  assert.deepEqual(graph.getIsolatedNodes(), ['F', 'isolated']);
  const clone = graph.clone();
  clone.removeNode('B');
  assert.equal(clone.getNode('B'), undefined);
  assert.ok(graph.getNode('B'));
  assert.equal(graph.edgeCount, 6);
});

test('graph rejects invalid references, duplicate IDs and negative weights', () => {
  assert.throws(() => new Graph({ nodes: [{ id: 'A' }], edges: [{ id: 'x', source: 'A', target: 'missing' }] }), /references a node/);
  assert.throws(() => new Graph({ nodes: [{ id: 'A' }, { id: 'A' }], edges: [] }), /already exists/);
  assert.throws(() => new Graph({ nodes: [{ id: 'A' }, { id: 'B' }], edges: [{ id: 'x', source: 'A', target: 'B', weights: { distance: -1 } }] }), /non-negative/);
});

test('directed adjacency observes edge direction', () => {
  const graph = new Graph({ directed: true, nodes: [{ id: 'A' }, { id: 'B' }], edges: [{ id: 'AB', source: 'A', target: 'B' }] });
  assert.equal(graph.isReachable('A', 'B'), true);
  assert.equal(graph.isReachable('B', 'A'), false);
  assert.equal(graph.outDegree('A'), 1);
  assert.equal(graph.inDegree('B'), 1);
});

test('network analysis emits components and identifies bridges', () => {
  const graph = new Graph({
    nodes: [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }, { id: 'E' }],
    edges: [
      { id: 'AB', source: 'A', target: 'B' },
      { id: 'BC', source: 'B', target: 'C' },
      { id: 'CA', source: 'C', target: 'A' },
      { id: 'CD', source: 'C', target: 'D' },
    ],
  });
  const bus = new EngineEventBus('s', 'r', () => 1);
  const events = [];
  bus.subscribe((event) => events.push(event));
  const report = analyseNetwork(graph, bus);
  assert.equal(report.connected, false);
  assert.deepEqual(report.components, [['A', 'B', 'C', 'D'], ['E']]);
  assert.deepEqual(report.isolatedNodeIds, ['E']);
  assert.deepEqual(findBridges(graph).edgeIds, ['CD']);
  assert.equal(events[0].type, 'COMPONENTS_UPDATED');
});

test('graph factory publishes an initialisation event', () => {
  const bus = new EngineEventBus('s', 'r', () => 1);
  let captured;
  bus.subscribe((event) => { captured = event; });
  createGraph(sampleGraph(), bus);
  assert.equal(captured.type, 'GRAPH_INITIALISED');
  assert.equal(captured.payload.nodeIds.length, 6);
});

test('requireEdge returns a defensive copy rather than mutable graph state', () => {
  const graph = new Graph(sampleGraph());
  const edge = graph.requireEdge('AB');
  edge.blocked = true;
  edge.weights.distance = 999;
  assert.equal(graph.getEdge('AB').blocked, undefined);
  assert.equal(graph.getEdge('AB').weights.distance, 2);
});

test('structured errors can be forwarded through the event bus', async () => {
  const { EngineError, publishEngineError } = await import('../dist/index.js');
  const bus = new EngineEventBus('s', 'r');
  let captured;
  bus.subscribe((event) => { captured = event; });
  publishEngineError(new EngineError('BAD_GRAPH', 'Graph input failed.', { nodeId: 'X' }), bus, 'engine', true);
  assert.equal(captured.type, 'ERROR_OCCURRED');
  assert.equal(captured.payload.code, 'BAD_GRAPH');
  assert.deepEqual(captured.payload.details, { nodeId: 'X' });
  assert.equal(captured.payload.recoverable, true);
});
