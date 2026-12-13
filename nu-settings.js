/* N.U Settings v1 — local preferences, read-only wallet tools, and accessible controls. */
(function(){
"use strict";
const KEY="nu-settings-v1";
const defaults={language:"en",master:65,music:35,ambience:30,effects:55,narration:70,quality:"auto",captions:true,reducedMotion:false};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
function read(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){return {...defaults}}}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p));window.dispatchEvent(new CustomEvent("nu:settings-change",{detail:p}));return true}catch(_){return false}}
function el(tag,attrs,text){const n=document.createElement(tag);Object.entries(attrs||{}).forEach(([k,v])=>k==="class"?n.className=v:n.setAttribute(k,v));if(text!==undefined)n.textContent=text;return n}
function init(){
 const menu=document.querySelector("#menu .menu-group[aria-label='World']");
 if(!menu||document.getElementById("menu-settings"))return;
 const link=el("button",{id:"menu-settings",type:"button",class:"menu-item"},"⚙️ SETTINGS");link.addEventListener("click",()=>{document.getElementById("nu-settings-dialog").showModal();});menu.append(link);
 const style=el("link",{rel:"stylesheet",href:"./nu-settings.css"});document.head.append(style);
 const dialog=el("dialog",{id:"nu-settings-dialog","aria-labelledby":"nu-settings-title"});
 dialog.innerHTML=`
 <form method="dialog" class="nu-settings-shell">
 <header class="nu-settings-head"><div><p class="nu-settings-kicker">N.U · CONTROL CENTER</p><h2 id="nu-settings-title">Settings</h2></div><button class="nu-settings-close" value="close" aria-label="Close settings">×</button></header>
 <nav class="nu-settings-tabs" aria-label="Settings sections">
 <button type="button" data-tab="options" aria-selected="true">Options</button><button type="button" data-tab="launcher">Launcher</button><button type="button" data-tab="identity">Identity</button><button type="button" data-tab="audio">Audio</button><button type="button" data-tab="visuals">Visuals</button><button type="button" data-tab="accessibility">Accessibility</button><button type="button" data-tab="wallet">Wallet tools</button>
 </nav>
 <section data-panel="options"><h3>Language / زبان</h3><label class="nu-setting-field">Interface language<select id="nu-language"><option value="en">🇬🇧 English (default)</option><option value="zh">🇨🇳 中文 · Chinese</option><option value="hi">🇮🇳 हिन्दी · Hindi</option><option value="es">🇪🇸 Español · Spanish</option><option value="pt">🇵🇹 Português · Portuguese</option><option value="fr">🇫🇷 Français · French</option><option value="ja">🇯🇵 日本語 · Japanese</option><option value="fa">🇮🇷 فارسی · Persian</option><option value="ar">🇸🇦 العربية · Arabic</option></select></label><p class="nu-setting-note">Flags are supplementary; the language name is always shown. The preference is saved locally. Full translation coverage is a separate implementation task.</p></section>
 <section data-panel="launcher" hidden><h3>Launcher</h3><p>Open the existing hardware calibration and product identity screens.</p><a href="./launcher.html">Open Launcher →</a></section>
 <section data-panel="identity" hidden><h3>Identity</h3><p>Player identity and appearance tools currently live in the Player Profile demo.</p><button type="button" data-open-profile>Open Player Profile</button><p class="nu-setting-note">A full pixel-avatar editor is not yet connected.</p></section>
 <section data-panel="audio" hidden><h3>Audio mixer</h3><p>All sound is opt-in. Audio starts only after a deliberate user action.</p><div id="nu-audio-controls"></div><button type="button" id="nu-audio-test">Play test tone</button><button type="button" id="nu-audio-stop">Stop audio</button><p class="nu-setting-note">Master and bus levels are preferences; no background audio is started automatically.</p></section>
 <section data-panel="visuals" hidden><h3>Visual quality</h3><label class="nu-setting-field">Quality profile<select id="nu-quality"><option value="auto">Automatic · respect calibration</option><option value="economy">Economy</option><option value="balanced">Balanced</option><option value="enhanced">Enhanced</option><option value="ultra">Ultra · calibration-limited</option></select></label><p class="nu-setting-note">A requested quality never overrides the hardware calibration ceiling. The current graphics runtime remains authoritative.</p></section>
 <section data-panel="accessibility" hidden><h3>Accessibility</h3><label><input id="nu-captions" type="checkbox"> Captions and text equivalents where available</label><label><input id="nu-reduced-motion" type="checkbox"> Reduce non-essential motion</label><p>Use browser zoom and operating-system contrast settings where needed. Screen-reader and blind/low-vision human QA remains required before accessibility certification.</p></section>
 <section data-panel="wallet" hidden><h3>Wallet desk · read only</h3><p>Abacus, calculator and notebook do not write to Wallet balances or transactions.</p><div id="nu-wallet-readonly" aria-live="polite"></div><div class="nu-abacus"><strong>Scratch abacus · separate from Wallet</strong><button type="button" id="nu-abacus-minus" aria-label="Decrease scratch count">−</button><output id="nu-abacus-value">0</output><button type="button" id="nu-abacus-plus" aria-label="Increase scratch count">+</button><button type="button" id="nu-abacus-reset">Reset</button></div><div class="nu-calc"><label>Calculator <input id="nu-calc-expression" inputmode="decimal" placeholder="e.g. 12 * 4 + 3"></label><button type="button" id="nu-calc-run">Calculate</button><output id="nu-calc-result">—</output></div><label class="nu-setting-field">Notebook<textarea id="nu-wallet-notes" rows="4" placeholder="Private notes on this device"></textarea></label><button type="button" id="nu-notes-save">Save notes</button><p id="nu-notes-status" role="status"></p></section>
 <footer class="nu-settings-foot"><span id="nu-settings-status" role="status">Saved on this device.</span><button value="close">Close</button></footer>
 </form>`;
 document.body.append(dialog);

 const state=read();document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";document.body.classList.toggle("nu-reduced-motion",!!state.reducedMotion);
 const header=document.querySelector(".topbar");
 if(header&&!document.getElementById("nu-home-language")){
  const wrap=el("label",{class:"nu-home-language"},"Language ");
  const picker=el("select",{id:"nu-home-language","aria-label":"Interface language"});
  [["en","🇬🇧 English"],["zh","🇨🇳 中文"],["hi","🇮🇳 हिन्दी"],["es","🇪🇸 Español"],["pt","🇵🇹 Português"],["fr","🇫🇷 Français"],["ja","🇯🇵 日本語"],["fa","🇮🇷 فارسی"],["ar","🇸🇦 العربية"]].forEach(([v,n])=>{const o=el("option",{value:v},n);picker.append(o);});
  picker.value=state.language;wrap.append(picker);header.insertBefore(wrap,header.querySelector("#menu-open"));
  picker.addEventListener("change",()=>{state.language=picker.value;document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";const inDialog=document.getElementById("nu-language");if(inDialog)inDialog.value=state.language;save(state);});
 }

 const tabs=[...dialog.querySelectorAll("[data-tab]")],panels=[...dialog.querySelectorAll("[data-panel]")];
 function activate(name){tabs.forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));panels.forEach(p=>p.hidden=p.dataset.panel!==name);if(name==="wallet")renderWallet();}
 tabs.forEach(b=>b.addEventListener("click",()=>activate(b.dataset.tab)));
 dialog.querySelector("#nu-language").value=state.language;
 dialog.querySelector("#nu-language").addEventListener("change",e=>{state.language=e.target.value;document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";const homePicker=document.getElementById("nu-home-language");if(homePicker)homePicker.value=state.language;save(state);dialog.querySelector("#nu-settings-status").textContent="Language preference saved.";});
 const audioRoot=dialog.querySelector("#nu-audio-controls");
 for(const [key,label] of [["master","Master"],["music","Music"],["ambience","Ambience"],["effects","Game / UI effects"],["narration","Narration / assistive"]]){
  const wrap=el("label",{class:"nu-setting-field"},label+" · "+state[key]+"%"),range=el("input",{type:"range",min:"0",max:"100",value:String(state[key]),"aria-label":label+" volume"});range.addEventListener("input",()=>{state[key]=clamp(range.value,0,100);wrap.firstChild.textContent=label+" · "+state[key]+"%";save(state);});wrap.append(range);audioRoot.append(wrap);
 }
 dialog.querySelector("#nu-quality").value=state.quality;
 dialog.querySelector("#nu-quality").addEventListener("change",e=>{state.quality=e.target.value;save(state);});
 for(const [id,key] of [["nu-captions","captions"],["nu-reduced-motion","reducedMotion"]]){const c=dialog.querySelector("#"+id);c.checked=!!state[key];c.addEventListener("change",()=>{state[key]=c.checked;if(key==="reducedMotion")document.body.classList.toggle("nu-reduced-motion",c.checked);save(state);});}
 dialog.querySelector("#nu-audio-test").addEventListener("click",()=>{if(window.NUSonification)window.NUSonification.testTone(state.master/100);else if(window.NUAudio)window.NUAudio.testTone(state.master/100);else dialog.querySelector("#nu-settings-status").textContent="Audio engine is not loaded on this page.";});
 dialog.querySelector("#nu-audio-stop").addEventListener("click",()=>window.NUSonification?.stop());
 dialog.querySelector("[data-open-profile]").addEventListener("click",()=>{dialog.close();document.getElementById("menu-close")?.click();document.getElementById("menu-profile")?.click();});
 function renderWallet(){
  const host=dialog.querySelector("#nu-wallet-readonly");host.replaceChildren();
  try{const save=window.NU&&typeof window.NU.load==="function"?window.NU.load():null;const data=window.NUWallet&&save?window.NUWallet.normalizeSave(save):null;
   if(!data){host.textContent="Wallet data is unavailable on this page.";return;}
   const grid=el("div",{class:"nu-wallet-read-grid"});
   [["XP",data.xp],["Level",data.level],["Mana",data.mana],["HP",data.hp],["X Credits",data.xCredits],["N Credits",data.nCredits],["Casino Credits",data.casinoCredits]].forEach(([k,v])=>grid.append(el("div",{},k+": "+v)));
   host.append(grid,el("p",{class:"nu-setting-note"},"Snapshot only · "+(Array.isArray(data.transactions)?data.transactions.length:0)+" stored transaction records. No write operation performed."));
  }catch(_){host.textContent="Wallet snapshot could not be read safely.";}
 }
 dialog.querySelector("#nu-calc-run").addEventListener("click",()=>{const expr=dialog.querySelector("#nu-calc-expression").value.trim();try{const tokens=expr.match(/\d+(?:\.\d+)?|[()+*/%-]/g)||[];if(!expr||tokens.join("")!==expr.replace(/\s/g,""))throw new Error();let i=0;function atom(){const t=tokens[i++];if(t==="("){const v=sum();if(tokens[i++]!==")")throw new Error();return v;}if(t==="-")return -atom();if(t==="+")return atom();if(!t||!/^\d+(?:\.\d+)?$/.test(t))throw new Error();return Number(t);}function product(){let v=atom();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],b=atom();v=op==="*"?v*b:op==="/"?v/b:v%b;}return v;}function sum(){let v=product();while(["+","-"].includes(tokens[i])){const op=tokens[i++],b=product();v=op==="+"?v+b:v-b;}return v;}const result=sum();if(i!==tokens.length||!Number.isFinite(result))throw new Error();dialog.querySelector("#nu-calc-result").textContent=String(result);}catch(_){dialog.querySelector("#nu-calc-result").textContent="Invalid expression";}});
 let abacus=0;const abacusOut=dialog.querySelector("#nu-abacus-value");dialog.querySelector("#nu-abacus-plus").addEventListener("click",()=>{abacus=Math.min(999999,abacus+1);abacusOut.textContent=String(abacus)});dialog.querySelector("#nu-abacus-minus").addEventListener("click",()=>{abacus=Math.max(0,abacus-1);abacusOut.textContent=String(abacus)});dialog.querySelector("#nu-abacus-reset").addEventListener("click",()=>{abacus=0;abacusOut.textContent="0"});
 dialog.querySelector("#nu-wallet-notes").value=localStorage.getItem("nu-wallet-notes-v1")||"";
 dialog.querySelector("#nu-notes-save").addEventListener("click",()=>{try{localStorage.setItem("nu-wallet-notes-v1",dialog.querySelector("#nu-wallet-notes").value);dialog.querySelector("#nu-notes-status").textContent="Notes saved locally. Wallet balances unchanged."}catch(_){dialog.querySelector("#nu-notes-status").textContent="Could not save notes in this browser."}});
 dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close();});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
window.NUSettings={read,save};
})();