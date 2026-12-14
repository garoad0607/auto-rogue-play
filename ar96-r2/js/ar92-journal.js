((root)=>{
'use strict';
// Separate durable outcome journal. It does not award items; the rift
// repository is still the only writer of keys, materials and entitlements.
function create(indexed, validated){
 let opened;
 const fail=()=>Error('victory-journal-unavailable');
 function open(){
  if(opened)return opened;
  if(!indexed)return Promise.reject(fail());
  opened=new Promise((resolve,reject)=>{
   const req=indexed.open('auto_rogue_victory_recovery_v1',1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('victories'))req.result.createObjectStore('victories',{keyPath:'id'});};
   req.onerror=()=>reject(req.error||fail());
   req.onblocked=()=>reject(fail());
   req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();opened=null;};resolve(req.result);};
  }).catch(e=>{opened=null;throw e;});
  return opened;
 }
 async function task(mode,fn){
  const db=await open();
  return new Promise((resolve,reject)=>{
   let tr;
   try{tr=mode==='readwrite'?db.transaction('victories',mode,{durability:'strict'}):db.transaction('victories',mode);}
   catch{tr=db.transaction('victories',mode);}
   const r=fn(tr.objectStore('victories'));
   tr.oncomplete=()=>resolve(r.result);
   tr.onabort=()=>reject(tr.error||fail());
   tr.onerror=()=>reject(tr.error||fail());
  });
 }
 function valid(x){return validated(x)&&x.win===true;}
 return Object.freeze({
  async write(x){if(!valid(x))throw fail();await task('readwrite',s=>s.put(x));return true;},
  async read(id){const x=await task('readonly',s=>s.get(id));if(x===undefined)return null;if(!valid(x)||x.id!==id)throw fail();return x;},
  async clear(id){await task('readwrite',s=>s.delete(id));}
 });
}
const api=Object.freeze({create});
if(typeof module!=='undefined')module.exports=api;else root.AR92Journal=api;
})(globalThis);
