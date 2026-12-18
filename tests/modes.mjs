import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(4500);
  const click = async (name) => {
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForTimeout(145);
  };
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
  const radio = async (label) => {
    await page.getByRole('radio', { name: label, exact: true }).click();
  };
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await click('Settings');
  await page.getByLabel('Reduce motion').click();
  await click('Close settings');
  assert.ok((await state()).settings.reduced);
  await click('Set up game');
  await radio('Wins');
  await radio('After rounds');
  await page.getByLabel('End value').fill('2');
  await click('Start game');
  const win = async (n) => {
    await page.getByRole('radio').nth(n).click();
    await click('Save round');
  };
  await click('+ Add round');
  await win(1);
  await click('+ Add round');
  await win(0);
  await click('Play tiebreaker');
  await click('Cancel');
  assert.equal((await state()).game.playoff, false);
  await click('Play tiebreaker');
  await win(0);
  assert.equal((await state()).game.rounds.length, 3);
  await click('New game');
  await click('Set up game');
  await radio('Down');
  await click('Start game');
  await click('+ Add round');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Keypad' }).click();
  for (const digit of '501') await click(digit);
  await click('Save round');
  assert.deepEqual((await state()).game.rounds, [[-501, 0, 0, 0]]);
  assert.ok((await state()).game.finished);
  await click('History');
  await click('Undo last round');
  await click('Remove last round');
  assert.equal((await state()).game.rounds.length, 0);
  await click('Game menu');
  await click('Home');
  await click('Resume game');
  await click('Game menu');
  await click('Finish game');
  assert.ok((await state()).game.finished);
  console.log('Settings, wins, tie, countdown, undo and manual finish passed');
} finally {
  await browser.close();
}
