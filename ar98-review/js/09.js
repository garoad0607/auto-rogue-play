
// REV2 production growth integration. Currency and active run share one persisted profile snapshot.
const PROFILE_SAVE_KEY = 'auto_rogue_profile_v04_rev2';
const PRE_MERGE_PROFILE_KEY = 'auto_rogue_profile_pre_room11_review18';
const DEV_BUILD_INFO=Object.freeze({revision:'ROOM12_INTEGRATED_20261113',storageScope:'PRODUCTION_PROFILE',room10XpApproval:'APPROVED_XP01',skillDetailApproval:'PENDING',c17MotionDesignApproved:true,c17RuntimeArtApproval:'PENDING',c17ActualGameVisualQA:'NOT_RUN'});

const META_STATS = Object.keys(AutoRogueRules.STATS);
const COLLECTION_BOSSES=[
 {room:3,type:'BOSS_WATCHER',rare:0,legendary:0},
 {room:6,type:'VOID_LORD',rare:45,legendary:0},
 {room:9,type:'MYCO_WEAVER_R9',rare:45,legendary:5},
 {room:12,type:'RIFT_WARDEN_R12',rare:45,legendary:10},
 {room:15,type:'BOSS_WATCHER',rare:60,legendary:15,cardBuckets:300},
 {room:18,type:'VOID_LORD',rare:80,legendary:20,cardBuckets:350,statDrops:2}
];
const COLLECTION_FAMILY_COUNT=4;
const COLLECTION_CARD_BUCKETS=250;
const COLLECTION_LEGENDARY_ROOMS=COLLECTION_BOSSES.filter(boss=>boss.legendary).map(boss=>boss.room);
const LEGACY_COLLECTION_PITY_INDEX={9:1,12:3};
const COLLECTION_STAT_LABELS={
 attack:'공격력',hp:'최대 HP',defense:'받는 피해 감소',move:'이동속도',cooldown:'자동 스킬 쿨타임 감소',critChance:'치명타 확률',critDamage:'치명타 피해'
};
const COLLECTION_STATS=Object.keys(COLLECTION_STAT_LABELS);
const HERO_BASE_CRIT_CHANCE=.05;
const HERO_BASE_CRIT_MULTIPLIER=1.5;
const HERO_MAX_CRIT_CHANCE=.5;
const HERO_MAX_CRIT_MULTIPLIER=2;
const COLLECTION_PITY=90;
const COLLECTION_DUPLICATE_CRYSTALS=[5,15,50];
function collectionCount(value){return Number.isSafeInteger(value)&&value>=0?value:0}
function sanitizeCollection(value){
 const owned=Array.from({length:COLLECTION_FAMILY_COUNT},(_,i)=>[0,1,2].map(grade=>value?.owned?.[i]?.[grade]===true));
 // Only unused progress from the old legendary-eligible rooms moves to the shared counter.
 globalThis.AR91Store?.merge(owned);
 const legacyProgress=Object.values(LEGACY_COLLECTION_PITY_INDEX).reduce((total,index)=>{
  return total+(owned[index][2]?0:Math.min(COLLECTION_PITY,collectionCount(value?.kills?.[index])));
 },0);
 const pityProgress=owned.every(grades=>grades[2])?0:
  Math.min(COLLECTION_PITY-1,collectionCount(value?.pityProgress??legacyProgress));
 const pendingStats=Array.isArray(value?.pendingStats)?COLLECTION_STATS.filter(id=>value.pendingStats.includes(id)&&collectionCount(value?.counts?.[id])>0):[];
 const equipped=typeof value?.equipped==='string'&&/^[0-3]:[0-2]$/.test(value.equipped)?value.equipped:null;
 return {
  counts:Object.fromEntries(COLLECTION_STATS.map(id=>[id,collectionCount(value?.counts?.[id])])),
  owned,
  unread:value?.unread===true,
  ...(pendingStats.length?{pendingStats}:{}),
   pendingConversions:Array.isArray(value?.pendingConversions)?[...new Set(value.pendingConversions.filter(key=>typeof key==='string'&&/^[0-3]:[0-2]$/.test(key)&&owned[key[0]][key[2]]))]:[],
  pityProgress,
  equipped:equipped&&owned[equipped[0]][equipped[2]]?equipped:null
 };
}
function collectionProgress(count){
 const goals=[0,5,10,20,35,55,80];
 const stages=goals.length-1;
 if(count<80){
  const level=goals.findIndex(goal=>goal>count)-1;
  return {level,last:goals[level],next:goals[level+1]};
 }
 const threshold=n=>80+5*n*(n+11)/2;
 let extra=Math.floor((Math.sqrt(121+8*(count-80)/5)-11)/2);
 if(threshold(extra)>count)extra--;
 if(threshold(extra+1)<=count)extra++;
 return {level:stages+extra,last:threshold(extra),next:threshold(extra+1)};
}
function collectionBonus(id,level){
 if(id==='hp')return level;
 if(id==='defense')return Math.min(.5,level*.002);
 if(id==='cooldown')return Math.min(.5,level*.001);
 if(id==='critChance')return Math.min(HERO_MAX_CRIT_CHANCE-HERO_BASE_CRIT_CHANCE,level*.0075);
 if(id==='critDamage')return Math.min(HERO_MAX_CRIT_MULTIPLIER-HERO_BASE_CRIT_MULTIPLIER,level*.02);
 return level*.002;
}
const COLLECTION_DROP_HOLD=.48;
const COLLECTION_DROP_PULL=.42;
const COLLECTION_DROP_FLASH=.22;
const COLLECTION_DROP_LIFE=COLLECTION_DROP_HOLD+COLLECTION_DROP_PULL+COLLECTION_DROP_FLASH;
function rollCollectionStat(collection,random){
 const stat=COLLECTION_STATS[Math.floor(random()*COLLECTION_STATS.length)];
 const before=collection.counts[stat];
 collection.counts[stat]=Math.min(Number.MAX_SAFE_INTEGER,before+1);
 if(collection.counts[stat]>before){
  const pending=collection.pendingStats??=[];
  if(!pending.includes(stat))pending.push(stat);
 }
 return stat;
}
function grantMobCollection(run,enemy,random=Math.random){
 if(run.scene!=='COMBAT'||run.r12Prototype||run.mode==='tower'||COLLECTION_BOSSES.some(boss=>boss.type===enemy.type)
  ||enemy.room09Minion||enemy.type===ROOM12_ADD||enemy.type.startsWith('SUMMON_'))return;
 const chance=isOperationalEliteOrBoss(enemy)?.15:.02;
 if(random()>=chance)return;
 const collection=sanitizeCollection(PROFILE_META.collection);
 const stat=rollCollectionStat(collection,random);
 const counts=((run.mobCollectionCounts??={})[run.room+1]??={});
 counts[stat]=Math.min(Number.MAX_SAFE_INTEGER,collectionCount(counts[stat])+1);
 collection.unread=true;
 PROFILE_META.collection=collection;
 run.effects.push({type:'collectionDrop',x:enemy.x,y:enemy.y,t:COLLECTION_DROP_LIFE,notifyStat:stat});
}
function grantBossCollection(run,enemy,random=Math.random){
 if(run.r12Prototype||run.scene!=='COMBAT'||run.mode==='tower')return;
 const room=run.room+1;
 const boss=COLLECTION_BOSSES.find(candidate=>candidate.room===room&&candidate.type===enemy.type);
 if(!boss||run.collectionRewards?.[room]||run.ar87BossDrop)return;
 const collection=sanitizeCollection(PROFILE_META.collection);
 const stats=Array.from({length:boss.statDrops??1},()=>rollCollectionStat(collection,random));
 const missingLegendary=collection.owned.flatMap((grades,index)=>grades[2]?[]:[index]);
 if(boss.legendary&&missingLegendary.length)collection.pityProgress++;
 const pity=collection.pityProgress>=COLLECTION_PITY;
 // Grade rates are per boss kill. A guaranteed drop replaces the normal roll.
 const roll=pity?0:Math.floor(random()*1000);
 const grade=pity||roll<boss.legendary?2:
  roll<boss.legendary+boss.rare?1:roll<(boss.cardBuckets??COLLECTION_CARD_BUCKETS)?0:null;
 let family=null,crystals=0;
 if(grade!==null){
  family=pity?missingLegendary[Math.floor(random()*missingLegendary.length)]:Math.floor(random()*COLLECTION_FAMILY_COUNT);
  if(collection.owned[family][grade])crystals=COLLECTION_DUPLICATE_CRYSTALS[grade];
  else if(grade===2)collection.pityProgress=0;
   if(!collection.owned[family][grade])collection.pendingConversions.push(family+':'+grade);
  collection.owned[family][grade]=true;
 }
 collection.unread=true;
 const reward={stats,family,grade,pity,crystals};
 if(ar87CampaignRules(run)){
  run.ar87BossDrop={room,collection,reward};
  return;
 }
 (run.collectionRewards??={})[room]=reward;
 PROFILE_META.collection=collection;
 PROFILE_META.abyssCrystal=Math.min(Number.MAX_SAFE_INTEGER,PROFILE_META.abyssCrystal+crystals);
 run.effects.push({type:'collectionDrop',x:enemy.x,y:enemy.y,t:COLLECTION_DROP_LIFE});
}
function defaultMeta(){return {schemaVersion:3,abyssCrystal:0,statLevels:emptyLevels(),purchasedUpgradeIds:[],collection:sanitizeCollection()}}
let PROFILE_META=defaultMeta();
function sanitizeMeta(value){const result={...defaultMeta(),...(value||{})};result.abyssCrystal=Number.isSafeInteger(result.abyssCrystal)&&result.abyssCrystal>=0?result.abyssCrystal:0;result.statLevels={...defaultMeta().statLevels};for(const id of META_STATS){const l=value?.statLevels?.[id];result.statLevels[id]=Number.isInteger(l)&&l>=0&&l<=AutoRogueRules.MAX_META_LEVEL?l:0;}result.purchasedUpgradeIds=Array.isArray(value?.purchasedUpgradeIds)?[...new Set(value.purchasedUpgradeIds.filter(s=>typeof s==='string'))]:[];result.collection=sanitizeCollection(value?.collection);if(value?.ar35!=null)result.ar35=AR35.sanitized(value.ar35);return result}
function emptyLevels(){return {attack:0,hp:0,defense:0,move:0,cooldown:0,attackSpeed:0}}
function activeLevels(run){return run?.metaAtRunStart||emptyLevels()}
function runMoveSpeed(run){const bonus=(run.cards?.includes('C12') ? .15 : 0)+.04*(run.fallbackCardRanks?.F03||0)+(run.collectionBonuses?.move||0);return AutoRogueRules.movementSpeed(activeLevels(run),bonus)*(run.relicAtStart?.stat==='move'?1+run.relicAtStart.value:1)}
function refreshRunStats(run){run.hero.speed=runMoveSpeed(run);return run}
function cardData(id){return CONFIG.cards.find(c=>c.id===id)||AutoRogueRules.FALLBACK.find(c=>c.id===id)||null}
function validOffer(run,id){
 const f=AutoRogueRules.FALLBACK.find(x=>x.id===id);
 if(f)return (run.fallbackCardRanks?.[id]||0)<f.limit;
 const card=CONFIG.cards.find(x=>x.id===id);
 if(!card||run.cards.includes(id))return false;
 if(card.tier>0&&(run.rulesetVersion!=='REV2'||!Array.isArray(card.requiresAll)||!card.requiresAll.every(req=>run.cards.includes(req))))return false;
 if((id==='C05'||id==='C06')&&!run.weapons.lightning)return false;
 if((id==='C08'||id==='C09')&&!run.weapons.flame)return false;
 if(id==='C04'&&run.weapons.lightning)return false;
 if(id==='C07'&&run.weapons.flame)return false;
 return true;
}
function offerLevelCards(run){
 const chosen=[],pool=ids=>ids.filter(x=>validOffer(run,x)&&!chosen.includes(x));
 const take=(ids,priority=false)=>{const p=pool(ids);
  // An advanced card in a preferred slot is not a guaranteed evolution reward.
  // Defer it to the global equal-weight draw while other valid choices remain.
  if(priority&&p.length&&p.every(id=>cardData(id)?.tier>0)&&pool(CONFIG.cards.map(c=>c.id)).some(id=>!p.includes(id)))return false;
  if(p.length){chosen.push(p[Math.floor(rand(run)*p.length)]);return true;}return false;};
 take(['C01','C02','C03',...(run.weapons.lightning?['C05','C06']:[]),...(run.weapons.flame?['C08','C09']:[]),'C13','C17','C18',...(run.weapons.lightning?['C14','C19','C20']:[]),...(run.weapons.flame?['C15','C21','C22']:[])],true);
 take(['C04','C07',...(run.weapons.lightning?['C05','C06','C14','C19','C20']:[]),...(run.weapons.flame?['C08','C09','C15','C21','C22']:[])],true);
 // Leave a global draw when a finisher is eligible, even when all preferred groups have choices.
 if(!FINISHER_CARDS.some(card=>validOffer(run,card.id)))take(['C10','C11','C12','C16','C23','C24'],true);
 const all=CONFIG.cards.map(x=>x.id);
 while(chosen.length<3&&take(all)){}
 while(chosen.length<3&&take(['F01','F02','F03'])){}
 if(chosen.length!==3||new Set(chosen).size!==3)throw Error('CARD_POOL_UNDERFLOW');
 // Shuffle only the presentation order using the run RNG.
 for(let i=chosen.length-1;i>0;i--){const j=Math.floor(rand(run)*(i+1));[chosen[i],chosen[j]]=[chosen[j],chosen[i]];}
 return chosen;
}
const ROOM10_XP_APPROVAL=Object.freeze({status:'APPROVED',policy:'ROOM10_XP-01',approvedAt:'2026-11-11',historicalBackpay:'UNSPECIFIED_NOT_APPLIED',values:Object.freeze({ABYSS_STALKER_R10:11,VOID_WATCHER_R10:13,RIFT_EXECUTIONER_R10:40})});
const ROOM11_KILL_XP=Object.freeze({
 RIFT_RUSHER_R11:12,
 RIFT_ARCANIST_R11:15,
 RIFT_BULWARK_R11:50
});
const CHAPTER3_START=12;
const CHAPTER3_SIZE=6;
const CHAPTER3_STATS={hp:2.5,damage:2,speed:1.2,attackSpeed:1.2,xp:1.5};
const chapter3Foes=new Map();
function isChapter3Room(index){return index>=CHAPTER3_START&&index<CHAPTER3_START+CHAPTER3_SIZE;}
function sourceRoomIndex(index){return isChapter3Room(index)?index-CHAPTER3_START:index;}
function enemyConfig(run,type){
 if(run.mode==='tower'){
  const foe=CONFIG.foes[type], scale=run.towerPlan.scale;
  if(!foe)throw Error('TOWER_FOE_UNKNOWN_'+type);
  return {...foe,hp:foe.hp*scale.hp,speed:foe.speed*scale.speed,interval:foe.interval/scale.attackSpeed,
   ...(Number.isFinite(foe.dashSpeed)?{dashSpeed:foe.dashSpeed*scale.speed}:{}),
   ...(Number.isFinite(foe.chargeSpeed)?{chargeSpeed:foe.chargeSpeed*scale.speed}:{})};
 }
 const base=CONFIG.foes[type];
 if(!isChapter3Room(run.room))return base;
 if(!chapter3Foes.has(type)){
  const m=CHAPTER3_STATS;
  chapter3Foes.set(type,{...base,hp:base.hp*m.hp,damage:base.damage*m.damage,speed:base.speed*m.speed,interval:base.interval/m.attackSpeed});
 }
 return chapter3Foes.get(type);
}
function xpForEnemy(type){
 if(type===ROOM12_ADD)return 4;
 if(Object.hasOwn(ROOM11_KILL_XP,type))return ROOM11_KILL_XP[type];
 if(Object.prototype.hasOwnProperty.call(ROOM10_XP_APPROVAL.values,type))return ROOM10_XP_APPROVAL.values[type]??0;
 if(['BOSS_WATCHER','VOID_LORD'].includes(type))return 0;
 if(type==='SPORELING_R7')return 8;
 if(type==='FUNGAL_GUARD_R7')return 12;
 // ROOM08 provisional kill XP (REV2 balance proposal).
 if(type==='ROOT_HUNTER_R8')return 9;
 if(type==='FUNGAL_SENTRY_R8')return 11;
 if(type==='RIFT_BREAKER_R8')return 17;
 if(type==='SUMMON_SLIME'||type==='SUMMON_IMP')return 2;
 if(type.startsWith('ELITE_OGRE'))return 24;
 if(type.startsWith('SKELETON'))return 8;
 if(type.startsWith('BAT'))return 5;
 if(type.startsWith('IMP'))return 9;
 if(type.startsWith('SLIME'))return 4;
 return 0;
}
function addKillExperience(run,e){
 if(run.rulesetVersion!=='REV2')return 0;
 if(ROOM10_XP_APPROVAL.status==='PENDING'&&Object.prototype.hasOwnProperty.call(ROOM10_XP_APPROVAL.values,e.type)){run.pendingRoom10XpKills??={};run.pendingRoom10XpKills[e.type]=(run.pendingRoom10XpKills[e.type]||0)+1;}
 let points=(e.room09Minion===true?0:xpForEnemy(e.type))*(isChapter3Room(run.room)?CHAPTER3_STATS.xp:1);
 if(e.type==='SUMMON_SLIME'||e.type==='SUMMON_IMP'){const remain=Math.max(0,(isChapter3Room(run.room)?18:12)-(run.summonXpAwarded||0));points=Math.min(points,remain);run.summonXpAwarded=(run.summonXpAwarded||0)+points;}
 if(run.combatLevel>=16)return 0;
 run.combatXp+=points;run.xpEarned=(run.xpEarned||0)+points;
 return points;
}
function processLevelThresholds(run){
 if(run.rulesetVersion!=='REV2')return;
 while(run.combatLevel<16&&run.combatXp>=AutoRogueRules.xpToNext(run.combatLevel)){
  run.combatXp-=AutoRogueRules.xpToNext(run.combatLevel);run.combatLevel++;run.pendingLevelUps++;logRun(run,`전투 레벨업 Lv.${run.combatLevel}`);
 }
 if(run.combatLevel>=16)run.combatXp=0;
}
function applyCardGrowth(run,id){
 r9CardAcquire(run,id);
 if(id==='F01'||id==='F02'||id==='F03'){
  run.fallbackCardRanks??={F01:0,F02:0,F03:0};run.fallbackCardRanks[id]++;
  if(id==='F02'){run.hero.maxHp+=10;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+10)}
  if(id==='F03')refreshRunStats(run);
 }
 if(id==='C12')refreshRunStats(run);
}
const ar85RewardContexts=new WeakMap();
function roomCrystalReward(run){
 const rewardMeta=ar85RewardContexts.get(run)||PROFILE_META;
 const quantity=run.room===9&&ar87CampaignRules(run)?36:AutoRogueRules.ROOM_CRYSTALS[run.room];
 if(!Number.isInteger(quantity)||quantity<=0)return 0;
 const transaction=`${run.runId}:room:${run.room+1}`;
 run.claimedRoomRewards??=[];
 if(run.claimedRoomRewards.includes(transaction))return 0;
 run.claimedRoomRewards.push(transaction);
 rewardMeta.abyssCrystal+=quantity;
 run.crystalsEarned=(run.crystalsEarned||0)+quantity;
 run.lastRoomCrystal=quantity;
 return quantity;
}
function buyPermanentStat(id,expectedLevel){
 if(!META_STATS.includes(id))return {ok:false,reason:'스탯 오류'};
 const outcome=AutoRogueRules.buyUpgrade(PROFILE_META,id,expectedLevel);
 if(!outcome.changed)return {ok:false,reason:outcome.reason};
 const before=PROFILE_META;PROFILE_META=outcome.meta;
 // Lobby/result may be represented by active run or saved run, but never change the run snapshot.
 const target=RUN.scene==='TITLE'&&SAVED_RUN?SAVED_RUN:RUN;
 const written=target.r12Prototype?{ok:false}:storeSave(target);
 if(!written.ok){PROFILE_META=before;return {ok:false,reason:'저장 실패'}}
 // Keep existing lobby/result balances in sync without rebuilding the scene or closing the growth dialog.
 refreshCrystalBalanceViews();
 return {ok:true,cost:outcome.cost};
}
function refreshCrystalBalanceViews(){
 const balance=String(PROFILE_META.abyssCrystal);
 document.querySelectorAll('[data-abyss-balance]').forEach(el=>{el.textContent=balance;});
 refreshGrowthEntrance();
}


const AR83_MASTER_BONUS=true;
const AR83V2=(()=>{
 const lanes=[[['C01','C02','C03'],['C13','C17','C18'],['C25']],[['C04','C05','C06'],['C14','C19','C20'],['C26']],[['C07','C08','C09'],['C15','C21','C22'],['C27']],[['C10','C11','C12'],['C16','C23','C24'],['C28']]];
 const mastered=(run,ids)=>ids.every(id=>run.cards.includes(id));
 const masteryCount=run=>lanes.filter(l=>mastered(run,l[0])).length;
 const rows=run=>lanes.flatMap((lane,col)=>lane.map((ids,tier)=>{
  const next=ids.find(id=>!run.cards.includes(id));
  return {col,tier,ids,next,master:!next,locked:tier>0&&!lane.slice(0,tier).every(group=>mastered(run,group)),
   level:ids.filter(id=>run.cards.includes(id)).length+(col===0&&tier===0?1:0)};
 }));
 const fallback=run=>['F01','F02','F03'].filter(id=>validOffer(run,id));
 const nextCards=run=>rows(run).filter(r=>r.next&&!r.locked&&validOffer(run,r.next))
  .sort((a,b)=>a.tier-b.tier||a.col-b.col).map(r=>r.next);
 const legal=run=>{const next=nextCards(run);return next.length?next:fallback(run);};
 const direct=run=>run.rulesetVersion==='REV2'&&run.scene==='CARD'&&!run.cardOffers.length;
 const shadow=run=>[...nextCards(run),...fallback(run)].slice(0,3);
 function cloneForStore(run){
  if(!direct(run)||run.pendingLevelUps<1)return run;
  const cardOffers=shadow(run);
  if(cardOffers.length!==3)throw Error('AR83_V51_FALLBACK_UNAVAILABLE');
  return {...run,cardOffers,offeredCardIds:[]};
 }
 return {rows,masteryCount,legal,direct,cloneForStore,shadow};
})();
