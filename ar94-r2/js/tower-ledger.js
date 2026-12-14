(function(){
'use strict';
const MAX_SHARDS=9999;
const BOSS_RECOVERY_RATE=0.4;
const bossRecoveryHp=(floor,mode,hp,maxHp,ruleVersion)=>floor%5===0&&mode==='normal'?Math.min(maxHp,hp+maxHp*((ruleVersion==='AR87-TOWER-1'||ruleVersion==='AR87-TOWER-2') ? .40 : BOSS_RECOVERY_RATE)):hp;
const RELICS=Object.freeze({
 heart:Object.freeze({label:'검의 심장',stat:'damage',effect:Object.freeze([.05,.09,.14,.20])}),
 core:Object.freeze({label:'수호핵',stat:'maxHp',effect:Object.freeze([8,14,22,32])}),
 wind:Object.freeze({label:'질풍의 인장',stat:'move',effect:Object.freeze([.03,.05,.07,.10])})
});
const FIRST_SHARDS=Object.freeze({3:2,10:3,15:4,20:5,25:6,30:7,35:8});
const FIRST_IDS=[3,5,10,15,20,25,30,35,50,100];
const TIER_FLOORS=[5,10,20,35], COST=[4,8,16,28];
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const clone=x=>structuredClone(x);
const fail=reason=>({ok:false,reason});
const record=()=>({reached:0,cleared:0});
function empty(){
 return {schemaVersion:1,revision:0,run:null,shards:0,relics:{heart:0,core:0,wind:0},equipped:null,
  free:'locked',first:{},records:{normal:record(),challenge:record()},lastCampaignRevision:0};
}
const modes=['normal','challenge'];
const seen=(l,f)=>l.first[f]===true;
const depth=l=>Math.max(l.records.normal.cleared,l.records.challenge.cleared);
const validate=l=>{
 if(!l||l.schemaVersion!==1||!integer(l.revision,0)||!integer(l.shards,0,MAX_SHARDS)
 ||!integer(l.lastCampaignRevision,0)||!['locked','available','claimed'].includes(l.free)
 ||!l.first||Array.isArray(l.first)||typeof l.first!=='object'
 ||Object.entries(l.first).some(([k,v])=>!FIRST_IDS.includes(+k)||v!==true)
 ||!l.relics||Object.keys(l.relics).length!==3
 ||!Object.keys(RELICS).every(id=>integer(l.relics[id],0,4))
 ||!(l.equipped===null||own(RELICS,l.equipped)&&l.relics[l.equipped]>0)
 ||!modes.every(mode=>integer(l.records?.[mode]?.reached,0)&&integer(l.records[mode].cleared,0,l.records[mode].reached)))return false;
 if(l.free!=='locked'&&!seen(l,5))return false;
 if(l.run===null)return true;
 const r=l.run;
 return !!r&&typeof r.id==='string'&&r.id.length>0&&integer(r.seed,1,0xffffffff)&&modes.includes(r.mode)
  &&integer(r.floor,1)&&integer(r.lastCleared,0,r.floor)
  &&['combat','levelup','pending','settled','lobby','ended'].includes(r.status)&&!!r.plan
  &&r.plan.floor===r.floor&&typeof r.plan.catalogRev==='string'&&typeof r.plan.ruleVersion==='string'
  &&(!['settled'].includes(r.status)||r.lastCleared===r.floor)
  &&(!['pending','combat','levelup'].includes(r.status)||r.lastCleared===r.floor-1)
  &&(!['lobby'].includes(r.status)||['combat','levelup','settled'].includes(r.pausedAt));
};
function relicSnapshot(ledger){
 const id=ledger?.equipped, tier=ledger?.relics?.[id];
 return id&&own(RELICS,id)&&integer(tier,1,4)?{id,tier,stat:RELICS[id].stat,value:RELICS[id].effect[tier-1]}:null;
}
function start(ledger,{id,seed,mode='normal',plan,account,battle}={}){
 if(!validate(ledger)||!modes.includes(mode)||!plan||plan.floor!==1||!account||!battle)return fail('invalid-start');
 if(mode==='challenge'&&!seen(ledger,30))return fail('challenge-locked');
 const next=clone(ledger);
 next.run={id,seed,mode,floor:1,lastCleared:0,status:'combat',plan:clone(plan),account:clone(account),
  battle:clone(battle),shardsEarned:0,recordAtStart:clone(ledger.records[mode]),lastGeneral:plan.boss?null:plan.templateId};
 next.records[mode].reached=Math.max(1,next.records[mode].reached);
 return validate(next)?{ok:true,value:next}:fail('invalid-start');
}
function settlement(ledger,{id,floor,battle}={}){
 if(!validate(ledger))return fail('invalid-save');
 const r=ledger.run;
 if(!r||r.id!==id||r.floor!==floor||r.status!=='pending'||r.lastCleared!==floor-1)return fail('not-pending');
 if(!battle||!Number.isFinite(battle.hero?.hp)||!Number.isFinite(battle.hero?.maxHp)||battle.hero.maxHp<=0)return fail('invalid-battle');
 const next=clone(ledger), n=next.run;
 const milestone=FIRST_IDS.includes(floor)&&!seen(next,floor);
 const repeats=floor%5===0?Math.min(16,2*(floor/5)):0;
 const first=milestone?(FIRST_SHARDS[floor]||0):0;
 if(milestone)next.first[floor]=true;
 if(milestone&&floor===5&&next.free==='locked')next.free='available';
 const credited=Math.min(MAX_SHARDS-next.shards,repeats+first);
 next.shards+=credited;
 n.shardsEarned+=credited;
 const combat=clone(battle),hp= combat.hero.hp;
 combat.hero.hp=bossRecoveryHp(floor,r.mode,hp,combat.hero.maxHp,r.plan.ruleVersion);
 n.battle=combat; n.lastCleared=floor;n.status='settled';n.lastAward={first,repeats,credited,overflow:repeats+first-credited,
  healed:combat.hero.hp-hp,milestone,free:milestone&&floor===5,challengeUnlocked:milestone&&floor===30};
 next.records[r.mode].cleared=Math.max(floor,next.records[r.mode].cleared);
 return {ok:true,value:next};
}
function advance(ledger,plan,battle){
 if(!validate(ledger))return fail('invalid-save');
 const r=ledger.run;
 if(!r||r.status!=='settled'||!plan||plan.floor!==r.floor+1||plan.catalogRev!==r.plan.catalogRev||plan.ruleVersion!==r.plan.ruleVersion||!battle)return fail('invalid-enter');
 const next=clone(ledger),n=next.run;
 n.floor=plan.floor;n.plan=clone(plan);n.status='combat';n.battle=clone(battle);
 delete n.lastAward;n.lastGeneral=plan.boss?n.lastGeneral:plan.templateId;
 next.records[n.mode].reached=Math.max(n.floor,next.records[n.mode].reached);
 return {ok:true,value:next};
}
function changeRelic(ledger,{action,id,from}={}){
 if(!validate(ledger))return fail('invalid-save');
 if(action==='unequip'){const next=clone(ledger);next.equipped=null;return {ok:true,value:next};}
 if(!own(RELICS,id))return fail('invalid-relic');
 const tier=ledger.relics[id];
 if(from!==undefined&&tier!==from)return fail('stale-tier');
 const next=clone(ledger);
 if(action==='equip'){
  if(!tier)return fail('not-owned');
  next.equipped=id;return {ok:true,value:next};
 }
 if(action==='free'){
  if(ledger.free!=='available'||tier||depth(ledger)<5)return fail('free-unavailable');
  next.free='claimed';next.relics[id]=1;return {ok:true,value:next};
 }
 if(action!=='buy')return fail('bad-action');
 if(tier===0&&ledger.free==='available')return fail('use-free');
 if(tier>=4)return fail('max');
 if(depth(ledger)<TIER_FLOORS[tier])return fail('depth-locked');
 if(ledger.shards<COST[tier])return fail('not-enough');
 next.shards-=COST[tier];next.relics[id]++;
 return {ok:true,value:next};
}
const api={MAX_SHARDS,BOSS_RECOVERY_RATE,bossRecoveryHp,RELICS,TIER_FLOORS:Object.freeze(TIER_FLOORS),COST:Object.freeze(COST),
 empty,validate,depth,relicSnapshot,start,settlement,advance,changeRelic};
if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.AR87TowerLedger=Object.freeze(api);
})();
