import { getCardByIdFromPool, getCardTeamTags } from './cardPlayers.js';

// Équipes historiques considérées comme la même organisation
export const TEAM_ALIASES = {
  SKT: 'T1',
  DWG: 'DK',
  'DK.C': 'DK',
  KCB: 'KC',
  GENG: 'GEN',
  FRX: 'FOX',
  MDK: 'MKOI',
  '100': '100T',
  SHR: 'RYL',
  LOUD: 'LLL',
  TW: 'TSW',
};

export const SYNERGY_TIERS = {
  team: [{ at: 2, bonus: 0.5 }, { at: 3, bonus: 1 }, { at: 4, bonus: 2 }, { at: 5, bonus: 3 }],
  league: [{ at: 3, bonus: 0.5 }, { at: 4, bonus: 1 }, { at: 5, bonus: 2 }],
};

// Synergie d'équipe améliorée exclusivement pour les IA lorsqu'elles alignent des joueurs de leur propre franchise
export const BOT_HOME_SYNERGY_TIERS = [
  { at: 2, bonus: 1 },
  { at: 3, bonus: 2 },
  { at: 4, bonus: 3 },
  { at: 5, bonus: 4.5 },
];

export function normalizeTeamTag(tag) {
  if (!tag) return '';
  const upper = String(tag).trim().toUpperCase();
  return TEAM_ALIASES[upper] || upper;
}

export function doesCardMatchTeam(card, teamTag) {
  const target = normalizeTeamTag(teamTag);
  if (!card || !target) return false;
  const tags = getCardTeamTags(card).map(normalizeTeamTag).filter(Boolean);
  return tags.includes(target);
}

export function isNativeAiTeam(team) {
  if (!team) return false;
  return Boolean(String(team.id || '').startsWith('bot-') || team.isPermanentBot);
}

function bestGroup(values, tiers) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);

  let key = null;
  let count = 0;
  for (const [k, c] of counts) {
    if (c > count) {
      key = k;
      count = c;
    }
  }
  if (count < 2) {
    key = null;
    count = 0;
  }

  const reached = [...tiers].reverse().find(t => count >= t.at);
  const next = tiers.find(t => count < t.at) || null;
  return { key, count, bonus: reached ? reached.bonus : 0, next };
}

/** ids : liste d'ids de cartes (lineup partielle acceptée). */
export function computeSynergy(ids = [], { botClubTag = null } = {}) {
  const cards = ids.map(id => getCardByIdFromPool(id)).filter(Boolean);

  const teamCounts = new Map();
  for (const card of cards) {
    const rawTags = getCardTeamTags(card);
    const resolvedTags = new Set(rawTags.map(normalizeTeamTag).filter(Boolean));
    for (const tag of resolvedTags) {
      teamCounts.set(tag, (teamCounts.get(tag) || 0) + 1);
    }
  }

  let bestTeamKey = null;
  let bestTeamCount = 0;
  for (const [tag, count] of teamCounts) {
    if (count > bestTeamCount) {
      bestTeamKey = tag;
      bestTeamCount = count;
    }
  }
  if (bestTeamCount < 2) {
    bestTeamKey = null;
    bestTeamCount = 0;
  }

  const normalizedBotTag = normalizeTeamTag(botClubTag);
  const useBotHomeTiers = Boolean(normalizedBotTag && bestTeamKey && bestTeamKey === normalizedBotTag);
  const activeTeamTiers = useBotHomeTiers ? BOT_HOME_SYNERGY_TIERS : SYNERGY_TIERS.team;

  const reached = [...activeTeamTiers].reverse().find(t => bestTeamCount >= t.at);
  const next = activeTeamTiers.find(t => bestTeamCount < t.at) || null;
  const team = {
    key: bestTeamKey,
    count: bestTeamCount,
    bonus: reached ? reached.bonus : 0,
    next,
    isHomeClubBoosted: useBotHomeTiers,
  };

  const leagues = cards.map(c => c.league).filter(Boolean);
  const league = bestGroup(leagues, SYNERGY_TIERS.league);
  return { team, league, bonus: team.bonus + league.bonus };
}

/** roster : tableau d'objets { id, ... } (équipe en match). */
export const getSynergy = (roster = [], teamObj = null) =>
  computeSynergy(
    roster.map(p => p?.id).filter(Boolean),
    { botClubTag: isNativeAiTeam(teamObj) ? teamObj.tag : null }
  );
