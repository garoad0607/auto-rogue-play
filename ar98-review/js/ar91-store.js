(() => {
'use strict';
// Keep the old envelope intact. Rift-origin ownership is authoritative in the
// same commit as materials and key use; collection reads take a union.
const key='auto_rogue_rift_v1';
function nativeOwned(f,g){
 const raw=localStorage.getItem('auto_rogue_profile_v04_rev2');
 if(raw===null)return false;
 const data=JSON.parse(raw);
 if(!data||data.schemaVersion!==3||!data.meta)throw Error('invalid-native-profile');
 return data.meta.collection?.owned?.[f]?.[g]===true;
}
const io=AR91.repository({
 readRaw:()=>localStorage.getItem(key),
 writeRaw:v=>localStorage.setItem(key,v),
 lock:fn=>navigator.locks.request(AR87Storage.AR87_LOCK,fn),
 owned:nativeOwned
});
function merge(owned){
 try{
  const {grants}=io.read();
  for(let f=0;f<4;f++)for(let g=0;g<3;g++)owned[f][g]||=grants[f][g];
 }catch{}
 return owned;
}
const validateOutcome=x=>x!==null&&typeof x==='object'&&/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(x.id)&&
 Number.isInteger(x.f)&&x.f>=0&&x.f<4&&Number.isInteger(x.tier)&&x.tier>=1&&x.tier<=10&&
 Number.isInteger(x.elapsed)&&x.elapsed>=0&&x.elapsed<=86400000;
const journal=AR92Journal.create(globalThis.indexedDB,validateOutcome);
const recovering=fn=>navigator.locks.request('auto-rogue-rift-outcome',fn);
const matches=(active,x)=>active?.id===x.id&&active.f===x.f&&active.tier===x.tier;
const finish=x=>io.tx({type:'finish',id:x.id,elapsed:x.elapsed,win:x.win});
const settle=x=>io.tx({type:'settle',id:x.id});
const savedBackups=new Set();
const cleanup=x=>{savedBackups.delete(x.id);return journal.clear(x.id).catch(()=>{});};
async function complete(x){
 try{return await recovering(async()=>{
  const already=io.read().receipt?.id===x.id;
  let wrote=await finish(x), backed=false;
  if(wrote.reason&&x.win&&wrote.reason==='save-failed'){
   // A failed first write previously left nothing to recover after reload.
   // Wait for the independent transaction commit before calling it saved.
   try{await journal.write(x);backed=true;savedBackups.add(x.id);}catch{}
   if(backed)wrote=await finish(x);
  }
  if(wrote.reason)return {...wrote,recorded:backed};
  const r=await settle(x);
  if(!already&&!r.reason&&x.win)globalThis.AR100_AUDIO?.cue('reward');
  if(!r.reason&&savedBackups.has(x.id))void cleanup(x);
  return {...r,recorded:true};
 });}catch{return {reason:'save-failed',recorded:false};}
}
async function reconcile(cancel=false,expectedId,confirmedDiscard=false){
 try{return await recovering(async()=>{
  const active=io.read().active;
  if(!active)return {value:null};
  if(expectedId&&active.id!==expectedId)return {reason:'stale-result',value:null};
  if(active.pending){
   const r=await settle(active);if(!r.reason)void cleanup(active);return {...r,recorded:true};
  }
  let safe=null;
  try{safe=await journal.read(active.id);}catch{
   // An unreadable journal is not evidence of a missing result.
   if(confirmedDiscard&&cancel&&expectedId===active.id)return io.tx({type:'abandon',id:active.id});
   return {reason:'journal-unavailable',recorded:true};
  }
  if(safe){
   if(!matches(active,safe))return {reason:'stale-result',recorded:true};
   const wrote=await finish(safe);if(wrote.reason)return {...wrote,recorded:true};
   const r=await settle(safe);if(!r.reason)void cleanup(safe);return {...r,recorded:true};
  }
  return cancel?io.tx({type:'abandon',id:active.id}):{value:null};
 });}catch{return {reason:'save-failed',recorded:false};}
}
async function start(action){
 try{return await recovering(()=>io.tx(action));}catch{return {reason:'save-failed'};}
}
globalThis.AR91Store=Object.freeze({read:io.read,tx:io.tx,key,merge,start,complete,reconcile});
})();
