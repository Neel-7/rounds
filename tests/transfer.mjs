import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
page.setDefaultTimeout(7000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
async function click(name) {
  await button(name).click();
  await page.waitForTimeout(165);
}
const shot = async (name) => {
  await page.waitForTimeout(420);
  await page.screenshot({ path: '/tmp/rounds-' + name + '.png' });
};
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')));
async function spin(label, direction, turns) {
  const box = await page.getByLabel(label, { exact: true }).boundingBox();
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  const radius = box.width * 0.36;
  await page.mouse.move(cx, cy - radius);
  await page.mouse.down();
  for (let i = 1; i <= 12 * turns; i++) {
    const angle = (direction * i * Math.PI) / 6;
    await page.mouse.move(cx + radius * Math.sin(angle), cy - radius * Math.cos(angle));
  }
  await page.mouse.up();
  await page.waitForTimeout(180);
}
async function pick(buffer) {
  const chooser = page.waitForEvent('filechooser');
  await click('Restore from file');
  await (await chooser).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer });
  await page.waitForTimeout(260);
}

try {
  await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
  const count = () => page.getByLabel('Player count', { exact: true }).getAttribute('aria-valuenow');
  await spin('Player count', 1, 5);
  assert.equal(await count(), '20');
  await spin('Player count', -1, 5);
  assert.equal(await count(), '2');
  await click('Set up game');
  await click('Start game');
  await click('+ Add round');
  await spin('Points', 1, 8);
  const first = (await read()).draft.scores[0];
  assert.ok(first >= 230 && first <= 481);
  await click('Next');
  await spin('Points', -1, 8);
  const draft = await read();
  assert.equal(draft.draft.scores[0], first);
  assert.ok(draft.draft.scores[1] <= -230);
  await click('Scoring options');
  await click('Settings');
  await click('Backup & restore');
  const midRound = page.waitForEvent('download');
  await click('Save backup');
  const savedDraft = await readFile(await (await midRound).path());
  assert.deepEqual(JSON.parse(savedDraft).draft, draft.draft);
  await click('Done');
  await click('Close settings');
  await click('Save round');
  assert.deepEqual((await read()).game.rounds, [draft.draft.scores]);
  console.log('Rapid spins at both player limits and opposite scoring directions passed');

  const rules = { mode: 'low', start: 0, limit: 100, end: 'limit' };
  const names = ['Joy', 'Sami', 'Tina', 'Alex'];
  const current = {
    ...rules,
    names,
    finished: false,
    playoff: false,
    rounds: [
      [2, 4, 8, 7],
      [6, 10, 22, 5],
    ],
  };
  const won = {
    ...current,
    finished: true,
    endedAt: 1762220600000,
    names: ['Nila', 'Ari', 'Rumi', 'Joy'],
    rounds: [
      [17, 41, 30, 15],
      [8, 26, 6, 4],
      [5, 35, 5, 7],
    ],
  };
  const tie = { ...won, endedAt: 1762053240000, rounds: [[4, 4, 21, 9]] };
  const early = { ...current, endedAt: 1761944400000, names: ['Max', 'Kiran'], rounds: [[-2, 3]] };
  const seed = {
    game: current,
    draft: null,
    past: ['won', 'tie', 'early'],
    groups: [{ name: 'Friday cards', names, rules }],
    settings: { ...draft.settings, step: 5, highlight: false, input: 'swipe' },
  };
  await page.evaluate(
    ({ seed, won, tie, early }) => {
      localStorage.setItem('rounds.v1', JSON.stringify(seed));
      for (const [key, value] of Object.entries({ won, tie, early }))
        localStorage.setItem('rounds.game.' + key, JSON.stringify(value));
    },
    { seed, won, tie, early },
  );
  await page.reload({ waitUntil: 'networkidle' });
  await click('Game menu');
  await click('Settings');
  await click('Backup & restore');
  await shot('backup');
  const download = page.waitForEvent('download');
  await click('Save backup');
  const file = await download;
  assert.match(file.suggestedFilename(), /^Rounds-.*\.json$/);
  const buffer = await readFile(await file.path());
  assert.deepEqual(JSON.parse(buffer).past, [won, tie, early]);
  await pick(Buffer.from('{"format":"other"}'));
  assert.ok(await page.getByText(/Can’t open this file/).isVisible());
  assert.deepEqual(await read(), seed);
  await pick(buffer);
  await shot('restore');
  await click('Cancel');
  assert.deepEqual(await read(), seed);
  await click('Close settings');
  await click('Game menu');
  await click('Game history');
  await shot('history-cards');
  await page.setViewportSize({ width: 320, height: 568 });
  await shot('history-small');
  await click(/^Winner · Joy/);
  await shot('details-small');
  const lastName = await page.getByText('Joy', { exact: true }).boundingBox();
  assert.ok(lastName.x + lastName.width <= 304);
  assert.equal(await page.getByText(/Same players and rules/i).count(), 0);
  await click('Delete game');
  await shot('delete-small');
  await click('Cancel');
  assert.deepEqual(await read(), seed);
  await click('Delete game');
  await click('Delete');
  assert.deepEqual((await read()).past, ['tie', 'early']);
  assert.equal(await page.evaluate(() => localStorage.getItem('rounds.game.won')), null);
  assert.deepEqual((await read()).game, current);
  await click(/^In progress ·/);
  await click('Delete game');
  assert.ok(await page.getByText('End and delete this game?').isVisible());
  await click('Delete');
  await click('Back');
  assert.equal((await read()).game, null);
  assert.deepEqual((await read()).groups, seed.groups);
  await click('Settings');
  await page.getByRole('radio', { name: '10', exact: true }).click();
  await click('Backup & restore');
  await pick(buffer);
  await shot('restore-small');
  await click('Replace & restore');
  await page.reload({ waitUntil: 'networkidle' });
  const restored = await read();
  assert.deepEqual({ ...restored, past: seed.past }, seed);
  assert.deepEqual(
    await page.evaluate(
      (ids) => ids.map((id) => JSON.parse(localStorage.getItem('rounds.game.' + id))),
      restored.past,
    ),
    [won, tie, early],
  );
  assert.equal(await page.evaluate(() => localStorage.getItem('rounds.game.tie')), null);
  assert.ok(await button('+ Add round').isVisible());
  await click('Game menu');
  await click('Settings');
  await click('Backup & restore');
  await pick(savedDraft);
  await click('Replace & restore');
  assert.deepEqual((await read()).draft, draft.draft);
  assert.ok(await page.getByLabel('Points', { exact: true }).isVisible());
  await page.evaluate((next) => localStorage.setItem('rounds.v1', JSON.stringify(next)), {
    ...seed,
    past: [],
    game: { ...current, rounds: Array.from({ length: 100 }, (_, i) => [i, 0, 5, 8]) },
  });
  await page.reload({ waitUntil: 'networkidle' });
  await click('History');
  await shot('long-history');
  const total = await page.getByText('Total', { exact: true }).boundingBox();
  assert.ok(total.y > 120 && total.y < 460);
  await button('Round 1').evaluate((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight && getComputedStyle(p).overflowY === 'auto') {
        p.scrollTop = p.scrollHeight;
        return;
      }
    }
  });
  await button('Round 100').waitFor({ state: 'visible' });
  await click('Round 100');
  assert.ok(await button('Edit scores').isVisible());
  assert.deepEqual(errors, []);
  console.log(
    'Backup download, invalid and cancelled restores, selected game deletion, restore and reload passed',
  );
} catch (error) {
  await shot('transfer-failure');
  console.error(await page.locator('body').innerText(), errors);
  throw error;
} finally {
  await browser.close();
}
