import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(4500);
const fail = [];
page.on('pageerror', (e) => {
  console.error(e);
  fail.push(e);
});
const click = async (name) => {
  await page.getByRole('button', { name, exact: true }).click();
  await page.waitForTimeout(160);
};
const choice = async (name) => {
  await page.getByRole('radio', { name, exact: true }).click();
  await page.waitForTimeout(100);
};
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
const shot = async (name) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: '/tmp/rounds-' + name + '.png' });
};
const open = async () =>
  page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
try {
  await open();
  for (const count of [2, 8]) {
    await click('Use keypad');
    await click(String(count));
    await click('Set up game');
    await page.setViewportSize({ width: 390, height: 440 });
    await page.getByPlaceholder('Player 1', { exact: true }).focus();
    for (let i = 1; i <= count; i++) {
      const field = page.getByPlaceholder('Player ' + i, { exact: true });
      assert.equal(await field.evaluate((el) => document.activeElement === el), true);
      await field.fill('Name ' + i);
      if (i < count) await field.press('Enter');
    }
    const last = page.getByPlaceholder('Player ' + count, { exact: true });
    const box = await last.boundingBox();
    assert.ok(box.y + box.height < 440);
    await last.press('Enter');
    await page.setViewportSize({ width: 390, height: 844 });
    await click('Back');
  }
  console.log('Player focus passed');
  const seed = {
    game: {
      names: ['Joy', 'Alex', 'Sam', 'Ryan'],
      start: 0,
      mode: 'low',
      end: 'limit',
      limit: 100,
      rounds: [
        [2, 4, 0, 5],
        [4, 0, 8, 6],
        [6, 12, 4, 9],
        [12, 5, 0, 6],
        [1, 3, 4, 3],
        [0, 3, 5, 0],
        [0, 9, 0, 12],
      ],
      finished: false,
      playoff: false,
    },
    draft: null,
    settings: { haptics: true, reduced: false, sound: false },
  };
  await page.evaluate((data) => localStorage.setItem('rounds.v1', JSON.stringify(data)), seed);
  await page.reload({ waitUntil: 'networkidle' });
  await shot('trail');
  const trail = page.getByLabel('Joy round scores', { exact: true });
  assert.ok(await trail.isVisible());
  assert.deepEqual(
    await trail.locator('[aria-label]').evaluateAll((nodes) => nodes.map((el) => el.textContent)),
    ['2', '4', '6', '12', '1', '0', '0'],
  );
  assert.ok((await trail.boundingBox()).x >= 20);
  await click('Game menu');
  await click('Hide round scores');
  assert.equal((await state()).game.showPoints, false);
  await click('Game menu');
  await click('Show round scores');
  await click('Game menu');
  await click('Settings');
  await choice('Tap');
  await choice('5');
  await shot('settings');
  await click('Close settings');
  await click('+ Add round');
  await click('Increase Joy');
  await click('Increase Alex');
  await shot('tap');
  assert.deepEqual((await state()).draft.scores, [5, 5, 0, 0]);
  assert.equal(await page.getByRole('radio').count(), 0);
  await click('Scoring options');
  await choice('Swipe');
  await shot('swipe');
  const area = await page.getByTestId('swipe-card').boundingBox();
  const swipe = async (left, right) => {
    await page.mouse.move(left, area.y + 12);
    await page.mouse.down();
    await page.mouse.move(right, area.y + 12, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(250);
  };
  await swipe(55, 150);
  assert.equal((await state()).draft.scores[0], 10);
  await swipe(150, 55);
  assert.equal((await state()).draft.scores[0], 5);
  const touch = await page.context().newCDPSession(page);
  const middle = area.y + area.height / 2;
  for (const offset of [0, 18, 35, 55, 72, 95]) {
    await touch.send('Input.dispatchTouchEvent', {
      type: offset ? 'touchMove' : 'touchStart',
      touchPoints: [{ x: 180 + offset, y: middle }],
    });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  assert.equal((await state()).draft.scores[0], 10);
  assert.ok(await page.getByTestId('swipe-card').isVisible());
  await click('Decrease Joy');
  await click('Next');
  await page.waitForTimeout(240);
  await click('Increase Alex');
  assert.equal((await state()).draft.scores[1], 10);
  await click('Decrease Alex');
  await page.getByRole('tab', { name: 'Joy' }).click();
  await click('Scoring options');
  await choice('Dial');
  await click('Increase');
  await click('Scoring options');
  await choice('Keypad');
  await click('3');
  assert.deepEqual((await state()).draft.scores, [3, 5, 0, 0]);
  await click('Save round');
  await click('Game menu');
  await click('Finish game');
  await click('Rematch');
  await page.reload({ waitUntil: 'networkidle' });
  await click('Game menu');
  await click('Game history');
  await shot('games');
  await page.getByRole('button', { name: /^Winner ·/ }).click();
  await shot('archive');
  assert.equal(await page.getByRole('button', { name: 'Undo last round' }).count(), 0);
  assert.deepEqual((await state()).game.rounds, []);
  await click('Back');
  await click('Back');
  await click('+ Add round');
  assert.ok(await page.getByRole('button', { name: '3', exact: true }).isVisible());
  await click('Scoring options');
  await choice('Tap');
  await click('Increase Joy');
  assert.equal((await state()).draft.scores[0], 5);
  assert.equal(fail.length, 0);
  console.log('Migration, point trail, scoring controls, rematch and saved game history passed');
} catch (e) {
  await shot('ux-error');
  console.log(await page.locator('body').innerText());
  throw e;
} finally {
  await browser.close();
}
