/*
 * Optional classic-script entry point for the existing no-build HTML app.
 * Include the backend scripts after chess.js and before the application's
 * inline script. This file intentionally does not modify or render UI.
 */
(function (root) {
  'use strict';
  const required = ['ChessBotEngine', 'ChessBotAPI', 'ChessBotBots', 'ChessBotBlocks', 'ChessBotWorkshop', 'ChessBotPython', 'ChessBotSimulation'];
  const missing = required.filter((name) => !root[name]);
  if (missing.length) throw new Error(`Chess Bot Creator backend is incomplete. Missing: ${missing.join(', ')}`);
  root.ChessBotBackend = Object.freeze({
    Engine: root.ChessBotEngine,
    API: root.ChessBotAPI,
    Bots: root.ChessBotBots,
    Blocks: root.ChessBotBlocks,
    Workshop: root.ChessBotWorkshop,
    Python: root.ChessBotPython,
    Simulation: root.ChessBotSimulation
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
