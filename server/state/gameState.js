import { createInitialClientState } from '../../src/constants/initialState.js';

export function createInitialGameState(overrides = {}) {
  return createInitialClientState(overrides);
}

export const state = createInitialGameState();

/**
 * Snapshot de l'état initial sans objets partagés — à utiliser comme valeur
 * de départ côté client (useDraftSocket) pour rester synchronisé avec le serveur.
 */
export const INITIAL_CLIENT_STATE = createInitialGameState();

const gameTimeouts = new Map();

export function scheduleGameTimeout(key, callback, delay) {
  clearGameTimeout(key);

  const timeout = setTimeout(() => {
    gameTimeouts.delete(key);
    callback();
  }, delay);

  gameTimeouts.set(key, timeout);
  return timeout;
}

export function clearGameTimeout(key) {
  const timeout = gameTimeouts.get(key);
  if (!timeout) return false;
  clearTimeout(timeout);
  gameTimeouts.delete(key);
  return true;
}

export function clearAllGameTimeouts() {
  gameTimeouts.forEach(clearTimeout);
  gameTimeouts.clear();
}

export function scheduleMatchTimeout(matchId, callback, delay) {
  return scheduleGameTimeout(`match:${matchId}`, callback, delay);
}

export function clearMatchTimeout(matchId) {
  return clearGameTimeout(`match:${matchId}`);
}

export function resetTournamentState(target = state) {
  target.bracket = [];
  target.groups = null;
  target.swissTeams = null;
  target.tournamentPhase = null;
  target.readyPlayers = [];
  target.champion = null;
  target.currentRound = 0;
  target.roundComplete = false;
  target.roundReady = [];
  target.continueSeasonVotes = [];
}

export function resetGameState({ participants = [] } = {}) {
  clearAllGameTimeouts();
  const nextState = createInitialGameState({ participants });

  Object.keys(state).forEach(key => delete state[key]);
  Object.assign(state, nextState);
  return state;
}

export function returnToLobbyState() {
  const connectedHumans = (state.participants || [])
    .filter(p => !p.id.startsWith('bot-') && !p.isPermanentBot && !p.isDisconnected && !p.isBot)
    .map(p => ({
      id: p.id,
      name: p.name,
      tag: p.tag,
      logo: p.logo || '',
      roster: [],
      isHost: Boolean(p.isHost),
      isBot: false,
      isDisconnected: false,
      hasCustomTeam: Boolean(p.hasCustomTeam),
    }));

  if (connectedHumans.length > 0 && !connectedHumans.some(p => p.isHost)) {
    connectedHumans[0].isHost = true;
  }

  return resetGameState({ participants: connectedHumans });
}

export function restoreGameState(snapshot) {
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    throw new Error('Invalid game state snapshot');
  }

  clearAllGameTimeouts();
  const restoredState = createInitialGameState(snapshot);
  Object.keys(state).forEach(key => delete state[key]);
  Object.assign(state, restoredState);
  return state;
}

export function prepareNewGame(participants = state.participants) {
  const activeParticipants = participants.map(participant => ({
    ...participant,
    roster: [],
    isBot: Boolean(participant.isBot),
  }));

  resetGameState({ participants: activeParticipants });
  state.phase = 'cards';
  state.seasonRound = 1;

  activeParticipants.forEach(participant => {
    const { id } = participant;
    state.cardCollections[id] = {};
    state.activeLineups[id] = {};
    state.pendingPacks[id] = 1;
    state.lastOpenedPack[id] = [];
    state.starterPackClaimed[id] = false;
    state.economy[id] = 100;
    state.lockedCards[id] = [];
    state.recentPlacements[id] = [];
    state.collectionRewardsClaimed[id] = {};
    state.collectionMilestonesClaimed[id] = {};
    state.collectionAlbum[id] = {};
    state.bonusPacks[id] = {};
    state.allTimeScores[id] = { points: 0, titles: 0, seasonTitles: 0, giantSlayers: 0 };
    state.dynastyMilestonesClaimed[id] = {};
  });

  return state;
}
