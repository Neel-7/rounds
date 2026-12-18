import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const [width, height, count, top = 0, bottom = 0] of [
    [320, 568, 2],
    [390, 844, 4, 45, 24],
    [375, 667, 8, 24, 48],
    [430, 932, 20],
    [1366, 768, 4],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    page.setDefaultTimeout(3500);
    if (top || bottom) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
    }
    const shot = async (name) => {
      await page.waitForTimeout(260);
      await page.screenshot({ path: '/tmp/rounds-' + width + name + '.png' });
    };
    const btn = (name) => page.getByRole('button', { name, exact: true });
    const click = async (name) => {
      await btn(name).click();
      await page.waitForTimeout(130);
    };
    const checkPanel = async (edge) => {
      await shot(edge + '-panel');
      assert.deepEqual(await btn('Dismiss menu').boundingBox(), { x: 0, y: 0, width, height });
      const panel = page.getByTestId('panel');
      const rect = await panel.boundingBox();
      assert.equal(edge === 'top' ? rect.y : rect.y + rect.height, edge === 'top' ? 0 : height);
      const corners = await panel.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.borderTopLeftRadius, style.borderBottomLeftRadius];
      });
      assert.deepEqual(corners, edge === 'top' ? ['0px', '22px'] : ['22px', '0px']);
    };
    await page.goto(process.env.ROUNDS_URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    await shot('home');
    if (width === 390) {
      const dial = await page.getByLabel('Player count', { exact: true }).boundingBox();
      const cx = dial.x + dial.width / 2,
        cy = dial.y + dial.height / 2;
      await page.mouse.move(cx, cy - 100);
      await page.mouse.down();
      for (let i = 1; i <= 15; i++)
        await page.mouse.move(cx + 100 * Math.sin(i * 0.1), cy - 100 * Math.cos(i * 0.1));
      await page.mouse.up();
      await shot('turned');
      const value = await page.getByLabel('11', { exact: true }).count();
      console.log('Checking 4 + 7 detents');
      assert.equal(value, 1);
    }
    await click('Use keypad');
    for (const n of String(count)) await click(n);
    await click('Set up game');
    await shot('setup');
    const remove = await btn('Remove player 1').boundingBox();
    assert.ok(remove.x + remove.width <= width);
    if (top) {
      await click('Save group');
      await checkPanel('top');
      const field = await page.getByLabel('Group name', { exact: true }).boundingBox();
      assert.ok(field.y > top);
      await click('Cancel');
    }
    await click('Start game');
    await shot('board');
    await click('+ Add round');
    await shot('entry');
    await click('Increase');
    await click('Next');
    await click('Scoring options');
    const keypad = page.getByRole('radio', { name: 'Keypad' });
    if (bottom) {
      await checkPanel('bottom');
      const key = await keypad.boundingBox();
      assert.ok(key.y + key.height <= height - bottom - 21);
    }
    await keypad.click();
    await click('9');
    await shot('keys');
    await click('Save round');
    const row = await page.evaluate(() => JSON.parse(localStorage.getItem('rounds.v1')).game.rounds[0]);
    assert.equal(row[0], 1);
    assert.equal(row[1], 9);
    assert.equal(row.length, count);
    if (count === 20) {
      await click('+ Add round');
      await click('Scoring options');
      await page.getByRole('radio', { name: 'Tap', exact: true }).click();
      await click('Increase Player 20');
      await click('Increase Player 1');
      const scores = await page.evaluate(
        () => JSON.parse(localStorage.getItem('rounds.v1')).draft.scores,
      );
      assert.equal(scores[19], 1);
      assert.equal(scores[0], 1);
    }
    console.log('passed', width, count);
    await page.close();
  }
} finally {
  await browser.close();
}
