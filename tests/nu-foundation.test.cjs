const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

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

test('Sonification maps valid colors and rejects malformed artwork', async () => {
  class FakeNode {
    constructor(){ this.frequency={setValueAtTime(){}}; this.gain={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}}; this.pan={value:0}; }
    connect(){} start(){} stop(){}
  }
  class FakeAudioContext {
    constructor(){ this.currentTime=0; this.state='running'; this.destination={}; }
    createOscillator(){ return new FakeNode(); }
    createGain(){ return new FakeNode(); }
    createStereoPanner(){ return new FakeNode(); }
    resume(){ return Promise.resolve(); }
  }
  const sandbox={AudioContext:FakeAudioContext, window:null, Math, Number, Array, TypeError};
  sandbox.window=sandbox;
  const studioSource=fs.readFileSync(path.join(__dirname,'../nu-pixel-art-studio.js'),'utf8');
  const begin=studioSource.indexOf('/* N.U Sonification module begin */');
  const finish=studioSource.indexOf('/* N.U Sonification module end */');
  assert.ok(begin>=0&&finish>begin,'embedded sonification module markers exist');
  const moduleSource=studioSource.slice(begin+'/* N.U Sonification module begin */'.length,finish);
  vm.runInNewContext(moduleSource,sandbox);
  const api=sandbox.NUSonification;
  assert.ok(api.colorToTone('#ffffff') > api.colorToTone('#000000'));
  assert.throws(()=>api.playPixels(['bad'],1,1),/Invalid pixel artwork/);
  const pixels=Array.from({length:400},(_,i)=>i%3?'#336699':null);
  const result=await api.playPixels(pixels,20,20,{volume:.2});
  assert.ok(result.events>0 && result.events<=96);
  assert.ok(result.duration>0);
  api.stop();
});

test('The main world loads only the canonical SVG background layer', () => {
  const index = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const engine = fs.readFileSync(path.join(__dirname,'../nu-background-engine.js'),'utf8');
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-graphics-runtime.js'),'utf8');
  const styles = fs.readFileSync(path.join(__dirname,'../nu-world.css'),'utf8');
  assert.match(index,/nu-background-engine\.js/);
  assert.doesNotMatch(index,/nu-dynamic-layers\.js|nu-pixel-world\.js/);
  assert.match(engine,/assets\/nu-world-background\.svg/);
  assert.match(runtime,/visualOverlays:"svg-only"/);
  assert.match(styles,/\.world>#pixel-world.*display:none!important/s);
  assert.match(styles,/\.world>\.nu-world-background>img\{object-fit:cover!important/);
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

test('Pixel avatar exposes local species, body, voice and pinned SVG accessory controls', () => {
  const html = fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-player-ui.js'),'utf8');
  for (const id of ['nu-avatar-editor','nu-avatar-species','nu-avatar-body','nu-avatar-hair','nu-avatar-beard','nu-avatar-glasses','nu-avatar-outfit','nu-avatar-paint-pad','nu-accessory-pin','nu-avatar-export','nu-avatar-frequency','nu-avatar-volume']) {
    assert.ok(html.includes('id="'+id+'"'), 'missing avatar control '+id);
  }
  assert.match(runtime,/nu-avatar-workshop-v1/);
  assert.match(runtime,/safePath/);
  assert.match(runtime,/localStorage\.setItem\(KEY/);
});

test('Studio tools are nested drawers and its visible UI contains no stray Persian text', () => {
  const html = fs.readFileSync(path.join(__dirname,'../pixel-art-studio.html'),'utf8');
  assert.match(html,/tool-subdrawer/);
  assert.equal((html.match(/<details\b/g)||[]).length,(html.match(/<\/details>/g)||[]).length);
  assert.doesNotMatch(html,/[\u0600-\u06FF]/);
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

test('Settings locale catalog covers all nine supported languages and switches visible labels', () => {
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-player-ui.js'),'utf8');
  for (const locale of ['en','zh','hi','es','pt','fr','ja','fa','ar']) assert.match(runtime,new RegExp('^\\s+'+locale+':', 'm'));
  assert.match(runtime,/function applySettingsLocale\\(lang,dialog\\)/);
  assert.match(runtime,/applySettingsLocale\\(state.language,dialog\\)/);
  assert.match(runtime,/localeCopy\\[state.language\\]/);
});

test('Settings exposes contrast, large text and caption preferences', () => {
  const runtime = fs.readFileSync(path.join(__dirname,'../nu-player-ui.js'),'utf8');
  assert.match(runtime,/nu-high-contrast/);
  assert.match(runtime,/nu-large-text/);
  assert.match(runtime,/nu-audio-caption/);
  assert.match(runtime,/nu-wallet-history/);
});

test('Pixel Art Studio uses shared audio buses and saved accessibility preferences', () => {
  const studio = fs.readFileSync(path.join(__dirname,'../nu-pixel-art-studio.js'),'utf8');
  assert.match(studio,/NUAudioMixer\.activate/);
  assert.match(studio,/NUAudioMixer\.connect\("assistive"/);
  assert.match(studio,/prefs\.highContrast/);
  assert.match(studio,/prefs\.reducedMotion/);
});
