/* N.U Graphics Runtime v0.4 — canonical image base with owner-directed emergency blank mode. */
(function(g){
"use strict";
let running=false,observer=null;
function activeClass(el){return !!(el&&el.classList.contains("active"));}
function modeFromPage(){
 const active=id=>{const el=document.getElementById(id);return !!(el&&el.classList.contains("active"));};
 if(active("article-view"))return "focus";
 if(active("game-view"))return "game";
 return "ambient";
}
function syncPageState(){
 const intro=document.getElementById("intro"),menu=document.getElementById("menu"),profile=document.getElementById("profile-view"),wallet=document.getElementById("wallet-view"),shop=document.getElementById("shop-view");
 const gatewayOpen=!!(document.body&&document.body.classList.contains("nu-gateway-open"));
 const frozen=!!(gatewayOpen||(intro&&!intro.classList.contains("hidden"))||(menu&&menu.classList.contains("open"))||activeClass(profile)||activeClass(wallet)||activeClass(shop));
 g.NUBackgroundEngine&&g.NUBackgroundEngine.setFrozen(frozen);
 g.NUDynamicLayers&&g.NUDynamicLayers.setFrozen&&g.NUDynamicLayers.setFrozen(frozen);
 const background=g.NUBackgroundEngine&&g.NUBackgroundEngine.getStatus?g.NUBackgroundEngine.getStatus():null;
 const backgroundDisabled=!!(background&&background.state==="disabled");
 g.NUPixelWorld&&g.NUPixelWorld.setEnabled&&g.NUPixelWorld.setEnabled(!frozen&&!backgroundDisabled&&!(background&&background.loaded));
 g.NUBackgroundEngine&&g.NUBackgroundEngine.setMode(modeFromPage());
}
function watchPage(){
 if(observer||!document.body)return;
 observer=new MutationObserver(syncPageState);
 observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});
 syncPageState();
}
async function start(sample){
 if(running)return;running=true;
 try{
  const p=await g.NUGraphicsCore.start(sample);
  g.NUBackgroundEngine.mount();
  g.NUBackgroundEngine.setQuality(p.budget);
  g.NUGameRenderAdapter.apply(p);
  watchPage();
  // Normal mode keeps the established renderer alive until the canonical image loads.
  // The explicit owner-directed emergency-blank mode is the only blank-world exception.
  function applyVisualPolicy(){
   const status=g.NUBackgroundEngine.getStatus();
   // SVG is the sole active world background. Legacy procedural layers remain quarantined.
   if(!status.loaded&&status.state!=="disabled"){
    const world=document.querySelector(".world");
    if(world)world.style.background="radial-gradient(ellipse at 50% 35%,#14283a 0,#091522 48%,#050a11 100%)";
   }
   g.NUDynamicLayers&&g.NUDynamicLayers.stop&&g.NUDynamicLayers.stop();
   g.NUPixelWorld&&g.NUPixelWorld.setEnabled&&g.NUPixelWorld.setEnabled(false);
   g.dispatchEvent(new CustomEvent("nu:graphics-ready",{detail:{profile:p,background:status,visualOverlays:status.state==="disabled"?"none-emergency-blank":"svg-only"}}));
  }
  g.addEventListener("nu:background-ready",applyVisualPolicy,{once:true});
  g.addEventListener("nu:background-missing",applyVisualPolicy,{once:true});
  applyVisualPolicy();
 }catch(error){running=false;console.warn("N.U graphics runtime fallback",error);}
}
g.NUGraphicsRuntime={start,setGameActive(active){const mode=active?"game":"ambient";g.NUBackgroundEngine&&g.NUBackgroundEngine.setMode(mode);},setMode(mode){g.NUBackgroundEngine&&g.NUBackgroundEngine.setMode(mode);}};
g.addEventListener("nu:calibrated",event=>start(event&&event.detail&&event.detail.performance),{once:true});
document.addEventListener("DOMContentLoaded",()=>{g.NUBackgroundEngine&&g.NUBackgroundEngine.mount();watchPage();},{once:true});
})(window);
// Machine-validated SVG-only policy anchor for the unified dual-pack QA hub.
