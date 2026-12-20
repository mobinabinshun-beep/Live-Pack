const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const inlineByMarker = (html, marker) => { const at=html.indexOf(marker); assert.ok(at>=0,'inline module marker: '+marker); const open=html.lastIndexOf('<script',at); const start=html.indexOf('>',open)+1; const end=html.indexOf('</script>',at); assert.ok(open>=0&&start>0&&end>at); return html.slice(start,end); };

test('Main menu exposes Settings first and nests audio controls inside it', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const menuStart = html.indexOf('id="menu-settings-group"');
  const profileStart = html.indexOf('id="menu-profile-group"');
  const settingsEnd = html.indexOf('</details>', menuStart);
  assert.ok(menuStart >= 0 && profileStart > menuStart, 'Settings must be the first menu group');
  assert.match(html, /id="menu-settings-group" open/);
  assert.ok(settingsEnd > menuStart && html.indexOf('id="menu-sound"', menuStart) < settingsEnd,
    'Audio settings must be inside the Settings group');
  assert.match(html, /id="menu-launcher" href="\.\/launcher\.html"/);
});

test('Wallet history is a read-only projection', () => {
  const wallet = require('../nu-wallet.js');
  const raw = { xp: 40, level: 2, mana: 3, hp: 8, transactions: [
    { id: 'a', at: '2026-01-01T00:00:00Z', title: 'Reward', deltas: { xp: 5 } }
  ] };
  const before = JSON.stringify(raw);
  const rows = wallet.assetHistory(raw, 'xp');
  assert.equal(rows.at(-1).balance, 40);
  assert.equal(JSON.stringify(raw), before);
});

test('Store items remain hidden until their gameplay prerequisites are met', () => {
  const wallet = require('../nu-wallet.js');
  const empty = wallet.storeEligibility({xp:0,hpPills:0,mana:0,arcaneShieldCharge:0,xCredits:0,nCredits:0,manaCapsules:1,upgrade:0});
  assert.deepEqual(empty,{hpCapsule:false,arcaneShield:false,manaCapacity:false,creditExchange:false,nbiCannon:false});
  assert.equal(wallet.storeEligibility({xp:10}).hpCapsule,true);
  assert.equal(wallet.storeEligibility({mana:10}).arcaneShield,true);
  assert.equal(wallet.storeEligibility({xCredits:1,manaCapsules:1}).manaCapacity,true);
  assert.equal(wallet.storeEligibility({xCredits:100}).creditExchange,true);
  assert.equal(wallet.storeEligibility({nCredits:1}).creditExchange,true);
  assert.equal(wallet.storeEligibility({nCredits:10,upgrade:0}).nbiCannon,true);
  assert.equal(wallet.storeEligibility({xCredits:1,manaCapsules:9}).manaCapacity,false);
  assert.equal(wallet.storeEligibility({nCredits:10,upgrade:9}).nbiCannon,false);
});

test('Exchange wallet projection excludes HP and non-exchangeable currency transactions', () => {
  const wallet = require('../nu-wallet.js');
  const root = {
    NU:{load:()=>({xp:4,mana:3,hp:8,hpPills:2,manaCapsules:1,xCredits:100,nCredits:1,
      transactions:[{id:'mixed',deltas:{hp:-1,hpPills:-1,xCredits:-1,nCredits:1,xp:2,mana:1}}]})},
    NUWallet:wallet,
    localStorage:{getItem:()=>null,setItem(){}},
    CustomEvent:class{constructor(type,init){this.type=type;this.detail=init&&init.detail;}},
    dispatchEvent(){}
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../nu-exchange-engines.js'),'utf8'),{window:root,Date,Map,Set,Object,Number,Array,String,Math,JSON});
  const projection = root.NUExchangeEngines.walletEngine.read();
  assert.ok(!projection.assets.some(asset=>['hp','hpPills','xCredits','nCredits'].includes(asset.key)));
  assert.deepEqual(Object.keys(projection.transactions[0].deltas).sort(),['mana','xp']);
});

test('Emergency visual QA keeps the world background neutral and ambient renderers disabled', () => {
  const index = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const css = fs.readFileSync(path.join(__dirname,'../nu-world.css'),'utf8');
  const engine = fs.readFileSync(path.join(__dirname,'../nu-background-engine.js'),'utf8');
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-graphics-runtime.js'),'utf8');
  const games = fs.readFileSync(path.join(__dirname,'../nu-games.js'),'utf8');
  assert.match(index,/data-nu-background-mode="emergency-blank"/);
  assert.match(index,/nu-background-engine\.js/);
  assert.match(engine,/world\.dataset\.nuBackgroundMode==="emergency-blank"/);
  assert.match(engine,/state="disabled"/);
  assert.match(engine,/assets\/nu-world-background\.svg/);
  assert.match(css,/\.world\[data-nu-background-mode="emergency-blank"\]/);
  assert.match(css,/background-image:none!important/);
  assert.match(runtime,/backgroundDisabled=!!\(background&&background\.state==="disabled"\)/);
  assert.match(runtime,/status\.state!=="disabled"/);
  assert.match(runtime,/none-emergency-blank/);
  assert.match(runtime,/NUDynamicLayers&&g\.NUDynamicLayers\.stop/);
  assert.match(runtime,/NUPixelWorld&&g\.NUPixelWorld\.setEnabled&&g\.NUPixelWorld\.setEnabled\(false\)/);
  assert.doesNotMatch(index,/nu-dynamic-layers\.js/);
  assert.doesNotMatch(index,/nu-pixel-world\.js/);
  assert.doesNotMatch(index,/id="world-canvas"|id="pixel-world"/);
  assert.match(games,/dataset\.nuBackgroundMode==="emergency-blank"/);
  assert.match(games,/NUGameWorldBackground/);
  assert.match(games,/engineCreated:!!state\.engine/);
});

test('Temporary gameplay loop remains a non-interactive 30-second QA preview', () => {
  const loop = fs.readFileSync(path.join(__dirname,'../gameplay-loop.html'),'utf8');
  assert.match(loop,/TEMPORARY VISUAL QA PREVIEW/);
  assert.match(loop,/DURATION=30000/);
  assert.match(loop,/aria-label="Non-interactive animated showcase/);
  assert.doesNotMatch(loop,/localStorage|sessionStorage|fetch\s*\(/);
  assert.match(loop,/background:#071018/);
});

test('Requested visual tier is capped by calibration and device limits', async () => {
  const events=[];
  const sandbox={
    navigator:{userAgent:'test',deviceMemory:4,hardwareConcurrency:8,connection:{saveData:false}},
    localStorage:{getItem:()=>JSON.stringify({quality:'ultra'})},
    CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},
    dispatchEvent:event=>events.push(event),
    addEventListener(){},
    Math, Number, Object, String, Date
  };
  sandbox.window=sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../nu-graphics-core.js'),'utf8'),sandbox);
  const profile=await sandbox.NUGraphicsCore.start({level:10});
  assert.equal(profile.level,5);
  assert.equal(profile.budget.level,5);
  assert.equal(events[0].type,'nu:graphics-profile');
});

test('Accessible image report is plain-language and single-language', () => {
  const gfx = require('../nu-graphics-analysis.js');
  const analysis = gfx.analyze(['#ffffff','#000000',null,'#ffffff'],2,2,{tileSize:2});
  const report = gfx.createHumanReport(analysis,{name:'Test artwork'});
  assert.match(report,/Plain-language reading/);
  assert.match(report,/Transparent pixels: 1/);
  assert.doesNotMatch(report,/[\u0600-\u06FF]/);
});

test('Player profile stays in local demo-preview scope without a file upload input', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-player-ui.js'),'utf8');
  const start = html.indexOf('id="profile-view"');
  assert.ok(start >= 0);
  const end = html.indexOf('<section id="', start + 10);
  const profile = html.slice(start, end < 0 ? undefined : end);
  assert.match(profile,/DEMO PREVIEW ONLY/);
  assert.doesNotMatch(profile,/type=["']file["']/i);
  assert.doesNotMatch(runtime,/nu-avatar-workshop-v1|nu-avatar-editor/);
  assert.doesNotMatch(runtime,/FileReader/);
});

test('Studio drawers are structurally balanced and bilingual labels are allowed', () => {
  const html = fs.readFileSync(path.join(__dirname,'../pixel-art-studio.html'),'utf8');
  assert.match(html,/id="import-resolution"/);
  assert.equal((html.match(/<details\b/g)||[]).length,(html.match(/<\/details>/g)||[]).length);
  assert.match(html,/Import size/);
  assert.doesNotMatch(html,/nu-sonification\.js/);
});

test('Shared audio graph is opt-in and provides bounded buses plus a limiter', async () => {
  let created=0,connections=0;
  class FakeNode {
    constructor(){this.gain={setTargetAtTime(){},value:0};this.frequency={value:0};this.threshold={value:0};this.knee={value:0};this.ratio={value:0};this.attack={value:0};this.release={value:0};}
    connect(){connections++} disconnect(){} start(){} stop(){if(this.onended)this.onended();}
  }
  class FakeAudioContext {
    constructor(){created++;this.currentTime=1;this.state='running';this.destination=new FakeNode();}
    createGain(){return new FakeNode()} createDynamicsCompressor(){return new FakeNode()} createOscillator(){return new FakeNode()}
    resume(){return Promise.resolve()}
  }
  const sandbox={AudioContext:FakeAudioContext,webkitAudioContext:null,localStorage:{getItem:()=>JSON.stringify({master:65,narration:70})},addEventListener(){},Math,Number,Object,Promise};
  sandbox.window=sandbox;
  const source=fs.readFileSync(path.join(__dirname,'../nu-engine.js'),'utf8');
  const start=source.indexOf('/* N.U shared opt-in audio graph');
  const end=source.indexOf('})(window);',start)+')(window);'.length;
  assert.ok(start>=0&&end>start);
  vm.runInNewContext(source.slice(start,end),sandbox);
  assert.equal(created,0,'audio context must not start before user action');
  assert.equal(sandbox.NUAudioMixer.getContext(),null);
  await sandbox.NUAudioMixer.previewTone(180,.2,'triangle');
  assert.equal(created,1);
  assert.ok(connections>=8);
});

test('Gameplay events are connected to opt-in audio cues and captions', () => {
  const games = fs.readFileSync(path.join(__dirname,'../nu-games.js'),'utf8');
  const engine = fs.readFileSync(path.join(__dirname,'../nu-engine.js'),'utf8');
  assert.match(games,/playCue\("pop"\)/);
  assert.match(games,/playCue\("collect"\)/);
  assert.match(games,/playCue\("fire"\)/);
  assert.match(engine,/nu:audio-caption/);
  assert.match(engine,/createDynamicsCompressor/);
  assert.match(engine,/assistive/);
});

test('Product player UI excludes retired avatar editor and legacy settings controls', () => {
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-player-ui.js'),'utf8');
  assert.doesNotMatch(runtime,/nu-avatar-workshop-v1|nu-avatar-editor/);
  assert.doesNotMatch(runtime,/applySettingsLocale|nu-high-contrast|nu-large-text/);
  assert.doesNotMatch(runtime,/downloadHumanReport|exportReport/);
});

test('Pixel Art Studio does not auto-start a legacy sonification or shared audio graph', () => {
  const studio = fs.readFileSync(path.join(__dirname,'../nu-pixel-art-studio.js'),'utf8');
  assert.doesNotMatch(studio,/NUSonification|NUAudioMixer/);
  assert.doesNotMatch(studio,/AudioContext\s*\(/);
});


test('Emergency-origin mini-games are integrated as a separate local-only Main experience', () => {
  const index = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const html = fs.readFileSync(path.join(__dirname,'../random-games.html'),'utf8');
  assert.match(index,/href="\.\/random-games\.html"/);
  assert.match(index,/Four additional pixel-art mini-games/);
  for (const id of ['race','tank','blocks','pong']) assert.match(html,new RegExp('data-game="'+id+'"'));
  assert.match(html,/id="random"/);
  assert.match(html,/key="nu-random-games-v1"/);
  assert.doesNotMatch(html,/nu-emergency-random-games|Emergency Pack|L2 candidate/);
  assert.doesNotMatch(html,/\bfetch\s*\(|XMLHttpRequest|WebSocket/);
  const script = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(script, 'mini-game runtime script exists');
  new vm.Script(script[1], { filename: 'random-games.html:inline-script' });
});


test('Procedural world audio stays silent until explicit activation and supports scene changes', async () => {
  let activations=0,connections=0,started=0,stopped=0;
  const context={
    sampleRate:22050,state:'running',currentTime:0,
    createBuffer(channels,length){return {getChannelData(){return new Float32Array(length)}};},
    createBufferSource(){return {buffer:null,loop:false,connect(){connections++},disconnect(){},start(){started++},stop(){stopped++}};},
    createBiquadFilter(){return {type:'lowpass',frequency:{value:0},Q:{value:0},connect(){connections++},disconnect(){}};},
    createGain(){return {gain:{value:0},connect(){connections++},disconnect(){}};},
    resume(){return Promise.resolve()},suspend(){return Promise.resolve()}
  };
  const sandbox={
    document:{hidden:false,addEventListener(){}},
    addEventListener(){},dispatchEvent(){},
    CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},
    NUAudioMixer:{
      async activate(){activations++;return context;},
      getContext(){return context;},
      connect(name,node){assert.ok(['ambience','music'].includes(name));node.connect({});return node;},
      playCue(){return Promise.resolve()}
    },
    Math,Promise,Object
  };
  sandbox.window=sandbox;
  const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  vm.runInNewContext(inlineByMarker(index,'/* N.U local-first procedural soundscape.'),sandbox);
  assert.equal(activations,0,'soundscape must not autoplay on page load');
  assert.equal(sandbox.NUAudioWorld.isEnabled(),false);
  await sandbox.NUAudioWorld.start('world');
  assert.equal(activations,1);
  assert.equal(sandbox.NUAudioWorld.isEnabled(),true);
  assert.equal(sandbox.NUAudioWorld.currentScene(),'world');
  assert.equal(started,2,'ambience and music loops should start');
  await sandbox.NUAudioWorld.setScene('mana');
  assert.equal(sandbox.NUAudioWorld.currentScene(),'mana');
  assert.ok(stopped>=2,'previous scene loops should be stopped before replacement');
  assert.ok(connections>=8);
  sandbox.NUAudioWorld.stop();
  assert.equal(sandbox.NUAudioWorld.isEnabled(),false);
});


test('Main menu has four RTL expandable categories and mini-games live under Games > Random Games', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(html,/id="nu-audio-dialog"/);
  const menu = html.slice(html.indexOf('<div class="menu-backdrop" id="menu">'),html.indexOf('<dialog id="nu-audio-dialog"'));
  assert.match(menu,/dir="rtl"/);
  for (const id of ['menu-profile-group','menu-player-group','menu-city-group','menu-games-group']) assert.match(menu,new RegExp('id="'+id+'"'));
  const games = menu.slice(menu.indexOf('id="menu-games-group"'));
  assert.match(games,/id="menu-random-games-group"/);
  assert.ok(games.includes('href="./random-games.html"'));
  assert.ok(games.includes("pixel-art-studio.html"));
  assert.doesNotMatch(html,/OPEN MINI-GAMES/);
  assert.match(menu,/id="menu-carino"/);
});

test('City library has an independent glass shelf and scrollable reading window', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const library = inlineByMarker(html,'/* Independent N.U City Library:');
  const css = fs.readFileSync(path.join(__dirname,'../nu-world.css'),'utf8');
  assert.match(html,/id="library-view"/);
  assert.match(html,/id="library-reading-window"/);
  assert.match(html,/id="library-page-content"/);
  assert.match(library,/function showBook/);
  assert.match(library,/function closeBook/);
  assert.match(css,/scroll-snap-type/);
  assert.match(library,/sim-pixel/);
});


test('Generation 1 progression automatically converts every 100 XP into one Level and one N Credit', () => {
  const wallet = require('../nu-wallet.js');
  const granted = wallet.grantXP({ level: 9, xp: 99, nCredits: 0, xCredits: 0 }, 1, { id: 'milestone-level-10' });
  assert.equal(granted.state.level, 10);
  assert.equal(granted.state.nCredits, 1);
  assert.equal(granted.state.xCredits, 0);
  assert.equal(granted.nCreditsEarned, 1);

  const started = wallet.beginWave({ level: 19, xp: 99, nCredits: 0, xCredits: 0 }, 'chaos');
  const earned = wallet.recordWaveDelta(started.state, 'xp', 1, 'GAME_REWARD', { successfulInteraction: true });
  assert.equal(earned.state.level, 20);
  assert.equal(earned.state.nCredits, 1);
  assert.equal(earned.state.xCredits, 0);
  const settled = wallet.settleWave(earned.state, 'completed');
  assert.ok(settled.transactions.some(tx => tx.asset === 'nCredits' && tx.signedAmount === 1));
});

test('N-U Casino XP settlement follows the same automatic Level-to-N progression', () => {
  const wallet = require('../nu-wallet.js');
  const result = wallet.settleWalletBet({ xp: 99, level: 4, nCredits: 0, xCredits: 0 }, 'xp', 1, 2, { roundId: 'casino-level-to-n' });
  assert.equal(result.ok, true);
  assert.equal(result.levelUps, 1);
  assert.equal(result.nCreditsEarned, 1);
  assert.equal(result.state.nCredits, 1);
  assert.equal(result.state.xCredits, 0);
  assert.ok(result.transactions.some(tx => tx.asset === 'nCredits' && tx.signedAmount === 1));
});

test('X and N exchange is explicit, reversible at 100-to-1, and idempotent', () => {
  const wallet = require('../nu-wallet.js');
  const toN = wallet.convertXCreditsToNCredit({ xCredits: 100, nCredits: 0 }, { id: 'convert-100-x' });
  assert.equal(toN.ok, true);
  assert.equal(toN.state.xCredits, 0);
  assert.equal(toN.state.nCredits, 1);
  const duplicate = wallet.convertXCreditsToNCredit(toN.state, { id: 'convert-100-x' });
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.reason, 'DUPLICATE_TRANSACTION');

  const toX = wallet.convertNCreditsToXCredits(toN.state, { id: 'convert-1-n-back' });
  assert.equal(toX.ok, true);
  assert.equal(toX.state.nCredits, 0);
  assert.equal(toX.state.xCredits, 100);
  const duplicateReverse = wallet.convertNCreditsToXCredits(toX.state, { id: 'convert-1-n-back' });
  assert.equal(duplicateReverse.ok, false);
  assert.equal(duplicateReverse.reason, 'DUPLICATE_TRANSACTION');
});

test('N-BI cannon has nine upgrade steps and each step reduces shot cost by one Mana', () => {
  const wallet = require('../nu-wallet.js');
  for (let level = 0; level <= 9; level++) {
    assert.equal(wallet.nbiShotCost({ upgrade: level }), 10 - level);
  }
  const upgraded = wallet.upgradeNbiCannon({ nCredits: 10, upgrade: 0 }, { id: 'nbi-upgrade-1' });
  assert.equal(upgraded.ok, true);
  assert.equal(upgraded.state.nCredits, 0);
  assert.equal(upgraded.upgrade, 1);
  assert.equal(upgraded.shotCost, 9);
  const maxed = wallet.upgradeNbiCannon({ nCredits: 100, upgrade: 9 }, { id: 'nbi-upgrade-max' });
  assert.equal(maxed.ok, false);
  assert.equal(maxed.reason, 'MAX_CANNON_UPGRADE');
});

test('N-BI shots spend the current upgrade cost and only successful shots count', () => {
  const wallet = require('../nu-wallet.js');
  const started = wallet.beginWave({ mana: 9, manaCapsules: 1, upgrade: 1 }, 'chaos');
  const registered = wallet.registerChaosTargets(started.state, ['target-1']);
  const shot = wallet.fireNbiShot(registered.state, 'target-1');
  assert.equal(shot.ok, true);
  assert.equal(shot.manaSpent, 9);
  assert.equal(shot.state.mana, 0);
  assert.equal(shot.state.activeWave.successfulInteractions, 1);
  assert.ok(shot.state.activeWave.neutralizedChaosTargetIds.includes('target-1'));

  const lowManaWave = wallet.beginWave({ mana: 8, manaCapsules: 1, upgrade: 1 }, 'chaos');
  const lowManaTargets = wallet.registerChaosTargets(lowManaWave.state, ['target-2']);
  const blocked = wallet.fireNbiShot(lowManaTargets.state, 'target-2');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'INSUFFICIENT_MANA');
  assert.equal(blocked.state.activeWave.successfulInteractions, 0);
  assert.ok(blocked.state.activeWave.pendingChaosTargetIds.includes('target-2'));
});

test('Mana capacity upgrade retains its existing one-X-credit and ten-Mana grant rule', () => {
  const wallet = require('../nu-wallet.js');
  const result = wallet.upgradeManaCapacity({ xCredits: 1, manaCapsules: 1, mana: 0 }, { id: 'mana-capacity-1' });
  assert.equal(result.ok, true);
  assert.equal(result.xCreditsSpent, 1);
  assert.equal(result.manaGranted, 10);
  assert.equal(result.state.manaCapsules, 2);
  assert.equal(result.state.mana, 10);
});

test('Chaos Attack always has ten target opportunities and keeps misses outside success count', () => {
  const games = fs.readFileSync(path.join(__dirname, '../nu-games.js'), 'utf8');
  assert.match(games, /const nextRoundLimit=10;/);
  assert.doesNotMatch(games, /Math\.min\(9,Math\.floor\(state\.save\.mana\/10\)\)/);
  assert.match(games, /completed_10_successful_interactions/);
  assert.match(games, /if\(!target\).*?miss/s);
});


test('Level-2 Arcane Shield plus level-2 N-BI fits ten successful shots inside nine Mana containers', () => {
  const wallet = require('../nu-wallet.js');
  const started = wallet.beginWave({
    mana: 90, manaCapsules: 9, upgrade: 2, arcaneShieldLevel: 2,
    arcaneShieldCharge: 0, arcaneShieldUsedWaveIds: []
  }, 'chaos');
  const charged = wallet.chargeArcaneShield(started.state, 'in_game');
  assert.equal(charged.ok, true);
  assert.equal(charged.state.mana, 80);
  assert.equal(charged.state.arcaneShieldCharge, 10);

  const ids = Array.from({ length: 10 }, (_, i) => 'shielded-target-' + i);
  const registered = wallet.registerChaosTargets(charged.state, ids);
  let current = registered.state;
  for (const id of ids) {
    const shot = wallet.fireNbiShot(current, id);
    assert.equal(shot.ok, true);
    assert.equal(shot.manaSpent, 8);
    current = shot.state;
  }
  assert.equal(current.mana, 0);
  assert.equal(current.activeWave.successfulInteractions, 10);
  assert.equal(current.arcaneShieldCharge, 10);

  const hit = wallet.resolveChaosHits(current, ['one-incoming-hit']);
  assert.equal(hit.absorbed, 1);
  assert.equal(hit.hpDamage, 0);
  assert.equal(hit.state.arcaneShieldCharge, 9);
  const settled = wallet.settleWave(hit.state, 'completed_10_successful_interactions');
  assert.equal(settled.wave.successfulInteractions, 10);
});


test('Exchange page exposes explicit reversible X/N conversion controls and labels N as highest denomination', () => {
  const html = fs.readFileSync(path.join(__dirname, '../exchange.html'), 'utf8');
  const runtime = fs.readFileSync(path.join(__dirname, '../nu-exchange.js'), 'utf8');
  assert.match(html, /100 X Credits = 1 N Credit/);
  assert.match(html, /id="convert-x-to-n"/);
  assert.match(html, /id="convert-n-to-x"/);
  assert.match(runtime, /convertXCreditsToNCredit/);
  assert.match(runtime, /convertNCreditsToXCredits/);
  assert.match(runtime, /renderCurrencyBalances/);
});


test('homepage keeps product copy, hides internal status, and separates publications from discovery', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.match(html, /id="quality-status" hidden aria-hidden="true"><\/div>/);
  assert.match(html, /<p>A lightweight interactive space for discovery, play and publications\.<\/p>/);
  assert.doesNotMatch(html, /Built to begin small|Future-generation concepts remain quarantined|Pixel Art Studio is a separate creative tool/);
  assert.match(html, /Four additional pixel-art mini-games are available to explore\. Their scores are stored locally and do not affect the shared Wallet\./);

  const publicationStart = html.indexOf('<h2>N.U PUBLICATIONS</h2>');
  const libraryStart = html.indexOf('<details class="glass public-library" id="nugs-public-library">', publicationStart);
  const libraryClose = html.indexOf(['</details>', '</section>'].join(String.fromCharCode(10)), libraryStart);
  const discoveryStart = html.indexOf('<h2>N.U DISCOVERY &amp; COMMUNITY</h2>');
  assert.ok(publicationStart >= 0 && libraryStart > publicationStart && libraryClose > libraryStart);
  assert.ok(discoveryStart > libraryClose, 'discovery and community links must sit outside Publications');
  const publicationIntro = html.slice(publicationStart, libraryStart);
  assert.doesNotMatch(publicationIntro, /Connected Creator Catalogue|<h3>N.U — Niroo Universe<\/h3>|N.U Public Index|Feedback & Community/);
  assert.ok(html.includes('publishing:{title:"Niroo Universe — Publishing Network"'));
  assert.match(html, /<h3>N.U Public Index<\/h3>/);
  assert.match(html, /<h3>Feedback & Community<\/h3>/);
});

test('NUGS public reading library contains 51 distinct source-verified entries and keeps source classes separate', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const start = html.indexOf('<details class="glass public-library" id="nugs-public-library">');
  const end = html.indexOf('</details>\n</section>', start);
  assert.ok(start >= 0 && end > start, 'public reading library must exist inside N.U Publications');
  const library = html.slice(start, end);
  const entries = library.match(/<article class="glass article library-entry">/g) || [];
  const links = [...library.matchAll(/<a class="text-btn" href="(https:\/\/medium\.com\/[^"]+)"/g)].map(match => match[1]);
  assert.equal(entries.length, 51, 'only the 51 source-verified work pages belong in this batch');
  assert.equal(links.length, 51);
  assert.equal(new Set(links).size, 51, 'source URLs must be unique');
  for (const label of [
    'N.U FOUNDATIONS &amp; WORLD · 17',
    'STORIES &amp; FICTION · 12',
    'STREET STARS · 1',
    'DARK APPLE · 6',
    'CATRINLAND · 12',
    'INDEPENDENT &amp; COMMUNITY · 3'
  ]) assert.ok(library.includes(label), 'missing separate source class: ' + label);
  for (const field of ['Creator / credit:', 'Publication date:', 'Language:', 'Work type:']) assert.ok(library.includes(field));
  assert.match(library,/does not reproduce full works or change authorship or rights/);
  assert.match(library,/Canon validation/);
  assert.match(library,/Date not confirmed/);
  assert.doesNotMatch(library,/Niroo Univere_N\.U/,'a connected catalogue must not be counted as a publication');
  const excluded = [
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/chat-gpt-engine-n-u-44f56f6d00d7',
    'https://medium.com/@Niroo.Universe.NU/binam-binshun-the-world-of-niroo-the-architect-of-a-heaven-yet-to-be-built-20587fdef570',
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/volume-ii-mana-biology-the-biological-foundations-of-life-mana-interaction-abstract-d1627f8c3d11',
    'https://medium.com/@Black.Fox.writes/niroo-univere-n-u-99081528028d'
  ];
  for (const url of excluded) assert.equal(library.includes(url), false, 'unverified or catalogue-only source must stay out: ' + url);
  for (const url of [
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/the-art-of-writing-without-dialogue-b19bf913ba86',
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/n-u-%CF%89-omegaverse-engine-book-64ca69e68620',
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/the-sacred-trees-of-niroo-00b035cf86fc',
    'https://medium.com/@The.World.of.Niroo.TWoN.N.C/the-foundational-framework-of-mana-studies-in-niroo-toward-a-unified-theory-of-magic-life-and-c5b4ff5b21ce',
    'https://medium.com/@Niroo.Universe.NU/the-world-of-niroo-lucifer-the-devil-chaos-76143ed7394a',
    'https://medium.com/@Black.Fox.writes/family-and-child-protection-laws-in-catrinland-64f7938af9f1',
    'https://medium.com/@Black.Fox.writes/the-value-of-peoples-mental-health-in-catrinland-712b7ce4d60d',
    'https://medium.com/@Black.Fox.writes/catrinland-citizenship-rights-5b73244c8a86',
    'https://medium.com/@Black.Fox.writes/the-laws-of-catrinland-fd332b1c1b93',
    'https://medium.com/@Black.Fox.writes/institutions-of-catrinland-e42323c2a3ac'
  ]) assert.ok(library.includes(url), 'verified source link must be included: ' + url);
  assert.match(html,/href="https:\/\/github\.com\/niroouniverse-creator\/N\.U-Public-Index"/);
  assert.ok(html.includes('publishing:{title:"Niroo Universe — Publishing Network"'), 'the City Library retains the Publishing Network reference');
  assert.doesNotMatch(html,/Connected Creator Catalogue — Black Fox writes/,'the source catalogue is not a standalone home publication card');
});
