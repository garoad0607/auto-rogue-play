// Private AR-97 pilot. One source pose per new boss; the gait is derived offline.
const AR97_BOSS_PACK=(()=>{
 const params=new URLSearchParams(location.search);
 const previous=params.get('bosspack')==='previous';
 const directionQA=!previous&&params.get('riftDirections')!=='previous';
 const atlas=new Image();if(!previous)atlas.src='./harpy/boss-pack83.png';
 const turnAtlases=[new Image(),new Image()];
 if(directionQA){
  turnAtlases[0].src='./harpy/rift-golem-walk-final.png';
  turnAtlases[1].src='./harpy/rift-knight-walk-final.png';
 }
 const meleeAtlases=[new Image(),new Image()];
 if(directionQA){meleeAtlases[0].src='./harpy/rift-melee-r16h-altar.png?v=ar98-r16h';meleeAtlases[1].src='./harpy/rift-melee-r16h-gate.png?v=ar98-r16h';}
 const meleeReady=c=>{const im=meleeAtlases[c];return im&&im.complete&&im.naturalWidth===384&&im.naturalHeight===1024?im:null;};
 const useTurn=(run,s)=>!!run.ar90&&s.cell<2&&directionQA&&turnAtlases[s.cell].complete&&turnAtlases[s.cell].naturalWidth===512&&turnAtlases[s.cell].naturalHeight===640;
 const sector=a=>(Math.round((Math.PI/2-a)/(Math.PI/4))+8)%8;
 const rift={
  hall:{name:'수리 하피',skills:'깃털 발사·귀환 · 날개 휩쓸기 · 깃털비 · 급습 후 착지 반격',tip:'급습은 3단계 이상, 체력 50%부터.'},
  nest:{name:'딱정벌레 여왕',skills:'부하 소환 · 돌진 · 충격파 · 둥지 생성',tip:'둥지 생성은 3단계부터. 둥지를 먼저 없애세요.'},
  altar:{name:'봉인의 수호석',cell:0,color:'#6ee6e0',skills:'봉인 충전 · 밀쳐내기 · 끌어당기기 · 충격파',tip:'보호막이 열리는 동안 공격하세요. 끌어당기기는 3단계부터.'},
  gate:{name:'관문의 감시자',cell:1,color:'#ed97f8',skills:'지면 분출 · 둥지 소환 · 봉인 시험 · 돌진 · 충격파',tip:'2단계부터 둥지, 3단계부터 봉인 시험.'}
 };
 const campaign={
  2:{name:'뼈 방패병',cell:2,color:'#f5d098',skills:'방패 돌진 · 부채꼴 탄막 · 후반 추적 장판',opener:{charge:0,volley:9,aoe:12}},
  5:{name:'잿불 파수꾼',cell:3,color:'#ffaa61',skills:'정면 탄막 · 관통 돌진 · 후반 고리 · 소환',opener:{charge:3.2,volley:0,aoe:12}},
  8:{name:'포자 직조자',cell:4,color:'#f8bd61',skills:'부채꼴 포자 줄기 · 뿌리 구속 · 가로 연결선 · 소환',tip:'경고 원과 바닥 표식을 보고 이동하세요.'},
  11:{name:'균열의 집행관',cell:5,color:'#c5adff',skills:'전방 휩쓸기 · 균열 돌진 · 지면 분출 · 부하 소환'},
  14:{name:'외눈의 황금 감시자',cell:6,color:'#f3cd74',skills:'부채꼴 탄막 · 돌진 · 후반 추적 장판',opener:{charge:3.4,volley:0,aoe:12}},
  17:{name:'심연 군주',cell:7,color:'#f9aab6',skills:'관통 돌진 · 탄막 · 후반 고리 · 소환',opener:{charge:0,volley:6,aoe:9}}
 };
 // Match each original campaign boss's visible idle height, not the atlas cell.
 // [original opaque height in 128-wide equivalents, new atlas opaque height].
 const campaignBodyHeight={2:[112,100],5:[109.5,100],8:[73.5,92],11:[88,100],14:[112,95],17:[109.5,99]};
 function actorSize(run,size){
  const h=!run.ar90&&run.mode==='campaign'?campaignBodyHeight[run.room]:null;
  return h?size*h[0]/h[1]:size;
 }
 const ready=()=>!previous&&atlas.complete&&atlas.naturalWidth===1024&&atlas.naturalHeight===1152;
 const poseMap=new WeakMap;
 const bossKey=run=>run.ar90?.stage===3?rift[run.ar90.k]:!run.ar90&&run.mode==='campaign'?campaign[run.room]:null;
 function spec(run,e){
  const s=bossKey(run);
  return s?.cell!=null&&e.type===G37_ROOMS[run.room]?s:null;
 }
 function init(run){
  if(!previous&&!run.ar90&&run.mode==='campaign'&&campaign[run.room]?.opener)
   Object.assign(run.bossPatterns,campaign[run.room].opener);
 }
 function riftDeck(st,phase2){
  if(previous)return null;
  const high=st.tier>=7&&phase2;
  if(st.k==='altar')return high?['push','shockwave','sweep','pull']:st.tier>=3?['push','pull','dash','shockwave','sweep']:['push','dash','shockwave','sweep'];
  if(st.k==='gate'&&st.gate>=3)return phase2?['raiseNest','shockwave','sealTrial','eruption','dash']:['eruption','raiseNest','sealTrial','dash','shockwave'];
  return null;
 }
 const rageAt=new WeakMap();
 const campaignRageDamageTags=new Set(['bossAOE','bossCharge','voidPierce','voidRing','voidContact','bossBolt','voidBolt','room09WeaveA','room09LinkB']);
 function campaignRage(run,e){
  if(previous||!run?.ar97BossReview||run.ar90||e?.type!==G37_ROOMS[run.room]||e.dead||e.hp<=0||!(e.maxHp>0))return false;
  if(!rageAt.has(run)&&e.hp<=e.maxHp*.30)rageAt.set(run,run.playtime);
  return rageAt.has(run);
 }
 function rageDamage(run,e,type,raw){return campaignRageDamageTags.has(type)&&campaignRage(run,e)?raw*1.1:raw;}
 function rageAge(run){const at=rageAt.get(run);return at==null?-1:Math.max(0,run.playtime-at);}
 function norm(a){return Math.atan2(Math.sin(a),Math.cos(a));}
 function track(run,e,now){
  let p=poseMap.get(e);
  if(!p){p={x:e.x,y:e.y,angle:Math.PI/2,left:run.hero.x<e.x,dir:sector(Math.atan2(run.hero.y-e.y,run.hero.x-e.x)),distance:0,until:-1};poseMap.set(e,p);return;}
  const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
  p.x=e.x;p.y=e.y;
  const warning=run.hazards?.find(h=>h.owner===e.id&&h.warn>0);
  const r12=e.type==='RIFT_WARDEN_R12'?run.room12:null;
  const cast=Boolean(warning||e.windup>0||run.room===8&&run.room09State?.cast||r12&&!['wait','recover'].includes(r12.phase));
  if(cast&&!p.cast){
   const angle=r12?.angle??warning?.angle??(warning?.x1!=null?Math.atan2(warning.y1-warning.y,warning.x1-warning.x):Math.atan2(run.hero.y-e.y,run.hero.x-e.x));
   if(Math.abs(Math.cos(angle))>.26)p.left=Math.cos(angle)<0;
   p.dir=sector(angle);
  }
  p.cast=cast;
  if(!cast&&d>1e-5&&d<16){
   const a=Math.atan2(dy,dx);
   if(Math.abs(norm(a-p.angle))>Math.PI/8+.06)p.angle=Math.round(a/(Math.PI/4))*Math.PI/4;
   if(Math.abs(norm(a-(Math.PI/2-p.dir*Math.PI/4)))>Math.PI/8+.06)p.dir=sector(a);
   if(Math.abs(Math.cos(p.angle))>.26)p.left=Math.cos(p.angle)<0;
   p.distance+=d;p.until=now+.064;
  }
  if(cast)p.until=-1;
 }
 function observe(run){
  if(previous||bossKey(run)?.cell==null)return;
  for(const e of run.enemies)if(!e.dead&&spec(run,e))track(run,e,run.playtime);
 }
 function pose(run,e,size){
  // paintWorld passes copies of entities; use the same live unit for both shadow and body.
  const unit=run.enemies.find(x=>x.id===e.id&&x.type===e.type), p=unit&&poseMap.get(unit);
  const walked=p&&!p.cast&&p.until>=run.playtime;
  return {row:walked?1+Math.floor(p.distance/(20*size/128)*8)%8:0,left:p?.left??run.hero.x<e.x,dir:p?.dir??sector(Math.atan2(run.hero.y-e.y,run.hero.x-e.x)),cast:!!p?.cast};
 }
 function ground(ctx,e,size,run){
  const s=spec(run,e);if(!ready()||!s)return false;
  size=actorSize(run,size);
  const p=pose(run,e,size), k=size/128;
  const groundY=useTurn(run,s)?(s.cell===0?2:4)*k:-5*k;
  ctx.save();ctx.scale(p.left?-1:1,1);ctx.fillStyle='#0a070fb0';ctx.beginPath();ctx.ellipse(0,groundY,32*k,11*k,0,0,Math.PI*2);ctx.fill();
  if(!useTurn(run,s))AR97_PACK_FEET[s.cell].forEach(([x,y],i)=>{
   const phase=p.row?((p.row-1+i*4)%8)/8:0;if(p.row&&phase>=.5)return;
   const slide=p.row?5*(1-4*phase):0;
   ctx.fillStyle='#09070bd0';ctx.beginPath();ctx.ellipse((x-64+slide)*k,(y-108)*k,6*k,2.5*k,0,0,Math.PI*2);ctx.fill();
  });ctx.restore();return true;
 }
 function draw(ctx,e,size,run,originY){
  const s=spec(run,e);if(!ready()||!s)return false;
  const actor=actorSize(run,size),{row,left,dir,cast}=pose(run,e,actor),k=actor/128;
  if(AR98_BOSS_DASH.draw(ctx,run,e,(size-actor)/2,originY*size-108*k+(useTurn(run,s)?(s.cell===0?7:9)*k:0),actor,actor))return true;
  const useDirection=useTurn(run,s);
  const melee=useDirection&&typeof AR98_BOSS_MELEE_GROGGY!=='undefined'?AR98_BOSS_MELEE_GROGGY.pose?.(run,e):null,mim=melee&&meleeReady(s.cell);
  if(mim){
   const unit=run.enemies.find(x=>x.id===e.id&&x.type===e.type),pm=unit&&poseMap.get(unit);if(pm)pm.dir=sector(melee.angle);
   AR98_BREATH.mark(e,false);ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(mim,{windup:0,impact:1,recover:2}[melee.phase]*128,sector(melee.angle)*128,128,128,(size-actor)/2,originY*size-108*k+(s.cell===0?7:9)*k,actor,actor);
   ctx.restore();return true;
  }
  AR98_BREATH.mark(e,row===0);
  ctx.save();ctx.imageSmoothingEnabled=false;
  const rage=rageAge(run);if(rage>=0&&run.room!==11)drawRoom12RageAura(ctx,size,rage,run.settings?.lowFx);
  if(useDirection?dir>4:left){ctx.translate(size,0);ctx.scale(-1,1);}
  if(cast&&!run.settings?.lowFx){ctx.shadowColor=s.color;ctx.shadowBlur=5;}
  const footY=originY*size;
  if(AR98_BREATH.original&&row===0&&!cast&&!e.dead&&e.hp>0&&!(e.windup>0)&&!run.settings?.lowFx){
   const breath=(1-Math.cos(run.playtime*Math.PI*2/2.4))/2;
   ctx.translate(0,footY);
   ctx.scale(1,1+breath*.02);
   ctx.translate(0,-footY);
  }
  if(useDirection){
   const frame=row&&!cast?Math.floor((row-1)/2)%4:0;
   const footOffset=(s.cell===0?7:9)*k;
   ctx.drawImage(turnAtlases[s.cell],frame*128,Math.min(dir,8-dir)*128,128,128,(size-actor)/2,footY-108*k+footOffset,actor,actor);
  }else ctx.drawImage(atlas,s.cell*128,row*128,128,128,(size-actor)/2,footY-108*k,actor,actor);
  ctx.restore();return true;
 }
 function prepare(){
  if(previous)return Promise.resolve();
  return directionQA?Promise.all([atlas.decode(),Promise.allSettled(turnAtlases.map(image=>image.decode()))]):atlas.decode();
 }
 return {rift,campaign,previous,prepare,ready,actorSize,bossKey,spec,init,riftDeck,campaignRage,rageDamage,rageAge,observe,track,pose,draw,ground};
})();
