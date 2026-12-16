import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker as NodeWorker } from 'node:worker_threads';
import { sandbox } from '../src/sandbox/createSandbox.js';

class BlobRegistry {
  static sources = new Map();
  static nextId = 0;
}

class TestBlob {
  constructor(parts) { this.source = parts.join(''); }
}

class BrowserWorkerAdapter {
  constructor(url) {
    const source = BlobRegistry.sources.get(url);
    const bootstrap = `
      const { parentPort } = require('node:worker_threads');
      globalThis.self = globalThis;
      globalThis.postMessage = (message) => parentPort.postMessage(message);
      parentPort.on('message', (data) => globalThis.onmessage({ data }));
      ${source}
    `;
    this.worker = new NodeWorker(bootstrap, { eval: true });
    this.worker.on('message', (data) => this.onmessage?.({ data }));
    this.worker.on('error', (error) => this.onerror?.(error));
    this.worker.on('messageerror', (error) => this.onmessageerror?.(error));
  }

  postMessage(data) { this.worker.postMessage(data); }
  terminate() { return this.worker.terminate(); }
}

test('Programmer Mode worker validates, returns legal decisions and terminates timed-out code', async () => {
  const previous = {
    Worker: globalThis.Worker,
    Blob: globalThis.Blob,
    window: globalThis.window,
    createObjectURL: URL.createObjectURL,
    revokeObjectURL: URL.revokeObjectURL,
  };

  globalThis.Blob = TestBlob;
  globalThis.Worker = BrowserWorkerAdapter;
  globalThis.window = { setTimeout, clearTimeout };
  URL.createObjectURL = (blob) => {
    const id = `blob:test-${++BlobRegistry.nextId}`;
    BlobRegistry.sources.set(id, blob.source);
    return id;
  };
  URL.revokeObjectURL = (id) => BlobRegistry.sources.delete(id);

  try {
    assert.equal(await sandbox.validate('return { move: 4 };'), true);
    const observation = { legalMoves: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
    const decision = await sandbox.run('return { move: 4, explanation: "centre" };', observation, {});
    assert.equal(decision.move, 4);
    assert.equal(decision.explanation, 'centre');

    const restrictedApis = await sandbox.run(
      `return { move: 0, explanation: [typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof document, typeof localStorage].join(',') };`,
      observation,
      {},
    );
    assert.equal(restrictedApis.explanation, 'undefined,undefined,undefined,undefined,undefined');

    const timedOut = await sandbox.run('while (true) {}', observation, {});
    assert.match(timedOut.explanation, /timed out after 150ms/);

    const afterTimeout = await sandbox.run('return { move: 2 };', observation, {});
    assert.equal(afterTimeout.move, 2);
  } finally {
    globalThis.Worker = previous.Worker;
    globalThis.Blob = previous.Blob;
    globalThis.window = previous.window;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
  }
});
