import test from 'node:test';
import assert from 'node:assert/strict';
import { circleIntersections, euclideanDistance, trilaterate, triangulateFromBearings, GeometryService, EngineEventBus } from '../dist/index.js';

test('Euclidean distance returns the 2D straight-line distance', () => {
  assert.equal(euclideanDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
});

test('circle intersections identify two points, tangency and no intersection', () => {
  const two = circleIntersections({ centre: { x: 0, y: 0 }, radius: 5 }, { centre: { x: 6, y: 0 }, radius: 5 });
  assert.equal(two.kind, 'two');
  assert.equal(two.points.length, 2);
  const tangent = circleIntersections({ centre: { x: 0, y: 0 }, radius: 2 }, { centre: { x: 4, y: 0 }, radius: 2 });
  assert.equal(tangent.kind, 'tangent');
  assert.deepEqual(tangent.points[0], { x: 2, y: 0 });
  const none = circleIntersections({ centre: { x: 0, y: 0 }, radius: 1 }, { centre: { x: 5, y: 0 }, radius: 1 });
  assert.equal(none.kind, 'none');
});

test('trilateration estimates a point from three distance measurements', () => {
  const estimate = trilaterate([
    { anchor: { x: 0, y: 0 }, distance: Math.sqrt(13) },
    { anchor: { x: 6, y: 0 }, distance: 5 },
    { anchor: { x: 0, y: 6 }, distance: Math.sqrt(13) },
  ]);
  assert.ok(Math.abs(estimate.position.x - 2) < 1e-8);
  assert.ok(Math.abs(estimate.position.y - 3) < 1e-8);
  assert.ok(estimate.residualError < 1e-8);
  assert.equal(estimate.method, 'trilateration');
});

test('trilateration handles noisy measurements with a residual estimate', () => {
  const estimate = trilaterate([
    { anchor: { x: 0, y: 0 }, distance: 3.7 },
    { anchor: { x: 6, y: 0 }, distance: 5.1 },
    { anchor: { x: 0, y: 6 }, distance: 3.1 },
    { anchor: { x: 6, y: 6 }, distance: 4.8 },
  ]);
  assert.ok(Number.isFinite(estimate.position.x));
  assert.ok(Number.isFinite(estimate.position.y));
  assert.ok(estimate.residualError >= 0);
});

test('trilateration rejects insufficient and collinear anchors', () => {
  assert.throws(() => trilaterate([{ anchor: { x: 0, y: 0 }, distance: 1 }]), /at least three/);
  assert.throws(() => trilaterate([
    { anchor: { x: 0, y: 0 }, distance: 1 },
    { anchor: { x: 1, y: 0 }, distance: 1 },
    { anchor: { x: 2, y: 0 }, distance: 1 },
  ]), /do not provide enough geometric spread/);
});

test('triangulation estimates an intersection from bearings rather than distances', () => {
  const estimate = triangulateFromBearings([
    { anchor: { x: 0, y: 0 }, bearingRadians: Math.atan2(3, 2) },
    { anchor: { x: 4, y: 0 }, bearingRadians: Math.atan2(3, -2) },
  ]);
  assert.ok(Math.abs(estimate.position.x - 2) < 1e-8);
  assert.ok(Math.abs(estimate.position.y - 3) < 1e-8);
  assert.equal(estimate.method, 'triangulation');
});

test('geometry service publishes position estimation events', () => {
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  new GeometryService(bus).estimateByDistances([
    { anchor: { x: 0, y: 0 }, distance: Math.sqrt(13) },
    { anchor: { x: 6, y: 0 }, distance: 5 },
    { anchor: { x: 0, y: 6 }, distance: Math.sqrt(13) },
  ]);
  assert.equal(events.at(-1).type, 'POSITION_ESTIMATED');
});
