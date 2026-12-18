import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, presets } from '../src/game';
import { editableNames, previousPlayers, fillPlayers, MAX_PLAYERS } from '../src/players';

const game = (...names: string[]) => createGame(names, presets.low);

test('returning players are most recent first, with no duplicates or generated names', () => {
  const current = game('Joy', 'Sam', '');
  const recent = previousPlayers(current, [
    { id: '1', game: game('joy', 'SAM', '') },
    { id: '2', game: game('Sam', 'Joy', 'Eve') },
    { id: '3', game: game('', '') },
  ]);
  assert.deepEqual(recent.players, ['Joy', 'Sam', 'Eve']);
  assert.deepEqual(recent.groups, [
    ['Joy', 'Sam', ''],
    ['Sam', 'Joy', 'Eve'],
  ]);
  assert.deepEqual(editableNames(current), ['Joy', 'Sam', '']);
  assert.deepEqual(current.names, ['Joy', 'Sam', 'Player 3']);
  assert.deepEqual(previousPlayers(null, []), { players: [], groups: [] });
});
test('a group can include two people with the same name, preserving their order', () => {
  const match = game('Joy', 'Alex', 'Joy');
  const recent = previousPlayers(null, [
    { id: '1', game: match },
    { id: '2', game: game('Alex', 'Joy', 'Joy') },
  ]);
  assert.deepEqual(recent.groups, [
    ['Joy', 'Alex', 'Joy'],
    ['Alex', 'Joy', 'Joy'],
  ]);
  assert.deepEqual(recent.players, ['Joy', 'Alex']);
});
test('individual choices fill blanks in tap order, leave existing entries in place and respect the limit', () => {
  const names = ['', ' Joy ', '', 'Kim'];
  assert.deepEqual(fillPlayers(names, ['Sam', 'joy', 'Alex', 'Sam', 'Bob']), [
    'Sam',
    ' Joy ',
    'Alex',
    'Kim',
    'Bob',
  ]);
  assert.deepEqual(names, ['', ' Joy ', '', 'Kim']);
  const full = Array.from({ length: MAX_PLAYERS }, (_, i) => 'P' + i);
  full[3] = ' ';
  const filled = fillPlayers(full, ['Eve', 'Jane']);
  assert.equal(filled[3], 'Eve');
  assert.equal(filled.length, MAX_PLAYERS);
});
