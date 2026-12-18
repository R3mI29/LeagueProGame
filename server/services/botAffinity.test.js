import assert from 'node:assert/strict';
import test from 'node:test';

import { CARD_POOL } from '../../src/constants/cardPlayers.js';
import { getSynergy, doesCardMatchTeam } from '../../src/constants/synergy.js';
import { resetGameState, state } from '../state/gameState.js';
import {
  BOT_HOME_CARD_BONUS,
  cardToBotRosterEntry,
  cardToRosterEntry,
  evaluateBotCardPriority,
  openBotStarterPack,
} from './cardService.js';
import { initializeSeasonBots } from './tournamentService.js';

function findClubWithCards(minCount) {
  const counts = new Map();
  for (const card of CARD_POOL) {
    if (card.rarity !== 'Commune' || !card.teamTag) continue;
    counts.set(card.teamTag, (counts.get(card.teamTag) || 0) + 1);
  }
  for (const [tag, count] of counts) {
    if (count >= minCount) return tag;
  }
  return null;
}

test('initializeSeasonBots gives every AI a starter pack and a full lineup', () => {
  resetGameState();
  state.participants = [{ id: 'human-1', name: 'Human', tag: 'HUM', roster: [], isBot: false }];
  initializeSeasonBots(state);

  const bots = state.participants.filter((p) => p.id.startsWith('bot-'));
  assert.equal(bots.length, 15);
  for (const bot of bots) {
    assert.equal(state.starterPackClaimed[bot.id], true);
    assert.ok(Object.keys(state.cardCollections[bot.id]).length >= 5);
    assert.equal(bot.roster.length, 5);
  }
});

test('openBotStarterPack returns 6 common cards', () => {
  const pack = openBotStarterPack('KC');
  assert.equal(pack.length, 6);
  assert.ok(pack.every((c) => c.rarity === 'Commune'));
});

test('home-club cards get a rating bonus only through the AI roster entry', () => {
  const tag = findClubWithCards(2);
  assert.ok(tag, 'a club with several commons exists');
  const card = CARD_POOL.find((c) => c.teamTag === tag && c.rarity === 'Commune');

  const human = cardToRosterEntry(card);
  const bot = cardToBotRosterEntry(card, tag);
  assert.equal(bot.rating, human.rating + BOT_HOME_CARD_BONUS);

  const foreign = cardToBotRosterEntry(card, 'ZZZ');
  assert.equal(foreign.rating, human.rating);
});

test('AI team synergy is boosted for home club only, never for humans', () => {
  const tag = findClubWithCards(3);
  assert.ok(tag, 'a club with at least 3 commons exists');
  const roster = CARD_POOL.filter((c) => c.teamTag === tag && c.rarity === 'Commune')
    .slice(0, 3)
    .map((c) => ({ id: c.id }));

  const botSynergy = getSynergy(roster, { id: 'bot-1', tag });
  const humanSynergy = getSynergy(roster, { id: 'human-1', tag });
  const otherBot = getSynergy(roster, { id: 'bot-2', tag: 'ZZZ' });

  assert.ok(botSynergy.team.bonus > humanSynergy.team.bonus);
  assert.equal(otherBot.team.bonus, humanSynergy.team.bonus);
});

test('AI keeps a close club card but equips a much stronger star', () => {
  const tag = findClubWithCards(1);
  const clubCard = CARD_POOL.find((c) => c.teamTag === tag && c.rarity === 'Commune');
  assert.ok(doesCardMatchTeam(clubCard, tag));
  const clubRating = clubCard.rating || clubCard.overall;

  const slightlyBetter = { id: 'x1', rating: clubRating + 3, teamTag: 'ZZZ' };
  const muchBetter = { id: 'x2', rating: clubRating + 15, teamTag: 'ZZZ' };

  assert.ok(evaluateBotCardPriority(clubCard, tag) > evaluateBotCardPriority(slightlyBetter, tag));
  assert.ok(evaluateBotCardPriority(muchBetter, tag) > evaluateBotCardPriority(clubCard, tag));
});
