import { openSkinPack, getOrRefreshSponsorOfferings } from '../../src/constants/sponsorContracts.js';
import { getCardTeamTags } from '../../src/constants/cardPlayers.js';
import { state } from '../state/gameState.js';
import { EVENTS } from '../../src/constants/seasonConfig.js';
import { ORDERED_ROLES } from '../../src/constants/roles.js';
import { SKINS, grantSkin, equipRarestSkin } from '../../src/constants/teamSkins.js';
import { isBotCheck, getUniqueBotTeam } from './playerService.js';
import {
  getCardById,
  cardToRosterEntry,
  generateBotRosterFromCards,
  openBotStarterPack,
  openBotPack,
  addCardsToBotCollection,
  selectOptimalBotRoster,
} from '../services/cardService.js';
import { shuffleArray, seedTeams } from '../utils/random.js';
import { calculateFullRankings, getSeasonRankReward } from '../../src/constants/rankingConfig.js';


// Barème de rattrapage sur les 4 derniers tournois (Max = 4 x 100$= 400$)
const CATCHUP_VALUES = {
  'N/A': 100,
  'TOP8': 50,
  'TOP4': 25,
  'TOP2': 0,
  'TOP1': 0
};

// Synchronise activeLineups vers p.roster pour tous les vrais joueurs (même repris d'une sauvegarde)
export function syncPlayerRosters() {
  const isGeneratedBot = participant => participant.id.startsWith('bot-') || participant.isPermanentBot;
  const playerTeams = state.participants.filter(participant => !isGeneratedBot(participant));

  playerTeams.forEach(p => {
    const lineup = state.activeLineups[p.id] || {};
    const fallbackRoster = generateBotRosterFromCards();
    p.roster = ORDERED_ROLES.map(role => {
      const cardId = lineup[role];
      const baseCard = getCardById(cardId);
      const previousEntry = p.roster?.find(player => player.role === role);
      const rosterEntry = cardToRosterEntry(baseCard)
        || previousEntry
        || fallbackRoster.find(player => player.role === role);

      if (baseCard && baseCard.id.toLowerCase().includes('caliste') && baseCard.rarity === 'WANTED') {
        const played = state.cardStats?.[p.id]?.[cardId] || 0;
        rosterEntry.rating += played; 
      }
      return rosterEntry;
    });
  });
}

export function buildPlayoffsFromSwiss() {
  const qualified = state.swissTeams.filter(t => t.wins === 3).sort((a, b) => a.losses - b.losses).map(t => t.team);
  
  const qf = [
    { id: 'qf-0', teamA: qualified[0], teamB: qualified[7], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-0', nextSlot: 'teamA' },
    { id: 'qf-1', teamA: qualified[3], teamB: qualified[4], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-0', nextSlot: 'teamB' },
    { id: 'qf-2', teamA: qualified[2], teamB: qualified[5], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-1', nextSlot: 'teamA' },
    { id: 'qf-3', teamA: qualified[1], teamB: qualified[6], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-1', nextSlot: 'teamB' }
  ];
  const sf = [
    { id: 'sf-0', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'f-0', nextSlot: 'teamA' },
    { id: 'sf-1', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'f-0', nextSlot: 'teamB' }
  ];
  const f = [
    { id: 'f-0', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: null, nextSlot: null }
  ];
  
  state.bracket = [qf, sf, f];
  state.currentRound = 0;
  state.swissTeams = null; 
  state.champion = null;
}

export function buildPlayoffsFromGroups() {
  const qf = [
    { id: 'qf-0', teamA: state.groups[0].qualified[0], teamB: state.groups[1].qualified[1], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-0', nextSlot: 'teamA' },
    { id: 'qf-1', teamA: state.groups[2].qualified[0], teamB: state.groups[3].qualified[1], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-0', nextSlot: 'teamB' },
    { id: 'qf-2', teamA: state.groups[1].qualified[0], teamB: state.groups[0].qualified[1], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-1', nextSlot: 'teamA' },
    { id: 'qf-3', teamA: state.groups[3].qualified[0], teamB: state.groups[2].qualified[1], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'sf-1', nextSlot: 'teamB' }
  ];
  const sf = [
    { id: 'sf-0', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'f-0', nextSlot: 'teamA' },
    { id: 'sf-1', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: 'f-0', nextSlot: 'teamB' }
  ];
  const f = [
    { id: 'f-0', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId: null, nextSlot: null }
  ];

  state.bracket = [qf, sf, f];
  state.currentRound = 0;
  state.groups = null; 
  state.champion = null;
}

export function initializeSeasonBots(gameState = state) {
  const TOTAL_TEAMS = 16;
  const isGeneratedBot = participant => participant.id.startsWith('bot-') || participant.isPermanentBot;
  const playerTeams = gameState.participants.filter(participant => !isGeneratedBot(participant));
  const existingBots = gameState.participants.filter(isGeneratedBot);

  if (existingBots.length === 0) {
    const numBots = TOTAL_TEAMS - playerTeams.length;
    const bots = [];
    if (!gameState.cardCollections) gameState.cardCollections = {};
    if (!gameState.activeLineups) gameState.activeLineups = {};
    if (!gameState.economy) gameState.economy = {};
    if (!gameState.starterPackClaimed) gameState.starterPackClaimed = {};

    for (let i = 1; i <= numBots; i++) {
      const botId = `bot-${i}`;
      const botTeam = getUniqueBotTeam(bots);
      const botCollection = {};

      // Départ strictement à armes égales avec les humains :
      // 1 Starter Pack (6 cartes À VIE) + 100 $ dépensés dans 1 Pack Standard initial, avec affinité club IA
      const starterCards = openBotStarterPack(botTeam.tag);
      addCardsToBotCollection(botCollection, starterCards, { isStarter: true });
      const firstStandardPack = openBotPack('standard', botTeam.tag);
      addCardsToBotCollection(botCollection, firstStandardPack, { isStarter: false, lifetimeChance: 0.01 });

      gameState.cardCollections[botId] = botCollection;
      gameState.starterPackClaimed[botId] = true;
      gameState.economy[botId] = 0;
      gameState.activeLineups[botId] = {};

      const botRoster = selectOptimalBotRoster(botCollection, botTeam.tag);
      botRoster.forEach((entry) => {
        gameState.activeLineups[botId][entry.role] = entry.id;
      });

      bots.push({
        id: botId,
        name: botTeam.name,
        tag: botTeam.tag,
        logo: botTeam.logo,
        roster: botRoster,
        isBot: true,
      });
    }
    gameState.participants = [...playerTeams, ...bots];
  }

  if (!gameState.seasonScores) {
    gameState.seasonScores = {};
    gameState.participants.forEach(p => { gameState.seasonScores[p.id] = { points: 0, titles: 0 }; });
  }

  if (!gameState.recentPlacements) {
    gameState.recentPlacements = {};
    gameState.participants.forEach(p => { gameState.recentPlacements[p.id] = []; });
  }

  // S'assurer que les bots équipent leur skin le plus rare
  gameState.participants.forEach(p => {
    if (isBotCheck(p)) equipRarestSkin(gameState, p.id);
  });
}

export function startCardTournament(io) {
  syncPlayerRosters();
  initializeSeasonBots(state);


  state.phase = 'season_hub';
  if (state.eventIndex === undefined) state.eventIndex = 0;
  io.emit('draft-update', state);
}

export function startCurrentEvent(io) {
  // Met à jour p.roster avec les cartes sélectionnées dans activeLineups avant chaque tournoi
  syncPlayerRosters();

  // S'assurer que chaque bot équipe son skin le plus rare avant le début du tournoi
  state.participants.forEach(p => {
    if (isBotCheck(p)) equipRarestSkin(state, p.id);
  });

  // Nettoyer la bannière de récompense de fin de saison précédente à l'entrée du tournoi
  state.lastRankingRewards = {};

  const currentEvent = EVENTS[state.eventIndex];
  state.phase = 'tournament';
  state.champion = null;
  state.currentRound = 0;
  state.readyPlayers = []; 
  state.roundComplete = false; 

  if (currentEvent.format === 'gsl_to_single') {
    state.tournamentPhase = 'groups';
    state.groups = [];

    const seeded = seedTeams(state.participants, state.seasonScores, state.recentPlacements, state);
    const pot1 = shuffleArray(seeded.slice(0, 4));
    const pot2 = shuffleArray(seeded.slice(4, 8));
    const pot3 = shuffleArray(seeded.slice(8, 12));
    const pot4 = shuffleArray(seeded.slice(12, 16));

    for (let i = 0; i < 4; i++) {
      const groupTeams = [pot1[i], pot2[i], pot3[i], pot4[i]];
      state.groups.push({
        id: String.fromCharCode(65 + i),
        teams: groupTeams, qualified: [],
        matches: [
          { id: `g${i}-m1`, type: 'open', teamA: groupTeams[0], teamB: groupTeams[3], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false },
          { id: `g${i}-m2`, type: 'open', teamA: groupTeams[1], teamB: groupTeams[2], status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false },
          { id: `g${i}-winner`, type: 'winner', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false },
          { id: `g${i}-loser`, type: 'loser', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false },
          { id: `g${i}-decider`, type: 'decider', teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false }
        ]
      });
    }
    state.bracket = [[]];
    state.groups.forEach(g => { state.bracket[0].push(g.matches[0], g.matches[1]); });
  } 
  else if (currentEvent.format === 'swiss_to_single') {
    state.tournamentPhase = 'swiss';
    state.swissTeams = state.participants.map(p => ({ team: p, wins: 0, losses: 0 }));
    
    const createMatch = (id, pool) => ({ id, pool, teamA: null, teamB: null, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false });

    const r0 = Array(8).fill(null).map((_, i) => createMatch(`sw1-m${i+1}`, '0-0'));
    const r1 = [...Array(4).fill(null).map((_, i) => createMatch(`sw2-w${i+1}`, '1-0')), ...Array(4).fill(null).map((_, i) => createMatch(`sw2-l${i+1}`, '0-1'))];
    const r2 = [...Array(2).fill(null).map((_, i) => createMatch(`sw3-w${i+1}`, '2-0')), ...Array(4).fill(null).map((_, i) => createMatch(`sw3-m${i+1}`, '1-1')), ...Array(2).fill(null).map((_, i) => createMatch(`sw3-l${i+1}`, '0-2'))];
    const r3 = [...Array(3).fill(null).map((_, i) => createMatch(`sw4-w${i+1}`, '2-1')), ...Array(3).fill(null).map((_, i) => createMatch(`sw4-l${i+1}`, '1-2'))];
    const r4 = Array(3).fill(null).map((_, i) => createMatch(`sw5-m${i+1}`, '2-2'));

    const seeded = seedTeams(state.participants, state.seasonScores, state.recentPlacements, state);
    const pot1 = shuffleArray(seeded.slice(0, 4));
    const pot2 = shuffleArray(seeded.slice(4, 8));
    const pot3 = shuffleArray(seeded.slice(8, 12));
    const pot4 = shuffleArray(seeded.slice(12, 16));

    // Tirage protégé par Power Ranking : Pot 1 affronte Pot 4, Pot 2 affronte Pot 3
    for (let i = 0; i < 4; i++) {
      r0[i].teamA = pot1[i];
      r0[i].teamB = pot4[i];
    }
    for (let i = 0; i < 4; i++) {
      r0[i + 4].teamA = pot2[i];
      r0[i + 4].teamB = pot3[i];
    }
    state.bracket = [r0, r1, r2, r3, r4];
  }
  else if (currentEvent.format === 'double_elim') {
    state.tournamentPhase = 'bracket';
    const createMatch = (id, teamA, teamB, nextId, nextSlot, loserNextId = null, loserNextSlot = null) => ({
      id, teamA, teamB, status: 'pending', ready: [], dismissedBy: [], scoreA: 0, scoreB: 0, games: [], waveActive: false, nextId, nextSlot, loserNextId, loserNextSlot
    });
    const r0 = [], r1 = [], r2 = [], r3 = [], r4 = [], r5 = [], r6 = [], r7 = [];

    const seededTeams = seedTeams(state.participants, state.seasonScores, state.recentPlacements, state);
    for (let i = 0; i < 8; i++) {
      r0.push(createMatch(`ub1-${i+1}`, seededTeams[i], seededTeams[15 - i], `ub2-${Math.floor(i/2)+1}`, i%2===0 ? 'teamA' : 'teamB', `lb1-${Math.floor(i/2)+1}`, i%2===0 ? 'teamA' : 'teamB'));
    }
    r1.push(createMatch(`ub2-1`, null, null, `ub3-1`, 'teamA', `lb2-4`, 'teamA')); r1.push(createMatch(`ub2-2`, null, null, `ub3-1`, 'teamB', `lb2-3`, 'teamA')); r1.push(createMatch(`ub2-3`, null, null, `ub3-2`, 'teamA', `lb2-2`, 'teamA')); r1.push(createMatch(`ub2-4`, null, null, `ub3-2`, 'teamB', `lb2-1`, 'teamA'));
    for (let i = 0; i < 4; i++) r1.push(createMatch(`lb1-${i+1}`, null, null, `lb2-${i+1}`, 'teamB'));
    r2.push(createMatch(`ub3-1`, null, null, `ub4-1`, 'teamA', `lb4-2`, 'teamA')); r2.push(createMatch(`ub3-2`, null, null, `ub4-1`, 'teamB', `lb4-1`, 'teamA'));
    for (let i = 0; i < 4; i++) r2.push(createMatch(`lb2-${i+1}`, null, null, `lb3-${Math.floor(i/2)+1}`, i%2===0 ? 'teamA' : 'teamB'));
    r3.push(createMatch(`ub4-1`, null, null, `gf-1`, 'teamA', `lb6-1`, 'teamA')); r3.push(createMatch(`lb3-1`, null, null, `lb4-1`, 'teamB')); r3.push(createMatch(`lb3-2`, null, null, `lb4-2`, 'teamB'));
    r4.push(createMatch(`lb4-1`, null, null, `lb5-1`, 'teamA')); r4.push(createMatch(`lb4-2`, null, null, `lb5-1`, 'teamB'));
    r5.push(createMatch(`lb5-1`, null, null, `lb6-1`, 'teamB'));
    r6.push(createMatch(`lb6-1`, null, null, `gf-1`, 'teamB'));
    r7.push(createMatch(`gf-1`, null, null, null, null));
    state.bracket = [r0, r1, r2, r3, r4, r5, r6, r7];
  }

  io.emit('draft-update', state);
}

export function awardSeasonRewards() {
  const eventConfig = EVENTS[state.eventIndex];
  const getLoser = (match) => match?.winner?.id === match?.teamA?.id ? match?.teamB?.id : match?.teamA?.id;
  
  let championId = state.champion?.id;
  let finalistId = null;
  let top4Ids = [];
  let top8Ids = []; 
  
  if (eventConfig.format === 'double_elim') {
    const gf = state.bracket[7][0]; finalistId = getLoser(gf);
    const lbFinal = state.bracket[6][0]; const thirdPlaceId = getLoser(lbFinal); if (thirdPlaceId) top4Ids.push(thirdPlaceId);
    const lbSemi = state.bracket[5][0]; const fourthPlaceId = getLoser(lbSemi); if (fourthPlaceId) top4Ids.push(fourthPlaceId);
    const lb4_1 = state.bracket[4][0]; const lb4_2 = state.bracket[4][1];
    if (lb4_1) top8Ids.push(getLoser(lb4_1)); if (lb4_2) top8Ids.push(getLoser(lb4_2));
    const lb3_1 = state.bracket[3]?.[1]; const lb3_2 = state.bracket[3]?.[2];
    if (lb3_1) top8Ids.push(getLoser(lb3_1)); if (lb3_2) top8Ids.push(getLoser(lb3_2));
  } else {
    const finalMatch = state.bracket[state.bracket.length - 1]?.[0]; finalistId = getLoser(finalMatch);
    const sfMatches = state.bracket[state.bracket.length - 2] || []; top4Ids = sfMatches.map(getLoser).filter(id => id);
    const qfMatches = state.bracket[state.bracket.length - 3] || []; top8Ids = qfMatches.map(getLoser).filter(id => id);
  }

  if (!state.economy) state.economy = {};
  if (!state.seasonScores) state.seasonScores = {};
  if (!state.recentPlacements) state.recentPlacements = {};

  // Récompense du skin MSI Clash au vainqueur du MSI
  if (eventConfig.id === 'msi' && championId) {
    grantSkin(state, championId, 'msi-clash');
  }

  if (eventConfig.id === 'worlds' && championId) {
    grantSkin(state, championId, 'worlds-sovereign');
  }

  // Si un bot finit 2ème d'un tournoi, lui faire ouvrir un pack de skin (uniquement les bots)
  if (finalistId) {
    const finalist = state.participants?.find(p => p.id === finalistId);
    if (finalist && isBotCheck(finalist)) {
      openSkinPack(state, finalistId);
      equipRarestSkin(state, finalistId);
    }
  }

  // Récompense des skins d'équipe si le vainqueur a 4+ membres de cette équipe dans son roster
  if (championId) {
    const champion = state.participants?.find(p => p.id === championId);
    if (champion && Array.isArray(champion.roster)) {
      SKINS.forEach(skin => {
        if (skin.requiredTeamTag) {
          const minCount = skin.requiredMembers || 4;
          const targetTag = skin.requiredTeamTag.toUpperCase();
          const count = champion.roster.filter(p => {
            if (!p) return false;
            const pTags = getCardTeamTags(p).map(t => t.toUpperCase());
            if (pTags.includes(targetTag)) return true;
            if (targetTag === 'T1' && (pTags.includes('SKT') || pTags.includes('T1'))) return true;
            if (p.id && p.id.toUpperCase().startsWith(targetTag + '_')) return true;
            if (p.id && p.id.toUpperCase().startsWith(targetTag + '-')) return true;
            return false;
          }).length;

          if (count >= minCount) {
            grantSkin(state, championId, skin.id);
          }
        }
      });
    }
  }

  const catchupBonuses = {};
  const currentPlacements = {};

  state.participants.forEach(p => {
    if (!state.seasonScores[p.id]) state.seasonScores[p.id] = { points: 0, titles: 0 };
    if (state.economy[p.id] === undefined) state.economy[p.id] = 0;
    if (!state.recentPlacements[p.id]) state.recentPlacements[p.id] = [];

    // 1. Enregistrer le placement du tournoi (Top 1 à 8, ou N/A)
    let currentPlacement = 'N/A';
    if (p.id === championId) currentPlacement = 'TOP1';
    else if (p.id === finalistId) currentPlacement = 'TOP2';
    else if (top4Ids.includes(p.id)) currentPlacement = 'TOP4';
    else if (top8Ids.includes(p.id)) currentPlacement = 'TOP8';

    currentPlacements[p.id] = currentPlacement;

    // 2. Garder les 4 derniers tournois
    state.recentPlacements[p.id].push(currentPlacement);
    if (state.recentPlacements[p.id].length > 4) {
      state.recentPlacements[p.id].shift();
    }

    // 3. Calculer le bonus de rattrapage
    catchupBonuses[p.id] = state.recentPlacements[p.id].reduce((total, placement) => {
      return total + (CATCHUP_VALUES[placement] || 0);
    }, 0);
  });

  const rewards = eventConfig.rewards;
  state.participants.forEach(p => {
    const currentPlacement = currentPlacements[p.id] || 'N/A';
    let pointsEarned = rewards.points.base || 0;
    let moneyEarned = rewards.money.base || 0;

    if (p.id === championId) { pointsEarned = rewards.points.champion; moneyEarned = rewards.money.champion; state.seasonScores[p.id].titles += 1; } 
    else if (p.id === finalistId) { pointsEarned = rewards.points.finalist; moneyEarned = rewards.money.finalist; } 
    else if (top4Ids.includes(p.id)) { pointsEarned = rewards.points.top4; moneyEarned = rewards.money.top4; } 
    else if (top8Ids.includes(p.id)) { pointsEarned = rewards.points.top8; moneyEarned = rewards.money.top8; }

    moneyEarned += (catchupBonuses[p.id] || 0);
    state.seasonScores[p.id].points += pointsEarned;

    if (!state.allTimeScores) state.allTimeScores = {};
    if (!state.allTimeScores[p.id]) {
      state.allTimeScores[p.id] = { points: 0, titles: 0, seasonTitles: 0, giantSlayers: 0 };
    }
    state.allTimeScores[p.id].points = (state.allTimeScores[p.id].points || 0) + pointsEarned;
    if (p.id === championId) {
      state.allTimeScores[p.id].titles = (state.allTimeScores[p.id].titles || 0) + 1;
    }

    // Effet Zeus (Worlds Finals MVP) : Si sa carte est jouée pendant le tournoi, gains en gold +20%
    const hasZeus = p.roster?.some(player => player?.id === 'zeus-mvp-2023' || (player?.baseName === 'Zeus' && player?.rarity === 'WANTED'))
      || Object.values(state.activeLineups?.[p.id] || {}).some(cardId => cardId === 'zeus-mvp-2023');

    let zeusBonus = 0;
    if (hasZeus && moneyEarned > 0) {
      zeusBonus = Math.round(moneyEarned * 0.20);
      moneyEarned += zeusBonus;
      if (!state.lastZeusBonuses) state.lastZeusBonuses = {};
      state.lastZeusBonuses[p.id] = { bonus: zeusBonus, total: moneyEarned };
    }

    if (!isBotCheck(p)) {
      state.economy[p.id] += moneyEarned;

      // Evaluation des contrats de sponsoring actifs
      if (state.activeContracts?.[p.id]) {
        const active = state.activeContracts[p.id];
        let success = false;
        const roster = p.roster || [];
        const wantedCount = roster.filter(c => c.rarity === 'WANTED').length;
        const lckCount = roster.filter(c => (c.league || '').toUpperCase() === 'LCK').length;
        const lplCount = roster.filter(c => (c.league || '').toUpperCase() === 'LPL').length;
        const lecCount = roster.filter(c => (c.league || '').toUpperCase() === 'LEC').length;
        const commonCount = roster.filter(c => c.rarity === 'Commune').length;
        const totalPower = roster.reduce((sum, c) => sum + (c.rating || c.overall || 75), 0);
        const avgPower = roster.length > 0 ? totalPower / roster.length : 0;
        const evaluatedPower = (active.targetValue && active.targetValue > 100) ? totalPower : avgPower;

        if (active.type === 'lck_tournament_win' && p.id === championId && lckCount >= 3) success = true;
        else if (active.type === 'lpl_tournament_top2' && ['TOP1', 'TOP2'].includes(currentPlacement) && lplCount >= 2) success = true;
        else if (active.type === 'lec_tournament_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && lecCount >= 2) success = true;
        else if (active.type === 'deezer_flow_lineup' && new Set(roster.map(c => (c.league || '').toUpperCase()).filter(Boolean)).size >= 3) success = true;
        else if (active.type === 'has_epic_lineup' && roster.some(c => ['Épique', 'Légendaire', 'WANTED'].includes(c.rarity))) success = true;
        else if (active.type === 'has_contract_years' && roster.filter(c => c.contract === 'LIFETIME' || (typeof c.contract === 'number' && c.contract >= (active.targetValue || 2))).length >= (active.targetCount || 3)) success = true;
        else if (active.type === 'tournament_top8' && ['TOP1', 'TOP2', 'TOP4', 'TOP8'].includes(currentPlacement)) success = true;
        else if (active.type === 'team_power_no_common_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && evaluatedPower >= (active.targetValue || 400) && commonCount === 0) success = true;
        else if (active.type === 'wanted_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && wantedCount >= 1) success = true;
        else if (active.type === 'team_power_no_common' && evaluatedPower >= (active.targetValue || 400) && commonCount === 0) success = true;
        else if (active.type === 'wanted_top2' && ['TOP1', 'TOP2'].includes(currentPlacement) && wantedCount >= 1) success = true;
        else if (active.type === 'wanted_tournament_win' && p.id === championId && wantedCount >= 1) success = true;
        else if (active.type === 'team_power_reach' && evaluatedPower >= (active.targetValue || 355)) success = true;
        else if (active.type === 'tournament_top2' && ['TOP1', 'TOP2'].includes(currentPlacement)) success = true;
        else if (active.type === 'tournament_win' && p.id === championId) success = true;
        else if (active.type === 'common_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && commonCount >= 2) success = true;
        else if (active.type === 'economy_top2' && ['TOP1', 'TOP2'].includes(currentPlacement) && (state.economy[p.id] || 0) >= (active.targetValue || 1500)) success = true;
        else if (active.type === 'multi_team_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && new Set(roster.map(c => c.team)).size >= 5) success = true;
        else if (active.type === 'long_contracts_top4' && ['TOP1', 'TOP2', 'TOP4'].includes(currentPlacement) && roster.length >= 5 && roster.every(c => c.contract === 'LIFETIME' || (typeof c.contract === 'number' && c.contract >= 3))) success = true;
        else if (active.type === 'album_insert_legendary') {
          const album = state.collectionAlbum?.[p.id] || {};
          const legCountInAlbum = Object.keys(album).filter(id => {
            const c = getCardById(id);
            return c && ['Légendaire', 'WANTED'].includes(c.rarity);
          }).length;
          if (legCountInAlbum >= (active.targetCount || 2)) success = true;
        }
        else if (active.type === 'album_insert_epic') {
          const album = state.collectionAlbum?.[p.id] || {};
          const epicCountInAlbum = Object.keys(album).filter(id => {
            const c = getCardById(id);
            return c && ['Épique', 'Légendaire', 'WANTED'].includes(c.rarity);
          }).length;
          if (epicCountInAlbum >= (active.targetCount || 2)) success = true;
        }

        if (success) {
          state.economy[p.id] += (active.reward?.credits || 0);
          if (active.reward?.bonusPack) {
            if (!state.bonusPacks) state.bonusPacks = {};
            if (!state.bonusPacks[p.id]) state.bonusPacks[p.id] = {};
            state.bonusPacks[p.id][active.reward.bonusPack] = (state.bonusPacks[p.id][active.reward.bonusPack] || 0) + 1;
          } else if (active.reward?.hasSkinPack) {
            if (!state.bonusPacks) state.bonusPacks = {};
            if (!state.bonusPacks[p.id]) state.bonusPacks[p.id] = {};
            state.bonusPacks[p.id]['skin_pack'] = (state.bonusPacks[p.id]['skin_pack'] || 0) + 1;
          } else if (active.reward?.skinId) {
            grantSkin(state, p.id, active.reward.skinId);
          }
          if (!state.completedContracts) state.completedContracts = {};
          if (!state.completedContracts[p.id]) state.completedContracts[p.id] = [];
          state.completedContracts[p.id].push(active.id);
          delete state.activeContracts[p.id];
          getOrRefreshSponsorOfferings(state, p.id, true);
        } else {
          active.remainingEvents = (active.remainingEvents || 1) - 1;
          if (active.remainingEvents <= 0) {
            const penalty = active.malus || 400;
            state.economy[p.id] = Math.max(0, state.economy[p.id] - penalty);
            delete state.activeContracts[p.id];
            getOrRefreshSponsorOfferings(state, p.id, true);
          }
        }
      } else {
        getOrRefreshSponsorOfferings(state, p.id);
      }
    } else {
      if (!state.cardCollections) state.cardCollections = {};
      if (!state.cardCollections[p.id]) state.cardCollections[p.id] = {};
      const botCollection = state.cardCollections[p.id];

      // S'assurer que le roster actuel est bien reflété dans la collection du bot
      if (Array.isArray(p.roster)) {
        p.roster.forEach((pro) => {
          if (!pro?.id) return;
          if (pro.id.toLowerCase().includes('caliste') && pro.rarity === 'WANTED') {
            if (!state.cardStats) state.cardStats = {};
            if (!state.cardStats[p.id]) state.cardStats[p.id] = {};
            state.cardStats[p.id][pro.id] = (state.cardStats[p.id][pro.id] || 0) + 1;
          }
          const existing = botCollection[pro.id];
          if (existing === undefined) {
            botCollection[pro.id] = pro.contract ?? 3;
          }
        });

        // Décrémenter d'1 an les contrats des 5 titulaires actifs (comme les joueurs humains)
        p.roster.forEach((pro) => {
          if (!pro?.id) return;
          const currentContract = botCollection[pro.id];
          if (currentContract !== 'LIFETIME' && typeof currentContract === 'number') {
            const next = currentContract - 1;
            if (next <= 0) delete botCollection[pro.id];
            else botCollection[pro.id] = next;
          }
        });
      }

      // Accumuler les vrais dollars gagnés et acheter des packs avec affinité club
      state.economy[p.id] = (state.economy[p.id] || 0) + moneyEarned;
      while (state.economy[p.id] >= 100) {
        if (state.economy[p.id] >= 350 && Math.random() < 0.4) {
          state.economy[p.id] -= 250;
          addCardsToBotCollection(botCollection, openBotPack('elite', p.tag), { lifetimeChance: 0.02 });
        } else {
          state.economy[p.id] -= 100;
          addCardsToBotCollection(botCollection, openBotPack('standard', p.tag), { lifetimeChance: 0.01 });
        }
      }

      p.roster = selectOptimalBotRoster(botCollection, p.tag);
      if (!state.activeLineups[p.id]) state.activeLineups[p.id] = {};
      p.roster.forEach((c) => {
        if (c && c.role && c.id) {
          if (c.id.toLowerCase().includes('caliste') && c.rarity === 'WANTED') {
            const played = state.cardStats?.[p.id]?.[c.id] || 0;
            c.rating += played;
          }
          state.activeLineups[p.id][c.role] = c.id;
        }
      });
      equipRarestSkin(state, p.id);
    }
  });
}

export function awardEndOfYearRankingRewards(gameState = state) {
  if (!Array.isArray(gameState.participants) || gameState.participants.length === 0) return null;

  const standings = calculateFullRankings(
    gameState.participants,
    gameState.seasonScores,
    gameState.recentPlacements,
    gameState
  );
  if (standings.length === 0) return null;

  const seasonChampion = standings[0];
  const runnerUp = standings[1] || null;
  const thirdPlace = standings[2] || null;
  const completedYear = gameState.year || 1;

  if (!gameState.allTimeScores) gameState.allTimeScores = {};
  if (!gameState.seasonHistory) gameState.seasonHistory = [];
  if (!gameState.bonusPacks) gameState.bonusPacks = {};
  if (!gameState.lastRankingRewards) gameState.lastRankingRewards = {};

  const champId = seasonChampion.team.id;
  if (!gameState.allTimeScores[champId]) {
    gameState.allTimeScores[champId] = { points: 0, titles: 0, seasonTitles: 0, giantSlayers: 0 };
  }
  gameState.allTimeScores[champId].seasonTitles =
    (gameState.allTimeScores[champId].seasonTitles || 0) + 1;

  const seasonRecord = {
    year: completedYear,
    championId: champId,
    championName: seasonChampion.team.name,
    championTag: seasonChampion.team.tag || '',
    championLogo: seasonChampion.team.logo || '',
    points: seasonChampion.points,
    runnerUpName: runnerUp?.team?.name || null,
    thirdPlaceName: thirdPlace?.team?.name || null,
  };
  gameState.seasonHistory.push(seasonRecord);

  standings.forEach((entry) => {
    const team = entry.team;
    const reward = getSeasonRankReward(entry.championshipRank);

    if (!isBotCheck(team)) {
      if (reward.bonusPacks) {
        if (!gameState.bonusPacks[team.id]) gameState.bonusPacks[team.id] = {};
        for (const [packKey, qty] of Object.entries(reward.bonusPacks)) {
          gameState.bonusPacks[team.id][packKey] =
            (gameState.bonusPacks[team.id][packKey] || 0) + qty;
        }
      }
      if (reward.bonusPacks || entry.championshipRank <= 3) {
        gameState.lastRankingRewards[team.id] = {
          year: completedYear,
          rank: entry.championshipRank,
          points: entry.points,
          tierTitle: reward.title,
          rewardLabel: reward.rewardLabel || `Rang #${entry.championshipRank}`,
          championName: seasonChampion.team.name,
        };
      }
    } else {
      // Si un bot est #1 de la saison : il débloque un skin. S'il est en repêchage (#13-16) : 1 pack standard gratuit.
      if (entry.championshipRank === 1) {
        openSkinPack(gameState, team.id);
        equipRarestSkin(gameState, team.id);
      } else if (entry.championshipRank >= 13) {
        if (!gameState.cardCollections[team.id]) gameState.cardCollections[team.id] = {};
        addCardsToBotCollection(gameState.cardCollections[team.id], openBotPack('standard', team.tag));
        team.roster = selectOptimalBotRoster(gameState.cardCollections[team.id], team.tag);
      }
    }
  });

  // Réinitialiser le classement annuel pour la nouvelle saison
  gameState.seasonScores = {};
  gameState.participants.forEach((p) => {
    gameState.seasonScores[p.id] = { points: 0, titles: 0 };
  });

  return seasonRecord;
}