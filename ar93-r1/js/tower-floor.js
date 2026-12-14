(function(){
'use strict';
const LEGACY_RULE_VERSION='AR87-TOWER-1';
const BAND_RULE_VERSION='AR87-TOWER-2';
const RULE_VERSION='AR87-TOWER-3';
const supportsRule=version=>version===RULE_VERSION||version===BAND_RULE_VERSION||version===LEGACY_RULE_VERSION;
function r12Coefficient(floor,version=RULE_VERSION){
 if(version===LEGACY_RULE_VERSION||floor<40)return .5;
 if(floor<60)return .40;
 if(floor<80)return .35;
 if(floor<100)return .30;
 return .30;
}
const r11Coefficient=version=> version===RULE_VERSION ? 0.5 : 1;
const REVISION='ar87-catalog-1';
const BOSSES=['R03','R06','R09','R12'];
const EARLY=['R02','R04','R05','R07','R08','R11'];
const LATE=EARLY.slice(1);
const WARM=['R01','R02','R04','R05'];
const KNOWN=['R01',...EARLY,...BOSSES,'R04a'];
const isInt=n=>Number.isSafeInteger(n);
const positive=n=>isInt(n)&&n>=1;
const clone=x=>structuredClone(x);
function fnv1a(string){
 let h=2166136261;
 for(const byte of new TextEncoder().encode(string))h=Math.imul(h^byte,16777619);
 return h>>>0;
}
function factors(floor){
 if(!positive(floor))throw Error('TOWER_FLOOR_INVALID');
 const baseRamp=floor<5?(floor+5)/10:1;
 const group=Math.min(20,Math.max(0,Math.floor((floor-5)/5)));
 const extraHp=(10+group)/10, extraDamage=(20+group)/20;
 return {hp:2.5*baseRamp*extraHp,damage:2*baseRamp*extraDamage,speed:1.2,attackSpeed:1.2,extraHp};
}
function freezeRows(rows){return Object.freeze(rows.map(w=>Object.freeze({...w})));}
function template(room,index,id){
 const waves=freezeRows(room.waves);
 const scheduled=waves.reduce((s,w)=>s+Object.entries(w).reduce((n,[t,count])=>t==='at'?n:n+count,0),0);
 if(!positive(scheduled)||scheduled!==room.scheduled)throw Error('TOWER_BAD_TEMPLATE_'+id);
 const timerLimit=room.timerLimit??90;
 if(!Number.isFinite(timerLimit)||timerLimit<=0)throw Error('TOWER_BAD_TIMER_'+id);
 for(let i=0;i<waves.length;i++){
  const w=waves[i];
  if(!Number.isFinite(w.at)||w.at<0||w.at>timerLimit||(i&&w.at<waves[i-1].at)||
      Object.entries(w).filter(([k])=>k!=='at').some(([,n])=>!positive(n)))throw Error('TOWER_BAD_WAVE_'+id);
 }
 return Object.freeze({id,room:index,scheduled,waves,timerLimit,boss:BOSSES.includes(id)});
}
function createCatalog(rooms,{rev=REVISION,warmup='original',excludeR04=false,enableR04a=false}={}){
 if(!Array.isArray(rooms)||typeof rev!=='string'||!rev)throw Error('TOWER_CATALOG_INVALID');
 if(!['original','adjusted','fallback'].includes(warmup))throw Error('TOWER_WARMUP_INVALID');
 const map={};
 for(const id of KNOWN){
  if(id==='R04a')continue;
  const index=Number(id.slice(1))-1;
  map[id]=template(rooms[index],index,id);
 }
 if(warmup==='adjusted'||enableR04a){
  const original=map.R04;
  const waves=original.waves.map(w=>{
   const next={...w};
   const last=Object.keys(w).filter(k=>k!=='at').at(-1);
   if(next[last]<=1)delete next[last];else next[last]--;
   return next;
  });
  map.R04a=template({...original,waves,scheduled:original.scheduled-waves.length},original.room,'R04a');
 }
 return Object.freeze({rev,warmup,excludeR04,enableR04a,templates:Object.freeze(map)});
}
function templateID(floor,seed,catalog,previousGeneral=null){
 if(!positive(floor)||!isInt(seed)||seed<0||seed>0xffffffff||!catalog?.rev)throw Error('TOWER_PLAN_INVALID');
 if(floor<5)return (catalog.warmup==='fallback'?['R01','R02','R05','R01']:catalog.warmup==='adjusted'?['R01','R02','R04a','R05']:WARM)[floor-1];
 if(floor%5===0)return BOSSES[(floor/5-1)%BOSSES.length];
 let choices=(floor<15?EARLY:LATE).filter(id=>!catalog.excludeR04||id!=='R04');
 if(catalog.enableR04a)choices=[...choices,'R04a'];
 let slot=fnv1a(seed+'|'+floor+'|'+catalog.rev)%choices.length;
 if(choices[slot]===previousGeneral)slot=(slot+1)%choices.length;
 return choices[slot];
}
function floorPlan(floor,seed,catalog,previousGeneral=null,ruleVersion=RULE_VERSION){
 if(!supportsRule(ruleVersion))throw Error('TOWER_RULE_UNAVAILABLE');
 const id=templateID(floor,seed,catalog,previousGeneral), base=catalog.templates[id];
 if(!base)throw Error('TOWER_TEMPLATE_UNAVAILABLE');
 const scale=factors(floor);
 if(id==='R11')scale.damage*=r11Coefficient(ruleVersion);
 // Freeze the effective encounter scaling in the floor plan so save/resume does not apply it twice.
 if(id==='R12'){
  const coefficient=r12Coefficient(floor,ruleVersion);
  scale.hp*=coefficient;
  scale.damage*=coefficient;
 }
 return {floor,ruleVersion,catalogRev:catalog.rev,templateId:id,room:base.room,boss:base.boss,
  waveAdvance:!base.boss,scale,timerLimit:base.timerLimit*scale.extraHp,scheduled:base.scheduled,waves:clone(base.waves)};
}
function waveDue(plan,state,index){
 const wave=plan.waves[index];
 if(!wave||!Number.isFinite(state.timer)||state.flags[index])return false;
 if(index===0||!plan.waveAdvance)return state.timer>=wave.at-1e-8;
 // Never overlap scheduled/accelerated waves; use actual previous scheduling time, not its proposed timestamp.
 if(!state.flags[index-1]||!Number.isFinite(state.waveStarts[index-1])||state.pending>0)return false;
 if(state.timer+1e-8<state.waveStarts[index-1]+1.5)return false;
 return state.timer>=wave.at-1e-8||state.living===0;
}
const api={RULE_VERSION,LEGACY_RULE_VERSION,BAND_RULE_VERSION,supportsRule,r11Coefficient,r12Coefficient,REVISION,fnv1a,factors,createCatalog,templateID,floorPlan,waveDue};
if(typeof module==='object'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.AR87TowerFloor=Object.freeze(api);
})();
