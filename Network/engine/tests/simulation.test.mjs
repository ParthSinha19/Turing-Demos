import test from 'node:test';
import assert from 'node:assert/strict';
import { Graph, SimulationEngine, EngineEventBus, NavigationPlanner } from '../dist/index.js';

function roadGraph() {
  return new Graph({
    nodes: [
      { id: 'A', position: { x: 0, y: 0 } },
      { id: 'B', position: { x: 10, y: 0 } },
      { id: 'C', position: { x: 10, y: 10 } },
      { id: 'D', position: { x: 0, y: 10 } },
    ],
    edges: [
      { id: 'AB', source: 'A', target: 'B', weights: { distance: 10 } },
      { id: 'BC', source: 'B', target: 'C', weights: { distance: 10 } },
      { id: 'AD', source: 'A', target: 'D', weights: { distance: 10 } },
      { id: 'DC', source: 'D', target: 'C', weights: { distance: 10 } },
    ],
  });
}

test('simulation moves an entity along graph positions deterministically', () => {
  const engine = new SimulationEngine(roadGraph());
  engine.addEntity({ id: 'rover', startNodeId: 'A', speedUnitsPerSecond: 5 });
  engine.assignRoute('rover', ['A', 'B', 'C']);
  let [entity] = engine.tick(1000);
  assert.deepEqual(entity.position, { x: 5, y: 0 });
  [entity] = engine.tick(1500);
  assert.deepEqual(entity.position, { x: 10, y: 2.5 });
  [entity] = engine.tick(1500);
  assert.deepEqual(entity.position, { x: 10, y: 10 });
  assert.equal(entity.status, 'completed');
});

test('blocking an active segment stops the entity and allows route recalculation', () => {
  const engine = new SimulationEngine(roadGraph());
  engine.addEntity({ id: 'rover', startNodeId: 'A', speedUnitsPerSecond: 4 });
  engine.assignRoute('rover', ['A', 'B', 'C']);
  engine.blockRoad('AB');
  assert.equal(engine.getEntity('rover').status, 'blocked');
  assert.equal(engine.recalculateEntityRoute('rover', 'distance'), true);
  assert.deepEqual(engine.getEntity('rover').routeNodeIds, ['A', 'D', 'C']);
  assert.equal(engine.getEntity('rover').status, 'moving');
});

test('simulation publishes entity state and validates bad deltas', () => {
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const engine = new SimulationEngine(roadGraph(), bus);
  engine.addEntity({ id: 'rover', startNodeId: 'A', speedUnitsPerSecond: 1 });
  engine.tick(10);
  assert.ok(events.some((event) => event.type === 'SIMULATION_UPDATED'));
  assert.throws(() => engine.tick(-1), /finite and non-negative/);
});

test('simulation traffic updates travel-time weights used by route planning', () => {
  const graph = new Graph({
    nodes: ['A', 'B', 'C', 'D'].map((id, index) => ({ id, position: { x: index * 10, y: 0 } })),
    edges: [
      { id: 'AB', source: 'A', target: 'B', weights: { distance: 10, time: 2 } },
      { id: 'BC', source: 'B', target: 'C', weights: { distance: 10, time: 2 } },
      { id: 'AD', source: 'A', target: 'D', weights: { distance: 15, time: 4 } },
      { id: 'DC', source: 'D', target: 'C', weights: { distance: 15, time: 4 } },
    ],
  });
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const engine = new SimulationEngine(graph, bus);
  const before = new NavigationPlanner(graph).shortestWeightedPath('A', 'C', 'time');
  assert.deepEqual(before.pathNodeIds, ['A', 'B', 'C']);
  engine.setTrafficMultiplier('AB', 5);
  const after = new NavigationPlanner(graph).shortestWeightedPath('A', 'C', 'time');
  assert.deepEqual(after.pathNodeIds, ['A', 'D', 'C']);
  assert.ok(events.some((event) => event.type === 'TRAFFIC_UPDATED'));
});

test('obstacles apply and release road closures', () => {
  const graph = roadGraph();
  const engine = new SimulationEngine(graph);
  engine.registerObstacle({ id: 'fallen-tree', blocksEdgeIds: ['AB'] });
  assert.equal(graph.getEdge('AB').blocked, true);
  engine.setObstacleActive('fallen-tree', false);
  assert.equal(graph.getEdge('AB').blocked, false);
  engine.removeObstacle('fallen-tree');
  assert.equal(graph.getEdge('AB').blocked, false);
});

test('hidden targets are revealed when an entity reaches their node', () => {
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const engine = new SimulationEngine(roadGraph(), bus);
  engine.addEntity({ id: 'scout', startNodeId: 'A', speedUnitsPerSecond: 10 });
  engine.registerHiddenTarget({ id: 'signal', nodeId: 'B' });
  engine.assignRoute('scout', ['A', 'B']);
  engine.tick(1000);
  assert.equal(engine.getHiddenTargets()[0].revealed, true);
  assert.ok(events.some((event) => event.type === 'HIDDEN_TARGET_REVEALED'));
});

test('delivery task advances through pickup and destination stages', () => {
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const engine = new SimulationEngine(roadGraph(), bus);
  engine.addEntity({ id: 'courier', startNodeId: 'A', speedUnitsPerSecond: 10 });
  engine.createDeliveryTask({ id: 'parcel-1', entityId: 'courier', pickupNodeId: 'B', destinationNodeId: 'C', metric: 'distance' });
  assert.equal(engine.getDeliveryTask('parcel-1').status, 'to-pickup');
  engine.tick(1000);
  assert.equal(engine.getDeliveryTask('parcel-1').status, 'in-transit');
  engine.tick(1000);
  assert.equal(engine.getDeliveryTask('parcel-1').status, 'delivered');
  assert.ok(events.some((event) => event.type === 'DELIVERY_TASK_UPDATED' && event.payload.status === 'delivered'));
});

test('overlapping obstacles keep a road blocked until the last obstacle is removed', () => {
  const graph = roadGraph();
  const engine = new SimulationEngine(graph);
  engine.registerObstacle({ id: 'tree', blocksEdgeIds: ['AB'] });
  engine.registerObstacle({ id: 'roadworks', blocksEdgeIds: ['AB'] });
  engine.setObstacleActive('tree', false);
  assert.equal(graph.getEdge('AB').blocked, true);
  engine.setObstacleActive('roadworks', false);
  assert.equal(graph.getEdge('AB').blocked, false);
});

test('delivery task can resume when its destination route becomes available', () => {
  const graph = new Graph({
    nodes: [
      { id: 'A', position: { x: 0, y: 0 } },
      { id: 'B', position: { x: 10, y: 0 } },
      { id: 'C', position: { x: 20, y: 0 } },
    ],
    edges: [
      { id: 'AB', source: 'A', target: 'B', weights: { distance: 10 } },
      { id: 'BC', source: 'B', target: 'C', weights: { distance: 10 }, blocked: true },
    ],
  });
  const engine = new SimulationEngine(graph);
  engine.addEntity({ id: 'courier', startNodeId: 'A', speedUnitsPerSecond: 10 });
  engine.createDeliveryTask({ id: 'parcel-2', entityId: 'courier', pickupNodeId: 'B', destinationNodeId: 'C', metric: 'distance' });
  engine.tick(1000);
  assert.equal(engine.getDeliveryTask('parcel-2').status, 'blocked');
  engine.unblockRoad('BC');
  assert.equal(engine.recalculateEntityRoute('courier', 'distance'), true);
  assert.deepEqual(engine.getEntity('courier').routeNodeIds, ['B', 'C']);
  engine.tick(1000);
  assert.equal(engine.getDeliveryTask('parcel-2').status, 'delivered');
});
