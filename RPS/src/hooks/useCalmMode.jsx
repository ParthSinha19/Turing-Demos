import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'rps_calm';
const CalmContext = createContext({ calm: false, toggleCalm: () => {} });

function initialCalm() {
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === '1') return true;
    if (stored === '0') return false;
  } catch {
    /* ignore */
  }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * "Calm mode" turns off the floating backdrop and continuous 3D animation.
 * It defaults to on when the device asks for reduced motion, and is handy on
 * slower school laptops or for pupils who find lots of movement distracting.
 */
export function CalmProvider({ children }) {
  const [calm, setCalm] = useState(initialCalm);

  useEffect(() => {
    document.documentElement.dataset.calm = calm ? 'true' : 'false';
    try {
      localStorage.setItem(KEY, calm ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [calm]);

  const toggleCalm = useCallback(() => setCalm((c) => !c), []);
  const value = useMemo(() => ({ calm, toggleCalm }), [calm, toggleCalm]);
  return <CalmContext.Provider value={value}>{children}</CalmContext.Provider>;
}

export function useCalm() {
  return useContext(CalmContext);
}
