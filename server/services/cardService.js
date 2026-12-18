import { CARD_POOL, getCardByIdFromPool, getCardTeamTags } from '../../src/constants/cardPlayers.js';
import { ORDERED_ROLES } from '../../src/constants/roles.js';
import { PACK_TYPES } from '../../src/constants/packConfig.js';
import { doesCardMatchTeam } from '../../src/constants/synergy.js';

export { PACK_TYPES };
export const PACK_SIZE = 5;

// Paramètres exclusifs aux IA (n'affectent jamais les joueurs humains)
export const BOT_TEAM_DROP_AFFINITY = 0.40;
export const BOT_HOME_CARD_BONUS = 2;
export const BOT_HOME_SELECTION_PREFERENCE = 4;

function weightedRarity(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (const [rarity, weight] of Object.entries(weights)) {
    if (roll < weight) return rarity;
    roll -= weight;
  }
  return Object.keys(weights)[0];
}

function pickWeightedFromPool(pool) {
  if (!pool || pool.length === 0) return null;
  const getCardWeight = (c) => (c.isFullArt || c.rarity === 'Légende de club') ? 1 : 7;
  const totalWeight = pool.reduce((sum, c) => sum + getCardWeight(c), 0);
  let roll = Math.random() * totalWeight;

  for (const card of pool) {
    const weight = getCardWeight(card);
    if (roll < weight) return card;
    roll -= weight;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function drawCardOfRarity(rarity, filterFn = null, preferredTeamTag = null) {
  const isMatchRarity = (c) => c.rarity === rarity || (rarity === 'Légendaire' && c.rarity === 'Légende de club');
  let pool = CARD_POOL.filter(isMatchRarity);
  if (filterFn) {
    const filteredPool = pool.filter(filterFn);
    if (filteredPool.length > 0) {
      pool = filteredPool;
    }
  }
  if (pool.length === 0) {
    pool = CARD_POOL.filter(isMatchRarity);
  }
  if (pool.length === 0) return null;

  // Affinité d'équipe réservée aux tirages IA uniquement
  if (preferredTeamTag) {
    const teamMatches = pool.filter((c) => doesCardMatchTeam(c, preferredTeamTag));
    if (teamMatches.length > 0 && Math.random() < BOT_TEAM_DROP_AFFINITY) {
      return pickWeightedFromPool(teamMatches);
    }
  }

  return pickWeightedFromPool(pool);
}

// --- TIRAGES HUMAINS (100% standards, aucun biais d'équipe) ---
export function openPack(packTypeId = 'standard') {
  const packConfig = PACK_TYPES[packTypeId] || PACK_TYPES.standard;
  const cards = [];
  const filterFn = packConfig.filter || null;

  for (let i = 0; i < packConfig.size; i++) {
    let rarity = weightedRarity(packConfig.weights);

    if (packTypeId === 'standard' && i === packConfig.size - 1 && cards.length > 0 && cards.every(c => c.rarity === 'Commune')) {
      while (rarity === 'Commune') rarity = weightedRarity(packConfig.weights);
    }

    const card = drawCardOfRarity(rarity, filterFn, null);
    if (card) cards.push(card);
  }
  return cards;
}

export function openStarterPack() {
  const pack = [];
  for (const role of ORDERED_ROLES) {
    const pool = CARD_POOL.filter(c => c.role === role && c.rarity === 'Commune');
    const safePool = pool.length > 0 ? pool : CARD_POOL.filter(c => c.role === role);
    pack.push(safePool[Math.floor(Math.random() * safePool.length)]);
  }
  const allCommons = CARD_POOL.filter(c => c.rarity === 'Commune');
  const safeAllCommons = allCommons.length > 0 ? allCommons : CARD_POOL;
  pack.push(safeAllCommons[Math.floor(Math.random() * safeAllCommons.length)]);
  return pack;
}

// --- TIRAGES EXCLUSIFS AUX IA (avec affinité pour leur propre franchise) ---
export function openBotStarterPack(botTeamTag = null) {
  const pack = [];
  for (const role of ORDERED_ROLES) {
    const roleCommons = CARD_POOL.filter(c => c.role === role && c.rarity === 'Commune');
    const safePool = roleCommons.length > 0 ? roleCommons : CARD_POOL.filter(c => c.role === role);
    const teamMatches = botTeamTag ? safePool.filter(c => doesCardMatchTeam(c, botTeamTag)) : [];
    const targetPool = (teamMatches.length > 0 && Math.random() < BOT_TEAM_DROP_AFFINITY) ? teamMatches : safePool;
    pack.push(targetPool[Math.floor(Math.random() * targetPool.length)]);
  }
  const allCommons = CARD_POOL.filter(c => c.rarity === 'Commune');
  const safeAllCommons = allCommons.length > 0 ? allCommons : CARD_POOL;
  const extraTeamMatches = botTeamTag ? safeAllCommons.filter(c => doesCardMatchTeam(c, botTeamTag)) : [];
  const extraPool = (extraTeamMatches.length > 0 && Math.random() < BOT_TEAM_DROP_AFFINITY) ? extraTeamMatches : safeAllCommons;
  pack.push(extraPool[Math.floor(Math.random() * extraPool.length)]);
  return pack;
}

export function openBotPack(packTypeId = 'standard', botTeamTag = null) {
  const packConfig = PACK_TYPES[packTypeId] || PACK_TYPES.standard;
  const cards = [];
  const filterFn = packConfig.filter || null;

  for (let i = 0; i < packConfig.size; i++) {
    let rarity = weightedRarity(packConfig.weights);

    if (packTypeId === 'standard' && i === packConfig.size - 1 && cards.length > 0 && cards.every(c => c.rarity === 'Commune')) {
      while (rarity === 'Commune') rarity = weightedRarity(packConfig.weights);
    }

    const card = drawCardOfRarity(rarity, filterFn, botTeamTag);
    if (card) cards.push(card);
  }
  return cards;
}

export function ownedCardsByRole(collection, role) {
  if (!collection) return [];
  return CARD_POOL.filter(c => c.role === role && (collection[c.id] || 0) > 0);
}

export function getCardById(id) {
  return getCardByIdFromPool(id);
}

export function cardToRosterEntry(card) {
  if (!card) return null;
  return {
    id: card.id,
    name: card.variant || card.baseName || card.name,
    baseName: card.baseName,
    role: card.role,
    league: card.league,
    teamTag: card.teamTag,
    teamTags: card.teamTags || getCardTeamTags(card),
    rating: card.rating || card.overall || 80,
    rarity: card.rarity,
    isFullArt: Boolean(card.isFullArt),
  };
}

export function cardToBotRosterEntry(card, botTeamTag = null, contract = 3) {
  const entry = cardToRosterEntry(card);
  if (!entry) return null;
  const isHomePlayer = Boolean(botTeamTag && doesCardMatchTeam(card, botTeamTag));
  if (isHomePlayer) {
    entry.rating += BOT_HOME_CARD_BONUS;
    entry.isHomeClubPlayer = true;
  }
  entry.contract = contract;
  return entry;
}

/**
 * Score de décision IA :
 * - Un joueur du club de l'IA bénéficie de son +2 réel ET d'une préférence de fidélité (+4),
 *   soit +6 pts d'avance à note brute équivalente (ex: l'IA garde une Commune/Rare de son club face à une carte lambda légèrement meilleure).
 * - En revanche, si l'IA drop une grosse carte (Épique forte, Légendaire, WANTED : +8 à +25 pts au-dessus d'une Commune),
 *   la star passe logiquement titulaire !
 */
export function evaluateBotCardPriority(card, botTeamTag = null) {
  if (!card) return -1;
  const baseRating = Number(card.rating || card.overall || 75);
  const homeBonus = (botTeamTag && doesCardMatchTeam(card, botTeamTag))
    ? (BOT_HOME_CARD_BONUS + BOT_HOME_SELECTION_PREFERENCE)
    : 0;
  return baseRating + homeBonus;
}

export function selectOptimalBotRoster(collection = {}, botTeamTag = null) {
  const roster = [];

  for (const role of ORDERED_ROLES) {
    let bestCard = null;
    let bestScore = -1;
    let bestContract = 'LIFETIME';

    for (const [cardId, contract] of Object.entries(collection)) {
      if (contract !== 'LIFETIME' && (!contract || contract <= 0)) continue;
      const card = getCardById(cardId);
      if (!card || card.role !== role) continue;

      const score = evaluateBotCardPriority(card, botTeamTag);
      if (score > bestScore) {
        bestScore = score;
        bestCard = card;
        bestContract = contract;
      }
    }

    if (!bestCard) {
      const fallbackPool = CARD_POOL.filter(c => c.role === role && c.rarity === 'Commune');
      const safePool = fallbackPool.length > 0 ? fallbackPool : CARD_POOL.filter(c => c.role === role);
      bestCard = safePool[Math.floor(Math.random() * safePool.length)];
      bestContract = 'LIFETIME';
      collection[bestCard.id] = 'LIFETIME';
    }

    roster.push(cardToBotRosterEntry(bestCard, botTeamTag, bestContract));
  }

  return roster;
}

export function addCardsToBotCollection(collection, cards, { isStarter = false, lifetimeChance = 0.01 } = {}) {
  for (const card of cards) {
    if (!card?.id) continue;
    const current = collection[card.id];
    if (isStarter || current === 'LIFETIME') {
      collection[card.id] = 'LIFETIME';
    } else {
      const added = Math.random() < lifetimeChance ? 'LIFETIME' : (Math.floor(Math.random() * 9) + 1);
      collection[card.id] = added === 'LIFETIME' ? 'LIFETIME' : (Number(current || 0) + added);
    }
  }
}

export function generateBotRosterFromCards(botTeamTag = null) {
  const tempCollection = {};
  addCardsToBotCollection(tempCollection, openBotStarterPack(botTeamTag), { isStarter: true });
  return selectOptimalBotRoster(tempCollection, botTeamTag);
}

export function upgradeBotRoster(currentRoster, packsWon, botTeamTag = null) {
  const newRoster = [...currentRoster];

  for (let i = 0; i < packsWon; i++) {
    const pack = openBotPack('standard', botTeamTag);

    for (const card of pack) {
      const roleIndex = newRoster.findIndex(p => p.role === card.role);
      if (roleIndex !== -1) {
        const currentEntry = newRoster[roleIndex];
        const currentBaseCard = getCardById(currentEntry?.id) || currentEntry;
        const newScore = evaluateBotCardPriority(card, botTeamTag);
        const oldScore = evaluateBotCardPriority(currentBaseCard, botTeamTag);

        if (newScore > oldScore) {
          const contract = card.rarity === 'Légendaire' || card.rarity === 'WANTED' ? 'LIFETIME' : 4;
          newRoster[roleIndex] = cardToBotRosterEntry(card, botTeamTag, contract);
        }
      }
    }
  }
  return newRoster;
}
