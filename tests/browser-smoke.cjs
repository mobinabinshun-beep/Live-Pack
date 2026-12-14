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

    const runtimeSha = 'a'.repeat(40);
    await page.route('**/build-info.json*', async route => {
      const response = await route.fetch();
      const build = await response.json();
      Object.assign(build, {
        buildId: runtimeSha,
        packSha: runtimeSha,
        packCommit: runtimeSha,
        runtimeRepository: 'mobinabinshun-beep/Live-Pack',
        runtimeRef: 'main',
        runtimeCommit: runtimeSha,
        deploymentMode: 'SINGLE_CANONICAL_LIVE_PACK',
        runtimeMachineQa: {
          status: 'PASS',
          commit: runtimeSha,
          runIds: [49186613025, 49186613061],
          runUrls: [
            'https://github.com/mobinabinshun-beep/Live-Pack/actions/runs/49186613025',
            'https://github.com/mobinabinshun-beep/Live-Pack/actions/runs/49186613061'
          ]
        }
      });
      await route.fulfill({ response, body: JSON.stringify(build) });
    });
    await page.goto('http://127.0.0.1:4173/launcher.html', { waitUntil: 'domcontentloaded' });
    await page.locator('#tab-identities').click();
    await page.waitForSelector('#runtime-identity-list .identity-card');
    const runtimeIdentity = await page.locator('#runtime-identity-list .identity-card').innerText();
    assert.match(runtimeIdentity, /MAIN LIVE-PACK · RUNNING/);
    assert.match(runtimeIdentity, /0\.5\.8-gen1-random-mini-games/);
    assert.match(runtimeIdentity, /PASS · exact runtime SHA/);
    assert.ok(runtimeIdentity.includes(runtimeSha), 'runtime identity must expose the exact published Build ID and Pack SHA');
    assert.ok(runtimeIdentity.includes('49186613025') && runtimeIdentity.includes('49186613061'), 'runtime identity must expose both same-commit Machine QA runs');
    assert.equal(await page.locator('#runtime-identity-list a.identity-link').count(), 3, 'two Machine QA links and one exact source link should be visible');
    assert.equal(await page.locator('#candidate-identity-list .identity-card').count(), 0, 'archived candidates must not appear as parallel runtime choices');
    assert.match(await page.locator('#candidate-identity-empty').innerText(), /No parallel candidate runtime is published or selectable/);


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
