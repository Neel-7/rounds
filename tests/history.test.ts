import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, presets, rematch, stepScore } from '../src/game';
import { initial, repository, startSession, type Snapshot } from '../src/storage';

const game = {
  ...createGame(['Joy', 'Alex'], presets.low),
  rounds: [
    [2, 3],
    [4, 0],
    [6, 1],
    [12, 2],
    [1, 0],
    [0, 1],
    [0, 2],
  ],
};
function store() {
  const data = new Map<string, string>();
  const storage = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      data.set(k, v);
    },
  };
  return { storage, data };
}
test('loading an original install retains settings, current scores and draft while adding defaults', async () => {
  const { storage, data } = store();
  const draft = { player: 1, index: 7, scores: [3, 0] };
  data.set(
    'rounds.v1',
    JSON.stringify({ game, draft, settings: { haptics: false, reduced: true, sound: false } }),
  );
  const loaded = await repository(storage).load();
  assert.deepEqual(loaded, {
    past: [],
    groups: [],
    game,
    draft,
    settings: { ...initial.settings, haptics: false, reduced: true },
  });
});
test('rematches preserve completed results and starting over keeps earlier unfinished rounds', async () => {
  const { storage } = store();
  const state: Snapshot = { ...initial, game: { ...game, finished: true, endedAt: 120 } };
  const first = { ...state, ...startSession(state, rematch(game), 130) };
  assert.equal(first.game.rounds.length, 0);
  assert.deepEqual(first.game.names, game.names);
  const second = {
    ...first,
    ...startSession({ ...first, game }, createGame(['A', 'B'], presets.high), 140),
  };
  const db = repository(storage);
  await db.save(second);
  const restored = await repository(storage).load();
  assert.deepEqual(restored, second);
  assert.deepEqual(
    restored.past.map((item) => item.game.endedAt),
    [140, 120],
  );
  assert.deepEqual(
    restored.past[1]!.game.rounds.map((row) => row[0]),
    [2, 4, 6, 12, 1, 0, 0],
  );
  assert.equal(restored.past[0]!.game.finished, false);
  assert.equal(startSession(restored, game).past.length, 2);
});
test('a failed archive write leaves the old game recoverable', async () => {
  const { storage } = store();
  const before = { ...initial, game };
  await repository(storage).save(before);
  const after = { ...before, ...startSession(before, rematch(game)) };
  const db = repository({
    ...storage,
    setItem: async (key, value) => {
      if (key.startsWith('rounds.game.')) throw Error('disk full');
      await storage.setItem(key, value);
    },
  });
  await assert.rejects(db.save(after));
  assert.deepEqual(await db.load(), before);
});
test('step sizes preserve sign and direction for each scoring method', () => {
  assert.equal(stepScore(2, 1, 5, 'low'), 7);
  assert.equal(stepScore(1, -1, 5, 'high'), -4);
  assert.equal(stepScore(-1, 3, 10, 'down'), -31);
  assert.equal(stepScore(999997, 2, 5, 'low'), 999999);
});
