/* Client adapter for the separately hosted restricted Python runner. */
(function (root, factory) {
  const botApi = typeof module === 'object' && module.exports ? require('./bot-api.js') : root.ChessBotAPI;
  const api = factory(botApi);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ChessBotPython = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (BotAPI) {
  'use strict';
  if (!BotAPI) throw new Error('Load bot-api.js before python-client.js.');

  class PythonBotError extends Error {
    constructor(message, details = {}) {
      super(message);
      this.name = 'PythonBotError';
      this.code = details.code || 'PYTHON_BOT_ERROR';
      this.output = details.output || '';
      this.line = details.line || null;
    }
  }

  class PythonBot {
    constructor(options = {}) {
      this.id = options.id || 'python-bot';
      this.name = options.name || 'Python Bot';
      this.kind = 'python';
      this.code = String(options.code || '');
      this.endpoint = options.endpoint || '/api/bots/python/run';
      this.timeoutMs = Math.max(500, Math.min(8000, Number(options.timeoutMs) || 3500));
      this.fetch = options.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    }

    async chooseMove(context) {
      if (!this.fetch) throw new PythonBotError('This browser does not provide fetch, so the Python runner cannot be reached.');
      if (!this.code.trim()) throw new PythonBotError('Add Python code before running your bot.', { code: 'EMPTY_CODE' });
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timeout = controller ? setTimeout(() => controller.abort(), this.timeoutMs) : null;
      try {
        const response = await this.fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: this.code, position: context.toJSON() }),
          ...(controller ? { signal: controller.signal } : {})
        });
        let payload;
        try { payload = await response.json(); }
        catch (_) { throw new PythonBotError('The Python runner returned an unreadable response.', { code: 'BAD_RESPONSE' }); }
        if (!response.ok || !payload.ok) {
          throw new PythonBotError(payload.error || `Python runner returned HTTP ${response.status}.`, {
            code: payload.code || 'RUNNER_ERROR', output: payload.output || '', line: payload.line || null
          });
        }
        const checked = BotAPI.validateUci(context, payload.move);
        if (!checked.ok) throw new PythonBotError(checked.error, { code: 'ILLEGAL_MOVE', output: payload.output || '' });
        this.lastOutput = payload.output || '';
        this.lastMove = checked.move.uci;
        return checked.move.uci;
      } catch (error) {
        if (error && error.name === 'AbortError') throw new PythonBotError('Your bot took too long. Try a simpler rule.', { code: 'TIME_LIMIT' });
        if (error instanceof PythonBotError) throw error;
        throw new PythonBotError(`Could not contact the Python runner: ${error.message}`, { code: 'NETWORK_ERROR' });
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    }

    explain() { return this.lastMove ? `Your Python bot returned ${this.lastMove}. The chess engine checked that it was legal.` : 'Your Python function must return one legal move in UCI form, such as "e2e4".'; }
  }

  return Object.freeze({ PythonBot, PythonBotError });
});
