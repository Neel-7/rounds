import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBackup, parseBackup, MAX_BACKUP_BYTES } from '../src/backup';
import { createGame, presets } from '../src/game';
import { saveGroup } from '../src/groups';
import { initial, repository, withoutGame, type Snapshot } from '../src/storage';
import { dialAngle, detents, turnDial } from '../src/rotary';

const game = {
  ...createGame(['জয়', 'Tina'], presets.down),
  showPoints: false,
  rounds: [
    [-42, -81],
    [-50, 0],
  ],
};
const data: Snapshot = {
  game,
  draft: { index: 2, player: 1, scores: [-2, -4] },
  past: [
    {
      id: 'import-0',
      game: {
        ...createGame(['Joy', 'Priya'], presets.wins),
        finished: true,
        rounds: [[0, 1]],
        endedAt: 123,
      },
    },
  ],
  groups: saveGroup([], 'শুক্রবার', ['জয়', ''], presets.high),
  settings: { ...initial.settings, step: 5, input: 'swipe', sound: true, showRounds: false },
};

test('backup round trip preserves all user data and omits local identifiers and UI state', () => {
  const source = { ...data, screen: 'settings', ready: true };
  const file = makeBackup(source);
  assert.doesNotMatch(file, /import-0|screen|ready/);
  assert.deepEqual(parseBackup(file).snapshot, data);
  assert.deepEqual(parseBackup(makeBackup(initial)).snapshot, initial);
});

test('a malformed or unsupported backup cannot replace the session', () => {
  const original = JSON.parse(makeBackup(data));
  const change = (values: object) => JSON.stringify({ ...original, ...values });
  for (const bad of [
    '{',
    '{}',
    '[]',
    ' '.repeat(MAX_BACKUP_BYTES + 1),
    change({ version: 9 }),
    change({ created: -1 }),
    change({ game: null }),
    change({ past: [null] }),
    change({ game: { ...game, names: ['A'] } }),
    change({ game: { ...game, rounds: [[0, 1000000]] } }),
    change({ past: [{ ...original.past[0], rounds: [[1, 1]] }] }),
    change({ past: [{ ...game, rounds: [[3]] }] }),
    change({ draft: { ...data.draft, index: 100 } }),
    change({ draft: { ...data.draft, player: -1 } }),
    change({ groups: [...data.groups, ...data.groups] }),
    change({ groups: [{ ...data.groups[0], rules: { ...presets.high, mode: 'bad' } }] }),
    change({ settings: { ...data.settings, input: 'bad' } }),
    change({ settings: { ...data.settings, step: 0 } }),
  ])
    assert.throws(() => parseBackup(bad));
});

function memory() {
  const rows = new Map<string, string>();
  let full = false;
  const db = repository({
    getItem: async (key) => rows.get(key) ?? null,
    setItem: async (key, value) => {
      if (full && key === 'rounds.v1') throw Error('full');
      rows.set(key, value);
    },
    multiRemove: async (keys) => {
      for (const key of keys) rows.delete(key);
    },
  });
  return {
    db,
    rows,
    fail: (value: boolean) => {
      full = value;
    },
  };
}

test('failed restore with overlapping IDs keeps old archive usable and retry removes obsolete records', async () => {
  const { db, rows, fail } = memory();
  await db.save(data);
  const imported = parseBackup(
    makeBackup({ ...data, past: [{ id: 'import-0', game }] }),
    data.past,
  ).snapshot;
  assert.notEqual(imported.past[0]!.id, data.past[0]!.id);
  fail(true);
  await assert.rejects(db.save(imported));
  assert.deepEqual(await db.load(), data);
  assert.equal(rows.size, 2);
  fail(false);
  await db.save(imported);
  assert.deepEqual(await db.load(), imported);
  assert.equal(rows.has('rounds.game.import-0'), false);
});

test('deleting one of two matching results or the active game never removes a saved group', async () => {
  const { db, rows, fail } = memory();
  const second = { ...data.past[0]!.game };
  const before = { ...data, past: [...data.past, { id: 'second', game: second }] };
  await db.save(before);
  const next = withoutGame(before, second);
  fail(true);
  await assert.rejects(db.save(next));
  assert.deepEqual(await db.load(), before);
  fail(false);
  await db.save(next);
  assert.equal(rows.has('rounds.game.second'), false);
  assert.deepEqual(await db.load(), data);
  await db.save(withoutGame(next, game));
  assert.deepEqual(await db.load(), { ...data, game: null, draft: null });
});

test('100,000 rapid dial samples preserve bounds, seam crossings, reversals and step sizes', () => {
  let point = 0,
    remainder = 0,
    prev = 0,
    count = 4;
  for (let i = 1; i <= 100000; i++) {
    const next = ((i * Math.PI) / 3) % (2 * Math.PI);
    const diff = detents(prev, next, remainder, 0, true);
    point = turnDial(point, diff.ticks, 10, false);
    count = turnDial(count, diff.ticks, 1, true);
    assert.ok(Math.abs(dialAngle(point, false)) < 360);
    assert.ok(Number.isInteger(point) && Math.abs(point) <= 999999);
    assert.ok(count >= 2 && count <= 20);
    prev = next;
    remainder = diff.remainder;
  }
  assert.equal(point, 999999);
  assert.equal(turnDial(point, -1, 10, false), 999989);
  assert.equal(turnDial(count, -1, 1, true), 19);
  assert.equal(turnDial(2, -200, 1, true), 2);
  assert.equal(turnDial(-999999, -1, 2, false), -999999);
  assert.equal(turnDial(5, NaN, 1, false), 5);
});
