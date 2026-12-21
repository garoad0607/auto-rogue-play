const AR978Atlas=(()=>{
 let definition=null,ids=new Map(),state='loading';const images=new Map(),layouts=new Map();
 const bundled=typeof document!=='undefined'?new URL('./',document.currentScript.src):null;
 const path=/^atlas\/[a-z][a-z0-9-]*_v[0-9]{3}\.webp$/;
 function validate(data){
  const {spec:s,groups}=data;
  if(s.cell!==128||s.cols!==8||s.rows!==9||s.logical!==64||s.pivot.join(',')!=='64,96'||s.directions.join(',')!=='E,SE,S,SW,W,NW,N,NE')throw Error('unsupported atlas specification');
  const map=new Map(),groupKeys=new Set(),numbers=new Set();
  for(const g of groups){
   if(groupKeys.has(g.key)||numbers.has(g.number))throw Error('duplicate group key/number');
   groupKeys.add(g.key);numbers.add(g.number);
   if(g.active&&!Object.hasOwn(g.versions,g.active))throw Error('unknown active version '+g.key);
   if(Object.values(g.versions).some(v=>!path.test(v)))throw Error('invalid atlas path '+g.key);
   for(const [version,layout] of Object.entries(g.animationByVersion??{})){
    if(!Object.hasOwn(g.versions,version)||!Number.isSafeInteger(layout?.moveFrames)||layout.moveFrames<4||
       (layout.recovery!==undefined&&typeof layout.recovery!=='boolean')||(layout.authoredDeath!==undefined&&typeof layout.authoredDeath!=='boolean'))throw Error('invalid animation '+g.key+' '+version);
   }
   for(const id of g.ids){if(map.has(id))throw Error('duplicate enemy '+id);map.set(id,g);}
   if(g.rift.some(id=>!g.ids.includes(id)))throw Error('invalid rift alias '+g.key);
   if((g.tower??[]).some(room=>!g.campaign.includes(room)))throw Error('invalid tower room '+g.key);
   for(const [id,roomVersions] of Object.entries(g.appearanceByCampaignRoom??{})){
    if(!g.ids.includes(id)||Object.entries(roomVersions).some(([room,ver])=>!g.campaign.includes(Number(room))||!Object.hasOwn(g.versions,ver)))throw Error('invalid campaign appearance '+g.key);
   }
  }
  return map;
 }
 function configure(data){ids=validate(data);
  layouts.clear();
  for(const g of data.groups)for(const [version,layout] of Object.entries(g.animationByVersion??{})){
   // Keep all nine original rows. Append gait frames 3..N, then optional attack recovery.
   const rows=data.spec.rows+layout.moveFrames-2;
   layouts.set(g.versions[version],{moveFrames:layout.moveFrames,recoveryRow:layout.recovery?rows:null,authoredDeath:layout.authoredDeath===true,footLock:layout.footLock??null,dashRow:layout.dash?rows+Number(!!layout.recovery):null,rows:rows+Number(!!layout.recovery)+Number(!!layout.dash)});
  }
  definition=data;state='ready';return data;}
 const ready=bundled?fetch(new URL('atlas-manifest.json?v=dash-r6',bundled)).then(r=>{if(!r.ok)throw Error('atlas manifest '+r.status);return r.json();}).then(configure).catch(()=>{state='unavailable';return null;}):Promise.resolve(null);
 const group=id=>ids.get(id);
 const spec=()=>definition?.spec??null;
 function selection(run,e,mode,q){
  if(!run||!e||e.ar90Nest||(mode!=='library-sample'&&!['BAT_R2','RIFT_SUMMON_R12'].includes(e.type)))return null;
  const g=group(e.type);if(!g?.active)return null;
  if(!['BAT_R2','RIFT_SUMMON_R12'].includes(e.type)&&(q.get('ar978Atlas')==='previous'||q.get('atlas-'+g.key)==='original'))return null;
  if(g.theme==='폐허 입구'&&q.get('ruins')==='previous')return null;
  const enabled=['BAT_R2','RIFT_SUMMON_R12'].includes(e.type)|| (run.ar90?q.get('ar978rift')!=='0'&&g.rift.includes(e.type):run.mode==='campaign'?g.campaign.includes(run.room):run.mode==='tower'&&(g.tower??[]).includes(run.room));
  if(!enabled)return null;
  const matchesSummon=e.type!=='SPORELING_R7'||e.room09Minion===true;
  const variant=!run.ar90&&run.mode==='campaign'&&matchesSummon&&g.appearanceByCampaignRoom?.[e.type]?.[run.room];
  const hatch=e.type==='BAT_R2'&&e.ar90Summon&&['nest','gate'].includes(run.ar90?.k)&&Object.hasOwn(g.versions,'v003');
  // R16d: boss-stage summons in nest/gate use their own authored sheets (v004 brood guard, v005 gate sentinel).
  const summon=e.type==='RIFT_SUMMON_R12'&&run.ar90?.stage===3&&({nest:'v004',gate:'v005'})[run.ar90?.k];
  // CH2_ART_INSTALL_V1
  const ch2Art=mode==='library-sample'&&run.room>=9&&run.room<=17&&variant&&Object.hasOwn(g.versions,variant)&&q.get('ar978Atlas')!=='previous'&&!q.has('atlas-'+g.key)?variant:null;
  const version=e.type==='BAT_R2'?(hatch?'v003':ch2Art||'v002'):e.type==='RIFT_SUMMON_R12'?(summon&&Object.hasOwn(g.versions,summon)?summon:ch2Art||'v003'):q.get('atlas-'+g.key)||variant||g.active;
  return Object.hasOwn(g.versions,version)?{group:g,version,path:g.versions[version]}:null;
 }
 function file(ref){
  if(!bundled||!ref)return null;
  if(!images.has(ref)){const img=new Image();img.decoding='async';img.src=new URL(ref,bundled).href;images.set(ref,img);}
  return images.get(ref);
 }
 function atlas(ref){const a=file(ref),s=spec();return a?.complete&&a.naturalWidth===s?.cell*s.cols&&a.naturalHeight===s?.cell*(layouts.get(ref)?.rows??s.rows)?a:null;}
 return {ready,configure,validate,group,spec,selection,file,atlas,layout:ref=>layouts.get(ref),data:()=>definition,status:()=>state};
})();
if(typeof module!=='undefined')module.exports=AR978Atlas;
