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
globalThis.AR91Store=Object.freeze({read:io.read,tx:io.tx,key,merge});
})();
