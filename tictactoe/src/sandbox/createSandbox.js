const RUN_BUDGET_MS = 150;
const VALIDATE_BUDGET_MS = 500;

// Blob workers inherit the creating document's CSP. This lets the app apply
// connect-src 'none' to the worker as well as the main document.
const WORKER_SOURCE = String.raw`
const DISABLED_GLOBALS = [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts',
  'Worker', 'SharedWorker', 'indexedDB', 'caches'
];

for (const name of DISABLED_GLOBALS) {
  try {
    Object.defineProperty(self, name, {
      value: undefined,
      writable: false,
      configurable: false
    });
  } catch {}
}

self.onmessage = (event) => {
  const { kind, source, observation, context } = event.data ?? {};
  if (typeof source !== 'string' || source.length === 0 || source.length > 20000) {
    self.postMessage({ ok: false, reason: 'program is empty or exceeds the 20,000 character limit' });
    return;
  }

  if (kind === 'validate') {
    try {
      new Function('observation', 'context', source);
      self.postMessage({ ok: true });
    } catch (error) {
      self.postMessage({ ok: false, reason: error?.message ?? 'syntax error' });
    }
    return;
  }

  if (kind === 'run') {
    try {
      const runProgram = new Function('observation', 'context', '"use strict";\n' + source);
      const result = runProgram(observation, context);
      self.postMessage({ ok: true, result });
    } catch (error) {
      self.postMessage({ ok: false, reason: error?.message ?? 'program execution failed' });
    }
  }
};
self.postMessage({ ready: true });
`;

function callWorker(kind, payload, budgetMs) {
  return new Promise((resolve) => {
    let worker;
    let workerUrl;
    let runtimeTimer;
    let startupTimer;
    let settled = false;
    let requestSent = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (runtimeTimer) clearTimeout(runtimeTimer);
      if (startupTimer) clearTimeout(startupTimer);
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      resolve(result);
    };

    try {
      const workerBlob = new Blob([WORKER_SOURCE], { type: 'text/javascript' });
      workerUrl = URL.createObjectURL(workerBlob);
      worker = new Worker(workerUrl);
      startupTimer = window.setTimeout(() => {
        finish({ ok: false, reason: 'sandbox worker did not start' });
      }, 3000);

      worker.onmessage = (event) => {
        if (event.data?.ready === true && !requestSent) {
          requestSent = true;
          clearTimeout(startupTimer);
          startupTimer = null;
          runtimeTimer = window.setTimeout(() => {
            finish({ ok: false, reason: `timed out after ${budgetMs}ms` });
          }, budgetMs);
          worker.postMessage({ kind, ...payload });
          return;
        }
        finish(event.data);
      };
      worker.onerror = () => finish({ ok: false, reason: 'sandbox worker failed' });
      worker.onmessageerror = () => finish({ ok: false, reason: 'sandbox returned an unreadable result' });
    } catch (error) {
      finish({ ok: false, reason: error?.message ?? 'sandbox could not start' });
    }
  });
}

export const sandbox = {
  async validate(source) {
    const result = await callWorker('validate', { source }, VALIDATE_BUDGET_MS);
    return result.ok ? true : { valid: false, reason: result.reason };
  },

  async run(source, observation, safeContext) {
    const result = await callWorker('run', { source, observation, context: safeContext }, RUN_BUDGET_MS);
    if (!result.ok) return { move: null, explanation: `Sandbox error: ${result.reason}` };
    return typeof result.result === 'number' ? { move: result.result } : result.result;
  },
};
