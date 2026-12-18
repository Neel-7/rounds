import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
const button = (name) => page.getByRole('button', { name, exact: true });
const click = async (name) => {
  await button(name).click();
  await page.waitForTimeout(200);
};
const shot = async (name) => {
  await page.waitForTimeout(380);
  await page.screenshot({ path: '/tmp/rounds-' + name + '.png' });
};
const title = page.getByLabel('Group name', { exact: true });
const player = (n) => page.getByPlaceholder('Player ' + n, { exact: true });
try {
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await click('Saved groups');
  assert.ok(await page.getByText('No saved groups yet').isVisible());
  await click('New group');
  assert.ok(await button('Save group').isDisabled());
  await title.fill('Friday night');
  for (const [i, name] of ['Joy', 'Sam', 'Niloy', 'Alex'].entries()) await player(i + 1).fill(name);
  await page.getByRole('radio', { name: 'Highest' }).click();
  await page.getByLabel('End value').fill('250');
  await shot('group-new');
  await click('Save group');
  await page.reload({ waitUntil: 'networkidle' });
  await shot('group-home');
  assert.equal(await button('Start Friday night').count(), 0);
  await click('Saved groups');
  await click('Edit Friday night');
  await title.fill('Friday cards');
  await player(4).fill('Kim');
  await click('Save changes');
  assert.equal((await state()).groups.length, 1);
  await click('Start Friday cards');
  const match = (await state()).game;
  assert.deepEqual(match.names, ['Joy', 'Sam', 'Niloy', 'Kim']);
  assert.equal(match.mode, 'high');
  assert.equal(match.limit, 250);
  await click('+ Add round');
  await click('Increase');
  await click('Save round');
  await click('Game menu');
  await click('Home');
  await click('Saved groups');
  await click('Start Friday cards');
  await click('Go back');
  assert.deepEqual((await state()).game.rounds, [[1, 0, 0, 0]]);
  await click('Back');
  await click('Game history');
  await page.getByRole('button', { name: /^In progress ·/ }).click();
  await shot('replay');
  await click('Save group');
  assert.equal(await player(1).inputValue(), 'Joy');
  await title.fill(' FRIDAY  CARDS ');
  assert.ok(await button('Save group').isDisabled());
  await title.fill('Weekend');
  await click('Save group');
  await click('Start rematch');
  await click('Save & start');
  assert.deepEqual((await state()).game, match);
  assert.equal((await state()).past.length, 1);
  await click('Game menu');
  await click('Home');
  assert.equal(await page.getByText('Weekend').count(), 0);
  assert.equal(await page.getByText('Friday cards').count(), 0);
  await shot('home-with-groups');
  await click('Saved groups');
  await shot('saved-groups');
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('group-small');
  await click('Edit Weekend');
  await click('Delete group');
  await click('Cancel');
  assert.equal((await state()).groups.length, 2);
  await click('Delete group');
  await click('Confirm delete');
  await page.waitForTimeout(180);
  assert.equal((await state()).groups.length, 1);
  assert.equal((await state()).past.length, 1);
  await click('Back');
  await click('Set up game');
  await player(1).fill('Joy');
  await click('Save group');
  await title.fill('Roommates');
  await click('Save');
  await click('Back');
  assert.equal((await state()).groups[0].name, 'Roommates');
  await click('Resume game');
  await click('+ Add round');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Swipe' }).click();
  await shot('swipe-small');
  await click('Scoring options');
  await page.getByRole('radio', { name: 'Tap' }).click();
  await shot('tap-small');
  assert.deepEqual(errors, []);
  console.log(
    'Named groups, saved group launch, edits, deletion, history rematch and replacement protection passed',
  );
} catch (e) {
  await shot('groups-error');
  console.log(await page.locator('body').innerText());
  throw e;
} finally {
  await browser.close();
}
