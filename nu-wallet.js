/* N.U Generation 1 — local wallet rules and transaction ledger. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.NUWallet=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const MAX_HP=10,HP_PILL_COST=10,MAX_TRANSACTIONS=24;
  function isHealthAssetKey(key){return typeof key==="string"&&/^(?:hp|health)/i.test(key);}
  const assetRegistry=new Map();
  const gameAssetRegistry=new Map();
  function registerAsset(definition){
    if(!definition||typeof definition.key!=="string"||!/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/.test(definition.key))return false;
    assetRegistry.set(definition.key,{key:definition.key,label:String(definition.label||definition.key).slice(0,48),unit:String(definition.unit||"").slice(0,16),group:String(definition.group||"game").slice(0,32),precision:Number.isInteger(definition.precision)?Math.max(0,Math.min(8,definition.precision)):0});return true;
  }
  function registerGameAssets(gameId,keys){if(typeof gameId!=="string"||!Array.isArray(keys))return false;gameAssetRegistry.set(gameId.toLowerCase(),new Set(keys.filter(k=>typeof k==="string")));return true;}
  const number=(value,fallback,min=0,max=Number.MAX_SAFE_INTEGER)=>{
    const n=Number(value);
    return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
  };
  function normalizeSave(raw){
    const source=raw&&typeof raw==="object"?raw:{};
    const next=Object.assign({xp:0,level:1,mana:0,xCredits:0,nCredits:0,upgrade:0,hp:10,hpPills:0,manaCapsules:1,arcaneShieldCharge:0,arcaneShieldLevel:1,arcaneShieldPrepared:false,arcaneShieldUsedWaveIds:[],casinoCredits:100,transactions:[],rewardIds:[],nonExchangeableAssets:[],activeWave:null,settledWaveIds:[],casinoRoundIds:[]},source);
    next.xp=Math.floor(number(next.xp,0))%100;
    next.level=number(next.level,1,1);
    next.manaCapsules=number(next.manaCapsules,1,1,9);
    next.mana=number(next.mana,0,0,next.manaCapsules*10);
    next.arcaneShieldCharge=number(next.arcaneShieldCharge,0,0,10);
    next.arcaneShieldLevel=number(next.arcaneShieldLevel,1,1,2);
    next.arcaneShieldPrepared=next.arcaneShieldPrepared===true;
    next.arcaneShieldUsedWaveIds=Array.isArray(next.arcaneShieldUsedWaveIds)?next.arcaneShieldUsedWaveIds.filter(v=>typeof v==="string").slice(-500):[];
    next.hp=number(next.hp,10,0,MAX_HP);
    next.hpPills=number(next.hpPills,0);
    next.casinoCredits=number(next.casinoCredits,100,0,1000000000);
    next.xCredits=number(next.xCredits,0);
    next.nCredits=number(next.nCredits,0);
    next.upgrade=number(next.upgrade,0,0,9);
    next.transactions=Array.isArray(next.transactions)?next.transactions.slice(-MAX_TRANSACTIONS):[];
    next.rewardIds=Array.isArray(next.rewardIds)?next.rewardIds.filter(v=>typeof v==="string").slice(-500):[];
    next.settledWaveIds=Array.isArray(next.settledWaveIds)?next.settledWaveIds.filter(v=>typeof v==="string").slice(-500):[];
    next.casinoRoundIds=Array.isArray(next.casinoRoundIds)?next.casinoRoundIds.filter(v=>typeof v==="string").slice(-500):[];
    next.activeWave=next.activeWave&&typeof next.activeWave==="object"?next.activeWave:null;
    if(next.activeWave){next.activeWave.resolvedChaosTargetIds=Array.isArray(next.activeWave.resolvedChaosTargetIds)?next.activeWave.resolvedChaosTargetIds.filter(v=>typeof v==="string").slice(-100):[];next.activeWave.pendingChaosTargetIds=Array.isArray(next.activeWave.pendingChaosTargetIds)?next.activeWave.pendingChaosTargetIds.filter(v=>typeof v==="string").slice(-100):[];next.activeWave.neutralizedChaosTargetIds=Array.isArray(next.activeWave.neutralizedChaosTargetIds)?next.activeWave.neutralizedChaosTargetIds.filter(v=>typeof v==="string").slice(-100):[];}
    next.nonExchangeableAssets=Array.isArray(next.nonExchangeableAssets)?Array.from(new Set(next.nonExchangeableAssets.filter(v=>typeof v==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,47}$/.test(v)))):[];
    return next;
  }
  function transaction(next,kind,title,deltas,meta){
    const details=meta||{};
    if(kind==="purchase"){
      const purchasedKeys=Object.keys(deltas||{}).filter(key=>Number(deltas[key])>0);
      const explicit=Array.isArray(details.exchangeExcludedKeys)?details.exchangeExcludedKeys.filter(key=>typeof key==="string"):[];
      next.nonExchangeableAssets=Array.from(new Set([...(next.nonExchangeableAssets||[]),...purchasedKeys,...explicit]));
    }
    const entry={id:String(details.id||("nu-tx-"+Date.now()+"-"+Math.random().toString(36).slice(2,8))),at:String(details.at||new Date().toISOString()),kind,title,deltas};if(Array.isArray(details.exchangeExcludedKeys)&&details.exchangeExcludedKeys.length)entry.exchangeExcludedKeys=details.exchangeExcludedKeys.filter(k=>typeof k==="string");
    next.transactions=next.transactions.concat(entry).slice(-MAX_TRANSACTIONS);
    return entry;
  }
  function upgradeManaCapacity(raw,meta){
    const next=normalizeSave(raw),details=meta||{};
    const baseId=String(details.id||"");
    if(!baseId)return {ok:false,reason:"IDEMPOTENCY_KEY_REQUIRED",state:next};
    const ids=[baseId+"|x-credit",baseId+"|capacity",baseId+"|mana-grant"];
    if(next.transactions.some(tx=>tx&&ids.includes(String(tx.id||""))))return {ok:false,reason:"DUPLICATE_TRANSACTION",state:next};
    if(next.activeWave)return {ok:false,reason:"UPGRADE_REQUIRES_NO_ACTIVE_WAVE",state:next};
    if(next.manaCapsules>=9)return {ok:false,reason:"MAX_MANA_CAPACITY",state:next};
    if(next.xCredits<1)return {ok:false,reason:"INSUFFICIENT_X_CREDITS",state:next};
    const at=String(details.at||new Date().toISOString()),beforeX=next.xCredits;
    next.xCredits-=1;
    next.manaCapsules+=1;
    next.mana=Math.min(next.mana+10,next.manaCapsules*10);
    const common={at,kind:"capacity-upgrade",source:"nu.store",playerId:String(next.playerId||"guest-local"),settlementStatus:"SETTLED"};
    const entries=[
      {...common,id:ids[0],title:"Mana capacity upgrade · X Credit spent",direction:"OUTGOING",asset:"xCredits",signedAmount:-1,category:"MANA_CAPACITY_UPGRADE_COST",resultingBalance:next.xCredits,idempotencyKey:ids[0],deltas:{xCredits:-1}},
      {...common,id:ids[1],title:"Mana capacity upgrade · permanent container added",direction:"INCOMING",asset:"manaCapsules",signedAmount:1,category:"MANA_CAPACITY_UPGRADE",resultingBalance:next.manaCapsules,idempotencyKey:ids[1],deltas:{manaCapsules:1}},
      {...common,id:ids[2],title:"Mana capacity upgrade · initial full-container grant",direction:"INCOMING",asset:"mana",signedAmount:10,category:"MANA_CAPACITY_UPGRADE_GRANT",resultingBalance:next.mana,idempotencyKey:ids[2],deltas:{mana:10}}
    ];
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,capacity:next.manaCapsules,maxMana:next.manaCapsules*10,manaGranted:10,xCreditsSpent:1,transactions:entries};
  }
  function buyHpPill(raw,meta){
    const next=normalizeSave(raw),details=meta||{};
    if(next.xp<HP_PILL_COST)return {ok:false,reason:"INSUFFICIENT_XP",state:next};
    next.xp-=HP_PILL_COST;next.hpPills+=1;
    next.nonExchangeableAssets=Array.from(new Set([...(next.nonExchangeableAssets||[]),"hpPills"]));
    const at=String(details.at||new Date().toISOString()),baseId=String(details.id||("nu-store-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)));
    const entries=[
      {id:baseId+"|xp",at,kind:"purchase",title:"Golden HP Capsule · XP spent",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"OUTGOING",asset:"xp",signedAmount:-HP_PILL_COST,category:"STORE_PURCHASE",resultingBalance:next.xp,settlementStatus:"SETTLED",idempotencyKey:baseId+"|xp",deltas:{xp:-HP_PILL_COST}},
      {id:baseId+"|capsule",at,kind:"purchase",title:"Golden HP Capsule · inventory received",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"INCOMING",asset:"hpPills",signedAmount:1,category:"STORE_PURCHASE",resultingBalance:next.hpPills,settlementStatus:"SETTLED",idempotencyKey:baseId+"|capsule",exchangeExcludedKeys:["hpPills"],deltas:{hpPills:1}}
    ];
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,transaction:entries[0],transactions:entries};
  }
  function useHpPill(raw,meta){
    const next=normalizeSave(raw),details=meta||{};
    if(next.hp>=MAX_HP)return {ok:false,reason:"HP_FULL",state:next};
    if(next.hpPills<1)return {ok:false,reason:"NO_HP_CAPSULE",state:next};
    const restored=Math.min(HP_PILL_COST,MAX_HP-next.hp);
    next.hpPills-=1;next.hp+=restored;
    const at=String(details.at||new Date().toISOString()),baseId=String(details.id||("nu-capsule-use-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)));
    const entries=[
      {id:baseId+"|hp",at,kind:"consumption",title:"HP Capsule · HP restored",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"INCOMING",asset:"hp",signedAmount:restored,category:"CAPSULE_CONSUMPTION",resultingBalance:next.hp,settlementStatus:"SETTLED",idempotencyKey:baseId+"|hp",deltas:{hp:restored}},
      {id:baseId+"|capsule",at,kind:"consumption",title:"HP Capsule · inventory spent",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"OUTGOING",asset:"hpPills",signedAmount:-1,category:"CAPSULE_CONSUMPTION",resultingBalance:next.hpPills,settlementStatus:"SETTLED",idempotencyKey:baseId+"|capsule",deltas:{hpPills:-1}}
    ];
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,restored,transaction:entries[0],transactions:entries};
  }
  function grantXP(raw,amount,meta){
    const next=normalizeSave(raw),details=meta||{},rewardId=String(details.id||"");
    if(rewardId&&next.rewardIds.includes(rewardId))return {ok:false,reason:"DUPLICATE_REWARD",state:next};
    const qty=Math.floor(number(amount,0,0,1000000));
    if(qty<1)return {ok:false,reason:"INVALID_REWARD",state:next};
    const previousXP=next.xp,total=previousXP+qty;
    const levelUps=Math.floor(total/100),convertedXP=levelUps*100;
    next.xp=total-convertedXP;
    next.level+=levelUps;
    const nCreditsEarned=levelUps;
    if(nCreditsEarned>0)next.nCredits+=nCreditsEarned;
    if(rewardId)next.rewardIds=next.rewardIds.concat(rewardId).slice(-500);
    const entry=transaction(next,"reward",String(details.title||"XP earned"),{xp:next.xp-previousXP,level:levelUps,nCredits:nCreditsEarned},details);
    entry.earnedXP=qty;
    entry.convertedXP=convertedXP;
    entry.levelUps=levelUps;
    entry.nCreditsEarned=nCreditsEarned;
    return {ok:true,state:next,amount:qty,levelUps,convertedXP,nCreditsEarned,transaction:entry};
  }
  function settleCasinoRound(raw,wager,payout,meta){
    const next=normalizeSave(raw),rawStake=Number(wager),returned=number(payout,0,0,1000000000);
    if(!Number.isSafeInteger(rawStake)||rawStake<1||rawStake>1000000)return {ok:false,reason:"INVALID_WAGER",state:next};
    const stake=rawStake;
    if(next.casinoCredits<stake)return {ok:false,reason:"INSUFFICIENT_CREDITS",state:next};
    next.casinoCredits=next.casinoCredits-stake+returned;
    const entry=transaction(next,"casino","N.U Casino round",{casinoCredits:returned-stake,wager:-stake,payout:returned},meta);
    return {ok:true,state:next,wager:stake,payout:returned,net:returned-stake,transaction:entry};
  }

  function beginWave(raw,gameId,meta){
    const next=normalizeSave(raw);
    if(next.activeWave){const closed=settleWave(next,"superseded");return beginWave(closed.state,gameId,meta);}
    const id="nu-wave-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);
    next.activeWave={id,gameId:String(gameId||"unknown"),playerId:String(next.playerId||"guest-local"),startedAt:new Date().toISOString(),successfulInteractions:0,aggregates:{},resolvedChaosTargetIds:[],pendingChaosTargetIds:[],neutralizedChaosTargetIds:[]};
    if(next.activeWave.gameId==="chaos"&&next.arcaneShieldPrepared&&next.arcaneShieldCharge>0){next.arcaneShieldUsedWaveIds=next.arcaneShieldUsedWaveIds.concat(id).slice(-500);next.arcaneShieldPrepared=false;}
    return {ok:true,state:next,waveId:id};
  }
  function recordWaveDelta(raw,asset,amount,category,meta){
    const next=normalizeSave(raw),wave=next.activeWave,qty=Number(amount),details=meta||{};
    if(!wave||!Number.isSafeInteger(qty)||qty===0||typeof asset!=="string")return {ok:false,reason:"NO_ACTIVE_WAVE_OR_INVALID_DELTA",state:next};
    const allowed=["xp","mana","hp","hpPills","manaCapsules","xCredits","nCredits","casinoCredits"];
    if(!allowed.includes(asset))return {ok:false,reason:"UNKNOWN_ASSET",state:next};
    const addAggregate=(delta,direction,kind,rate,assetKey=asset)=>{
      const key=direction+"|"+assetKey+"|"+kind;
      const aggregate=wave.aggregates[key]||(wave.aggregates[key]={asset:assetKey,category:kind,direction,amount:0,interactionCount:0,rate:rate??null});
      aggregate.amount+=delta;
      return aggregate;
    };
    if(asset==="xp"&&qty>0){
      const previousXP=next.xp,total=previousXP+qty;
      if(!Number.isSafeInteger(total))return {ok:false,reason:"XP_TOTAL_OUT_OF_RANGE",state:next};
      const levelUps=Math.floor(total/100),convertedXP=levelUps*100;
      next.xp=total-convertedXP;
      next.level+=levelUps;
      const nCreditsEarned=levelUps;
      if(nCreditsEarned>0){next.nCredits+=nCreditsEarned;addAggregate(nCreditsEarned,"INCOMING","LEVEL_TO_N_CREDIT",1,"nCredits");}
      const earned=addAggregate(qty,"INCOMING",String(category||"GAME_REWARD"),details.rate);
      if(details.successfulInteraction){earned.interactionCount+=1;wave.successfulInteractions+=1;}
      if(convertedXP)addAggregate(-convertedXP,"OUTGOING","LEVEL_UP_CONVERSION",100);
      return {ok:true,state:next,levelUps,convertedXP,nCreditsEarned};
    }
    const direction=qty>0?"INCOMING":"OUTGOING";
    const appliedDelta=asset==="xp"&&qty<0?-Math.min(next.xp,Math.abs(qty)):qty;
    const aggregate=addAggregate(appliedDelta,direction,String(category||"GAME_REWARD"),details.rate);
    if(details.successfulInteraction){aggregate.interactionCount+=1;wave.successfulInteractions+=1;}
    next[asset]=number(Number(next[asset]||0)+appliedDelta,0,0,Number.MAX_SAFE_INTEGER);
    if(asset==="mana")next.mana=Math.min(next.mana,next.manaCapsules*10);
    if(asset==="hp")next.hp=Math.min(next.hp,MAX_HP);
    return {ok:true,state:next,appliedDelta};
  }
  function settleWave(raw,reason){
    const next=normalizeSave(raw),wave=next.activeWave;
    if(!wave||!wave.id)return {ok:false,reason:"NO_ACTIVE_WAVE",state:next};
    if(next.settledWaveIds.includes(wave.id)){next.activeWave=null;return {ok:false,reason:"ALREADY_SETTLED",state:next};}
    const entries=[];
    for(const aggregate of Object.values(wave.aggregates||{})){
      if(!aggregate||!Number.isSafeInteger(aggregate.amount)||aggregate.amount===0)continue;
      const asset=aggregate.asset,amount=aggregate.amount;
      const id=wave.id+"|"+aggregate.direction+"|"+asset+"|"+aggregate.category;
      if(next.transactions.some(tx=>tx&&tx.id===id))continue;
      const entry={id,at:new Date().toISOString(),kind:aggregate.direction==="INCOMING"?"wave-reward":"wave-cost",title:String(wave.gameId)+" · "+String(aggregate.category),playerId:String(wave.playerId||next.playerId||"guest-local"),source:String(wave.gameId),gameId:String(wave.gameId),waveId:wave.id,asset,direction:aggregate.direction,signedAmount:amount,category:aggregate.category,successfulInteractionCount:aggregate.interactionCount||0,rewardOrCostRate:aggregate.rate,resultingBalance:Number(next[asset]||0),settlementStatus:"SETTLED",idempotencyKey:id,settlementReason:String(reason||"completed"),deltas:{[asset]:amount}};
      next.transactions=next.transactions.concat(entry).slice(-MAX_TRANSACTIONS);entries.push(entry);
    }
    next.settledWaveIds=next.settledWaveIds.concat(wave.id).slice(-500);
    next.lastSettledWave={id:wave.id,gameId:wave.gameId,reason:String(reason||"completed"),successfulInteractions:wave.successfulInteractions||0,settledAt:new Date().toISOString(),transactionCount:entries.length};
    next.activeWave=null;
    return {ok:true,state:next,wave:next.lastSettledWave,transactions:entries};
  }



  function registerChaosTargets(raw,targetIds){
    const next=normalizeSave(raw),wave=next.activeWave;
    if(!wave||wave.gameId!=="chaos"||!wave.id)return {ok:false,reason:"NO_ACTIVE_CHAOS_WAVE",state:next};
    const pending=new Set(wave.pendingChaosTargetIds||[]),resolved=new Set(wave.resolvedChaosTargetIds||[]),neutralized=new Set(wave.neutralizedChaosTargetIds||[]);
    (Array.isArray(targetIds)?targetIds:[]).forEach(value=>{const id=String(value||"");if(id&&!resolved.has(id)&&!neutralized.has(id))pending.add(id);});
    wave.pendingChaosTargetIds=Array.from(pending).slice(-100);
    return {ok:true,state:next};
  }
  function nbiShotCost(raw){return Math.max(1,10-normalizeSave(raw).upgrade);}
  function convertXCreditsToNCredit(raw,meta){
    const next=normalizeSave(raw),details=meta||{},baseId=String(details.id||"");
    if(!baseId)return {ok:false,reason:"IDEMPOTENCY_KEY_REQUIRED",state:next};
    const ids=[baseId+"|x-credit",baseId+"|n-credit"];
    if(next.transactions.some(tx=>tx&&ids.includes(String(tx.id||""))))return {ok:false,reason:"DUPLICATE_TRANSACTION",state:next};
    if(next.activeWave)return {ok:false,reason:"CONVERSION_REQUIRES_NO_ACTIVE_WAVE",state:next};
    if(next.xCredits<100)return {ok:false,reason:"INSUFFICIENT_X_CREDITS",state:next};
    const at=String(details.at||new Date().toISOString());
    next.xCredits-=100;next.nCredits+=1;
    const common={at,kind:"currency-conversion",source:"nu.store",playerId:String(next.playerId||"guest-local"),settlementStatus:"SETTLED"};
    const entries=[
      {...common,id:ids[0],title:"100 X Credits converted into 1 N Credit",direction:"OUTGOING",asset:"xCredits",signedAmount:-100,category:"X_TO_N_CONVERSION",resultingBalance:next.xCredits,idempotencyKey:ids[0],deltas:{xCredits:-100}},
      {...common,id:ids[1],title:"1 N Credit received from X Credit conversion",direction:"INCOMING",asset:"nCredits",signedAmount:1,category:"X_TO_N_CONVERSION",resultingBalance:next.nCredits,idempotencyKey:ids[1],deltas:{nCredits:1}}
    ];
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,xCreditsSpent:100,nCreditsReceived:1,transactions:entries};
  }
  function convertNCreditsToXCredits(raw,meta){
    const next=normalizeSave(raw),details=meta||{},baseId=String(details.id||"");
    if(!baseId)return {ok:false,reason:"IDEMPOTENCY_KEY_REQUIRED",state:next};
    const ids=[baseId+"|n-credit",baseId+"|x-credit"];
    if(next.transactions.some(tx=>tx&&ids.includes(String(tx.id||""))))return {ok:false,reason:"DUPLICATE_TRANSACTION",state:next};
    if(next.activeWave)return {ok:false,reason:"CONVERSION_REQUIRES_NO_ACTIVE_WAVE",state:next};
    if(next.nCredits<1)return {ok:false,reason:"INSUFFICIENT_N_CREDITS",state:next};
    const at=String(details.at||new Date().toISOString());
    next.nCredits-=1;next.xCredits+=100;
    const common={at,kind:"currency-conversion",source:"nu.store",playerId:String(next.playerId||"guest-local"),settlementStatus:"SETTLED"};
    const entries=[
      {...common,id:ids[0],title:"1 N Credit converted into 100 X Credits",direction:"OUTGOING",asset:"nCredits",signedAmount:-1,category:"N_TO_X_CONVERSION",resultingBalance:next.nCredits,idempotencyKey:ids[0],deltas:{nCredits:-1}},
      {...common,id:ids[1],title:"100 X Credits received from N Credit conversion",direction:"INCOMING",asset:"xCredits",signedAmount:100,category:"N_TO_X_CONVERSION",resultingBalance:next.xCredits,idempotencyKey:ids[1],deltas:{xCredits:100}}
    ];
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,nCreditsSpent:1,xCreditsReceived:100,transactions:entries};
  }
  function upgradeNbiCannon(raw,meta){
    const next=normalizeSave(raw),details=meta||{},baseId=String(details.id||"");
    if(!baseId)return {ok:false,reason:"IDEMPOTENCY_KEY_REQUIRED",state:next};
    const id=baseId+"|nbi-cannon-upgrade";
    if(next.transactions.some(tx=>tx&&String(tx.id||"")===id))return {ok:false,reason:"DUPLICATE_TRANSACTION",state:next};
    if(next.activeWave)return {ok:false,reason:"UPGRADE_REQUIRES_NO_ACTIVE_WAVE",state:next};
    if(next.upgrade>=9)return {ok:false,reason:"MAX_CANNON_UPGRADE",state:next};
    if(next.nCredits<10)return {ok:false,reason:"INSUFFICIENT_N_CREDITS",state:next};
    const at=String(details.at||new Date().toISOString()),before=next.upgrade;
    next.nCredits-=10;next.upgrade+=1;
    const entry={id,at,kind:"upgrade",title:"N-BI cannon upgrade · "+(before+1)+"/9",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"OUTGOING",asset:"nCredits",signedAmount:-10,category:"N_BI_CANNON_UPGRADE_COST",resultingBalance:next.nCredits,upgradeBefore:before,upgradeAfter:next.upgrade,shotCostBefore:10-before,shotCostAfter:10-next.upgrade,settlementStatus:"SETTLED",idempotencyKey:id,deltas:{nCredits:-10,upgrade:1}};
    next.transactions=next.transactions.concat(entry).slice(-MAX_TRANSACTIONS);
    return {ok:true,state:next,upgrade:next.upgrade,shotCost:10-next.upgrade,nCreditsSpent:10,transaction:entry};
  }
  function fireNbiShot(raw,targetId){
    const next=normalizeSave(raw),wave=next.activeWave,id=String(targetId||""),shotCost=nbiShotCost(next);
    if(!wave||wave.gameId!=="chaos"||!wave.id)return {ok:false,reason:"NO_ACTIVE_CHAOS_WAVE",state:next};
    if(!id||!(wave.pendingChaosTargetIds||[]).includes(id))return {ok:false,reason:"TARGET_NOT_PENDING",state:next};
    if(next.mana<shotCost)return {ok:false,reason:"INSUFFICIENT_MANA",state:next,shotCost};
    if((wave.neutralizedChaosTargetIds||[]).includes(id)||(wave.resolvedChaosTargetIds||[]).includes(id))return {ok:false,reason:"TARGET_ALREADY_RESOLVED",state:next};
    const spent=recordWaveDelta(next,"mana",-shotCost,"N_BI_SHOT_COST",{rate:shotCost});
    if(!spent.ok)return {ok:false,reason:"MANA_SPEND_FAILED",state:next};
    const rewarded=recordWaveDelta(spent.state,"xp",3,"GAME_REWARD",{successfulInteraction:true,rate:3});
    if(!rewarded.ok)return {ok:false,reason:"XP_REWARD_FAILED",state:next};
    const updated=rewarded.state,active=updated.activeWave;
    active.pendingChaosTargetIds=(active.pendingChaosTargetIds||[]).filter(value=>value!==id);
    active.neutralizedChaosTargetIds=Array.from(new Set([...(active.neutralizedChaosTargetIds||[]),id])).slice(-100);
    return {ok:true,state:updated,manaSpent:shotCost,shotCost,xpAwarded:3,targetId:id};
  }
  function chargeArcaneShield(raw,mode,meta){
    const next=normalizeSave(raw),details=meta||{},chargeMode=String(mode||"");
    if(next.arcaneShieldCharge>0)return {ok:false,reason:"SHIELD_ALREADY_CHARGED",state:next};
    if(next.mana<10)return {ok:false,reason:"INSUFFICIENT_MANA",state:next};
    if(chargeMode==="store"){
      if(next.activeWave)return {ok:false,reason:"STORE_CHARGE_REQUIRES_NO_ACTIVE_WAVE",state:next};
      next.mana-=10;next.arcaneShieldCharge=10;next.arcaneShieldPrepared=true;
      const at=String(details.at||new Date().toISOString()),id=String(details.id||("nu-arcane-shield-store-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)));
      const entry={id,at,kind:"consumption",title:"Arcane Shield · Mana container spent",playerId:String(next.playerId||"guest-local"),source:"nu.store",direction:"OUTGOING",asset:"mana",signedAmount:-10,category:"ARCANE_SHIELD_CHARGE",resultingBalance:next.mana,settlementStatus:"SETTLED",idempotencyKey:id,deltas:{mana:-10}};
      if(next.transactions.some(tx=>tx&&tx.id===id))return {ok:false,reason:"DUPLICATE_TRANSACTION",state:normalizeSave(raw)};
      next.transactions=next.transactions.concat(entry).slice(-MAX_TRANSACTIONS);
      return {ok:true,state:next,charge:10,mode:chargeMode,transaction:entry};
    }
    if(chargeMode==="in_game"){
      const wave=next.activeWave;
      if(!wave||wave.gameId!=="chaos"||!wave.id)return {ok:false,reason:"NO_ACTIVE_CHAOS_WAVE",state:next};
      if(next.arcaneShieldLevel<2)return {ok:false,reason:"SHIELD_UPGRADE_REQUIRED",state:next};
      if(next.arcaneShieldUsedWaveIds.includes(wave.id))return {ok:false,reason:"WAVE_CHARGE_ALREADY_USED",state:next};
      const spent=recordWaveDelta(next,"mana",-10,"ARCANE_SHIELD_CHARGE",{rate:10});
      if(!spent.ok)return {ok:false,reason:"MANA_SPEND_FAILED",state:next};
      const updated=spent.state;
      updated.arcaneShieldCharge=10;updated.arcaneShieldPrepared=false;
      updated.arcaneShieldUsedWaveIds=updated.arcaneShieldUsedWaveIds.concat(wave.id).slice(-500);
      return {ok:true,state:updated,charge:10,mode:chargeMode,waveId:wave.id};
    }
    return {ok:false,reason:"INVALID_CHARGE_MODE",state:next};
  }
  function resolveChaosHits(raw,targetIds){
    let next=normalizeSave(raw);
    const wave=next.activeWave;
    if(!wave||wave.gameId!=="chaos"||!wave.id)return {ok:false,reason:"NO_ACTIVE_CHAOS_WAVE",state:next,absorbed:0,hpDamage:0,resolvedCount:0,died:false};
    const ids=Array.isArray(targetIds)?targetIds.map(v=>String(v||"")).filter(Boolean):[];
    const resolved=new Set(wave.resolvedChaosTargetIds||[]),neutralized=new Set(wave.neutralizedChaosTargetIds||[]);
    let absorbed=0,hpDamage=0,hpRemaining=next.hp,resolvedCount=0;
    for(const id of ids){
      if(resolved.has(id)||neutralized.has(id))continue;
      resolved.add(id);resolvedCount++;
      if(next.arcaneShieldCharge>0){next.arcaneShieldCharge=Math.max(0,next.arcaneShieldCharge-1);absorbed++;}
      else if(hpRemaining>0){hpRemaining--;hpDamage++;}
    }
    next.activeWave.resolvedChaosTargetIds=Array.from(resolved).slice(-100);
    next.activeWave.pendingChaosTargetIds=(next.activeWave.pendingChaosTargetIds||[]).filter(id=>!resolved.has(id));
    if(hpDamage>0){
      const damage=recordWaveDelta(next,"hp",-hpDamage,"CHAOS_BREACH_DAMAGE",{rate:1});
      if(!damage.ok)return {ok:false,reason:"HP_DAMAGE_RECORD_FAILED",state:normalizeSave(raw),absorbed:0,hpDamage:0,resolvedCount:0,died:false};
      next=damage.state;
    }
    return {ok:true,state:next,absorbed,hpDamage,resolvedCount,died:hpRemaining===0&&hpDamage>0};
  }
  function casinoSpendableAssets(raw){
    return assetRows(raw).filter(row=>!isHealthAssetKey(row.key)&&["progression","resources","currency","games"].includes(row.group)&&Number(row.value)>=1);
  }
  function settleWalletBet(raw,asset,stake,payout,meta){
    const next=normalizeSave(raw),details=meta||{},bet=Number(stake),requested=Number(payout);
    if(typeof asset!=="string"||!casinoSpendableAssets(next).some(row=>row.key===asset))return {ok:false,reason:"ASSET_NOT_SPENDABLE",state:next};
    if(!Number.isSafeInteger(bet)||bet<1||!Number.isSafeInteger(requested)||requested<0)return {ok:false,reason:"INVALID_BET",state:next};
    const current=Number(next[asset]??(next.assets&&next.assets[asset])??0);
    if(current<bet)return {ok:false,reason:"INSUFFICIENT_BALANCE",state:next};
    const roundId=String(details.roundId||("nu-casino-round-"+Date.now()+"-"+Math.random().toString(36).slice(2,8)));
    if(next.casinoRoundIds.includes(roundId)||next.transactions.some(tx=>tx&&tx.roundId===roundId))return {ok:false,reason:"DUPLICATE_ROUND",state:next};
    const afterStake=current-bet,capacity=asset==="mana"?next.manaCapsules*10:Number.MAX_SAFE_INTEGER;
    const credited=Math.min(requested,Math.max(0,capacity-afterStake)),finalBalance=afterStake+credited;
    let levelUps=0,convertedXP=0,nCreditsEarned=0;
    if(asset==="xp"){
      if(!Number.isSafeInteger(finalBalance))return {ok:false,reason:"XP_TOTAL_OUT_OF_RANGE",state:next};
      levelUps=Math.floor(finalBalance/100);convertedXP=levelUps*100;
      next.xp=finalBalance-convertedXP;next.level+=levelUps;
      nCreditsEarned=levelUps;
      if(nCreditsEarned>0)next.nCredits+=nCreditsEarned;
    }else if(Object.prototype.hasOwnProperty.call(next,asset))next[asset]=finalBalance;
    else {next.assets=Object.assign({},next.assets||{},{[asset]:finalBalance});}
    const at=new Date().toISOString(),gameId=String(details.gameId||"casino"),source="nu.casino",base={at,playerId:String(next.playerId||"guest-local"),source,gameId,roundId,game:String(details.game||gameId),detail:String(details.detail||""),settlementStatus:"SETTLED"};
    const entries=[{...base,id:roundId+"|stake",kind:"casino-bet",title:"N.U Casino · "+base.game+" · wager spent",asset,direction:"OUTGOING",signedAmount:-bet,category:"CASINO_WAGER",resultingBalance:afterStake,idempotencyKey:roundId+"|stake",deltas:{[asset]:-bet}}];
    if(credited>0)entries.push({...base,id:roundId+"|payout",kind:"casino-payout",title:"N.U Casino · "+base.game+" · payout received",asset,direction:"INCOMING",signedAmount:credited,requestedPayout:requested,payoutCapped:credited<requested,category:"CASINO_PAYOUT",resultingBalance:finalBalance,idempotencyKey:roundId+"|payout",deltas:{[asset]:credited}});
    if(convertedXP>0)entries.push({...base,id:roundId+"|level-up-conversion",kind:"level-up",title:"N.U Casino · XP converted into level",asset:"xp",direction:"OUTGOING",signedAmount:-convertedXP,category:"LEVEL_UP_CONVERSION",resultingBalance:next.xp,idempotencyKey:roundId+"|level-up-conversion",levelUps,deltas:{xp:-convertedXP,level:levelUps}});
    if(nCreditsEarned>0)entries.push({...base,id:roundId+"|n-credit-level-up",kind:"level-conversion",title:"N.U Casino · Level converted into N Credit",asset:"nCredits",direction:"INCOMING",signedAmount:nCreditsEarned,category:"LEVEL_TO_N_CREDIT",resultingBalance:next.nCredits,idempotencyKey:roundId+"|n-credit-level-up",deltas:{nCredits:nCreditsEarned}});
    next.transactions=next.transactions.concat(entries).slice(-MAX_TRANSACTIONS);
    next.casinoRoundIds=next.casinoRoundIds.concat(roundId).slice(-500);
    return {ok:true,state:next,asset,stake:bet,requestedPayout:requested,payout:credited,payoutCapped:credited<requested,levelUps,convertedXP,nCreditsEarned,net:credited-bet,walletDelta:credited-bet-convertedXP,roundId,transactions:entries};
  }
  function storeEligibility(raw){
    const s=normalizeSave(raw);
    return {
      hpCapsule:s.xp>=HP_PILL_COST||s.hpPills>0,
      arcaneShield:s.arcaneShieldCharge===0&&s.mana>=10,
      manaCapacity:s.xCredits>=1&&s.manaCapsules<9,
      creditExchange:s.xCredits>=100||s.nCredits>=1,
      nbiCannon:s.nCredits>=10&&s.upgrade<9
    };
  }
  function gameAssetRows(raw,gameId){
    const id=String(gameId||"").toLowerCase(),rows=assetRows(raw);
    const defaults={bubble:["xp","hp","hpPills"],mana:["mana","manaCapsules","hp"],chaos:["hp","mana","xp","hpPills","manaCapsules"]};
    const keys=gameAssetRegistry.get(id)||new Set(defaults[id]||["hp"]);
    return rows.filter(row=>keys.has(row.key));
  }
  function assetRows(raw){
    const s=normalizeSave(raw),rows=[
      {key:"xp",label:"XP",value:s.xp,unit:"",group:"progression"},
      {key:"mana",label:"Mana",value:s.mana,unit:"",group:"resources"},
      {key:"hp",label:"HP",value:s.hp,unit:"/ 10",group:"vitals"},
      {key:"hpPills",label:"HP Capsules",value:s.hpPills,unit:"",group:"consumables"},
      {key:"manaCapsules",label:"Mana Capsules",value:s.manaCapsules,unit:"",group:"consumables"},
      {key:"casinoCredits",label:"Casino Credits",value:s.casinoCredits,unit:"",group:"games"},
      {key:"xCredits",label:"X Credits",value:s.xCredits,unit:"",group:"currency"},
      {key:"nCredits",label:"N Credits",value:s.nCredits,unit:"",group:"currency"}
    ];
    const dynamic=s.assets&&typeof s.assets==="object"&&!Array.isArray(s.assets)?s.assets:{};
    for(const [key,definition] of assetRegistry){
      if(Object.prototype.hasOwnProperty.call(dynamic,key)){
        const value=Number(dynamic[key]);if(Number.isFinite(value))rows.push({key,label:definition.label,value,unit:definition.unit,group:definition.group});
      }
    }
    for(const [key,value] of Object.entries(dynamic)){
      if(assetRegistry.has(key))continue;
      const amount=Number(value);if(Number.isFinite(amount))rows.push({key,label:key.replace(/[-_]/g," ").replace(/\b\w/g,c=>c.toUpperCase()),value:amount,unit:"",group:"game"});
    }
    return rows.filter(row=>Number.isFinite(Number(row.value))&&Number(row.value)>0&&(row.key!=="manaCapsules"||Number(row.value)>1||s.mana>0));
  }
  function inventoryRows(raw){
    const allowedGroups=new Set(["consumables","items","equipment","upgrades","collectibles","materials"]);
    return assetRows(raw).filter(row=>allowedGroups.has(String(row.group||"").toLowerCase())&&Number(row.value)>0);
  }
  function isExchangeableAsset(raw,key){
    if(typeof key!=="string"||!key||isHealthAssetKey(key))return false;
    const s=normalizeSave(raw);
    if(s.nonExchangeableAssets.includes(key))return false;
    return !s.transactions.some(tx=>{
      if(!tx||!tx.deltas)return false;
      if(Array.isArray(tx.exchangeExcludedKeys)&&tx.exchangeExcludedKeys.includes(key))return true;
      return tx.kind==="purchase"&&Number(tx.deltas[key])>0;
    });
  }
  function exchangeAssetRows(raw){return assetRows(raw).filter(row=>isExchangeableAsset(raw,row.key));}
  function assetHistory(raw,key){
    const s=normalizeSave(raw),current=Number(s[key]);
    if(!Number.isFinite(current)||!["xp","mana","hp","hpPills","manaCapsules","casinoCredits","xCredits","nCredits"].includes(key))return [];
    const entries=s.transactions.filter(tx=>tx&&tx.deltas&&Number.isFinite(Number(tx.deltas[key]))).slice(-MAX_TRANSACTIONS);
    const net=entries.reduce((sum,tx)=>sum+Number(tx.deltas[key]),0);
    let balance=current-net;
    const points=[{id:"start",at:entries[0]?.at||"",title:"Start of recorded history",delta:0,balance}];
    for(const tx of entries){
      const delta=Number(tx.deltas[key]);
      balance+=delta;
      points.push({id:String(tx.id||""),at:String(tx.at||""),title:String(tx.title||tx.kind||"Asset change"),delta,balance});
    }
    if(!entries.length)points.push({id:"current",at:"",title:"Current balance · no recorded changes",delta:0,balance:current});
    return points;
  }
  return {MAX_HP,HP_PILL_COST,MAX_TRANSACTIONS,normalizeSave,storeEligibility,buyHpPill,upgradeManaCapacity,useHpPill,grantXP,settleCasinoRound,settleWalletBet,casinoSpendableAssets,beginWave,recordWaveDelta,settleWave,chargeArcaneShield,resolveChaosHits,registerChaosTargets,nbiShotCost,convertXCreditsToNCredit,convertNCreditsToXCredits,upgradeNbiCannon,fireNbiShot,registerAsset,registerGameAssets,assetRows,inventoryRows,exchangeAssetRows,isExchangeableAsset,gameAssetRows,assetHistory};
});