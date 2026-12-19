/* Converts the child-facing Bare-Bones editor state into the validated block API. */
(function (root, factory) {
  const blocksApi = typeof module === 'object' && module.exports ? require('./block-interpreter.js') : root.ChessBotBlocks;
  const api = factory(blocksApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotWorkshop = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Blocks) {
  'use strict';
  if (!Blocks) throw new Error('Load block-interpreter.js before workshop-adapter.js.');

  const CHIP_ACTIONS = Object.freeze({
    'Capture best piece': 'captureHighestValue',
    'Capture safely': 'preferSafeCaptures',
    'Move to center': 'moveToCenter',
    'Develop pieces': 'developMinorPieces',
    'Prefer low-risk moves': 'preferLowRisk',
    'Protect king': 'protectKing'
  });
  const CONDITIONS = new Set(Blocks.CONDITIONS);
  const ACTIONS = new Set(Blocks.ACTIONS);

  function conditionNode(name) {
    if (!CONDITIONS.has(name)) throw new Error(`Unknown rule condition: ${name || '(empty)'}.`);
    return { type: 'condition', name };
  }

  function compileBarebonesProgram(editorState = {}) {
    const chips = Array.isArray(editorState.barebonesOrder) ? editorState.barebonesOrder : [];
    const rules = Array.isArray(editorState.structuredRules) ? editorState.structuredRules : [];
    const blocks = [];

    rules.forEach((rule, index) => {
      const first = conditionNode(rule.conditionA);
      let condition;
      if (rule.logic === 'not') {
        condition = { type: 'not', condition: first };
      } else if (rule.logic === 'and' || rule.logic === 'or') {
        condition = { type: rule.logic, conditions: [first, conditionNode(rule.conditionB)] };
      } else {
        throw new Error(`Rule ${index + 1}: choose AND, OR or NOT.`);
      }

      if (!ACTIONS.has(rule.thenStrategy)) throw new Error(`Rule ${index + 1}: choose a valid THEN strategy.`);
      const times = Number(rule.repeat);
      if (!Number.isInteger(times) || times < 1 || times > 5) throw new Error(`Rule ${index + 1}: REPEAT must be between 1 and 5.`);
      const priority = Number(rule.priority);
      if (!Number.isInteger(priority) || priority < 1 || priority > 10) throw new Error(`Rule ${index + 1}: priority must be between 1 and 10.`);

      const thenStrategy = { type: 'strategy', strategy: rule.thenStrategy, priority };
      const then = [{ type: 'repeat', times, blocks: [thenStrategy] }];
      const otherwise = rule.elseStrategy
        ? (ACTIONS.has(rule.elseStrategy) ? [{ type: 'strategy', strategy: rule.elseStrategy, priority: Math.max(1, priority - 1) }] : (() => { throw new Error(`Rule ${index + 1}: choose a valid ELSE strategy.`); })())
        : [];

      blocks.push({ type: 'if', priority, condition, then, else: otherwise });
    });

    chips.forEach((label, index) => {
      const strategy = CHIP_ACTIONS[label];
      if (!strategy) throw new Error(`Unknown strategy chip: ${label}.`);
      blocks.push({ type: 'strategy', strategy, priority: Math.max(1, 5 - index), weight: 1 });
    });

    const program = { type: 'program', version: 1, blocks };
    const validation = Blocks.validateProgram(program);
    if (!validation.ok) throw new Error(validation.errors.join(' '));
    return { program, validation };
  }

  return Object.freeze({ compileBarebonesProgram, CHIP_ACTIONS });
});
