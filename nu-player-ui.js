/* N.U Generation 1 — player wallet and identity-card views. */
(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const walletView=$("wallet-view"),bagView=$("bag-view"),inventoryView=$("inventory-view"),profileView=$("profile-view");
  if(!window.NU||!window.NUWallet||!walletView||!bagView||!inventoryView||!profileView)return;
  function load(){return NUWallet.normalizeSave(NU.load());}
  function persist(save){return NU.save(save);}
  function safeText(value,fallback){return typeof value==="string"&&value.trim()?value.trim().slice(0,32):fallback;}
  function makePlayerId(){
    const bytes=new Uint8Array(6);
    if(window.crypto&&window.crypto.getRandomValues)window.crypto.getRandomValues(bytes);
    else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
    return "NU-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("").toUpperCase();
  }
  function ensureIdentity(){
    const s=load();
    if(!s.playerId){s.playerId=makePlayerId();s.displayName="";s.callsign="";if(persist(s))window.dispatchEvent(new CustomEvent("nu:identity-updated",{detail:{playerId:s.playerId,displayName:s.displayName,callsign:s.callsign}}));}
    return s;
  }
  function ledgerOperationKey(item){
    const id=String(item&&item.id||"");
    return id.replace(/\|(xp|capsule|hp)$/,"");
  }
  function groupLedgerTransactions(entries){
    const groups=[];
    entries.forEach(item=>{
      const key=ledgerOperationKey(item),last=groups[groups.length-1];
      if(key&&last&&last.key===key)last.items.push(item);
      else groups.push({key,items:[item]});
    });
    return groups;
  }
  function mergeLedgerDeltas(items){
    const totals=new Map();
    items.forEach(item=>Object.entries(item&&item.deltas||{}).forEach(([key,value])=>{
      const amount=Number(value);
      if(Number.isFinite(amount))totals.set(key,(totals.get(key)||0)+amount);
    }));
    return Array.from(totals.entries());
  }
  function renderWallet(){
    const s=load(),root=$("wallet-assets"),history=$("wallet-transactions");
    if(!root||!history)return;
    const rows=NUWallet.assetRows(s).filter(row=>Number(row.value)>0);
    root.replaceChildren();
    if(!rows.length){
      const empty=document.createElement("p");
      empty.className="wallet-muted";
      empty.textContent="No earned assets yet. Your first acquired asset will appear here.";
      root.appendChild(empty);
    }else{
      rows.forEach(row=>{
        const card=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong");
        card.className="wallet-asset";
        card.dataset.assetGroup=String(row.group||"game").replace(/[^a-z0-9_-]/gi,"");
        label.textContent=String(row.label||row.key);
        value.textContent=Number(row.value).toLocaleString(undefined,{maximumFractionDigits:8})+String(row.unit||"");
        card.append(label,value);
        root.appendChild(card);
      });
    }
    const summary=$("wallet-asset-summary");
    if(summary){const currencies=rows.filter(row=>row.group==="currency"||row.group==="games").length;summary.hidden=rows.length===0;summary.textContent=rows.length?[rows.length+" OWNED ASSET TYPES",...(currencies>0?[currencies+" GAME / CREDIT TYPES"]:[])].join(" · "):"";}
    history.replaceChildren();
    const tx=s.transactions.slice(-24).reverse();
    if(!tx.length){const empty=document.createElement("p");empty.className="wallet-muted";empty.textContent="No recorded wallet transactions yet.";history.appendChild(empty);return;}
    groupLedgerTransactions(tx).forEach(group=>{
      const deltas=mergeLedgerDeltas(group.items).filter(([key,value])=>key!=="hp"&&Number(value)!==0);
      if(!deltas.length)return;
      const row=document.createElement("div"),title=document.createElement("span"),detail=document.createElement("small");
      row.className="wallet-transaction";
      const item=group.items[0],source=String(item.gameId||item.source||"wallet");
      const sourceNames={bubble:"Bubble Hunt",mana:"Mana Collector",chaos:"Chaos Attack","nu.store":"Store","nu.casino":"Casino","nu.studio":"Studio"};
      title.textContent=sourceNames[source]||source.toUpperCase();
      detail.textContent=deltas.map(([key,value])=>{
        const label=key==="hpPills"?"HP Capsule":key==="xp"?"XP":key==="mana"?"Mana":key==="manaCapsules"?"Mana Capsule":key;
        return (Number(value)>0?"+":"")+Number(value)+" "+label;
      }).join(" · ");
      row.append(title,detail);history.appendChild(row);
    });
  }
  function healthItemDisplayLabel(itemName){
    const raw=String(itemName||"Health item");
    const aliases={"Golden HP Capsule":"HP Cap."};
    return aliases[raw]||raw;
  }
  function renderHealth(){
    if(!window.NUHealth)return;
    const groups=[
      {key:"medicationUses",id:"health-medications",empty:"No medicine or health-item uses recorded."},
      {key:"damage",id:"health-damage",empty:"No damage events recorded."},
      {key:"healing",id:"health-healing",empty:"No healing events recorded."},
      {key:"deaths",id:"health-deaths",empty:"No deaths recorded across games."},
      {key:"waveSummaries",id:"health-waves",empty:"No settled Wave summaries recorded yet."}
    ];
    groups.forEach(group=>{
      const root=$(group.id);if(!root)return;
      root.replaceChildren();
      const events=group.key==="waveSummaries"?window.NUHealth.getWaveHistory().slice().reverse():window.NUHealth.getHistory(group.key).slice().reverse();
      if(!events.length){const empty=document.createElement("p");empty.className="health-history-empty";empty.textContent=group.empty;root.appendChild(empty);return;}
      events.forEach(item=>{
        const row=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("small");
        row.className="health-history-row";
        const gameNames={bubble:"Bubble Hunt",mana:"Mana Collector",chaos:"Chaos Attack"};
        if(group.key==="medicationUses"){
          const itemName=String(item.itemName||"Health item"),effect=String(item.effect||"used");
          title.textContent=healthItemDisplayLabel(itemName)+" · "+effect;
          title.title=itemName;
          title.setAttribute("aria-label",itemName+" · "+effect);
        }
        else if(group.key==="damage")title.textContent="−"+String(item.amount||0)+" HP · "+String(item.reason||"Damage");
        else if(group.key==="healing")title.textContent="+"+String(item.amount||0)+" HP · "+String(item.source||"Healing");
        else if(group.key==="deaths")title.textContent="DEATH · "+String(item.reason||"Game event");
        else title.textContent=(gameNames[item.gameId]||String(item.gameId||"Game"))+" · WAVE "+String(item.waveId||"").slice(-5);
        const date=item.at?new Date(item.at):null;
        const when=date&&!Number.isNaN(date.getTime())?date.toLocaleString():"Time unavailable";
        if(group.key==="waveSummaries"){
          const damage=Number(item.damageTaken)||0,hpDelta=Number(item.hpDelta)||0;
          const signed=value=>(value>0?"+":"")+String(value);
          const gameName=gameNames[item.gameId]||String(item.gameId||"Game");
          title.textContent=gameName+": "+signed(damage)+" Damage · "+signed(hpDelta)+" HP";
          detail.textContent="Wave "+String(item.waveId||"").slice(-5)+" · "+when;
        }else detail.textContent=[when,"GAME "+String(item.gameId||"unknown"),item.hpAfter!==undefined&&item.hpAfter!==null?"HP "+item.hpAfter:"",item.effectAmount?"HEAL "+item.effectAmount+" HP":"",item.hpBefore!==undefined&&item.hpBefore!==null?"HP BEFORE "+item.hpBefore:""].filter(Boolean).join(" · ");
        row.append(title,detail);root.appendChild(row);
      });
    });
  }
  function renderInventory(){
    const root=$("inventory-items");if(!root)return;
    const rows=NUWallet.inventoryRows(load());
    root.replaceChildren();
    if(!rows.length){
      const empty=document.createElement("p");empty.className="wallet-muted";
      empty.textContent="Your inventory is empty. Items collected or acquired in supported games will appear here.";
      root.appendChild(empty);return;
    }
    rows.forEach(item=>{
      const card=document.createElement("div"),name=document.createElement("strong"),count=document.createElement("span"),group=document.createElement("small");
      card.className="inventory-item";name.textContent=String(item.label||item.key);
      count.textContent="×"+Number(item.value).toLocaleString(undefined,{maximumFractionDigits:8});
      group.textContent=String(item.group||"item").toUpperCase();
      card.append(name,count,group);root.appendChild(card);
    });
  }
  function renderManaHistory(){
    const root=$("wallet-mana-history");if(!root)return;
    const entries=load().transactions.filter(item=>item&&item.deltas&&Object.entries(item.deltas).some(([key,value])=>/mana|nbi|arcane|shield|magic/i.test(key)&&Number(value)!==0)).slice(-24).reverse();
    root.replaceChildren();
    if(!entries.length){
      const empty=document.createElement("p");empty.className="wallet-muted";
      empty.textContent="No Mana-linked game or Store changes have been recorded yet.";
      root.appendChild(empty);return;
    }
    const labels={mana:"Mana",manaCapsules:"Mana Capsule",nbiCharge:"N-BI Arcane Charge",arcaneShieldCharge:"Arcane Shield Charge",shieldCharge:"Shield Charge"};
    groupLedgerTransactions(entries).forEach(group=>{
      const deltas=mergeLedgerDeltas(group.items).filter(([key,value])=>/mana|nbi|arcane|shield|magic/i.test(key)&&Number(value)!==0);
      if(!deltas.length)return;
      const row=document.createElement("div"),title=document.createElement("span"),detail=document.createElement("small");
      row.className="wallet-transaction";
      const item=group.items[0],source=String(item.gameId||item.source||"wallet"),names={bubble:"Bubble Hunt",mana:"Mana Collector",chaos:"Chaos Attack","nu.store":"Store","nu.casino":"Casino"};
      title.textContent=names[source]||source.toUpperCase();
      detail.textContent=deltas.map(([key,value])=>(Number(value)>0?"+":"")+Number(value)+" "+(labels[key]||key)).join(" · ");
      row.append(title,detail);root.appendChild(row);
    });
  }
  function renderProfile(){
    if(!$("player-id"))return;
    const s=ensureIdentity(),name=safeText(s.displayName,"N.U Explorer"),callsign=safeText(s.callsign,"Unassigned");
    $("player-id").textContent=s.playerId;
    $("player-display-name").textContent=name;
    $("player-callsign").textContent=callsign;
    $("player-level").textContent=String(s.level);
    $("player-xp").parentElement.hidden=false;
    $("player-xp").textContent=s.xp+" / 100 XP";
    $("player-xp-progress").style.width=(s.xp%100)+"%";
    $("player-xp-progress").setAttribute("aria-valuenow",String(s.xp%100));
    $("player-hp").textContent=s.hp+"/10";
    $("player-mana").parentElement.hidden=s.mana<1;
    $("player-mana").textContent=s.mana>0?String(s.mana):"";
    $("player-name-input").value=s.displayName||"";
    $("player-callsign-input").value=s.callsign||"";
  }
  const viewStack=[];
  function setWalletTab(name){
    document.querySelectorAll("[data-wallet-tab]").forEach(button=>{const active=button.dataset.walletTab===name;button.classList.toggle("is-active",active);button.setAttribute("aria-selected",String(active));button.tabIndex=active||button.dataset.walletTab==="profile"?0:-1;});
    document.querySelectorAll("[data-wallet-panel]").forEach(panel=>{panel.hidden=panel.dataset.walletPanel!==name;});
    if(name==="transactions")renderWallet();
    if(name==="health")renderHealth();
    if(name==="mana")renderManaHistory();
  }
  function open(view,replaceCurrent=false){
    const activeView=document.querySelector(".view.active");
    if(activeView&&activeView!==view){
      if(replaceCurrent){const previous=viewStack[viewStack.length-1];if(previous&&previous.view===view)viewStack.pop();}
      else viewStack.push({view:activeView,focus:document.activeElement});
    }
    window.dispatchEvent(new Event("nu:player-overlay-open"));
    document.querySelectorAll(".view").forEach(el=>el.classList.remove("active"));
    view.classList.add("active");
    document.body.classList.remove("article-mode");
    if(view===walletView){setWalletTab("balances");renderWallet();}
    else if(view===inventoryView)renderInventory();
    else if(view===profileView)renderProfile();
    const menu=$("menu");if(menu)menu.classList.remove("open");
    const heading=view.querySelector(".view-head h2");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  function close(){
    if(profileView.classList.contains("active")){["demo-name","demo-call","demo-family","demo-age","demo-age-band","demo-bio","demo-interests","demo-passphrase-test"].forEach(id=>{const field=$(id);if(field)field.value="";});const warning=$("demo-profile-warning");if(warning)warning.hidden=true;applyAppearance(true);resetWorkshop();}
    document.querySelectorAll(".view").forEach(el=>el.classList.remove("active"));
    const previous=viewStack.pop(),returnView=previous&&previous.view?previous.view:$("home-view");returnView.classList.add("active");
    const returnTarget=previous&&previous.focus;
    const hidden=returnTarget&&(!returnTarget.isConnected||returnTarget.closest(".view:not(.active)")||returnTarget.closest("#menu:not(.open)")||returnTarget.closest("#nu-hex-gateway:not(.is-open)")||returnTarget.closest("[hidden]"));
    if(returnTarget&&!hidden)returnTarget.focus({preventScroll:true});
    else if(returnTarget&&returnTarget.closest&&returnTarget.closest("#nu-hex-gateway")){const trigger=document.querySelector(".nu-gateway-trigger");if(trigger)trigger.focus({preventScroll:true});}
    else{const heading=returnView.querySelector(".view-head h2");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}else{$("menu-open")?.focus({preventScroll:true});}}
    window.dispatchEvent(new Event("nu:player-overlay-close"));
  }
  $("bag-back").addEventListener("click",close);
  $("inventory-back").addEventListener("click",close);
  $("wallet-back").addEventListener("click",close);
  const demoFields=["demo-name","demo-call","demo-family","demo-age","demo-age-band","demo-bio","demo-interests"];
  demoFields.forEach(id=>{const field=$(id);if(field){["input","change"].forEach(type=>field.addEventListener(type,()=>{$("demo-profile-warning").hidden=false;}));}});
  const appearanceDefaults={hue:205,tone:0,lightness:48,saturation:72};
  const appearanceCard=$("profile-view").querySelector(".demo-profile-card");
  const appearancePanel=$("profile-view").querySelector(".demo-profile-appearance");
  const appearanceControls={hue:$("demo-card-hue"),tone:$("demo-card-tone"),lightness:$("demo-card-lightness"),saturation:$("demo-card-saturation")};
  function applyAppearance(reset){
    if(!appearanceCard)return;
    Object.entries(appearanceControls).forEach(([key,control])=>{
      if(!control)return;
      if(reset)control.value=String(appearanceDefaults[key]);
    });
    const hue=Number(appearanceControls.hue&&appearanceControls.hue.value||appearanceDefaults.hue);
    const tone=Number(appearanceControls.tone&&appearanceControls.tone.value||0);
    const lightness=Number(appearanceControls.lightness&&appearanceControls.lightness.value||appearanceDefaults.lightness);
    const saturation=Number(appearanceControls.saturation&&appearanceControls.saturation.value||appearanceDefaults.saturation);
    appearanceCard.style.setProperty("--demo-card-hue",String(hue));
    if(appearancePanel)appearancePanel.style.setProperty("--demo-card-hue",String(hue));
    appearanceCard.style.setProperty("--demo-card-lightness",lightness+"%");
    appearanceCard.style.setProperty("--demo-card-saturation",saturation+"%");
    appearanceCard.style.setProperty("--demo-neutral-rgb",tone>=0?"255,255,255":"0,0,0");
    appearanceCard.style.setProperty("--demo-neutral-alpha",String(Math.abs(tone)/100*(tone>=0?.42:.52)));
    const hueValue=$("demo-card-hue-value"),toneValue=$("demo-card-tone-value"),lightValue=$("demo-card-lightness-value"),satValue=$("demo-card-saturation-value");
    if(hueValue)hueValue.textContent=hue+"°";
    if(toneValue)toneValue.textContent=tone===0?"NEUTRAL":tone>0?"WHITE "+tone+"%":"DARK "+Math.abs(tone)+"%";
    if(lightValue)lightValue.textContent=lightness+"%";
    if(satValue)satValue.textContent=saturation+"%";
  }
  Object.values(appearanceControls).forEach(control=>{if(control)control.addEventListener("input",()=>applyAppearance(false));});
  applyAppearance(false);
  const demoPublicPreview=$("demo-public-preview"),demoPrivatePreview=$("demo-private-preview"),demoPrivateState=$("demo-private-state");
  const publicToggles=[...document.querySelectorAll("[data-demo-public]")];
  function renderPublicPreview(){
    if(!demoPublicPreview)return;
    const privateMode=!!(demoPrivatePreview&&demoPrivatePreview.checked);
    if(demoPrivateState)demoPrivateState.textContent=privateMode?"OPEN · SIMULATED":"CLOSED";
    const selected=publicToggles.filter(toggle=>toggle.checked).map(toggle=>{
      const field=$(toggle.dataset.demoPublic),value=field&&field.value.trim();
      const label=field&&(field.closest("label")?.childNodes[0]?.textContent||field.previousElementSibling?.textContent||toggle.dataset.demoPublic);
      return value?label.replace(/\s+/g," ").trim()+": "+value:null;
    }).filter(Boolean);
    const cardMode=$("demo-card-privacy")?.value||"optional";
    const prefix=cardMode==="required"?"REQUIRED CARD CONCEPT · ":cardMode==="local-required"?"LOCAL IDENTITY REQUIRED · PUBLIC CARD OPTIONAL · ":"OPTIONAL PUBLIC CARD · ";
    demoPublicPreview.textContent=privateMode?"PRIVATE VIEW PREVIEW · This is only a visual simulation.":prefix+(selected.length?selected.join(" · "):"No public fields selected.");
  }
  publicToggles.forEach(toggle=>toggle.addEventListener("change",renderPublicPreview));
  demoFields.forEach(id=>{const field=$(id);if(field)field.addEventListener("input",renderPublicPreview);});
  if(demoPrivatePreview)demoPrivatePreview.addEventListener("change",renderPublicPreview);
  const appearanceConfirm=$("demo-appearance-confirm"),appearanceReset=$("demo-appearance-reset"),appearanceState=$("demo-appearance-state");
  const lockPolicy=$("demo-lock-policy");
  const appearanceEditableIds=["demo-card-hue","demo-card-tone","demo-card-lightness","demo-card-saturation","demo-frame-material","demo-card-font","demo-corners","demo-holo","demo-glow","demo-glass","demo-scanlines","demo-data-texture","demo-motion","demo-reduced-effects","demo-high-contrast","demo-quality"];
  let appearanceLocked=false;
  function setAppearanceLock(locked){
    appearanceLocked=locked;
    const policy=lockPolicy?lockPolicy.value:"full";
    const lockFields=locked&&(policy==="full"||policy==="appearance-fields");
    appearanceEditableIds.forEach(id=>{const control=$(id);if(control)control.disabled=locked;});
    demoFields.forEach(id=>{const field=$(id);if(field)field.disabled=lockFields;});
    publicToggles.forEach(toggle=>{toggle.disabled=locked&&policy==="full";});
    document.querySelectorAll("[data-demo-editable]").forEach(control=>{
      const photoControl=["demo-image-fit","demo-placement-mode"].includes(control.id);
      const fieldControl=["demo-age-model","demo-age-band","demo-bio","demo-interests"].includes(control.id);
      control.disabled=locked&&(policy==="full"||appearanceEditableIds.includes(control.id)||policy==="appearance-fields"&&fieldControl)&&!photoControl;
    });
    if(demoPrivatePreview)demoPrivatePreview.disabled=locked&&policy==="full";
    if(appearanceConfirm)appearanceConfirm.disabled=locked;
    if(appearanceReset)appearanceReset.disabled=locked;
    if(appearanceState)appearanceState.textContent=locked?"STAGE B · LOCK SIMULATION ACTIVE · "+policy.toUpperCase()+" · PHOTO / POSITION REMAIN EDITABLE":"STAGE A · APPEARANCE IS NOT CONFIRMED";
  }
  if(appearanceConfirm)appearanceConfirm.addEventListener("click",()=>setAppearanceLock(true));
  if(appearanceReset)appearanceReset.addEventListener("click",()=>{setAppearanceLock(false);applyAppearance(true);applyVisualDesign(true);});
  const avatarEl=document.querySelector("#profile-view .demo-avatar");
  const imageUploadPreview=$("demo-image-upload-preview");
  const imageDownloadPreview=$("demo-image-download-preview");
  const imageState=$("demo-image-state");
  const demoImageNotice="DEMO ONLY · IMAGE UPLOAD AND RECOVERY ARE DISABLED. NO FILE IS OPENED, READ, UPLOADED OR SAVED.";
  if(imageUploadPreview)imageUploadPreview.addEventListener("click",()=>{if(imageState)imageState.textContent=demoImageNotice;});
  if(imageDownloadPreview)imageDownloadPreview.addEventListener("click",()=>{if(imageState)imageState.textContent="DEMO ONLY · THERE IS NO PREVIOUS IMAGE TO DOWNLOAD. OPERATIONAL BUILDS WILL OFFER A RECOVERY COPY BEFORE REPLACEMENT.";});
  function resetWorkshop(){
    publicToggles.forEach(toggle=>{toggle.checked=false;});
    if(demoPrivatePreview)demoPrivatePreview.checked=false;
    document.querySelectorAll("[data-demo-placement]").forEach((button,index)=>button.setAttribute("aria-pressed",String(index===0)));
    if(imageState)imageState.textContent="DEMO PREVIEW ONLY · NO IMAGE IS READ, UPLOADED OR SAVED";
    ["demo-age-model","demo-stats-location","demo-card-privacy","demo-lock-policy","demo-image-fit","demo-placement-mode"].forEach(id=>{const el=$(id);if(el)el.selectedIndex=0;});
    if($("demo-recovery-mode"))$("demo-recovery-mode").value="compare";
    ["demo-auth-model","demo-platform-target","demo-launcher-model","demo-save-model","demo-export-model","demo-import-model","demo-sync-model"].forEach(id=>{const el=$(id);if(el)el.selectedIndex=0;});
    ["demo-share-consent","demo-scanlines","demo-data-texture","demo-motion","demo-reduced-effects","demo-high-contrast"].forEach(id=>{const el=$(id);if(el)el.checked=id==="demo-scanlines";});
    ["demo-share-state","demo-auth-state","demo-recovery-state","demo-storage-state","demo-storage-options-preview"].forEach((id,index)=>{const el=$(id);if(el)el.textContent=["NO SHARE PREVIEW REQUESTED","PRIVATE ACCESS NOT TESTED · NO AUTHENTICATION","RECOVERY FLOW NOT TESTED · NO DATA RECOVERED","NO SAVE / EXPORT / IMPORT / SYNC PERFORMED","DELIVERY / STORAGE OPTIONS ARE CONCEPTS ONLY · NO BUILD OR SERVICE CREATED"][index];});
    if($("demo-passphrase-test"))$("demo-passphrase-test").value="";
    applyAppearance(true);applyVisualDesign(true);applyAgeModel();applyStatsLocation();applyStorageOptions();setAppearanceLock(false);renderPublicPreview();
  }
  renderPublicPreview();
  function applyAgeModel(){
    const mode=$("demo-age-model")?.value||"compare";
    const exact=$("demo-age-exact-field"),band=$("demo-age-band")?.closest("label");
    const exactToggle=publicToggles.find(toggle=>toggle.dataset.demoPublic==="demo-age")?.closest("label");
    const bandToggle=publicToggles.find(toggle=>toggle.dataset.demoPublic==="demo-age-band")?.closest("label");
    if(exact)exact.hidden=mode==="band"||mode==="none";
    if(band)band.hidden=mode==="exact"||mode==="none";
    if(exactToggle){exactToggle.hidden=mode==="band"||mode==="none";if(exactToggle.hidden){const toggle=exactToggle.querySelector("input");if(toggle)toggle.checked=false;}}
    if(bandToggle){bandToggle.hidden=mode==="exact"||mode==="none";if(bandToggle.hidden){const toggle=bandToggle.querySelector("input");if(toggle)toggle.checked=false;}}
    renderPublicPreview();
  }
  function applyStatsLocation(){
    const mode=$("demo-stats-location")?.value||"separate",preview=$("demo-stats-preview");
    const labels={card:"CITIZEN CARD PREVIEW · HP / XP / MANA (GAME DATA ONLY)",separate:"SEPARATE GAME HUD PREVIEW · HP / XP / MANA",wallet:"WALLET PROJECTION PREVIEW · GAME ASSET VIEW",hidden:"STATS HIDDEN FROM PROFILE"};
    if(preview)preview.textContent=labels[mode]+" · NO SAMPLE VALUES OR FABRICATED STATS";
    const onCard=$("demo-stats-card-preview");if(onCard)onCard.hidden=mode!=="card";
  }
  $("demo-age-model")?.addEventListener("change",applyAgeModel);applyAgeModel();
  $("demo-stats-location")?.addEventListener("change",applyStatsLocation);applyStatsLocation();
  function applyStorageOptions(){
    const ids=["demo-auth-model","demo-platform-target","demo-launcher-model","demo-save-model","demo-export-model","demo-import-model","demo-sync-model"];
    const values=ids.map(id=>$(id)?.selectedOptions?.[0]?.textContent||"Not selected");
    const out=$("demo-storage-options-preview");
    if(out)out.textContent=values.join(" · ")+" · CONCEPT PREVIEW ONLY · NO BUILD / SAVE / EXPORT / IMPORT / SERVER";
  }
  ["demo-auth-model","demo-platform-target","demo-launcher-model","demo-save-model","demo-export-model","demo-import-model","demo-sync-model"].forEach(id=>$(id)?.addEventListener("change",applyStorageOptions));
  applyStorageOptions();

  $("demo-lock-policy")?.addEventListener("change",()=>{if(appearanceLocked)setAppearanceLock(true);});
  $("demo-image-fit")?.addEventListener("change",()=>{if(avatarEl)avatarEl.style.backgroundSize=$("demo-image-fit").value;});
  $("demo-placement-mode")?.addEventListener("change",()=>{
    const active=document.querySelector('[data-demo-placement][aria-pressed="true"]');
    if(active)active.click();
  });
  $("demo-share-preview")?.addEventListener("click",()=>{
    const consent=$("demo-share-consent")?.checked;
    const state=$("demo-share-state");
    if(state)state.textContent=consent?"CONSENT PREVIEW RECORDED LOCALLY FOR THIS SESSION · NO DATA SENT":"NO CONSENT · SHARING PREVIEW BLOCKED";
  });
  $("demo-private-yes")?.addEventListener("click",()=>{
    const pass=$("demo-passphrase-test"),state=$("demo-auth-state"),hasTestText=!!(pass&&pass.value);
    if(state)state.textContent=hasTestText?"YES FLOW PREVIEW · PRIVATE VIEW SIMULATED · NOT AUTHENTICATED":"ENTER FAKE TEST TEXT FIRST · NEVER USE A REAL PASSPHRASE";
    if(pass)pass.value="";
    if(demoPrivatePreview){demoPrivatePreview.checked=hasTestText;renderPublicPreview();}
  });
  $("demo-private-no")?.addEventListener("click",()=>{
    if(demoPrivatePreview){demoPrivatePreview.checked=false;renderPublicPreview();}
    if($("demo-auth-state"))$("demo-auth-state").textContent="NO FLOW PREVIEW · PRIVATE VIEW REMAINS CLOSED";
    if($("demo-passphrase-test"))$("demo-passphrase-test").value="";
  });
  $("demo-recovery-preview")?.addEventListener("click",()=>{
    const mode=$("demo-recovery-mode")?.value||"compare";
    if($("demo-recovery-state"))$("demo-recovery-state").textContent="RECOVERY OPTION PREVIEW · "+mode.toUpperCase()+" · NO DATA WAS SAVED OR RECOVERED";
  });
  ["demo-save-preview","demo-export-preview","demo-import-preview","demo-sync-preview"].forEach(id=>$(id)?.addEventListener("click",()=>{
    const labels={"demo-save-preview":"LOCAL SAVE SIMULATION ONLY","demo-export-preview":"ENCRYPTED EXPORT CONCEPT ONLY","demo-import-preview":"VALIDATED IMPORT CONCEPT ONLY","demo-sync-preview":"FUTURE SERVER SYNC CONCEPT ONLY"};
    if($("demo-storage-state"))$("demo-storage-state").textContent=labels[id]+" · NO FILE, SAVE OR NETWORK REQUEST CREATED";
  }));
  const visualIds=["demo-frame-material","demo-card-font","demo-corners","demo-holo","demo-glow","demo-glass","demo-scanlines","demo-data-texture","demo-motion","demo-reduced-effects","demo-high-contrast","demo-quality"];
  function applyVisualDesign(reset){
    const defaults={"demo-frame-material":"glass","demo-card-font":"mono","demo-corners":"soft","demo-holo":"60","demo-glow":"45","demo-glass":"55","demo-scanlines":true,"demo-data-texture":false,"demo-motion":false,"demo-reduced-effects":false,"demo-high-contrast":false,"demo-quality":"balanced"};
    visualIds.forEach(id=>{const el=$(id);if(el&&reset){if(el.type==="checkbox")el.checked=defaults[id];else el.value=defaults[id];}});
    const card=appearanceCard;if(!card)return;
    card.dataset.material=$("demo-frame-material").value;
    card.dataset.font=$("demo-card-font").value;
    card.dataset.corners=$("demo-corners").value;
    card.dataset.quality=$("demo-quality").value;
    card.style.setProperty("--demo-holo-opacity",String(Number($("demo-holo").value)/100));
    card.style.setProperty("--demo-glow-strength",String(Number($("demo-glow").value)/100));
    card.style.setProperty("--demo-glass-alpha",String(Number($("demo-glass").value)/100));
    card.classList.toggle("has-scanlines",!!$("demo-scanlines").checked);
    card.classList.toggle("has-data-texture",!!$("demo-data-texture").checked);
    const reduced=!!$("demo-reduced-effects").checked;
    card.classList.toggle("reduce-effects",reduced);
    card.classList.toggle("high-contrast",!!$("demo-high-contrast").checked);
    card.classList.toggle("has-ambient-motion",!!$("demo-motion").checked&&!reduced);
    if(reduced){card.classList.remove("has-scanlines","has-data-texture");card.style.setProperty("--demo-glow-strength","0");card.style.setProperty("--demo-holo-opacity","0");}
    ["holo","glow","glass"].forEach(key=>{const input=$("demo-"+key);const value=Math.max(0,Math.min(100,Math.round(Number(input.value)||0)));input.value=String(value);const out=$("demo-"+key+"-value");if(out)out.textContent=value+"%";});
  }
  visualIds.forEach(id=>{const el=$(id);if(el){el.addEventListener("input",()=>applyVisualDesign(false));el.addEventListener("change",()=>applyVisualDesign(false));}});
  applyVisualDesign(false);
  const demoClose=$("demo-profile-close"),demoClear=$("demo-profile-clear");
  if(demoClose)demoClose.addEventListener("click",close);
  if(demoClear)demoClear.addEventListener("click",close);
  profileView.addEventListener("click",event=>{if(event.target===profileView)close();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&profileView.classList.contains("active")){event.preventDefault();close();}});
  $("menu-bag").addEventListener("click",()=>open(bagView));
  document.querySelectorAll("[data-bag-destination]").forEach(button=>button.addEventListener("click",()=>{const destination=button.dataset.bagDestination;if(destination==="bag")open(bagView);else if(destination==="inventory")open(inventoryView);else if(destination==="wallet")open(walletView);else if(destination==="profile")open(profileView);}));
  $("menu-profile").addEventListener("click",()=>open(profileView));
  const walletTabButtons=[...document.querySelectorAll("[data-wallet-tab]")];
  walletTabButtons.forEach((button,index)=>{
    button.addEventListener("click",()=>{const tab=button.dataset.walletTab;if(tab==="profile"){open(profileView);return;}setWalletTab(tab);});
    button.addEventListener("keydown",event=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;
      event.preventDefault();
      const nextIndex=event.key==="Home"?0:event.key==="End"?walletTabButtons.length-1:(index+(event.key==="ArrowRight"?1:-1)+walletTabButtons.length)%walletTabButtons.length;
      const target=walletTabButtons[nextIndex],tab=target.dataset.walletTab;
      if(tab==="profile"){open(profileView);return;}
      setWalletTab(tab);target.focus({preventScroll:true});
    });
  });
  const profileWalletTabButtons=[...document.querySelectorAll("[data-profile-wallet-tab]")];
  profileWalletTabButtons.forEach(button=>button.addEventListener("click",()=>{
    const tab=button.dataset.profileWalletTab;
    if(tab==="profile")return;
    open(walletView,true);
    setWalletTab(tab);
  }));
  const identitySave=$("player-identity-save");
  if(identitySave)identitySave.addEventListener("click",()=>{
    const s=ensureIdentity();
    s.displayName=safeText($("player-name-input").value,"");
    s.callsign=safeText($("player-callsign-input").value,"");
    if(!persist(s)){ $("player-save-status").textContent="Could not save this profile in local browser storage.";return; }
    window.dispatchEvent(new CustomEvent("nu:identity-updated",{detail:{playerId:s.playerId,displayName:s.displayName,callsign:s.callsign}}));
    $("player-save-status").textContent="Player identity saved on this device.";
    window.dispatchEvent(new CustomEvent("nu:save-updated"));
    renderProfile();
  });
  const identityReset=$("player-identity-reset");
  if(identityReset)identityReset.addEventListener("click",()=>{
    const s=ensureIdentity();s.displayName="";s.callsign="";
    if(!persist(s)){$("player-save-status").textContent="Could not save this change.";return;}
    window.dispatchEvent(new CustomEvent("nu:identity-updated",{detail:{playerId:s.playerId,displayName:s.displayName,callsign:s.callsign}}));
    $("player-save-status").textContent="Display name and callsign reset.";
    window.dispatchEvent(new CustomEvent("nu:save-updated"));
    renderProfile();
  });
  window.addEventListener("nu:save-updated",()=>{if(walletView.classList.contains("active")){renderWallet();if(document.querySelector('[data-wallet-panel="mana"]')?.hidden===false)renderManaHistory();}if(inventoryView.classList.contains("active"))renderInventory();if(profileView.classList.contains("active"))renderProfile();});
  window.addEventListener("nu:health-updated",()=>{if(walletView.classList.contains("active")&&document.querySelector('[data-wallet-panel="health"]')?.hidden===false)renderHealth();});
  window.addEventListener("nu:health-updated",()=>{if(walletView.classList.contains("active")&&document.querySelector('[data-wallet-panel="health"]')?.hidden===false)renderHealth();});
  window.addEventListener("storage",e=>{if(e.key==="nu-health-records-v1"&&walletView.classList.contains("active")&&document.querySelector('[data-wallet-panel="health"]')?.hidden===false)renderHealth();});
  window.addEventListener("storage",e=>{if(e.key==="nu-world-save-v1"){if(walletView.classList.contains("active"))renderWallet();if(profileView.classList.contains("active"))renderProfile();}});
  renderWallet();renderInventory();renderProfile();
})();

/* Same-pack Gateway return routes for Launcher pages without local menu/profile controls. */
(()=>{
 const params=new URLSearchParams(window.location.search);
 if(params.get("openMenu")==="1")document.getElementById("menu-open")?.click();
 if(params.get("openProfile")==="1")document.getElementById("menu-profile")?.click();
 if(params.has("openMenu")||params.has("openProfile"))history.replaceState(null,"",window.location.pathname+window.location.hash);
})();

/* N.U Settings module embedded to preserve the canonical root-file contract. */
/* N.U Settings v1 — local preferences, read-only wallet tools, and accessible controls. */
(function(){
"use strict";
const KEY="nu-settings-v1";
const defaults={language:"en",master:65,music:35,ambience:30,effects:55,narration:70,quality:"auto",captions:true,reducedMotion:false,highContrast:false,largeText:false};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
const localeCopy={
 en:["Settings","Options","Launcher","Identity","Audio","Visuals","Accessibility","Wallet tools","Language","Interface language","Open Launcher →","Open Player Profile","Audio mixer","Play test tone","Stop audio","Visual quality","Accessibility","Wallet desk · read only","Close","Language preference saved.","Saved on this device."],
 zh:["设置","选项","启动器","身份","音频","视觉效果","无障碍","钱包工具","语言","界面语言","打开启动器 →","打开玩家档案","音频混音器","播放测试音","停止音频","视觉质量","无障碍","钱包面板 · 只读","关闭","语言偏好已保存。","已保存在此设备。"],
 hi:["सेटिंग्स","विकल्प","लॉन्चर","पहचान","ऑडियो","दृश्य","सुलभता","वॉलेट टूल","भाषा","इंटरफ़ेस भाषा","लॉन्चर खोलें →","प्लेयर प्रोफ़ाइल खोलें","ऑडियो मिक्सर","टेस्ट टोन चलाएँ","ऑडियो रोकें","दृश्य गुणवत्ता","सुलभता","वॉलेट डेस्क · केवल पढ़ने के लिए","बंद करें","भाषा प्राथमिकता सहेजी गई।","इस डिवाइस पर सहेजा गया।"],
 es:["Ajustes","Opciones","Lanzador","Identidad","Audio","Visuales","Accesibilidad","Herramientas de cartera","Idioma","Idioma de la interfaz","Abrir lanzador →","Abrir perfil del jugador","Mezclador de audio","Reproducir tono de prueba","Detener audio","Calidad visual","Accesibilidad","Cartera · solo lectura","Cerrar","Preferencia de idioma guardada.","Guardado en este dispositivo."],
 pt:["Configurações","Opções","Inicializador","Identidade","Áudio","Visuais","Acessibilidade","Ferramentas da carteira","Idioma","Idioma da interface","Abrir inicializador →","Abrir perfil do jogador","Mixer de áudio","Reproduzir tom de teste","Parar áudio","Qualidade visual","Acessibilidade","Carteira · somente leitura","Fechar","Preferência de idioma salva.","Salvo neste dispositivo."],
 fr:["Paramètres","Options","Lanceur","Identité","Audio","Visuels","Accessibilité","Outils du portefeuille","Langue","Langue de l’interface","Ouvrir le lanceur →","Ouvrir le profil du joueur","Mixeur audio","Lire le son de test","Arrêter l’audio","Qualité visuelle","Accessibilité","Portefeuille · lecture seule","Fermer","Préférence de langue enregistrée.","Enregistré sur cet appareil."],
 ja:["設定","オプション","ランチャー","プロフィール","オーディオ","ビジュアル","アクセシビリティ","ウォレットツール","言語","表示言語","ランチャーを開く →","プレイヤープロフィールを開く","オーディオミキサー","テスト音を再生","音声を停止","画質","アクセシビリティ","ウォレット · 読み取り専用","閉じる","言語設定を保存しました。","このデバイスに保存しました。"],
 fa:["تنظیمات","گزینه‌ها","راه‌انداز","هویت","صدا","نمایش","دسترس‌پذیری","ابزارهای کیف پول","زبان","زبان رابط","باز کردن راه‌انداز ←","باز کردن نمایهٔ بازیکن","میکسر صدا","پخش صدای آزمایشی","توقف صدا","کیفیت بصری","دسترس‌پذیری","کیف پول · فقط خواندنی","بستن","تنظیم زبان ذخیره شد.","در این دستگاه ذخیره شد."],
 ar:["الإعدادات","الخيارات","المشغّل","الهوية","الصوت","العرض","إمكانية الوصول","أدوات المحفظة","اللغة","لغة الواجهة","فتح المشغّل ←","فتح ملف اللاعب","مزج الصوت","تشغيل نغمة اختبار","إيقاف الصوت","الجودة المرئية","إمكانية الوصول","المحفظة · للقراءة فقط","إغلاق","تم حفظ تفضيل اللغة.","تم الحفظ على هذا الجهاز."]
};
const localeKeys=["Settings","Options","Launcher","Identity","Audio","Visuals","Accessibility","Wallet tools","Language","Interface language","Open Launcher →","Open Player Profile","Audio mixer","Play test tone","Stop audio","Visual quality","Accessibility","Wallet desk · read only","Close","Language preference saved.","Saved on this device."];

const localeExtraKeys=[
 "N.U · CONTROL CENTER",
 "Settings labels are translated where available; some game and studio screens may remain in English.",
 "Open the existing hardware calibration and product identity screens.",
 "Player identity, pixel avatar, SVG accessories and voice profile are available in the Player Profile workshop.",
 "Avatar settings and drawn accessories are stored locally on this device.",
 "All sound is opt-in. Audio starts only after a deliberate user action.",
 "Master and bus levels are preferences; no background audio is started automatically.",
 "A requested quality never overrides the hardware calibration ceiling. The current graphics runtime remains authoritative.",
 "Captions and text equivalents where available",
 "Reduce non-essential motion",
 "High-contrast interface",
 "Larger interface text",
 "Use browser zoom and operating-system contrast settings where needed. Screen-reader and blind/low-vision human QA remains required before accessibility certification.",
 "Abacus, calculator and notebook do not write to Wallet balances or transactions.",
 "Scratch abacus · separate from Wallet",
 "Calculator",
 "Notebook",
 "Save notes"
];
const localeExtra={
 en:["N.U · CONTROL CENTER","Settings labels are translated where available; some game and studio screens may remain in English.","Open the existing hardware calibration and product identity screens.","Player identity, pixel avatar, SVG accessories and voice profile are available in the Player Profile workshop.","Avatar settings and drawn accessories are stored locally on this device.","All sound is opt-in. Audio starts only after a deliberate user action.","Master and bus levels are preferences; no background audio is started automatically.","A requested quality never overrides the hardware calibration ceiling. The current graphics runtime remains authoritative.","Captions and text equivalents where available","Reduce non-essential motion","High-contrast interface","Larger interface text","Use browser zoom and operating-system contrast settings where needed. Screen-reader and blind/low-vision human QA remains required before accessibility certification.","Abacus, calculator and notebook do not write to Wallet balances or transactions.","Scratch abacus · separate from Wallet","Calculator","Notebook","Save notes"],
 zh:["N.U · 控制中心","设置标签已提供部分翻译；部分游戏和工作室界面可能仍显示英文。","打开现有的硬件校准和产品身份页面。","玩家身份、像素头像、SVG 配饰和语音配置可在玩家档案工作坊中使用。","头像设置和绘制的配饰保存在此设备本地。","所有声音均需用户主动启用；只有在明确操作后才会播放。","主音量和各音轨音量仅作为偏好设置；不会自动播放背景音。","画质请求不会突破硬件校准上限；当前图形运行时拥有最终控制权。","在可用时显示字幕和文本替代内容","减少非必要动画","高对比度界面","增大界面文字","必要时使用浏览器缩放和操作系统对比度设置。无障碍认证前仍需进行屏幕阅读器及盲人/低视力用户测试。","算盘、计算器和笔记本不会写入钱包余额或交易记录。","独立草稿算盘 · 不关联钱包","计算器","笔记本","保存笔记"],
 hi:["N.U · नियंत्रण केंद्र","सेटिंग्स के उपलब्ध लेबल अनुवादित हैं; कुछ गेम और स्टूडियो स्क्रीन अंग्रेज़ी में रह सकती हैं।","मौजूदा हार्डवेयर कैलिब्रेशन और उत्पाद पहचान स्क्रीन खोलें।","प्लेयर पहचान, पिक्सेल अवतार, SVG एक्सेसरी और वॉइस प्रोफ़ाइल Player Profile कार्यशाला में उपलब्ध हैं।","अवतार सेटिंग और बनाई गई एक्सेसरी इस डिवाइस पर स्थानीय रूप से सहेजी जाती हैं।","सभी ध्वनियाँ वैकल्पिक हैं; ध्वनि केवल उपयोगकर्ता की स्पष्ट कार्रवाई के बाद शुरू होती है।","मास्टर और बस स्तर प्राथमिकताएँ हैं; बैकग्राउंड ऑडियो अपने आप शुरू नहीं होता।","गुणवत्ता अनुरोध हार्डवेयर कैलिब्रेशन सीमा से ऊपर नहीं जा सकता। वर्तमान ग्राफ़िक्स रनटाइम अंतिम नियंत्रण रखता है।","जहाँ उपलब्ध हो, कैप्शन और पाठ विकल्प दिखाएँ","गैर-ज़रूरी गति कम करें","उच्च-कॉन्ट्रास्ट इंटरफ़ेस","बड़ा इंटरफ़ेस टेक्स्ट","ज़रूरत पड़ने पर ब्राउज़र ज़ूम और ऑपरेटिंग सिस्टम की कॉन्ट्रास्ट सेटिंग उपयोग करें। एक्सेसिबिलिटी प्रमाणन से पहले स्क्रीन-रीडर और दृष्टिबाधित/कम-दृष्टि वाले लोगों के साथ मानवीय QA आवश्यक है।","अबेकस, कैलकुलेटर और नोटबुक वॉलेट बैलेंस या लेन-देन नहीं बदलते।","अलग अभ्यास अबेकस · वॉलेट से अलग","कैलकुलेटर","नोटबुक","नोट्स सहेजें"],
 es:["N.U · CENTRO DE CONTROL","Las etiquetas de Ajustes están traducidas cuando es posible; algunas pantallas de juegos y del estudio pueden seguir en inglés.","Abrir las pantallas existentes de calibración de hardware e identidad del producto.","La identidad del jugador, el avatar pixelado, los accesorios SVG y el perfil de voz están disponibles en el taller de perfil del jugador.","Los ajustes del avatar y los accesorios dibujados se guardan localmente en este dispositivo.","Todo el sonido es opcional. El audio solo comienza tras una acción deliberada del usuario.","Los niveles maestro y de buses son preferencias; el audio de fondo no se inicia automáticamente.","La calidad solicitada nunca supera el límite de calibración del hardware. El motor gráfico actual conserva la autoridad.","Mostrar subtítulos y equivalentes de texto cuando estén disponibles","Reducir el movimiento no esencial","Interfaz de alto contraste","Texto de interfaz más grande","Usa el zoom del navegador y los ajustes de contraste del sistema operativo cuando sea necesario. Se requiere QA humano con lectores de pantalla y personas ciegas o con baja visión antes de certificar la accesibilidad.","El ábaco, la calculadora y el bloc de notas no modifican saldos ni transacciones de la cartera.","Ábaco de práctica · independiente de la cartera","Calculadora","Bloc de notas","Guardar notas"],
 pt:["N.U · CENTRAL DE CONTROLE","Os rótulos das configurações estão traduzidos quando disponível; algumas telas de jogos e do estúdio podem permanecer em inglês.","Abrir as telas existentes de calibração de hardware e identidade do produto.","Identidade do jogador, avatar pixelado, acessórios SVG e perfil de voz estão disponíveis na oficina de perfil do jogador.","As configurações do avatar e os acessórios desenhados são salvos localmente neste dispositivo.","Todo o áudio é opcional. O som só começa após uma ação deliberada do usuário.","Os níveis mestre e dos barramentos são preferências; o áudio de fundo não inicia automaticamente.","A qualidade solicitada nunca ultrapassa o limite de calibração do hardware. O runtime gráfico atual mantém a autoridade.","Exibir legendas e equivalentes de texto quando disponíveis","Reduzir movimento não essencial","Interface de alto contraste","Texto maior na interface","Use o zoom do navegador e as configurações de contraste do sistema operacional quando necessário. É necessário QA humano com leitores de tela e pessoas cegas ou com baixa visão antes da certificação de acessibilidade.","Ábaco, calculadora e bloco de notas não alteram saldos ou transações da carteira.","Ábaco de rascunho · separado da carteira","Calculadora","Bloco de notas","Salvar notas"],
 fr:["N.U · CENTRE DE CONTRÔLE","Les libellés des paramètres sont traduits lorsque possible ; certains écrans de jeu et de studio peuvent rester en anglais.","Ouvrir les écrans existants d’étalonnage matériel et d’identité du produit.","L’identité du joueur, l’avatar pixelisé, les accessoires SVG et le profil vocal sont disponibles dans l’atelier du profil joueur.","Les paramètres de l’avatar et les accessoires dessinés sont enregistrés localement sur cet appareil.","Tous les sons sont facultatifs. L’audio ne démarre qu’après une action volontaire de l’utilisateur.","Les niveaux principal et des bus sont des préférences ; aucun son d’ambiance ne démarre automatiquement.","La qualité demandée ne dépasse jamais la limite d’étalonnage matériel. Le moteur graphique actuel reste prioritaire.","Afficher les sous-titres et équivalents textuels lorsqu’ils sont disponibles","Réduire les mouvements non essentiels","Interface à contraste élevé","Texte d’interface plus grand","Utilisez le zoom du navigateur et les réglages de contraste du système si nécessaire. Des tests humains avec lecteurs d’écran et personnes aveugles ou malvoyantes restent nécessaires avant toute certification d’accessibilité.","Le boulier, la calculatrice et le bloc-notes ne modifient ni les soldes ni les transactions du portefeuille.","Boulier de brouillon · séparé du portefeuille","Calculatrice","Bloc-notes","Enregistrer les notes"],
 ja:["N.U · コントロールセンター","設定ラベルは対応する範囲で翻訳されています。一部のゲームやスタジオ画面は英語のままの場合があります。","既存のハードウェア調整と製品情報画面を開きます。","プレイヤー情報、ピクセルアバター、SVGアクセサリー、音声プロフィールはプレイヤープロフィール工房で利用できます。","アバター設定と描画したアクセサリーはこのデバイスにローカル保存されます。","音声はすべてオプトインです。ユーザーが明示的に操作した後にのみ再生します。","マスターと各バスの音量は設定値です。バックグラウンド音声は自動再生されません。","画質設定はハードウェア調整の上限を超えません。現在のグラフィックスランタイムが最終決定します。","利用可能な場合は字幕とテキストによる代替情報を表示","不要な動きを減らす","高コントラスト表示","大きなインターフェース文字","必要に応じてブラウザーのズームやOSのコントラスト設定を使用してください。アクセシビリティ認証の前に、スクリーンリーダー利用者や視覚障害・弱視の方による人間のQAが必要です。","そろばん、計算機、ノートはウォレット残高や取引を変更しません。","ウォレットと別の練習用そろばん","計算機","ノート","ノートを保存"],
 fa:["N.U · مرکز کنترل","برچسب‌های تنظیمات تا حد موجود ترجمه شده‌اند؛ ممکن است برخی صفحه‌های بازی و استودیو همچنان انگلیسی باشند.","باز کردن صفحه‌های موجود کالیبراسیون سخت‌افزار و هویت محصول.","هویت بازیکن، آواتار پیکسلی، لوازم جانبی SVG و نمایهٔ صدا در کارگاه نمایهٔ بازیکن در دسترس هستند.","تنظیمات آواتار و لوازم جانبی ترسیم‌شده به‌صورت محلی روی این دستگاه ذخیره می‌شوند.","همهٔ صداها اختیاری‌اند و فقط پس از اقدام آگاهانهٔ کاربر پخش می‌شوند.","سطح صدای اصلی و گذرگاه‌ها ترجیح کاربر است؛ صدای پس‌زمینه خودکار آغاز نمی‌شود.","کیفیت درخواستی از سقف کالیبراسیون سخت‌افزار فراتر نمی‌رود. موتور گرافیکی فعلی مرجع نهایی است.","در صورت وجود، زیرنویس و معادل متنی نمایش داده شود","کاهش حرکت‌های غیرضروری","رابط با کنتراست بالا","متن بزرگ‌تر رابط","در صورت نیاز از بزرگ‌نمایی مرورگر و تنظیمات کنتراست سیستم‌عامل استفاده کنید. پیش از تأیید دسترس‌پذیری، آزمون انسانی با صفحه‌خوان و کاربران نابینا یا کم‌بینا ضروری است.","چرتکه، ماشین‌حساب و دفترچه موجودی یا تراکنش‌های کیف پول را تغییر نمی‌دهند.","چرتکهٔ تمرینی · جدا از کیف پول","ماشین‌حساب","دفترچه","ذخیرهٔ یادداشت‌ها"],
 ar:["N.U · مركز التحكم","تُرجمت تسميات الإعدادات حيثما أمكن؛ وقد تظل بعض شاشات الألعاب والاستوديو باللغة الإنجليزية.","افتح شاشات معايرة الأجهزة وهوية المنتج الحالية.","تتوفر هوية اللاعب والصورة الرمزية بالبكسل وملحقات SVG وملف الصوت في ورشة ملف اللاعب.","تُحفظ إعدادات الصورة الرمزية والملحقات المرسومة محليًا على هذا الجهاز.","كل الأصوات اختيارية ولا يبدأ الصوت إلا بعد إجراء متعمد من المستخدم.","مستويات الصوت الرئيسي والحافلات تفضيلات فقط؛ لا يبدأ صوت الخلفية تلقائيًا.","لا تتجاوز الجودة المطلوبة سقف معايرة الأجهزة. يظل محرك الرسوم الحالي هو المرجع النهائي.","إظهار التسميات التوضيحية والبدائل النصية عند توفرها","تقليل الحركة غير الضرورية","واجهة عالية التباين","نص واجهة أكبر","استخدم تكبير المتصفح وإعدادات التباين في نظام التشغيل عند الحاجة. يلزم إجراء اختبار بشري مع قارئات الشاشة ومستخدمين مكفوفين أو ضعاف البصر قبل اعتماد إمكانية الوصول.","لا يغيّر المعداد أو الحاسبة أو المفكرة أرصدة المحفظة أو معاملاتها.","معداد تجريبي · منفصل عن المحفظة","الحاسبة","المفكرة","حفظ الملاحظات"]
};
localeKeys.push(...localeExtraKeys);
for(const lang of Object.keys(localeCopy))localeCopy[lang].push(...localeExtra[lang]);

const qualityExtraKeys=["Automatic · respect calibration","Economy","Balanced","Enhanced","Ultra · calibration-limited","Calculate","Reset"];
const qualityExtra={
 en:["Automatic · respect calibration","Economy","Balanced","Enhanced","Ultra · calibration-limited","Calculate","Reset"],
 zh:["自动 · 遵循校准上限","节能","均衡","增强","超高 · 受校准限制","计算","重置"],
 hi:["स्वचालित · कैलिब्रेशन का सम्मान","कम संसाधन","संतुलित","उन्नत","अल्ट्रा · कैलिब्रेशन सीमा के अधीन","गणना करें","रीसेट"],
 es:["Automático · respetar calibración","Económico","Equilibrado","Mejorado","Ultra · limitado por calibración","Calcular","Restablecer"],
 pt:["Automático · respeitar calibração","Econômico","Equilibrado","Aprimorado","Ultra · limitado pela calibração","Calcular","Redefinir"],
 fr:["Automatique · respecter l’étalonnage","Économique","Équilibré","Amélioré","Ultra · limité par l’étalonnage","Calculer","Réinitialiser"],
 ja:["自動 · キャリブレーションを尊重","省電力","バランス","高品質","ウルトラ · 調整上限あり","計算","リセット"],
 fa:["خودکار · رعایت سقف کالیبراسیون","اقتصادی","متعادل","بهبودیافته","فوق‌العاده · محدود به کالیبراسیون","محاسبه","بازنشانی"],
 ar:["تلقائي · احترام المعايرة","اقتصادي","متوازن","محسّن","فائق · مقيّد بالمعايرة","احسب","إعادة ضبط"]
};
localeKeys.push(...qualityExtraKeys);
for(const lang of Object.keys(localeCopy))localeCopy[lang].push(...qualityExtra[lang]);
qualityExtraKeys.push("Quality profile");localeKeys.push("Quality profile");
const qualityProfileLabels={en:"Quality profile",zh:"质量配置",hi:"गुणवत्ता प्रोफ़ाइल",es:"Perfil de calidad",pt:"Perfil de qualidade",fr:"Profil de qualité",ja:"品質プロファイル",fa:"نمایهٔ کیفیت",ar:"ملف الجودة"};
for(const lang of Object.keys(localeCopy)){qualityExtra[lang].push(qualityProfileLabels[lang]);localeCopy[lang].push(qualityProfileLabels[lang]);}


const volumeLabels={
 en:["Master","Music","Ambience","Game / UI effects","Narration / assistive"],
 zh:["主音量","音乐","环境音","游戏 / 界面音效","旁白 / 辅助音频"],
 hi:["मुख्य","संगीत","परिवेश ध्वनि","गेम / UI प्रभाव","वर्णन / सहायक"],
 es:["Principal","Música","Ambiente","Efectos de juego / interfaz","Narración / asistencia"],
 pt:["Principal","Música","Ambiente","Efeitos do jogo / interface","Narração / assistência"],
 fr:["Principal","Musique","Ambiance","Effets de jeu / interface","Narration / assistance"],
 ja:["マスター","音楽","環境音","ゲーム / UI効果音","ナレーション / 支援"],
 fa:["اصلی","موسیقی","صدای محیط","جلوه‌های بازی / رابط","روایت / کمکی"],
 ar:["رئيسي","موسيقى","أجواء","مؤثرات اللعبة / الواجهة","سرد / مساعد"]
};


function applySettingsLocale(lang,dialog){
 const values=localeCopy[lang]||localeCopy.en,map={};
 localeKeys.forEach((key,index)=>{if(key!=="Accessibility"||!map[key])map[key]=values[index];});
 const walker=document.createTreeWalker(dialog,4);let node;
 while((node=walker.nextNode())){if(node.__nuLocaleSource===undefined)node.__nuLocaleSource=node.nodeValue;const raw=node.__nuLocaleSource,trimmed=raw.trim();if(Object.prototype.hasOwnProperty.call(map,trimmed)){const start=raw.match(/^\\s*/)?.[0]||"",end=raw.match(/\\s*$/)?.[0]||"";node.nodeValue=start+map[trimmed]+end;}}
 dialog.querySelectorAll("[aria-label]").forEach(node=>{if(node.getAttribute("aria-label")==="Close settings")node.setAttribute("aria-label",values[18]);});
 dialog.querySelectorAll("#nu-audio-controls label").forEach((wrap,index)=>{const label=(volumeLabels[lang]||volumeLabels.en)[index];const range=wrap.querySelector("input");if(label&&wrap.firstChild)wrap.firstChild.nodeValue=label+" · "+(range?range.value:"0")+"%";if(label&&range)range.setAttribute("aria-label",label+" volume");});
 const homeLabel=document.querySelector(".nu-home-language");if(homeLabel&&homeLabel.firstChild)homeLabel.firstChild.nodeValue=values[8]+" ";
}

function read(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(_){return {...defaults}}}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p));window.dispatchEvent(new CustomEvent("nu:settings-change",{detail:p}));return true}catch(_){return false}}
function el(tag,attrs,text){const n=document.createElement(tag);Object.entries(attrs||{}).forEach(([k,v])=>k==="class"?n.className=v:n.setAttribute(k,v));if(text!==undefined)n.textContent=text;return n}
function init(){
 const menu=document.querySelector("#menu .menu-group[aria-label='World']");
 if(!menu||document.getElementById("menu-settings"))return;
 const link=el("button",{id:"menu-settings",type:"button",class:"menu-item"},"⚙️ SETTINGS");link.addEventListener("click",()=>{document.getElementById("nu-settings-dialog").showModal();});menu.append(link);
 const dialog=el("dialog",{id:"nu-settings-dialog","aria-labelledby":"nu-settings-title"});
 dialog.innerHTML=`
 <form method="dialog" class="nu-settings-shell">
 <header class="nu-settings-head"><div><p class="nu-settings-kicker">N.U · CONTROL CENTER</p><h2 id="nu-settings-title">Settings</h2></div><button class="nu-settings-close" value="close" aria-label="Close settings">×</button></header>
 <nav class="nu-settings-tabs" aria-label="Settings sections">
 <button type="button" data-tab="options" aria-selected="true">Options</button><button type="button" data-tab="launcher">Launcher</button><button type="button" data-tab="identity">Identity</button><button type="button" data-tab="audio">Audio</button><button type="button" data-tab="visuals">Visuals</button><button type="button" data-tab="accessibility">Accessibility</button><button type="button" data-tab="wallet">Wallet tools</button>
 </nav>
 <section data-panel="options"><h3>Language</h3><label class="nu-setting-field">Interface language<select id="nu-language"><option value="en">🇬🇧 English (default)</option><option value="zh">🇨🇳 中文 · Chinese</option><option value="hi">🇮🇳 हिन्दी · Hindi</option><option value="es">🇪🇸 Español · Spanish</option><option value="pt">🇵🇹 Português · Portuguese</option><option value="fr">🇫🇷 Français · French</option><option value="ja">🇯🇵 日本語 · Japanese</option><option value="fa">🇮🇷 فارسی · Persian</option><option value="ar">🇸🇦 العربية · Arabic</option></select></label><p class="nu-setting-note">Settings labels are translated where available; some game and studio screens may remain in English.</p></section>
 <section data-panel="launcher" hidden><h3>Launcher</h3><p>Open the existing hardware calibration and product identity screens.</p><a href="./launcher.html">Open Launcher →</a></section>
 <section data-panel="identity" hidden><h3>Identity</h3><p>Player identity, pixel avatar, SVG accessories and voice profile are available in the Player Profile workshop.</p><button type="button" data-open-profile>Open Player Profile</button><p class="nu-setting-note">Avatar settings and drawn accessories are stored locally on this device.</p></section>
 <section data-panel="audio" hidden><h3>Audio mixer</h3><p>All sound is opt-in. Audio starts only after a deliberate user action.</p><div id="nu-audio-controls"></div><button type="button" id="nu-audio-test">Play test tone</button><button type="button" id="nu-audio-stop">Stop audio</button><p class="nu-setting-note">Master and bus levels are preferences; no background audio is started automatically.</p></section>
 <section data-panel="visuals" hidden><h3>Visual quality</h3><label class="nu-setting-field">Quality profile<select id="nu-quality"><option value="auto">Automatic · respect calibration</option><option value="economy">Economy</option><option value="balanced">Balanced</option><option value="enhanced">Enhanced</option><option value="ultra">Ultra · calibration-limited</option></select></label><p class="nu-setting-note">A requested quality never overrides the hardware calibration ceiling. The current graphics runtime remains authoritative.</p></section>
 <section data-panel="accessibility" hidden><h3>Accessibility</h3><label><input id="nu-captions" type="checkbox"> Captions and text equivalents where available</label><label><input id="nu-reduced-motion" type="checkbox"> Reduce non-essential motion</label><label><input id="nu-high-contrast" type="checkbox"> High-contrast interface</label><label><input id="nu-large-text" type="checkbox"> Larger interface text</label><p>Use browser zoom and operating-system contrast settings where needed. Screen-reader and blind/low-vision human QA remains required before accessibility certification.</p></section>
 <section data-panel="wallet" hidden><h3>Wallet desk · read only</h3><p>Abacus, calculator and notebook do not write to Wallet balances or transactions.</p><div id="nu-wallet-readonly" aria-live="polite"></div><div class="nu-abacus"><strong>Scratch abacus · separate from Wallet</strong><button type="button" id="nu-abacus-minus" aria-label="Decrease scratch count">−</button><output id="nu-abacus-value">0</output><button type="button" id="nu-abacus-plus" aria-label="Increase scratch count">+</button><button type="button" id="nu-abacus-reset">Reset</button></div><div class="nu-calc"><label>Calculator <input id="nu-calc-expression" inputmode="decimal" placeholder="e.g. 12 * 4 + 3"></label><button type="button" id="nu-calc-run">Calculate</button><output id="nu-calc-result">—</output></div><label class="nu-setting-field">Notebook<textarea id="nu-wallet-notes" rows="4" placeholder="Private notes on this device"></textarea></label><button type="button" id="nu-notes-save">Save notes</button><p id="nu-notes-status" role="status"></p></section>
 <footer class="nu-settings-foot"><span id="nu-settings-status" role="status">Saved on this device.</span><button value="close">Close</button></footer>
 </form>`;
 document.body.append(dialog);

 const state=read();document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";document.body.classList.toggle("nu-reduced-motion",!!state.reducedMotion);document.body.classList.toggle("nu-high-contrast",!!state.highContrast);document.body.classList.toggle("nu-large-text",!!state.largeText);
 applySettingsLocale(state.language,dialog);
 const header=document.querySelector(".topbar");
 if(header&&!document.getElementById("nu-home-language")){
  const wrap=el("label",{class:"nu-home-language"},"Language ");wrap.firstChild.nodeValue=(localeCopy[state.language]||localeCopy.en)[8]+" ";
  const picker=el("select",{id:"nu-home-language","aria-label":"Interface language"});
  [["en","🇬🇧 English"],["zh","🇨🇳 中文"],["hi","🇮🇳 हिन्दी"],["es","🇪🇸 Español"],["pt","🇵🇹 Português"],["fr","🇫🇷 Français"],["ja","🇯🇵 日本語"],["fa","🇮🇷 فارسی"],["ar","🇸🇦 العربية"]].forEach(([v,n])=>{const o=el("option",{value:v},n);picker.append(o);});
  picker.value=state.language;wrap.append(picker);header.insertBefore(wrap,header.querySelector("#menu-open"));
  picker.addEventListener("change",()=>{state.language=picker.value;document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";const inDialog=document.getElementById("nu-language");if(inDialog)inDialog.value=state.language;save(state);applySettingsLocale(state.language,dialog);});
 }

 const tabs=[...dialog.querySelectorAll("[data-tab]")],panels=[...dialog.querySelectorAll("[data-panel]")];
 function activate(name){tabs.forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));panels.forEach(p=>p.hidden=p.dataset.panel!==name);if(name==="wallet")renderWallet();}
 tabs.forEach(b=>b.addEventListener("click",()=>activate(b.dataset.tab)));
 dialog.querySelector("#nu-language").value=state.language;
 dialog.querySelector("#nu-language").addEventListener("change",e=>{state.language=e.target.value;document.documentElement.lang=state.language;document.documentElement.dir=["fa","ar"].includes(state.language)?"rtl":"ltr";const homePicker=document.getElementById("nu-home-language");if(homePicker)homePicker.value=state.language;save(state);applySettingsLocale(state.language,dialog);dialog.querySelector("#nu-settings-status").textContent=localeCopy[state.language]?.[19]||"Language preference saved.";});
 const audioRoot=dialog.querySelector("#nu-audio-controls");
 for(const [index,[key,label]] of [["master","Master"],["music","Music"],["ambience","Ambience"],["effects","Game / UI effects"],["narration","Narration / assistive"]].entries()){
  const displayLabel=(volumeLabels[state.language]||volumeLabels.en)[index]||label;
  const wrap=el("label",{class:"nu-setting-field"},displayLabel+" · "+state[key]+"%"),range=el("input",{type:"range",min:"0",max:"100",value:String(state[key]),"aria-label":displayLabel+" volume"});range.addEventListener("input",()=>{state[key]=clamp(range.value,0,100);const currentLabel=(volumeLabels[state.language]||volumeLabels.en)[index]||label;wrap.firstChild.textContent=currentLabel+" · "+state[key]+"%";range.setAttribute("aria-label",currentLabel+" volume");save(state);});wrap.append(range);audioRoot.append(wrap);
 }
 applySettingsLocale(state.language,dialog);
 dialog.querySelector("#nu-quality").value=state.quality;
 dialog.querySelector("#nu-quality").addEventListener("change",e=>{state.quality=e.target.value;save(state);});
 for(const [id,key] of [["nu-captions","captions"],["nu-reduced-motion","reducedMotion"],["nu-high-contrast","highContrast"],["nu-large-text","largeText"]]){const c=dialog.querySelector("#"+id);c.checked=!!state[key];c.addEventListener("change",()=>{state[key]=c.checked;if(key==="reducedMotion")document.body.classList.toggle("nu-reduced-motion",c.checked);if(key==="highContrast")document.body.classList.toggle("nu-high-contrast",c.checked);if(key==="largeText")document.body.classList.toggle("nu-large-text",c.checked);save(state);});}
 dialog.querySelector("#nu-audio-test").addEventListener("click",()=>{if(window.NUAudioMixer){window.NUAudioMixer.testTone(1).catch(()=>{dialog.querySelector("#nu-settings-status").textContent="Audio preview is unavailable in this browser.";});return;}if(window.NUSonification){window.NUSonification.testTone(state.master/100);return;}if(window.NUAudio){window.NUAudio.testTone(state.master/100);return;}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)throw new Error();const c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=440;g.gain.value=.05*state.master/100;o.connect(g);g.connect(c.destination);o.onended=()=>c.close();o.start();o.stop(c.currentTime+.25);}catch(_){dialog.querySelector("#nu-settings-status").textContent="Web Audio is unavailable in this browser.";}});
 dialog.querySelector("#nu-audio-stop").addEventListener("click",()=>{window.NUSonification?.stop();window.NUAudioMixer?.stopAll();});
 dialog.querySelector("[data-open-profile]").addEventListener("click",()=>{dialog.close();document.getElementById("menu-close")?.click();document.getElementById("menu-profile")?.click();});
 function renderWallet(){
  const host=dialog.querySelector("#nu-wallet-readonly");host.replaceChildren();
  try{const save=window.NU&&typeof window.NU.load==="function"?window.NU.load():null;const data=window.NUWallet&&save?window.NUWallet.normalizeSave(save):null;
   if(!data){host.textContent="Wallet data is unavailable on this page.";return;}
   const grid=el("div",{class:"nu-wallet-read-grid"});
   [["XP",data.xp],["Level",data.level],["Mana",data.mana],["HP",data.hp],["X Credits",data.xCredits],["N Credits",data.nCredits],["Casino Credits",data.casinoCredits]].forEach(([k,v])=>grid.append(el("div",{},k+": "+v)));
   host.append(grid,el("p",{class:"nu-setting-note"},"Snapshot only · "+(Array.isArray(data.transactions)?data.transactions.length:0)+" stored transaction records. No write operation performed."));const history=el("ol",{class:"nu-wallet-history"});(data.transactions||[]).slice(-8).reverse().forEach(tx=>history.append(el("li",{},String(tx.title||tx.kind||"Wallet event")+" · "+String(tx.at||"time unavailable"))));host.append(el("h4",{},"Recent wallet records · read only"),history);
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

/* N.U local pixel avatar workshop — generated SVG, local save, anchored accessory paths. */
(function(){
 "use strict";
 const root=document.getElementById("nu-avatar-editor");if(!root)return;
 const $=id=>document.getElementById(id),KEY="nu-avatar-workshop-v1";
 const defaults={species:"human",body:"average",hair:"short",beard:"none",glasses:"none",outfit:"hoodie",skin:"#c98e69",hairColor:"#34283a",outfitColor:"#386f91",scene:"transparent",turn:0,voiceStyle:"Neutral",voiceRange:"Mid",voiceKind:"Androgynous",frequency:220,volume:35,accessory:null};
 const validColor=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:"#ffffff";
 const safePath=p=>p&&typeof p.d==="string"&&/^[ML0-9.,\s-]+$/.test(p.d)?{d:p.d.slice(0,6000),color:validColor(p.color),width:Math.max(1,Math.min(10,Number(p.width)||3))}:null;
 let state={...defaults},paths=state.accessory&&Array.isArray(state.accessory.paths)?state.accessory.paths.map(safePath).filter(Boolean):[],current=null,currentElement=null,backgroundData=typeof state.backgroundData==="string"&&state.backgroundData.startsWith("data:image/")?state.backgroundData:null;if(state.scene==="artwork"&&!backgroundData)state.scene="transparent";
 try{const saved=JSON.parse(localStorage.getItem(KEY)||"{}");state={...state,...saved};if(state.accessory&&Array.isArray(state.accessory.paths))state.accessory.paths=state.accessory.paths.map(safePath).filter(Boolean);}catch(_){}
 const fields={species:"nu-avatar-species",body:"nu-avatar-body",hair:"nu-avatar-hair",beard:"nu-avatar-beard",glasses:"nu-avatar-glasses",outfit:"nu-avatar-outfit",skin:"nu-avatar-skin",hairColor:"nu-avatar-hair-color",outfitColor:"nu-avatar-outfit-color",voiceStyle:"nu-avatar-voice-style",voiceRange:"nu-avatar-voice-range",voiceKind:"nu-avatar-voice-kind",frequency:"nu-avatar-frequency",volume:"nu-avatar-volume"};
 Object.entries(fields).forEach(([key,id])=>{const el=$(id);if(el){el.value=state[key]??defaults[key];el.addEventListener("input",()=>{state[key]=el.type==="range"?Number(el.value):el.value;save();render();});el.addEventListener("change",()=>{state[key]=el.type==="range"?Number(el.value):el.value;save();render();});}});
 function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){status("Could not save avatar locally; browser storage may be full.");}}
 function status(message){$("nu-avatar-status").textContent=message;}
 const anchors={head:[64,43],torso:[64,88],hand:[27,91],waist:[64,108],feet:[64,143]};
 function accessoryMarkup(depth){const a=state.accessory;if(!a||a.depth!==depth||!Array.isArray(a.paths))return "";const xy=anchors[a.anchor]||anchors.torso,x=xy[0],y=xy[1],rot=Math.max(-180,Math.min(180,Number(a.rotation)||0));return '<g transform="rotate('+rot+' '+x+' '+y+')">'+a.paths.map(p=>{const q=safePath(p);return q?'<path d="'+q.d+'" fill="none" stroke="'+q.color+'" stroke-width="'+q.width+'" stroke-linecap="square" stroke-linejoin="miter"/>':"";}).join("")+'</g>';}
 function render(){
  const skin=validColor(state.skin),hair=validColor(state.hairColor),cloth=validColor(state.outfitColor);
  const torsoWidth={slim:25,average:32,strong:39,soft:37}[state.body]||32,left=64-torsoWidth/2,right=64+torsoWidth/2;
  let lower='<path d="M48 112 L47 145 L59 145 L64 119 L69 145 L81 145 L80 112Z" fill="'+skin+'" stroke="#172334" stroke-width="3"/>';
  if(state.species==="centaur"||state.species==="horse")lower='<path d="M26 112 Q22 94 43 94 L86 94 Q108 97 105 116 L95 132 L89 151 L81 151 L82 126 L67 125 L57 151 L48 151 L49 126 L35 127Z" fill="#79533d" stroke="#172334" stroke-width="4"/><path d="M36 116 L91 116 M51 126 L51 148 M85 125 L86 148" stroke="#d4a47b" stroke-width="3"/>';
  let torso='<path d="M'+left+' 76 Q64 69 '+right+' 76 L'+(right+7)+' 116 Q64 126 '+(left-7)+' 116Z" fill="'+cloth+'" stroke="#172334" stroke-width="4"/>';
  if(state.outfit==="armor")torso+='<path d="M'+(left+4)+' 80 L64 74 L'+(right-4)+' 80 L'+(right-1)+' 110 L64 118 L'+(left+1)+' 110Z" fill="#a8bdc9" stroke="#263b4d" stroke-width="3"/><path d="M64 78V114 M'+(left+5)+' 92H'+(right-5)+'" stroke="#e8c879" stroke-width="3"/>';
  if(state.outfit==="robe")torso+='<path d="M'+(left+3)+' 78 L64 85 L'+(right-3)+' 78 L'+(right+10)+' 124 L'+(left-10)+' 124Z" fill="'+cloth+'" stroke="#172334" stroke-width="3"/><path d="M64 86V120" stroke="#e8c879" stroke-width="3"/>';
  if(state.outfit==="formal")torso+='<path d="M64 78 L53 88 L64 117 L75 88Z" fill="#e9e9e1" stroke="#172334" stroke-width="2"/><path d="M64 82 L59 92 L64 108 L69 92Z" fill="#a94e57"/>';
  const head='<path d="M42 35 Q43 13 64 13 Q85 13 86 35 L82 61 Q75 76 64 76 Q53 76 46 61Z" fill="'+skin+'" stroke="#172334" stroke-width="4"/>';
  let ears="";
  if(["cat","wolf"].includes(state.species))ears='<path d="M45 31 L37 7 L58 21Z M83 31 L91 7 L70 21Z" fill="'+skin+'" stroke="#172334" stroke-width="4"/><path d="M44 24 L42 14 L52 23 M84 24 L86 14 L76 23" fill="none" stroke="#d98b9c" stroke-width="3"/>';
  if(state.species==="horse")ears='<path d="M48 27 L45 7 L60 22 M80 27 L83 7 L68 22" fill="'+skin+'" stroke="#172334" stroke-width="3"/>';
  if(state.species==="bird")ears='<path d="M44 39 Q20 25 30 55 L47 57 M84 39 Q108 25 98 55 L81 57" fill="#6ba6bd" stroke="#172334" stroke-width="3"/>';
  const muzzle=["cat","wolf","horse"].includes(state.species)?'<path d="M52 51 Q64 44 76 51 L72 62 Q64 70 56 62Z" fill="#f1c5ae" stroke="#172334" stroke-width="2"/><path d="M61 54 L67 54 L64 58Z" fill="#49313a"/>':"";
  let hairShape="";
  if(state.hair==="short")hairShape='<path d="M42 39 Q38 8 64 8 Q91 8 87 39 L79 31 Q64 22 49 32Z" fill="'+hair+'" stroke="#172334" stroke-width="4"/>';
  if(state.hair==="long")hairShape='<path d="M41 43 Q34 7 64 7 Q94 7 87 43 L91 91 L79 85 L79 38 Q64 22 49 38 L49 85 L37 91Z" fill="'+hair+'" stroke="#172334" stroke-width="4"/>';
  let beardShape="";
  if(state.beard==="stubble")beardShape='<path d="M49 61 Q64 72 79 61 L75 69 Q64 75 53 69Z" fill="'+hair+'" opacity=".65"/>';
  if(state.beard==="moustache")beardShape='<path d="M51 54 Q59 48 64 55 Q69 48 77 54 Q73 63 64 59 Q55 63 51 54Z" fill="'+hair+'"/>';
  if(state.beard==="full")beardShape='<path d="M47 58 Q64 69 81 58 L78 76 Q64 88 50 76Z" fill="'+hair+'" stroke="#172334" stroke-width="2"/>';
  let glasses="";
  if(state.glasses!=="none"){const shape=state.glasses==="round"?"<circle cx=\"54\" cy=\"43\" r=\"9\"/><circle cx=\"74\" cy=\"43\" r=\"9\"/>":"<rect x=\"44\" y=\"35\" width=\"19\" height=\"16\" rx=\"2\"/><rect x=\"65\" y=\"35\" width=\"19\" height=\"16\" rx=\"2\"/>";glasses='<g fill="none" stroke="#d7e8ef" stroke-width="3">'+shape+'<path d="M63 42H65 M44 41H38 M84 41H90"/></g>';}
  let animalDetail="";
  if(state.species==="centaur")animalDetail='<path d="M99 106 Q119 91 113 76 Q105 91 94 91" fill="none" stroke="#79533d" stroke-width="7"/>';
  if(state.species==="bird")animalDetail+='<path d="M53 93 Q28 78 23 98 L49 108 M75 93 Q100 78 105 98 L79 108" fill="#5d9bb4" stroke="#172334" stroke-width="3"/>';
  const arms='<path d="M'+(left+2)+' 82 L'+(left-11)+' 111 L'+(left-4)+' 116 L'+(left+12)+' 96 M'+(right-2)+' 82 L'+(right+11)+' 111 L'+(right+4)+' 116 L'+(right-12)+' 96" fill="none" stroke="'+skin+'" stroke-width="9" stroke-linecap="square"/>';
  let background="";if(state.scene==="night")background='<rect width="128" height="160" fill="#09152d"/><circle cx="96" cy="24" r="11" fill="#e9e2b9"/><g fill="#c8e8ff"><circle cx="22" cy="24" r="2"/><circle cx="110" cy="66" r="2"/><circle cx="16" cy="82" r="1.5"/></g>';if(state.scene==="meadow")background='<rect width="128" height="160" fill="#9bc9d5"/><path d="M0 104 Q35 75 68 103 T128 92 V160 H0Z" fill="#477c63"/>';if(state.scene==="city")background='<rect width="128" height="160" fill="#15243d"/><path d="M0 118V70h18v48h12V52h22v66h10V80h19v38h13V60h20v58h14v42H0Z" fill="#263e59"/><path d="M35 64h5v7h-5z M40 86h5v7h-5z M93 73h5v7h-5z" fill="#f3d28a"/>';if(state.scene==="artwork"&&backgroundData)background='<image href="'+backgroundData+'" x="0" y="0" width="128" height="160" preserveAspectRatio="xMidYMid slice"/>';
  $("nu-avatar-preview").innerHTML='<defs><linearGradient id="nu-avatar-shade" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#000000" stop-opacity=".24"/></linearGradient></defs>'+
   background+accessoryMarkup("behind")+lower+animalDetail+arms+torso+'<path d="M'+(left+5)+' 86H'+(right-5)+'" stroke="#ffffff" stroke-opacity=".22" stroke-width="2"/>'+
   ears+head+hairShape+'<path d="M53 44h5 M70 44h5" stroke="#1b2634" stroke-width="3"/><path d="M58 63 Q64 67 70 63" fill="none" stroke="#713e42" stroke-width="2"/>'+
   muzzle+beardShape+glasses+'<path d="M'+(left+2)+' 117H'+(right-2)+'" stroke="#f6d58a" stroke-width="3"/>'+accessoryMarkup("front")+
   '<rect x="3" y="3" width="122" height="154" fill="url(#nu-avatar-shade)" opacity=".18" pointer-events="none"/>';
  
  const turn=Number($("nu-avatar-turn").value)||0;$("nu-avatar-preview").style.transform="perspective(700px) rotateY("+turn+"deg)";$("nu-avatar-turn-value").textContent=turn+"°";
  $("nu-avatar-frequency-value").textContent=state.frequency+" Hz";$("nu-avatar-volume-value").textContent=state.volume+"%";$("nu-accessory-rotation-value").textContent=(Number($("nu-accessory-rotation").value)||0)+"°";
  renderPad();
 }
 function renderPad(){const group=$("nu-accessory-strokes");group.replaceChildren();paths.forEach(p=>{const q=safePath(p);if(!q)return;const node=document.createElementNS("http://www.w3.org/2000/svg","path");node.setAttribute("d",q.d);node.setAttribute("fill","none");node.setAttribute("stroke",q.color);node.setAttribute("stroke-width",q.width);node.setAttribute("stroke-linecap","square");node.setAttribute("stroke-linejoin","miter");group.append(node);});}
 const pad=$("nu-avatar-paint-pad");
 function point(e){const p=pad.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(pad.getScreenCTM().inverse());return [Math.max(0,Math.min(128,q.x)),Math.max(0,Math.min(160,q.y))];}
 pad.addEventListener("pointerdown",e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);const xy=point(e);current={d:"M"+xy[0].toFixed(1)+" "+xy[1].toFixed(1),color:validColor($("nu-accessory-color").value),width:Math.max(1,Math.min(10,Number($("nu-accessory-width").value)||3))};currentElement=document.createElementNS("http://www.w3.org/2000/svg","path");currentElement.setAttribute("fill","none");currentElement.setAttribute("stroke",current.color);currentElement.setAttribute("stroke-width",current.width);currentElement.setAttribute("stroke-linecap","square");currentElement.setAttribute("stroke-linejoin","miter");currentElement.setAttribute("d",current.d);$("nu-accessory-strokes").append(currentElement);});
 pad.addEventListener("pointermove",e=>{if(!current)return;const xy=point(e);current.d+=" L"+xy[0].toFixed(1)+" "+xy[1].toFixed(1);currentElement.setAttribute("d",current.d);});
 function endStroke(){if(current){paths.push(current);current=null;currentElement=null;$("nu-accessory-status").textContent=paths.length+" vector stroke(s) ready to pin.";}}
 pad.addEventListener("pointerup",endStroke);pad.addEventListener("pointercancel",endStroke);pad.addEventListener("lostpointercapture",endStroke);
 let keyboardCursor=[64,80];
 pad.addEventListener("keydown",e=>{
  const delta={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
  if(delta){e.preventDefault();keyboardCursor=[Math.max(0,Math.min(128,keyboardCursor[0]+delta[0])),Math.max(0,Math.min(160,keyboardCursor[1]+delta[1]))];if(current){current.d+=" L"+keyboardCursor[0]+" "+keyboardCursor[1];currentElement.setAttribute("d",current.d);}return;}
  if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!current){current={d:"M"+keyboardCursor[0]+" "+keyboardCursor[1],color:validColor($("nu-accessory-color").value),width:Math.max(1,Math.min(10,Number($("nu-accessory-width").value)||3))};currentElement=document.createElementNS("http://www.w3.org/2000/svg","path");currentElement.setAttribute("fill","none");currentElement.setAttribute("stroke",current.color);currentElement.setAttribute("stroke-width",current.width);currentElement.setAttribute("stroke-linecap","square");currentElement.setAttribute("d",current.d);$("nu-accessory-strokes").append(currentElement);$("nu-accessory-status").textContent="Keyboard stroke started. Move with arrow keys, then press Enter to finish.";}else endStroke();return;}
  if(e.key==="Escape"&&current){e.preventDefault();current=null;if(currentElement)currentElement.remove();currentElement=null;$("nu-accessory-status").textContent="Current stroke cancelled.";}
 });

 $("nu-accessory-clear").addEventListener("click",()=>{paths=[];renderPad();$("nu-accessory-status").textContent="Drawing cleared. Existing pinned accessory is unchanged.";});
 $("nu-accessory-pin").addEventListener("click",()=>{if(!paths.length){$("nu-accessory-status").textContent="Draw at least one SVG stroke first.";return;}state.accessory={paths:paths.map(safePath).filter(Boolean),anchor:$("nu-accessory-anchor").value,depth:$("nu-accessory-depth").value,rotation:Number($("nu-accessory-rotation").value)||0};save();render();$("nu-accessory-status").textContent="Accessory pinned locally: "+state.accessory.anchor+", "+state.accessory.depth+" layer.";});
 $("nu-accessory-remove").addEventListener("click",()=>{state.accessory=null;save();render();$("nu-accessory-status").textContent="Pinned accessory removed.";});
 $("nu-avatar-scene").value=state.scene||"transparent";$("nu-avatar-scene").addEventListener("change",e=>{state.scene=e.target.value;render();save();});
 $("nu-avatar-background").addEventListener("change",e=>{const file=e.target.files&&e.target.files[0];if(!file)return;if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2*1024*1024){status("Choose a PNG, JPEG or WEBP image under 2 MB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>{backgroundData=String(reader.result||"");state.scene="artwork";if(file.size<=512*1024)state.backgroundData=backgroundData;else delete state.backgroundData;$("nu-avatar-scene").value="artwork";save();render();status(file.size<=512*1024?"Background imported and saved locally. It is not uploaded.":"Background imported for this session only (file exceeds the local-save size limit).");};reader.onerror=()=>status("Could not read the selected background.");reader.readAsDataURL(file);});
 $("nu-avatar-turn").addEventListener("input",e=>{state.turn=Number(e.target.value)||0;render();save();});
 $("nu-accessory-rotation").addEventListener("input",render);
 $("nu-avatar-voice-test").addEventListener("click",()=>{if(window.NUAudioMixer&&typeof window.NUAudioMixer.previewTone==="function")window.NUAudioMixer.previewTone(Number(state.frequency)||220,(Number(state.volume)||0)/100,"triangle");else status("Audio preview is unavailable.");status("Character voice tone preview requested.");});
 $("nu-avatar-export").addEventListener("click",()=>{const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 160" shape-rendering="crispEdges">'+$("nu-avatar-preview").innerHTML+'</svg>';const blob=new Blob([source],{type:"image/svg+xml"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="nu-pixel-avatar.svg";a.click();URL.revokeObjectURL(url);status("Avatar SVG exported locally.");});
 $("nu-avatar-turn").value=state.turn;$("nu-accessory-anchor").value=state.accessory?.anchor||"torso";$("nu-accessory-depth").value=state.accessory?.depth||"front";$("nu-accessory-rotation").value=state.accessory?.rotation||0;render();status("Avatar editor ready. Changes are saved locally.");
})();

/* Audio captions: visible text equivalents for gameplay cues when enabled. */
(function(){let node=document.getElementById("nu-audio-caption");if(!node){node=document.createElement("div");node.id="nu-audio-caption";node.className="nu-audio-caption";node.setAttribute("role","status");node.setAttribute("aria-live","polite");node.setAttribute("aria-atomic","true");document.body.append(node);}window.addEventListener("nu:audio-caption",event=>{let prefs={};try{prefs=JSON.parse(localStorage.getItem("nu-settings-v1")||"{}")}catch(_){}node.textContent=prefs.captions===false?"":String(event.detail&&event.detail.text||"");});})();
