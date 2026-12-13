const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  let browser;
  try {
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  const mark = message => process.stdout.write('[browser-smoke] '+message+'\\n');
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  mark('open main page');
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#menu-open');
  if (await page.locator('#intro-close').count()) await page.locator('#intro-close').click({ force: true });
  await page.click('#menu-open');
  await page.waitForSelector('#menu-settings');
  await page.click('#menu-settings');
  await page.waitForSelector('#nu-settings-dialog[open]');
  mark('settings and accessibility');
  await page.locator('[data-tab="accessibility"]').click();
  await page.locator('#nu-high-contrast').check();
  await page.locator('#nu-large-text').check();
  await page.locator('#nu-captions').check();
  await page.locator('[data-tab="options"]').click();
  const localeTitles = { en:'Settings', zh:'设置', hi:'सेटिंग्स', es:'Ajustes', pt:'Configurações', fr:'Paramètres', ja:'設定', fa:'تنظیمات', ar:'الإعدادات' };
  const localeLabels = { en:'Language', zh:'语言', hi:'भाषा', es:'Idioma', pt:'Idioma', fr:'Langue', ja:'言語', fa:'زبان', ar:'اللغة' };
  const captionLabels = { en:'Captions and text equivalents', zh:'显示字幕和文本替代内容', hi:'कैप्शन और पाठ विकल्प', es:'Mostrar subtítulos', pt:'Exibir legendas', fr:'Afficher les sous-titres', ja:'字幕とテキストによる代替情報', fa:'زیرنویس و معادل متنی', ar:'التسميات التوضيحية والبدائل النصية' };
  const volumeNames = { en:'Master', zh:'主音量', hi:'मुख्य', es:'Principal', pt:'Principal', fr:'Principal', ja:'マスター', fa:'اصلی', ar:'رئيسي' };
  const qualityLabels = { en:'Automatic', zh:'自动', hi:'स्वचालित', es:'Automático', pt:'Automático', fr:'Automatique', ja:'自動', fa:'خودکار', ar:'تلقائي' };
  const qualityFieldLabels = { en:'Quality profile', zh:'质量配置', hi:'गुणवत्ता प्रोफ़ाइल', es:'Perfil de calidad', pt:'Perfil de qualidade', fr:'Profil de qualité', ja:'品質プロファイル', fa:'نمایهٔ کیفیت', ar:'ملف الجودة' };
  for (const [locale, title] of Object.entries(localeTitles)) {
    await page.locator('#nu-language').selectOption(locale);
    assert.equal((await page.locator('#nu-settings-title').textContent()).trim(), title, 'Settings title for '+locale);
    assert.equal(await page.locator('.nu-home-language').evaluate(el => el.firstChild.textContent.trim()), localeLabels[locale], 'home language label for '+locale);
    const captionLabel = await page.locator('#nu-captions').locator('xpath=..').textContent();
    assert.ok(captionLabel.includes(captionLabels[locale]), 'caption preference for '+locale);
    await page.locator('[data-tab="audio"]').click();
    const audioLabel = await page.locator('#nu-audio-controls label').first().textContent();
    assert.ok(audioLabel.includes(volumeNames[locale]), 'audio mixer label for '+locale);
    await page.locator('[data-tab="visuals"]').click();
    const qualityLabel = await page.locator('#nu-quality option[value="auto"]').textContent();
    assert.ok(qualityLabel.includes(qualityLabels[locale]), 'visual quality option for '+locale);
    const qualityFieldLabel = await page.locator('#nu-quality').evaluate(el => el.parentElement.firstChild.textContent.trim());
    assert.equal(qualityFieldLabel, qualityFieldLabels[locale], 'visual quality field for '+locale);
    await page.locator('[data-tab="options"]').click();
    assert.equal(await page.locator('html').getAttribute('dir'), ['fa','ar'].includes(locale) ? 'rtl' : 'ltr');
  }
  await page.locator('#nu-language').selectOption('en');
  assert.equal((await page.locator('#nu-settings-title').textContent()).trim(), 'Settings');
  await page.locator('button[value="close"]').last().click();
  await page.click('#menu-close');
  mark('avatar editor');
  await page.click('#menu-open');
  await page.click('#menu-profile');
  await page.waitForSelector('#nu-avatar-editor');
  await page.locator('#nu-avatar-species').selectOption('centaur');
  await page.locator('#nu-avatar-body').selectOption('strong');
  await page.locator('#nu-avatar-turn').fill('90');
  await page.locator('#nu-avatar-paint-pad').click({ position: { x: 120, y: 140 } });
  await page.locator('#nu-accessory-pin').click();
  const avatar = await page.evaluate(() => JSON.parse(localStorage.getItem('nu-avatar-workshop-v1') || '{}'));
  assert.equal(avatar.species, 'centaur');
  assert.ok(avatar.accessory && avatar.accessory.paths.length > 0);

  mark('wallet isolation');
  await page.locator('#demo-profile-close').click();
  await page.click('#menu-open');
  await page.click('#menu-settings');
  await page.waitForSelector('#nu-settings-dialog[open]');
  await page.locator('[data-tab="wallet"]').click();
  const walletBefore = await page.evaluate(() => localStorage.getItem('nu-world-save-v1'));
  await page.locator('#nu-calc-expression').fill('12 * 4 + 3');
  await page.locator('#nu-calc-run').click();
  assert.equal(await page.locator('#nu-calc-result').textContent(), '51');
  const walletAfter = await page.evaluate(() => localStorage.getItem('nu-world-save-v1'));
  assert.equal(walletAfter, walletBefore, 'scratch calculator must not mutate Wallet save');
  await page.locator('button[value="close"]').last().click();

  mark('pixel studio report and sonification');
  await page.goto('http://127.0.0.1:4173/pixel-art-studio.html', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#pixel-canvas');
  assert.ok(await page.locator('.tool-subdrawer').count() >= 4);
  await page.locator('#desktop-tools-toggle').click();
  assert.equal(await page.locator('#desktop-tools-toggle').getAttribute('aria-expanded'), 'true');
  await page.locator('#analysis-read-report').evaluate(el => el.click());
  assert.match(await page.locator('#analysis-report-text').textContent(), /Dimensions/);
  await page.locator('#pixel-canvas').click({ position: { x: 12, y: 12 } });
  assert.ok(await page.evaluate(() => !!window.NUSonification && !!window.NUAudioMixer), 'shared audio and sonification engines must load');
  await page.locator('#sonify-artwork').evaluate(el => el.click());
  await page.waitForFunction(() => {
    const text = document.getElementById('sonify-status')?.textContent || '';
    return text.includes('Preparing') || text.includes('Audio engine unavailable') || text.includes('Could not play audio') || text.includes('Played');
  }, null, { timeout: 5000 }).catch(async error => {
    console.error('Sonification status:', await page.locator('#sonify-status').textContent());
    console.error('Browser page errors:', pageErrors);
    throw error;
  });
  await page.locator('#sonify-stop').evaluate(el => el.click());
  assert.match(await page.locator('#sonify-status').textContent(), /Playback stopped/);
  assert.equal(pageErrors.length, 0, 'browser runtime errors: ' + pageErrors.join(' | '));
  process.stdout.write('N.U browser smoke passed: Settings, locale direction, avatar pinning, Wallet isolation, Studio report and sonification.\n');
  } finally { if (browser) await browser.close().catch(() => {}); }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
