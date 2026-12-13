const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(15000);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#menu-open');
    if (await page.locator('#intro-close').count()) {
      await page.locator('#intro-close').click({ force: true });
    }

    await page.locator('#menu-open').click();
    for (const id of ['menu-profile','menu-bubble','menu-mana','menu-chaos']) {
      await page.waitForSelector('#'+id, { state: 'visible' });
    }

    await page.locator('#menu-profile').click();
    await page.waitForSelector('#profile-view', { state: 'visible' });
    const profileFileInputs = await page.locator('#profile-view input[type="file"]').count();
    assert.equal(profileFileInputs, 0, 'profile preview must not expose file upload');
    await page.locator('#demo-profile-close').click();

    await page.locator('#game-library [data-game="bubble"]').click();
    await page.waitForSelector('#game-view', { state: 'visible' });
    assert.match((await page.locator('#game-title').textContent()) || '', /Bubble/i);
    await page.goto('http://127.0.0.1:4173/pixel-art-studio.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#pixel-canvas', { state: 'visible' });
    await page.locator('#pixel-canvas').click({ position: { x: 12, y: 12 } });
    const toolsOpen = await page.locator('body').evaluate(el => el.classList.contains('nu-desktop-tools-open'));
    if (!toolsOpen) await page.locator('#desktop-tools-toggle').click();
    await page.locator('body').waitFor({ state: 'visible' });
    assert.equal(await page.locator('body').evaluate(el => el.classList.contains('nu-desktop-tools-open')), true);
    await page.locator('#export-svg').waitFor({ state: 'visible' });
    assert.ok(await page.locator('#export-svg').isEnabled(), 'SVG export should be available');
    await page.locator('#export-svg').click();
    await page.waitForFunction(() => {
      const status = document.getElementById('studio-status')?.textContent || '';
      return status.includes('SVG file prepared') || status.includes('SVG file is ready');
    });
    assert.match(await page.locator('#studio-status').textContent(), /SVG file prepared|SVG file is ready/);
    assert.equal(pageErrors.length, 0, 'browser runtime errors: ' + pageErrors.join(' | '));

    process.stdout.write('N.U browser smoke passed: Home menu, profile privacy scope, Bubble Hunt launch, Studio canvas and SVG export.\n');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
