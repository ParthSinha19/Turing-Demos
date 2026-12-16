import { useState, useCallback, useRef } from 'react';
import { createMatchController } from '../engine/index.js';

export function useMatch({ players, settings = {}, seed = 1, botDelay = 220 }) {
  const [snapshot, setSnapshot] = useState(null);
  const [lastDecision, setLastDecision] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controllerRef = useRef(null);
  const runTokenRef = useRef(0);
  const playersRef = useRef(players);
  const settingsRef = useRef(settings);
  const seedRef = useRef(seed);
  const delayRef = useRef(botDelay);

  playersRef.current = players;
  settingsRef.current = settings;
  seedRef.current = seed;
  delayRef.current = botDelay;

  const advanceBotTurns = useCallback(async (controller, runToken) => {
    while (runTokenRef.current === runToken) {
      const state = controller.getState();
      if (state.status !== 'active') break;
      const player = playersRef.current[state.currentPlayer];
      if (!player || player.type !== 'bot') break;

      setBusy(true);
      if (delayRef.current > 0) {
        await new Promise((resolve) => window.setTimeout(resolve, delayRef.current));
      }
      if (runTokenRef.current !== runToken) return;

      try {
        const next = await controller.playBotTurn();
        setSnapshot(next);
        const lastMove = next.state.moves[next.state.moves.length - 1];
        setLastDecision(lastMove?.decision ?? null);
      } catch (matchError) {
        setError(matchError?.message ?? 'The bot could not complete its turn.');
        break;
      }
    }

    if (runTokenRef.current === runToken) setBusy(false);
  }, []);

  const start = useCallback(async () => {
    const runToken = ++runTokenRef.current;
    setBusy(false);
    setError('');
    setLastDecision(null);

    try {
      const controller = createMatchController({
        players: playersRef.current,
        settings: settingsRef.current,
        seed: seedRef.current,
      });
      controllerRef.current = controller;
      setSnapshot(controller.getSnapshot());
      await advanceBotTurns(controller, runToken);
      return controller.getSnapshot();
    } catch (matchError) {
      setError(matchError?.message ?? 'The match could not be started.');
      setBusy(false);
      return null;
    }
  }, [advanceBotTurns]);

  const play = useCallback(async (index) => {
    const controller = controllerRef.current;
    if (!controller || busy) return;
    const runToken = runTokenRef.current;

    try {
      setError('');
      const next = controller.submitHumanMove(index);
      setSnapshot(next);
      setLastDecision(null);
      await advanceBotTurns(controller, runToken);
    } catch (matchError) {
      setError(matchError?.message ?? 'That move could not be played.');
    }
  }, [advanceBotTurns, busy]);

  return { snapshot, start, play, lastDecision, busy, error };
}
