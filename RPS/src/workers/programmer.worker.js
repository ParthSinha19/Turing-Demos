/*
 * Learner code runs only in this dedicated worker. The parent owns all timeouts
 * and can terminate this worker even when learner code enters an infinite loop.
 * No DOM, storage, networking, secondary workers or worker messaging APIs are
 * exposed to the learner function. The app's CSP also blocks worker connections.
 */
const scope = self;
const sendToParent = scope.postMessage.bind(scope);
const listen = scope.addEventListener.bind(scope);

function hideGlobal(name) {
  try {
    Object.defineProperty(scope, name, {
      configurable: false,
      enumerable: false,
      writable: false,
      value: undefined
    });
  } catch {
    try { scope[name] = undefined; } catch { /* not configurable in this browser */ }
  }
}

for (const name of [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts',
  'indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker',
  'MessageChannel', 'MessagePort', 'navigator', 'location', 'crypto',
  'console', 'postMessage', 'close', 'self', 'window', 'document',
  'globalThis', 'addEventListener', 'removeEventListener', 'dispatchEvent',
  'setTimeout', 'setInterval', 'requestAnimationFrame', 'cancelAnimationFrame',
  'process', 'Buffer', 'require', 'module', '__filename', '__dirname'
]) hideGlobal(name);

let chooseMove = null;

listen('message', (event) => {
  const message = event.data ?? {};
  if (message.type === 'init') {
    try {
      if (typeof message.code !== 'string' || message.code.length > 12000) {
        throw new Error('Code must be text and no longer than 12,000 characters.');
      }
      // The generated function has no closure over the worker module's private
      // references (sendToParent, scope, or the message handler).
      chooseMove = new Function('context', `"use strict";\n${message.code}`); // eslint-disable-line no-new-func
      sendToParent({ type: 'ready' });
    } catch (error) {
      sendToParent({ type: 'fatal', error: String(error?.message ?? error) });
    }
    return;
  }

  if (message.type !== 'decide') return;
  if (!chooseMove) {
    sendToParent({ type: 'decision-error', requestId: message.requestId, error: 'Programmer bot has not been initialised.' });
    return;
  }

  try {
    let randomIndex = 0;
    const values = Array.isArray(message.randomValues) ? message.randomValues : [];
    const context = {
      ...message.context,
      ownHistory: Object.freeze([...(message.context?.ownHistory ?? [])]),
      opponentHistory: Object.freeze([...(message.context?.opponentHistory ?? [])]),
      history: Object.freeze([...(message.context?.history ?? [])]),
      ownStats: Object.freeze({ ...(message.context?.ownStats ?? {}) }),
      opponentStats: Object.freeze({ ...(message.context?.opponentStats ?? {}) }),
      random: () => {
        const value = values[randomIndex];
        randomIndex += 1;
        return Number.isFinite(value) ? value : 0.5;
      }
    };
    Object.freeze(context);

    const output = chooseMove(context);
    if (output && typeof output.then === 'function') {
      throw new Error('Programmer Mode decisions must be synchronous.');
    }
    const decision = typeof output === 'string' ? { move: output } : output;
    if (!decision || typeof decision !== 'object' || typeof decision.move !== 'string') {
      throw new Error('Return "rock", "paper", "scissors", or an object containing a move.');
    }
    const allowed = ['rock', 'paper', 'scissors'];
    if (!allowed.includes(decision.move)) {
      throw new Error('Your bot must return rock, paper or scissors.');
    }
    const predicted = allowed.includes(decision.predictedOpponentMove) ? decision.predictedOpponentMove : null;
    const explanation = typeof decision.explanation === 'string'
      ? decision.explanation.slice(0, 240)
      : null;
    const confidence = Number.isFinite(decision.confidence)
      ? Math.max(0, Math.min(1, decision.confidence))
      : undefined;

    sendToParent({
      type: 'decision',
      requestId: message.requestId,
      decision: { move: decision.move, predictedOpponentMove: predicted, explanation, confidence }
    });
  } catch (error) {
    sendToParent({ type: 'decision-error', requestId: message.requestId, error: String(error?.message ?? error) });
  }
});
