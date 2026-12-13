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
