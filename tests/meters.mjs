import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
const shot = async (name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/tmp/rounds-meter-' + name + '.png' });
};
const seed = {
  game: {
    names: ['Joy', 'Alex', 'Sam', 'Ryan'],
    rounds: [
      [2, 4, 0, 5],
      [4, 0, 8, 6],
      [6, 12, 4, 9],
      [12, 5, 0, 6],
      [1, 3, 4, 3],
      [0, 3, 5, 0],
      [0, 9, 0, 12],
    ],
    mode: 'low',
    start: 0,
    end: 'limit',
    limit: 100,
    finished: false,
    playoff: false,
  },
  settings: { step: 1, input: 'tap' },
  draft: { index: 7, player: 0, scores: [5, 3, 0, 2] },
};
const load = async (data) => {
  await page.evaluate((item) => localStorage.setItem('rounds.v1', JSON.stringify(item)), data);
  await page.reload({ waitUntil: 'networkidle' });
};
try {
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await load(seed);
  await shot('standard');
  const ticks = page.locator('path[fill="#ff6c24"]');
  assert.equal(await ticks.count(), 3);
  const before = await ticks.first().getAttribute('d');
  await button('Increase Joy').tap();
  await page.waitForTimeout(120);
  assert.notEqual(await ticks.first().getAttribute('d'), before);
  await button('Decrease Joy').tap();
  assert.equal((await read()).draft.scores[0], 5);
  for (let i = 0; i < 5; i++) await button('Increase Alex').tap();
  assert.equal((await read()).draft.scores[1], 8);
  await button('Increase Alex').click({ delay: 740 });
  assert.ok(await button('Backspace').isVisible());
  assert.equal((await read()).draft.player, 1);
  assert.equal((await read()).draft.scores[1], 8);
  assert.equal((await read()).settings.input, 'tap');
  await button('9').tap();
  await button('Save round').tap();
  await button('+ Add round').tap();
  await button('Increase Sam').waitFor();
  assert.deepEqual((await read()).game.rounds.at(-1), [5, 9, 0, 2]);
  await page.setViewportSize({ width: 320, height: 568 });
  await load({
    ...seed,
    settings: { input: 'tap', step: 10, reduced: true },
    game: { ...seed.game, mode: 'down', start: 501, limit: 0 },
    draft: { ...seed.draft, scores: [-50, 0, -999999, 999999] },
  });
  await shot('countdown');
  await button('Decrease Alex').tap();
  await button('Decrease Sam').tap();
  await button('Increase Ryan').tap();
  assert.deepEqual((await read()).draft.scores, [-50, -10, -999999, 999999]);
  await button('Increase Alex').tap();
  assert.equal((await read()).draft.scores[1], 0);
  assert.deepEqual(errors, []);
  console.log(
    'Meter fill, reverse, rapid taps, hold for keypad, large totals, countdown and reduced motion passed',
  );
} catch (e) {
  await shot('error');
  console.log(await page.locator('body').innerText(), errors);
  throw e;
} finally {
  await browser.close();
}
