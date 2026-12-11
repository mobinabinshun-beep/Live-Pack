"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const games=fs.readFileSync(require.resolve("../nu-games.js"),"utf8");

test("a full Mana capsule stays full instead of wrapping to zero",()=>{
 assert.match(games,/mana=Math\.min\(10,state\.save\.mana\)/);
 assert.doesNotMatch(games,/mana=state\.save\.mana%10/);
});

test("empty Mana containers remain visible and refillable",()=>{
 assert.match(games,/\$\("mana-fill"\)\.parentElement\.hidden=false/);
 assert.match(games,/\$\("mana-capsules"\)\.hidden=state\.save\.manaCapsules<1/);
});

test("the drain animation follows a successful, persisted N-BI shot",()=>{
 const start=games.indexOf("const shot=NUWallet.fireNbiShot");
 const persisted=games.indexOf("if(!persistWalletState(shot.state))",start);
 const drain=games.indexOf("animateManaContainerDrain()",persisted);
 assert.ok(start>=0&&persisted>start&&drain>persisted);
});

test("the drain animation follows a successful, persisted shield charge",()=>{
 const start=games.indexOf("const result=NUWallet.chargeArcaneShield");
 const persisted=games.indexOf("if(!persistWalletState(result.state))",start);
 const drain=games.indexOf("animateManaContainerDrain()",persisted);
 assert.ok(start>=0&&persisted>start&&drain>persisted);
});
