const MOVE_KEYS=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
function resetMovement(){
 keyState.clear();joystickState={active:false,id:null,x:0,y:0};
 if(RUN&&RUN.controls)setMove(RUN,0,0);
 const knob=$('joyKnob');if(knob){knob.style.transform='translate(-50%,-50%)';}
 const base=$('joystick');if(base)base.classList.remove('active');
}
function syncControls(){
 if(RUN.scene!=='COMBAT'||RUN.backgroundPaused||RUN.manualPaused||RUN.awaitingResume||currentDialog){setMove(RUN,0,0);return;}
 let x=0,y=0;
 if(keyState.has('KeyA')||keyState.has('ArrowLeft'))x--;
 if(keyState.has('KeyD')||keyState.has('ArrowRight'))x++;
 if(keyState.has('KeyW')||keyState.has('ArrowUp'))y--;
 if(keyState.has('KeyS')||keyState.has('ArrowDown'))y++;
 if(joystickState.active){x+=joystickState.x;y+=joystickState.y;}
 if(RUN.room===0&&Math.hypot(x,y)>0){const s=ar23Get(RUN);if(!s.moved){s.moved=true;s.movedAt=RUN.roomTimer;}}
 setMove(RUN,x,y);
}
function wireJoystick(){
 const base=$('joystick'),knob=$('joyKnob');if(!base||!knob)return;
 const update=(e)=>{
  const b=base.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
  const radius=Math.max(1,Math.min(b.width,b.height)*.34);
  let x=(e.clientX-cx)/radius,y=(e.clientY-cy)/radius;
  const len=Math.hypot(x,y);if(len>1){x/=len;y/=len;}
  joystickState.x=x;joystickState.y=y;
  knob.style.transform=`translate(calc(-50% + ${Math.round(x*radius)}px),calc(-50% + ${Math.round(y*radius)}px))`;
  syncControls();
 };
 base.addEventListener('pointerdown',e=>{
  if(RUN.scene!=='COMBAT'||currentDialog)return;
  e.preventDefault();joystickState.active=true;joystickState.id=e.pointerId;
  base.classList.add('active');base.setPointerCapture(e.pointerId);update(e);
 });
 base.addEventListener('pointermove',e=>{if(joystickState.active&&joystickState.id===e.pointerId){e.preventDefault();update(e)}});
 const release=e=>{if(joystickState.id!==e.pointerId)return;e.preventDefault();joystickState.active=false;joystickState.id=null;joystickState.x=0;joystickState.y=0;knob.style.transform='translate(-50%,-50%)';base.classList.remove('active');syncControls();};
 base.addEventListener('pointerup',release);base.addEventListener('pointercancel',release);
 base.addEventListener('lostpointercapture',e=>{if(joystickState.id===e.pointerId)release(e)});
}
async function initialize(){
 const loaded=await ar87BootCampaign();PROFILE_META=sanitizeMeta(loaded.meta);
 // AR-98 review route only (storage is namespaced by harpy/isolation.js): every family conversion unlocked.
 if(typeof HALL_PREVIEW_ART!=='undefined'&&new URLSearchParams(location.search).get('ar98unlock')!=='0'){const c=PROFILE_META.collection;c.owned=c.owned.map(g=>g.map(()=>true));}
 const equipped=collectionEquipped();
 if(equipped){
  const spec=CONVERSION_DEV_GRADES[equipped.key];
  Object.assign(collectionDemo,{tab:'convert',family:spec.index,grade:spec.grade});
 }
 if(loaded.run?.ar87Settlement&&!loaded.run.ar87Lobby&&['CARD','ROOM_CLEAR','RESULT'].includes(loaded.run.scene)){
  RUN=loaded.run;SAVED_RUN=null;renderScene(true);
 }else if(loaded.run){SAVED_RUN=loaded.run;RUN=createRun();RUN.settings={...SAVED_RUN.settings};titleView();LAST_SCENE='TITLE';}
 else{RUN=createRun();titleView();LAST_SCENE='TITLE'}
 if(!loaded.ok){setTimeout(()=>flash('캠페인 저장 기록을 확인할 수 없어 진행을 잠갔어요.'),250)}
 if(loaded.migrationDeferred){setTimeout(()=>flash('기존 기록은 보존됐어요. 저장을 다시 시도하려면 새로고침해 주세요.'),250)}
 window.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){
   resetMovement();
   if(RUN.scene==='COMBAT'){
    RUN.backgroundPaused=true;RUN.awaitingResume=true;
    if(!ar87FrameSettlement)void ar87SaveAction(()=>save(false),{immediate:true,quiet:true});
   }
  }else if(RUN.scene==='COMBAT'&&!ar87FrameSettlement&&!ar87SaveBlocked){
   RUN.backgroundPaused=false;RUN.awaitingResume=true;openDialog('resume');lastFrame=0;
  }
 });
 window.addEventListener('pagehide',()=>{
  if(RUN.scene!=='COMBAT'||ar87FrameSettlement)return;
  RUN.awaitingResume=true;
  void ar87SaveAction(()=>save(false),{immediate:true,quiet:true});
 });
 document.addEventListener('keydown',e=>{
  if(MOVE_KEYS.has(e.code)&&RUN.scene==='COMBAT'){
    e.preventDefault();if(!e.repeat){keyState.add(e.code);syncControls()}return;
  }
  if(e.key==='Escape'&&RUN.scene==='COMBAT'){
    e.preventDefault();if(currentDialog==='quit')openDialog('pause');else if($('dlgCloseSkill')?.dataset.ar61Back==='build')$('dlgCloseSkill').click();else if(currentDialog)closeDialog();else openDialog('pause');
  }
 });
 document.addEventListener('keyup',e=>{if(MOVE_KEYS.has(e.code)){e.preventDefault();keyState.delete(e.code);syncControls()}});
 window.addEventListener('blur',resetMovement);
 document.addEventListener('contextmenu',e=>{if(e.target.closest('canvas'))e.preventDefault()});
 if(false&&'serviceWorker'in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))navigator.serviceWorker.register('./sw.js').catch(()=>{});
 requestAnimationFrame(frame);
}
const ROOM12_BOSS='RIFT_WARDEN_R12', ROOM12_ADD='RIFT_SUMMON_R12';
const ROOM12_PHASE_2_HP=.30, ROOM12_RAGE_MULTIPLIER=1.10;
const ROOM12_LIMIT={sweep:161,dash:340,dashWidth:49,eruption:60};
const ROOM12_SWEEP_HALF_ANGLE=70*Math.PI/180;
const ROOM12_TIMING={
 sweep:{warn:.9,recover:1,damage:25},
 dash:{warn:1.2,recover:1.4,damage:30},
 eruption:{warn:1.1,recover:.8,damage:22,interval:.15},
 summon:{warn:1,recover:1.5}
};
CONFIG.foes[ROOM12_BOSS]={name:'균열 감시자',hp:2200,damage:25,speed:58,interval:1,windup:.9,radius:52,range:ROOM12_LIMIT.sweep};
CONFIG.foes[ROOM12_ADD]={
 name:'소환 돌격병',hp:210,damage:24,speed:120,interval:1.2,windup:.35,radius:17,range:31
};
CONFIG.rooms[11]={name:'균열 감시자',subtitle:'균열 감시자 · 중간 보스',timerLimit:90,chapter:2,waves:[{at:0,[ROOM12_BOSS]:1}],scheduled:1};
const AR87_DEEP_ROOM_SUBTITLES=Object.freeze([
 '균열 너머에서 되살아난 폐허','공허가 물든 정예 회랑','심연 감시자 · 심화 전투',
 '무너진 서고 깊은 곳','공허가 번진 균열 감옥','공허 군주 · 캠페인 최종 보스'
]);
for(let i=0;i<CHAPTER3_SIZE;i++){
 const original=CONFIG.rooms[i];
 CONFIG.rooms[CHAPTER3_START+i]={...original,name:'심화 · '+original.name,subtitle:AR87_DEEP_ROOM_SUBTITLES[i],chapter:2,waves:original.waves.map(wave=>({...wave}))};
 ROOM_BLOCKS[CHAPTER3_START+i]=ROOM_BLOCKS[i].map(block=>({...block}));
}
CONFIG.rooms[11].timerLimit=95;
function canContinueRoom13(run){
 return run?.room===11&&run.rulesetVersion==='REV2'&&!run.r12Prototype&&run.scene==='RESULT'&&run.result?.room===12&&run.result.win===true;
}
function canContinueRoom12(run){
 if(run?.room!==10||run.r11DevMode||run.r12Prototype||run.rulesetVersion!=='REV2')return false;
 return run.scene==='ROOM_CLEAR'||(run.scene==='RESULT'&&run.result?.win===true&&run.result.room===11&&run.finalResult==='ROOM11_COMPLETE');
}
const clearRoomBeforeRoom12=clearRoom;
clearRoom=function(run){
 if(run.room!==10||run.r11DevMode||run.rulesetVersion!=='REV2')return clearRoomBeforeRoom12(run);
 if(run.scene!=='COMBAT')return;
 run.lastRoomCrystal=0;
 roomCrystalReward(run);
 run.scene='ROOM_CLEAR';
 run.selectionStatus='none';
 run.cardOffers=[];
 logRun(run,'11룸 클리어 · 12룸 진행 대기');
};
const R12_ORDER=['sweep','dash','eruption'];
const R12_LABELS={sweep:'전방 휩쓸기',dash:'균열 돌진',eruption:'지면 분출',summon:'부하 소환'};
function room12CheckVictory(run){
 if(run.scene!=='COMBAT'||run.room!==11||!run.enemies.some(e=>e.type===ROOM12_BOSS&&e.dead))return false;
 if(ar87CampaignRules(run)||run.mode==='tower'){
  processLevelThresholds(run);
  if(run.pendingLevelUps>0&&!AR83V2.legal(run).length)run.pendingLevelUps=0;
  if(run.pendingLevelUps>0){
   run.pendingRoomClear=true;run.ar87Settlement={status:'pending',room:12};
   run.scene='CARD';run.cardOffers=[];run.offeredCardIds=[];run.selectionStatus='offered';run.controls={x:0,y:0};
  }else clearRoom(run);
  return true;
 }
 if(run.rulesetVersion==='REV2'&&!run.r12Prototype)roomCrystalReward(run);
 run.enemies=[];run.hazards=[];run.projectiles=[];run.room12=null;
 finish(run,true,'12룸 보스 처치');return true;
}
function room12State(run){
 return run.room12??={phase:'wait',left:1,next:0,used:0};
}
function room12Point(x,y,margin){
 return {x:clamp(x,64+margin,896-margin),y:clamp(y,64+margin,896-margin)};
}
function room12EruptionPoints(run,count){
 const h=run.hero;
 const inward=Math.hypot(480-h.x,480-h.y)>260;
 const escape=inward?Math.atan2(480-h.y,480-h.x):rand(run)*Math.PI*2;
 const dx=Math.cos(escape),dy=Math.sin(escape);
 const points=[{x:h.x,y:h.y}];
 const near=[],outer=[];
 // Reserve one escape lane and use outer candidates only when the wall limits nearby space.
 const rotation=rand(run)*Math.PI*2;
 for(const radius of [65,80,95,110,125,140,155,180,200,220,235]){
  const candidates=radius<=155?near:outer;
  for(let i=0;i<48;i++){
   const a=rotation+i*Math.PI/24+(rand(run)-.5)*.08;
   const r=radius+(rand(run)-.5)*20;
   const x=Math.cos(a)*r,y=Math.sin(a)*r;
   const px=h.x+x,py=h.y+y;
   const projection=clamp(x*dx+y*dy,80,275);
   if(px>=64&&px<=896&&py>=64&&py<=896&&Math.hypot(x-dx*projection,y-dy*projection)>78)
    candidates.push({x:px,y:py});
  }
 }
 for(const candidates of [near,outer]){
  while(points.length<count&&candidates.length){
   const index=Math.floor(rand(run)*candidates.length);
   const [point]=candidates.splice(index,1);
   if(points.every(p=>dist(p,point)>=36))points.push(point);
  }
 }
 return points;
}
function room12Cast(run,e,s,kind){
 const h=run.hero,angle=Math.atan2(h.y-e.y,h.x-e.x);
 s.kind=kind;s.phase='warn';s.left=ROOM12_TIMING[kind].warn;s.angle=angle;s.g37Id=kind==='summon'?null:g37Mark(run,'r12:'+run.playtime);
 s.castClock=s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1;
 if(kind==='dash'){
  let end={x:e.x,y:e.y};
  for(let d=1;d<=ROOM12_LIMIT.dash;d++){
   const p=room12Point(e.x+Math.cos(angle)*d,e.y+Math.sin(angle)*d,e.radius);
   if(Math.abs(dist(e,p)-d)>.00001||lineBlocked(run,end,p,e.radius))break;
   end=p;
  }
  s.end=end;s.origin={x:e.x,y:e.y};s.hit=false;
 }
 if(kind==='eruption'){
  s.slamAt=null;
  s.points=room12EruptionPoints(run,7);
  s.bursts=[];
  s.index=0;
 }
 if(kind==='summon'){
  const open=Math.atan2(480-e.y,480-e.x);
  s.points=[-1,1].map(sign=>room12Point(e.x+Math.cos(open+sign*.65)*160,e.y+Math.sin(open+sign*.65)*160,24));
 }
 logRun(run,R12_LABELS[kind]+' 예고');
}
function room12Recover(s){
 s.phase='recover';s.left=ROOM12_TIMING[s.kind].recover;s.cancelled=false;
}
function room12BossDamage(s,kind){
 return ROOM12_TIMING[kind].damage*(s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1);
}
function room12Erupt(run,e,s){
 if(s.index===0)s.slamAt={x:e.x,y:e.y,at:run.playtime};
 const p=s.points[s.index++];
 if(dist(p,run.hero)<=ROOM12_LIMIT.eruption+15)hurtHero(run,room12BossDamage(s,'eruption'),ROOM12_BOSS,s.g37Id);
 s.bursts.push({x:p.x,y:p.y,at:run.playtime});
 if(s.index===s.points.length)room12Recover(s);
 else {s.phase='erupt';s.left=ROOM12_TIMING.eruption.interval;}
}
function room12BossAI(run,e,dt){
 const h=run.hero,s=room12State(run);
 const wasWalking=s.walking;
 s.walking=false;
 if(s.rageAt==null&&e.hp<=e.maxHp*ROOM12_PHASE_2_HP){
  s.rageAt=run.playtime;
  logRun(run,'균열 감시자 분노 · 페이즈 2');
 }
 const liveClock=(s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1)*(run.mode==='tower'&&['wait','recover'].includes(s.phase)?run.towerPlan.scale.attackSpeed:1);
 const attackDt=dt*(s.phase==='warn'?(s.castClock??=1):liveClock);
 if(s.phase==='dash'){
  const from={x:e.x,y:e.y},remaining=dist(from,s.end),step=Math.min(600*attackDt*(run.mode==='tower'?run.towerPlan.scale.speed:1),remaining);
  if(remaining>0){
   e.x+=(s.end.x-e.x)*step/remaining;e.y+=(s.end.y-e.y)*step/remaining;
   const vx=e.x-from.x,vy=e.y-from.y;
   const t=clamp(((h.x-from.x)*vx+(h.y-from.y)*vy)/(step*step),0,1);
   if(!s.hit&&Math.hypot(h.x-from.x-vx*t,h.y-from.y-vy*t)<=ROOM12_LIMIT.dashWidth+15){
    s.hit=true;hurtHero(run,room12BossDamage(s,'dash'),ROOM12_BOSS,s.g37Id);
   }
  }
  if(remaining<=step+1e-8)room12Recover(s);
  return;
 }
 s.left-=attackDt;
 if(s.left>1e-8){
  if(s.phase==='wait'&&dist(e,h)>105){
   const x=e.x,y=e.y;
   steer(run,e,h,enemyConfig(run,ROOM12_BOSS).speed*dt,e.radius);
   const distance=Math.hypot(e.x-x,e.y-y);
   s.walking=distance>1e-6;
   if(s.walking){
    s.walkDistance=(wasWalking?s.walkDistance:0)+distance;
   }
  }
  return;
 }
 if(s.phase==='recover'){s.phase='wait';s.left=s.rageAt!=null?.5:1;return;}
 if(s.phase==='erupt'){room12Erupt(run,e,s);return;}
 if(s.phase==='wait'){
  const threshold=[.60,ROOM12_PHASE_2_HP][s.used];
  if(threshold!==undefined&&e.hp/e.maxHp<=threshold&&!targetEnemies(run).some(x=>x.type===ROOM12_ADD)){
   room12Cast(run,e,s,'summon');return;
  }
  room12Cast(run,e,s,R12_ORDER[s.next]);
  s.next=(s.next+1)%R12_ORDER.length;return;
 }
 if(s.kind==='dash'){s.phase='dash';return;}
 if(s.kind==='eruption'){room12Erupt(run,e,s);return;}
 if(s.kind==='sweep'){
  const angle=Math.atan2(h.y-e.y,h.x-e.x)-s.angle;
  if(dist(e,h)<=ROOM12_LIMIT.sweep+1e-9&&Math.cos(angle)>=Math.cos(ROOM12_SWEEP_HALF_ANGLE)-1e-9)
   hurtHero(run,room12BossDamage(s,'sweep'),ROOM12_BOSS,s.g37Id);
 }
 if(s.kind==='summon'){
  s.portals=[];
  for(const p of s.points){
   const add=spawnEnemy(run,ROOM12_ADD,{room12Position:p});
   s.portals.push({x:add.x,y:add.y,at:run.playtime});
   add.r12Wake=run.playtime+.8;
  }
  s.used++;
 }
 room12Recover(s);
}
function room12EffectProgress(state,duration){
 const timing=ROOM12_TIMING[state.kind];
 if(state.phase!=='recover'||!timing||state.cancelled)return null;
 const age=timing.recover-state.left;
 return age>=0&&age<duration?age/duration:null;
}
function drawRoom12Impact(ctx,run,e,s){
 const low=run.settings?.lowFx;
 const progress=room12EffectProgress(s,.30);
 if(progress===null&&s.phase!=='dash')return;
 const fade=1-(progress??0);
 ctx.save();
 ctx.globalAlpha=fade*(low?.52:.88);
 if(s.kind==='sweep'){
  const start=s.angle-ROOM12_SWEEP_HALF_ANGLE,end=s.angle+ROOM12_SWEEP_HALF_ANGLE;
  const radius=ROOM12_LIMIT.sweep;
  ctx.strokeStyle='#a049ed';ctx.lineWidth=low?9:18;
  ctx.beginPath();ctx.arc(e.x,e.y,radius-10,start,end);ctx.stroke();
  ctx.strokeStyle='#f8dcff';ctx.lineWidth=low?3:5;
  ctx.beginPath();ctx.arc(e.x,e.y,radius-3,start,end);ctx.stroke();
 }else if(s.kind==='dash'){
  const travelled=dist(s.origin,e);
  ctx.translate(e.x,e.y);ctx.rotate(s.angle);
  ctx.lineCap='round';ctx.strokeStyle='#ba69ff';ctx.lineWidth=low?3:6;
  for(const offset of (low?[0]:[-21,0,21])){
   ctx.beginPath();ctx.moveTo(-Math.min(travelled,96),offset);ctx.lineTo(-6,offset);
   if(travelled>6)ctx.stroke();
  }
  if(progress!==null&&travelled>0){
   ctx.strokeStyle='#efccff';ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(0,0,9+progress*24,18+progress*29,0,0,Math.PI*2);ctx.stroke();
  }
 }
 ctx.restore();
}
/* AR-10: read-only visual cues for rooms 12, 15, and 18. */
function ar10Eruption(ctx,r,s){
 if(s.kind!=='eruption'||s.rageAt==null||!['warn','erupt'].includes(s.phase)||!s.points?.length)return;
 const h=r.hero,burst=s.phase==='warn'?0:s.index,points=s.points.slice(burst),scale=ROOM12_RAGE_MULTIPLIER;
 const t=Math.max(0,s.left/(s.phase==='warn'?(s.castClock??1):scale)),interval=ROOM12_TIMING.eruption.interval/scale;
 const speed=h.speed*(rageActive(r)?1.15:1),margin=ROOM12_LIMIT.eruption+15;
 if(!points.length)return;
 ctx.save();
 const u=clamp(s.left/(s.phase==='warn'?ROOM12_TIMING.eruption.warn:ROOM12_TIMING.eruption.interval),0,1);
 ctx.strokeStyle='#fff1db';ctx.lineWidth=2;ctx.beginPath();ctx.arc(points[0].x,points[0].y,6+(ROOM12_LIMIT.eruption-6)*u,0,Math.PI*2);ctx.stroke();
 let best=null;
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,dx=Math.cos(a),dy=Math.sin(a),d=Math.min(118,speed*(t+interval*(points.length-1)));
  if(d<30)continue;
  const q={x:h.x+dx*d,y:h.y+dy*d};if(q.x<79||q.x>881||q.y<79||q.y>881||lineBlocked(r,h,q,15))continue;
  let m=Infinity;
  for(let k=0;k<points.length;k++){
   const z=Math.min(d,speed*(t+k*interval));m=Math.min(m,Math.hypot(h.x+dx*z-points[k].x,h.y+dy*z-points[k].y)-margin);
  }
  if(m>=6&&(!best||m>best.m))best={a,m,d};
 }
 if(best){
  ctx.translate(h.x,h.y);ctx.rotate(best.a);
  ctx.strokeStyle='#8dffdc';ctx.globalAlpha=r.settings.lowFx?.95:.86+.1*Math.sin(r.playtime*6);
  ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(best.d,0);ctx.stroke();
  ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(best.d-9,-7);ctx.lineTo(best.d,0);ctx.lineTo(best.d-9,7);ctx.stroke();
 }
 ctx.restore();
}
// AR-67 visual only: one crisp pixel centered on the existing warning boundaries.
function ar67WarnDots(c,paths,step=28){
 const m=c.getTransform(),total=paths.reduce((sum,p)=>sum+p[0],0);
 if(!total)return;
 const count=Math.max(1,Math.round(total/step)),stride=total/count;
 c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.fillStyle='#FFEEF0';
 let start=0,d=stride*.5;
 for(const [len,point] of paths){
  for(;d<start+len;d+=stride){const [x,y]=point(d-start);
   c.fillRect(Math.floor(m.a*x+m.c*y+m.e),Math.floor(m.b*x+m.d*y+m.f),1,1);
  }
  start+=len;
 }
 c.restore();
}
const ar67Seg=(x,y,u,v)=>{const d=Math.hypot(u-x,v-y);return[d,t=>[x+(u-x)*t/d,y+(v-y)*t/d]];};
const ar67Arc=(x,y,r,lo,hi)=>[(hi-lo)*r,t=>[x+Math.cos(lo+t/r)*r,y+Math.sin(lo+t/r)*r]];
function ar10Ground(c,h){
 c.save();c.beginPath();c.arc(h.x,h.y,h.radius,0,Math.PI*2);c.clip();
 c.fillStyle='#632f3f88';c.fillRect(h.x-h.radius,h.y-h.radius,h.radius*2,h.radius*2);
 c.strokeStyle='#ba71858e';c.lineWidth=1.5;
 for(let dx=-2*h.radius;dx<2*h.radius;dx+=12){c.beginPath();c.moveTo(h.x+dx,h.y-h.radius);c.lineTo(h.x+dx-2*h.radius,h.y+h.radius);c.stroke();}
 c.restore();c.save();c.strokeStyle='#da8191';c.lineWidth=2;c.beginPath();c.arc(h.x,h.y,h.radius,0,Math.PI*2);c.stroke();ar67WarnDots(c,[ar67Arc(h.x,h.y,h.radius,0,2*Math.PI)]);c.restore();
}
function ar10Line(c,h,pierce){
 const l=Math.hypot(h.x1-h.x,h.y1-h.y),w=h.width/2;if(!l||!w)return;
 c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(h.y1-h.y,h.x1-h.x));c.fillStyle=pierce?'#b8234b50':'#fb9c242e';c.fillRect(0,-w,l,2*w);
 c.strokeStyle=pierce?'#ff526b':'#ffc451';c.lineWidth=pierce?4:3;c.strokeRect(0,-w,l,2*w);c.strokeStyle=pierce?'#fff6f7':'#ffdf79';c.lineWidth=2;c.beginPath();
 if(pierce){c.moveTo(0,0);c.lineTo(l,0);}else for(let x=18;x<l-1;x+=32){c.moveTo(x-8,-6);c.lineTo(x,0);c.lineTo(x-8,6);}
 c.stroke();
 if(!pierce){const m=c.getTransform();c.setTransform(1,0,0,1,0,0);c.fillStyle='#FFEEF0';
  for(let x=18;x<l-1;x+=32)c.fillRect(Math.floor(m.a*(x-2)-m.c*1.5+m.e),Math.floor(m.b*(x-2)-m.d*1.5+m.f),1,1);}
 c.restore();
}
function ar10Bolt(c,p,room){
 if(!((room===14&&p.type==='bossBolt')||(room===17&&p.type==='voidBolt')))return false;
 c.save();const rr=p.radius||8;
 if(room===17){const n=Math.hypot(p.vx,p.vy)||1;c.strokeStyle='#beafff';c.setLineDash([3,5]);c.lineWidth=1.5;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx/n*30,p.y-p.vy/n*30);c.stroke();c.setLineDash([]);}
 c.fillStyle=room===14?'#b329a1':'#342064';c.strokeStyle=room===14?'#fff7ff':'#c3a9ff';c.lineWidth=1.5;c.beginPath();c.arc(p.x,p.y,rr,0,Math.PI*2);c.fill();c.stroke();
 c.fillStyle=room===14?'#ffc9fa':'#9b73fe';c.beginPath();c.arc(p.x,p.y,rr*.39,0,Math.PI*2);c.fill();c.restore();return true;
}

function drawRoom12Warnings(ctx,run){
 const s=run.room12,e=run.enemies.find(x=>x.type===ROOM12_BOSS&&!x.dead);
 if(!s||!e)return;
 ctx.save();
 drawRoom12Impact(ctx,run,e,s);
 ctx.lineWidth=3;ctx.strokeStyle='#ff7085';ctx.fillStyle='#ee385857';
 function shape(){ctx.fill();ctx.stroke();}
 if(s.phase==='warn'&&s.kind==='sweep'){
  ctx.beginPath();ctx.moveTo(e.x,e.y);
  ctx.arc(e.x,e.y,ROOM12_LIMIT.sweep,s.angle-ROOM12_SWEEP_HALF_ANGLE,s.angle+ROOM12_SWEEP_HALF_ANGLE);
  ctx.closePath();shape();
  const lo=s.angle-ROOM12_SWEEP_HALF_ANGLE,hi=s.angle+ROOM12_SWEEP_HALF_ANGLE,r=ROOM12_LIMIT.sweep;
  ar67WarnDots(ctx,[ar67Seg(e.x,e.y,e.x+r*Math.cos(lo),e.y+r*Math.sin(lo)),ar67Arc(e.x,e.y,r,lo,hi),ar67Seg(e.x+r*Math.cos(hi),e.y+r*Math.sin(hi),e.x,e.y)]);
 }
 if(s.kind==='dash'&&(s.phase==='warn'||s.phase==='dash')){
  ctx.save();ctx.translate(s.origin.x,s.origin.y);ctx.rotate(s.angle);
  const width=ROOM12_LIMIT.dashWidth,length=dist(s.origin,s.end);
  ctx.beginPath();ctx.roundRect(-width,-width,length+width*2,width*2,width);shape();
  if(s.phase==='warn')ar67WarnDots(ctx,[ar67Seg(0,-width,length,-width),ar67Arc(length,0,width,-Math.PI/2,Math.PI/2),ar67Seg(length,width,0,width),ar67Arc(0,0,width,Math.PI/2,3*Math.PI/2)]);
  ctx.restore();
 }
 if((s.kind==='eruption'&&(s.phase==='warn'||s.phase==='erupt'))||(s.kind==='summon'&&s.phase==='warn')){
  if(s.kind==='summon'){ctx.strokeStyle='#67d9ee';ctx.fillStyle='#43cfe447';}
  s.points.forEach((p,i)=>{
   if(s.kind==='eruption'&&i<s.index)return;
   ctx.beginPath();ctx.arc(p.x,p.y,s.kind==='summon'?28:ROOM12_LIMIT.eruption,0,Math.PI*2);shape();
   if(s.kind==='eruption'&&s.phase==='warn'&&s.rageAt==null)ar67WarnDots(ctx,[ar67Arc(p.x,p.y,ROOM12_LIMIT.eruption,0,2*Math.PI)]);
  });
 }
 ar10Eruption(ctx,run,s);
 ctx.restore();
}
function room12FxPolygon(ctx,color,points){
 ctx.fillStyle=color;
 ctx.beginPath();ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.closePath();ctx.fill();
}

function drawRoom12Rift(ctx,x,y,width,depth){
 ctx.save();ctx.translate(x,y);ctx.scale(width,depth);
 room12FxPolygon(ctx,'#8348a8',[[-1,.12],[-.67,-.3],[-.43,-.27],[-.22,-.77],[.04,-.5],[.41,-.74],[.61,-.33],[1,-.15],[.7,.35],[.49,.29],[.16,.73],[-.13,.52],[-.47,.69],[-.61,.3]]);
 room12FxPolygon(ctx,'#190e25',[[-.87,.12],[-.6,-.21],[-.38,-.19],[-.17,-.56],[.04,-.34],[.37,-.58],[.55,-.24],[.86,-.12],[.63,.21],[.42,.16],[.12,.58],[-.15,.4],[-.44,.55],[-.55,.22]]);
 room12FxPolygon(ctx,'#d890f5',[[-.94,.13],[-.58,.05],[-.3,.27],[-.09,-.02],[.2,.2],[.5,-.08],[.86,-.12],[.52,.04],[.19,.35],[-.08,.12],[-.3,.42],[-.59,.15]]);
 ctx.restore();
}

function drawRoom12Crystal(ctx,x,y,w,h,lean){
 const tip=[x+lean,y-h],shoulder=[x+w*.53,y-h*.53],base=[x+w*.17,y+3];
 const ridge=[x+lean*.27,y-h*.27],left=[x-w*.53,y-h*.34];
 room12FxPolygon(ctx,'#211431',[tip,shoulder,[x+w*.55,y-h*.15],base,[x-w*.45,y],left]);
 room12FxPolygon(ctx,'#67418a',[tip,ridge,base,[x-w*.45,y],left]);
 room12FxPolygon(ctx,'#b16bd5',[tip,ridge,left]);
 room12FxPolygon(ctx,'#e7b6ff',[tip,[x+lean*.61-w*.14,y-h*.66],ridge]);
}

