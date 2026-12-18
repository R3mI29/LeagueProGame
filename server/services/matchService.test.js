import assert from 'node:assert/strict';
import test from 'node:test';

import { GAMES_TO_WIN } from '../config/constants.js';
import { resetGameState, state } from '../state/gameState.js';
import { finalizeMatch, recordCompletedGame } from './matchService.js';

function createTeam(id) {
  return {
    id,
    name: id,
    roster: [],
  };
}

function createMatch(overrides = {}) {
  return {
    id: 'final-1',
    teamA: createTeam('alpha'),
    teamB: createTeam('bravo'),
    scoreA: 0,
    scoreB: 0,
    games: [],
    currentEvents: [],
    pendingEvents: [],
    status: 'simulating_result',
    nextId: null,
    nextSlot: null,
    ...overrides,
  };
}

const io = { emit() {} };

test('recordCompletedGame updates the score and the game history once', () => {
  const match = createMatch();
  const events = [{ label: 'event' }];

  recordCompletedGame(match, 'A', events);

  assert.equal(match.scoreA, 1);
  assert.equal(match.scoreB, 0);
  assert.equal(match.games.length, 1);
  assert.equal(match.games[0].gameNumber, 1);
  assert.deepEqual(match.lastGameEvents, events);
});

test('finalizeMatch chooses the winner and advances a single-elimination champion', () => {
  resetGameState();
  const match = createMatch({ scoreA: GAMES_TO_WIN });
  state.phase = 'simulation';
  state.tournamentPhase = 'bracket';
  state.bracket = [[match]];

  finalizeMatch(match, io);

  assert.equal(match.status, 'finished');
  assert.equal(match.winner.id, 'alpha');
  assert.equal(state.champion.id, 'alpha');
  assert.deepEqual(match.currentEvents, []);
  assert.deepEqual(match.pendingEvents, []);
});

test('finalizeMatch updates Swiss standings through the shared result path', () => {
  resetGameState();
  const match = createMatch({ id: 'sw1-m1', scoreB: GAMES_TO_WIN });
  state.tournamentPhase = 'swiss';
  state.bracket = [[match]];
  state.swissTeams = [
    { team: match.teamA, wins: 0, losses: 0 },
    { team: match.teamB, wins: 0, losses: 0 },
  ];

  finalizeMatch(match, io);

  assert.equal(state.swissTeams[0].losses, 1);
  assert.equal(state.swissTeams[1].wins, 1);
  assert.equal(state.roundComplete, true);
});

test('finalizeMatch awards Giant Slayer bounty when an outsider defeats a Pot 1 team', () => {
  resetGameState();
  const boss = { id: 'bot-boss', name: 'Boss Team', roster: [], isBot: true };
  const challenger = { id: 'human-underdog', name: 'Challenger', roster: [], isBot: false };
  const others = Array.from({ length: 14 }, (_, i) => ({
    id: `bot-fill-${i}`,
    name: `Bot ${i}`,
    roster: [],
    isBot: true,
  }));

  state.participants = [boss, ...others, challenger];
  state.recentPlacements = {
    'bot-boss': ['TOP1', 'TOP1'],
    'human-underdog': ['N/A', 'N/A'],
  };
  others.forEach((b, idx) => {
    state.recentPlacements[b.id] = [idx < 6 ? 'TOP4' : 'TOP8'];
  });
  state.economy = { 'human-underdog': 100 };
  state.tournamentPhase = 'bracket';

  const match = createMatch({
    teamA: boss,
    teamB: challenger,
    scoreA: 1,
    scoreB: GAMES_TO_WIN,
  });
  state.bracket = [[match]];

  finalizeMatch(match, io);

  assert.equal(match.winner.id, 'human-underdog');
  assert.equal(match.giantSlayerReward?.amount, 75, 'Defeating #1 Power Ranking grants +75 gold');
  assert.equal(state.economy['human-underdog'], 175);
  assert.equal(state.allTimeScores['human-underdog'].giantSlayers, 1);
});
