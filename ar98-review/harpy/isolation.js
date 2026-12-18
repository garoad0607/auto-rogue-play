// This script only loads for the owner-only /harpy/ route.
const HALL_PREVIEW_ART = new URLSearchParams(location.search).get('art')==='classic'?'classic':'harpy';
const HALL_PREVIEW_STILL = new URLSearchParams(location.search).get('art')==='still';
const HALL_STEEL_FX = new URLSearchParams(location.search).get('impact')!=='original';
const HALL_WALK48 = new URLSearchParams(location.search).get('motion')!=='original';
const HALL_WEATHER48 = new URLSearchParams(location.search).get('weather')!=='original';
const HALL_ORBIT_FX = new URLSearchParams(location.search).get('wave')!=='original';
const HALL_DIRECTIONS = new URLSearchParams(location.search).get('look')!=='original';
const HALL_POLISH_FX = new URLSearchParams(location.search).get('fx')!=='original';
const HALL_FEATHER_TEST = HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL&&new URLSearchParams(location.search).get('pattern')!=='original';
(()=>{
 const ns=(new URLSearchParams(location.search).get('tower')==='bosses'||/^tower-(3|6|9|12)$/.test(new URLSearchParams(location.search).get('ar98scene')||''))?'auto_rogue_ar97_tower_review_v1:':'auto_rogue_hall_harpy_review_v1:';
 const laboratory=new URLSearchParams(location.search).get('ar98debug')==='1'&&new URLSearchParams(location.search).get('ar98herofx')==='1';
 const memory=new Map();
 const store=laboratory?{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)}:window.localStorage;
 const local={
  getItem:key=>store.getItem(ns+key),
  setItem:(key,value)=>store.setItem(ns+key,value),
  removeItem:key=>store.removeItem(ns+key)
 };
 Object.defineProperty(window,'localStorage',{configurable:true,value:Object.freeze(local)});
 const idb=laboratory?null:window.indexedDB;
 if(laboratory)Object.defineProperty(window,'indexedDB',{configurable:true,value:undefined});
 if(idb) Object.defineProperty(window,'indexedDB',{configurable:true,value:Object.freeze({
  open:(name,...args)=>idb.open(ns+name,...args),
  deleteDatabase:name=>idb.deleteDatabase(ns+name)
 })});
})();

const HALL_SKIN=new URLSearchParams(location.search).get('skin');
const HALL_EAGLE=HALL_PREVIEW_ART==='harpy'&&HALL_SKIN!=='silver'&&HALL_SKIN!=='c2';
const HALL_SILVER=HALL_PREVIEW_ART==='harpy'&&HALL_SKIN==='silver';
const hallSkinFile=name=>'./harpy/'+(HALL_SILVER?'silver/':'')+name;
