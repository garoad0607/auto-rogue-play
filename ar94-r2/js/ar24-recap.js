/* AR-24: observational run recap; no RNG, balance, or result-history changes. */
const AR24Recap=(()=>{
 const OTHER='other';
 const weapon={
  sword:['회전검','#748ca6','◆'],lightning:['번개 구체','#9696bc','ϟ'],flame:['화염 파동','#b17a63','▲'],
  gale:['검풍 방출','#78a3a6','≋'],fireWall:['화염 장벽','#b58a70','▥'],other:['기타','#9198a5','·']
 };
 const tags={sword:'sword',lightning:'lightning',splitLightning:'lightning',lightningFinisher:'lightning',
             flame:'flame',rageFlame:'flame',burn:'flame',burnBurst:'flame',gale:'gale',fireWall:'fireWall'};
 const foes={bossAOE:'BOSS_WATCHER',bossCharge:'BOSS_WATCHER',bossBolt:'BOSS_WATCHER',
  voidContact:'VOID_LORD',voidRing:'VOID_LORD',voidBolt:'VOID_LORD',voidPierce:'VOID_LORD',
  r8SentryBolt:'FUNGAL_SENTRY_R8',r10WatcherBolt:'VOID_WATCHER_R10',r11ArcaneBolt:'RIFT_ARCANIST_R11',
  room07Spore:'SPORELING_R7',room09WeaveA:'MYCO_WEAVER_R9',room09LinkB:'MYCO_WEAVER_R9'};
 const fresh=partial=>({v:1,damage:{},partial});
 const state=run=>run.ar24Recap??(run.ar24Recap=fresh(true));
 const sourceKey=(run,tag)=>Object.hasOwn(tags,tag)?tags[tag]:
  (tag==='collectionHit'||tag==='collectionArrowHit')&&conversionDevSpec(run)?'convert:'+run.collectionConversion:OTHER;
 const knownKey=k=>Object.hasOwn(weapon,k) || (typeof k==='string' && /^convert:[0-2]:[0-2]$/.test(k));
 function record(run,before,after,tag){
  const lost=before-after;
  if(!(lost>0)||!Number.isFinite(lost))return;
  const key=sourceKey(run,tag), d=state(run).damage;
  d[key]=(d[key]||0)+lost;
 }
 function foeName(source,owner){
  for(const code of [owner,source,Object.hasOwn(foes,source)?foes[source]:null]){
   if(typeof code==='string'&&Object.hasOwn(CONFIG.foes,code)){
    const f=CONFIG.foes[code]; if(typeof f.name==='string'&&f.name)return f.name;
   }
  }
  return source==='impBolt'?'임프':null;
 }
 function lethal(run,before,after,source,owner){
  if(before>0&&after===0)state(run).killer=owner===false?null:foeName(source,owner);
 }
 function restore(run){
  if(run.ar24Recap==null)return;
  const raw=run.ar24Recap;
  if(raw.v!==1||!raw.damage||typeof raw.damage!=='object'||Array.isArray(raw.damage)){delete run.ar24Recap;return;}
  const clean=fresh(raw.partial!==false);
  for(const[k,n]of Object.entries(raw.damage))if(knownKey(k)&&Number.isFinite(n)&&n>0)clean.damage[k]=n;
  if(typeof raw.killer==='string'&&raw.killer.length<=60)clean.killer=raw.killer;
  run.ar24Recap=clean;
 }
 function summary(damage,win){
  const pairs=Object.entries(damage||{}).filter(([k,n])=>knownKey(k)&&Number.isFinite(n)&&n>0);
  const total=pairs.reduce((sum,[,n])=>sum+n,0);
  if(!(total>0)||!Number.isFinite(total))return [];
  const eligible=pairs.filter(([k,n])=>k!==OTHER&&n/total>=.01).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).slice(0,win?3:2);
  const keep=new Set(eligible.map(([k])=>k));
  const rest=pairs.reduce((sum,[k,n])=>keep.has(k)?sum:sum+n,0);
  if(rest>0)eligible.push([OTHER,rest]);
  const rows=eligible.map(([key,n],i)=>{const exact=n/total*100,percent=Math.floor(exact);return{key,percent,exact,rem:exact-percent,i};});
  const missing=100-rows.reduce((sum,x)=>sum+x.percent,0);
  const rank=[...rows].sort((a,b)=>b.rem-a.rem||a.i-b.i);
  for(let i=0;i<missing;i++)rank[i%rank.length].percent++;
  return rows;
 }
 function label(key){
  if(Object.hasOwn(weapon,key))return weapon[key];
  const spec=CONVERSION_DEV_GRADES[key.slice(8)];
  return spec?[spec.label, ['#96a77b','#a095bd','#ad927c'][spec.index],'✧']:weapon.other;
 }
 function render(run,result){
  const saved=run.ar24Recap, rows=summary(saved?.damage,result.win);
  const death=!result.win&&result.remainingHP<=0;
  const html=rows.map(({key,percent,exact})=>{
   const [name,color,icon]=label(key);
   return '<li class="ar24-row" style="--ar24-accent:'+color+'"><span class="ar24-icon" aria-hidden="true">'+icon+'</span><span class="ar24-name">'+esc(name)+'</span><span class="ar24-bar" aria-hidden="true"><i style="width:'+exact+'%"></i></span><strong class="ar24-pct">'+percent+'%</strong></li>';
  }).join('');
  return '<section class="ar24-recap" aria-label="피해 비중">'+(death?'<p class="ar24-cause">'+(saved?.killer?esc(saved.killer)+'에게 쓰러짐':'원인 미확인')+'</p>':'')+
   '<div class="ar24-heading"><b>피해 비중</b>'+(!saved||saved.partial?'<small>집계 시작 이후</small>':'')+'</div>'+
   (html?'<ul>'+html+'</ul>':'<p>집계된 피해 없음</p>')+'</section>';
 }
 return {fresh,restore,record,lethal,summary,render};
})();
