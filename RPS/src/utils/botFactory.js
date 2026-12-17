import { StrategyBot } from '../engine/bots/Bot.js';
import { createAssistedBot } from '../engine/modes/assisted.js';
import {
  createRandomBot,
  createCycleBot,
  createCounterLastMoveBot,
  createFrequencyBot,
  createPatternBot,
  createMajorityCounterBot
} from '../engine/bots/baselines.js';

export class ProgrammerCodeError extends Error {}

const ALLOWED_MOVES = new Set(['rock', 'paper', 'scissors']);
const MAX_CODE_LENGTH = 12000;
const WORKER_READY_TIMEOUT_MS = 4000;
const DECISION_TIMEOUT_MS = 300;

function makeWorkerContext(context) {
  const { random, ...plainContext } = context;
  const randomValues = Array.from({ length: 128 }, () => {
    try { return typeof random === 'function' ? random() : Math.random(); }
    catch { return Math.random(); }
  });
  return { context: plainContext, randomValues };
}

/**
 * Creates a bot whose learner-authored code runs in a dedicated Web Worker.
 * The main thread never evaluates the learner's source and can terminate a
 * worker on a hard timeout, including when the code contains an infinite loop.
 */
export function createProgrammerSandboxBot({ id = `programmer-${Date.now()}`, name = 'Programmer Bot', version = '1.0.0', code }) {
  if (typeof code !== 'string' || code.trim().length === 0) {
    throw new ProgrammerCodeError('Write some JavaScript before testing or saving your bot.');
  }
  if (code.length > MAX_CODE_LENGTH) {
    throw new ProgrammerCodeError(`Keep your code under ${MAX_CODE_LENGTH.toLocaleString()} characters.`);
  }
  if (typeof Worker === 'undefined') {
    throw new ProgrammerCodeError('This browser does not support the isolated code runner. Use an up-to-date browser with Web Worker support.');
  }

  let worker;
  try {
    worker = new Worker(new URL('../workers/programmer.worker.js', import.meta.url), { type: 'module', name: 'rps-programmer-sandbox' });
  } catch (error) {
    throw new ProgrammerCodeError(`Could not start the isolated code runner: ${error.message}`);
  }

  let disposed = false;
  let nextRequestId = 1;
  const pending = new Map();
  let readyResolve;
  let readyReject;
  const ready = new Promise((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });
  ready.catch(() => {}); // A saved bot may be deleted before its first move.

  const failAll = (error) => {
    for (const [requestId, entry] of pending) {
      clearTimeout(entry.timer);
      entry.reject(error);
      pending.delete(requestId);
    }
  };

  worker.addEventListener('message', (event) => {
    const message = event.data ?? {};
    if (message.type === 'ready') {
      clearTimeout(readyTimer);
      readyResolve();
      return;
    }
    if (message.type === 'fatal') {
      const error = new ProgrammerCodeError(`Your code could not be started: ${message.error}`);
      readyReject(error);
      failAll(error);
      worker.terminate();
      disposed = true;
      return;
    }
    const entry = pending.get(message.requestId);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(message.requestId);
    if (message.type === 'decision') entry.resolve(message.decision);
    else entry.reject(new ProgrammerCodeError(message.error || 'Your code could not make a decision.'));
  });

  worker.addEventListener('error', (event) => {
    const error = new ProgrammerCodeError(`The isolated code runner stopped: ${event.message || 'unknown worker error'}`);
    readyReject(error);
    failAll(error);
    worker.terminate();
    disposed = true;
  });

  const readyTimer = setTimeout(() => {
    if (disposed) return;
    const error = new ProgrammerCodeError('The isolated code runner did not start in time. Please try again.');
    readyReject(error);
    failAll(error);
    worker.terminate();
    disposed = true;
  }, WORKER_READY_TIMEOUT_MS);

  worker.postMessage({ type: 'init', code });

  return {
    id,
    name,
    version,
    async chooseDecision(context) {
      await ready;
      if (disposed) throw new ProgrammerCodeError('This bot has been stopped. Create it again to continue.');

      const requestId = nextRequestId++;
      const payload = makeWorkerContext(context);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(requestId);
          const error = new ProgrammerCodeError('Your code took too long and was stopped. Check for a loop that never ends.');
          reject(error);
          failAll(error);
          worker.terminate();
          disposed = true;
        }, DECISION_TIMEOUT_MS);
        pending.set(requestId, { resolve, reject, timer });
        try {
          worker.postMessage({ type: 'decide', requestId, ...payload });
        } catch (error) {
          clearTimeout(timer);
          pending.delete(requestId);
          reject(new ProgrammerCodeError(`Could not send the decision to the sandbox: ${error.message}`));
        }
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clearTimeout(readyTimer);
      const error = new ProgrammerCodeError('This bot was stopped.');
      readyReject(error);
      failAll(error);
      worker.terminate();
    }
  };
}

export async function testProgrammerCode(code, context) {
  const bot = createProgrammerSandboxBot({ id: 'programmer-test', name: 'Programmer Test Bot', code });
  try {
    const decision = await bot.chooseDecision(context);
    if (!decision || !ALLOWED_MOVES.has(decision.move)) {
      throw new ProgrammerCodeError('Your code must return rock, paper or scissors.');
    }
    return decision;
  } finally {
    bot.dispose();
  }
}

/**
 * bot descriptor shape:
 * { id, name, mode, template?, components?, code?, version? }
 */
export function buildLiveBot(descriptor) {
  const { id, name, mode } = descriptor;
  if (mode === 'assisted') {
    return createAssistedBot({ id, name, template: descriptor.template, version: descriptor.version ?? '1.0.0' });
  }
  if (mode === 'barebones') {
    return new StrategyBot({
      id,
      name,
      version: descriptor.version ?? '1.0.0',
      components: descriptor.components ?? []
    });
  }
  if (mode === 'programmer') {
    return createProgrammerSandboxBot({
      id,
      name,
      version: descriptor.version ?? '1.0.0',
      code: descriptor.code || 'return "rock";'
    });
  }
  throw new Error(`Unknown bot mode: ${mode}`);
}

export const BASELINE_FACTORIES = {
  random: { label: 'Rookie Randomizer', create: () => createRandomBot({ id: 'baseline-random', name: 'Rookie Randomizer' }) },
  cycle: { label: 'Captain Cycle', create: () => createCycleBot({ id: 'baseline-cycle', name: 'Captain Cycle' }) },
  counterLast: {
    label: 'Last-Move Larry',
    create: () => createCounterLastMoveBot({ id: 'baseline-counter-last', name: 'Last-Move Larry' })
  },
  frequency: {
    label: 'Frequency Fox',
    create: () => createFrequencyBot({ id: 'baseline-frequency', name: 'Frequency Fox' })
  },
  pattern: { label: 'Pattern Panda', create: () => createPatternBot({ id: 'baseline-pattern', name: 'Pattern Panda' }) },
  majority: {
    label: 'Majority Mo',
    create: () => createMajorityCounterBot({ id: 'baseline-majority', name: 'Majority Mo' })
  }
};
