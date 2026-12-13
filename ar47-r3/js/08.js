
/* AUTO ROGUE v0.4 REV2 -- portable pure policy helpers.
   Production integration requires transactional persistence, deterministic RNG,
   combat enemy-death event wiring, and legacy ruleset migration. */
(function(root,factory){const value=factory();if(typeof module==='object'&&module.exports)module.exports=value;root.AutoRogueRules=value;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const STATS=Object.freeze({
 attack:{label:'공격 숙련',base:8,unit:0.2,effect:'공격 피해',description:'레벨당 적중 피해 +0.2'},
 hp:{label:'생명력',base:6,unit:5,effect:'최대 HP',description:'원정 시작 시 최대·현재 HP'},
 defense:{label:'방어 숙련',base:10,unit:1,effect:'받는 피해 감소',description:'무적 검사 후 곱연산'},
 move:{label:'기동 숙련',base:9,unit:1,effect:'이동속도',description:'WASD · 방향키 · 조이스틱'},
 cooldown:{label:'전술 숙련',base:12,unit:0.8,effect:'번개·화염 쿨타임 감소',description:'번개 · 화염 / 기본 공격 제외'},
 attackSpeed:{label:'공격 속도',base:8,unit:0.25,effect:'기본 공격 속도 증가',description:'회전검 및 계열 변환 기본 공격'}
});
const MAX_META_LEVEL=100;
const GROWTH_LEVELS=[10,20,40,60,80,100];
const GROWTH_EFFECTS={
 hp:[37.5,43.75,50.75,56.25,60,62.5],
 defense:[7.5,8.75,10.15,11.25,12,12.5],
 move:[7.5,8.75,10.15,11.25,12,12.5],
 cooldown:[6,26/3,14,58/3,74/3,30]
};
function growthBonus(id,level){
 if(!Object.hasOwn(STATS,id)||!assertInt(level,0,MAX_META_LEVEL))throw new Error('invalid growth level');
 if(id==='attack'||id==='attackSpeed')return level*STATS[id].unit;
 if(level<=10)return STATS[id].unit*(Math.min(5,level)+Math.max(0,level-5)*0.5);
 const upper=GROWTH_LEVELS.findIndex(boundary=>level<=boundary);
 const effects=GROWTH_EFFECTS[id];
 if(level===GROWTH_LEVELS[upper])return effects[upper];
 const lowerLevel=GROWTH_LEVELS[upper-1];
 const fraction=(level-lowerLevel)/(GROWTH_LEVELS[upper]-lowerLevel);
 return effects[upper-1]+(effects[upper]-effects[upper-1])*fraction;
}
const ROOM_CRYSTALS=Object.freeze([8,10,14,18,24,30,32,36,42,null,40,60,40,45,65,50,55,80]);
const ROOM_NAMES=Object.freeze(['폐허 입구','오염된 회랑','심연 제단','망각의 서고','균열 감옥','공허의 심장','오염의 군락','뿌리 침식 회랑','균핵 직조실']);
const ENEMY_XP=Object.freeze({slime:4,bat:5,skeleton:8,imp:9,elite:24,summon:2,boss:0});
const CARDS=Object.freeze([
 {id:'C01',name:'강화 회전검',group:'sword',kind:'damage',desc:'회전검 피해 +40%',icon:'⚔'},
 {id:'C02',name:'확장 날',group:'sword',kind:'range',desc:'회전검 공격 반경 +25%',icon:'✦'},
 {id:'C03',name:'이중 회전',group:'sword',kind:'extra',desc:'0.25초 뒤 60% 추가타',icon:'✧'},
 {id:'C04',name:'번개 구체 획득',group:'lightning',kind:'unlock',desc:'번개 구체 Lv.1 획득',icon:'ϟ'},
 {id:'C05',name:'전류 증폭',group:'lightning',kind:'damage',desc:'번개 기본 피해 +35%',icon:'ϟ'},
 {id:'C06',name:'연쇄 확산',group:'lightning',kind:'target',desc:'번개 연쇄 대상 +2',icon:'ϟ'},
 {id:'C07',name:'화염 파동 획득',group:'flame',kind:'unlock',desc:'화염 파동 Lv.1 획득',icon:'♨'},
 {id:'C08',name:'화염 압축',group:'flame',kind:'damage',desc:'화염 즉시 피해 +50%',icon:'♨'},
 {id:'C09',name:'장기 연소',group:'flame',kind:'dot',desc:'연소 지속시간 +2초',icon:'♨'},
 {id:'C10',name:'급속 회복',group:'common',kind:'hp',desc:'최대/현재 HP +20',icon:'♥'},
 {id:'C11',name:'경량 갑주',group:'common',kind:'defense',desc:'받는 피해 -15%',icon:'⬡'},
 {id:'C12',name:'신속한 발',group:'common',kind:'move',desc:'이동속도 +15%',icon:'➤'},
 {"id":"C13","name":"회전 안정","group":"sword","kind":"tier1","desc":"회전검 공격 주기 -8% · 공격력 +5%","icon":"⚔","tier":1,"requiresAll":["C01","C02","C03"]},
 {"id":"C14","name":"전도 개선","group":"lightning","kind":"tier1","desc":"연쇄 탐색 거리 +15% · 공격력 +10%","icon":"⚡","tier":1,"requiresAll":["C04","C05","C06"]},
 {"id":"C15","name":"잔열 강화","group":"flame","kind":"tier1","desc":"연소 피해 +25%","icon":"🔥","tier":1,"requiresAll":["C07","C08","C09"]},
 {"id":"C16","name":"방어 균형","group":"common","kind":"tier1","desc":"받는 피해 추가 -15%","icon":"🛡","tier":1,"requiresAll":["C10","C11","C12"]},
 {"id":"C17","name":"검풍 방출","group":"sword","desc":"회전검 기본 공격 3회마다 검기 1발 · 검기 피해 60%","icon":"➶","tier":1,"requiresAll":["C01","C02","C03"],"kind":"tier1"},
 {"id":"C18","name":"균열 절단","group":"sword","desc":"정예·보스 대상 회전검 피해 +20%","icon":"⛓","tier":1,"requiresAll":["C01","C02","C03"],"kind":"tier1"},
 {"id":"C19","name":"잔류 전하","group":"lightning","desc":"번개 적중 시 5초 표식 · 다음 번개 또는 희귀 감전탄 피해 +20%","icon":"⊕","tier":1,"requiresAll":["C04","C05","C06"],"kind":"tier1"},
 {"id":"C20","name":"분열 낙뢰","group":"lightning","desc":"마지막 연쇄 타격 시 주변 적 1명 추가 · 기존 피해 50%","icon":"✧","tier":1,"requiresAll":["C04","C05","C06"],"kind":"tier1"},
 {"id":"C21","name":"화염 장벽","group":"flame","desc":"화염 파동 사용 시 전방 2초간 화염 지대 (0.5초마다 기본 피해 10)","icon":"▥","tier":1,"requiresAll":["C07","C08","C09"],"kind":"tier1"},
 {"id":"C22","name":"폭연","group":"flame","desc":"연소 상태 적 처치 시 범위 폭발 · 화염 즉시 피해의 50%","icon":"✹","tier":1,"requiresAll":["C07","C08","C09"],"kind":"tier1"},
 {"id":"C23","name":"전투 재생","group":"common","desc":"적 처치 시 최대 HP의 8% 회복 · 재발동 대기 8초","icon":"♥","tier":1,"requiresAll":["C10","C11","C12"],"kind":"tier1"},
 {"id":"C24","name":"긴급 방벽","group":"common","desc":"HP 30% 이하에서 피해 1회 방어 · 재사용 30초","icon":"⬡","tier":1,"requiresAll":["C10","C11","C12"],"kind":"tier1"},
 ...FINISHER_CARDS
]);
const FALLBACK=Object.freeze([
 {id:'F01',name:'집중 타격',group:'fallback',desc:'모든 공격 피해 +5%',icon:'✦',limit:3},
 {id:'F02',name:'생존 의지',group:'fallback',desc:'최대/현재 HP +10',icon:'♥',limit:3},
 {id:'F03',name:'기민한 발',group:'fallback',desc:'이동속도 +4%',icon:'➤',limit:3}
]);
function assertInt(x,min,max){return Number.isInteger(x)&&x>=min&&x<=max;}
const AR26_V2_COST={"hp":[6,12,20,29,37,44,51,58,65,72],"attack":[8,15,24,34,45,54,64,74,85,96],"attackSpeed":[8,15,24,34,45,54,64,74,85,96],"defense":[7,14,22,32,44,52,61,71,82,94],"move":[9,17,26,36,48,58,69,81,94,108],"cooldown":[12,22,34,48,63,77,92,108,126,144]};
function upgradeCost(id,level){
 if(!Object.hasOwn(STATS,id)||!assertInt(level,0,MAX_META_LEVEL-1))throw new Error('invalid upgrade');
 const target=level+1;
 if(target<=10)return AR26_V2_COST[id][level];
 const base=legacyUpgradeCost(id==="defense"?"attack":id,9);
 if(target<=20)return base+1+Math.ceil(base*(target-11)/40);
 const cost20=base+1+Math.ceil(base*9/40);
 return cost20+2*(Math.min(target,40)-20)+Math.max(0,target-40);
}
function legacyUpgradeCost(id,level){
 const original=Math.ceil((STATS[id].base*(1+.75*level+.2*level*level))-1e-10);
 return level<5?original:Math.ceil(original/2);
}
function levelCap(chapter){return [5,10,15,20][Math.max(0,Math.min(3,chapter-1))];}
function xpToNext(level){if(!assertInt(level,1,16))throw new Error('invalid combat level');return level>=16?null:22+12*(level-1)+2*(level-1)*(level-2);}
function applyXp(state,amount){if(!(Number.isFinite(amount)&&amount>=0))throw new Error('invalid XP');const next={...state};if(next.combatLevel>=16)return next;next.combatXp+=amount;
 while(next.combatLevel<16&&next.combatXp>=xpToNext(next.combatLevel)){
 next.combatXp-=xpToNext(next.combatLevel);next.combatLevel+=1;next.pendingLevelUps+=1;
 }
 if(next.combatLevel>=16)next.combatXp=0;return next;
}
function growthStats(levels){return{attackFlat:growthBonus('attack',levels.attack),maxHp:100+growthBonus('hp',levels.hp),defenseMultiplier:1-growthBonus('defense',levels.defense)/100,moveSpeed:120*(1+growthBonus('move',levels.move)/100),skillCooldownMultiplier:1-growthBonus('cooldown',levels.cooldown)/100};}
function damageTaken(raw,levels,cardReduction=0){return Math.max(1,Math.round(raw*(1-growthBonus('defense',levels.defense)/100)*(1-cardReduction)));}
function attackDamage(raw,levels,cardMultiplier=1){return raw*cardMultiplier+growthBonus('attack',levels.attack);}
function cooldown(base,levels,cardReduction=0,isBasicSword=false){return isBasicSword?base/(1+growthBonus('attackSpeed',levels.attackSpeed??0)/100):Math.max(.45,base*(1-growthBonus('cooldown',levels.cooldown)/100)*(1-cardReduction));}
function movementSpeed(levels,cardBonus=0){return 120*(1+growthBonus('move',levels.move)/100)*(1+cardBonus);}
function canOffer(card,chosen){if(chosen.has(card.id))return false;if(card.tier>0&&(!Array.isArray(card.requiresAll)||!card.requiresAll.every(id=>chosen.has(id))))return false; if(card.id==='C05'||card.id==='C06')return chosen.has('C04');if(card.id==='C08'||card.id==='C09')return chosen.has('C07');return true;}
function rngPick(list,seed){let s=(seed>>>0)||1;s^=s<<13;s^=s>>>17;s^=s<<5;return{value:list[(s>>>0)%list.length],seed:s>>>0};}
function offerCards(acquired=[],fallbackRanks={},seed=53){const chosen=new Set(acquired); const valid=CARDS.filter(c=>canOffer(c,chosen));const used=new Set(); let s=seed;const pool=()=>valid.filter(c=>!used.has(c.id));
 function take(groups){const picks=pool().filter(c=>groups.includes(c.group));if(!picks.length||picks.every(c=>c.tier>0)&&pool().some(c=>!(c.tier>0)))return false;const r=rngPick(picks,s);s=r.seed;used.add(r.value.id);return r.value;}
 const arr=[];const a=take(['sword',...(chosen.has('C04')?['lightning']:[]),...(chosen.has('C07')?['flame']:[])]);if(a)arr.push(a);
 const b=take(['lightning','flame']);if(b)arr.push(b);
 const c=take(['common']);if(c)arr.push(c);
 while(arr.length<3&&pool().length){let p=take(['sword','lightning','flame','common']);if(p)arr.push(p);else break;}
 for(const f of FALLBACK){if(arr.length>=3)break;if((fallbackRanks[f.id]||0)<f.limit&&!used.has(f.id)){arr.push(f);used.add(f.id);}}
 if(arr.length!==3)throw new Error('VALID_CARD_POOL_UNDERFLOW');return{cards:arr,seed:s};
}
function applyRoomReward(meta,run,room){if(!assertInt(room,1,ROOM_CRYSTALS.length)||!Number.isInteger(ROOM_CRYSTALS[room-1]))throw new Error('invalid room');const id=run.runId+':room:'+room;if(run.claimedRoomRewards.includes(id))return{meta,run,granted:false};return{meta:{...meta,abyssCrystal:meta.abyssCrystal+ROOM_CRYSTALS[room-1]},run:{...run,claimedRoomRewards:[...run.claimedRoomRewards,id]},granted:true};}
function upgradeAvailability(meta,id){
 const level=meta.statLevels[id];
 if(!Object.hasOwn(STATS,id)||!assertInt(level,0,MAX_META_LEVEL))throw new Error('bad stat');
 const cost=level>=MAX_META_LEVEL?null:upgradeCost(id,level);
 return {level,cost,available:cost!==null&&meta.abyssCrystal>=cost};
}
function buyUpgrade(meta,id,expectedLevel){const {level,cost,available}=upgradeAvailability(meta,id);if(level!==expectedLevel||cost===null)return{meta,changed:false,reason:'STALE_OR_MAX'};if(!available)return{meta,changed:false,reason:'NOT_ENOUGH'};
 return{meta:{...meta,abyssCrystal:meta.abyssCrystal-cost,statLevels:{...meta.statLevels,[id]:level+1},purchasedUpgradeIds:[...meta.purchasedUpgradeIds,`${id}:${level}->${level+1}`]},changed:true,cost};}
return{STATS,MAX_META_LEVEL,growthBonus,ROOM_CRYSTALS,ROOM_NAMES,ENEMY_XP,CARDS,FALLBACK,upgradeCost,levelCap,xpToNext,applyXp,growthStats,damageTaken,attackDamage,cooldown,movementSpeed,offerCards,applyRoomReward,upgradeAvailability,buyUpgrade};
});

