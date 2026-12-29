// Progress lives in localStorage, one profile per child, so classroom laptops can be shared.
const KEY = 'glasshouse.v1';
let db = { current: '', profiles: {} };
let memoryOnly = false;

export function loadStore() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = { ...db, ...JSON.parse(raw) };
  } catch { memoryOnly = true; }
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { memoryOnly = true; }
}
export const storageWorks = () => !memoryOnly;
export const profileNames = () => Object.keys(db.profiles);
export const profile = () => db.profiles[db.current] || null;
export function useProfile(name, level) {
  const id = `${name} · ${level}`;
  db.profiles[id] ||= { name, level, missions: {}, discoveries: [], seen: {}, tourDone: false, cluster: {} };
  db.current = id;
  save();
  return db.profiles[id];
}
export function openProfile(id) { db.current = id; save(); return db.profiles[id]; }
export function deleteProfile(id) { delete db.profiles[id]; if (db.current === id) db.current = ''; save(); }
