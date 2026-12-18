import { scheduleMatchTimeout, state } from '../state/gameState.js';
import { GAMES_TO_WIN, SIMULATION_DELAYS } from '../config/constants.js';
import { CUSTOM_CARD_EVENTS } from '../../src/constants/cardEvents.js';
import { SECRET_UNLOCKS } from '../../src/constants/secretUnlocks.js';
import { isBotCheck, advanceTeam } from './playerService.js';
import { getSynergy } from '../../src/constants/synergy.js';
import { calculateFullRankings, getGiantSlayerBounty } from '../../src/constants/rankingConfig.js';

export function getTeamRating(team) {
  if (!team || !team.roster || team.roster.length === 0) return 0;
  return Math.round(team.roster.reduce((acc, p) => acc + p.rating, 0) / team.roster.length);
}

export function simulateGame(match, state) {
  const teamA = match.teamA;
  const teamB = match.teamB;

  let ratingA = getTeamRating(teamA) + getSynergy(teamA.roster, teamA).bonus + (match.boBuffA || 0);
  let ratingB = getTeamRating(teamB) + getSynergy(teamB.roster, teamB).bonus + (match.boBuffB || 0);
  const triggeredEvents = [];
  const ALL_EVENTS = [...CUSTOM_CARD_EVENTS];

  if (!match.triggeredUniqueEvents) match.triggeredUniqueEvents = [];

  for (const event of ALL_EVENTS) {
    if (event.uniquePerBO && match.triggeredUniqueEvents.includes(event.id)) continue;
    const results = event.apply(match, teamA, teamB, match.scoreA, match.scoreB, state, triggeredEvents);
    if (!results) continue;
    if (event.uniquePerBO) match.triggeredUniqueEvents.push(event.id);
    const resultsArray = Array.isArray(results) ? results : [results];

    for (const result of resultsArray) {
      // Bouclier de Smeb (Captain of the Tigers) : annule les malus infligés par l'adversaire
      if (result.ratingDelta < 0) {
        if ((result.side === 'A' && match.smebShieldA) || (result.side === 'B' && match.smebShieldB)) {
          triggeredEvents.push({ 
            label: "🛡️ BOUCLIER DU CAPITAINE : Le malus adverse est repoussé par le leadership de Smeb !",
            side: result.side,
            ratingDelta: 0,
            image: '/cardsImg/custom/smeb_legend.jpg'
          });
          continue;
        }
      }

      const multiplier = result.targetRoles ? result.targetRoles.length : 5;
      const trueImpact = (result.ratingDelta * multiplier) / 5;

      if (result.persistentBO) {
        if (result.side === 'A') match.boBuffA = (match.boBuffA || 0) + trueImpact;
        else match.boBuffB = (match.boBuffB || 0) + trueImpact;
      }

      if (result.side === 'A') ratingA += trueImpact;
      else ratingB += trueImpact;
      
      triggeredEvents.push({ 
        label: result.label, side: result.side, ratingDelta: result.ratingDelta,
        targetRoles: result.targetRoles, persistentBO: result.persistentBO, image: result.image
      });
    }
  }

  if (triggeredEvents.length === 0) {
    triggeredEvents.push({ label: "Phase de lane très tactique, les deux équipes s'observent...", side: null, ratingDelta: 0 });
  }

  const probA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 11));
  const winnerSide = Math.random() < probA ? 'A' : 'B';
  return { winnerSide, events: triggeredEvents };
}

export function recordCompletedGame(match, winnerSide, events = []) {
  if (winnerSide === 'A') match.scoreA += 1;
  else match.scoreB += 1;

  match.games.push({
    gameNumber: match.games.length + 1,
    winnerSide,
    events,
  });
  match.lastGameEvents = events;
}

export function applyTournamentResult(match, gameState = state) {
  const loser = match.winner.id === match.teamA.id ? match.teamB : match.teamA;

  if (gameState.tournamentPhase === 'swiss') {
    const winnerStanding = gameState.swissTeams?.find(entry => entry.team.id === match.winner.id);
    const loserStanding = gameState.swissTeams?.find(entry => entry.team.id === loser.id);
    if (winnerStanding) winnerStanding.wins += 1;
    if (loserStanding) loserStanding.losses += 1;
    if (gameState.bracket[gameState.currentRound]?.every(candidate => candidate.status === 'finished')) {
      gameState.roundComplete = true;
    }
    return;
  }

  if (gameState.tournamentPhase === 'groups') {
    const groupIndex = Number(match.id.match(/^g(\d+)-/)?.[1]);
    const group = gameState.groups?.[groupIndex];
    if (!group) return;

    if (match.id.endsWith('m1')) {
      group.matches[2].teamA = match.winner;
      group.matches[3].teamA = loser;
    } else if (match.id.endsWith('m2')) {
      group.matches[2].teamB = match.winner;
      group.matches[3].teamB = loser;
    } else if (match.id.endsWith('winner')) {
      if (!group.qualified.some(team => team.id === match.winner.id)) group.qualified.push(match.winner);
      group.matches[4].teamA = loser;
    } else if (match.id.endsWith('loser')) {
      group.matches[4].teamB = match.winner;
    } else if (match.id.endsWith('decider')) {
      if (!group.qualified.some(team => team.id === match.winner.id)) group.qualified.push(match.winner);
    }

    if (gameState.groups.every(candidate => candidate.qualified.length === 2)) {
      gameState.roundComplete = true;
    }
    return;
  }

  advanceTeam(match.winner, match.nextId, match.nextSlot);
  if (match.loserNextId) advanceTeam(loser, match.loserNextId, match.loserNextSlot);
  if (gameState.bracket[gameState.currentRound]?.every(candidate => candidate.status === 'finished') && !gameState.champion) {
    gameState.roundComplete = true;
  }
}

export function finalizeMatch(match, io, gameState = state) {
  match.winner = match.scoreA >= GAMES_TO_WIN ? match.teamA : match.teamB;
  match.status = 'finished';
  match.currentEvents = [];
  match.pendingEvents = [];
  match.winnerSidePending = null;

  // Prime "Chasseur de Géants" (lorsqu'un Power Ranking existe déjà)
  const loser = match.winner?.id === match.teamA?.id ? match.teamB : match.teamA;
  const hasRecentResults = Object.values(gameState.recentPlacements || {}).some(
    (arr) => Array.isArray(arr) && arr.length > 0
  );
  if (hasRecentResults && match.winner && loser && Array.isArray(gameState.participants) && gameState.participants.length > 1) {
    const rankings = calculateFullRankings(
      gameState.participants,
      gameState.seasonScores,
      gameState.recentPlacements,
      gameState
    );
    const winnerEntry = rankings.find((r) => r.team.id === match.winner.id);
    const loserEntry = rankings.find((r) => r.team.id === loser.id);
    const bounty = getGiantSlayerBounty(winnerEntry?.powerRank, loserEntry?.powerRank);

    if (bounty > 0) {
      match.giantSlayerReward = {
        amount: bounty,
        loserName: loser.name,
        loserRank: loserEntry.powerRank,
      };
      if (!gameState.allTimeScores) gameState.allTimeScores = {};
      if (!gameState.allTimeScores[match.winner.id]) {
        gameState.allTimeScores[match.winner.id] = { points: 0, titles: 0, seasonTitles: 0, giantSlayers: 0 };
      }
      gameState.allTimeScores[match.winner.id].giantSlayers =
        (gameState.allTimeScores[match.winner.id].giantSlayers || 0) + 1;

      if (!isBotCheck(match.winner)) {
        if (!gameState.economy) gameState.economy = {};
        gameState.economy[match.winner.id] = (gameState.economy[match.winner.id] || 0) + bounty;
      }
    }
  }

  SECRET_UNLOCKS.forEach(secret => secret.checkAndApply(match, gameState, io));
  applyTournamentResult(match, gameState);

  return match;
}

export function playNextGame(match, io) {
  match.status = 'simulating_events'; 
  match.currentEvents = []; 
  match.lastGameEvents = []; 
  
  const { winnerSide, events } = simulateGame(match, state);
  match.pendingEvents = events; 
  match.winnerSidePending = winnerSide;
  
  io.emit('draft-update', state);

  const isBotOnly = isBotCheck(match.teamA) && isBotCheck(match.teamB);
  const INIT_DELAY = isBotOnly ? SIMULATION_DELAYS.INIT_BOT : SIMULATION_DELAYS.INIT_HUMAN; 
  const EVENT_READ_DELAY = isBotOnly ? SIMULATION_DELAYS.EVENT_BOT : SIMULATION_DELAYS.EVENT_HUMAN; 
  const NO_EVENT_DELAY = isBotOnly ? 250 : SIMULATION_DELAYS.EVENT_NO_ACTION; 

  const processNextEvent = () => {
    if (match.pendingEvents && match.pendingEvents.length > 0) {
      const evsToPush = [];
      let isGenericEvent = false;
      
      while (match.pendingEvents.length > 0) {
        const ev = match.pendingEvents.shift();
        evsToPush.push(ev);
        if (ev.label) {
          if (ev.label === "Phase de lane très tactique, les deux équipes s'observent...") isGenericEvent = true;
          while (match.pendingEvents.length > 0 && !match.pendingEvents[0].label) evsToPush.push(match.pendingEvents.shift());
          break; 
        }
      }

      match.currentEvents.push(...evsToPush);
      io.emit('draft-update', state);
      
      const delay = isBotOnly ? SIMULATION_DELAYS.EVENT_BOT : (isGenericEvent ? NO_EVENT_DELAY : EVENT_READ_DELAY);
      scheduleMatchTimeout(match.id, processNextEvent, delay);
      
    } else {
      match.status = 'simulating_result';
      io.emit('draft-update', state);
      
      const hasAnyRealEvent = match.currentEvents.some(e => e.label && e.label !== "Phase de lane très tactique, les deux équipes s'observent...");
      const RESULT_DELAY = isBotOnly ? SIMULATION_DELAYS.RESULT_BOT : (hasAnyRealEvent ? SIMULATION_DELAYS.RESULT_HUMAN_ACTION : SIMULATION_DELAYS.RESULT_HUMAN_QUIET); 

      scheduleMatchTimeout(match.id, () => {
        recordCompletedGame(match, match.winnerSidePending, match.currentEvents);
        match.currentEvents = []; match.pendingEvents = [];
        
        if (match.scoreA === GAMES_TO_WIN || match.scoreB === GAMES_TO_WIN) {
          finalizeMatch(match, io);
          io.emit('draft-update', state);
        } else {
          io.emit('draft-update', state);
          const GAME_GAP_MS = isBotOnly ? SIMULATION_DELAYS.GAP_BOT : SIMULATION_DELAYS.GAP_HUMAN; 
          scheduleMatchTimeout(match.id, () => playNextGame(match, io), GAME_GAP_MS);
        }
      }, RESULT_DELAY);
    }
  };
  
  scheduleMatchTimeout(match.id, processNextEvent, INIT_DELAY);
}

export function tryStartMatch(match, io) {
  if (!match || match.status !== 'pending' || !match.teamA || !match.teamB) return;
  if (isBotCheck(match.teamA) && !match.ready.includes(match.teamA.id)) match.ready.push(match.teamA.id);
  if (isBotCheck(match.teamB) && !match.ready.includes(match.teamB.id)) match.ready.push(match.teamB.id);

  const expectedPlayers = [match.teamA.id, match.teamB.id];
  if (expectedPlayers.every(playerId => match.ready.includes(playerId))) {
    match.scoreA = 0; match.scoreB = 0; match.games = []; match.lastGameEvents = []; match.triggeredUniqueEvents = []; match.boBuffA = 0; match.boBuffB = 0; 
    playNextGame(match, io);
  }
}

export function startAllBotMatchesInCurrentRound(io) {
  const matchesToStart = [];
  if (state.tournamentPhase === 'groups') {
    state.groups.forEach(g => {
      g.matches.forEach(m => {
        if (m.waveActive && m.status === 'pending' && m.teamA && m.teamB && isBotCheck(m.teamA) && isBotCheck(m.teamB)) matchesToStart.push(m);
      });
    });
  } else if (state.bracket && state.bracket[state.currentRound]) {
    state.bracket[state.currentRound].forEach(m => {
      if (m.waveActive && m.status === 'pending' && m.teamA && m.teamB && isBotCheck(m.teamA) && isBotCheck(m.teamB)) matchesToStart.push(m);
    });
  }
  matchesToStart.forEach(m => {
    if (!m.ready.includes(m.teamA.id)) m.ready.push(m.teamA.id);
    if (!m.ready.includes(m.teamB.id)) m.ready.push(m.teamB.id);
    tryStartMatch(m, io);
  });
}
