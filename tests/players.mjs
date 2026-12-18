import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(5000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
async function click(name, role = 'button') {
  await page.getByRole(role, { name, exact: true }).click();
  await page.waitForTimeout(160);
}
const field = (n) => page.getByPlaceholder('Player ' + n, { exact: true });
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
const shot = (name) => page.screenshot({ path: '/tmp/rounds-players-' + name + '.png' });
try {
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  await click('Set up game');
  assert.equal(await page.getByText('Previous players').count(), 0);
  await click('Back');
  const match = {
    mode: 'high',
    start: 20,
    end: 'rounds',
    limit: 1,
    finished: true,
    playoff: false,
    names: ['Joy', 'Alex', 'Kim'],
    rounds: [[3, 9, 1]],
  };
  const current = { ...match, finished: false, limit: 5, names: ['Joy', 'Sam'], rounds: [[1, 2]] };
  await page.evaluate(
    ({ match, current }) => {
      localStorage.setItem(
        'rounds.v1',
        JSON.stringify({ game: current, draft: null, past: ['test'], settings: { defaultMode: 'low' } }),
      );
      localStorage.setItem('rounds.game.test', JSON.stringify(match));
    },
    { match, current },
  );
  await page.reload({ waitUntil: 'networkidle' });
  await click('Game menu');
  await click('Home');
  await click('Set up game');
  await field(1).fill('Kim');
  await click('Highest', 'radio');
  await click('Previous players');
  assert.ok(await page.getByRole('checkbox', { name: 'Kim' }).isDisabled());
  await click('Sam', 'checkbox');
  await click('Cancel');
  assert.equal(await field(2).inputValue(), '');
  await click('Previous players');
  await click('Alex', 'checkbox');
  await click('Joy', 'checkbox');
  assert.ok(await page.getByRole('checkbox', { name: 'Joy' }).isChecked());
  await shot('names');
  await click('Add selected');
  assert.deepEqual(
    await page.getByRole('textbox').evaluateAll((els) => els.slice(0, 3).map((e) => e.value)),
    ['Kim', 'Alex', 'Joy'],
  );
  await click('Previous players');
  await click('Groups', 'radio');
  await click('Joy, Sam', 'radio');
  assert.ok(await page.getByRole('radio', { name: 'Joy, Sam' }).isChecked());
  await shot('groups');
  await click('Use group');
  await shot('setup');
  assert.equal(await field(1).inputValue(), 'Joy');
  assert.equal(await field(2).inputValue(), 'Sam');
  assert.equal(await field(3).count(), 0);
  assert.ok(await page.getByRole('radio', { name: 'Highest' }).isChecked());
  await click('Back');
  await click('Game history');
  await page.getByRole('button', { name: /^Winner · Alex/ }).click();
  await page.waitForTimeout(300);
  await shot('details');
  await click('Reuse group');
  await click('Back');
  await click('Reuse group');
  assert.equal(await field(3).inputValue(), 'Kim');
  assert.ok(await page.getByRole('radio', { name: 'Lowest' }).isChecked());
  await field(2).fill('Alexandra');
  await click('Start game');
  await click('Go back');
  assert.deepEqual((await data()).game, current);
  await click('Start game');
  await click('Save & start');
  await page.reload({ waitUntil: 'networkidle' });
  const result = await data();
  assert.deepEqual(result.game.names, ['Joy', 'Alexandra', 'Kim']);
  assert.deepEqual(result.game.rounds, []);
  assert.equal(result.game.start, 0);
  assert.equal(result.past.length, 2);
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.getItem('rounds.game.test'))),
    match,
  );
  assert.deepEqual(errors, []);
  console.log('Player selection, groups, history navigation, edits and saved games passed');
} catch (error) {
  await shot('error');
  console.error(await page.locator('body').innerText());
  throw error;
} finally {
  await browser.close();
}
