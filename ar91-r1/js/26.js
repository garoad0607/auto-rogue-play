// All profile writes, including level-up confirmation, run synchronously inside a held AR-87 lock.
let ar87Expected=null, ar87Tx=null, ar87WritePending=false, ar87SaveBlocked=false;
const ar87Coordinator=AR87Storage.createAR87SaveCoordinator({
 storage:{getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)},
 locks:navigator.locks,
 validateTower:value=>ar87ValidateTowerRuntime(value),
 validateCampaign:value=>value.run===null||readSave(JSON.stringify(value),false).ok,
 logger:(code,error)=>console.warn('AR87 save:',code,error)
});
function ar87DefaultCampaign(){
 return {chapter1Cleared:false,campaignCleared:false,migratedAt:Date.now()};
}
function ar87StaleSave(){
 if(ar87SaveBlocked)return;
 ar87SaveBlocked=true;
 resetMovement();
 const existing=$('overlay');if(existing)existing.remove();
 currentDialog='ar87StaleSave';
 $('app').insertAdjacentHTML('beforeend',overlayHtml('저장 상태가 바뀌었어요','<p>다른 창에서 진행이 바뀌었어요. 새로고침해 주세요.</p>','<button id="ar87Reload" class="accent">새로고침</button>'));
 $('ar87Reload').onclick=()=>location.reload();
 $('ar87Reload').focus();
}
async function ar87SaveAction(action,{immediate=false,quiet=false}={}){
 if(RUN.mode==='tower')return ar87TowerAct(action,{immediate,quiet});
 if(ar87SaveBlocked||ar87WritePending||!ar87Expected)return false;
 ar87WritePending=true;
 try{
  const out=await ar87Coordinator.campaignAction({expected:ar87Expected,immediate,action:tx=>{
   ar87Tx=tx;
   try{return action();}finally{ar87Tx=null;}
  }});
  if(out.ok){ar87Expected=out.entry;return out.value;}
  if(['stale-save','resolve-first','blocked-damaged','blocked-unsupported'].includes(out.reason))ar87StaleSave();
  else if(!quiet&&out.reason!=='lock-busy')flash('저장하지 못했어요. 다시 시도해 주세요.');
  return false;
 }finally{ar87WritePending=false;}
}
function storeSave(run,lobbySetting=null,profile=PROFILE_META){
 if(run?.mode==='tower')return ar87StoreTowerCombat(run);
 if(run?.r12Prototype)return {ok:true};
 if(!ar87Tx)return {ok:false,error:'AR87_SAVE_LOCK_REQUIRED'};
 try{
  const previous=ar87Tx.current().value;
  const campaign=profile.campaign||previous?.meta?.campaign||ar87DefaultCampaign();
  let payload={schemaVersion:3,meta:{...profile,campaign},run:run?AR83V2.cloneForStore(run):run};
  if(lobbySetting&&previous?.run?.settings&&previous.run.runId===run?.runId){
   // Preserve the stored combat snapshot. Change only the requested lobby setting.
   payload=structuredClone(previous);
   payload.run.settings[lobbySetting.key]=lobbySetting.value;
  }
  const result=ar87Tx.write(payload);
  if(!result.ok)return {ok:false,error:result.reason};
  profile.campaign=result.value.meta.campaign;
  profile.revision=result.value.meta.revision;
  return {ok:true};
 }catch(e){return {ok:false,error:String(e?.message||e)};}
}
function ar87ReadChoice(snapshot){
 const describe=entry=>{
  const v=entry?.value,m=v?.meta,c=m?.campaign;
  return entry?.status==='valid'?esc('룸 '+((v.run?.room??-1)+1)+' · 심연 결정 '+(m?.abyssCrystal??0)+' · 챕터 2 '+(c?.chapter1Cleared||c?.campaignCleared?'해금':'잠김')+' · 탑 '+(c?.campaignCleared?'해금':'잠김')):'불러올 수 없음';
 };
 return new Promise(resolve=>{
  $('screen').innerHTML='<main class="center-view"><p>캠페인 저장 기록 확인</p></main>';
  $('overlay')?.remove();
  const mainValid=snapshot.main?.status==='valid'&&readSave(snapshot.main.raw,false).ok;
  const backupValid=snapshot.backup?.status==='valid'&&readSave(snapshot.backup.raw,false).ok;
  const title=snapshot.state==='branch-conflict'?'캠페인 진행이 두 갈래로 나뉘었어요':'캠페인 저장 기록을 확인해 주세요';
  $('app').insertAdjacentHTML('beforeend',overlayHtml(title,'<p>현재 기록: '+describe(snapshot.main)+'</p><p>정상본: '+describe(snapshot.backup)+'</p>',
    '<button id="ar87Keep" class="secondary">'+(snapshot.state==='branch-conflict'?'이 진행 사용':'지금 상태 유지')+'</button>'+
    (backupValid?'<button id="ar87Restore" class="accent">정상본으로 복원</button>':'')));
  $('ar87Keep').onclick=()=>{$('overlay')?.remove();resolve(mainValid?'main':null);};
  if(backupValid)$('ar87Restore').onclick=()=>{$('overlay')?.remove();resolve('lastgood');};
  $('ar87Keep').focus();
 });
}
async function ar87BootCampaign(){
 const load=await ar87Coordinator.loadCampaign();
 if(!load.ok){ar87SaveBlocked=true;return {ok:false,meta:defaultMeta()};}
 let snapshot=load.snapshot;
 for(;;){
  if(snapshot.state==='empty'||snapshot.state==='ready'){
   const loaded=readSave(snapshot.main.raw);
   if(!loaded.ok)ar87SaveBlocked=true;else ar87Expected=snapshot.main;
   return loaded;
  }
  if(!['needs-migration','restore-offered','branch-conflict'].includes(snapshot.state)){
   ar87SaveBlocked=true;return {ok:false,meta:defaultMeta()};
  }
  const choice=snapshot.state==='needs-migration'?'main':await ar87ReadChoice(snapshot);
  if(!choice){ar87SaveBlocked=true;return {ok:false,meta:defaultMeta()};}
  const out=await ar87Coordinator.resolveCampaign({token:snapshot.token,choice});
  if(out.ok){
   ar87Expected={raw:out.raw,revision:out.value.meta.revision};
   return readSave(out.raw,false);
  }
  if(out.reason==='stale-choice'&&out.snapshot){snapshot=out.snapshot;continue;}
  // A failed migration never changes the primary. The user can still load that run,
  // but not overwrite it until the migration can safely be retried.
  ar87SaveBlocked=true;
  return {...readSave(snapshot.main.raw,false),migrationDeferred:true};
 }
}
function readSave(raw,allowLegacy=true){try{
 if(raw===undefined)raw=localStorage.getItem(PROFILE_SAVE_KEY);
 let meta=defaultMeta(), legacy=false, backup='',importedFrom=null;
 let v;
 if(raw){const p=JSON.parse(raw);if(!p||p.schemaVersion!==3||!p.meta||(p.run!==null&&!p.run))throw Error('PROFILE_STRUCTURE_INVALID');meta=sanitizeMeta(p.meta);v=p.run;if(v===null)return {ok:true,run:null,meta};}
 else{if(!allowLegacy)return {ok:true,run:null,meta};backup=localStorage.getItem(CONFIG.saveKey);if(!backup)return {ok:true,run:null,meta};v=JSON.parse(backup);legacy=true;}
 if(!v||![1,2,3].includes(v.schemaVersion)||!Number.isFinite(v.hero?.hp)||!Number.isFinite(v.hero?.x)||!Number.isFinite(v.hero?.y)||!Number.isFinite(v.rngState)||!Number.isInteger(v.room)||v.room<0||v.room>=CONFIG.rooms.length||!['TITLE','COMBAT','CARD','ROOM_CLEAR','RESULT'].includes(v.scene)||!Array.isArray(v.enemies)||!Array.isArray(v.cards)||!Array.isArray(v.waveSpawnFlags)||!Array.isArray(v.pendingSpawns)||!Array.isArray(v.projectiles)||!Array.isArray(v.hazards)||!Array.isArray(v.pendingStrikes)||!v.cooldowns||!v.weapons||!v.settings)throw Error('RUN_STRUCTURE_INVALID');
 if(v.room===10&&(![3,4].includes(v.waveSpawnFlags.length)||v.waveSpawnFlags.some(flag=>typeof flag!=='boolean')))throw Error('ROOM11_WAVE_SNAPSHOT_INVALID');
 ar87RestoreRoomPlan(v);
 if(v.scene==='CARD'&&(!Array.isArray(v.cardOffers)||v.cardOffers.length!==3||v.cardOffers.some(id=>!cardData(id))))throw Error('CARD_SNAPSHOT_INVALID');
 const originalSchemaVersion=v.schemaVersion;
 if(legacy){
  // Old-key saves are read without modification and keep REV4 rules.
  v.rulesetVersion='REV4';v.schemaVersion=3;
 }
 v.rulesetVersion??='REV2';v.schemaVersion=3;v.maxRoom=CONFIG.rooms.length;v.chapter=ar87ChapterForRoom(v.room);
 // SPEED_1_5: old 2x saves migrate to 1.5x; unrelated fields and schema stay untouched.
 v.settings.speed=(v.settings.speed===2||v.settings.speed===1.5)?1.5:1;
 v.metaAtRunStart??=emptyLevels();v.combatLevel??=1;v.combatXp??=0;v.pendingLevelUps??=0;
 v.cardSelectionCount??=0;v.acquiredCardIds??=[...v.cards];v.xpEarned??=0;v.fallbackCardRanks??={F01:0,F02:0,F03:0};v.cardSkillProjectiles??=[];v.cardSkillZones??=[];v.cardSkillState??={galeAttacks:0,regenReadyAt:0,shieldReadyAt:0};
 normalizeC17SaveState(v);
 // Validate new combat state before writing any imported profile.
 if(!Number.isInteger(v.combatLevel)||v.combatLevel<1||v.combatLevel>16||!Number.isFinite(v.combatXp)||v.combatXp<0||!Number.isInteger(v.pendingLevelUps)||v.pendingLevelUps<0||v.pendingLevelUps>15)throw Error('LEVEL_STATE_INVALID');
 if(v.cards.some(id=>!cardData(id))||!Array.isArray(v.cardSkillProjectiles)||!Array.isArray(v.cardSkillZones)||!v.cardSkillState||typeof v.cardSkillState!=='object'||Array.isArray(v.cardSkillState))throw Error('CARD_STATE_INVALID');
 for(const [key,fallback] of Object.entries({galeAttacks:0,regenReadyAt:0,shieldReadyAt:0})){
  v.cardSkillState[key]??=fallback;
  if(!Number.isFinite(v.cardSkillState[key])||v.cardSkillState[key]<0)throw Error('CARD_COOLDOWN_INVALID');
 }
 if(!Number.isInteger(v.cardSkillState.galeAttacks))throw Error('CARD_COUNTER_INVALID');
 // REVIEW2: old REVIEW1 saves used 3 seconds. Extend the original deadline once.
 if(v.cardRegenPolicy!==2){
  if(v.cards.includes('C23')&&v.cardSkillState.regenReadyAt>0)v.cardSkillState.regenReadyAt+=5;
  v.cardRegenPolicy=2;
 }
 v.pendingRoom10XpKills??={};
 v.offeredCardIds??=[...(v.cardOffers||[])];v.selectionStatus??=(v.scene==='CARD'?'offered':'none');
 v.claimedRoomRewards??=[];v.crystalsEarned??=0;v.pendingRoomClear??=false;v.summonXpAwarded??=0;
 v.room7Spores=Array.isArray(v.room7Spores)?v.room7Spores.filter(s=>['warn','active','fade'].includes(s.phase)&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&Number.isInteger(s.ticksLeft)&&s.ticksLeft>0).slice(0,4):[];
 v.room7SporeUid??=0;if(!G37_ON||!v.g37||!['ready','live','done'].includes(v.g37.phase)||(v.g37.phase==='live'&&typeof v.g37.id!=='string'))delete v.g37;v.startRoomIndex??=0;v.room7TestComplete??=false;v.room8TestComplete??=false;v.room9TestComplete??=false;
 // REV5: convert only a saved, live ROOM09 STAGE7 boss; preserve remaining HP fraction.
 // New 1688-HP saves are not converted twice. No other room/entity is touched.
 if(v.room===8){for(const e of v.enemies){if(e.type==='MYCO_WEAVER_R9'&&e.maxHp===1350&&e.hp>0&&!e.dead){e.hp=Math.min(1688,Math.max(0,e.hp/1350*1688));e.maxHp=1688;}}}
 if(!Number.isInteger(v.hero.room09RootTicks)||v.hero.room09RootTicks<0||v.hero.room09RootTicks>120)v.hero.room09RootTicks=0;
 if(v.room!==8||v.scene==='RESULT'||v.hero.hp<=0){v.hero.room09RootTicks=0;v.hero.room09RootFx=null;v.hero.room09RootCast=null;}
 else if(v.hero.room09RootTicks>0){
  const fx=v.hero.room09RootFx;
  if(!fx||!['start','hold'].includes(fx.phase)||!Number.isInteger(fx.ageTicks)||fx.ageTicks<0)v.hero.room09RootFx={phase:'hold',ageTicks:0};
 }else if(v.hero.room09RootFx?.phase==='release'&&Number.isInteger(v.hero.room09RootFx.ageTicks)&&v.hero.room09RootFx.ageTicks>=0&&v.hero.room09RootFx.ageTicks<15){/* keep end animation */}
 else v.hero.room09RootFx=null;
 // ROOM09 CAST fields survive without changing save schema. Invalid historic data defaults safely.
 if(v.room===8 && v.room09State){const s=v.room09State;s.phase=s.phase===2?2:1;s.seq=Number.isInteger(s.seq)&&s.seq>=0?s.seq:0;s.nextAttack=Number.isFinite(s.nextAttack)?s.nextAttack:2.2;
  if(s.cast){const c=s.cast;if(!['A','B'].includes(c.type)||!Array.isArray(c.lines)||!Number.isFinite(c.elapsed)||c.elapsed<0) s.cast=null;else {c.processedSlots=Array.isArray(c.processedSlots)?[...new Set(c.processedSlots.filter(n=>Number.isInteger(n)&&n>=0&&n<5))]:[];c.hitOnce=!!c.hitOnce;} }
  const existing=v.enemies.some(e=>e.room09Minion===true&&!e.dead&&e.hp>0);
  const m=s.summons;
  s.summons={started:!!(m?.started||existing),wave:Number.isInteger(m?.wave)&&m.wave>=1?m.wave:(existing?1:0),
   respawnTick:Number.isInteger(m?.respawnTick)&&m.respawnTick>=0?m.respawnTick:null};
  if(existing)s.summons.respawnTick=null;
 }
 // ROOM08 AI state persists in each enemy snapshot; old saves have no such fields.
 for(const enemy of v.enemies){if(['ROOT_HUNTER_R8','FUNGAL_SENTRY_R8','RIFT_BREAKER_R8'].includes(enemy.type)){enemy.r8State??='approach';enemy.dashRemaining??=0;enemy.dashHit??=false;enemy.dashRecover??=0;}}
 v.cardsByRoom??={};v.chosenCardByRoom??={};v.voidSummons??={p2:false,p3:false};v.voidRest??=0;v.selectionLocked=false;
 // Keep old 3-room victory as a past RESULT; never auto-enter room4.
 if(originalSchemaVersion<=2&&v.result?.win&&v.result?.room===3){v.scene='RESULT';}
 v.controls={x:0,y:0};v.hero.attackAnim=Number.isFinite(v.hero.attackAnim)?v.hero.attackAnim:0;
 // Only restore legitimate remaining combat ticks; never refresh on load.
 v.hero.skillChoiceShieldTicks=(v.scene==='COMBAT'&&Number.isInteger(v.hero.skillChoiceShieldTicks)&&v.hero.skillChoiceShieldTicks>=0&&v.hero.skillChoiceShieldTicks<=60)?v.hero.skillChoiceShieldTicks:0;
 if(v.scene==='COMBAT'){v.awaitingResume=true;v.backgroundPaused=false;v.manualPaused=false;}
 if(v.rulesetVersion==='REV2'&&v.scene==='CARD'&&v.offeredCardIds.length===0)v.cardOffers=[];
 AR24Recap.restore(v);
 return {ok:true,run:v,meta,legacy,importedFrom};
 }catch(e){return {ok:false,error:String(e?.message||e),run:null,meta:defaultMeta()}}}
function storageAvailable(){try{const k='__rogue_storage_probe__';localStorage.setItem(k,'1');localStorage.removeItem(k);return true}catch(e){return false}}

