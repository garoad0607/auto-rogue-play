// AR-97 isolated tower encounters; standard damage, hazard, and victory pipelines.
const AR97_TOWER_BOSS=(()=>{
 const enabled=(new URLSearchParams(location.search).get('tower')==='bosses'||/^tower-(3|6|9|12)$/.test(new URLSearchParams(location.search).get('ar98scene')||''));
 const specs={
  R03:{type:'BOSS_WATCHER',name:'심연의 눈',deck:['eyeCross','eyeRing','eyeMirror'],stay:155,move:46},
  R06:{type:'VOID_LORD',name:'공허의 기사',deck:['voidCleave','voidLane','voidRecall'],stay:114,move:42},
  R09:{type:'MYCO_WEAVER_R9',name:'균핵 군락주',deck:['rootSpoke','rootBloom','rootWave'],stay:168,move:25},
  R12:{type:'RIFT_WARDEN_R12',name:'균열 철갑병',deck:['ironTrack','ironSlam','ironBell'],stay:96,move:50}
 };
 const skills={
  eyeCross:['십자 시선',1.30,12],eyeRing:['심연의 고리',1.38,14],eyeMark:['시선 낙인',1.18,12],
  voidCleave:['공허의 반월',1.13,15],voidLane:['차원 가르기',1.25,15],voidGate:['쌍둥이 균열',1.40,14],
  rootSpoke:['방사 뿌리',1.40,13],rootBloom:['포자 고리',1.30,13],rootTrail:['연쇄 포자',1.14,12],
  ironTrack:['철갑 직선로',1.27,17],ironSlam:['철갑 강타',2.00,17],ironArc:['방패 회전',1.26,16]
 };
 const info=r=>enabled&&r?.mode==='tower'&&r.towerPlan?.boss&&!r.ar90?specs[r.towerPlan.templateId]:null;
 const matches=(r,e)=>!!e&&info(r)?.type===e.type;
 const phase=(r,e)=>matches(r,e)?e.ar97TowerPattern??null:null;
 const clampArena=v=>Math.max(86,Math.min(874,v));
 function attack(r,e,key,rage){
  const [label,warn,raw]=skills[key], angle=Math.atan2(r.hero.y-e.y,r.hero.x-e.x),ux=Math.cos(angle),uy=Math.sin(angle);
  const X=r.hero.x,Y=r.hero.y,B=e.x,C=e.y;
  const add=(h,extra=0)=>createHazard(r,{...h,warn:warn+extra,owner:e.id,unitId:e.id,pattern:'ar97Tower_'+key,damage:raw*(rage?1.1:1)});
  const circle=(x,y,radius,extra=0)=>add({type:'circle',x:clampArena(x),y:clampArena(y),radius},extra);
  const ring=(x,y,radius,inner)=>add({type:'ring',x,y,radius,inner});
  const lane=(x,y,a,len,width,back=0)=>add({type:'line',x:x-Math.cos(a)*back,y:y-Math.sin(a)*back,x1:x+Math.cos(a)*len,y1:y+Math.sin(a)*len,width});
  const fan=(r,arc)=>add({type:'fan',x:B,y:C,angle,arc,radius:r});
  switch(key){
   case 'eyeCross':lane(B,C,angle+Math.PI/5,225,33,225);lane(B,C,angle+Math.PI/5+Math.PI/2,225,33,225);break;
   case 'eyeRing':ring(B,C,178,94);break;
   case 'eyeMark':circle(X,Y,53);break;
   case 'voidCleave':fan(173,Math.PI*.84);break;
   case 'voidLane':lane(B,C,angle,335,52);break;
   case 'voidGate':circle(X-uy*52,Y+ux*52,65);circle(X+uy*52,Y-ux*52,65);break;
   case 'rootSpoke': for(let i=0;i<3;i++)lane(B,C,angle+.28+i*Math.PI*2/3,235,36);break;
   case 'rootBloom':ring(X,Y,128,60);break;
   case 'rootTrail':circle(X,Y,49);circle(X+ux*102,Y+uy*102,53,.50);break;
   case 'ironTrack':lane(B,C,angle,315,65);break;
   case 'ironSlam':circle(B,C,125);break;
   case 'ironArc':fan(182,Math.PI*1.18);break;
  }
  return {label,warn,span:warn+(key==='rootTrail'?.50:0)};
 }
// AR97 tower-only paired signatures. Insert before step() in tower-boss-patterns.js.
 const signatures={
  eyeMirror:['거울 시선',(r,e)=>{
   const {x,y}=r.hero,a=Math.atan2(y-e.y,x-e.x),ux=Math.cos(a),uy=Math.sin(a),nx=-uy,ny=ux;
   const side=((x+98*nx<90||x+98*nx>870||y+98*ny<90||y+98*ny>870)?-1:1);
   const lane=(off)=>({type:'line',x:x+nx*off-ux*182,y:y+ny*off-uy*182,x1:x+nx*off+ux*182,y1:y+ny*off+uy*182,width:47});
   return [
    {label:'첫 번째 시선',warn:1.28,damage:12,shapes:[lane(0)]},
    {label:'반사된 시선 · 첫 줄로 복귀 가능',warn:.92,damage:13,shapes:[lane(side*98)]}
   ];
  }],
  voidRecall:['되돌아오는 검기',(r,e)=>{
   const a=Math.atan2(r.hero.y-e.y,r.hero.x-e.x),ux=Math.cos(a),uy=Math.sin(a),x=e.x,y=e.y;
   const tx=clampArena(x+ux*188),ty=clampArena(y+uy*188);
   return [
    {label:'검기 발사',warn:1.25,damage:15,shapes:[{type:'fan',x,y,angle:a,arc:Math.PI*.73,radius:179}]},
    {label:'검기 귀환 · 직선에서 벗어나기',warn:1.02,damage:16,shapes:[{type:'line',x:tx,y:ty,x1:x,y1:y,width:46}]}
   ];
  }],
  rootWave:['뿌리 파동',(r,e)=>{
   const dx=r.hero.x-e.x,dy=r.hero.y-e.y;
   const vertical=Math.abs(dy)>=Math.abs(dx),p=vertical?r.hero.y:r.hero.x,q=vertical?e.y:e.x;
   const s=(p<180?1:p>780?-1:p>=q?1:-1);
   const across=(d)=>{const n=clampArena(p+s*d);return vertical?{type:'line',x:64,y:n,x1:896,y1:n,width:35}:{type:'line',x:n,y:64,x1:n,y1:896,width:35};};
   return [0,1,2].map((n)=>({label:['뿌리 파동 · 1/3','뿌리 파동 · 2/3','뿌리 파동 · 3/3'][n],warn:n?.74:1.32,damage:12+n,shapes:[across(n*72)]}));
  }],
  ironBell:['방패 반동',(r,e)=>{
   const a=Math.atan2(r.hero.y-e.y,r.hero.x-e.x),x=e.x,y=e.y;
   const tx=clampArena(x+Math.cos(a)*108),ty=clampArena(y+Math.sin(a)*108);
   return [
    {label:'방패 찍기 · 옆으로 회피',warn:1.36,damage:17,shapes:[{type:'fan',x,y,angle:a,arc:Math.PI*.60,radius:153}]},
    {label:'반동 고리 · 안쪽이나 바깥으로',warn:1.31,damage:15,shapes:[{type:'ring',x:tx,y:ty,inner:55,radius:118}]}
   ];
  }]
 };
 function signatureBeat(r,e,s,beat){
  const index=s.sigIndex,face=s.angle;
  for(const h of beat.shapes)createHazard(r,{...h,warn:beat.warn,owner:e.id,unitId:e.id,pattern:'ar97Tower_'+s.key+'_'+index,damage:beat.damage*(s.rage?1.1:1)});
  Object.assign(s,{kind:'warn',left:beat.warn,label:beat.label,face,beat:index+1});
  logRun(r,beat.label+' 예고');
 }
 function step(r,e,dt){
  const s=e.ar97TowerPattern??={kind:'wait',left:1.6,index:0,label:'',rage:false};
  const rage=e.hp<=e.maxHp*.30;
  if(rage&&!s.rage){s.rage=true;logRun(r,'분노 발동');}
  if(s.kind==='warn'){
   s.left=Math.max(0,...r.hazards.filter(h=>h.owner===e.id&&h.pattern?.startsWith('ar97Tower_')).map(h=>h.t));
   if(s.left>0)return;
   if(s.sig&&++s.sigIndex<s.sig.length){signatureBeat(r,e,s,s.sig[s.sigIndex]);return;}
   delete s.sig;delete s.sigIndex;delete s.beat;
   s.kind='recover';s.left=.62;s.label='빈틈';return;
  }
  s.left-=dt;
  if(s.kind==='recover'){
   if(s.left<=0){s.kind='wait';delete s.face;s.left=(s.rage?.8:1)*1.28/(r.towerPlan.scale?.attackSpeed||1);s.label='';}
   return;
  }
  const spec=info(r);
  if(s.left>0){if(dist(e,r.hero)>spec.stay)steer(r,e,r.hero,spec.move*(r.towerPlan.scale?.speed||1)*dt,Math.min(e.radius,27));return;}
  const key=spec.deck[s.index++%spec.deck.length];
  if(signatures[key]){
   s.key=key;s.angle=Math.atan2(r.hero.y-e.y,r.hero.x-e.x);s.sigIndex=0;s.sig=signatures[key][1](r,e);
   signatureBeat(r,e,s,s.sig[0]);return;
  }
  const cast=attack(r,e,key,s.rage);
  s.face=Math.atan2(r.hero.y-e.y,r.hero.x-e.x);
  Object.assign(s,{kind:'warn',left:cast.span,label:cast.label,key});
  logRun(r,cast.label+' 예고');
 }
 const wrap=old=>function(r,e,dt){if(!matches(r,e))return old(r,e,dt);return step(r,e,dt);};
 if(enabled){bossAI=wrap(bossAI);voidBossAI=wrap(voidBossAI);room09BossAI=wrap(room09BossAI);room12BossAI=wrap(room12BossAI);}
 const impacts=new WeakMap();
 function recent(run){return impacts.get(run)||[];}
 if(enabled){
  const base=updateHazards;
  updateHazards=function(run,dt){
   if(!info(run))return base(run,dt);
   const before=run.hazards.filter(h=>h.pattern?.startsWith('ar97Tower_')&&h.t<=dt
    &&run.enemies.some(e=>e.id===h.owner&&matches(run,e)&&!e.dead&&e.hp>0));
   const result=base(run,dt),now=run.playtime;
   let events=recent(run).filter(x=>now-x.at<.28);
   for(const h of before)if(!run.hazards.includes(h)){
    const e=run.enemies.find(x=>x.id===h.owner&&matches(run,x)&&!x.dead);
    if(!e)continue;
    const s=phase(run,e);
    events.push({...h,key:s?.key,face:s?.face,at:now});
   }
   impacts.set(run,events);
   return result;
  };
 }
 // AR-97 B: groggy ends the current cast (remaining signature beats included) the same way its last beat would.
 function cancel(r,e){
  const s=phase(r,e);if(!s||s.kind!=='warn')return false;
  delete s.sig;delete s.sigIndex;delete s.beat;
  s.kind='recover';s.left=.62;s.label='빈틈';return true;
 }
 return Object.freeze({enabled,info,matches,phase,specs,recent,cancel});
})();
