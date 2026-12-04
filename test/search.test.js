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

  assert.deepStrictEqual(errors, []);
  await browser.close();
  console.log('search: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });
