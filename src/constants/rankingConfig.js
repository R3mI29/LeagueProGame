import { getCardByIdFromPool } from './cardPlayers.js';
import { ORDERED_ROLES } from './roles.js';

export const PLACEMENT_CONFIG = {
  TOP1: { points: 100, label: '1er', short: 'TOP 1', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.14)', border: 'rgba(251, 191, 36, 0.35)' },
  TOP2: { points: 75, label: 'Finaliste', short: 'TOP 2', color: '#E2E8F0', bg: 'rgba(226, 232, 240, 0.12)', border: 'rgba(226, 232, 240, 0.3)' },
  TOP4: { points: 50, label: 'Top 4', short: 'TOP 4', color: '#FB923C', bg: 'rgba(251, 146, 60, 0.12)', border: 'rgba(251, 146, 60, 0.3)' },
  TOP8: { points: 30, label: 'Top 8', short: 'TOP 8', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.3)' },
  'N/A': { points: 10, label: 'Éliminé', short: 'ÉLIM', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.1)', border: 'rgba(148, 163, 184, 0.2)' },
};

const RECENCY_WEIGHTS = [1.0, 0.6, 0.35, 0.2];

/**
 * Enjeux de Fin de Saison — Zéro snowball de puissance pour les premiers :
 * - #1 : Titre officiel de Champion de Saison + 1 Pack Skin (cosmétique pur & prestige)
 * - #2–#3 : Podium d'honneur
 * - #13–#16 : Draft de Repêchage (1 Pack Standard pour relancer les derniers)
 */
export const SEASON_RANK_TIERS = [
  {
    id: 'champion',
    minRank: 1,
    maxRank: 1,
    title: 'Champion de Saison',
    credits: 0,
    bonusPacks: { skin_pack: 1 },
    rewardLabel: 'Titre Annuel + 1 Pack Skin',
    color: '#FBBF24',
  },
  {
    id: 'podium',
    minRank: 2,
    maxRank: 3,
    title: 'Podium Annuel',
    credits: 0,
    bonusPacks: null,
    rewardLabel: 'Podium Officiel',
    color: '#E2E8F0',
  },
  {
    id: 'mid',
    minRank: 4,
    maxRank: 12,
    title: 'Circuit Majeur',
    credits: 0,
    bonusPacks: null,
    rewardLabel: '',
    color: '#94A3B8',
  },
  {
    id: 'repechage',
    minRank: 13,
    maxRank: 16,
    title: 'Repêchage',
    credits: 0,
    bonusPacks: { standard: 1 },
    rewardLabel: 'Repêchage : 1 Pack Standard',
    color: '#38BDF8',
  },
];

export function getSeasonRankReward(rank) {
  return (
    SEASON_RANK_TIERS.find((t) => rank >= t.minRank && rank <= t.maxRank) ||
    SEASON_RANK_TIERS[2]
  );
}

export function getPlayerDynastyStats(state = {}, playerId) {
  const allTime = state?.allTimeScores?.[playerId];
  const currentSeason = state?.seasonScores?.[playerId];
  return {
    points: allTime?.points ?? currentSeason?.points ?? 0,
    titles: allTime?.titles ?? currentSeason?.titles ?? 0,
    seasonTitles: allTime?.seasonTitles ?? 0,
    giantSlayers: allTime?.giantSlayers ?? 0,
  };
}

export function getTeamRosterCards(team, state = {}) {
  if (!team) return [];

  const lineup = state.activeLineups?.[team.id];
  if (lineup) {
    const cards = ORDERED_ROLES.map((role) => {
      const cardId = lineup[role];
      return cardId ? getCardByIdFromPool(cardId) : null;
    }).filter(Boolean);
    if (cards.length > 0) return cards;
  }

  if (Array.isArray(team.roster) && team.roster.length > 0) {
    return team.roster
      .map((entry) => (typeof entry === 'string' ? getCardByIdFromPool(entry) : entry))
      .filter(Boolean);
  }

  return [];
}

export function calculateTeamRosterPower(team, state = {}) {
  if (Array.isArray(team?.roster) && team.roster.length > 0) {
    const sum = team.roster.reduce((acc, c) => acc + (c?.rating || c?.overall || 75), 0);
    return Math.round((sum / team.roster.length) * 10) / 10;
  }
  const cards = getTeamRosterCards(team, state);
  if (cards.length === 0) return 75;
  const sum = cards.reduce((acc, c) => acc + (c.rating || c.overall || 75), 0);
  return Math.round((sum / cards.length) * 10) / 10;
}

export function calculatePowerRankingScore(teamId, recentPlacements = {}, participants = [], state = {}) {
  const history = recentPlacements?.[teamId] || [];
  const team = participants.find((p) => p.id === teamId);
  const rosterPower = team ? calculateTeamRosterPower(team, state) : 75;

  if (!Array.isArray(history) || history.length === 0) {
    return Math.min(99, Math.max(10, Math.round(rosterPower)));
  }

  const reversedHistory = [...history].reverse().slice(0, 4);
  let totalWeightedScore = 0;
  let totalWeights = 0;

  reversedHistory.forEach((placement, idx) => {
    const weight = RECENCY_WEIGHTS[idx] || 0.1;
    const value = PLACEMENT_CONFIG[placement]?.points ?? 10;
    totalWeightedScore += value * weight;
    totalWeights += weight;
  });

  const placementScore = totalWeights > 0 ? totalWeightedScore / totalWeights : 50;
  const finalScore = Math.round(placementScore * 0.8 + rosterPower * 0.2);
  return Math.min(99, Math.max(10, finalScore));
}

export function getSeedingPot(rank) {
  if (rank <= 4) {
    return {
      pot: 1,
      label: 'Chapeau 1',
      matchupLabel: 'Tirage protégé vs Chapeau 4',
      bountyOnHead: rank === 1 ? 75 : 0,
      color: '#FBBF24',
      bg: 'rgba(251,191,36,0.12)',
    };
  }
  if (rank <= 8) {
    return {
      pot: 2,
      label: 'Chapeau 2',
      matchupLabel: 'Affronte le Chapeau 3',
      bountyOnHead: 0,
      color: '#38BDF8',
      bg: 'rgba(56,189,248,0.12)',
    };
  }
  if (rank <= 12) {
    return {
      pot: 3,
      label: 'Chapeau 3',
      matchupLabel: 'Affronte le Chapeau 2',
      bountyOnHead: 0,
      color: '#A855F7',
      bg: 'rgba(168,85,247,0.12)',
    };
  }
  return {
    pot: 4,
    label: 'Chapeau 4',
    matchupLabel: 'Affronte le Chapeau 1',
    bountyOnHead: 0,
    color: '#94A3B8',
    bg: 'rgba(148,163,184,0.12)',
  };
}

/**
 * Prime anti-snowball mesurée : uniquement +75 $ lorsqu'un outsider (hors Chapeau 1) fait tomber le #1 du Power Ranking.
 */
export function getGiantSlayerBounty(winnerPowerRank, loserPowerRank) {
  if (!winnerPowerRank || !loserPowerRank) return 0;
  if (winnerPowerRank <= 4 || loserPowerRank !== 1) return 0;
  return 75;
}

export function calculateFullRankings(participants = [], seasonScores = {}, recentPlacements = {}, state = {}) {
  if (!Array.isArray(participants) || participants.length === 0) return [];

  const rawList = participants.map((team) => {
    const scoreData = seasonScores?.[team.id] || { points: 0, titles: 0 };
    const prScore = calculatePowerRankingScore(team.id, recentPlacements, participants, state);
    const rosterCards = getTeamRosterCards(team, state);
    const rosterPower = calculateTeamRosterPower(team, state);
    const placements = recentPlacements?.[team.id] || [];
    const dynasty = getPlayerDynastyStats(state, team.id);

    return {
      team,
      points: scoreData.points || 0,
      titles: scoreData.titles || 0,
      prScore,
      rosterCards,
      rosterPower,
      placements,
      dynasty,
    };
  });

  const sortedByPoints = [...rawList].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.titles !== a.titles) return b.titles - a.titles;
    if (b.prScore !== a.prScore) return b.prScore - a.prScore;
    return a.team.name.localeCompare(b.team.name);
  });

  const sortedByPR = [...rawList].sort((a, b) => {
    if (b.prScore !== a.prScore) return b.prScore - a.prScore;
    if (b.points !== a.points) return b.points - a.points;
    if (b.rosterPower !== a.rosterPower) return b.rosterPower - a.rosterPower;
    return a.team.name.localeCompare(b.team.name);
  });

  const prRanksMap = {};
  sortedByPR.forEach((item, index) => {
    prRanksMap[item.team.id] = index + 1;
  });

  return sortedByPoints.map((item, index) => {
    const championshipRank = index + 1;
    const powerRank = prRanksMap[item.team.id] || championshipRank;
    const trend = championshipRank - powerRank;
    const seasonReward = getSeasonRankReward(championshipRank);
    const seeding = getSeedingPot(powerRank);

    return {
      ...item,
      championshipRank,
      powerRank,
      trend,
      seasonReward,
      seeding,
    };
  });
}
