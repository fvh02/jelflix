// Self-check for jelflix-search.js against test/mock.html. Run: node test/search.test.js
const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.join(__dirname, 'mock.html') + '#/home');

  const box = page.locator('.jf-search');
  const input = page.locator('.jf-search-input');
  assert.ok(await page.locator('.headerSearchButton').isHidden(), 'original button hidden');

  await page.click('.jf-search-icon');
  assert.ok(await box.evaluate(e => e.classList.contains('open')), 'opens on click');
  assert.ok(await input.evaluate(e => e === document.activeElement), 'input focused');

  const histStart = await page.evaluate(() => history.length);
  await input.pressSequentially('nebel', { delay: 40 });
  await page.waitForTimeout(500);
  assert.match(page.url(), /#\/search\.html\?query=nebel$/);
  assert.strictEqual(await page.inputValue('#nativeSearch'), 'nebel');
  assert.ok(await page.locator('.searchFields').isHidden(), 'native field hidden');
  assert.strictEqual(await page.locator('#results .card').count(), 3);
  assert.ok(await input.evaluate(e => e === document.activeElement), 'focus kept after navigation');

  await input.pressSequentially('k');
  await page.waitForTimeout(500);
  assert.strictEqual(await page.inputValue('#nativeSearch'), 'nebelk');
  assert.strictEqual(await page.locator('#results .card').count(), 1);
  assert.strictEqual(await page.evaluate(() => history.length), histStart + 1, 'typing does not add history entries');

  await page.click('.jf-search-clear');
  await page.waitForTimeout(300);
  assert.match(page.url(), /#\/home$/, 'clear returns to previous page');

  await page.keyboard.press('Escape');
  assert.ok(!(await box.evaluate(e => e.classList.contains('open'))), 'Escape closes');

  // observer must settle, not loop on its own class writes
  const muts = await page.evaluate(() => new Promise(r => {
    let n = 0; const o = new MutationObserver(l => { n += l.length; });
    o.observe(document.body, { subtree: true, attributes: true, childList: true });
    setTimeout(() => { o.disconnect(); r(n); }, 500);
  }));
  assert.strictEqual(muts, 0, 'DOM idle');

  // ---- TV layout: on-screen keyboard driven by arrow keys ----
  await page.goto('file://' + path.join(__dirname, 'mock.html') + '?tv#/home');
  const focusedText = () => page.evaluate(() => document.activeElement.textContent);
  const kbText = () => page.locator('.jf-kb-text').textContent();

  await page.focus('.jf-search-icon');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  assert.match(page.url(), /#\/search\.html$/);
  assert.ok(await page.locator('.jf-kb').isVisible(), 'keyboard shown');
  assert.strictEqual(await focusedText(), 'a', 'focus on first letter');

  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  assert.strictEqual(await focusedText(), 'h');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert.strictEqual(await focusedText(), 'Leerzeichen');
  await page.keyboard.press('ArrowRight');
  assert.strictEqual(await focusedText(), '⌫');
  await page.keyboard.press('ArrowDown');
  assert.strictEqual(await focusedText(), 'd', 'column kept below wide key');

  // type "nebel" with the D-pad: n=(3,1) e=(1,4) b=(1,1) l=(2,5)
  const go = async keys => { for (const k of keys) await page.keyboard.press(k); };
  await go(['ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'Enter']); // n
  await go(['ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']); // e
  await go(['ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'Enter']);               // b
  await go(['ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter']);            // e
  await go(['ArrowDown', 'ArrowRight', 'Enter']);                           // l
  assert.strictEqual(await kbText(), 'nebel');
  await page.waitForTimeout(500);
  assert.strictEqual(await page.locator('#results .card').count(), 3);
  assert.strictEqual(await focusedText(), 'l', 'focus stays on the keyboard');

  await page.keyboard.press('ArrowRight');
  assert.strictEqual(await focusedText(), 'Nebelküste', 'right edge jumps to results');
  await page.keyboard.press('ArrowLeft');
  assert.strictEqual(await focusedText(), 'l', 'left from first result column returns');

  await go(['Backspace', 'Backspace', 'Backspace', 'Backspace', 'Backspace']);
  await page.waitForTimeout(500);
  assert.strictEqual(await kbText(), '');
  assert.match(page.url(), /#\/search/, 'empty query stays on search page (TV)');

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.match(page.url(), /#\/home$/, 'Back leaves search');
  assert.ok(await page.locator('.jf-kb').isHidden(), 'keyboard hidden');

  assert.deepStrictEqual(errors, []);
  await browser.close();
  console.log('search: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
