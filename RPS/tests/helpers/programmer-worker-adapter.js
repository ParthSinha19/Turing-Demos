import { parentPort } from 'node:worker_threads';

Object.defineProperties(globalThis, {
  self: { configurable: true, value: globalThis },
  addEventListener: {
    configurable: true,
    value(type, listener) {
      if (type === 'message') parentPort.on('message', (data) => listener({ data }));
    }
  },
  postMessage: { configurable: true, value: (message) => parentPort.postMessage(message) }
});

await import('../../src/workers/programmer.worker.js');
