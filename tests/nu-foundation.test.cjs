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
