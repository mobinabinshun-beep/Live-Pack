const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const inlineByMarker = (html, marker) => { const at=html.indexOf(marker); assert.ok(at>=0,'inline module marker: '+marker); const open=html.lastIndexOf('<script',at); const start=html.indexOf('>',open)+1; const end=html.indexOf('</script>',at); assert.ok(open>=0&&start>0&&end>at); return html.slice(start,end); };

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

test('Main world keeps the canonical SVG as the sole active background', () => {
  const index = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const engine = fs.readFileSync(path.join(__dirname,'../nu-background-engine.js'),'utf8');
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-graphics-runtime.js'),'utf8');
  assert.match(index,/nu-background-engine\.js/);
  assert.match(engine,/assets\/nu-world-background\.svg/);
  assert.match(runtime,/visualOverlays:"svg-only"/);
  assert.match(runtime,/NUDynamicLayers&&g\.NUDynamicLayers\.stop/);
  assert.match(runtime,/NUPixelWorld&&g\.NUPixelWorld\.setEnabled&&g\.NUPixelWorld\.setEnabled\(false\)/);
  assert.match(runtime,/world\.style\.background="radial-gradient/);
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
