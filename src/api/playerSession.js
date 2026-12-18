const PLAYER_SESSION_KEY = 'lol-draft-player-session';
const SAVE_SESSIONS_KEY = 'lol-draft-save-sessions';

function readSaveSessionsMap() {
  try {
    const raw = window.localStorage.getItem(SAVE_SESSIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSaveSessionsMap(map) {
  try {
    window.localStorage.setItem(SAVE_SESSIONS_KEY, JSON.stringify(map));
  } catch {
    // Storage unavailable
  }
}

export function getPlayerSessionToken() {
  try {
    return window.localStorage.getItem(PLAYER_SESSION_KEY);
  } catch {
    return null;
  }
}

export function getPlayerSessionTokenForSave(saveId) {
  if (saveId) {
    const map = readSaveSessionsMap();
    if (map[saveId]) return map[saveId];
  }
  return getPlayerSessionToken();
}

export function bindSessionTokenToSave(saveId, explicitToken = null) {
  if (!saveId) return;
  const token = explicitToken || getPlayerSessionToken();
  if (!token) return;
  const map = readSaveSessionsMap();
  if (map[saveId] === token) return;
  map[saveId] = token;
  writeSaveSessionsMap(map);
}

export function removeSaveSessionToken(saveId) {
  if (!saveId) return;
  const map = readSaveSessionsMap();
  if (!(saveId in map)) return;
  delete map[saveId];
  writeSaveSessionsMap(map);
}

export function clearAllSaveSessionTokens() {
  try {
    window.localStorage.removeItem(SAVE_SESSIONS_KEY);
  } catch {
    // Storage unavailable
  }
}

export function savePlayerSessionToken(token, saveId = null) {
  if (!token) return;
  try {
    window.localStorage.setItem(PLAYER_SESSION_KEY, token);
  } catch {
    // The game remains playable when browser storage is unavailable.
  }
  if (saveId) {
    bindSessionTokenToSave(saveId, token);
  }
}

export function clearPlayerSessionToken() {
  try {
    window.localStorage.removeItem(PLAYER_SESSION_KEY);
  } catch {
    // Nothing else is required when browser storage is unavailable.
  }
}
