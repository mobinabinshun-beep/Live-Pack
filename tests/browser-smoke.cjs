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
    assert.ok(await page.locator('#pixel-canvas').isVisible(), 'Studio canvas should be available');

    await page.goto('http://127.0.0.1:4173/random-games.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#menu [data-game]');
    assert.equal(await page.locator('#menu [data-game]').count(), 4, 'four isolated mini-games should be available');
    await page.locator('#menu [data-game="tank"]').click();
    await page.waitForSelector('#play.active');
    assert.match((await page.locator('#game-title').textContent()) || '', /Tank/i);
    await page.locator('#pause').click();
    assert.match((await page.locator('#status').textContent()) || '', /Paused/i);
    await page.locator('#pause').click();
    await page.keyboard.press('Space');
    await page.locator('#exit').click();
    await page.waitForSelector('#menu:not(.hidden)');
    assert.equal(pageErrors.length, 0, 'browser runtime errors: ' + pageErrors.join(' | '));

    process.stdout.write('N.U browser smoke passed: Home menu, profile privacy scope, Bubble Hunt launch and Studio canvas.\n');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
