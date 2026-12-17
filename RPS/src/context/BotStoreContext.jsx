import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { loadBots, saveBots, loadProgress, saveProgress } from '../utils/storage.js';

const BotStoreContext = createContext(null);

let uidCounter = 0;
function uid(prefix) {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function BotStoreProvider({ children }) {
  const [bots, setBots] = useState(() => loadBots());
  const [progress, setProgress] = useState(() => loadProgress());

  useEffect(() => saveBots(bots), [bots]);
  useEffect(() => saveProgress(progress), [progress]);

  const addBot = useCallback((descriptor) => {
    const id = descriptor.id || uid('bot');
    const sameName = bots.filter((bot) => bot.name.trim().toLowerCase() === String(descriptor.name).trim().toLowerCase());
    const parseVersion = (value = '1.0.0') => value.split('.').map((part) => Number(part) || 0);
    const latest = sameName
      .map((bot) => ({ bot, parts: parseVersion(bot.version) }))
      .sort((a, b) => b.parts[0] - a.parts[0] || b.parts[1] - a.parts[1] || b.parts[2] - a.parts[2])[0];
    const version = latest
      ? (() => {
          const [major, minor, patch] = latest.parts;
          return `${major}.${minor}.${patch + 1}`;
        })()
      : (descriptor.version || '1.0.0');
    const withId = {
      ...descriptor,
      id,
      version,
      lineageId: latest?.bot.lineageId || latest?.bot.id || id,
      createdAt: Date.now()
    };
    setBots((prev) => [...prev, withId]);
    return withId;
  }, [bots]);

  const updateBot = useCallback((id, patch) => {
    setBots((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch, updatedAt: Date.now() } : b)));
  }, []);

  const removeBot = useCallback((id) => {
    setBots((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const markMissionItem = useCallback((missionNumber, section, itemTitle, checked) => {
    setProgress((prev) => {
      const current = prev[missionNumber] || { challenges: {}, evidence: {} };
      return {
        ...prev,
        [missionNumber]: {
          ...current,
          [section]: { ...(current[section] || {}), [itemTitle]: Boolean(checked) }
        }
      };
    });
  }, []);

  return (
    <BotStoreContext.Provider
      value={{ bots, addBot, updateBot, removeBot, progress, markMissionItem }}
    >
      {children}
    </BotStoreContext.Provider>
  );
}

export function useBotStore() {
  const ctx = useContext(BotStoreContext);
  if (!ctx) throw new Error('useBotStore must be used within BotStoreProvider');
  return ctx;
}
