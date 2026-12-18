import { constants as fsConstants } from 'node:fs';
import { access, copyFile, mkdir, readdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { restoreGameState } from '../state/gameState.js';
import {
  exportPlayerSessions,
  restorePlayerSessions,
} from './playerSessionService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../../');

export const SAVE_SCHEMA_VERSION = 1;
export const ROLLING_AUTOSAVE_ID = 'autosave-derniere-session.json';
export const DEFAULT_SAVE_PATH = path.resolve(
  process.env.GAME_DATA_DIR || path.join(PROJECT_ROOT, 'data'),
  'active-game.json',
);
export const DEFAULT_SAVES_DIRECTORY = path.join(path.dirname(DEFAULT_SAVE_PATH), 'saves');

let scheduledSave = null;
let pendingSnapshot = null;
let writeQueue = Promise.resolve();

function collectMatches(gameState) {
  const matches = new Set();
  gameState.bracket?.flat().forEach(match => match && matches.add(match));
  gameState.groups?.forEach(group => {
    group.matches?.forEach(match => match && matches.add(match));
  });
  return [...matches];
}

function relinkTeamReferences(gameState) {
  const participantsById = new Map(
    gameState.participants.map(participant => [participant.id, participant]),
  );
  const resolveTeam = team => participantsById.get(team?.id) || team;

  gameState.bracket?.flat().forEach(match => {
    if (!match) return;
    match.teamA = resolveTeam(match.teamA);
    match.teamB = resolveTeam(match.teamB);
    match.winner = resolveTeam(match.winner);
  });

  gameState.groups?.forEach(group => {
    group.teams = group.teams?.map(resolveTeam) || [];
    group.qualified = group.qualified?.map(resolveTeam) || [];
    group.matches?.forEach(match => {
      match.teamA = resolveTeam(match.teamA);
      match.teamB = resolveTeam(match.teamB);
      match.winner = resolveTeam(match.winner);
    });
  });

  gameState.swissTeams?.forEach(entry => {
    entry.team = resolveTeam(entry.team);
  });
  gameState.champion = resolveTeam(gameState.champion);
}

export function isGameStateStable(gameState) {
  return collectMatches(gameState).every(match => !String(match.status).startsWith('simulating'));
}

export function createGameSnapshot(gameState, { label = null, savedAt = new Date().toISOString() } = {}) {
  const cloned = structuredClone(gameState);

  const allMatches = [
    ...(cloned.bracket?.flat() || []),
    ...(cloned.groups?.flatMap(g => g.matches) || []),
  ].filter(Boolean);

  for (const match of allMatches) {
    if (match.status === 'finished') {
      match.games = [];
      match.currentEvents = [];
      match.pendingEvents = [];
      match.lastGameEvents = [];
      match.triggeredUniqueEvents = [];
      match.winnerSidePending = null;
    }
  }

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAt,
    label,
    gameState: cloned,
    playerSessions: exportPlayerSessions(
      gameState.participants.map(participant => participant.id),
    ),
  };
}

async function fileExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function writeSnapshot(snapshot, filePath, { keepBackup = false } = {}) {
  const directory = path.dirname(filePath);
  const temporaryPath = `${filePath}.tmp`;
  const backupPath = `${filePath}.backup`;

  await mkdir(directory, { recursive: true });
  await writeFile(temporaryPath, `${JSON.stringify(snapshot, null, 2)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });

  if (keepBackup && (await fileExists(filePath))) {
    await copyFile(filePath, backupPath);
  }
  try {
    await rename(temporaryPath, filePath);
  } catch (err) {
    if (err.code === 'EPERM' || err.code === 'EBUSY') {
      await copyFile(temporaryPath, filePath);
      await unlink(temporaryPath).catch(() => {});
    } else {
      throw err;
    }
  }
}

export async function persistGameSnapshot(gameState, { filePath = DEFAULT_SAVE_PATH } = {}) {
  if (!isGameStateStable(gameState)) return false;
  await writeSnapshot(createGameSnapshot(gameState), filePath, { keepBackup: true });
  return true;
}

export async function clearActiveGameSnapshot({ filePath = DEFAULT_SAVE_PATH } = {}) {
  if (scheduledSave) {
    clearTimeout(scheduledSave);
    scheduledSave = null;
  }
  pendingSnapshot = null;
  await writeQueue;
  await rm(filePath, { force: true }).catch(() => {});
  await rm(`${filePath}.backup`, { force: true }).catch(() => {});
  await rm(`${filePath}.tmp`, { force: true }).catch(() => {});
}

function enqueueSnapshot(snapshot, filePath) {
  writeQueue = writeQueue
    .then(() => writeSnapshot(snapshot, filePath, { keepBackup: true }))
    .catch(error => {
      console.error('[SAVE] Unable to persist game state:', error);
    });
  return writeQueue;
}

export function scheduleGameSnapshot(
  gameState,
  { filePath = DEFAULT_SAVE_PATH, delay = 100 } = {},
) {
  if (gameState.phase === 'lobby') return false;
  if (!isGameStateStable(gameState)) return false;

  pendingSnapshot = {
    filePath,
    value: createGameSnapshot(gameState),
  };
  if (scheduledSave) clearTimeout(scheduledSave);

  scheduledSave = setTimeout(() => {
    scheduledSave = null;
    const snapshot = pendingSnapshot;
    pendingSnapshot = null;
    if (snapshot) enqueueSnapshot(snapshot.value, snapshot.filePath);
  }, delay);
  return true;
}

async function readSnapshot(filePath) {
  const raw = await readFile(filePath, 'utf8');
  const snapshot = JSON.parse(raw);
  if (snapshot.schemaVersion !== SAVE_SCHEMA_VERSION) {
    throw new Error(`Unsupported save schema version: ${snapshot.schemaVersion}`);
  }
  if (!snapshot.gameState || !Array.isArray(snapshot.playerSessions)) {
    throw new Error('Incomplete game save');
  }
  return snapshot;
}

function applySnapshot(gameState, snapshot) {
  restoreGameState(snapshot.gameState);
  relinkTeamReferences(gameState);
  restorePlayerSessions(snapshot.playerSessions);

  if (gameState.phase === 'lobby') {
    gameState.participants = [];
    gameState.awaitingResumeDecision = false;
    return;
  }

  gameState.participants.forEach(participant => {
    participant.isBot = true;
    participant.isDisconnected = !participant.id.startsWith('bot-') && !participant.isPermanentBot;
  });
  gameState.awaitingResumeDecision = gameState.participants.length > 0;
}

export async function loadGameSnapshot(
  gameState,
  { filePath = DEFAULT_SAVE_PATH } = {},
) {
  const candidatePaths = [filePath, `${filePath}.backup`];

  for (const candidatePath of candidatePaths) {
    if (!(await fileExists(candidatePath))) continue;

    try {
      const snapshot = await readSnapshot(candidatePath);
      if (snapshot.gameState?.phase === 'lobby') {
        await clearActiveGameSnapshot({ filePath });
        return { restored: false };
      }
      applySnapshot(gameState, snapshot);

      return {
        restored: true,
        filePath: candidatePath,
        savedAt: snapshot.savedAt,
      };
    } catch (error) {
      console.error(`[SAVE] Unable to restore ${candidatePath}:`, error);
    }
  }

  return { restored: false };
}

function createSaveId(label = 'partie') {
  const slug = String(label)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'partie';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `${timestamp}-${slug}.json`;
}

function getSavePath(saveId, savesDirectory) {
  if (!/^[a-zA-Z0-9._-]+\.json$/.test(saveId)) {
    throw new Error('Invalid save id');
  }
  return path.join(savesDirectory, saveId);
}

export async function archiveGameSnapshot(
  gameState,
  {
    label = 'partie',
    activeFilePath = DEFAULT_SAVE_PATH,
    savesDirectory = DEFAULT_SAVES_DIRECTORY,
    isAutoSave = false,
  } = {},
) {
  await mkdir(savesDirectory, { recursive: true });
  const saveId = isAutoSave ? ROLLING_AUTOSAVE_ID : createSaveId(label);
  const destination = getSavePath(saveId, savesDirectory);
  const savedAt = new Date().toISOString();

  if (isGameStateStable(gameState)) {
    if (!isAutoSave) {
      gameState.activeSaveId = saveId;
      gameState.activeSaveLabel = label;
      gameState.lastSavedAt = savedAt;
    }
    await writeSnapshot(createGameSnapshot(gameState, { label, savedAt }), destination, { keepBackup: false });
  } else if (await fileExists(activeFilePath)) {
    await copyFile(activeFilePath, destination);
  } else {
    throw new Error('Aucune version stable de la partie ne peut être sauvegardée.');
  }

  return { saveId, label, filePath: destination, savedAt };
}

export async function listGameSnapshots({
  savesDirectory = DEFAULT_SAVES_DIRECTORY,
} = {}) {
  if (!(await fileExists(savesDirectory))) return [];
  const entries = await readdir(savesDirectory, { withFileTypes: true });
  const saves = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    try {
      const snapshot = await readSnapshot(getSavePath(entry.name, savesDirectory));
      const gs = snapshot.gameState || {};
      const humanParticipants = (gs.participants || []).filter(
        participant => !participant.id.startsWith('bot-') && !participant.isPermanentBot
      );
      const humanTeams = humanParticipants.map(participant => ({
        name: participant.name,
        tag: participant.tag || '',
        logo: participant.logo || '',
        credits: gs.economy?.[participant.id] ?? 0,
        points: gs.seasonScores?.[participant.id]?.points ?? 0,
        titles: (gs.allTimeScores?.[participant.id]?.titles ?? gs.seasonScores?.[participant.id]?.titles) || 0,
      }));
      const isAutoSave = entry.name === ROLLING_AUTOSAVE_ID || Boolean(String(snapshot.label || '').startsWith('[AutoSave]'));

      saves.push({
        id: entry.name,
        label: snapshot.label || entry.name.replace('.json', ''),
        savedAt: snapshot.savedAt,
        phase: gs.phase,
        year: gs.year || 1,
        eventIndex: gs.eventIndex || 0,
        isAutoSave,
        totalEventsPlayed: Array.isArray(gs.history) ? gs.history.length : 0,
        players: humanParticipants.map(participant => participant.name),
        humanTeams,
      });
    } catch (error) {
      console.error(`[SAVE] Unable to inspect ${entry.name}:`, error);
    }
  }

  return saves.sort((first, second) => second.savedAt.localeCompare(first.savedAt));
}

export async function loadArchivedGame(
  gameState,
  saveId,
  { savesDirectory = DEFAULT_SAVES_DIRECTORY } = {},
) {
  const filePath = getSavePath(saveId, savesDirectory);
  const snapshot = await readSnapshot(filePath);
  applySnapshot(gameState, snapshot);
  if (saveId !== ROLLING_AUTOSAVE_ID) {
    gameState.activeSaveId = saveId;
    gameState.activeSaveLabel = snapshot.label || saveId.replace('.json', '');
  }
  gameState.lastSavedAt = snapshot.savedAt;
  return { restored: true, filePath, savedAt: snapshot.savedAt, label: snapshot.label };
}

export async function overwriteGameSnapshot(
  gameState,
  saveId,
  {
    savesDirectory = DEFAULT_SAVES_DIRECTORY,
    label: explicitLabel = null,
  } = {},
) {
  const filePath = getSavePath(saveId, savesDirectory);
  if (!(await fileExists(filePath))) {
    throw new Error('La sauvegarde sélectionnée est introuvable.');
  }

  let label = explicitLabel && String(explicitLabel).trim() ? String(explicitLabel).trim() : `Saison ${gameState.year || 1}`;
  if (!explicitLabel) {
    try {
      const existing = await readSnapshot(filePath);
      if (existing.label) label = existing.label;
    } catch (err) {
      console.warn('[SAVE] Could not read existing label:', err);
    }
  }

  if (!isGameStateStable(gameState)) {
    throw new Error('Impossible de sauvegarder pendant une simulation de match.');
  }

  const savedAt = new Date().toISOString();
  gameState.activeSaveId = saveId;
  gameState.activeSaveLabel = label;
  gameState.lastSavedAt = savedAt;
  await writeSnapshot(createGameSnapshot(gameState, { label, savedAt }), filePath, { keepBackup: false });

  return { saveId, label, filePath, savedAt };
}

export async function quickSaveGameSnapshot(
  gameState,
  {
    label = null,
    savesDirectory = DEFAULT_SAVES_DIRECTORY,
  } = {},
) {
  if (!isGameStateStable(gameState)) {
    throw new Error('Impossible de sauvegarder pendant une simulation de match.');
  }

  const currentSlotId = gameState.activeSaveId;
  if (currentSlotId && currentSlotId !== ROLLING_AUTOSAVE_ID) {
    const slotPath = getSavePath(currentSlotId, savesDirectory);
    if (await fileExists(slotPath)) {
      return overwriteGameSnapshot(gameState, currentSlotId, {
        savesDirectory,
        label: label || gameState.activeSaveLabel || null,
      });
    }
  }

  const humanTags = (gameState.participants || [])
    .filter(p => !p.id.startsWith('bot-') && !p.isPermanentBot)
    .map(p => p.tag || p.name)
    .filter(Boolean)
    .slice(0, 3);
  const defaultLabel = label
    || gameState.activeSaveLabel
    || (humanTags.length > 0 ? `Campagne ${humanTags.join(' • ')}` : `Campagne Saison ${gameState.year || 1}`);

  return archiveGameSnapshot(gameState, {
    label: defaultLabel,
    savesDirectory,
  });
}

export async function deleteGameSnapshot(
  saveId,
  {
    gameState = null,
    savesDirectory = DEFAULT_SAVES_DIRECTORY,
  } = {},
) {
  const filePath = getSavePath(saveId, savesDirectory);
  await rm(filePath, { force: true });
  await rm(`${filePath}.backup`, { force: true }).catch(() => {});
  if (gameState && gameState.activeSaveId === saveId) {
    gameState.activeSaveId = null;
    gameState.activeSaveLabel = null;
  }
  return { deleted: true, saveId };
}

export async function deleteAllGameSnapshots({
  gameState = null,
  savesDirectory = DEFAULT_SAVES_DIRECTORY,
} = {}) {
  if (await fileExists(savesDirectory)) {
    const entries = await readdir(savesDirectory, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && (entry.name.endsWith('.json') || entry.name.endsWith('.backup') || entry.name.endsWith('.tmp'))) {
        await rm(path.join(savesDirectory, entry.name), { force: true }).catch(() => {});
      }
    }
  }
  if (gameState) {
    gameState.activeSaveId = null;
    gameState.activeSaveLabel = null;
  }
  return { deletedAll: true };
}

export async function flushGameSnapshot(
  gameState,
  { filePath = DEFAULT_SAVE_PATH } = {},
) {
  if (scheduledSave) {
    clearTimeout(scheduledSave);
    scheduledSave = null;
  }

  if (gameState.phase !== 'lobby' && isGameStateStable(gameState)) {
    pendingSnapshot = {
      filePath,
      value: createGameSnapshot(gameState),
    };
  }

  const snapshot = pendingSnapshot;
  pendingSnapshot = null;
  if (snapshot) enqueueSnapshot(snapshot.value, snapshot.filePath);
  await writeQueue;
}

export function createPersistentIo(io, gameState) {
  return {
    emit(event, ...args) {
      const result = io.emit(event, ...args);
      if (event === 'draft-update' && gameState.phase !== 'lobby') {
        scheduleGameSnapshot(gameState);
      }
      return result;
    },
  };
}
