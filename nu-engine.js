/* N.U Adaptive Runtime v0.1 — conservative browser capability sampler. No stress testing. */
(function(global){
"use strict";
const STORAGE_KEY="nu-world-save-v1";
const defaults={xp:0,level:1,mana:0,xCredits:0,nCredits:0,upgrade:0};
function safeLoad(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}"));}catch(_){return {...defaults};}}
function safeSave(data){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));return true;}catch(_){return false;}}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function reducedMotion(){return !!(typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches);}
function samplePerformance(){
 const cores=navigator.hardwareConcurrency||2;
 const memory=navigator.deviceMemory||2;
 const saveData=!!(navigator.connection&&navigator.connection.saveData);
 const start=performance.now();let count=0;
 // Tiny fixed workload; stop after 3 frames or 24ms, whichever comes first.
 function frame(){count++;if(count<3&&performance.now()-start<24){requestAnimationFrame(frame);} }
 requestAnimationFrame(frame);
 return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const elapsed=performance.now()-start;
  let score=clamp(Math.round((cores/8)*3+(memory/8)*2+(elapsed<55?3:elapsed<85?2:1)-(saveData?2:0)),1,10);
  if(reducedMotion())score=Math.min(score,6);
  resolve({level:score,cores,memory,saveData,reducedMotion:reducedMotion(),sampleMs:Math.round(elapsed),frames:count});
 })));
}
async function sampleNetwork(){
 const conn=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 const probes=[];let failed=0;
 for(let i=0;i<4;i++){
  const started=performance.now();
  try{
   const response=await fetch("./health.txt?nu_probe="+Date.now()+"_"+i,{cache:"no-store",credentials:"same-origin"});
   if(!response.ok)throw new Error("probe failed");
   await response.arrayBuffer();
   probes.push(Math.round(performance.now()-started));
  }catch(_){failed++;}
 }
 probes.sort((a,b)=>a-b);
 return {siteRttMs:probes.length?probes[Math.floor(probes.length/2)]:null,probeLossPercent:Math.round(failed/4*100),estimatedDownlinkMbps:conn&&typeof conn.downlink==="number"?conn.downlink:null,effectiveType:conn&&conn.effectiveType||"unknown",probes:probes.length};
}
function create(canvas){
 const ctx=canvas.getContext("2d",{alpha:true});
 let quality=5,raf=0,active=true,last=0,particles=[],pointerX=0,pointerY=0;
 function movePointer(e){if(reducedMotion())return;pointerX=((e.clientX/(global.innerWidth||1))-.5)*12;pointerY=((e.clientY/(global.innerHeight||1))-.5)*8;}
 global.addEventListener("pointermove",movePointer,{passive:true});
 function resize(){const dpr=Math.min(devicePixelRatio||1,quality>=8?1.5:1);canvas.width=Math.floor(canvas.clientWidth*dpr);canvas.height=Math.floor(canvas.clientHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);particles=Array.from({length:Math.max(12,quality*5)},()=>({x:Math.random()*canvas.clientWidth,y:Math.random()*canvas.clientHeight,r:.4+Math.random()*1.1,a:.12+Math.random()*.5,s:.04+Math.random()*.16,p:Math.random()*6.28}));}
 function draw(t){if(!active)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){raf=requestAnimationFrame(draw);return;}const interval=quality<=3?1000/24:quality<=6?1000/30:1000/45;if(t-last<interval){raf=requestAnimationFrame(draw);return;}last=t;ctx.clearRect(0,0,w,h);for(const p of particles){p.p+=p.s*.02;const glow=.45+Math.sin(p.p)*.35;ctx.beginPath();ctx.fillStyle="rgba(157,220,255,"+(p.a*glow)+")";ctx.arc(p.x+pointerX*(p.r*.12),p.y+pointerY*(p.r*.12),p.r,0,Math.PI*2);ctx.fill();if(quality>=7&&glow>.72){ctx.beginPath();ctx.strokeStyle="rgba(130,220,255,.15)";ctx.moveTo(p.x-3,p.y);ctx.lineTo(p.x+3,p.y);ctx.moveTo(p.x,p.y-3);ctx.lineTo(p.x,p.y+3);ctx.stroke();}}raf=requestAnimationFrame(draw);}
 resize();const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;if(observer)observer.observe(canvas);else global.addEventListener("resize",resize);raf=requestAnimationFrame(draw);
 return {setQuality(n){quality=clamp(n,1,10);resize();},pause(){active=false;cancelAnimationFrame(raf);},resume(){if(!active){active=true;raf=requestAnimationFrame(draw);}},destroy(){active=false;cancelAnimationFrame(raf);if(observer)observer.disconnect();else global.removeEventListener("resize",resize);global.removeEventListener("pointermove",movePointer);}};
}
global.NU={defaults,load:safeLoad,save:safeSave,clamp,samplePerformance,sampleNetwork,create,storageKey:STORAGE_KEY};
})(window);

/* N.U shared opt-in audio graph: named buses -> master -> safety limiter. */
(function(g){
 "use strict";
 let ctx=null,master=null,limiter=null;const active=new Set();
 const names=["ambience","music","ui","gameplay","narration","assistive"],buses={};
 const prefs=()=>{try{return JSON.parse(g.localStorage.getItem("nu-settings-v1")||"{}")}catch(_){return {}}};
 const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(Number(v))?Number(v):0));
 function ensure(){
  if(ctx)return ctx;
  const C=g.AudioContext||g.webkitAudioContext;if(!C)throw new Error("Web Audio is unavailable.");
  ctx=new C();master=ctx.createGain();limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=8;limiter.ratio.value=12;limiter.attack.value=.004;limiter.release.value=.18;
  master.connect(limiter);limiter.connect(ctx.destination);
  names.forEach(name=>{const gain=ctx.createGain();gain.connect(master);buses[name]=gain;});
  apply(prefs());return ctx;
 }
 function apply(p){
  if(!ctx)return;
  master.gain.setTargetAtTime(clamp((p.master??65)/100),ctx.currentTime,.04);
  const fallback=p.effects??65;
  const map={ambience:p.ambience??65,music:p.music??65,ui:p.ui??fallback,gameplay:p.gameplay??fallback,narration:p.narration??fallback,assistive:p.assistive??p.narration??fallback};
  Object.entries(map).forEach(([bus,value])=>{if(buses[bus])buses[bus].gain.setTargetAtTime(clamp(value/100),ctx.currentTime,.04);});
 }
 async function activate(){const c=ensure();if(c.state==="suspended")await c.resume();return c;}
 function connect(name,node){const c=ensure(),bus=buses[names.includes(name)?name:"ui"];node.connect(bus);return bus;}
 function previewTone(frequency=220,volume=.25,wave="sine"){return activate().then(c=>{const o=c.createOscillator(),gain=c.createGain();o.type=["sine","triangle","square","sawtooth"].includes(wave)?wave:"sine";o.frequency.value=Math.max(80,Math.min(520,Number(frequency)||220));gain.gain.value=.07*clamp(volume);o.connect(gain);connect("assistive",gain);active.add(o);o.onended=()=>{active.delete(o);try{o.disconnect();gain.disconnect()}catch(_){}};o.start();o.stop(c.currentTime+.3);});}
 function testTone(level=.5){return previewTone(440,level,"sine");}

 function playCue(kind){
  const cues={click:[620,.055,"square","Interface click"],pop:[540,.09,"sine","Bubble popped"],collect:[760,.14,"triangle","Mana collected"],fire:[155,.19,"sawtooth","N-BI fired"],miss:[210,.08,"sine","Missed target"],warning:[270,.16,"square","Action unavailable"],complete:[880,.22,"triangle","Round complete"],bell:[880,.52,"sine","Bell chime"],door:[230,.24,"triangle","Door sound"],step:[105,.075,"sine","Footstep"],open:[620,.14,"triangle","Panel opened"],close:[360,.13,"sine","Panel closed"]};
  const cue=cues[kind]||cues.click;g.dispatchEvent(new CustomEvent("nu:audio-caption",{detail:{text:cue[3]}}));
  return activate().then(c=>{
   const partials=kind==="bell"?[[cue[0],1],[cue[0]*2.76,.32],[cue[0]*4.08,.12]]:[[cue[0],1]];
   partials.forEach(([frequency,level])=>{
    const o=c.createOscillator(),gain=c.createGain();o.type=cue[2];o.frequency.value=frequency;
    gain.gain.setValueAtTime(0,c.currentTime);gain.gain.linearRampToValueAtTime(.055*level,c.currentTime+.012);gain.gain.setTargetAtTime(0,c.currentTime+cue[1]*.45,.055);
    o.connect(gain);connect(kind==="click"||kind==="open"||kind==="close"?"ui":"gameplay",gain);track(o);
    o.onended=()=>{active.delete(o);try{o.disconnect();gain.disconnect()}catch(_){}};
    o.start();o.stop(c.currentTime+cue[1]);
   });
  });
 }

 function track(source){if(source&&typeof source.stop==="function")active.add(source);return source;}
 function stopAll(){active.forEach(source=>{try{source.stop()}catch(_){}});active.clear();}
 g.NUAudioMixer={activate,connect,testTone,previewTone,playCue,track,apply:()=>apply(prefs()),stopAll,getContext:()=>ctx};
 g.addEventListener("nu:settings-change",e=>apply(e.detail||prefs()));
})(window);
