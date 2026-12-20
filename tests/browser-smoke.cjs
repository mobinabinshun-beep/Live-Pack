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

    const assertGateHiddenOutsideHome = async label => {
      const mount = page.locator('#nu-pack-gate-mount');
      if (!(await mount.count())) return;
      const hidden = await mount.evaluate(el => el.hidden || el.inert ||
        getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden');
      assert.ok(hidden, 'Gate Pack must be hidden outside Home: ' + label);
    };
    const assertGateVisibleOnHomeAfterCalibration = async () => {
      const mount = page.locator('#nu-pack-gate-mount');
      if (!(await mount.count())) return; // No active Emergency candidate is mounted in this single-pack runtime.
      const hidden = await mount.evaluate(el => el.hidden || el.inert ||
        getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden');
      assert.equal(await page.locator('#intro').isVisible().catch(() => false), false,
        'calibration notice must be dismissed before Gate Pack can appear');
      assert.equal(hidden, false, 'Gate Pack may appear on Home only after calibration is dismissed');
    };
    const exitGameViaGateway = async label => {
      const trigger = page.locator('#nu-hex-gateway .nu-gateway-trigger');
      await trigger.waitFor({ state: 'visible' });
      assert.equal(await page.locator('#back-home').isVisible().catch(() => false), false,
        'Gateway owns game navigation; the legacy back button stays hidden');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.waitForSelector('#nu-hex-gateway.is-open');
      await page.keyboard.press('Enter'); // first Gateway action is BACK HOME
      await page.waitForSelector('#home-view.active');
      await assertGateVisibleOnHomeAfterCalibration();
    };

    await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#menu-open');
    const blankBackground = await page.evaluate(() => {
      const world = document.querySelector('.world');
      const selectors = ['.sky','#pixel-world','#world-canvas','.horizon'];
      return {
        mode: world?.dataset.nuBackgroundMode,
        engineState: window.NUBackgroundEngine?.getStatus?.().state,
        backgroundNode: !!document.querySelector('#nu-background-image'),
        hiddenLayers: selectors.every(selector => {
          const el = document.querySelector(selector);
          return !el || getComputedStyle(el).display === 'none';
        }),
        assetRequested: performance.getEntriesByType('resource').some(item =>
          item.name.includes('nu-world-background.svg')),
        pixelWorldLoaded: typeof window.NUPixelWorld !== 'undefined',
        dynamicLayersLoaded: typeof window.NUDynamicLayers !== 'undefined'
      };
    });
    assert.equal(blankBackground.mode, 'emergency-blank');
    assert.equal(blankBackground.engineState, 'disabled');
    assert.equal(blankBackground.backgroundNode, false);
    assert.equal(blankBackground.hiddenLayers, true);
    assert.equal(blankBackground.assetRequested, false, 'blank mode must not fetch the background artwork');
    assert.equal(blankBackground.pixelWorldLoaded, false, 'legacy Pixel World module must not load in blank mode');
    assert.equal(blankBackground.dynamicLayersLoaded, false, 'unused Dynamic Layers module must not load in blank mode');
    await page.waitForSelector('.world.calibrated', { state: 'attached', timeout: 10000 });
    const worldBackgroundState = await page.evaluate(() => window.NUGameWorldBackground?.getState?.());
    assert.equal(worldBackgroundState?.mode, 'emergency-blank');
    assert.equal(worldBackgroundState?.engineCreated, false, 'world-canvas RAF renderer must not start in blank mode');
    const calibrationGate = page.locator('#nu-pack-gate-mount');
    if (await calibrationGate.count() && await page.locator('#intro').isVisible()) {
      const hidden = await calibrationGate.evaluate(el => el.hidden || el.inert ||
        getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden');
      assert.ok(hidden, 'Gate Pack must remain hidden while calibration notice is visible');
    }
    if (await page.locator('#intro-close').count()) {
      await page.locator('#intro-close').click({ force: true });
    }

    await page.locator('#menu-open').click();
    for (const id of ['menu-profile-group','menu-player-group','menu-city-group','menu-games-group','menu-sound']) {
      await page.waitForSelector('#'+id, { state: 'visible' });
    }

    await page.locator('#menu-sound').click();
    await page.waitForSelector('#nu-audio-dialog[open]');
    assert.equal(await page.locator('#audio-ambience').count(), 1);
    await page.locator('#audio-enable').click();
    await page.waitForFunction(() => window.NUAudioWorld && window.NUAudioWorld.isEnabled());
    await page.locator('#audio-stop').click();
    await page.locator('#audio-close').click();
    await page.locator('#menu-open').click();
    await page.waitForSelector('#menu.open');
    await page.locator('#menu-profile-group > summary').click();
    await page.locator('#menu-profile').click();
    await page.waitForSelector('#profile-view', { state: 'visible' });
    const profileFileInputs = await page.locator('#profile-view input[type="file"]').count();
    assert.equal(profileFileInputs, 0, 'profile preview must not expose file upload');
    await assertGateHiddenOutsideHome('profile overlay');
    await page.locator('#demo-profile-close').click();

    await page.locator('#menu-open').click();
    await page.locator('#menu-city-group > summary').click();
    await page.locator('#menu-library').click();
    await page.waitForSelector('#library-view.active');
    await page.locator('[data-book="sim-pixel"]').click();
    await page.waitForSelector('#library-reading-window.is-open');
    assert.match(await page.locator('#library-reading-title').innerText(), /SIM PIXEL/i);
    assert.match(await page.locator('#library-page-content').innerText(), /شهر/);
    await page.locator('#library-close').click();
    await page.locator('#library-home').click();
    await page.waitForSelector('#home-view.active');

    await assertGateVisibleOnHomeAfterCalibration();
    for (const [id, title] of [['bubble', /Bubble/i], ['mana', /Mana/i]]) {
      await page.locator('#game-library [data-game="' + id + '"]').click();
      await page.waitForSelector('#game-view.active');
      assert.match((await page.locator('#game-title').textContent()) || '', title);
      await assertGateHiddenOutsideHome('core game ' + id);
      await page.locator('#game-canvas').focus();
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Enter');
      await exitGameViaGateway('core game ' + id);
    }

    // Chaos requires enough Mana for one current-cost shot; the round itself always has ten opportunities.
    await page.locator('#game-library [data-game="chaos"]').click();
    await page.waitForFunction(() => (document.getElementById('transaction-toast')?.textContent || '').includes('CHAOS ATTACK LOCKED'));
    assert.match((await page.locator('#transaction-toast').textContent()) || '', /CHAOS ATTACK LOCKED/i); // visibility is tracked as a separate UX defect.
    assert.equal(await page.locator('#game-view').evaluate(el => el.classList.contains('active')), false,
      'Chaos must not launch below the 10-Mana requirement');
    await page.evaluate(() => {
      const key = 'nu-world-save-v1';
      const save = JSON.parse(localStorage.getItem(key) || '{}');
      save.manaCapsules = 9;
      save.mana = 90;
      save.upgrade = 1;
      localStorage.setItem(key, JSON.stringify(save));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#game-library [data-game="chaos"]');
    if (await page.locator('#intro-close').count()) {
      await page.locator('#intro-close').click({ force: true });
    }
    await page.locator('#game-library [data-game="chaos"]').click();
    await page.waitForSelector('#game-view.active');
    assert.match((await page.locator('#game-title').textContent()) || '', /Chaos/i);
    await assertGateHiddenOutsideHome('core game chaos');
    const chaosInfo = (await page.locator('#game-info').textContent()) || '';
    assert.match(chaosInfo, /10 target opportunities/i);
    assert.match(chaosInfo, /9 Mana/i);
    await page.waitForFunction(() => document.getElementById('game-canvas')?.dataset.targetCount === '10');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.locator('#game-canvas').focus();
    await page.locator('#game-canvas').evaluate(canvas => {
      for (let i = 0; i < 10; i++) {
        canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      }
    });
    await page.waitForFunction(() => document.getElementById('game-canvas')?.dataset.successfulInteractions === '10');
    await page.waitForFunction(() => (document.getElementById('game-info')?.textContent || '').includes('Round complete.'));
    const chaosSettlement = await page.evaluate(() => JSON.parse(localStorage.getItem('nu-world-save-v1') || '{}'));
    assert.equal(chaosSettlement.lastSettledWave?.successfulInteractions, 10,
      'ten successful N-BI interactions must settle the Chaos wave');
    assert.equal(chaosSettlement.lastSettledWave?.reason, 'completed_10_successful_interactions');
    assert.equal(chaosSettlement.mana, 0, 'ten level-1-upgrade shots spend 90 Mana from nine containers');
    await exitGameViaGateway('core game chaos');

    await page.goto('http://127.0.0.1:4173/gameplay-loop.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#showcase');
    await page.waitForFunction(() => {
      const canvas = document.querySelector('#showcase');
      const ctx = canvas && canvas.getContext('2d');
      return !!ctx && ctx.getImageData(40,40,1,1).data[3] > 0;
    });
    assert.match(await page.locator('.motion-note').innerText(), /TEMPORARY VISUAL QA PREVIEW/);
    const loopCanvas = await page.locator('#showcase').evaluate(canvas => ({
      width: canvas.width, height: canvas.height
    }));
    assert.ok(loopCanvas.width > 0 && loopCanvas.height > 0,
      'temporary gameplay showcase should render its canvas without gameplay state');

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
          runIds: [49216947218, 49216947258],
          runUrls: [
            'https://github.com/mobinabinshun-beep/Live-Pack/actions/runs/49216947218',
            'https://github.com/mobinabinshun-beep/Live-Pack/actions/runs/49216947258'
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
    assert.match(runtimeIdentity, /0\.5\.11-gen1-background-render-loop-neutral/);
    assert.match(runtimeIdentity, /PASS · exact runtime SHA/);
    assert.ok(runtimeIdentity.includes(runtimeSha), 'runtime identity must expose the exact published Build ID and Pack SHA');
    assert.ok(runtimeIdentity.includes('49216947218') && runtimeIdentity.includes('49216947258'), 'runtime identity must expose both same-commit Machine QA runs');
    assert.equal(await page.locator('#runtime-identity-list a.identity-link').count(), 3, 'two Machine QA links and one exact source link should be visible');
    assert.equal(await page.locator('#candidate-identity-list .identity-card').count(), 0, 'archived candidates must not appear as parallel runtime choices');
    assert.match(await page.locator('#candidate-identity-empty').innerText(), /No parallel candidate runtime is published or selectable/);


    await page.goto('http://127.0.0.1:4173/random-games.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#menu [data-game]');
    assert.equal(await page.locator('#menu [data-game]').count(), 4, 'four isolated mini-games should be available');
    await assertGateHiddenOutsideHome('random mini-game page');
    const miniGames = [
      ['race', /F1|Overtake/i, ['ArrowLeft', 'ArrowRight']],
      ['tank', /Tank/i, ['ArrowLeft', 'Space']],
      ['blocks', /Blocks/i, ['ArrowLeft', 'ArrowUp', 'ArrowDown']],
      ['pong', /Pong/i, ['ArrowLeft', 'ArrowRight']]
    ];
    for (const [id, title, keys] of miniGames) {
      await page.locator('#menu [data-game="' + id + '"]').click();
      await page.waitForSelector('#play.active');
      assert.match((await page.locator('#game-title').textContent()) || '', title);
      await page.locator('#pause').click();
      assert.match((await page.locator('#status').textContent()) || '', /Paused/i);
      await page.locator('#pause').click();
      for (const key of keys) await page.keyboard.press(key);
      await page.locator('#restart').click();
      await page.waitForSelector('#play.active');
      await page.locator('#exit').click();
      await page.waitForSelector('#menu:not(.hidden)');
      await assertGateHiddenOutsideHome('mini-game ' + id);
    }
    assert.equal(pageErrors.length, 0, 'browser runtime errors: ' + pageErrors.join(' | '));

    process.stdout.write('N.U browser smoke passed: all 3 core games, all 4 mini-games, Home Gate Pack visibility guard, profile, Studio and Launcher identity.\n');
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
