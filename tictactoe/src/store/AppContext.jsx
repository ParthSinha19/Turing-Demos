import { createContext, useContext, useState, useCallback, useMemo } from 'react';
import {
  createBotStore,
  createLocalStorageAdapter,
  createMemoryStorageAdapter,
  createAssistedBot,
  createBareBonesBot,
  createProgrammerBot,
} from '../engine/index.js';
import { sandbox } from '../sandbox/createSandbox.js';
import { nextBotVersion as calculateNextBotVersion } from './versioning.js';

const AppCtx = createContext(null);
const MISSION_STORAGE_KEY = 'tictactoe-bot-studio:mission-progress';

function readMissionProgress() {
  try {
    const stored = window.localStorage.getItem(MISSION_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function createAppBotStore() {
  try {
    return createBotStore(createLocalStorageAdapter(window.localStorage));
  } catch {
    return createBotStore(createMemoryStorageAdapter());
  }
}

export function AppProvider({ children }) {
  const [muted, setMuted] = useState(false);
  const [botLibrary, setBotLibrary] = useState([]);
  const [missionProgress, setMissionProgress] = useState(readMissionProgress);
  const [toast, setToast] = useState(null);

  const store = useMemo(() => createAppBotStore(), []);

  const refreshLibrary = useCallback(async () => {
    const list = await store.list();
    setBotLibrary(list);
    return list;
  }, [store]);

  const saveBot = useCallback(async (bot) => {
    const saved = await store.save(bot);
    await refreshLibrary();
    return saved;
  }, [store, refreshLibrary]);

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const completeMission = useCallback((missionId) => {
    setMissionProgress((previous) => {
      const next = { ...previous, [missionId]: true };
      try {
        window.localStorage.setItem(MISSION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Progress remains available for the current session if storage is blocked.
      }
      return next;
    });
  }, []);

  const loadBot = useCallback((id) => store.load(id, { sandbox }), [store]);

  const nextBotVersion = useCallback(async (name, mode) => {
    const savedBots = await store.list();
    return calculateNextBotVersion(savedBots, name, mode);
  }, [store]);

  const removeBot = useCallback(async (id) => {
    await store.remove(id);
    await refreshLibrary();
  }, [store, refreshLibrary]);

  const value = {
    muted,
    setMuted,
    botLibrary,
    refreshLibrary,
    saveBot,
    loadBot,
    nextBotVersion,
    removeBot,
    missionProgress,
    completeMission,
    toast,
    showToast,
    sandbox,
    factories: { createAssistedBot, createBareBonesBot, createProgrammerBot },
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const context = useContext(AppCtx);
  if (!context) throw new Error('useApp must be used inside <AppProvider>');
  return context;
}
