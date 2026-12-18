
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
function ar87ChapterForRoom(idx){return idx<9?1:2;}
function startRoom(run,idx){delete run.g37;if(G37_ON&&G37_ROOMS[idx])run.g37={phase:'ready',id:null,shown:false};damageNumbersByRun.delete(run);run.scene='COMBAT';delete run.ar87Settlement;delete run.ar87BossDrop;run.ar87Lobby=false;run.pendingRoomClear=false;run.lastRoomCrystal=0;run.room=idx;run.chapter=ar87ChapterForRoom(idx);run.roomTimer=0;run.hero.x=480;run.hero.y=480;run.hero.invuln=0;run.hero.hitFlash=0;run.hero.skillChoiceShieldTicks=0;if(typeof room09CancelRoot==='function')room09CancelRoot(run);run.hero.moving=false;run.hero.navCheck=0;run.hero.navX=480;run.hero.navY=480;run.hero.stuckCount=0;run.hero.attackAnim=0;delete run.hero.offhandSwing;delete run.hero.meleeMagicSlam;run.rageVisualActive=false;run.hero.attackFacing=run.hero.facing;run.hero.moveFacing=Math.PI/2;run.controls={x:0,y:0};run.hero.safeX=480;run.hero.safeY=480;run.pendingSpawns=[];run.room7Spores=[];run.room7SporeUid=0;run.room8TestComplete=false;run.room09State=null;run.roomPlan=ar87NewRoomPlan(idx);run.waveSpawnFlags=run.roomPlan.waves.map(()=>false);run.enemies=[];run.projectiles=[];run.cardSkillProjectiles=[];run.cardSkillZones=[];if(run.c17Motion||run.c17CastQueue){run.c17Motion=null;run.c17CastQueue=[];}run.cardSkillState??={galeAttacks:0,regenReadyAt:0,shieldReadyAt:0};run.hazards=[];run.effects=[];run.pendingStrikes=[];run.cooldowns={sword:0,lightning:0,flame:0};run.roomKills=0;run.spawned=0;run.bossPhase=1;run.bossSummoned=false;run.summonXpAwarded=0;run.voidSummons={p2:false,p3:false};run.voidRest=0;run.bossStartDelay=2;run.ogrePatterns={charge:5.5,shock:8};run.bossPatterns={charge:0,volley:9,aoe:12};run.cardPick=null;run.selectionLocked=false;logRun(run,`${idx+1}번 방 입장`);}
function hasRoom12Win(run){return !!(run?.room12BossCleared||run?.result?.win&&run.result.room===12||run?.history?.some(entry=>entry.win&&entry.room===12));}
// AR-54: permanent orb milestones are awarded only on a new expedition.
function orbMilestoneBonus(step,baseDefense){
 return {attack:step*.03,hp:step*10,defense:Math.min(.5,baseDefense+step*.01)};
}
function applyOrbMilestoneBonuses(run){
 const step=Math.min(6,Math.floor(run.ar35StartTotal/10));
 if(step<1)return;
 const bonus=run.collectionBonuses, orb=orbMilestoneBonus(step,bonus.defense);
 bonus.attack+=orb.attack;
 bonus.hp+=orb.hp;
 bonus.defense=orb.defense;
 run.hero.maxHp+=orb.hp;
 run.hero.hp=run.hero.maxHp;
}
function startExpedition(run,startIndex=0){
 if(![0,9].includes(startIndex))throw Error('ROOM_ENTRY_BLOCKED');
 if(startIndex===9&&!ar87CanStartChapter2())throw Error('CH2_LOCKED');
 const seed=run.seed,settings={...run.settings},history=[...(run.history||[])],maxKills=run.maxKills||0;
 Object.assign(run,createRun(seed));
 run.mode='campaign';run.campaignRuleVersion=AR87_CAMPAIGN_REV;
 run.ar24Recap=AR24Recap.fresh(false);run.settings=settings;run.history=history;run.maxKills=maxKills;
 run.room6BossCleared=history.some(h=>h.win&&h.room===6);
 run.rulesetVersion='REV2';run.schemaVersion=3;run.metaAtRunStart={...PROFILE_META.statLevels};
 run.collectionConversion=PROFILE_META.collection.equipped;
 if(run.collectionConversion){
  try{
   const [f,g]=run.collectionConversion.split(':').map(Number),l=AR91Store.read().levels[f]?.[g]||0;
   if(l)run.ar91ConversionLevel=l;
  }catch{}
 }
 for(const id of COLLECTION_STATS)run.collectionBonuses[id]=collectionBonus(id,collectionProgress(PROFILE_META.collection.counts[id]).level);
 run.hero.maxHp=AutoRogueRules.growthStats(run.metaAtRunStart).maxHp+run.collectionBonuses.hp;
 run.hero.hp=run.hero.maxHp;refreshRunStats(run);run.startRoomIndex=startIndex;
 AR35.snapshot(run);applyOrbMilestoneBonuses(run);ar87ApplyRunRelic(run);startRoom(run,startIndex);
 if(startIndex===9){
  run.combatLevel=4;run.combatXp=0;run.pendingLevelUps=3;run.scene='CARD';
  run.cardOffers=[];run.offeredCardIds=[];run.selectionStatus='offered';
 }
}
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
function settleCardSpend(run){
 if(run.pendingLevelUps>0){run.scene='CARD';run.selectionStatus='offered';}
 else if(run.pendingRoomClear){run.pendingRoomClear=false;run.scene='COMBAT';clearRoom(run);}
 else{run.scene='COMBAT';run.selectionStatus='none';run.hero.skillChoiceShieldTicks=60;}
}
function selectCard(run,id,{bonus=AR83_MASTER_BONUS}={}){
 if(run.rulesetVersion==='REV2'){
  const direct=AR83V2.direct(run), hadMaster=bonus&&AR83V2.masteryCount(run)>0;
  if(run.scene!=='CARD'||run.selectionLocked||run.pendingLevelUps<1||!(direct?AR83V2.legal(run):run.cardOffers).includes(id)||!validOffer(run,id))return false;
  run.cardsByRoom??={};run.chosenCardByRoom??={};
  const tx=`${run.runId}:level:${run.cardSelectionCount+1}`;
  if(run.acquiredCardTransactions?.includes(tx))return false;
  run.selectionLocked=true;run.acquiredCardTransactions??=[];run.acquiredCardTransactions.push(tx);
  if(id.startsWith('C'))run.cards.push(id);
  run.acquiredCardIds??=[];run.acquiredCardIds.push(id);
  run.cardSelectionCount++;run.pendingLevelUps--;run.selectionStatus='applied';
  if(id==='C04')run.weapons.lightning=true;
  if(id==='C07')run.weapons.flame=true;
  if(id==='C10'){run.hero.maxHp+=20;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+20)}
  applyCardGrowth(run,id);run.cardOffers=[];run.offeredCardIds=[];run.cardPick=null;
  run.selectionLocked=false;
  if(direct&&bonus&&!hadMaster&&AR83V2.masteryCount(run)>0)run.pendingLevelUps=Math.min(15,run.pendingLevelUps+2);
  if(run.pendingLevelUps>0&&!AR83V2.legal(run).length)run.pendingLevelUps=0;
  settleCardSpend(run);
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
// Pinned from public R1 ad64909. Do not source an in-progress R1 room from live tuning.
const LEGACY_ROOM_PLANS_R1=(()=>{
 const four=[{at:0,SKELETON_R4:4,BAT_R4:2,IMP_R4:2},{at:20,SKELETON_R4:3,BAT_R4:2,IMP_R4:2},{at:40,SKELETON_R4:3,BAT_R4:2,IMP_R4:2}];
 const ten=[{at:0,ABYSS_STALKER_R10:8,VOID_WATCHER_R10:5},{at:20,ABYSS_STALKER_R10:7,VOID_WATCHER_R10:6},{at:40,ABYSS_STALKER_R10:6,VOID_WATCHER_R10:7,RIFT_EXECUTIONER_R10:1}];
 for(const waves of [four,ten]){waves.forEach(Object.freeze);Object.freeze(waves);}
 const plans={3:{waves:four,scheduled:22,timerLimit:90},9:{waves:ten,scheduled:40,timerLimit:90},15:{waves:four,scheduled:22,timerLimit:90}};
 Object.values(plans).forEach(Object.freeze);
 return Object.freeze(plans);
})();
function ar87CopyRoomPlan(room,source,ruleVersion){
 return {room,ruleVersion,waves:source.waves.map(w=>({...w})),scheduled:source.scheduled,timerLimit:source.timerLimit||CONFIG.roomLimit};
}
function ar87NewRoomPlan(room){
 return ar87CopyRoomPlan(room,CONFIG.rooms[room],'AR87-v2.3.3');
}
function ar87RoomPlanValid(plan,run){
 if(!plan||plan.room!==run.room||!['R1','AR87-v2.3.3'].includes(plan.ruleVersion)
    ||!Number.isFinite(plan.timerLimit)||plan.timerLimit<=0||!Number.isSafeInteger(plan.scheduled)||plan.scheduled<1
    ||!Array.isArray(plan.waves)||!plan.waves.length||plan.waves.length!==run.waveSpawnFlags.length
    ||!run.waveSpawnFlags.every(flag=>typeof flag==='boolean'))return false;
 let total=0,last=-1;
 for(const wave of plan.waves){
  if(!wave||typeof wave!=='object'||Array.isArray(wave)||!Number.isFinite(wave.at)||wave.at<0||wave.at<last||wave.at>plan.timerLimit)return false;
  let size=0;
  for(const [type,count] of Object.entries(wave)){
   if(type==='at')continue;
   if(!Object.prototype.hasOwnProperty.call(CONFIG.foes,type)||!Number.isSafeInteger(count)||count<1)return false;
   size+=count;
  }
  if(size<1)return false;
  total+=size;last=wave.at;
 }
 return total===plan.scheduled;
}
function ar87RestoreRoomPlan(run){
 if(run.roomPlan==null&&['COMBAT','CARD'].includes(run.scene)){
  // The historic three-wave Room 11 snapshot retains its existing special-case rules.
  const source=LEGACY_ROOM_PLANS_R1[run.room]||(run.room===10?room11ConfigForRun(run):CONFIG.rooms[run.room]);
  run.roomPlan=ar87CopyRoomPlan(run.room,source,'R1');
 }
 if(run.roomPlan!=null&&!ar87RoomPlanValid(run.roomPlan,run))throw Error('ROOM_PLAN_INVALID');
}
function allScheduled(run){
 return run.waveSpawnFlags.length===roomConfigForRun(run).waves.length&&
  run.waveSpawnFlags.every(Boolean)&&run.pendingSpawns.length===0;
}
function roomConfigForRun(run){
 const config=run.room===10?room11ConfigForRun(run):CONFIG.rooms[run.room];
 if(run.mode==='tower')return {...config,...run.towerPlan};
 return run.roomPlan?({...config,...run.roomPlan}):config;
}
function spawnScheduled(run){const waves=roomConfigForRun(run).waves;for(let i=0;i<waves.length;i++){
 if(run.waveSpawnFlags[i])continue;
 if(run.mode==='tower'){
  const due=AR87TowerFloor.waveDue(run.towerPlan,{timer:run.roomTimer,flags:run.waveSpawnFlags,
   waveStarts:run.towerWaveStarts,pending:run.pendingSpawns.length,living:targetEnemies(run).length},i);
  if(!due)continue;
  run.towerWaveStarts[i]=run.roomTimer;
 }else if(run.roomTimer+1e-8<waves[i].at)continue;
 run.waveSpawnFlags[i]=true;
 for(const [type,n] of Object.entries(waves[i]))if(type!=='at')for(let k=0;k<n;k++)run.pendingSpawns.push(type);
 }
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
   run.effects.push({x:run.hero.x,y:run.hero.y,t:FX.original?.70:.95,life:FX.original?.70:.95,r9Source:{x:e.x,y:e.y},type:'regenHeal',healAmount:value,text:'+'+(Math.round(value*10)/10)});}
 }
 // Burst kills never create another burst. Kills from room-9 summons are unmodified.
 if(run.cards.includes('C22')&&e.dotRemaining>0&&tag!=='burnBurst'){
  const damage=28*(run.cards.includes('C08')?1.5:1)*0.5;
  run.effects.push({x:e.x,y:e.y,t:.40,life:.40,type:'burnBurstFx',radius:CARD_DEV_TUNING.burstRadius});
  const targets=targetEnemies(run).filter(x=>x.id!==e.id&&Math.hypot(x.x-e.x,x.y-e.y)<=CARD_DEV_TUNING.burstRadius+x.radius);
  for(const target of targets)hurtEnemy(run,target,damage,'burnBurst');
 }
}

function hurtHero(run,raw,type='enemy',g37Id=null,ownerType=null){if(run.mode==='tower')raw*=run.towerPlan.scale.damage;let h=run.hero;if((h.skillChoiceShieldTicks||0)>0||h.invuln>0||run.scene!=='COMBAT')return false;if(g37Block(run,g37Id))return false;let dmg=Math.max(1,Math.round(raw*Math.max(.01,AutoRogueRules.growthStats(activeLevels(run)).defenseMultiplier-(run.collectionBonuses?.defense||0)-(rageActive(run)?.05:0))*(run.cards.includes('C11')?.85:1)*(run.cards.includes('C16')?.85:1)));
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
  }const hpBefore=h.hp;h.hp=Math.max(0,h.hp-dmg);if(h.hp===0)AR24Recap.lethal(run,hpBefore,h.hp,type,ownerType);run.effects.push({type:'heroDamageNumber',t:HERO_DAMAGE_NUMBER_LIFE,text:'-'+Math.ceil(hpBefore-h.hp)});h.invuln=.65;h.hitFlash=.08;ar98AddFx(run,{type:'ar98HurtBorder',t:.2,life:.2});run.heroDamageTaken+=dmg;run.heroHits++;run.effects.push({x:h.x,y:h.y,t:.32,type:'heroHit',text:'-'+dmg,sourceType:type});if(type!=='impBolt')run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:'hit_player_fire',sourceType:type});logRun(run,`${type} 피해 ${dmg}`);return true;}
const DAMAGE_NUMBER_LIFE=.8;
const damageNumbersByRun=new WeakMap();
function recordEnemyDamage(run,enemy,damage,critical,centerImpact){
 const numbers=damageNumbersByRun.get(run)??[];
 const recent=numbers.filter(number=>number.id===enemy.id&&number.t>DAMAGE_NUMBER_LIFE-.28).length;
 numbers.push({id:enemy.id,x:enemy.x,y:enemy.y,head:unitDrawSize(enemy)*.9+26,
  lane:[0,-1,1,-2,2][recent%5],damage:Number(damage.toFixed(1)),critical,centerImpact,strong:false,t:DAMAGE_NUMBER_LIFE});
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
 r9Update(run);
 const active=rageActive(run);
 if(FX.original&&active&&!run.rageVisualActive)finisherFx(run,'rage',{x:run.hero.x,y:run.hero.y});
 run.rageVisualActive=active;
}
function drawsCritical(run,damage,random=Math.random,rage=rageActive(run)){
 const chance=Math.min(HERO_MAX_CRIT_CHANCE,HERO_BASE_CRIT_CHANCE+(run.collectionBonuses?.critChance||0)+(rage?.05:0));
 return damage>0&&chance>0&&random()<chance;
}
function hurtEnemy(run,e,value,tag,centerImpact=false,modifier=1,strongVisual=false){if(!e||e.dead||e.hp<=0)return false;let dmg=Math.max(0,value)*(1+(run.collectionBonuses?.attack||0))*(1+.05*(run.fallbackCardRanks?.F01||0));
 const flameFixed=tag==='rageFlame';
 const rage=rageActive(run)&&!['burn','fireWall','burnBurst'].includes(tag);
 if(rage)dmg*=3.0;
 if(tag==='collectionArrowHit'&&conversionDevSpec(run)?.index===0)dmg=Math.max(0,dmg-10);
 if(tag==='collectionHit'&&conversionDevSpec(run)?.index===1)dmg=Math.max(0,dmg-7);
 dmg=flameFixed?value:AutoRogueRules.attackDamage(dmg,activeLevels(run),modifier);
 const critical=drawsCritical(run,dmg,Math.random,rage);
 if(critical)dmg*=Math.min(HERO_MAX_CRIT_MULTIPLIER,HERO_BASE_CRIT_MULTIPLIER+(run.collectionBonuses?.critDamage||0)+(rage?.15:0));
 if(run.relicAtStart?.stat==='damage'&&AR87_RELIC_PLAYER_DAMAGE.has(tag))dmg*=1+run.relicAtStart.value;
 if(globalThis.AR90DamageMultiplier)dmg*=globalThis.AR90DamageMultiplier(run,tag);
 recordEnemyDamage(run,e,dmg,critical,centerImpact);
 const hpBefore=e.hp;e.hp=Math.max(0,e.hp-dmg);if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureHit(run,e,hpBefore);AR24Recap.record(run,hpBefore,e.hp,tag);run.damageDealt+=dmg;
 const strong=critical||strongVisual;
 const number=damageNumbersByRun.get(run)?.at(-1);if(number)number.strong=strong;
 e.hitFlash=strong?.10:.08;e.ar98StrongHit=strong;e.ar98HitAngle=Math.atan2(e.y-run.hero.y,e.x-run.hero.x);
 if(e.ar98HitAt!==run.playtime){e.ar98HitAt=run.playtime;if(rageActive(run))r9Emit(run,'ember',.2,{x:e.x,y:e.y});ar98AddFx(run,{type:'ar98Hit',unitId:e.id,x:e.x,y:e.y,t:strong?.15:.12,life:strong?.15:.12,strong,tag,family:conversionDevSpec(run)?.index,grade:conversionDevSpec(run)?.grade,angle:e.ar98HitAngle,color:conversionDevSpec(run)?.color||'#c8ecff'});}
 else if(strong){const fx=run.effects.find(f=>f.type==='ar98Hit'&&f.unitId===e.id);if(fx){fx.strong=true;fx.t=fx.life=.15;}}
 if(e.hp<=0){e.dead=true;
 ar98AddFx(run,{type:'ar98Dust',x:e.x,y:e.y,t:.25,life:.25});
 if(e.type===ROOM12_BOSS&&run.ar90?.k==='hall'&&typeof ar98ClearHarpyFx==='function')ar98ClearHarpyFx(run,'boss-death');
 run.totalKills++;run.roomKills++;grantBossCollection(run,e);grantMobCollection(run,e);addKillExperience(run,e);
  if(e.type==='SPORELING_R7'&&(run.room===6||(run.room===8&&e.room09Minion===true)))createRoom07Spore(run,e);
  if(run.room===8&&e.room09Minion===true)room09OnMinionDeath(run,e);
  // Cosmetic death animation sourced from original sprite JSON; no additional damage/reward/RNG.
  if(e.type==='MYCO_WEAVER_R9'){cancelRoom09Cast(run,'boss-death');room09CleanupSummons(run,'boss-death');if(typeof room09CancelRoot==='function')room09CancelRoot(run);}
  const life=.25;
  if(e.type!=='MYCO_WEAVER_R9'){const fx={x:e.x,y:e.y,t:life,life,type:'spriteDeath',unitType:e.type};if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureDeath(run,e,fx);run.effects.push(fx);}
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

// Cosmetic queue only: never consumes combat RNG or evicts simulation state.
function ar98AddFx(run,fx){if(run.effects.length<60)run.effects.push(fx);}
