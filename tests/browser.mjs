import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
page.on('pageerror', (e) => {
  console.error(e);
  errors.push(e);
});
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log(msg.text());
});
page.setDefaultTimeout(4500);
const shot = async (name) => {
  await page.waitForTimeout(450);
  await page.screenshot({ path: '/tmp/rounds-' + name + '.png' });
};
const button = (name) => page.getByRole('button', { name, exact: true });
const click = async (name) => {
  await button(name).click();
  await page.waitForTimeout(140);
};
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
try {
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await shot('home');
  await click('Set up game');
  await shot('setup');
  for (const [i, name] of ['Niloy', 'Alex', 'Sam', 'Ryan'].entries())
    await page.getByPlaceholder('Player ' + (i + 1)).fill(name);
  await click('Start game');
  await click('+ Add round');
  await shot('entry');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Keypad' }).click();
  for (const [i, score] of ['24', '38', '52', '87'].entries()) {
    for (const digit of score) await click(digit);
    if (i !== 3) await click('Next');
  }
  await click('Save round');
  await shot('board');
  assert.deepEqual((await read()).game.rounds[0], [24, 38, 52, 87]);
  await click('+ Add round');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Keypad' }).click();
  for (const digit of '580') {
    await click(digit);
    await click('Next');
  }
  await click('1');
  await click('2');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Dial' }).click();
  await shot('ryan');
  await page.reload({ waitUntil: 'networkidle' });
  assert.deepEqual((await read()).draft.scores, [5, 8, 0, 12]);
  await click('Increase');
  await click('Save round');
  await shot('result');
  assert.equal((await read()).game.finished, true);
  await click('History');
  await shot('history');
  await click('Round 1');
  await click('Edit scores');
  await click('Increase');
  await click('Save changes');
  assert.deepEqual((await read()).game.rounds[0], [25, 38, 52, 87]);
  await click('Rematch');
  assert.deepEqual((await read()).game.rounds, []);
  assert.equal(errors.length, 0);
  console.log('Browser scenarios passed');
} catch (e) {
  console.log(await page.locator('body').innerText());
  await shot('error');
  throw e;
} finally {
  await browser.close();
}
