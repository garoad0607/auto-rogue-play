((root)=>{
'use strict';
const IDS=Object.freeze(['hall','nest','altar','gate']), TIER=10, MAX=10, LIMIT=6, DAILY=3;
const MAT=Object.freeze(['하급','중급','상급','최상급']), GRADES=Object.freeze(['일반','희귀','전설']);
const COST=Object.freeze([null,[4,0,0,0],[6,0,0,0],[4,1,0,0],[5,2,0,0],[6,3,0,0],[0,0,4,0],[0,0,6,0],[0,0,8,0],[0,0,0,4],[0,0,0,6]].map(x=>x&&Object.freeze(x)));
const FIXED=Object.freeze([null,[1,0,0,0],[2,0,0,0],[1,0,0,0],[1,1,0,0],[1,1,0,0],[0,1,0,0],[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,0,1]].map(x=>x&&Object.freeze(x)));
const EXTRA=Object.freeze({3:1,6:2,9:3});
const DUP=Object.freeze([0,1,3]);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const idOK=id=>typeof id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(id);
const num=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const zeros=n=>Array(n).fill(0);
const grid=(a,b,init)=>Array.from({length:a},()=>Array(b).fill(init));
const initial=()=>({version:1,materials:grid(4,4,0),levels:grid(4,3,0),grants:grid(4,3,false),records:[{},{},{},{}],keys:zeros(4),lastDay:null,active:null,receipt:null});
const has=(s,f,t)=>Object.hasOwn(s.records[f]??{},t);
const validStage=(f,t)=>num(f,0,3)&&num(t,1,10);
const unlocked=(s,f,t,chapter)=>chapter===true&&validStage(f,t)&&(f===0||has(s,f-1,1))&&(t===1||has(s,f,t-1));
const power=l=>1+(num(l,0,10)?l:0)*.05;
const familyOf=k=>IDS.indexOf(k);
function roll(tier,rng=Math.random){
 if(!num(tier,1,10))throw Error('tier');
 const mats=[...FIXED[tier]];
 if(Object.hasOwn(EXTRA,tier)&&rng()<.25)mats[EXTRA[tier]]++;
 const x=rng(); let grade=null;
 if(tier>=3){
  let cut=0;
  for(const [g,min,p] of [[2,9,.01],[1,6,.03],[0,3,.05]])if(tier>=min){cut+=p;if(x<cut){grade=g;break;}}
 }
 return {mats,grade};
}
function validReward(r,tier){
 return object(r)&&Array.isArray(r.mats)&&r.mats.length===4&&r.mats.every((x,i)=>num(x,FIXED[tier][i],FIXED[tier][i]+Number(EXTRA[tier]===i)))&&
  (r.grade===null||(num(r.grade,0,2)&&tier>=[3,6,9][r.grade]));
}
function dayAt(ms){
 const d=new Date(ms);if(d.getHours()<5)d.setDate(d.getDate()-1);
 return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
}
function dayOrdinal(day){return Date.UTC(Math.floor(day/10000),Math.floor(day/100)%100-1,day%100)/86400000;}
function valid(s){
 const matrix=(m,w,fn)=>Array.isArray(m)&&m.length===4&&m.every(row=>Array.isArray(row)&&row.length===w&&row.every(fn));
 return object(s)&&s.version===1&&matrix(s.materials,4,x=>num(x,0,1e9))&&matrix(s.levels,3,x=>num(x,0,10))&&matrix(s.grants,3,x=>typeof x==='boolean')&&
  Array.isArray(s.records)&&s.records.length===4&&s.records.every(r=>object(r)&&Object.entries(r).every(([t,ms])=>num(+t,1,10)&&num(ms,0,86400000)))&&
  Array.isArray(s.keys)&&s.keys.length===4&&s.keys.every(x=>num(x,0,6))&&(s.lastDay===null||num(s.lastDay,19700101,99991231))&&
  (s.active===null||(object(s.active)&&idOK(s.active.id)&&validStage(s.active.f,s.active.tier)&&validReward(s.active.reward,s.active.tier)&&typeof s.active.first==='boolean'&&
   (s.active.pending===null||(object(s.active.pending)&&num(s.active.pending.elapsed,0,86400000)&&typeof s.active.pending.win==='boolean'))))&&
  (s.receipt===null||(object(s.receipt)&&idOK(s.receipt.id)&&validStage(s.receipt.f,s.receipt.tier)&&Array.isArray(s.receipt.mats)&&s.receipt.mats.length===4&&s.receipt.mats.every(x=>num(x,0,1e9))&&[null,0,1,2].includes(s.receipt.grade)));
}
function update(state,a,owned=()=>false){
 const s=state, r=()=>({state:s,value:null}), fail=reason=>({state:s,reason});
 if(!object(a))return fail('invalid');
 if(a.type==='daily'){
  if(!num(a.now,0,253402300799999))return fail('invalid-clock');
  const day=dayAt(a.now);if(s.lastDay!==null&&day<=s.lastDay)return r();
  const count=s.lastDay===null?1:Math.min(2,Math.max(1,dayOrdinal(day)-dayOrdinal(s.lastDay)));
  return {state:{...s,lastDay:day,keys:s.keys.map(k=>Math.min(LIMIT,k+count*DAILY))},value:null};
 }
 if(a.type==='start'){
  if(!idOK(a.id)||!unlocked(s,a.f,a.tier,a.chapter)||s.active||!validReward(a.reward,a.tier))return fail('locked');
  if(s.receipt?.id===a.id)return fail('used-run');
  const first=!has(s,a.f,a.tier);if(!first&&s.keys[a.f]<=0)return fail('no-key');
  const active={id:a.id,f:a.f,tier:a.tier,first,reward:a.reward,pending:null};
  return {state:{...s,active},value:active};
 }
 if(a.type==='upgrade'){
  const {f,g}=a;if(!validStage(f,1)||!num(g,0,2)||!(s.grants[f][g]||owned(f,g)))return fail('not-owned');
  const l=s.levels[f][g];if(a.from!==l||l>=MAX)return fail('stale-level');
  if(COST[l+1].some((q,i)=>s.materials[f][i]<q))return fail('need-material');
  const n=structuredClone(s);n.levels[f][g]++;n.materials[f]=n.materials[f].map((x,i)=>x-COST[l+1][i]);return {state:n,value:l+1};
 }
 if(a.type==='abandon'){
  if(s.active?.id!==a.id||s.active.pending)return fail('locked');
  return {state:{...s,active:null},value:null};
 }
 if(['finish','settle'].includes(a.type)&&s.receipt?.id===a.id)return {state:s,value:s.receipt};
 if(s.active?.id!==a.id)return fail('missing-run');
 if(a.type==='finish'){
  if(s.active.pending)return {state:s,value:s.active.pending};
  if(typeof a.win!=='boolean'||!num(a.elapsed,0,86400000))return fail('invalid-result');
  const pending={win:a.win,elapsed:a.elapsed};return {state:{...s,active:{...s.active,pending}},value:pending};
 }
 if(a.type==='settle'){
  const active=s.active,{f,tier,pending,reward,first,id}=active;
  if(!pending)return fail('unrecorded');
  const result={id,f,tier,win:pending.win,first,used:false,mats:zeros(4),grade:null,duplicate:false};
  const n=structuredClone(s);
  if(pending.win){
   if(!first&&n.keys[f]<=0)return fail('no-key');
   if(!first){n.keys[f]--;result.used=true;}
   n.records[f][tier]=Math.min(n.records[f][tier]??Infinity,pending.elapsed);
   result.mats=[...reward.mats];result.grade=reward.grade;
   if(reward.grade!==null){
    const g=reward.grade;
    if(n.grants[f][g]||owned(f,g)){result.duplicate=true;result.mats[DUP[g]]++;}else n.grants[f][g]=true;
   }
   n.materials[f]=n.materials[f].map((v,i)=>v+result.mats[i]);
  }
  n.active=null;n.receipt=result;return {state:n,value:result};
 }
 return fail('invalid');
}
function repository({readRaw,writeRaw,lock,owned}){
 const unpack=()=>{const raw=readRaw();if(raw===null)return {};const x=JSON.parse(raw);if(!object(x))throw Error('rift-format');return x;};
 function read(){const envelope=unpack();if(!Object.hasOwn(envelope,'ar91'))return initial();if(!valid(envelope.ar91))throw Error('rift-invalid');return envelope.ar91;}
 async function tx(action){
  try{
   return await lock(()=>{
    const envelope=unpack();const prior=Object.hasOwn(envelope,'ar91')?envelope.ar91:initial();
    if(!valid(prior))return {reason:'invalid-save'};
    const x=update(prior,action,owned);if(!x.reason&&x.state!==prior)writeRaw(JSON.stringify({...envelope,ar91:x.state}));
    return x;
   });
  }catch{return {reason:'save-failed'};}
 }
 return {read,tx};
}
const api=Object.freeze({IDS,TIER,MAX,MAT,GRADES,COST,FIXED,EXTRA,initial,roll,power,has,familyOf,unlocked,valid,update,repository,dayAt});
if(typeof module!=='undefined')module.exports=api;else root.AR91=api;
})(globalThis);
