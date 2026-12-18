import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame,
  draftFor,
  leaders,
  presets,
  removeRound,
  saveRound,
  totals,
  type Game,
} from '../src/game';
import { initial, repository, type Snapshot } from '../src/storage';
import { detents } from '../src/rotary';

const names = ['Niloy', 'Alex', 'Sam', 'Ryan'];
const make = (mode: keyof typeof presets = 'low') => createGame(names, presets[mode]);
const apply = (game: Game, scores: number[], index = game.rounds.length) =>
  saveRound(game, { player: 0, index, scores });
test('a player crossing the penalty threshold ends play for everyone', () => {
  const game = apply(apply(make(), [24, 38, 52, 87]), [5, 8, 0, 13]);
  assert.equal(game.finished, true);
  assert.deepEqual(leaders(game), [0]);
  assert.deepEqual(totals(game), [29, 46, 52, 100]);
});
test('correcting a previous round and deleting scores can re-open play', () => {
  const game = apply(apply(make('high'), [30, 65, 45, -1]), [75, 37, 0, -3]);
  assert.deepEqual(leaders(game), [0]);
  const edited = apply(game, [0, 65, 45, -1], 0);
  assert.deepEqual(leaders(edited), [1]);
  assert.deepEqual(totals(edited), [75, 102, 45, -4]);
  assert.equal(removeRound(edited, 0).finished, false);
  assert.equal(game.rounds[0]![0], 30);
});
test('countdown counts down through a target', () => {
  const game = apply(make('down'), [-100, -501, -300, 0]);
  assert.equal(game.finished, true);
  assert.deepEqual(leaders(game), [1]);
  assert.deepEqual(totals(game), [401, 0, 201, 501]);
});
test('win mode requires exactly one selected winner', () => {
  assert.throws(() => apply(make('wins'), [0, 0, 0, 0]));
  assert.throws(() => apply(make('wins'), [1, 1, 0, 0]));
  let game = make('wins');
  for (let n = 1; n <= 3; n++) {
    game = apply(game, [0, 1, 0, 0]);
    assert.equal(game.finished, n === 3);
  }
});
test('fixed rounds and a tiebreaker', () => {
  const game = apply({ ...make(), end: 'rounds', limit: 1 }, [2, 1, 1, 3]);
  assert.equal(game.finished, true);
  assert.deepEqual(leaders(game), [1, 2]);
  const next = apply({ ...game, playoff: true }, [0, 0, 3, 0]);
  assert.equal(next.finished, true);
  assert.deepEqual(leaders(next), [1]);
});
test('open play stays open unless a playoff was requested', () => {
  const game = apply({ ...make(), end: 'manual' }, [0, 0, 200, 300]);
  assert.equal(game.finished, false);
  assert.equal(apply({ ...game, playoff: true }, [0, 1, 2, 3]).finished, true);
});
test('reject invalid entries', () => {
  for (const row of [[0], [1, 2, 0, NaN], [0, 0, 0, 2.2], [1, 1, 1, 1000000]])
    assert.throws(() => apply(make(), row));
});
test('1000 rounds and twenty players', () => {
  let game = createGame(Array(20).fill(''), { ...presets.high, end: 'manual' });
  for (let i = 0; i < 1000; i++) game = apply(game, Array(20).fill(999999));
  assert.equal(totals(game)[19], 999999000);
  assert.equal(game.names[19], 'Player 20');
});
test('saving a new draft during a pending write preserves the latest state', async () => {
  let data: string | null = null;
  const db = repository({
    getItem: async () => data,
    setItem: async (_, v) => {
      await new Promise((r) => setTimeout(r, 1));
      data = v;
    },
  });
  assert.deepEqual(await db.load(), initial);
  const game = apply(make(), [4, 5, 1, 2]);
  const state: Snapshot = { ...initial, game, draft: draftFor(game) };
  const latest = { ...state, draft: { index: 1, player: 1, scores: [2, -3, 0, 0] } };
  await Promise.all([db.save(initial), db.save(state), db.save(latest)]);
  assert.deepEqual(await db.load(), latest);
});
test('storage errors propagate and can be retried', async () => {
  let fails = true;
  const db = repository({
    getItem: async () => '{',
    setItem: async () => {
      if (fails) throw Error();
    },
  });
  await assert.rejects(db.load());
  await assert.rejects(db.save(initial));
  fails = false;
  await db.save(initial);
});
test('dial unwraps both directions at the angle seam, accumulates and accelerates', () => {
  const rad = Math.PI / 180;
  const first = detents(175 * rad, -177 * rad, 0, 35, true);
  assert.equal(first.ticks, 0);
  assert.equal(detents(-177 * rad, -170 * rad, first.remainder, 35, true).ticks, 1);
  assert.equal(detents(-170 * rad, 175 * rad, 0, 35, true).ticks, -1);
  assert.equal(detents(0, 25 * rad, 0, 10, true).ticks, 4);
  assert.equal(detents(0, 25 * rad, 0, 10, false).ticks, 2);
});
test('edits preserve an explicit manual finish', () => {
  const game = { ...apply({ ...make(), end: 'manual' }, [2, 1, 5, 4]), finished: true };
  const edited = apply(game, [1, 2, 3, 4], 0);
  assert.equal(edited.finished, true);
  assert.deepEqual(leaders(edited), [0]);
});
