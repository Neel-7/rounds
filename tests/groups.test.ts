import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, presets } from '../src/game';
import { saveGroup } from '../src/groups';
import { initial, repository, startSession } from '../src/storage';

test('saved groups restore custom rules and player order independently of match results', async () => {
  const rules = { ...presets.high, start: 10, limit: 5, end: 'rounds' as const };
  const game = { ...createGame(['Joy', 'Kim'], rules), finished: true, rounds: [[3, 1]] };
  const groups = saveGroup([], ' Friday ', game.names, game);
  const data = new Map<string, string>();
  const db = repository({
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, v) => data.set(key, v),
  });
  await db.save({ ...initial, groups, game });
  const loaded = await db.load();
  const group = loaded.groups[0]!;
  assert.deepEqual(group, { name: 'Friday', names: ['Joy', 'Kim'], rules });
  const next = startSession(loaded, createGame(group.names, group.rules));
  assert.deepEqual(next.game.rounds, []);
  const edited = saveGroup(loaded.groups, 'Sunday', ['Kim', 'Sam'], presets.down, group);
  assert.equal(edited.length, 1);
  assert.equal(edited[0]?.name, 'Sunday');
  assert.deepEqual(next.game.names, ['Joy', 'Kim']);
  assert.deepEqual(next.past[0]?.game, game);
});
test('group names must be unique after normalizing whitespace and case', () => {
  const groups = saveGroup([], 'Big Two', ['Joy', 'Sam'], presets.low);
  assert.throws(() => saveGroup(groups, ' BIG   two ', ['Sam', 'Alex'], presets.high));
  assert.throws(() => saveGroup(groups, '  ', ['Sam', 'Alex'], presets.high));
  assert.doesNotThrow(() => saveGroup(groups, 'Big Two', ['Kim', 'Alex'], presets.high, groups[0]));
});
