(function(root){
'use strict';
const key='auto_rogue_rift_v1';
const read=()=>{const raw=root.localStorage.getItem(key);if(raw===null)return RiftPhase1.initial();const s=JSON.parse(raw);if(!RiftPhase1.valid(s))throw Error('INVALID_RIFT_SAVE');return s;};
async function transact(action){
 if(!navigator.locks)return {reason:'locks-unavailable'};
 try{return await navigator.locks.request('auto-rogue-rift',()=>{
   const before=read(), r=RiftPhase1.update(before,action);
   if(!r.reason&&r.state!==before)root.localStorage.setItem(key,JSON.stringify(r.state));
   return r;
 });}catch{return {reason:'save-failed'};}
}
function captureCampaign(id,k,level){
 // Caller is holding the dedicated rift lock while starting a new chapter.
 const s=read();const snapshots={...s.campaignSnapshots,[id]:{k,level}};
 s.campaignSnapshots=Object.fromEntries(Object.entries(snapshots).slice(-8));
 ++s.rev; root.localStorage.setItem(key,JSON.stringify(s));
}
root.RiftPhase1Store=Object.freeze({read,transact,key,captureCampaign,lock:'auto-rogue-rift'});
})(globalThis);
