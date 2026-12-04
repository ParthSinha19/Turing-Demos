import test from 'node:test';
import assert from 'node:assert/strict';
import { ExecutionController } from '../dist/index.js';

test('execution controller supports step, pause, reset and replay', async () => {
  let count = 0;
  const execution = {
    step() { count += 1; return count; },
    reset() { count = 0; },
    isCompleted() { return count >= 3; },
  };
  const controller = new ExecutionController(execution, 5);
  assert.equal(controller.status, 'idle');
  controller.step();
  assert.equal(count, 1);
  assert.equal(controller.status, 'paused');
  controller.reset();
  assert.equal(count, 0);
  controller.setSpeed(4);
  controller.play();
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(count, 3);
  assert.equal(controller.status, 'completed');
  controller.dispose();
});

test('execution controller validates execution speed', () => {
  const controller = new ExecutionController({ step() {}, reset() {}, isCompleted() { return false; } });
  assert.throws(() => controller.setSpeed(0), /greater than 0/);
  assert.throws(() => controller.setSpeed(21), /no more than 20/);
  controller.dispose();
});
