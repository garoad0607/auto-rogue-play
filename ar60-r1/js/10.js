
// Pure deterministic fixed-tick simulation (UI/canvas never change game RNG).
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function movePoint(a,b,s){const d=dist(a,b)||1; const k=Math.min(1,s/d);return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k}}
function rot(v,a){return {x:v.x*Math.cos(a)-v.y*Math.sin(a),y:v.x*Math.sin(a)+v.y*Math.cos(a)}}
function direction(a,b){const d=dist(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}}
function rand(run){let x=run.rngState|0;x^=x<<13;x^=x>>>17;x^=x<<5;run.rngState=x>>>0;return run.rngState/4294967296}
function pick(run,arr){return arr[Math.floor(rand(run)*arr.length)]}
// Collidable ruined columns; these are rendered using the same coordinates.
const ROOM_BLOCKS=[
 [{x:295,y:335,w:60,h:82},{x:620,y:553,w:66,h:72},{x:645,y:245,w:48,h:48}],
 [{x:300,y:360,w:76,h:100},{x:602,y:330,w:72,h:98},{x:480,y:700,w:62,h:62}],
 [{x:240,y:275,w:65,h:65},{x:695,y:640,w:70,h:75}],
 [{x:200,y:300,w:74,h:96},{x:690,y:280,w:60,h:110},{x:700,y:660,w:80,h:60}],
 [{x:270,y:315,w:85,h:95},{x:595,y:550,w:85,h:90},{x:710,y:250,w:75,h:74}],
 [{x:260,y:255,w:65,h:70},{x:690,y:635,w:65,h:80}],
 [] , // Room07 environment decorations are intentionally non-collidable.
 [], // Room08 background vegetation is visual only; no new colliders.
 [] // Room09 decorations are not collisions.
];
function movementBlocks(run){const native=ROOM_BLOCKS[run.room]||[];return typeof AR40!=="undefined"&&AR40.active(run)?[...native,AR40.box(run)]:native;}
function pointBlocked(run,p,r=16){return movementBlocks(run).some(o=>p.x+r>o.x&&p.x-r<o.x+o.w&&p.y+r>o.y&&p.y-r<o.y+o.h)}
function lineBlocked(run,a,b,r=16){for(const o of movementBlocks(run)){const loX=o.x-r,hiX=o.x+o.w+r,loY=o.y-r,hiY=o.y+o.h+r,dx=b.x-a.x,dy=b.y-a.y;let t0=0,t1=1;const p=[-dx,dx,-dy,dy],q=[a.x-loX,hiX-a.x,a.y-loY,hiY-a.y];let hit=true;for(let i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0){hit=false;break}}else{const t=q[i]/p[i];if(p[i]<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1){hit=false;break}}}if(hit)return true;}return false}
const RANGED_PARALYSIS_DURATION=.3;
function isRangedParalyzed(run,enemy){
 return (enemy?.rangedParalyzedUntil??0)-run.playtime>1e-9;
}
function steer(run,entity,dest,step,r=14){
 const origin={x:entity.x,y:entity.y};let goal=dest;
 if(lineBlocked(run,origin,dest,r)){
  let options=[];for(const o of movementBlocks(run))for(let p of [
   {x:o.x-r-13,y:o.y-r-13},{x:o.x+o.w+r+13,y:o.y-r-13},
   {x:o.x-r-13,y:o.y+o.h+r+13},{x:o.x+o.w+r+13,y:o.y+o.h+r+13}]){
   if(lineBlocked(run,origin,p,r))continue;const cost=dist(origin,p)+dist(p,dest)+(lineBlocked(run,p,dest,r)?180:0);options.push({p,cost});}
  options.sort((a,b)=>a.cost-b.cost);if(options.length)goal=options[0].p;
 }
 const next=movePoint(origin,goal,step);
 if(!pointBlocked(run,next,r)){entity.x=clamp(next.x,64+r,896-r);entity.y=clamp(next.y,64+r,896-r);return;}
 let xTry={x:next.x,y:entity.y},yTry={x:entity.x,y:next.y};
 if(!pointBlocked(run,xTry,r)){entity.x=clamp(xTry.x,64+r,896-r)}
 else if(!pointBlocked(run,yTry,r)){entity.y=clamp(yTry.y,64+r,896-r)}
}
// Self-contained enemy-type guard so legacy 1–7-room test harnesses need not import room08_logic.
function isRoom08Enemy(type){return type==='ROOT_HUNTER_R8'||type==='FUNGAL_SENTRY_R8'||type==='RIFT_BREAKER_R8'}
const CARD_IDS=CONFIG.cards.map(c=>c.id);
const START_WEAPONS=()=>({sword:true,lightning:false,flame:false});
function createRun(seed=Date.now()>>>0){seed=(seed>>>0)||1;return {schemaVersion:3,cardRegenPolicy:2,maxRoom:CONFIG.rooms.length,rulesetVersion:'REV2',chapter:1,metaAtRunStart:emptyLevels(),collectionBonuses:emptyLevels(),collectionConversion:null,finisherCounts:{},rageVisualActive:false,collectionRewards:{},combatLevel:1,combatXp:0,pendingLevelUps:0,xpEarned:0,cardSelectionCount:0,acquiredCardIds:[],fallbackCardRanks:{F01:0,F02:0,F03:0},offeredCardIds:[],selectionStatus:'none',claimedRoomRewards:[],crystalsEarned:0,lastRoomCrystal:0,pendingRoomClear:false,summonXpAwarded:0,runId:'run_'+seed,seed,rngState:seed,scene:'TITLE',room:0,hero:{x:480,y:480,hp:100,maxHp:100,speed:120,invuln:0,hitFlash:0,facing:1,moving:false,navCheck:0,navX:480,navY:480,stuckCount:0,safeX:480,safeY:480,attackAnim:0,skillChoiceShieldTicks:0,room09RootTicks:0,room09RootFx:null,room09RootCast:null,attackFacing:1,moveFacing:Math.PI/2},weapons:START_WEAPONS(),cards:[],cardSkillProjectiles:[],cardSkillZones:[],cardSkillState:{galeAttacks:0,regenReadyAt:0,shieldReadyAt:0},cardOffers:[],cardPick:null,selectionLocked:false,cardsByRoom:{},chosenCardByRoom:{},room3BossCleared:false,room6BossCleared:false,room7TestComplete:false,room8TestComplete:false,room9TestComplete:false,room09State:null,room7Spores:[],room7SporeUid:0,startRoomIndex:0,finalResult:null,roomTimer:0,waveSpawnFlags:[],pendingSpawns:[],enemies:[],projectiles:[],hazards:[],effects:[],cooldowns:{sword:0,lightning:0,flame:0},pendingStrikes:[],result:null,history:[],maxKills:0,playtime:0,totalKills:0,roomKills:0,spawned:0,enemyUid:0,heroDamageTaken:0,damageDealt:0,heroHits:0,heroDodges:0,evadeState:false,controls:{x:0,y:0},ogrePatterns:{charge:0,shock:0},bossPatterns:{charge:0,volley:0,aoe:0},bossPhase:1,bossSummoned:false,voidSummons:{p2:false,p3:false},voidRest:0,bossStartDelay:2,log:[],settings:{speed:1,lowFx:false,shake:false,sound:false},manualPaused:false,backgroundPaused:false,awaitingResume:false};}
function logRun(run,m){run.log.push({t:+run.playtime.toFixed(2),msg:m});if(run.log.length>60)run.log.shift()}
const G37_ROOMS={2:'BOSS_WATCHER',5:'VOID_LORD',8:'MYCO_WEAVER_R9',11:'RIFT_WARDEN_R12',14:'BOSS_WATCHER',17:'VOID_LORD'};
const G37_ON=true;
function s37Rage(run,e){if(run.room!==17||!e||e.maxHp!==3090)return 0;return e.hp/e.maxHp<=.20?2:e.hp/e.maxHp<=.50?1:0;}
function s37Wait(run,e){return 1+s37Rage(run,e)*.1;}
const G37_DARK='#9cabb6';
function g37Mark(run,id){
 const g=run.g37;
 if(g&&g.phase==='ready'){g.phase='live';g.id=id;}
 return g?.id===id&&g.phase==='live'?id:null;
}
function g37End(run,id){
 const g=run.g37;
 if(id&&g?.id===id&&g.phase==='live')g.phase='done';
}
function g37Block(run,id){
 const g=run.g37;
 if(!id||!g||g.id!==id||g.phase!=='live')return false;
 if(!g.shown){
  g.shown=true;
  run.effects.push({type:'g37Block',t:.15,life:.15});
 }
 return true;
}
function startRoom(run,idx){delete run.g37;if(G37_ON&&G37_ROOMS[idx])run.g37={phase:'ready',id:null,shown:false};damageNumbersByRun.delete(run);run.scene='COMBAT';run.room=idx;run.chapter=Math.floor(idx/6)+1;run.roomTimer=0;run.hero.x=480;run.hero.y=480;run.hero.invuln=0;run.hero.hitFlash=0;run.hero.skillChoiceShieldTicks=0;if(typeof room09CancelRoot==='function')room09CancelRoot(run);run.hero.moving=false;run.hero.navCheck=0;run.hero.navX=480;run.hero.navY=480;run.hero.stuckCount=0;run.hero.attackAnim=0;delete run.hero.offhandSwing;delete run.hero.meleeMagicSlam;run.rageVisualActive=false;run.hero.attackFacing=run.hero.facing;run.hero.moveFacing=Math.PI/2;run.controls={x:0,y:0};run.hero.safeX=480;run.hero.safeY=480;run.pendingSpawns=[];run.room7Spores=[];run.room7SporeUid=0;run.room8TestComplete=false;run.room09State=null;run.waveSpawnFlags=CONFIG.rooms[idx].waves.map(()=>false);run.enemies=[];run.projectiles=[];run.cardSkillProjectiles=[];run.cardSkillZones=[];if(run.c17Motion||run.c17CastQueue){run.c17Motion=null;run.c17CastQueue=[];}run.cardSkillState??={galeAttacks:0,regenReadyAt:0,shieldReadyAt:0};run.hazards=[];run.effects=[];run.pendingStrikes=[];run.cooldowns={sword:0,lightning:0,flame:0};run.roomKills=0;run.spawned=0;run.bossPhase=1;run.bossSummoned=false;run.summonXpAwarded=0;run.voidSummons={p2:false,p3:false};run.voidRest=0;run.bossStartDelay=2;run.ogrePatterns={charge:5.5,shock:8};run.bossPatterns={charge:0,volley:9,aoe:12};run.cardPick=null;run.selectionLocked=false;logRun(run,`${idx+1}번 방 입장`);}
function hasRoom12Win(run){return !!(run?.room12BossCleared||run?.result?.win&&run.result.room===12||run?.history?.some(entry=>entry.win&&entry.room===12));}
function startExpedition(run,startIndex=0){if(![0,6,CHAPTER3_START].includes(startIndex))throw Error('ROOM_ENTRY_BLOCKED');if(startIndex===6&&!run.room6BossCleared&&!run.history?.some(h=>h.win&&h.room===6))throw Error('CH2_LOCKED');const room12Unlocked=hasRoom12Win(run);if(startIndex===CHAPTER3_START&&!room12Unlocked)throw Error('CH3_LOCKED');let unlocked=!!run.room6BossCleared;let seed=run.seed;let settings={...run.settings};let history=[...(run.history||[])],maxKills=run.maxKills||0;Object.assign(run,createRun(seed));run.settings=settings;run.history=history;run.room12BossCleared=room12Unlocked;run.room6BossCleared=unlocked||history.some(h=>h.win&&h.room===6);run.maxKills=maxKills;run.rulesetVersion='REV2';run.schemaVersion=3;run.metaAtRunStart={...PROFILE_META.statLevels};run.collectionConversion=PROFILE_META.collection.equipped;for(const id of COLLECTION_STATS)run.collectionBonuses[id]=collectionBonus(id,collectionProgress(PROFILE_META.collection.counts[id]).level);run.hero.maxHp=AutoRogueRules.growthStats(run.metaAtRunStart).maxHp+run.collectionBonuses.hp;run.hero.hp=run.hero.maxHp;refreshRunStats(run);run.startRoomIndex=startIndex;AR35.snapshot(run);startRoom(run,startIndex);}
function cardValid(run,id){if(!CARD_IDS.includes(id)||run.cards.includes(id))return false;const card=CONFIG.cards.find(x=>x.id===id);if(card.tier>0)return false;const req=card.requires;if(!req)return true;if(req[0]==='!')return !run.weapons[req.slice(1)];return !!run.weapons[req]}
function offersForRoom(run){
 if(run.room===0)return ['C01','C04','C07'];
 const valid=ids=>ids.filter(id=>cardValid(run,id));
 const preferred=run.cards.includes('C04')?['C05','C06']:run.cards.includes('C07')?['C08','C09']:['C02','C03'];
 const anyUpgrade=['C01','C02','C03','C05','C06','C08','C09'];
 const chosen=[];
 const addFrom=ids=>{const a=valid(ids).filter(id=>!chosen.includes(id));if(a.length){chosen.push(pick(run,a));return true;}return false;};
 addFrom(preferred)||addFrom(anyUpgrade);
 addFrom(['C04','C07'])||addFrom(anyUpgrade)||addFrom(CARD_IDS);
 addFrom(['C10','C11','C12'])||addFrom(anyUpgrade)||addFrom(CARD_IDS);
 while(chosen.length<3&&addFrom(CARD_IDS)){}
 if(chosen.length!==3||new Set(chosen).size!==3)throw Error('CARD_POLICY_INVALID');
 for(let i=chosen.length-1;i>0;i--){const j=Math.floor(rand(run)*(i+1));[chosen[i],chosen[j]]=[chosen[j],chosen[i]];}
 return chosen;
}
function selectCard(run,id){
 if(run.rulesetVersion==='REV2'){
  if(run.scene!=='CARD'||run.selectionLocked||run.pendingLevelUps<1||!run.cardOffers.includes(id)||!validOffer(run,id))return false;
  run.selectionLocked=true;run.cardsByRoom??={};run.chosenCardByRoom??={};
  const tx=`${run.runId}:level:${run.cardSelectionCount+1}`;
  if(run.acquiredCardTransactions?.includes(tx))return false;
  run.acquiredCardTransactions??=[];run.acquiredCardTransactions.push(tx);
  if(id.startsWith('C'))run.cards.push(id);
  run.acquiredCardIds??=[];run.acquiredCardIds.push(id);
  run.cardSelectionCount++;run.pendingLevelUps--;run.selectionStatus='applied';
  if(id==='C04')run.weapons.lightning=true;
  if(id==='C07')run.weapons.flame=true;
  if(id==='C10'){run.hero.maxHp+=20;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+20)}
  applyCardGrowth(run,id);run.cardOffers=[];run.offeredCardIds=[];run.cardPick=null;
  run.selectionLocked=false;
  if(run.pendingLevelUps>0){run.cardOffers=offerLevelCards(run);run.offeredCardIds=[...run.cardOffers];run.scene='CARD';run.selectionStatus='offered';}
  else if(run.pendingRoomClear){run.pendingRoomClear=false;run.scene='COMBAT';clearRoom(run);}
  else{run.scene='COMBAT';run.selectionStatus='none';run.hero.skillChoiceShieldTicks=60;} // Shield only after final skill selection resumes same combat
  run.effects.push({x:run.hero.x,y:run.hero.y,t:.5,life:.5,type:'vfx',name:'hero_buff'});logRun(run,`${id} 레벨업 선택`);return true;
 }

 if(run.scene!=='CARD'||run.selectionLocked||run.chosenCardByRoom?.[run.room]!=null||!run.cardOffers.includes(id)||!cardValid(run,id))return false;
 run.selectionLocked=true;
 run.cardsByRoom??={};run.chosenCardByRoom??={};
 run.chosenCardByRoom[run.room]=id;run.cardsByRoom[run.room]=id;
 run.cards.push(id);
 if(id==='C04')run.weapons.lightning=true;
 if(id==='C07')run.weapons.flame=true;
 if(id==='C10'){run.hero.maxHp+=20;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+20);}
 if(id==='C12')refreshRunStats(run);
 const oldRoom=run.room;
 run.cardOffers=[];run.cardPick=null;
 startRoom(run,oldRoom+1);
 run.hero.skillChoiceShieldTicks=60; // legacy CARD path enters new room
 run.effects.push({x:run.hero.x,y:run.hero.y,t:.5,life:.5,type:'vfx',name:'hero_buff'});
 logRun(run,`${id} 선택`);
 return true;
}
// ROOM08 REV4 R08-SPAWN-01. Initial QA placement values; no combat/AI changes.
// Uses the game's run RNG only, so positions are deterministic and included in saves.
const R08_SENTRY_PLACEMENT=Object.freeze({min:260,max:700,heroGap:140,turretGap:120,gridStep:20,
 anchors:[[300,480],[660,480],[480,300],[480,660],[350,350],[610,350],[350,610],[610,610]]});
function validR08SentrySpawn(run,p,c){
 const spec=R08_SENTRY_PLACEMENT;
 if(p.x<spec.min||p.x>spec.max||p.y<spec.min||p.y>spec.max)return false;
 if(p.x<64+c.radius||p.x>896-c.radius||p.y<64+c.radius||p.y>896-c.radius)return false;
 if(dist(run.hero,p)<spec.heroGap||pointBlocked(run,p,c.radius))return false;
 // Room 8 currently has no impassable blocks; this still respects the shared wall geometry.
 if(lineBlocked(run,run.hero,p,Math.min(c.radius,14)))return false;
 for(const enemy of run.enemies){
  if(enemy.dead||enemy.hp<=0)continue;
  const gap=enemy.type==='FUNGAL_SENTRY_R8'?spec.turretGap:c.radius+enemy.radius+2;
  if(dist(enemy,p)<gap)return false;
 }
 return true;
}
function room08SentrySpawnPosition(run,c){
 const spec=R08_SENTRY_PLACEMENT,anchors=spec.anchors;
 let start=Math.floor(rand(run)*anchors.length);
 for(let i=0;i<anchors.length;i++){
  const a=anchors[(start+i)%anchors.length],p={x:a[0],y:a[1]};
  if(validR08SentrySpawn(run,p,c))return p;
 }
 // Deterministic exhaustive central search, never falls back to border spawning.
 const grid=[];
 for(let y=spec.min;y<=spec.max;y+=spec.gridStep)for(let x=spec.min;x<=spec.max;x+=spec.gridStep)grid.push({x,y});
 start=Math.floor(rand(run)*grid.length);
 for(let i=0;i<grid.length;i++){const p=grid[(start+i)%grid.length];if(validR08SentrySpawn(run,p,c))return p;}
 return null;
}
function spawnEnemy(run,type,opts=null){const c=enemyConfig(run,type);let p={x:480,y:480};const player=run.hero;
 if(opts?.room09Minion){
  p=opts.position; // Room09 phase2 summons use approved existing mobs, never legacy edge spawns.
 }else if(run.room===11&&(type===ROOM12_BOSS||opts?.room12Position)){
  p=opts?.room12Position??{x:480,y:315};
 }else if(run.room===8&&type==='MYCO_WEAVER_R9'){
  p={x:480,y:305}; // Fixed ROOM09 boss; never edge spawn.
 }else if(run.room===7&&type==='FUNGAL_SENTRY_R8'){
  p=room08SentrySpawnPosition(run,c);
  if(!p)return false; // Preserve pending wave queue until a safe center location exists.
 }else{
  for(let i=0;i<18;i++){let side=Math.floor(rand(run)*4);let edge=72+rand(run)*816;
    p=side===0?{x:edge,y:74}:side===1?{x:886,y:edge}:side===2?{x:edge,y:886}:{x:74,y:edge};if(dist(p,player)>=130&&!pointBlocked(run,p,c.radius))break;}
 }
 if(G37_ROOMS[run.room]===type)p={x:480,y:305};
 const spawnHP=run.room===17&&type==='VOID_LORD'?3090:c.hp;
 const e={id:++run.enemyUid,type,x:p.x,y:p.y,hp:spawnHP,maxHp:spawnHP,radius:c.radius,attackCd:c.interval*(0.3+rand(run)*.45),windup:0,attackTarget:null,hitFlash:0,dotRemaining:0,dotTick:0,dead:false,anim:0,chargeTarget:null,ogreRest:0};
 // ROOM08-only: spawn outside wall/edge overlap using actual collision radius, preserve legacy spawn coordinates.
 if(isRoom08Enemy(type)){e.x=clamp(e.x,64+c.radius,896-c.radius);e.y=clamp(e.y,64+c.radius,896-c.radius);}
 if(opts?.room09Minion)e.room09Minion=true;
 run.enemies.push(e);run.spawned++;return e;}
function allScheduled(run){return run.waveSpawnFlags.every(Boolean)&&run.pendingSpawns.length===0}
function roomConfigForRun(run){
 return run.room===10 ? room11ConfigForRun(run) : CONFIG.rooms[run.room];
}
function spawnScheduled(run){const waves=roomConfigForRun(run).waves;for(let i=0;i<waves.length;i++)if(!run.waveSpawnFlags[i]&&run.roomTimer+1e-8>=waves[i].at){run.waveSpawnFlags[i]=true;for(const [type,n] of Object.entries(waves[i]))if(type!=='at')for(let k=0;k<n;k++)run.pendingSpawns.push(type)}
  // At most six enemies spawn in the same fixed simulation frame.
  for(let i=0;i<6&&run.pendingSpawns.length;i++){
   // If every safe center point is occupied, retry next tick instead of losing a sentry.
   if(spawnEnemy(run,run.pendingSpawns[0])===false)break;
   run.pendingSpawns.shift();
  }
}

// LV16_CARDS8_DEV: Approval boundary: card identities/percentages/durations approved;
// projectile speed, flame-zone tick damage, targeting radius, shield edge semantics below DEV-ONLY proposals.
const CARD_DEV_TUNING=Object.freeze({galeSpeed:320,galeLifetime:0.75,galeRadius:11,
  splitRadius:115,fireZoneRadius:48,fireZoneTick:0.5,fireZoneDamage:10,
  fireZoneDuration:2,fireZoneMax:3,burstRadius:68,shieldThreshold:0.30});
const REGEN_COOLDOWN=8, SHIELD_COOLDOWN=30;
function cardState(run){return run.cardSkillState??(run.cardSkillState={galeAttacks:0,regenReadyAt:0,shieldReadyAt:0})}
const ELITE_BOSS_CARD_TYPES=new Set(['ELITE_OGRE','ELITE_OGRE_R5','RIFT_EXECUTIONER_R10','BOSS_WATCHER','VOID_LORD','MYCO_WEAVER_R9','RIFT_WARDEN_R12']);
function isEliteBossCardTarget(e){return ELITE_BOSS_CARD_TYPES.has(e.type)}
function swordHitValue(run,e,scale=1){return swordDamage(run)*scale*(run.cards.includes('C18')&&isEliteBossCardTarget(e)?1.2:1)}
// C17 REVIEW5: authoritative simulation; art approval remains a separate gate.
const C17_RULES=Object.freeze({angle:100*Math.PI/180,reach:240,speed:320,release:.4,hold:.25,total:.96,thickness:18});
function c17Phase(age){
 if(age<.2-1e-8)return {name:'prepare',frame:Math.min(2,Math.floor(Math.max(0,age)/.2*3))};
 if(age<.4-1e-8)return {name:'slash',frame:Math.min(5,3+Math.floor((age-.2)/.2*3))};
 if(age<.65-1e-8)return {name:'hold',frame:6};
 if(age<.96-1e-8)return {name:'recover',frame:Math.min(11,7+Math.floor((age-.65)/.31*5))};
 return {name:'ready',frame:11};
}
function normalizeC17SaveState(run){
 if(!run.cards?.includes('C17')&&!run.cardSkillProjectiles?.length&&!run.c17Motion&&!run.c17CastQueue)return;
 run.c17CastQueue??=[];run.c17Motion??=null;run.c17CastSerial??=0;
 if(!Array.isArray(run.c17CastQueue)||!Number.isInteger(run.c17CastSerial)||run.c17CastSerial<0)throw Error('C17_CAST_STATE_INVALID');
 if(run.c17Motion&&(!Number.isFinite(run.c17Motion.age)||run.c17Motion.age<0||!Number.isFinite(run.c17Motion.angle)))throw Error('C17_MOTION_INVALID');
 if(run.c17CastQueue.some(q=>!Number.isFinite(q.angle)))throw Error('C17_QUEUE_INVALID');
 run.cardSkillProjectiles=(run.cardSkillProjectiles||[]).map(p=>{
  if(p.type==='c17ApprovedWave')return p;
  if(p.type==='c17WideGale')return {...p,type:'c17ApprovedWave',originX:p.x,originY:p.y,distance:p.reach*(p.elapsed/p.life),x:p.x+Math.cos(p.angle)*p.reach*(p.elapsed/p.life),y:p.y+Math.sin(p.angle)*p.reach*(p.elapsed/p.life),hitIds:[...(p.hitIds||[])]};
  if(!p.type&&[p.x,p.y,p.vx,p.vy,p.t,p.damage].every(Number.isFinite)){
   const angle=Math.atan2(p.vy,p.vx),elapsed=Math.max(0,.75-p.t),distance=Math.min(240,Math.hypot(p.vx,p.vy)*elapsed);
   return {type:'c17ApprovedWave',originX:p.x-Math.cos(angle)*distance,originY:p.y-Math.sin(angle)*distance,x:p.x,y:p.y,angle,elapsed,life:.75,t:p.t,reach:240,distance,damage:p.damage,hitIds:[]};
  }
  throw Error('C17_PROJECTILE_FORMAT_INVALID');
 });
 for(const p of run.cardSkillProjectiles){
  if(![p.originX,p.originY,p.x,p.y,p.angle,p.elapsed,p.life,p.t,p.reach,p.distance,p.damage].every(Number.isFinite)||p.life<=0||p.reach<=0||!Array.isArray(p.hitIds))throw Error('C17_PROJECTILE_INVALID');
 }
}
function startC17Motion(run,angle){
 normalizeC17SaveState(run);run.c17Motion={age:0,angle,released:false,id:++run.c17CastSerial};
}
function spawnBladeGale(run,angle){
 normalizeC17SaveState(run);
 if(run.c17Motion)run.c17CastQueue.push({angle});else startC17Motion(run,angle);
}
function emitC17Wave(run,motion){
 const angle=motion.angle;
 run.cardSkillProjectiles.push({type:'c17ApprovedWave',originX:run.hero.x,originY:run.hero.y,x:run.hero.x,y:run.hero.y,angle,elapsed:0,life:C17_RULES.reach/C17_RULES.speed,t:C17_RULES.reach/C17_RULES.speed,reach:C17_RULES.reach,distance:0,damage:swordDamage(run)*.6,hitIds:[]});
 motion.released=true;
}
function advanceC17Motion(run,dt){
 if(!run.c17Motion)return;
 const m=run.c17Motion;m.age=Math.min(C17_RULES.total,m.age+dt);
 if(!m.released&&m.age+1e-8>=C17_RULES.release)emitC17Wave(run,m);
 if(m.age+1e-8>=C17_RULES.total){
  run.c17Motion=null;
  if(run.c17CastQueue.length)startC17Motion(run,run.c17CastQueue.shift().angle);
 }
}
function updateBladeGales(run,dt){
 if(run.scene!=='COMBAT'||run.manualPaused||run.backgroundPaused||run.awaitingResume)return;
 normalizeC17SaveState(run);
 const active=[...(run.cardSkillProjectiles||[])];
 advanceC17Motion(run,Math.max(0,dt));
 // Newly released waves begin at the sword on this tick and advance on the next.
 for(const p of active){
  const before=p.distance;p.elapsed=Math.min(p.life,p.elapsed+Math.max(0,dt));
  p.distance=Math.min(p.reach,p.reach*p.elapsed/p.life);p.t=Math.max(0,p.life-p.elapsed);
  p.x=p.originX+Math.cos(p.angle)*p.distance;p.y=p.originY+Math.sin(p.angle)*p.distance;
  for(const e of targetEnemies(run)){
   const id=e.id??e.uid;if(p.hitIds.includes(id))continue;
   const dx=e.x-p.originX,dy=e.y-p.originY,d=Math.hypot(dx,dy),radius=e.radius||0;
   const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-p.angle),Math.cos(Math.atan2(dy,dx)-p.angle));
   const allowance=Math.asin(Math.min(1,radius/Math.max(d,1)));
   if(Math.abs(delta)>C17_RULES.angle/2+allowance+1e-8||d>p.distance+radius+1e-8||d<Math.max(0,before-C17_RULES.thickness-radius)-1e-8)continue;
   p.hitIds.push(id);
   if(hurtEnemy(run,e,p.damage*(run.cards.includes('C18')&&isEliteBossCardTarget(e)?1.2:1),'gale')&&run.effects.length<70)run.effects.push({type:'c17GaleHitFx',x:e.x,y:e.y,t:.24,life:.24});
  }
 }
 run.cardSkillProjectiles=(run.cardSkillProjectiles||[]).filter(p=>p.t>1e-8);
}

function addFireWall(run,angle){
 const d={x:Math.cos(angle),y:Math.sin(angle)};
 run.cardSkillZones??=[];run.cardSkillZones.push({x:clamp(run.hero.x+72*d.x,64,896),
  y:clamp(run.hero.y+72*d.y,64,896),left:CARD_DEV_TUNING.fireZoneDuration,tick:0});
 if(run.cardSkillZones.length>CARD_DEV_TUNING.fireZoneMax)run.cardSkillZones.shift();
}
function updateFireWalls(run,dt){
 for(const z of(run.cardSkillZones||[])){
  z.left=Math.max(0,z.left-dt);z.tick+=dt;
  while(z.tick+1e-8>=CARD_DEV_TUNING.fireZoneTick&&z.left>1e-8){z.tick=Math.max(0,z.tick-CARD_DEV_TUNING.fireZoneTick);
   let visualHits=0;
   for(const e of targetEnemies(run))if(Math.hypot(e.x-z.x,e.y-z.y)<=CARD_DEV_TUNING.fireZoneRadius+e.radius){
    const applied=hurtEnemy(run,e,CARD_DEV_TUNING.fireZoneDamage,'fireWall');
    // C21 VFX only: show a short spark on actual damage ticks; cap visual load.
    if(applied&&visualHits<3&&run.effects.length<64){run.effects.push({x:e.x,y:e.y,t:.30,life:.30,type:'fireWallContactFx'});visualHits++;}
   }
  }
 }
 run.cardSkillZones=(run.cardSkillZones||[]).filter(z=>z.left>1e-8);
}
function onCardKill(run,e,tag){
 if(run.cards.includes('C23')&&run.playtime+1e-8>=cardState(run).regenReadyAt){
  const value=Math.min(run.hero.maxHp-run.hero.hp,run.hero.maxHp*0.08);
  if(value>0){run.hero.hp+=value;cardState(run).regenReadyAt=run.playtime+REGEN_COOLDOWN;
   run.effects.push({x:run.hero.x,y:run.hero.y,t:.70,life:.70,type:'regenHeal',healAmount:value,text:'+'+(Math.round(value*10)/10)});}
 }
 // Burst kills never create another burst. Kills from room-9 summons are unmodified.
 if(run.cards.includes('C22')&&e.dotRemaining>0&&tag!=='burnBurst'){
  const damage=28*(run.cards.includes('C08')?1.5:1)*0.5;
  run.effects.push({x:e.x,y:e.y,t:.40,life:.40,type:'burnBurstFx',radius:CARD_DEV_TUNING.burstRadius});
  const targets=targetEnemies(run).filter(x=>x.id!==e.id&&Math.hypot(x.x-e.x,x.y-e.y)<=CARD_DEV_TUNING.burstRadius+x.radius);
  for(const target of targets)hurtEnemy(run,target,damage,'burnBurst');
 }
}

function hurtHero(run,raw,type='enemy',g37Id=null){let h=run.hero;if((h.skillChoiceShieldTicks||0)>0||h.invuln>0||run.scene!=='COMBAT')return false;if(g37Block(run,g37Id))return false;let dmg=Math.max(1,Math.round(raw*Math.max(.01,AutoRogueRules.growthStats(activeLevels(run)).defenseMultiplier-(run.collectionBonuses?.defense||0)-(rageActive(run)?.05:0))*(run.cards.includes('C11')?.85:1)*(run.cards.includes('C16')?.85:1)));
  const shield=h.meleeShield;
  if(shield?.until>run.playtime&&shield.points>0){
   const absorbed=Math.min(dmg,shield.points);
   shield.points-=absorbed;
   dmg-=absorbed;
   run.effects.push({x:h.x,y:h.y,t:.25,type:'shieldBlock',radius:32});
   if(dmg===0){h.invuln=.65;return true;}
  }
  if(run.cards.includes('C24')&&run.playtime+1e-8>=cardState(run).shieldReadyAt&&
  (h.hp<=h.maxHp*CARD_DEV_TUNING.shieldThreshold||h.hp-dmg<=h.maxHp*CARD_DEV_TUNING.shieldThreshold)){
   cardState(run).shieldReadyAt=run.playtime+SHIELD_COOLDOWN;h.invuln=.65;h.hitFlash=.12;
   run.effects.push({x:h.x,y:h.y,t:.45,type:'shieldBlock',radius:46});return true;
  }const hpBefore=h.hp;h.hp=Math.max(0,h.hp-dmg);run.effects.push({type:'heroDamageNumber',t:HERO_DAMAGE_NUMBER_LIFE,text:'-'+Math.ceil(hpBefore-h.hp)});h.invuln=.65;h.hitFlash=.08;run.heroDamageTaken+=dmg;run.heroHits++;run.effects.push({x:h.x,y:h.y,t:.32,type:'heroHit',text:'-'+dmg,sourceType:type});if(type!=='impBolt')run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:'hit_player_fire',sourceType:type});logRun(run,`${type} 피해 ${dmg}`);return true;}
const DAMAGE_NUMBER_LIFE=.8;
const damageNumbersByRun=new WeakMap();
function recordEnemyDamage(run,enemy,damage,critical,centerImpact){
 const numbers=damageNumbersByRun.get(run)??[];
 const recent=numbers.filter(number=>number.id===enemy.id&&number.t>DAMAGE_NUMBER_LIFE-.28).length;
 numbers.push({id:enemy.id,x:enemy.x,y:enemy.y,head:unitDrawSize(enemy)*.9+26,
  lane:[0,-1,1,-2,2][recent%5],damage:Number(damage.toFixed(1)),critical,centerImpact,t:DAMAGE_NUMBER_LIFE});
 if(numbers.length>120)numbers.shift();
 damageNumbersByRun.set(run,numbers);
}
function advanceDamageNumbers(run,dt){
 const numbers=damageNumbersByRun.get(run);
 if(!numbers)return;
 for(const number of numbers)number.t-=dt;
 damageNumbersByRun.set(run,numbers.filter(number=>number.t>0));
}
function rageActive(run){
 return run.cards?.includes('C28')&&run.hero.hp>0&&run.hero.hp<=run.hero.maxHp*.3;
}
function finisherReady(run,id,threshold){
 return run.cards.includes(id)&&(run.finisherCounts?.[id]??0)>=threshold-1;
}
function countFinisherCast(run,id,threshold){
 if(!run.cards.includes(id))return false;
 const counters=run.finisherCounts??={};
 const ready=finisherReady(run,id,threshold);
 counters[id]=ready?0:(counters[id]??0)+1;
 return ready;
}
const FINISHER_NAMES={storm:'폭풍참',pierce:'섬광 일직선',meteor:'유성 낙하',earth:'대지 붕괴',execute:'각인 처형',thunder:'천둥 일격',fire:'화염 분출',rage:'불굴의 분노'};
function finisherFx(run,kind,data){
 const life=kind==='meteorFall'?.42:kind==='storm'?.23:.58;
 run.effects.push({type:'finisherFx',kind,life,t:life,...data});
}
function updateRageFx(run){
 const active=rageActive(run);
 if(active&&!run.rageVisualActive)finisherFx(run,'rage',{x:run.hero.x,y:run.hero.y});
 run.rageVisualActive=active;
}
function drawsCritical(run,damage,random=Math.random,rage=rageActive(run)){
 const chance=Math.min(HERO_MAX_CRIT_CHANCE,HERO_BASE_CRIT_CHANCE+(run.collectionBonuses?.critChance||0)+(rage?.05:0));
 return damage>0&&chance>0&&random()<chance;
}
function hurtEnemy(run,e,value,tag,centerImpact=false,modifier=1){if(!e||e.dead||e.hp<=0)return false;let dmg=Math.max(0,value)*(1+(run.collectionBonuses?.attack||0))*(1+.05*(run.fallbackCardRanks?.F01||0));
 const flameFixed=tag==='rageFlame';
 const rage=rageActive(run)&&!['burn','fireWall','burnBurst'].includes(tag);
 if(rage)dmg*=3.0;
 if(tag==='collectionArrowHit'&&conversionDevSpec(run)?.index===0)dmg=Math.max(0,dmg-10);
 if(tag==='collectionHit'&&conversionDevSpec(run)?.index===1)dmg=Math.max(0,dmg-7);
 dmg=flameFixed?value:AutoRogueRules.attackDamage(dmg,activeLevels(run),modifier);
 const critical=drawsCritical(run,dmg,Math.random,rage);
 if(critical)dmg*=Math.min(HERO_MAX_CRIT_MULTIPLIER,HERO_BASE_CRIT_MULTIPLIER+(run.collectionBonuses?.critDamage||0)+(rage?.15:0));
 recordEnemyDamage(run,e,dmg,critical,centerImpact);
 e.hp=Math.max(0,e.hp-dmg);run.damageDealt+=dmg;e.hitFlash=.08;if(run.effects.length<60){run.effects.push({x:e.x,y:e.y,t:.42,type:tag,centerImpact,text:String(Math.round(dmg)),targetUnitType:e.type});run.effects.push({x:e.x,y:e.y,t:['IMP_R4','IMP_R5','SUMMON_IMP'].includes(e.type)?(2/12):.5,life:['IMP_R4','IMP_R5','SUMMON_IMP'].includes(e.type)?(2/12):.5,type:'vfx',name:(e.type==='ELITE_OGRE'||e.type==='ELITE_OGRE_R5'||e.type==='BOSS_WATCHER'||e.type==='VOID_LORD')?'hit_elite_arcane':(['IMP_R4','IMP_R5','SUMMON_IMP'].includes(e.type)?'impRev2Hit':'hit_enemy_gold'),targetUnitType:e.type,unitId:e.id});}if(isRoom08Enemy(e.type)&&run.effects.length<62)run.effects.push({x:e.x,y:e.y,t:.32,life:.32,type:'room08Vfx',name:'vfx_r8_impact'});if(e.hp<=0){e.dead=true;run.totalKills++;run.roomKills++;grantBossCollection(run,e);grantMobCollection(run,e);addKillExperience(run,e);
  if(e.type==='SPORELING_R7'&&(run.room===6||(run.room===8&&e.room09Minion===true)))createRoom07Spore(run,e);
  if(run.room===8&&e.room09Minion===true)room09OnMinionDeath(run,e);
  // Cosmetic death animation sourced from original sprite JSON; no additional damage/reward/RNG.
  if(e.type==='MYCO_WEAVER_R9'){cancelRoom09Cast(run,'boss-death');room09CleanupSummons(run,'boss-death');if(typeof room09CancelRoot==='function')room09CancelRoot(run);}
  const life=e.type==='RIFT_ARCANIST_R11'?1.05:e.type==='RIFT_BULWARK_R11'?1.35:e.type==='RIFT_RUSHER_R11'?1.0:e.type.startsWith('ELITE_OGRE')?.875:(e.type==='BOSS_WATCHER'||e.type==='VOID_LORD')?1.25:['IMP_R4','IMP_R5','SUMMON_IMP'].includes(e.type)?.6:isRoom08Enemy(e.type)?.7:e.type.startsWith('SKELETON')?.58:.52;
  if(e.type!=='MYCO_WEAVER_R9')run.effects.push({x:e.x,y:e.y,t:life,life,type:'spriteDeath',unitType:e.type});
  onCardKill(run,e,tag);logRun(run,`${e.type} 처치`);}return true;}
// ROOM07 only — game-tick spore state. This creates damage, independent of visuals.
// 0.65s=39 ticks, 2.4s=144 ticks; hits at .75/1.50/2.25s of the active phase.
const ROOM07_SPORE={radius:52,warnTicks:39,activeTicks:144,damageTicks:[45,90,135],damage:4,fadeTicks:12,maxZones:4};
function createRoom07Spore(run,enemy){
 if((run.room!==6&&run.room!==8)||enemy.type!=='SPORELING_R7'||(run.room===8&&enemy.room09Minion!==true))return false;
 run.room7Spores??=[];
 if(run.room7Spores.filter(s=>s.phase==='warn'||s.phase==='active').length>=ROOM07_SPORE.maxZones)return false;
 run.room7SporeUid=(run.room7SporeUid||0)+1;
 run.room7Spores.push({id:run.room7SporeUid,x:enemy.x,y:enemy.y,phase:'warn',ticksLeft:ROOM07_SPORE.warnTicks,activeTick:0,nextTick:45,remaining:ROOM07_SPORE.warnTicks/60});
 return true;
}
function updateRoom07Spores(run){
 if(![6,8].includes(run.room)||!run.room7Spores?.length)return;
 let hitThisTick=false;
 for(const s of run.room7Spores){
  if(s.phase==='warn'){
   s.ticksLeft--;
   if(s.ticksLeft<=0){s.phase='active';s.ticksLeft=ROOM07_SPORE.activeTicks;s.activeTick=0;}
  }else if(s.phase==='active'){
   s.activeTick++;s.ticksLeft--;
   if(ROOM07_SPORE.damageTicks.includes(s.activeTick)&&dist(run.hero,s)<=ROOM07_SPORE.radius)hitThisTick=true;
   if(s.ticksLeft<=0){s.phase='fade';s.ticksLeft=ROOM07_SPORE.fadeTicks;}
  }else if(s.phase==='fade'){s.ticksLeft--;}
  s.remaining=Math.max(0,s.ticksLeft/60);
  s.nextTick=s.phase==='active'?Math.max(0,(45-(s.activeTick%45))/60):null;
 }
 // Multiple overlapping zones still trigger at most one raw-4 attack per simulation tick.
 if(hitThisTick)hurtHero(run,ROOM07_SPORE.damage,'room07Spore');
 run.room7Spores=run.room7Spores.filter(s=>s.ticksLeft>0);
}
// ROOM07 REV4 / R07-07: a derived, non-persistent movement modifier.
// Phase and location are the source of truth; h.speed remains the upgraded/base speed.
const ROOM07_SLOW_MULTIPLIER=0.8;
function room07ActiveSporeZones(run,upcomingActivation=false){
 if(![6,8].includes(run.room)||!Array.isArray(run.room7Spores))return [];
 return run.room7Spores.filter(s=>s.phase==='active'||(upcomingActivation&&s.phase==='warn'&&s.ticksLeft===1));
}
function room07IsSlowed(run,pos=run.hero){
 return room07ActiveSporeZones(run).some(s=>Math.hypot(pos.x-s.x,pos.y-s.y)<=ROOM07_SPORE.radius);
}
// Integrate a movement ray across the UNION of circular slow regions, so entering
// and exiting are immediate within the same fixed tick (including overlapping circles).
// This changes movement only: spore damage ticks, iframes, skills, AI and RNG are untouched.
function room07MovementLength(run,ux,uy,inputSpeed,dt){
 const baseTravel=inputSpeed*dt;
 if(![6,8].includes(run.room)||baseTravel<=0)return baseTravel;
 const zones=room07ActiveSporeZones(run,true);
 if(!zones.length)return baseTravel;
 const intervals=[],h=run.hero,r2=ROOM07_SPORE.radius**2;
 for(const zone of zones){
  const cx=zone.x-h.x,cy=zone.y-h.y,projection=cx*ux+cy*uy;
  const perp2=cx*cx+cy*cy-projection*projection;
  if(perp2>r2)continue;
  const half=Math.sqrt(Math.max(0,r2-perp2));
  const start=Math.max(0,projection-half),end=Math.min(baseTravel,projection+half);
  if(end>start)intervals.push([start,end]);
 }
 if(!intervals.length)return baseTravel;
 intervals.sort((a,b)=>a[0]-b[0]);
 const merged=[];
 for(const interval of intervals){
  const last=merged[merged.length-1];
  if(last&&interval[0]<=last[1])last[1]=Math.max(last[1],interval[1]);
  else merged.push([...interval]);
 }
 let remaining=dt,position=0;
 for(const [start,end] of merged){
  const outsideTime=(start-position)/inputSpeed;
  if(remaining<=outsideTime)return Math.min(baseTravel,position+remaining*inputSpeed);
  remaining-=outsideTime;position=start;
  const insideSpeed=inputSpeed*ROOM07_SLOW_MULTIPLIER;
  const insideTime=(end-start)/insideSpeed;
  if(remaining<=insideTime)return Math.min(baseTravel,position+remaining*insideSpeed);
  remaining-=insideTime;position=end;
 }
 return Math.min(baseTravel,position+remaining*inputSpeed);
}
function targetEnemies(run){return run.enemies.filter(e=>!e.dead&&e.hp>0)}
function swordRadius(run){return 78*(run.cards.includes('C02')?1.25:1)}
function swordDamage(run,upgradeMultiplier=1.4){return 18*(run.cards.includes('C01')?upgradeMultiplier:1)*(run.cards.includes('C13')?1.05:1)}
// REV2: a true forward-facing 100-degree sector. Damage and telegraph use the SAME geometry.
const ENCHANTED_SLASH_WARNING=.18;
const SWORD_ARC_RAD=100*Math.PI/180;
const SWORD_HALF_ARC=SWORD_ARC_RAD/2;
function swordInFront(hero,enemy,reach,angle=hero.facing,halfArc=SWORD_HALF_ARC){
 const dx=enemy.x-hero.x,dy=enemy.y-hero.y;
 const separation=Math.hypot(dx,dy);
 if(separation>reach+(enemy.radius||0)+1e-8)return false;
 if(separation<1e-8)return true;
 const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));
 // A target whose centre is exactly at +/-50 degrees is included.
 return Math.abs(delta)<=halfArc+1e-9;
}
function swordAttack(run,scale=1){
 const living=targetEnemies(run).sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id);
 const target=living[0];if(target)run.hero.facing=Math.atan2(target.y-run.hero.y,target.x-run.hero.x);
 if(!target)return 0;
 const aim=run.hero.facing;
 if(scale===1&&living.some(e=>swordInFront(run.hero,e,swordRadius(run),aim))&&countFinisherCast(run,'C25',FINISHER_STACK_LIMITS.storm)){
  for(let i=0;i<5;i++)run.pendingStrikes.push({type:'finisherStrike',kind:'storm',releaseAt:run.playtime+i*.18,angle:aim,index:i});
  return 1;
 }
 const hits=living.filter(e=>swordInFront(run.hero,e,swordRadius(run),aim)).slice(0,CONFIG.weapons.sword.targets);
 for(const e of hits)hurtEnemy(run,e,swordHitValue(run,e,scale),'sword');
 if(hits.length){
  run.hero.attackAnim=.5;run.hero.attackFacing=aim;
  run.effects.push({x:run.hero.x,y:run.hero.y,t:.3,type:'arc',radius:swordRadius(run),angle:aim,arc:SWORD_ARC_RAD});run.effects.push({x:run.hero.x+Math.cos(aim)*36,y:run.hero.y+Math.sin(aim)*36,t:.5,life:.5,type:'vfx',name:'hero_sword_front',angle:aim});
  if(scale===1&&run.cards.includes('C03'))run.pendingStrikes.push({in:.25,type:'double'});
   if(scale===1&&run.cards.includes('C17')){const state=cardState(run);state.galeAttacks++;
    if(state.galeAttacks%3===0){for(const fx of run.effects.slice(-2))if(fx.type==='arc'||fx.name==='hero_sword_front')fx.c17MotionOwned=true;spawnBladeGale(run,aim);}}

 }
 return hits.length;
}
// Preserve the latest target coordinates before dead enemies leave the combat array.
function updateC19VisualAnchors(run){
 for(const fx of run.effects){if(fx.type!=='c19ChargeBurst')continue;
  const e=run.enemies.find(e=>e.id===fx.unitId);if(e){fx.x=e.x;fx.y=e.y;}
 }
}
const LIGHTNING_MARK_DURATION=5;
function consumeLightningMark(run,enemy){
 if(!run.cards.includes('C19')||!(enemy.cardChargeUntil>run.playtime))return false;
 enemy.cardChargeUntil=0;
 run.effects.push({x:enemy.x,y:enemy.y,t:.30,life:.30,type:'c19ChargeBurst',unitId:enemy.id,unitType:enemy.type});
 return true;
}
function lightningAttack(run){let living=targetEnemies(run);if(!living.length)return 0;living.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero));let victim=living[0];if(dist(victim,run.hero)>260)return 0;run.hero.facing=Math.atan2(victim.y-run.hero.y,victim.x-run.hero.x);run.hero.attackAnim=.5;run.hero.attackFacing=run.hero.facing;let count=0;let hit=new Set();let prev={x:run.hero.x,y:run.hero.y};let finalChainDamage=0;let damage=14*(run.cards.includes('C05')?1.35:1)*(run.cards.includes('C14')?1.10:1),chains=2+(run.cards.includes('C06')?2:0);
 const thunder=countFinisherCast(run,'C26',FINISHER_STACK_LIMITS.thunder);
 if(thunder){
  run.hero.offhandSwing={at:run.playtime,direction:rev2FacingIndex(run.hero.attackFacing),finisher:true};
  run.pendingStrikes.push({type:'finisherStrike',kind:'thunder',releaseAt:run.playtime+.16,targetId:victim.id,x:victim.x,y:victim.y,damage:damage*2.7});
 }
 for(let i=0;i<=chains;i++){if(!victim)break;let p={x:victim.x,y:victim.y};const boltDamage=damage*Math.pow(.7,i);finalChainDamage=boltDamage;
  const charged=consumeLightningMark(run,victim);
  
  hurtEnemy(run,victim,boltDamage*(charged?1.2:1),'lightning');
  if(run.cards.includes('C19')&&!victim.dead){victim.cardChargeUntil=run.playtime+LIGHTNING_MARK_DURATION;victim.cardChargeVisualAt=run.playtime+(charged?.22:0);}
  hit.add(victim.id);run.effects.push({x:p.x,y:p.y,x0:prev.x,y0:prev.y,t:.3,type:'bolt'});run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'vfx',name:'hero_lightning'});count++;prev=p;
 let next=targetEnemies(run).filter(e=>!hit.has(e.id)&&dist(e,p)<=115*(run.cards.includes('C14')?1.15:1)).sort((a,b)=>dist(a,p)-dist(b,p)||a.id-b.id);victim=next[0];}
  if(count&&run.cards.includes('C20')){
   const extra=targetEnemies(run).filter(e=>!hit.has(e.id)&&Math.hypot(e.x-prev.x,e.y-prev.y)<=CARD_DEV_TUNING.splitRadius)
     .sort((a,b)=>Math.hypot(a.x-prev.x,a.y-prev.y)-Math.hypot(b.x-prev.x,b.y-prev.y)||a.id-b.id)[0];
   if(extra){const charged=consumeLightningMark(run,extra);
    
    hurtEnemy(run,extra,finalChainDamage*0.5*(charged?1.2:1),'splitLightning');
  if(run.cards.includes('C19')&&!extra.dead){extra.cardChargeUntil=run.playtime+LIGHTNING_MARK_DURATION;extra.cardChargeVisualAt=run.playtime+(charged?.22:0);}
    run.effects.push({x:extra.x,y:extra.y,x0:prev.x,y0:prev.y,t:.36,life:.36,type:'c20Split'});count++;}
  }
  return count;}
function flameAttack(run){const special=finisherReady(run,'C27',FINISHER_STACK_LIMITS.fire);const edge=Math.cos(Math.PI/4*(special?1.3:1));const living=targetEnemies(run);if(!living.length)return 0;let best={score:-1,angle:0};for(const e of living){const a=Math.atan2(e.y-run.hero.y,e.x-run.hero.x);let targets=living.filter(x=>dist(run.hero,x)<=110+x.radius&&Math.cos(Math.atan2(x.y-run.hero.y,x.x-run.hero.x)-a)>=edge);let score=targets.length+(targets.some(x=>x.type==='BOSS_WATCHER')?.2:0);if(score>best.score){best={score,angle:a}}}
 if(best.score<=0)return 0;
 countFinisherCast(run,'C27',FINISHER_STACK_LIMITS.fire);
 const rage=rageActive(run);
 if(special){
  const direction=rev2FacingIndex(best.angle);
  run.hero.offhandSwing={at:run.playtime-RANGED_SWING.windup,direction,finisher:true};
  finisherFx(run,'fire',{...rangedSwingOrigin(run.hero,direction),angle:best.angle,radius:110});
 }
 run.hero.facing=best.angle;run.hero.attackAnim=.5;run.hero.attackFacing=run.hero.facing;let count=0;for(const e of living){const a=Math.atan2(e.y-run.hero.y,e.x-run.hero.x);if(dist(run.hero,e)>110+e.radius||Math.cos(a-best.angle)<edge)continue;hurtEnemy(run,e,rage?(special?96:80):28*(run.cards.includes('C08')?1.5:1)*(special?1.7:1),rage?'rageFlame':'flame');if(!e.dead){e.dotRemaining=run.cards.includes('C09')?5:3;e.dotTick=0}count++;}if(run.cards.includes('C21'))addFireWall(run,best.angle);if(!special)run.effects.push({x:run.hero.x,y:run.hero.y,t:.45,type:'flameWave',angle:best.angle});run.effects.push({x:run.hero.x+Math.cos(best.angle)*50,y:run.hero.y+Math.sin(best.angle)*50,t:.5,life:.5,type:'vfx',name:'hero_flame',angle:best.angle});return count;}
function weaponCooldownDuration(run,type){
 const basic=type==='sword';
 const base=(basic?conversionDevSpec(run)?.cooldown:null)??CONFIG.weapons[type].cooldown;
 return AutoRogueRules.cooldown(base,activeLevels(run),run.collectionBonuses?.cooldown||0,basic)*(type==='sword'&&run.cards.includes('C13')?.92:1);
}
const CONVERSION_DEV_FAMILIES=[
 {name:'원거리',icon:'➶',reach:170,damage:1.215,cooldown:1.5,color:'#9ef3d7'},
 {name:'원거리 마법',icon:'✦',reach:165,damage:.9,color:'#be9bff'},
 {name:'근거리 마법',icon:'◎',reach:75,damage:1.045,color:'#73e9ed'},
 {name:'하이브리드',icon:'⚔',damage:1,color:'#ffcb83'}
];
const RANGED_MAGIC_SKILLS=[
 {skillName:'에너지볼',effect:'에너지볼을 포물선으로 던져 착탄 지점 반경 34에 피해를 줍니다.',impactRadius:34,color:'#be9bff'},
 {skillName:'비전 폭발',effect:'범위 피해를 받은 적에게 푸른 비전 폭발이 터집니다. 반경 34 · 일반 대비 피해 +5%.',impactRadius:34,color:'#71ddff'},
 {skillName:'별빛 낙하',effect:'별빛이 착탄하면 범위 피해를 받은 적에게 금빛 섬광이 터집니다. 반경 49 · 일반 대비 피해 +10%.',impactRadius:49,color:'#ffd387'}
];
const CONVERSION_DEV_GRADES=Object.fromEntries(CONVERSION_DEV_FAMILIES.flatMap((family,index)=>
 ['일반','희귀','전설'].map((grade,i)=>[index+':'+i,{...family,...(index===1?RANGED_MAGIC_SKILLS[i]:null),index,grade:i,label:index===1?RANGED_MAGIC_SKILLS[i].skillName:family.name+' · '+grade,damage:family.damage*(index===0?[1,1.15,1.25]:index===2?[1,1.10,1.25]:[1,1.05,1.1])[i]}])));
function conversionDevSpec(run){
 return Object.hasOwn(CONVERSION_DEV_GRADES,run.collectionConversion)?CONVERSION_DEV_GRADES[run.collectionConversion]:null;
}
const RANGED_SWING = {windup:.12, duration:.24, width:80, height:64, hands:[[29, 35], [24, 35], [19, 35], [19, 35], [24, 32], [55, 35], [54, 36], [48, 36]]};
function rangedReach(run,spec){
 return spec.reach*(run.cards.includes('C02')?1.25:1);
}
function rangedTarget(run,spec,preferredId){
 const living=targetEnemies(run).filter(e=>dist(e,run.hero)<=rangedReach(run,spec));
 return living.find(e=>e.id===preferredId)??living.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];
}
const RANGED_BOLT_SPEED=540;
const RANGED_SPREAD=Math.PI/12;
function advanceRangedBolt(run,bolt,dt){
 const travel=Math.min(bolt.remaining,RANGED_BOLT_SPEED*dt);
 let first=null, firstDistance=Infinity;
 for(const enemy of targetEnemies(run)){
  const dx=enemy.x-bolt.x,dy=enemy.y-bolt.y;
  const along=dx*bolt.vx+dy*bolt.vy;
  const across=dx*bolt.vy-dy*bolt.vx;
  const radius=enemy.radius||8;
  if(Math.abs(across)>radius)continue;
  const half=Math.sqrt(radius*radius-across*across);
  const entry=Math.max(0,along-half);
  if(along+half<0||entry>travel)continue;
  if(entry<firstDistance||(entry===firstDistance&&enemy.id<first.id)){
   first=enemy;firstDistance=entry;
  }
 }
 if(first){
  hurtEnemy(run,first,rangedHitValue(run,first,bolt.damage),'collectionArrowHit');
  return false;
 }
 bolt.x+=bolt.vx*travel;bolt.y+=bolt.vy*travel;bolt.remaining-=travel;
 return bolt.remaining>1e-8;
}
function rangedSwingOrigin(hero,direction){
 const [handX,handY]=RANGED_SWING.hands[direction]??RANGED_SWING.hands[0];
 return {
  x:hero.x+handX-RANGED_SWING.width/2,
  y:hero.y+handY-RANGED_SWING.height*SPRITE_MANIFEST.sheets.hero_run.origin[1]
 };
}
const RANGED_MAGIC_IMPACT_DELAY=.35;
const MAGIC_CENTER_BONUS=.30;
const MELEE_SHIELD_POINTS=8, MELEE_SHIELD_DURATION=2;
const MELEE_MAGIC_SLAM_DELAY=.12, MELEE_MAGIC_WAVE_DURATION=.38;
const MAGIC_CLUSTER_MIN_HITS=3, MAGIC_CLUSTER_RADIUS=1.5, MAGIC_CLUSTER_DAMAGE=.60;
const ENERGY_BALL_FLIGHT=RANGED_MAGIC_IMPACT_DELAY-RANGED_SWING.windup;
function launchRangedArrow(run,p,spec){
 const main=p.kind==='primary';
 const target=main?targetEnemies(run).find(e=>e.id===p.targetId):rangedTarget(run,spec,p.targetId);
 const {x,y}=rangedSwingOrigin(run.hero,p.direction);
 if(target&&spec.grade===2){
  const aim=Math.atan2(target.y-y,target.x-x);
  const offsets=main?[0,-RANGED_SPREAD,RANGED_SPREAD]:[0];
  for(const offset of offsets){
   run.pendingStrikes.push({type:'collectionBolt',kind:p.kind,wing:offset!==0,x,y,
    vx:Math.cos(aim+offset),vy:Math.sin(aim+offset),
    remaining:rangedReach(run,spec)+Math.hypot(x-run.hero.x,y-run.hero.y),
    damage:p.damage*(offset===0?1:.4)});
  }
 }else if(target){
  run.pendingStrikes.push({type:'collectionArrow',kind:p.kind,x,y,
   targetId:target.id,damage:p.damage,in:Math.max(.06,dist(target,{x,y})/RANGED_BOLT_SPEED)});
 }
 if(!main||!target)return;
 if(run.cards.includes('C03')){
  run.pendingStrikes.push({...p,kind:'double',damage:p.damage*.6,releaseAt:run.playtime+.25});
 }
 if(run.cards.includes('C17')){
  const state=cardState(run);
  state.galeAttacks++;
  if(state.galeAttacks%3===0){
   run.pendingStrikes.push({...p,kind:'burst',damage:p.damage*.6,releaseAt:run.playtime+.08});
  }
 }
}
function isOperationalEliteOrBoss(enemy){
 return isEliteBossCardTarget(enemy)||['RIFT_BREAKER_R8','RIFT_RUSHER_R11','RIFT_ARCANIST_R11','RIFT_BULWARK_R11',ROOM12_BOSS].includes(enemy.type);
}
function rangedHitValue(run,enemy,damage){
 return damage*(run.cards.includes('C18')&&isOperationalEliteOrBoss(enemy)?1.2:1);
}
function basicAttack(run){
 const spec=conversionDevSpec(run);
 if(!spec)return swordAttack(run);
 const living=targetEnemies(run);
 const baseReach=spec.index===3?swordRadius(run):spec.reach+(spec.index===2&&spec.grade===2?17:0);
 const reach=baseReach*(spec.index===2&&run.cards.includes('C02')?1.15:1);
 const {x,y}=run.hero;
 const target=spec.index===0?rangedTarget(run,spec):living.filter(enemy=>dist(enemy,run.hero)<=reach+(spec.index===3?(enemy.radius||0)+1e-8:0))
  .sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];
 if(!target)return 0;
 const aim=Math.atan2(target.y-y,target.x-x);
 run.hero.facing=aim;
 run.hero.attackFacing=aim;
 const damage=swordDamage(run,spec.index===0?1.2:1.4)*spec.damage;
 const direction=rev2FacingIndex(aim);
 if(spec.index!==3&&countFinisherCast(run,'C25',FINISHER_STACK_LIMITS[BASIC_FINISHER_KINDS[spec.index]])){
  run.hero.attackFacing=aim;
  const kind=['pierce','meteor','earth'][spec.index];
  if(spec.index<2)run.hero.offhandSwing={at:run.playtime,direction};
  else run.hero.meleeMagicSlam={at:run.playtime,direction,sword:true};
  const radius=spec.index===1?spec.impactRadius*(run.cards.includes('C02')?1.25:1)*1.6:reach*1.5;
  if(kind==='meteor')finisherFx(run,'meteorFall',{x:target.x,y:target.y,radius});
  run.pendingStrikes.push({type:'finisherStrike',kind,releaseAt:run.playtime+(kind==='meteor'?.42:RANGED_SWING.windup),
   x:target.x,y:target.y,targetId:target.id,direction,angle:aim,damage,radius,reach});
  return 1;
 }
 if(spec.index===0||spec.index===1)run.hero.offhandSwing={at:run.playtime,direction};
 if(spec.index===0){
  run.pendingStrikes.push({type:'collectionWindup',kind:'primary',direction,targetId:target.id,damage,
   releaseAt:run.playtime+RANGED_SWING.windup});
 }else if(spec.index===1){
  const radius=spec.impactRadius*(run.cards.includes('C02')?1.25:1);
  const strike={type:'collectionBurst',in:RANGED_MAGIC_IMPACT_DELAY,x:target.x,y:target.y,radius,damage,targetId:target.id};
  if(spec.grade===0)strike.energyBall={direction,launchAt:run.playtime+RANGED_SWING.windup,impactAt:run.playtime+strike.in};
  run.pendingStrikes.push(strike);
 }else if(spec.index===2){
  run.hero.meleeMagicSlam={at:run.playtime,direction};
  run.pendingStrikes.push({type:'collectionSlam',in:MELEE_MAGIC_SLAM_DELAY,radius:reach,damage});
 }else{
  run.hero.attackAnim=.5;
  const empowered=run.cards.includes('C17')&&++cardState(run).galeAttacks%3===0;
  run.pendingStrikes.push({type:'collectionEnchantedWindup',in:ENCHANTED_SLASH_WARNING,radius:reach,angle:aim,damage,
   halfArc:empowered?75*Math.PI/180:SWORD_HALF_ARC,targets:empowered?5:CONFIG.weapons.sword.targets});
 }
 return 1;
}
function resolveFinisherStrike(run,p){
 const hero=run.hero;
 if(hero.hp<=0)return;
 const {kind}=p;
 const living=targetEnemies(run);
 if(kind==='storm'){
  hero.attackFacing=p.angle;
  const radius=swordRadius(run);
  for(const e of living.filter(e=>swordInFront(hero,e,radius,p.angle,55*Math.PI/180))
   .sort((a,b)=>dist(a,hero)-dist(b,hero)||a.id-b.id).slice(0,CONFIG.weapons.sword.targets)){
   hurtEnemy(run,e,swordHitValue(run,e,.77),'sword');
  }
  finisherFx(run,kind,{x:hero.x,y:hero.y,angle:p.angle,radius,index:p.index});
 }else if(kind==='pierce'){
  const origin=rangedSwingOrigin(hero,p.direction);
  const destination=living.find(e=>e.id===p.targetId)??p;
  const angle=Math.atan2(destination.y-origin.y,destination.x-origin.x);
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const length=p.reach+dist(origin,hero);
  const hits=living.map(e=>{
   const x=e.x-origin.x,y=e.y-origin.y;
   const offset=Math.abs(x*dy-y*dx);
   const reach=e.radius+3;
   const projection=x*dx+y*dy;
   const half=Math.sqrt(Math.max(0,reach*reach-offset*offset));
   return {e,offset,reach,first:projection-half,last:projection+half};
  }).filter(hit=>hit.offset<=hit.reach&&hit.last>=0&&hit.first<=length)
   .sort((a,b)=>a.first-b.first||a.e.id-b.e.id).slice(0,4);
  finisherFx(run,kind,{...origin,angle,radius:length,hits:hits.map(({e})=>({x:e.x,y:e.y}))});
  hits.forEach(({e},i)=>hurtEnemy(run,e,rangedHitValue(run,e,p.damage),'collectionArrowHit',false,i===0?6.16:2.8));
 }else if(kind==='meteor'||kind==='earth'){
  const origin=kind==='meteor'?p:hero;
  for(const e of living){
   const distance=dist(e,origin);
   if(distance>p.radius)continue;
   const multiplier=kind==='earth'?3.8:distance<=p.radius*.45?6.38:3.19;
   hurtEnemy(run,e,rangedHitValue(run,e,p.damage),'collectionHit',false,multiplier);
   if(kind==='earth'&&!e.dead&&!isOperationalEliteOrBoss(e)){
    const angle=Math.atan2(e.y-hero.y,e.x-hero.x);
    const x=clamp(e.x+Math.cos(angle)*28,e.radius,960-e.radius);
    const y=clamp(e.y+Math.sin(angle)*28,e.radius,960-e.radius);
    if(!pointBlocked(run,{x,y},e.radius)){e.x=x;e.y=y;}
   }
  }
  const contact=kind==='earth'?{x:[1,-1,-1,-1,-1,1,1,1][p.direction]*27,y:3}:null;
  finisherFx(run,kind,{x:origin.x,y:origin.y,radius:p.radius,contact});
 }else if(kind==='thunder'){
  const target=living.find(e=>e.id===p.targetId);
  finisherFx(run,kind,{x:target?.x??p.x,y:target?.y??p.y});
  if(target)hurtEnemy(run,target,p.damage,'lightningFinisher');
 }
}
function fillFinisherShape(ctx,points,color){
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.closePath();
 ctx.fillStyle=color;
 ctx.fill();
}
function drawFinisherFire(ctx,r,age,low){
 const advance=Math.min(1,age*4.2);
 const spread=Math.PI*.325;
 const tongues=low?7:11;
 ctx.save();
 ctx.globalAlpha*=Math.min(1,.35+age*11)*(1-.65*age);
 for(let i=0;i<tongues;i++){
  const interval=i/(tongues-1)*2-1;
  const flicker=Math.sin(i*5.2+age*23);
  const a=interval*spread;
  const end=r*(.81+.14*Math.cos(i*8.754+age*8))*advance;
  const start=end*Math.max(0,(age-.22)*.8);
  const width=(12+9*(1-Math.abs(interval)))*(1-.40*age);
  ctx.save();
  ctx.rotate(a);
  for(const [scale,length,color] of [[1,1,'#832720'],[.83,.97,'#f44816'],[.54,.91,'#ff9b22'],[.25,.75,'#fff3ae']]){
   const tip=end*length,w=width*scale,bend=flicker*w*.6;
   ctx.beginPath();ctx.moveTo(start,0);
   ctx.bezierCurveTo(tip*.36,-w*.38,tip*.52,-w*1.68,tip*.71,-w*.76+bend);
   ctx.quadraticCurveTo(tip*.85,-w*.33+bend,tip,bend-w*.64);
   ctx.bezierCurveTo(tip*.89,w*.12+bend,tip*.83,w*1.1,tip*.61,w*.78);
   ctx.quadraticCurveTo(tip*.46,w*.54,start,0);
   ctx.fillStyle=color;ctx.fill();
  }
  ctx.restore();
 }
 for(let i=0;i<(low?16:42);i++){
  const a=Math.sin(i*15.6)*spread;
  const d=r*(.27+.68*(i%13)/12)*Math.min(1,age*2.8);
  const x=Math.cos(a)*d,y=Math.sin(a)*d;
  ctx.fillStyle=i%3?'#ff7626':'#fff0a1';
  ctx.fillRect(x,y,i%4+2,i%2+2);
 }
 ctx.restore();
}
function drawFinisherEarth(ctx,r,age,contact,low){
 const [x,y]=[contact?.x??0,contact?.y??0];
 const rupture=Math.min(1,.12+age*4.8);
 const density=low?8:14;
 for(let i=0;i<density;i++){
  const angle=i*Math.PI*2/density+.12*Math.sin(i*7);
  const distance=r*(.56+.37*(i%5)/4)*rupture;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const endX=dx*distance,endY=dy*distance;
  const midX=x+(endX-x)*.54-dy*7,midY=y+(endY-y)*.54+dx*7;
  const crack=[[x,y],[midX-dx*9,midY-dy*9],[midX,midY],[endX,endY],
   [midX+dy*3,midY-dx*3],[x+dy*2,y-dx*2]];
  fillFinisherShape(ctx,crack,'#291d19');
  ctx.strokeStyle=age<.38?'#ffad52':'#bd6b39';
  ctx.lineWidth=age<.22?2:1;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo((x+midX)*.5+dy*4,(y+midY)*.5-dx*4);
  ctx.lineTo(midX,midY);ctx.lineTo((midX+endX)*.5-dy*4,(midY+endY)*.5+dx*4);ctx.lineTo(endX,endY);
  ctx.moveTo(midX,midY);ctx.lineTo(midX+dx*distance*.21-dy*12,midY+dy*distance*.21+dx*12);
  ctx.stroke();
 }
 for(let i=0;i<density;i++){
  const phase=clamp((age-.07-(i%4)*.028)*1.45,0,1);
  if(phase===0)continue;
  const angle=i*Math.PI*2/density+.23;
  const d=r*(.33+.35*(i%7)/6)+phase*12;
  const bx=Math.cos(angle)*d,by=Math.sin(angle)*d;
  const height=(17+i%5*7)*Math.sin(phase*Math.PI);
  const width=7+i%4*2,w=width;
  const pale=i%2?'#ab8c69':'#95816e';
  ctx.save();
  ctx.translate(bx,by);
  ctx.globalAlpha*=1-phase*.7;
  for(let j=0;j<(low?2:4);j++){
   const spread=(phase*20+4)*(j-1.5)/1.5;
   const size=4+(j%3)*3+phase*6;
   fillFinisherShape(ctx,[[spread-size,1],[spread-size*.7,-size*.62],[spread+size*.15,-size],
                         [spread+size,-size*.45],[spread+size*.9,2],[spread,4]],j%2?'#ae8761':'#80654e');
  }
  fillFinisherShape(ctx,[[-w,0],[-w*.65,-height*.7],[w*.2,-height],[w,-height*.53],[w*.6,2]],'#302a29');
  fillFinisherShape(ctx,[[-w,0],[-w*.65,-height*.7],[w*.2,-height],[-w*.03,-height*.26]],pale);
  fillFinisherShape(ctx,[[w*.2,-height],[w,-height*.53],[w*.6,2],[-w*.03,-height*.26]],'#554741');
  ctx.restore();
 }
 const flash=1-Math.min(1,age*5);
 if(flash>0){
  ctx.save();ctx.globalAlpha*=flash;
  for(let i=0;i<8;i++){
   ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/4);
   fillFinisherShape(ctx,[[0,-4],[13+17*age,0],[0,4]],i%2?'#ffd277':'#fff0c7');
   ctx.restore();
  }
  ctx.restore();
 }
}

function drawFinisherStorm(ctx,r,age,index,low){
 const final=index===4;
 const spread=55*Math.PI/180;
 const direction=index%2?-1:1;
 const edge=Math.min(1,.28+age*3.9);
 const stretch=r*(.85+.15*edge);
 const amplitude=final?20:13;
 const ribbons=low?2:3;
 for(let trail=ribbons-1;trail>=0;trail--){
  const sweep=Math.max(.12,edge-trail*.15);
  const radius=stretch*(1-trail*.135);
  const begin=-spread;
  const end=begin+2*spread*sweep;
  for(const [scale,color] of [[1,'#1c5b88'],[.74,'#49dbff'],[.34,'#efffff']]){
   const sides=[[],[]];
   for(let i=0;i<=24;i++){
    const t=i/24,a=(begin+(end-begin)*t)*direction;
    const taper=Math.sin(Math.PI*t)**.8;
    const width=amplitude*(.4+.6*t)*taper*scale/(1+trail*.4);
    const center=radius*(.88+.12*t);
    sides[0].push([Math.cos(a)*(center+width*.26),Math.sin(a)*(center+width*.26)]);
    sides[1].push([Math.cos(a)*(center-width),Math.sin(a)*(center-width)]);
   }
   ctx.save();ctx.globalAlpha*=trail?(.52/trail):1;
   fillFinisherShape(ctx,sides[0].concat(sides[1].reverse()),color);
   ctx.restore();
  }
 }
 for(let i=0;i<(low?6:16);i++){
  const a=(i%11/10*2-1)*spread;
  const distance=stretch*(.84+.12*(i%4))+age*14;
  ctx.fillStyle=i%3?'#69daf2':'#efffff';
  ctx.fillRect(Math.cos(a)*distance,Math.sin(a)*distance,i%3+1,i%2+1);
 }
}
function drawFinisherPierce(ctx,fx,r,age,low){
 const pulse=Math.max(0,1-age*3.2);
 ctx.rotate(fx.angle);
 for(const [width,color] of [[10,'#9d411d'],[5,'#ffac2b'],[2,'#fff7cc']]){
  const w=width*(.22+.78*pulse);
  fillFinisherShape(ctx,[[0,0],[r*.12,-w],[r*.72,-w*.55],[r,0],[r*.72,w*.55],[r*.12,w]],color);
 }
 ctx.rotate(-fx.angle);
 fx.hits.forEach((hit,i)=>{
  const size=(i?19:34)*(1+age*.38);
  const spokes=low?6:i?8:12;
  ctx.save();ctx.translate(hit.x-fx.x,hit.y-fx.y);
  ctx.rotate(fx.angle);
  ctx.globalAlpha*=Math.max(0,1-age*1.7);
  for(let j=0;j<spokes;j++){
   const a=j*Math.PI*2/spokes;
   const length=size*(j%3===0?1:.62)*(1+.16*Math.sin(j*2.4));
   const x=Math.cos(a),y=Math.sin(a);
   const w=j%2?1.2:2.6;
   fillFinisherShape(ctx,[[-y*w,x*w],[x*length,y*length],[y*w,-x*w],[-x*4,-y*4]],'#e58420');
   fillFinisherShape(ctx,[[-y*w*.46,x*w*.46],[x*length*.82,y*length*.82],[y*w*.46,-x*w*.46],[0,0]],'#fff2a4');
  }
  ctx.fillStyle='#fffce7';
  ctx.fillRect(-3,-3,6,6);
  ctx.restore();
 });
}

function drawMeteorDescent(ctx,r,age,low){
 ctx.save();
 ctx.globalAlpha=.85;
 for(const [radius,color,width] of [[r,'#d77a48',1.5],[r*.45,'#ffbf7a',1]]){
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 const lift=(1-age)**1.35;
 ctx.translate(92*lift,-185*lift);
 ctx.rotate(-1.03);
 const tail=(low?63:92)*(1-.3*age);
 for(const [w,reach,color] of [[19,1,'#852820'],[13,.96,'#fc5021'],[7,.87,'#ffa431'],[3,.65,'#ffffa7']]){
  const length=tail*reach;
  fillFinisherShape(ctx,[[-9,-w*.42],[15,-w],[length*.62,-w*.65],[length,-w*.45],
   [length*.76,0],[length*.9,w*.36],[length*.49,w*.53],[9,w],[-10,w*.48]],color);
 }
 fillFinisherShape(ctx,[[-17,2],[-12,-10],[-2,-15],[11,-9],[17,0],[11,10],[-5,13]],'#fff1a0');
 fillFinisherShape(ctx,[[-14,1],[-8,-9],[0,-12],[9,-6],[13,1],[6,9],[-5,10]],'#713127');
 fillFinisherShape(ctx,[[-12,1],[-7,-8],[2,-10],[5,-1],[-4,6]],'#c5522a');
 const count=low?6:15;
 for(let i=0;i<count;i++){
  const x=12+(i%8)*9,y=Math.sin(i*4.9+age*11)*(9+i%4*4);
  ctx.fillStyle=i%3?'#ff5927':'#ffe89d';
  ctx.fillRect(x,y,i%3+2,2);
 }
 ctx.restore();
}
function drawMeteorImpact(ctx,r,age,low){
 const shock=r*(.22+.78*Math.min(1,age*2.3));
 ctx.save();
 ctx.scale(1,.71);
 for(const [radius,color,width] of [[shock,'#f5682d',5],[shock*.92,'#ffe292',2]]){
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 ctx.restore();
 const flare=Math.max(0,1-age*3.3);
 if(flare>0){
  ctx.save();ctx.globalAlpha*=flare;
  for(let i=0;i<9;i++){
   const x=(i-4)*4.8,b=(i-4)*r*.155;
   const tip=-r*(1.35-Math.abs(i-4)*.18)*(1+age);
   fillFinisherShape(ctx,[[x-8,4],[b-3,tip*.55],[b,tip],[b+4,tip*.49],[x+8,5]],'#ff7328');
   fillFinisherShape(ctx,[[x-3,5],[b,tip*.75],[x+3,5]],'#fff3bc');
  }
  ctx.restore();
 }
 for(let i=0;i<(low?9:20);i++){
  const a=i*2.39996,d=r*(.18+(i%7)*.085)*(1+age*.8);
  const x=Math.cos(a)*d,y=Math.sin(a)*d*.78-(8+i%7*4)*Math.sin(Math.PI*age);
  const w=3+i%5;
  fillFinisherShape(ctx,[[x-w,y],[x-w*.6,y-w],[x+w*.45,y-w*.65],[x+w,y+1],[x,y+w*.38]],'#673f34');
  fillFinisherShape(ctx,[[x-w,y],[x-w*.6,y-w],[x+w*.45,y-w*.65],[x,y-1]],i%2?'#f88b46':'#ffce77');
 }
}
function drawExecutionSeal(ctx,angle,age,low){
 const crack=Math.max(0,(age-.11)*1.35);
 const rings=low?6:9;
 ctx.save();ctx.translate(0,-14);
 for(let i=0;i<rings;i++){
  const a=i*Math.PI*2/rings;
  ctx.save();ctx.rotate(a+crack*.22*(i%2?1:-1));
  ctx.translate(0,-(21+i%3*2+crack*(22+i%4*4)));
  ctx.rotate(crack*(i%2?1:-1));
  const w=i%2?5:7;
  fillFinisherShape(ctx,[[-w,2],[-w-2,-1],[-w*.3,-4],[w,-3],[w+1,0],[w*.6,3]],'#632c8b');
  ctx.strokeStyle='#f5b8ff';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-1,-2);ctx.lineTo(2,1);ctx.lineTo(w,-1);
  ctx.moveTo(-2,0);ctx.lineTo(-1,4);ctx.lineTo(3,3);ctx.stroke();
  ctx.restore();
 }
 ctx.rotate(angle-.58);
 const width=13*Math.max(.08,1-age*2.2),length=57+age*30;
 for(const [scale,color] of [[1,'#6f279d'],[.55,'#dd75ff'],[.18,'#fff0ff']]){
  const w=width*scale;
  fillFinisherShape(ctx,[[-length,3],[-length*.45,w*.65],[length*.32,w],
                         [length,0],[length*.39,-w*.47],[-length*.48,-w*.25]],color);
 }
 ctx.restore();
}

function drawFinisherThunder(ctx,age,low){
 const flash=Math.max(0,1-age*2.35);
 ctx.save();
 ctx.globalAlpha*=flash;
 const bolt=[[35,-255],[11,-209],[29,-180],[-8,-140],[8,-112],[-21,-79],
             [-7,-52],[-16,-30],[0,0]];
 function arc(points,width,color){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 arc(bolt,27,'#222c91');arc(bolt,16,'#2f83ff');arc(bolt,9,'#89e5ff');arc(bolt,4,'#f2ffff');
 const forks=[
  [[11,-209],[-21,-191],[-39,-165],[-63,-155],[-78,-127]],
  [[29,-180],[62,-169],[50,-151],[82,-131]],
  [[-8,-140],[-43,-123],[-33,-102],[-63,-92],[-73,-65]],
  [[8,-112],[44,-101],[39,-86],[59,-68],[75,-64]],
  [[-7,-52],[25,-44],[43,-53],[65,-39]]
 ];
 for(const points of forks.slice(0,low?3:5)){
  arc(points,5,'#306afb');arc(points,1.7,'#bdeeff');
 }
 for(let i=0;i<(low?6:12);i++){
  const a=i*2.39,dx=Math.cos(a),dy=Math.sin(a);
  const reach=(31+i%5*9)*(1+age*.9);
  const b=reach*.57;
  arc([[0,0],[dx*b-dy*5,dy*b*.62+dx*4],[dx*reach,dy*reach*.62]],i%2?1:2,'#72bbff');
  fillFinisherShape(ctx,[[0,-4],[dx*reach*.63,dy*reach*.63],[3,2]],i%3?'#64cfff':'#e8fbff');
 }
 ctx.restore();
}
function drawRageAura(ctx,hero,time,low){
 ctx.save();
 ctx.translate(hero.x,hero.y);
 ctx.globalAlpha=.56;
 ctx.strokeStyle='#de3440';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(0,3,26,10,0,0,Math.PI*2);ctx.stroke();
 const columns=low?4:7;
 for(let i=0;i<columns;i++){
  const x=(i/(columns-1)*2-1)*24;
  const height=30+12*(i%3)+7*Math.sin(time*9+i*2);
  const drift=9*Math.sin(time*7+i*3.4);
  const width=3+i%3;
  ctx.beginPath();ctx.moveTo(x-width,3);
  ctx.bezierCurveTo(x+drift-width,-height*.35,x-drift-width,-height*.61,x+drift*.6,-height);
  ctx.bezierCurveTo(x-drift+width,-height*.62,x+drift+width,-height*.35,x+width,3);
  ctx.fillStyle=i%2?'#a51e3a':'#fb3e41';ctx.fill();
 }
 ctx.fillStyle='#ff9760';
 for(let i=0;i<(low?5:12);i++){
  const rise=(time*1.7+i*.37)%1;
  const x=Math.sin(i*5.2)*26+Math.sin(time*5+i)*5;
  ctx.fillRect(x,3-rise*(42+i%4*5),i%3?2:3,2);
 }
 ctx.restore();
}
function drawRageBurst(ctx,age,low){
 const wave=15+age*58;
 ctx.save();
 ctx.globalAlpha*=1-age;
 ctx.strokeStyle='#fb4342';ctx.lineWidth=4-age*2;
 ctx.beginPath();ctx.ellipse(0,3,wave,wave*.38,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ffac67';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.ellipse(0,3,wave*.94,wave*.36,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<(low?7:13);i++){
  const a=i*2.39996,dx=Math.cos(a),dy=Math.sin(a);
  const edge=wave*(.88+(i%5)*.065);
  fillFinisherShape(ctx,[[dx*6,dy*4+3],[dx*edge*.58+dy*3,dy*edge*.22-dx],
                       [dx*edge,dy*edge*.44],[dx*edge*.60-dy*2,dy*edge*.24+dx]],i%3?'#e73440':'#ffb975');
 }
 ctx.restore();
}

function drawFinishers(ctx,run){
 const low=run.settings.lowFx;
 if(rageActive(run))drawRageAura(ctx,run.hero,run.playtime,low);
 for(const fx of run.effects){
  if(fx.type!=='finisherFx'||fx.t<=0)continue;
  const {kind,x,y}=fx,age=clamp(1-fx.t/fx.life,0,1),r=fx.radius||65;
  ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.globalAlpha=1-age*.9;
  if(kind==='storm'){
   ctx.rotate(fx.angle);
   drawFinisherStorm(ctx,r,age,fx.index,low);
  }else if(kind==='pierce'){
   drawFinisherPierce(ctx,fx,r,age,low);
  }else if(kind==='meteorFall'){
   drawMeteorDescent(ctx,r,age,low);
  }else if(kind==='earth'){
   drawFinisherEarth(ctx,r,age,fx.contact,low);
  }else if(kind==='meteor'){
   drawMeteorImpact(ctx,r,age,low);
  }else if(kind==='execute'){
   drawExecutionSeal(ctx,fx.angle??0,age,low);
  }else if(kind==='thunder'){
   drawFinisherThunder(ctx,age,low);
  }else if(kind==='fire'){
   ctx.rotate(fx.angle);
   drawFinisherFire(ctx,r,age,low);
  }else if(kind==='rage'){
   drawRageBurst(ctx,age,low);
  }
  if(FINISHER_NAMES[kind]&&(kind!=='storm'||fx.index===0)){
   ctx.restore();ctx.save();ctx.globalAlpha=1-age;
   ctx.font='800 14px system-ui';ctx.textAlign='center';ctx.lineWidth=3;
   ctx.strokeStyle='#13101e';ctx.strokeText(FINISHER_NAMES[kind],x,y-25-age*10);
   ctx.fillStyle='#fff8db';ctx.fillText(FINISHER_NAMES[kind],x,y-25-age*10);
  }
  ctx.restore();
 }
}

function resolveCollectionStrike(run,p,spec){
 if(p.type==='collectionWindup'){
  launchRangedArrow(run,p.kind?p:{...p,kind:'primary'},spec);
 }else if(p.type==='collectionEnchantedWindup'&&spec.index===3){
  const {x,y}=run.hero;
  let executionUsed=false;
  run.hero.attackAnim=.25;
  run.hero.attackFacing=p.angle;
  const marks=run.cards.includes('C03');
  const halfArc=p.halfArc??SWORD_HALF_ARC;
  for(const enemy of targetEnemies(run).filter(e=>swordInFront(run.hero,e,p.radius,p.angle,halfArc))
    .sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id).slice(0,p.targets??CONFIG.weapons.sword.targets)){
   const triggered=marks&&enemy.enchantedMarkUntil>run.playtime;
   const damage=rangedHitValue(run,enemy,p.damage)*(triggered?1.10:1);
   const progress=run.finisherCounts??={};
   const execute=!executionUsed&&triggered&&run.cards.includes('C25')&&(progress.C25??0)>=FINISHER_STACK_LIMITS.execute-1;
   if(hurtEnemy(run,enemy,execute?rangedHitValue(run,enemy,p.damage)*2.8:damage,'collectionHit')){
    if(triggered&&run.cards.includes('C25'))progress.C25=execute?0:Math.min(FINISHER_STACK_LIMITS.execute-1,(progress.C25??0)+1);
    if(execute){executionUsed=true;finisherFx(run,'execute',{x:enemy.x,y:enemy.y,angle:p.angle});}
    if(marks)enemy.enchantedMarkUntil=triggered?0:run.playtime+4;
    run.effects.push({type:'collectionEnchantedHit',x:enemy.x,y:enemy.y-(enemy.radius||12)*.5,angle:p.angle,triggered,t:.26});
   }
  }
  run.effects.push({type:'collectionEnchantedSlash',x,y,radius:p.radius,angle:p.angle,halfArc,t:.26});
 }else if(p.type==='collectionSlam'){
  const {x,y}=run.hero;
  let hits=0;
  for(const enemy of targetEnemies(run)){
   const distance=dist(enemy,run.hero);
   if(distance>p.radius)continue;
   const focused=run.cards.includes('C03')&&distance<=40;
   const damage=rangedHitValue(run,enemy,p.damage)*(focused?1.25:1);
   if(!hurtEnemy(run,enemy,damage,'collectionHit',focused))continue;
   hits++;
   if(focused)run.effects.push({type:'collectionCenterFlash',x:enemy.x,y:enemy.y-(enemy.radius||14),t:.15});
  }
  if(hits>=3&&run.cards.includes('C17')){
   run.hero.meleeShield={points:MELEE_SHIELD_POINTS,until:run.playtime+MELEE_SHIELD_DURATION};
  }
  run.effects.push({type:'collectionMeleeWave',x,y,radius:p.radius,grade:spec.grade,t:MELEE_MAGIC_WAVE_DURATION});
 }else if(p.type==='collectionBurst'){
  const magic=spec.index===1;
  const showHitEffect=magic&&spec.grade>0;
  const center=magic&&run.cards.includes('C03');
  const cluster=magic&&run.cards.includes('C17');
  const enemies=targetEnemies(run);
  const primaryHits=[];
  const hit=(enemy,damage,focused=false)=>{
   const applied=hurtEnemy(run,enemy,magic?rangedHitValue(run,enemy,damage):damage,'collectionHit',focused);
   if(applied&&focused)run.effects.push({type:'collectionCenterFlash',x:enemy.x,y:enemy.y-(enemy.radius||14),t:.20});
   if(applied&&showHitEffect){
    run.effects.push({type:'collectionMagicImpact',x:enemy.x,y:enemy.y,radius:p.radius,t:.26});
   }
   return applied;
  };
  for(const enemy of enemies){
   const distance=dist(enemy,p);
   if(distance>p.radius)continue;
   const focused=center&&enemy.id===p.targetId;
   if(hit(enemy,p.damage*(focused?1+MAGIC_CENTER_BONUS:1),focused))primaryHits.push(enemy);
  }
  if(cluster&&primaryHits.length>=MAGIC_CLUSTER_MIN_HITS){
   const outerRadius=p.radius*MAGIC_CLUSTER_RADIUS;
   for(const enemy of enemies){
    const distance=dist(enemy,p);
    if(distance>p.radius&&distance<=outerRadius)hit(enemy,p.damage*MAGIC_CLUSTER_DAMAGE);
   }
   const fragments=primaryHits.slice(0,12).flatMap((enemy,i)=>[0,1,2].map(j=>{
    const angle=(i*2.4)+j*Math.PI*2/3;
    return {x:enemy.x,y:enemy.y,toX:p.x+Math.cos(angle)*outerRadius*.92,toY:p.y+Math.sin(angle)*outerRadius*.92};
   }));
   run.effects.push({type:'collectionMagicShockwave',fragments,t:.26});
  }
  if(!showHitEffect)run.effects.push({type:'collectionPulse',x:p.x,y:p.y,radius:p.radius,t:.26});
 }else if(p.type==='collectionArrow'&&spec.index!==3){
  const target=targetEnemies(run).find(enemy=>enemy.id===p.targetId);
  if(!target)return;
  const shock=spec.index===0&&spec.grade===1;
  const charged=shock&&consumeLightningMark(run,target);
  const damage=spec.index===0?rangedHitValue(run,target,p.damage):p.damage;
  const hit=hurtEnemy(run,target,damage*(charged?1.2:1),'collectionArrowHit');
  if(hit&&shock){
   if(!target.dead)target.rangedParalyzedUntil=run.playtime+RANGED_PARALYSIS_DURATION;
   run.effects.push({type:'collectionRareImpact',x:target.x,y:target.y,t:.18});
  }

 }
}
function drawShockArc(ctx,x,y,angle,scale=1,edge='#6945d1',core='#fff4a6'){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-28,4);ctx.lineTo(-17,-5);ctx.lineTo(-12,3);
 ctx.lineTo(-3,-7);ctx.lineTo(1,2);ctx.lineTo(9,0);
 ctx.strokeStyle=edge;ctx.lineWidth=8;ctx.stroke();
 ctx.strokeStyle=core;ctx.lineWidth=3;ctx.stroke();
 ctx.restore();
}
function drawMagicSparks(ctx,x,y,size,time){
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(time*13);
 ctx.strokeStyle='#fff6cd';
 ctx.lineWidth=1.7;
 for(let i=0;i<4;i++){
  ctx.beginPath();
  ctx.moveTo(size*.8,-2);
  ctx.lineTo(size*1.14,0);
  ctx.lineTo(size*.96,2);
  ctx.lineTo(size*1.42,4);
  ctx.stroke();
  ctx.rotate(Math.PI/2);
 }
 ctx.restore();
}
function drawEnergyBall(ctx,strike,time,scale=1,sparks=false){
 const ball=strike.energyBall;
 if(!ball?.origin)return;
 const t=clamp((time-ball.launchAt)/ENERGY_BALL_FLIGHT,0,1);
 const point=progress=>({
  x:ball.origin.x+(strike.x-ball.origin.x)*progress,
  y:ball.origin.y+(strike.y-ball.origin.y)*progress-180*progress*(1-progress)
 });
 ctx.save();
 for(let i=3;i>=0;i--){
  const {x,y}=point(Math.max(0,t-i*.055));
  const radius=(12-i*2)*scale;
  ctx.globalAlpha=1-i*.23;
  const glow=ctx.createRadialGradient(x,y,1,x,y,radius);
  glow.addColorStop(0,'#fff7ff');
  glow.addColorStop(.42,'#c994ff');
  glow.addColorStop(.72,'#9465ff');
  glow.addColorStop(1,'rgba(148,101,255,0)');
  ctx.fillStyle=glow;
  ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(sparks){const head=point(t);drawMagicSparks(ctx,head.x,head.y,12*scale,time);}
}
function drawMagicImpact(ctx,ring,spec){
 const life=clamp(ring.t/.26,0,1);
 const size=ring.radius*1.5;
 const stellar=spec.grade===2;
 ctx.save();
 ctx.translate(ring.x,ring.y);
 ctx.globalAlpha=life;
 ctx.rotate(stellar?0:(1-life)*.9);
 const glow=ctx.createRadialGradient(0,0,0,0,0,size);
 glow.addColorStop(0,'#ffffff');
 glow.addColorStop(.28,stellar?'#fff0ac':'#5b93ff');
 glow.addColorStop(1,'transparent');
 ctx.fillStyle=glow;
 ctx.fillRect(-size,-size,size*2,size*2);
 ctx.fillStyle=stellar?'#fff2ba':spec.color;
 for(let i=0;i<8;i++){
  const length=size*(i%2===0?.92:.65);
  ctx.beginPath();
  ctx.moveTo(size*.14,-size*.06);
  if(!stellar)ctx.lineTo(length*.56,-size*.14);
  ctx.lineTo(length,0);
  ctx.lineTo(stellar?size*.14:length*.5,size*.09);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(Math.PI/4);
 }
 ctx.restore();
}
function drawStarlightDrop(ctx,x,y,scale=1){
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale,scale);
 const gold=ctx.createLinearGradient(-14,-16,13,0);
 gold.addColorStop(0,'#f2a12f');
 gold.addColorStop(.43,'#fff6be');
 gold.addColorStop(.67,'#ffd963');
 gold.addColorStop(1,'#dc851c');
 ctx.fillStyle=gold;
 ctx.strokeStyle='#ffdc80';
 ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.moveTo(0,-34);
 ctx.bezierCurveTo(3,-22,14,-18,14,-12);
 ctx.bezierCurveTo(14,4,-14,4,-14,-12);
 ctx.bezierCurveTo(-14,-18,-3,-22,0,-34);
 ctx.closePath();
 ctx.fill();
 ctx.stroke();
 ctx.strokeStyle='#fff9da';
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.moveTo(-4,-22);
 ctx.quadraticCurveTo(-12,-15,-9,-9);
 ctx.stroke();
 ctx.restore();
}
function drawMeleeMagicWave(ctx,fx){
 const progress=clamp(1-fx.t/MELEE_MAGIC_WAVE_DURATION,0,1);
 const legendary=fx.grade===2;
 const dark=legendary&&progress>=.5;
 const stage=legendary?(dark?2*progress-1:2*progress):progress;
 const start=dark?.58:.16;
 const end=legendary&&!dark?.58:1;
 const radius=fx.radius*(start+(end-start)*stage);
 ctx.save();
 ctx.translate(fx.x,fx.y);
 ctx.globalAlpha=1-progress*.66;
 if(fx.grade===0)drawElectricWave(ctx,radius,progress);
 else drawFlameWave(ctx,radius,progress,dark,legendary);
 ctx.restore();
}
function drawElectricWave(ctx,radius,progress){
 ctx.lineJoin='round';
 ctx.beginPath();
 for(let i=0;i<72;i++){
  const angle=i*Math.PI/36;
  const r=radius+Math.sin(i*2.71+progress*34)*5;
  ctx.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
 }
 ctx.closePath();
 ctx.strokeStyle='#1879fc';
 ctx.lineWidth=7;
 ctx.stroke();
 ctx.strokeStyle='#d5fcff';
 ctx.lineWidth=2;
 ctx.stroke();
 for(let i=0;i<14;i++){
  ctx.save();
  ctx.rotate(i*Math.PI/7+progress*.7);
  ctx.translate(radius,0);
  drawShockArc(ctx,8,0,i%2===0?.58:-.52,.58,'#1676ff','#d5fcff');
  ctx.restore();
 }
}
function drawFlameWave(ctx,radius,progress,dark,blue){
 const edge=dark?'#9975d4':blue?'#297bff':'#ff511c';
 const core=dark?'#100a19':blue?'#9cf5ff':'#ffe48b';
 ctx.strokeStyle=edge;
 ctx.lineWidth=5;
 ctx.beginPath();
 ctx.arc(0,0,radius,0,Math.PI*2);
 ctx.stroke();
 const count=Math.max(14,Math.round(radius*.44));
 for(let i=0;i<count;i++){
  ctx.save();
  ctx.rotate(i*Math.PI*2/count+progress*.45);
  ctx.translate(radius,0);
  const length=11+7*Math.sin(i*2.41+progress*26)**2;
  const gradient=ctx.createLinearGradient(-5,0,length,0);
  gradient.addColorStop(0,edge);
  gradient.addColorStop(.34,core);
  gradient.addColorStop(1,core);
  ctx.fillStyle=gradient;
  ctx.beginPath();
  ctx.moveTo(-4,-5);
  ctx.quadraticCurveTo(2,-8,length,-3);
  ctx.quadraticCurveTo(length*.62,0,length*.73,3);
  ctx.quadraticCurveTo(1,8,-4,5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle=edge;
  ctx.lineWidth=1.15;
  ctx.stroke();
  if(i%3===0){
   ctx.fillStyle=edge;
   ctx.fillRect(length+4+progress*6,2,2.5,2.5);
  }
  ctx.restore();
 }
}
const ENCHANTED_COLORS=[
 ['#e6a400','#fff6a2'],['#b32330','#ff563b'],['#ab81ed','#100b16']
];
function drawEnchantElement(ctx,x,y,angle,grade,scale){
 const [edge,core]=ENCHANTED_COLORS[grade];
 if(grade!==1){
  drawShockArc(ctx,x,y,angle,scale,edge,core);
  return;
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 for(let i=0;i<3;i++){
  const offset=(i-1)*9;
  ctx.beginPath();
  ctx.moveTo(-10,offset-4);
  ctx.quadraticCurveTo(0,offset-9,13-i*3,offset-2);
  ctx.quadraticCurveTo(6,offset+1,-7,offset+5);
  ctx.closePath();
  ctx.fillStyle=core;ctx.fill();
  ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#ff9e63';ctx.fillRect(15-i*3,offset-2,3,2);
 }
 ctx.restore();
}
function drawEnchantedImpact(ctx,fx,grade){
 const life=clamp(fx.t/.26,0,1);
 const [edge]=ENCHANTED_COLORS[grade];
 const strength=fx.triggered?1.45:1;
 const spread=(8+(1-life)*24)*strength;
 ctx.save();
 ctx.globalAlpha=life;
 ctx.translate(fx.x,fx.y);
 for(let i=0;i<6;i++){
  const angle=fx.angle+i*Math.PI/3;
  const reach=spread*(i%2===0?1:.68);
  drawEnchantElement(ctx,Math.cos(angle)*reach,Math.sin(angle)*reach,angle,grade,(.43*life+.2)*strength);
 }
 ctx.fillStyle=grade===2?edge:'#fff2cc';
 ctx.globalAlpha=life*life;
 ctx.beginPath();ctx.arc(0,0,5*life*strength,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawCollectionAttacks(ctx,run){
 for(const enemy of targetEnemies(run)){
  if(!isRangedParalyzed(run,enemy))continue;
  const radius=(enemy.radius||8)+4;
  ctx.save();ctx.translate(enemy.x,enemy.y+4);
  ctx.scale(radius/12,1);
  const pulse=Math.sin(run.playtime*24);
  ctx.globalAlpha=.83+pulse*.15;
  drawShockArc(ctx,0,-6,pulse*.28,.65);
  drawShockArc(ctx,0,6,Math.PI+pulse*.28,.55);
  ctx.restore();
 }
 const spec=conversionDevSpec(run);
 if(!spec)return;
 if(spec.index===3){
  for(const enemy of targetEnemies(run)){
   if(!(enemy.enchantedMarkUntil>run.playtime))continue;
   ctx.save();
   ctx.translate(enemy.x,enemy.y-(enemy.radius||12)-10);
   ctx.rotate(Math.PI/4);
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][0];ctx.lineWidth=2;
   ctx.strokeRect(-4,-4,8,8);
   ctx.restore();
  }
  for(const strike of run.pendingStrikes){
   if(strike.type!=='collectionEnchantedWindup')continue;
   ctx.save();
   ctx.translate(run.hero.x,run.hero.y);ctx.rotate(strike.angle);
   ctx.beginPath();ctx.moveTo(0,0);
   const halfArc=strike.halfArc??SWORD_HALF_ARC;
   ctx.arc(0,0,strike.radius,-halfArc,halfArc);
   ctx.closePath();
   const [edge,core]=ENCHANTED_COLORS[spec.grade];
   ctx.fillStyle=core+'33';ctx.fill();
   ctx.strokeStyle=core;ctx.lineWidth=spec.grade===2?5:2;ctx.stroke();
   if(spec.grade===2){
    ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.stroke();
   }
   ctx.restore();
  }
 }
 const shield=run.hero.meleeShield;
 if(shield?.until>run.playtime&&shield.points>0){
  ctx.save();
  ctx.strokeStyle='#8ce8ff';
  ctx.globalAlpha=.7*Math.min(1,(shield.until-run.playtime)*4);
  ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(run.hero.x,run.hero.y-9,28,0,Math.PI*2);ctx.stroke();
  ctx.restore();
 }
 const rings=[...run.pendingStrikes.filter(p=>p.type==='collectionBurst'&&p.in<=RANGED_MAGIC_IMPACT_DELAY),...run.effects.filter(fx=>fx.type==='collectionPulse')];
 const scale=run.cards.includes('C02')?1.2:1;
 const sparks=run.cards.includes('C01');
 for(const ring of rings){
  drawEnergyBall(ctx,ring,run.playtime,scale,sparks);
  const warning=ring.type==='collectionBurst';
  if(warning&&spec.index===1&&spec.grade===2){
   const height=130*clamp(ring.in/RANGED_MAGIC_IMPACT_DELAY,0,1);
   drawStarlightDrop(ctx,ring.x,ring.y-height,scale);
   if(sparks)drawMagicSparks(ctx,ring.x,ring.y-height-13*scale,15*scale,run.playtime);
  }
  if(warning&&spec.index===1&&spec.grade===1){
   const charge=1-clamp(ring.in/RANGED_MAGIC_IMPACT_DELAY,0,1);
   const radius=(5+8*charge)*scale;
   const glow=ctx.createRadialGradient(ring.x,ring.y,0,ring.x,ring.y,radius);
   glow.addColorStop(0,'#e6fcff');
   glow.addColorStop(.45,spec.color);
   glow.addColorStop(1,'transparent');
   ctx.save();
   ctx.fillStyle=glow;
   ctx.beginPath();ctx.arc(ring.x,ring.y,radius,0,Math.PI*2);ctx.fill();
   ctx.restore();
   if(sparks)drawMagicSparks(ctx,ring.x,ring.y,radius,run.playtime);
  }
  ctx.save();
  ctx.globalAlpha=warning?.55:Math.max(0,ring.t/.26);
  ctx.strokeStyle=spec.color;ctx.lineWidth=spec.grade+2;
  ctx.beginPath();ctx.arc(ring.x,ring.y,ring.radius,0,Math.PI*2);ctx.stroke();
  if(!warning&&spec.grade===2){
   ctx.beginPath();ctx.arc(ring.x,ring.y,ring.radius*.72,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
 }
 for(const fx of run.effects){
  if(fx.t<=0)continue;
  if(fx.type==='collectionEnchantedHit'){
   drawEnchantedImpact(ctx,fx,spec.grade);
   continue;
  }
  if(fx.type==='collectionEnchantedSlash'){
   ctx.save();
   ctx.translate(fx.x,fx.y);
   ctx.rotate(fx.angle);
   ctx.globalAlpha=clamp(fx.t/.26,0,1);
   ctx.lineCap='round';
   ctx.beginPath();
   const slashLife=clamp(fx.t/.26,0,1);
   const halfArc=(fx.halfArc??SWORD_HALF_ARC)*(.3+.7*slashLife);
   ctx.arc(0,0,fx.radius,-halfArc,halfArc);
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][0];
   ctx.lineWidth=2+5*slashLife;
   ctx.stroke();
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][1];
   ctx.lineWidth=3;
   ctx.stroke();
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionMeleeWave'){
   drawMeleeMagicWave(ctx,fx);
   continue;
  }
  if(fx.type==='collectionMagicShockwave'){
   const life=clamp(fx.t/.26,0,1);
   ctx.save();
   ctx.globalAlpha=life;
   ctx.strokeStyle=spec.color;
   ctx.lineWidth=2.5;
   const progress=1-life*life;
   for(const shard of fx.fragments??[]){
    const x=shard.x+(shard.toX-shard.x)*progress;
    const y=shard.y+(shard.toY-shard.y)*progress;
    ctx.beginPath();
    ctx.moveTo(x-(shard.toX-shard.x)*.13,y-(shard.toY-shard.y)*.13);
    ctx.lineTo(x,y);
    ctx.stroke();
   }
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionCenterFlash'){
   const life=clamp(fx.t/.20,0,1);
   ctx.save();
   ctx.translate(fx.x,fx.y);
   ctx.globalAlpha=life;
   ctx.fillStyle='#ffffff';
   for(let i=0;i<8;i++){
    ctx.beginPath();
    ctx.moveTo(0,-4);
    ctx.lineTo((i%2===0?31:20)*(1.23-life*.23),0);
    ctx.lineTo(0,4);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI/4);
   }
   ctx.beginPath();ctx.arc(0,0,8*life,0,Math.PI*2);ctx.fill();
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionMagicImpact'){
   drawMagicImpact(ctx,fx,spec);
   continue;
  }
  if(fx.type!=='collectionRareImpact')continue;
  const progress=1-fx.t/.18;
  ctx.save();ctx.globalAlpha=1-progress;
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2+progress*.35;
   const radius=6+progress*16;
   drawShockArc(ctx,fx.x+Math.cos(angle)*radius,fx.y+Math.sin(angle)*radius,angle,.55);
  }
  ctx.restore();
 }
 for(const arrow of run.pendingStrikes){
  if(arrow.type==='collectionBolt'){
   ctx.save();
   ctx.translate(arrow.x,arrow.y);
   ctx.rotate(Math.atan2(arrow.vy,arrow.vx));
   if(arrow.wing)ctx.scale(.84,.84);
   // Keep the blade tip aligned with the projectile's collision point.
   ctx.strokeStyle='#261d29';
   ctx.lineWidth=1.4;
   ctx.beginPath();
   ctx.moveTo(0,0);
   ctx.lineTo(-10,-5);
   ctx.lineTo(-14,-2);
   ctx.lineTo(-14,2);
   ctx.lineTo(-10,5);
   ctx.closePath();
   ctx.fillStyle=arrow.wing?'#ffb76d':'#ffe7ac';
   ctx.fill();
   ctx.stroke();
   ctx.fillStyle='#9d562f';
   ctx.fillRect(-19,-1.5,5,3);
   ctx.strokeStyle='#ffd38c';
   ctx.beginPath();
   ctx.arc(-21,0,2.5,0,Math.PI*2);
   ctx.stroke();
   ctx.restore();
   continue;
  }
  if(arrow.type!=='collectionArrow')continue;
  const target=run.enemies.find(enemy=>enemy.id===arrow.targetId&&!enemy.dead&&enemy.hp>0);
  if(!target)continue;
  const dx=target.x-arrow.x,dy=target.y-arrow.y;
  const length=Math.hypot(dx,dy)||1;
  const x=target.x-dx/length*Math.min(length,arrow.in*540);
  const y=target.y-dy/length*Math.min(length,arrow.in*540);
  ctx.save();
  ctx.strokeStyle=arrow.kind==='burst'?'#ffd98f':spec.grade===1?'#c5a6ff':spec.color;
  ctx.lineWidth=3+spec.grade+(arrow.kind==='burst'?2:0);
  if(spec.index===0&&spec.grade===1){
   drawShockArc(ctx,x,y,Math.atan2(dy,dx));
  }else if(spec.index===0&&spec.grade===0){
   ctx.translate(x,y);
   ctx.rotate(run.playtime*22);
   ctx.beginPath();
   for(let blade=0;blade<4;blade++){
    ctx.lineTo(0,-12);
    ctx.lineTo(4,-4);
    ctx.lineTo(7,-3);
    ctx.rotate(Math.PI/2);
   }
   ctx.closePath();
   ctx.fillStyle='#c8e4ef';
   ctx.fill();
   ctx.strokeStyle='#26374a';
   ctx.lineWidth=1.5;
   ctx.stroke();
   ctx.beginPath();
   ctx.arc(0,0,2.2,0,Math.PI*2);
   ctx.fillStyle='#344d62';
   ctx.fill();
  }else{
   ctx.beginPath();ctx.moveTo(x-dx/length*11,y-dy/length*11);ctx.lineTo(x,y);ctx.stroke();
  }
  ctx.restore();
 }
}
function updateWeapons(run,dt){for(const [type,fn] of [['sword',basicAttack],['lightning',lightningAttack],['flame',flameAttack]]){if(!run.weapons[type])continue;run.cooldowns[type]-=dt/(rageActive(run)?.9:1);if(run.cooldowns[type]<=0){let hits=fn(run);if(hits)run.cooldowns[type]+=weaponCooldownDuration(run,type);else run.cooldowns[type]=0;}}
  const ready=[];
  run.pendingStrikes=run.pendingStrikes.filter(p=>{
   if(p.type==='collectionBolt')return advanceRangedBolt(run,p,dt);
   if(p.energyBall){
    const ball=p.energyBall;
    if(!ball.origin&&run.playtime+1e-9>=ball.launchAt)ball.origin=rangedSwingOrigin(run.hero,ball.direction);
    p.in=ball.impactAt-run.playtime;
    const due=p.in<=1e-9;
    if(due)ready.push(p);
    return !due;
   }
   const due=(p.type==='collectionWindup'||p.type==='finisherStrike')?run.playtime+1e-9>=p.releaseAt:(p.in-=dt)<=0;
   if(due)ready.push(p);
   return !due;
  });
  updateRageFx(run);
  for(const p of ready){
   if(p.type==='finisherStrike'){resolveFinisherStrike(run,p);continue;}
   if(p.type==='double'&&!conversionDevSpec(run))swordAttack(run,.6);
   const spec=conversionDevSpec(run);
   if(spec)resolveCollectionStrike(run,p,spec);
  }
}
function isInHazard(point,h,r=0){if(h.type==='circle')return dist(point,h)<=h.radius+r; if(h.type==='ring'){const d=dist(point,h);return d>=h.inner-r&&d<=h.radius+r;}
 if(h.type==='line'){let vx=h.x1-h.x,vy=h.y1-h.y;let len2=vx*vx+vy*vy||1;let t=clamp(((point.x-h.x)*vx+(point.y-h.y)*vy)/len2,0,1);return Math.hypot(point.x-(h.x+vx*t),point.y-(h.y+vy*t))<=h.width/2+r}
 if(h.type==='fan'){let a=Math.atan2(point.y-h.y,point.x-h.x);return dist(point,h)<=h.radius+r&&Math.cos(a-h.angle)>=Math.cos(h.arc/2)}return false;}
function findSafePoint(run){let h=run.hero;const imminent=run.hazards.filter(x=>x.t<=.9 && x.t>=0);let candidates=[];
 for(let r of [50,85,130,190])for(let i=0;i<20;i++){let a=i*Math.PI/10;let p={x:clamp(h.x+Math.cos(a)*r,75,885),y:clamp(h.y+Math.sin(a)*r,75,885)};
 let overlap=imminent.reduce((n,x)=>n+(isInHazard(p,x,12)?1:0),0);
 let near=targetEnemies(run).reduce((n,e)=>n+Math.max(0,55-dist(p,e))/55,0);let score=overlap*10000+near*15+dist(h,p)*.12;
 if(!overlap)candidates.push({p,score});}
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]?.p||{x:480,y:480};}
// v0.3: movement is player-controlled. Attacks and skills remain auto-aimed.
// Deterministic per-tick input and collisions; never use requestAnimationFrame speed.
function setMove(run,x,y){
 const len=Math.hypot(x,y);if(!run.controls)run.controls={x:0,y:0};
 run.controls.x=len>1?x/len:x;run.controls.y=len>1?y/len:y;
}
function manualHero(run,dt){
 let h=run.hero,stick=run.controls||{x:0,y:0},n=Math.hypot(stick.x,stick.y);
 const speed=h.speed*(rageActive(run)?1.15:1);
 let dx=n>.0001?stick.x/n*speed*dt*Math.min(1,n):0;
 let dy=n>.0001?stick.y/n*speed*dt*Math.min(1,n):0;
 if([6,8].includes(run.room)&&n>.0001){
  const ux=stick.x/n,uy=stick.y/n;
  const distance=room07MovementLength(run,ux,uy,speed*Math.min(1,n),dt);
  dx=ux*distance;dy=uy*distance;
 }
 if(run.room===8&&h.room09RootTicks>0){dx=0;dy=0;} // REV5: root blocks movement only; weapons keep updating.
 const ox=h.x,oy=h.y,r=15;
 const tryX={x:clamp(h.x+dx,64+r,896-r),y:h.y};
 if(!pointBlocked(run,tryX,r))h.x=tryX.x;
 const tryY={x:h.x,y:clamp(h.y+dy,64+r,896-r)};
 if(!pointBlocked(run,tryY,r))h.y=tryY.y;
 h.moving=Math.hypot(h.x-ox,h.y-oy)>.01;
 if(h.moving)h.moveFacing=Math.atan2(dy,dx);
 h.attackAnim=Math.max(0,(h.attackAnim||0)-dt);
 // Facing follows the nearest enemy in real time even while moving.
 const enemy=targetEnemies(run).sort((a,b)=>dist(a,h)-dist(b,h)||a.id-b.id)[0];
 if(enemy)h.facing=Math.atan2(enemy.y-h.y,enemy.x-h.x);
 else if(h.moving)h.facing=Math.atan2(dy,dx);
 run.evadeState=false; // no automatic dodge: player must leave red telegraphs
}

function createHazard(run,h){if(run.g37?.phase==='ready'&&['bossCharge','voidPierce'].includes(h.pattern)&&run.enemies.some(e=>e.id===h.owner&&e.type===G37_ROOMS[run.room]))h.g37Id=g37Mark(run,'line:'+h.owner);run.hazards.push({...h,damage:isChapter3Room(run.room)?h.damage*CHAPTER3_STATS.damage:h.damage,t:h.warn,age:0});return run.hazards.at(-1)}
function enemyAI(run,dt){for(const e of targetEnemies(run)){const c=enemyConfig(run,e.type);e.hitFlash=Math.max(0,e.hitFlash-dt);
 // DoT ticks are shared on fixed simulation time, never stack.
 if(e.dotRemaining>0){e.dotRemaining=Math.max(0,e.dotRemaining-dt);e.dotTick+=dt;while(e.dotTick>=1 && !e.dead){e.dotTick-=1;hurtEnemy(run,e,4*(run.cards.includes('C15')?1.25:1),'burn')}}if(e.dead||isRangedParalyzed(run,e))continue;
 if(e.type==='BOSS_WATCHER'){bossAI(run,e,dt);continue;} if(e.type==='VOID_LORD'){voidBossAI(run,e,dt);continue;}
 if(e.type===ROOM12_BOSS){room12BossAI(run,e,dt);continue;}
 if(e.type===ROOM12_ADD&&run.playtime<(e.r12Wake||0))continue;
 if(e.type==='MYCO_WEAVER_R9'){room09BossAI(run,e,dt);continue;}
 if(e.type==='ELITE_OGRE'||e.type==='ELITE_OGRE_R5'){ogreAI(run,e,dt);if(e.dead)continue;} if(e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'){impAI(run,e,dt);continue;} if(isRoom08Enemy(e.type)){room08EnemyAI(run,e,dt);continue;}
 e.attackCd-=dt;if(e.windup>0){e.windup-=dt;
 if(e.type===ROOM12_ADD&&e.windup<=1e-9){e.windup=0;e.r12StrikeAt=run.playtime;}
 if(e.windup<=0&&dist(e,run.hero)<=c.range+(run.room===11&&e.type===ROOM12_ADD?0:6)){
  const committed=hurtHero(run,c.damage,e.type);
  if(committed){const type=e.type.startsWith('BAT_')?'enemy_bat_claw':e.type.startsWith('SKELETON_')?'enemy_spectral_slash':'enemy_slime_acid';
   run.effects.push({x:run.hero.x,y:run.hero.y,t:.5,life:.5,type:'vfx',name:type});}
 }}
 else if(e.attackCd<=0&&dist(e,run.hero)<=c.range){e.windup=c.windup;e.attackCd=c.interval;
 if(e.type===ROOM12_ADD){e.r12FacingLeft=run.hero.x<e.x;e.r12Moving=false;}
 }
 else if(e.attackCd>0||dist(e,run.hero)>c.range){let target={x:run.hero.x,y:run.hero.y};
 const startX=e.x,startY=e.y;
 steer(run,e,target,c.speed*dt,Math.min(c.radius,20));
 if(e.type===ROOM12_ADD){
  const moved=Math.hypot(e.x-startX,e.y-startY);
  e.r12Moving=moved>1e-6;
  e.r12WalkDistance=(e.r12WalkDistance??0)+moved;
  if(Math.abs(e.x-startX)>1e-6&&run.playtime>=(e.r12StrikeAt??-Infinity)+.22)e.r12FacingLeft=e.x<startX;
 }}
 }
}
function ogreAI(run,e,dt){for(const k of ['charge','shock'])run.ogrePatterns[k]-=dt*(isChapter3Room(run.room)?CHAPTER3_STATS.attackSpeed:1); if(e.ogreRest>0){e.ogreRest=Math.max(0,e.ogreRest-dt);return;}
 if(run.hazards.some(h=>h.owner===e.id))return;
 if(run.ogrePatterns.shock<=0){createHazard(run,{type:'circle',owner:e.id,x:e.x,y:e.y,radius:100,damage:10,warn:1,pattern:'ogreShock'});run.ogrePatterns.shock=8;run.effects.push({x:e.x,y:e.y,t:.5,life:.5,type:'vfx',name:'boss_ground_crack'});}
 else if(run.ogrePatterns.charge<=0){const d=direction(e,run.hero);createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:clamp(e.x+d.x*190,64,896),y1:clamp(e.y+d.y*190,64,896),width:62,damage:13,warn:.75,pattern:'ogreCharge',unitId:e.id});run.ogrePatterns.charge=5.5;}
}
function bossAI(run,e,dt){run.bossStartDelay=Math.max(0,run.bossStartDelay-dt);if(run.bossStartDelay>0)return;
 const ratio=e.hp/e.maxHp;const phase=ratio>.7?1:ratio>.35?2:3;
 if(phase!==run.bossPhase){run.bossPhase=phase;logRun(run,`보스 ${phase}페이즈`);}
 if(phase===3&&!run.bossSummoned){run.bossSummoned=true;for(let i=0;i<3;i++)run.pendingSpawns.push('SUMMON_SLIME');}
 if(run.hazards.some(h=>h.owner===e.id&&h.pattern!=='bullet'))return;
 for(const k of ['charge','volley','aoe'])run.bossPatterns[k]-=dt*(isChapter3Room(run.room)?CHAPTER3_STATS.attackSpeed:1);
 if(phase===3&&run.bossPatterns.aoe<=0){createHazard(run,{type:'circle',owner:e.id,x:run.hero.x,y:run.hero.y,radius:110,damage:15,warn:1.2,pattern:'bossAOE'});run.bossPatterns.aoe=12;return;}
 if(run.bossPatterns.charge<=0){const d=direction(e,run.hero);let end={x:clamp(e.x+d.x*220,64,896),y:clamp(e.y+d.y*220,64,896)};createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:end.x,y1:end.y,width:70,damage:12,warn:.9,pattern:'bossCharge',unitId:e.id});run.bossPatterns.charge=phase===1?7:6;return;}
 if(run.bossPatterns.volley<=0){let angle=Math.atan2(run.hero.y-e.y,run.hero.x-e.x);createHazard(run,{type:'fan',owner:e.id,x:e.x,y:e.y,radius:210,arc:Math.PI*.65,angle,damage:0,warn:.6,pattern:'bossVolley'});run.bossPatterns.volley=phase===1?9:7;return;}
 // Boss walks toward the player, but stops to leave a readable attack range.
 let d=dist(e,run.hero);if(d>120){steer(run,e,run.hero,enemyConfig(run,e.type).speed*dt,27);}
}
function impAI(run,e,dt){
 const c=enemyConfig(run,e.type),d=dist(e,run.hero);
 e.attackCd-=dt;
 if(e.windup>0){e.windup-=dt;
  if(e.windup<=0){const a=Math.atan2(run.hero.y-e.y,run.hero.x-e.x);run.projectiles.push({x:e.x,y:e.y,vx:c.projectileSpeed*Math.cos(a),vy:c.projectileSpeed*Math.sin(a),radius:9,damage:c.damage,t:3.5,type:'impBolt'});run.effects.push({x:e.x,y:e.y,t:.18,life:.18,type:'impCastRelease'});}
  return;
 }
 if(e.attackCd<=0&&d<=270){e.windup=.7;e.attackCd=c.interval;return;}
 if(d<120){const dir=direction(run.hero,e);steer(run,e,{x:clamp(e.x+dir.x*150,80,880),y:clamp(e.y+dir.y*150,80,880)},c.speed*dt,Math.min(e.radius,16));}
 else if(d>205){steer(run,e,run.hero,c.speed*dt,Math.min(e.radius,16));}
}
function voidBossAI(run,e,dt){
 run.bossStartDelay=Math.max(0,run.bossStartDelay-dt);if(run.bossStartDelay>0)return;
 const phase=e.hp/e.maxHp>.7?1:e.hp/e.maxHp>.35?2:3;
 if(phase!==run.bossPhase){run.bossPhase=phase;logRun(run,`공허 군주 ${phase}페이즈`);}
 for(const [flag,minPhase] of [['p2',2],['p3',3]])if(phase>=minPhase&&!run.voidSummons[flag]){
  run.voidSummons[flag]=true;
  const already=run.enemies.filter(x=>x.type==='SUMMON_IMP'&&!x.dead).length+run.pendingSpawns.filter(x=>x==='SUMMON_IMP').length;
  for(let n=0;n<Math.min(2,4-already);n++)run.pendingSpawns.push('SUMMON_IMP');
 }
 const inTell=run.hazards.some(h=>h.owner===e.id);
 const rate=s37Wait(run,e);
 for(const k of ['charge','volley','aoe'])run.bossPatterns[k]-=dt*(isChapter3Room(run.room)?CHAPTER3_STATS.attackSpeed:1)*(inTell?1:rate);
 if(inTell)return;
 if(run.voidRest>0){run.voidRest=Math.max(0,run.voidRest-dt*rate);return;}
 if(phase===3&&run.bossPatterns.aoe<=0){createHazard(run,{type:'ring',owner:e.id,x:run.hero.x,y:run.hero.y,radius:150,inner:65,damage:16,warn:1.2,pattern:'voidRing',unitId:e.id});run.bossPatterns.aoe=12;run.voidRest=.35;return;}
 if(run.bossPatterns.charge<=0){const d=direction(e,run.hero);createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:clamp(e.x+d.x*280,64,896),y1:clamp(e.y+d.y*280,64,896),width:70,damage:13,warn:.9,pattern:'voidPierce',unitId:e.id});run.bossPatterns.charge=phase===1?7:6;run.voidRest=.35;return;}
 if(run.bossPatterns.volley<=0){createHazard(run,{type:'fan',owner:e.id,x:e.x,y:e.y,radius:240,arc:Math.PI*.65,angle:Math.atan2(run.hero.y-e.y,run.hero.x-e.x),damage:0,warn:.6,pattern:'voidVolley',unitId:e.id});run.bossPatterns.volley=phase===1?9:7;run.voidRest=.35;return;}
 if(dist(e,run.hero)>140)steer(run,e,run.hero,enemyConfig(run,e.type).speed*dt,27);
 else{e.attackCd-=dt*(e.windup>0?1:rate);if(e.windup>0){e.windup-=dt;if(e.windup<=0&&dist(e,run.hero)<=60)hurtHero(run,enemyConfig(run,e.type).damage,'voidContact');}
  else if(e.attackCd<=0&&dist(e,run.hero)<=55){e.windup=.35;e.attackCd=enemyConfig(run,e.type).interval;}}
}
function updateHazards(run,dt){
 const paralyzedOwners=new Set(run.enemies.filter(e=>!e.dead&&isRangedParalyzed(run,e)).map(e=>e.id));
 for(const h of run.hazards)if(!paralyzedOwners.has(h.owner??h.unitId))h.t-=dt;
 const completed=run.hazards.filter(h=>h.t<=0);run.hazards=run.hazards.filter(h=>h.t>0);
 for(const h of completed){const e=run.enemies.find(x=>x.id===h.unitId);if(h.unitId&&(!e||e.dead))continue;
 if(h.pattern==='bossVolley'||h.pattern==='voidVolley'){for(let i=-2;i<=2;i++){let a=h.angle+i*.16;run.projectiles.push({x:h.x,y:h.y,vx:155*Math.cos(a),vy:155*Math.sin(a),radius:8,damage:(h.pattern==='voidVolley'?8:7)*(isChapter3Room(run.room)?CHAPTER3_STATS.damage:1),t:3,type:h.pattern==='voidVolley'?'voidBolt':'bossBolt'});}run.effects.push({x:h.x,y:h.y,t:.26,type:'darkBurst'});run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:h.pattern==='voidVolley'?'boss_void_orb':'boss_void_bolt'});continue;}
 if(h.pattern==='voidRing'||h.pattern==='bossAOE')run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:'boss_abyss_aoe'});if(h.pattern==='voidPierce')run.effects.push(Room06PierceVisual.makeEffect(h));if(isInHazard(run.hero,h,11))hurtHero(run,h.damage,h.pattern,h.g37Id);
 else if(run.evadeState)run.heroDodges++;
 if(sourceRoomIndex(run.room)===4&&e&&h.owner===e.id&&['ogreCharge','ogreShock'].includes(h.pattern))e.ogreRest=1;
 if((h.pattern==='ogreCharge'||h.pattern==='bossCharge')&&e){if(!lineBlocked(run,e,{x:h.x1,y:h.y1},e.type==='BOSS_WATCHER'?28:22)){e.x=clamp(h.x1,64,896);e.y=clamp(h.y1,64,896)}}
 g37End(run,h.g37Id);run.effects.push({x:h.x,y:h.y,t:.28,type:'burst',radius:h.radius||60});}
}
function updateProjectiles(run,dt){for(const p of run.projectiles){if(typeof AR40!=="undefined"&&AR40.active(run)&&AR40.stepImp(run,p,dt))continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.t-=dt;if(dist(run.hero,p)<=p.radius+12){const landed=hurtHero(run,p.damage,p.type||'bossBolt');if(landed&&run.room===10&&p.type==='r11ArcaneBolt')ROOM11_VFX_DEV.emit(run,'RIFT_ARCANIST_R11',p.x,p.y,'impact');if(landed&&p.type==='impBolt')run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'impImpact'});if(landed&&p.type==='r8SentryBolt')run.effects.push({x:p.x,y:p.y,t:.36,life:.36,type:'room08Vfx',name:'vfx_r8_impact'});p.t=0;}}
 run.projectiles=run.projectiles.filter(p=>p.t>0&&p.x>=64&&p.x<=896&&p.y>=64&&p.y<=896);}
function finish(run,win,reason){if(run.scene!=='COMBAT')return;if(run.room===8){cancelRoom09Cast(run,'scene-end');room09CleanupSummons(run,'scene-end');if(typeof room09CancelRoot==='function')room09CancelRoot(run);}run.room7Spores=[];run.hero.skillChoiceShieldTicks=0;run.scene='RESULT';run.result={win,reason,room:run.room+1,seconds:Math.round(run.playtime*10)/10,remainingHP:Math.ceil(run.hero.hp),cards:[...run.cards],kills:run.totalKills};run.maxKills=Math.max(run.maxKills||0,run.totalKills);if(!run.history.some(x=>x.runId===run.runId&&(![9,10,11,17].includes(run.room)||x.room===run.room+1)))run.history.push({runId:run.runId,...run.result});logRun(run,win?'원정 승리':'원정 실패');}
function clearRoom(run){
 if(run.rulesetVersion==='REV2'){
  if(run.scene!=='COMBAT')return;
  roomCrystalReward(run);
  if(run.room===17){run.finalResult='CHAPTER3_COMPLETE';finish(run,true,'18룸 공허 군주 격파');return;}
  if(run.room===5){run.room6BossCleared=true;run.finalResult='WIN';finish(run,true,'공허 군주 격파');return;}
  if(run.room===6){run.room7TestComplete=true;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];logRun(run,'7룸 클리어 · 8룸 진행 대기');return;}
  if(run.room===7){run.room8TestComplete=true;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];logRun(run,'8룸 클리어 · 9룸 진행 대기');return;}
  if(run.room===8){run.room9TestComplete=true;run.finalResult='CH2_PUBLIC_COMPLETE';finish(run,true,'9룸 공개 구간 완료');return;}
  if(run.room===2)run.room3BossCleared=true;
  run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);
  run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];
  logRun(run,`${run.room+1}번 방 클리어 · 심연 결정 +${run.lastRoomCrystal}`);return;
 }

 if(run.room===5){run.room6BossCleared=true;run.finalResult='WIN';finish(run,true,'공허 군주 격파');return;}
 if(run.room===6){roomCrystalReward(run);run.room7TestComplete=true;run.finalResult='ROOM07_TEST_COMPLETE';finish(run,true,'7룸 테스트 완료');return;}
 if(run.room===7){roomCrystalReward(run);run.room8TestComplete=true;run.finalResult='ROOM08_TEST_COMPLETE';finish(run,true,'8룸 테스트 완료');return;}
 if(run.room===8){roomCrystalReward(run);run.room9TestComplete=true;run.finalResult='CH2_PUBLIC_COMPLETE';finish(run,true,'9룸 공개 구간 완료');return;}
 if(run.room===2)run.room3BossCleared=true;
 run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);
 run.cardOffers=offersForRoom(run);run.scene='CARD';run.selectionLocked=false;
 logRun(run,`${run.room+1}번 방 클리어`);
}
function tick(run,dt=CONFIG.tick){
 if(!run.controls)run.controls={x:0,y:0};
 if(run.scene!=='COMBAT'||run.manualPaused||run.backgroundPaused||run.awaitingResume)return;
 run.playtime+=dt;run.roomTimer+=dt;run.hero.invuln=Math.max(0,run.hero.invuln-dt);run.hero.hitFlash=Math.max(0,(run.hero.hitFlash||0)-dt);
 if(run.roomTimer>(CONFIG.rooms[run.room].timerLimit||CONFIG.roomLimit)+1e-9){finish(run,false,'제한시간 초과');return;}
 spawnScheduled(run);if(run.room===8&&typeof room09AdvanceRoot==='function')room09AdvanceRoot(run);manualHero(run,dt);updateRoom07Spores(run);updateWeapons(run,dt);updateBladeGales(run,dt);updateFireWalls(run,dt);if(room12CheckVictory(run))return;
 enemyAI(run,dt);if(run.room===11&&run.room12?.phase==='recover')g37End(run,run.room12.g37Id);if(room12CheckVictory(run))return;
 if(run.room===8)updateRoom09Cast(run,dt);updateHazards(run,dt);updateProjectiles(run,dt);
 // Consume after collision resolution: the 60th combat tick is fully protected.
 if(run.hero.skillChoiceShieldTicks>0)run.hero.skillChoiceShieldTicks--;
 updateC19VisualAnchors(run);
 advanceDamageNumbers(run,dt);
 advanceCombatEffects(run,dt);
 run.effects=run.effects.filter(fx=>fx.t>0);
 if(run.effects.length>72){
  let budget=72;
  run.effects=run.effects.reverse().filter(fx=>fx.type==='collectionDrop'||budget-->0).reverse();
 }
 const sourceRoom=sourceRoomIndex(run.room);
 const bossType=sourceRoom===2?'BOSS_WATCHER':sourceRoom===5?'VOID_LORD':run.room===8?'MYCO_WEAVER_R9':null;
 const boss=bossType?run.enemies.find(e=>e.type===bossType):null;
 if(run.rulesetVersion!=='REV2'&&boss&&boss.hp<=0){clearRoom(run);return;}
 // Honour boss victory on the exact same tick as hero death.
 if(run.hero.hp<=0 && !(boss&&boss.hp<=0)){finish(run,false,'HP 소진');return;}
 run.enemies=run.enemies.filter(e=>!e.dead);
 if(run.room===8)room09UpdateSummons(run);
 const won=(boss&&boss.hp<=0)||(allScheduled(run)&&targetEnemies(run).length===0);
 if(run.rulesetVersion==='REV2'){
  processLevelThresholds(run);
  if(run.pendingLevelUps>0){
   run.pendingRoomClear=won;run.scene='CARD';run.cardOffers=offerLevelCards(run);
   run.offeredCardIds=[...run.cardOffers];run.selectionStatus='offered';run.controls={x:0,y:0};return;
  }
 }
 if(won)clearRoom(run);
}
function simulateSeconds(run,seconds){let ticks=Math.round(seconds*60);for(let i=0;i<ticks&&run.scene==='COMBAT';i++)tick(run);return run;}
function stateChecksum(run){return JSON.stringify({scene:run.scene,room:run.room,t:+run.roomTimer.toFixed(3),hp:+run.hero.hp.toFixed(3),enemies:run.enemies.map(e=>[e.type,+e.x.toFixed(2),+e.y.toFixed(2),+e.hp.toFixed(2)]),cooldowns:run.cooldowns,spores:run.room7Spores?.map(s=>[s.id,s.phase,s.ticksLeft,s.activeTick,s.x,s.y]),r8:run.enemies.filter(e=>isRoom08Enemy(e.type)).map(e=>[e.id,e.r8State,e.dashRemaining,e.dashHit,e.sentryAim?.x,e.sentryAim?.y]),r9:run.room09State,cards:run.cards,result:run.result,rng:run.rngState,kills:run.totalKills})}

