// server/config/constants.js
import { TEAMS_DB } from '../../src/constants/teams.js';
import { RARITY_ORDER } from '../../src/constants/cardPlayers.js';

export { TEAMS_DB, RARITY_ORDER };

export const GAMES_TO_WIN = 3;

export const SIMULATION_DELAYS = {
  INIT_BOT: 350,
  INIT_HUMAN: 1200,
  EVENT_BOT: 50,
  EVENT_HUMAN: 4500,
  EVENT_NO_ACTION: 1500,
  RESULT_BOT: 100,
  RESULT_HUMAN_ACTION: 4000,
  RESULT_HUMAN_QUIET: 2000,
  GAP_BOT: 100,
  GAP_HUMAN: 2500
};

// Prix de revente des cartes par rareté
export const SELL_PRICES = {
  'Commune': 5,
  'Rare': 15,
  'Épique': 100,
  'Légendaire': 500,
  'WANTED': 1400,
};

/**
 * Compare deux cartes pour l'ouverture d'un pack :
 * 1. Les raretés les plus faibles d'abord, les plus rares en dernier
 * 2. À rareté égale, les notes (rating/overall) les plus faibles d'abord, les meilleures en dernier
 */
export function compareCardsForPack(a, b) {
  const rarityA = RARITY_ORDER[a?.rarity] ?? 0;
  const rarityB = RARITY_ORDER[b?.rarity] ?? 0;
  if (rarityA !== rarityB) {
    return rarityA - rarityB;
  }
  const ratingA = Number(a?.overall || a?.rating || 0);
  const ratingB = Number(b?.overall || b?.rating || 0);
  return ratingA - ratingB;
}
