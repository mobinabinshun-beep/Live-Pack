/* N.U audio controls. The dialog exposes real, persistent local mixer settings. */
(function(g){
 "use strict";
 const $=id=>g.document.getElementById(id),KEY="nu-settings-v1";
 const defaults={master:65,ambience:35,music:30,ui:60,gameplay:55,narration:65,assistive:70};
 function load(){
  let stored={};try{stored=JSON.parse(g.localStorage.getItem(KEY)||"{}")||{};}catch(_){}
  const result={};Object.keys(defaults).forEach(key=>{const n=Number(stored[key]);result[key]=Number.isFinite(n)?Math.max(0,Math.min(100,n)):defaults[key];});
  return result;
 }
 let prefs=load();
 function save(){
  try{const current=JSON.parse(g.localStorage.getItem(KEY)||"{}")||{};g.localStorage.setItem(KEY,JSON.stringify(Object.assign({},current,prefs)));}catch(_){}
  g.dispatchEvent(new CustomEvent("nu:settings-change",{detail:prefs}));
 }
 function sync(){
  Object.keys(defaults).forEach(key=>{
   const input=$("audio-"+key),output=$("audio-"+key+"-value");
   if(input)input.value=String(prefs[key]);
   if(output)output.textContent=prefs[key]+"%";
  });
 }
 function setStatus(message){const status=$("audio-status");if(status)status.textContent=message;}
 const dialog=$("nu-audio-dialog"),menuButton=$("menu-sound");
 if(!dialog||!menuButton)return;
 sync();
 save();
 menuButton.addEventListener("click",()=>{
  const close=$("menu-close");if(close)close.click();
  if(!dialog.open)dialog.showModal();
  sync();
 });
 const close=$("audio-close");if(close)close.addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});
 dialog.addEventListener("close",()=>{$("menu-open")?.focus({preventScroll:true});});
 Object.keys(defaults).forEach(key=>{
  const input=$("audio-"+key);if(!input)return;
  input.addEventListener("input",()=>{
   prefs[key]=Math.max(0,Math.min(100,Number(input.value)||0));
   const output=$("audio-"+key+"-value");if(output)output.textContent=prefs[key]+"%";
   save();if(g.NUAudioMixer)g.NUAudioMixer.apply();
  });
 });
 const enable=$("audio-enable");
 if(enable)enable.addEventListener("click",async()=>{
  enable.disabled=true;setStatus("Starting local soundscape…");
  try{
   await g.NUAudioWorld.start(g.NUAudioWorld.currentScene());
   setStatus("Sound is active. Ambience and music can be adjusted separately.");
   g.NUAudioMixer.playCue("open");
  }catch(error){setStatus("Audio could not start: "+(error&&error.message?error.message:"unsupported browser"));}
  finally{enable.disabled=false;}
 });
 const stop=$("audio-stop");if(stop)stop.addEventListener("click",()=>{g.NUAudioWorld.stop();setStatus("Ambience and music stopped. Interaction cues remain available.");});
 const test=$("audio-test");if(test)test.addEventListener("click",()=>{g.NUAudioMixer.testTone().then(()=>setStatus("Test tone played.")).catch(()=>setStatus("The test tone is unavailable in this browser."));});
 g.addEventListener("nu:audio-state",event=>{
  const detail=event.detail||{};
  setStatus(detail.enabled?"Sound active · scene: "+detail.scene:"Soundscape stopped.");
  if(enable)enable.textContent=detail.enabled?"Restart soundscape":"Activate world sound";
 });
 g.addEventListener("nu:audio-caption",event=>{const caption=$("audio-caption");if(caption&&event.detail)caption.textContent=event.detail.text||"";});
})(window);
