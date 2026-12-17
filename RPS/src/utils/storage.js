const BOTS_KEY = 'rps_saved_bots_v1';
const PROGRESS_KEY = 'rps_mission_progress_v1';

export function loadBots() {
  try {
    const raw = localStorage.getItem(BOTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBots(bots) {
  try {
    localStorage.setItem(BOTS_KEY, JSON.stringify(bots));
  } catch {
    /* storage unavailable — continue without persistence */
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    /* ignore */
  }
}
