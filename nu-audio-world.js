/* N.U local-first procedural soundscape. No audio starts until explicit user activation. */
(function(g){
 "use strict";
 const state={enabled:false,scene:"world",sources:[],paused:false};
 const profiles={
  world:{noise:560,music:1850,noiseGain:.52,musicGain:.48,
   chords:[[130.81,164.81,196],[110,146.83,164.81],[87.31,130.81,174.61],[98,146.83,196]],
   melody:[392,329.63,293.66,261.63]},
  bubble:{noise:720,music:2500,noiseGain:.36,musicGain:.42,
   chords:[[261.63,329.63,392],[220,293.66,349.23],[196,261.63,329.63],[220,293.66,392]],
   melody:[523.25,587.33,659.25,783.99]},
  mana:{noise:640,music:2850,noiseGain:.3,musicGain:.46,
   chords:[[146.83,220,293.66],[164.81,246.94,329.63],[196,261.63,329.63],[146.83,220,293.66]],
   melody:[440,523.25,587.33,659.25]},
  chaos:{noise:300,music:1050,noiseGain:.34,musicGain:.34,
   chords:[[110,130.81,164.81],[82.41,110,146.83],[98,123.47,146.83],[73.42,110,146.83]],
   melody:[220,196,164.81,146.83]}
 };
 function normaliseScene(scene){return Object.prototype.hasOwnProperty.call(profiles,scene)?scene:"world";}
 function stopSources(){
  state.sources.forEach(node=>{try{if(typeof node.stop==="function")node.stop();}catch(_){}try{node.disconnect();}catch(_){}});
  state.sources.length=0;
 }
 function makeNoiseBuffer(ctx){
  const rate=Math.min(22050,ctx.sampleRate),length=rate*3,buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
  let brown=0;
  for(let i=0;i<length;i++){const white=Math.random()*2-1;brown=(brown+.025*white)/1.025;data[i]=brown*3.2;}
  return buffer;
 }
 function makeMusicBuffer(ctx,profile){
  const rate=Math.min(22050,ctx.sampleRate),duration=16,length=rate*duration,buffer=ctx.createBuffer(1,length,rate),data=buffer.getChannelData(0);
  for(let i=0;i<length;i++){
   const t=i/rate,bar=Math.floor(t/4)%profile.chords.length,chord=profile.chords[bar],step=Math.floor(t/2)%profile.melody.length,local=t%2;
   let pad=0;
   for(let n=0;n<chord.length;n++)pad+=Math.sin(2*Math.PI*chord[n]*t+n*.17)*(.022/chord.length);
   const bellEnvelope=Math.exp(-local*2.8),melody= Math.sin(2*Math.PI*profile.melody[step]*t)*.018*bellEnvelope;
   const overtone=Math.sin(2*Math.PI*profile.melody[step]*2*t)*.004*bellEnvelope;
   const swell=.78+.22*Math.sin(2*Math.PI*t/12),fade=Math.min(1,t/.35,(duration-t)/.35);
   data[i]=(pad+melody+overtone)*swell*Math.max(0,fade);
  }
  return buffer;
 }
 function connectLoop(ctx,bus,buffer,cutoff,volume){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=buffer;source.loop=true;filter.type="lowpass";filter.frequency.value=cutoff;filter.Q.value=.45;gain.gain.value=volume;
  source.connect(filter);filter.connect(gain);g.NUAudioMixer.connect(bus,gain);source.start();
  state.sources.push(source,filter,gain);
 }
 async function start(scene){
  if(!g.NUAudioMixer)throw new Error("N.U audio mixer is unavailable.");
  state.scene=normaliseScene(scene||state.scene);
  await g.NUAudioMixer.activate();
  const ctx=g.NUAudioMixer.getContext();if(!ctx)throw new Error("Audio context could not be created.");
  stopSources();
  const profile=profiles[state.scene];
  connectLoop(ctx,"ambience",makeNoiseBuffer(ctx),profile.noise,profile.noiseGain);
  connectLoop(ctx,"music",makeMusicBuffer(ctx,profile),profile.music,.42*profile.musicGain);
  state.enabled=true;state.paused=false;
  g.dispatchEvent(new CustomEvent("nu:audio-state",{detail:{enabled:true,scene:state.scene}}));
  return true;
 }
 function stop(){
  stopSources();state.enabled=false;state.paused=false;
  g.dispatchEvent(new CustomEvent("nu:audio-state",{detail:{enabled:false,scene:state.scene}}));
  return true;
 }
 async function setScene(scene){
  state.scene=normaliseScene(scene);
  if(state.enabled&&!state.paused)return start(state.scene);
  g.dispatchEvent(new CustomEvent("nu:audio-scene",{detail:{scene:state.scene}}));
  return true;
 }
 async function pause(){
  if(!state.enabled||state.paused)return false;
  const ctx=g.NUAudioMixer&&g.NUAudioMixer.getContext();if(!ctx)return false;
  state.paused=true;try{await ctx.suspend();}catch(_){}return true;
 }
 async function resume(){
  if(!state.enabled||!state.paused)return false;
  const ctx=g.NUAudioMixer&&g.NUAudioMixer.getContext();if(!ctx)return false;
  try{await ctx.resume();state.paused=false;return true;}catch(_){return false;}
 }
 function playObjectCue(kind){if(!g.NUAudioMixer)return Promise.resolve(false);return g.NUAudioMixer.playCue(kind);}
 g.NUAudioWorld={start,stop,setScene,pause,resume,playObjectCue,isEnabled:()=>state.enabled,currentScene:()=>state.scene,isPaused:()=>state.paused};
 if(g.document){
  g.document.addEventListener("visibilitychange",()=>{if(g.document.hidden)pause();else resume();});
 }
 g.addEventListener("nu:gateway-open",pause);
 g.addEventListener("nu:gateway-close",resume);
})(window);
