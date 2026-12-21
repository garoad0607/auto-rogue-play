(() => {
'use strict';
const AR90_ENABLED=true;
const AR91_TEST=false;
if(!AR90_ENABLED){void initialize();return;}
const routes=Object.freeze({
 impact:{blocked:'',remaining:'밀쳐내기',kind:'push',help:'봉인 지점에서 충전하세요.'},
 summon:{blocked:'소환',remaining:'장판',kind:'eruption',help:'빨간 원이 터지기 전에 바깥으로 이동하세요.'},
 eruption:{blocked:'장판',remaining:'소환',kind:'summon',help:'추가로 나타난 적과 부딪히지 않게 이동하세요.'}
});
const rooms=[0,1,11];
const stockStartRoom=startRoom;
startRoom=function(run,idx){const result=stockStartRoom(run,idx);AR97_BOSS_PACK.init(run);return result;};
const nativeBoss=room12BossAI, nativeClear=clearRoom, nativeCombat=combatView, nativeResult=resultView,
 nativeClearView=roomClearView,nativeRoomConfig=roomConfigForRun,nativeModeLabel=ar87ModeLabel,nativeStats=ar87CombatStats,
 nativeTick=tick,nativeDialog=openDialog,nativeBossVictory=room12CheckVictory;
const nativeEnemyConfig=enemyConfig,nativeBossDamage=room12BossDamage;
const nativeSpawn=spawnEnemy,nativeHurtEnemy=hurtEnemy,nativeWarnings=drawRoom12Warnings,nativeUpdateHazards=updateHazards,nativeManualHero=manualHero;
// Only the direct, no-save campaign boss test uses the standardized 30% rage.
const stockBossWait=s37Wait,stockBossRage=s37Rage,stockBossTempo=ar87PatternTempo,stockMyco=room09BossAI,stockHeroDamage=hurtHero;
const practiceCampaign=run=>!!run.ar97BossReview&&!AR97_BOSS_PACK.previous;
s37Wait=function(run,e){return practiceCampaign(run)?(AR97_BOSS_PACK.campaignRage(run,e)?1.25:1):stockBossWait(run,e);};
s37Rage=function(run,e){return practiceCampaign(run)?+AR97_BOSS_PACK.campaignRage(run,e):stockBossRage(run,e);};
ar87PatternTempo=function(run){
 const base=stockBossTempo(run);
 return (run.room===2||run.room===14)&&practiceCampaign(run)&&AR97_BOSS_PACK.campaignRage(run,s37Boss(run))?base*1.25:base;
};
room09BossAI=function(run,e,dt){
 return stockMyco(run,e,AR97_BOSS_PACK.campaignRage(run,e)&&!run.room09State?.cast?dt/.8:dt);
};
hurtHero=function(run,raw,type,g37Id,ownerType){
 return stockHeroDamage(run,practiceCampaign(run)?AR97_BOSS_PACK.rageDamage(run,s37Boss(run),type,raw):raw,type,g37Id,ownerType);
};
function campaignRoom12Boss(run,e,dt){
 if(!practiceCampaign(run))return nativeBoss(run,e,dt);
 const s=room12State(run),before=s.phase;
 const rage=AR97_BOSS_PACK.campaignRage(run,e);
 if(rage&&s.rageAt==null){s.rageAt=run.playtime;if(before==='wait')s.left*=.8;logRun(run,'분노 발동');}
 const result=nativeBoss(run,e,rage&&before!=='warn'?dt/ROOM12_RAGE_MULTIPLIER:dt);
 if(rage&&before!=='warn'&&s.phase==='warn')s.castClock=1;
 if(rage&&before==='recover'&&s.phase==='wait')s.left=.8;
 return result;
}
const BOSS_HP_MULT=.60*1.2,BOSS_DAMAGE_MULT=.65*1.3*1.5;
const MOB_HP_MULT=2,MOB_DAMAGE_MULT=1.5,NEST_HP_MULT=1.5;
const CHASE={warn:1.25,gap:.58,radius:58,count:3,recover:.60};
const PULL={warn:1.35,radius:115,steps:6,recover:.65};
// AR-90: preserve exactly the reviewed integer HP (halve, then raise by 25%).
// Future gates apply this same non-compounding treatment to their own baseline HP.
const approvedBossHp=base=>Math.round(Math.round(base*.5)*1.25);
const previousBossHp=(base,st)=>(st.mode==='gate'||(st.mode==='dungeon'&&st.k==='altar'))?approvedBossHp(base):base;
const bossHpFor=(base,st)=>Math.round(previousBossHp(base,st)*1.25);
const bossAttackScale=st=>st.mode==='dungeon'&&(st.k==='nest'||st.k==='altar') ? .5 : 1;
const gateNumber=st=>st.mode==='gate'?(st.gate||1):0;
const gateCurve=Object.freeze([0,1.3,1.4,1.5,1.55,1.60,1.65,1.70,1.75,1.80,1.85]);
const encounterMult=st=>st.mode==='gate'?gateCurve[gateNumber(st)]:1;
const tierMult=r=>1+(.05*((r.ar90.tier||1)-1));
const PULSE={warn:1.65,travel:.48,min:20,max:118,width:15,recover:.72,damage:25};
// Hall-only shockwave, preserving the stronger dedicated altar shove.
const hallImpactParams=new URLSearchParams(location.search);
const HALL_PUSH_PREVIOUS=hallImpactParams.get('tune')==='previous';
const HALL_PUSH_V56=hallImpactParams.get('impact')==='v56';
const HALL_PUSH_V59=hallImpactParams.get('impact')==='v59';
const HALL_PUSH_V60=hallImpactParams.get('impact')==='v60';
const hallRecoil=new WeakMap();
const HALL_ADAPTIVE=hallImpactParams.get('ai')!=='previous';
const HALL_READ_DODGES=HALL_ADAPTIVE&&hallImpactParams.get('ai')!=='reactive';
const HALL_CHAIN=HALL_READ_DODGES&&hallImpactParams.get('combo')!=='previous';
const HALL_CHAIN_GAP=.36,HALL_CHAIN_OPEN=.38,HALL_CHAIN_REUSE=12;
const HALL_DIVE_TEST=HALL_CHAIN&&hallImpactParams.get('dive')!=='previous';
const HALL_DIVE_AMBUSH=hallImpactParams.get('dive')!=='gentle';
const HALL_DIVE_COUNTER=HALL_DIVE_TEST&&HALL_DIVE_AMBUSH&&hallImpactParams.get('counter')!=='previous';
const HALL_LAND_FLASH=.26,HALL_COUNTER_WINDOW=.79,HALL_COUNTER_RANGE=138,HALL_COUNTER_CLOSE=18;
const HALL_DIVE={warn:HALL_DIVE_AMBUSH?.88:1.25,half:52,speed:HALL_DIVE_AMBUSH?1260:730,land:1.55,blast:HALL_DIVE_AMBUSH?66:0};
const hallTactics=new WeakMap();
function hallUsesTactics(run){
 return HALL_ADAPTIVE&&HALL_PREVIEW_ART==='harpy'&&run.ar90?.visualPreview&&run.ar90.k==='hall'&&run.ar90.stage===3;
}
function hallTacticState(run){
 let q=hallTactics.get(run);
 if(q?.encounter!==run.ar90){
  q={encounter:run.ar90,x:0,y:0,steady:0,used:new Set(),last:null,recent:[],sample:null,chainReady:0};
  hallTactics.set(run,q);
 }
 return q;
}
function hallRecordPlayerMove(run,dx,dy,dt){
 const q=hallTacticState(run);
 if(q.sample){q.sample.dx+=dx;q.sample.dy+=dy;}
 const length=Math.hypot(dx,dy);
 if(length<dt*12){
  q.steady=0;q.x=0;q.y=0;return;
 }
 const x=dx/length,y=dy/length;
 if(q.x*x+q.y*y<.70)q.steady=0;
 q.x=x;q.y=y;q.steady+=dt;
}
function hallStartDodge(run,e){
 if(!HALL_READ_DODGES||!hallUsesTactics(run)||run.ar90.tier<3)return;
 const h=run.hero,a=Math.atan2(h.y-e.y,h.x-e.x);
 hallTacticState(run).sample={tx:-Math.sin(a),ty:Math.cos(a),dx:0,dy:0,hp:h.hp};
}
function hallEndDodge(run){
 if(!HALL_READ_DODGES||!hallUsesTactics(run))return;
 const q=hallTacticState(run),d=q.sample;
 if(!d)return;
 q.sample=null;
 const lateral=d.dx*d.tx+d.dy*d.ty;
 if(run.hero.hp<d.hp-1e-8||Math.abs(lateral)<38||Math.abs(lateral)<Math.hypot(d.dx,d.dy)*.55){
  q.recent=[];return;
 }
 q.recent.push({side:Math.sign(lateral),at:run.playtime});
 if(q.recent.length>3)q.recent.shift();
}
function hallLaneDistance(p,start,end){
 const x=end.x-start.x,y=end.y-start.y;
 const t=clamp(((p.x-start.x)*x+(p.y-start.y)*y)/(x*x+y*y||1),0,1);
 return Math.hypot(p.x-start.x-t*x,p.y-start.y-t*y);
}
function hallCounterPlan(run,e,q){
 const last=q.recent.at(-1),prev=q.recent.at(-2);
 if(!last||!prev||last.side!==prev.side||run.playtime-prev.at>18)return null;
 const h=run.hero,a=Math.atan2(h.y-e.y,h.x-e.x)+last.side*Math.PI/2;
 const start={x:h.x,y:h.y},at=(angle,d)=>room12Point(h.x+Math.cos(angle)*d,h.y+Math.sin(angle)*d,22);
 const pathFree=p=>!pointBlocked(run,p,18)&&!lineBlocked(run,start,p,18);
 const escape=[0,.32,-.32].map(turn=>at(a+Math.PI+turn,116)).find(p=>dist(p,start)>=94&&pathFree(p)&&dist(p,e)>=e.radius+25);
 if(!escape)return null;
 const safe=p=>hallLaneDistance(p,start,escape)>=CHASE.radius+18;
 const cutoffs=[0,.34,-.34,.59,-.59].map(turn=>at(a+turn,100));
 const first=cutoffs.find(p=>dist(p,start)>=80&&pathFree(p)&&safe(p)&&dist(p,e)>=e.radius+25);
 if(!first)return null;
 const alternates=cutoffs.filter(p=>dist(p,first)>=24&&pathFree(p)&&safe(p)&&dist(p,e)>=e.radius+25);
 return {first,start,escape,alternates};
}
function hallCounterAim(run,x){
 const plan=x.counter;
 if(!plan)return hallChasePoint(run);
 if(x.count===0)return plan.first;
 const aim=hallChasePoint(run),safe=p=>hallLaneDistance(p,plan.start,plan.escape)>=CHASE.radius+18;
 if(safe(aim)&&dist(aim,x.lastAim)>=24)return aim;
 return plan.alternates.find(p=>dist(p,x.lastAim)>=24)??plan.first;
}
function hallChainPlan(run,e,q){
 const h=run.hero,d=dist(e,h);
 if(!HALL_CHAIN||!hallUsesTactics(run)||run.ar90.tier<3||e.hp>e.maxHp*.50||e.dead||e.hp<=0||
    run.playtime<q.chainReady||d>225||d<e.radius+28)return null;
 const tangent=Math.atan2(h.y-e.y,h.x-e.x)+Math.PI/2;
 const side=q.recent.at(-1)?.side||(q.x*Math.cos(tangent)+q.y*Math.sin(tangent)<0?-1:1);
 const at=(a,r)=>room12Point(h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,24);
 const walkable=p=>!pointBlocked(run,p,18)&&!lineBlocked(run,h,p,18);
 for(const sign of [side,-side]){
  const a=tangent+(sign<0?Math.PI:0),aim=at(a,46),exit=at(a+Math.PI,108);
  if(dist(aim,h)<34||dist(exit,h)<90||!walkable(aim)||!walkable(exit)||dist(aim,exit)<120||dist(exit,e)<e.radius+28)continue;
  return {aim,exit};
 }
 return null;
}
function hallUsesDive(run,e){
 return HALL_DIVE_TEST&&hallUsesTactics(run)&&run.ar90.tier>=3&&e.hp>0&&e.hp<=e.maxHp*.5;
}
function hallDivePlan(run,e){
 const h=run.hero,origin={x:e.x,y:e.y};
 const angle=Math.atan2(h.y-e.y,h.x-e.x),ux=Math.cos(angle),uy=Math.sin(angle);
 const reach=clamp(dist(origin,h)+74,170,300);
 let end=origin;
 for(let d=4;d<=reach;d+=4){
  const p=room12Point(origin.x+ux*d,origin.y+uy*d,e.radius);
  if(Math.abs(dist(origin,p)-d)>.01||pointBlocked(run,p,e.radius)||lineBlocked(run,end,p,e.radius))break;
  end=p;
 }
 const length=dist(origin,end);
 if(length<100)return null;
 // Refuse this attack if there is no reachable way out of the locked path.
 const exits=[1,-1].map(side=>room12Point(h.x-side*uy*91,h.y+side*ux*91,17));
 if(!exits.some(p=>!pointBlocked(run,p,17)&&!lineBlocked(run,h,p,17)&&
  hallLaneDistance(p,origin,end)>HALL_DIVE.half+8&&(!HALL_DIVE.blast||dist(p,end)>HALL_DIVE.blast+8)))return null;
 return {origin,end,length,angle};
}
function hallDiveHit(run,s,d){
 // An isolated lunge has one damage budget: crossing its path and staying in
 // the landing circle do not stack damage, even in the same frame.
 if(d.hit)return;
 d.hit=true;hurtHero(run,room12ScaledDamage(s,18)*bossRageDamage(s),'ar90HarpyDive');
}
function hallHasSweepExit(run,e,angle){
 const h=run.hero;
 return [0,.68,-.68,1.32,-1.32].some(turn=>{
  const a=angle+turn,p=room12Point(h.x+Math.cos(a)*95,h.y+Math.sin(a)*95,17);
  return !pointBlocked(run,p,17)&&!lineBlocked(run,h,p,17)&&
   (dist(e,p)>=ROOM12_LIMIT.sweep+12||
    Math.cos(Math.atan2(p.y-e.y,p.x-e.x)-angle)<Math.cos(ROOM12_SWEEP_HALF_ANGLE+.13));
 });
}
function hallTryLandingCounter(run,e,s,d,dt){
 if(!HALL_DIVE_COUNTER||d.hit||run.hero.hp<=0||d.age<HALL_LAND_FLASH||d.age>HALL_COUNTER_WINDOW)return false;
 const h=run.hero,gap=dist(e,h);
 if(!d.watch){d.watch={start:gap,last:gap};return false;}
 const approach=d.watch.last-gap;d.watch.last=gap;
 if(gap>HALL_COUNTER_RANGE||d.watch.start-gap<HALL_COUNTER_CLOSE||approach<dt*10)return false;
 const angle=Math.atan2(h.y-e.y,h.x-e.x);
 if(!hallHasSweepExit(run,e,angle))return false;
 const st=run.ar90,q=hallTacticState(run);
 st.dive=null;q.last='sweep';q.used.add('sweep');
 st.casts.push('sweep');st.castLog.push({kind:'sweep',phase:2,at:run.roomTimer,landingCounter:true});
 hallStartDodge(run,e);room12Cast(run,e,s,'sweep');
 s.castClock=1;s.ar97ChainSweep=true;s.ar97LandingCounter=true;s.walking=false;s.walkDistance=0;
 return true;
}
function hallStepDive(run,e,s,d,dt){
 d.age+=dt;
 if(d.stage==='warn'){
  s.left=Math.max(0,HALL_DIVE.warn-d.age);
  d.lift=22*Math.min(1,d.age/.40);
  if(d.age+1e-8>=HALL_DIVE.warn){
   d.stage='flight';d.age=0;s.phase='dash';s.left=0;
  }
  return;
 }
 if(d.stage==='flight'){
  const from={x:e.x,y:e.y};
  const t=clamp(d.age*HALL_DIVE.speed/d.length,0,1);
  e.x=d.origin.x+(d.end.x-d.origin.x)*t;e.y=d.origin.y+(d.end.y-d.origin.y)*t;
  d.lift=22*(1-t);
  if(!d.hit&&hallLaneDistance(run.hero,from,e)<=HALL_DIVE.half)hallDiveHit(run,s,d);
  if(t>=1){
   if(HALL_DIVE.blast&&dist(run.hero,d.end)<=HALL_DIVE.blast)hallDiveHit(run,s,d);
   d.stage='land';d.age=0;s.phase='recover';s.left=HALL_DIVE.land;d.lift=0;
   hallEndDodge(run);logRun(run,HALL_DIVE_COUNTER&&!d.hit?'하피 착지 · 날개 주의':'급강하 착지 · 공격 기회');
  }
  return;
 }
 if(hallTryLandingCounter(run,e,s,d,dt))return;
 s.left=Math.max(0,HALL_DIVE.land-d.age);
 if(d.age+1e-8>=HALL_DIVE.land){
  run.ar90.dive=null;s.kind=null;s.phase='wait';s.left=waitForNext(run,s);
 }
}
function hallDrawDive(ctx,d,run){
 ctx.save();
 if(d.stage==='warn'){
  const t=clamp(d.age/HALL_DIVE.warn,0,1);
  ctx.strokeStyle='#ff7182';ctx.lineCap='round';ctx.globalAlpha=.16+t*.22;ctx.lineWidth=2*HALL_DIVE.half;
  ctx.beginPath();ctx.moveTo(d.origin.x,d.origin.y);ctx.lineTo(d.end.x,d.end.y);ctx.stroke();
  if(HALL_DIVE.blast){
   ctx.beginPath();ctx.arc(d.end.x,d.end.y,HALL_DIVE.blast,0,Math.PI*2);
   ctx.fillStyle='#ff9a70';ctx.globalAlpha=.15+t*.15;ctx.fill();
   ctx.strokeStyle='#ffd1a2';ctx.globalAlpha=.90;ctx.lineWidth=2.5;ctx.stroke();
  }
  ctx.translate(d.origin.x,d.origin.y);ctx.rotate(d.angle);
  ctx.globalAlpha=.90;ctx.strokeStyle='#ffb5b6';ctx.lineWidth=2;ctx.setLineDash([9,6]);
  for(const side of [-1,1]){
   ctx.beginPath();ctx.moveTo(0,side*HALL_DIVE.half);ctx.lineTo(d.length,side*HALL_DIVE.half);ctx.stroke();
  }
  ctx.setLineDash([]);ctx.lineWidth=3;
  for(let x=48;x<d.length-3;x+=42){ctx.beginPath();ctx.moveTo(x-11,-8);ctx.lineTo(x,0);ctx.lineTo(x-11,8);ctx.stroke();}
 }else if(d.stage==='flight'&&!run.settings?.lowFx){
  const t=clamp(d.age*HALL_DIVE.speed/d.length,0,1),x=d.origin.x+(d.end.x-d.origin.x)*t,y=d.origin.y+(d.end.y-d.origin.y)*t;
  ctx.translate(x,y);ctx.rotate(d.angle);ctx.strokeStyle='#edf8ff';ctx.globalAlpha=.52;ctx.lineWidth=2;
  for(const off of [-16,0,16]){ctx.beginPath();ctx.moveTo(-56,off);ctx.lineTo(-12,off*.45);ctx.stroke();}
 }else if(d.stage==='land'&&d.age<HALL_LAND_FLASH){
  const t=d.age/HALL_LAND_FLASH;
  if(HALL_DIVE.blast){
   const r=HALL_DIVE.blast;
   // The first impact frame already shows the full, fixed damage radius.
   ctx.beginPath();ctx.arc(d.end.x,d.end.y,r,0,Math.PI*2);
   const art=typeof HALL_DIVE_ART!=='undefined'&&HALL_DIVE_ART.drawBurst(ctx,d,r,run.settings?.lowFx);
   if(!art){ctx.fillStyle='#ffc68b';ctx.globalAlpha=.45*(1-t);ctx.fill();}
   ctx.strokeStyle='#ffdfb5';ctx.globalAlpha=(art?.74:.92)*(1-t);ctx.lineWidth=3;ctx.stroke();
   if(!art&&!run.settings?.lowFx){
    ctx.translate(d.end.x,d.end.y);ctx.strokeStyle='#fff1d8';ctx.globalAlpha=.93*(1-t);ctx.lineWidth=2;
    for(let i=0;i<14;i++){
     const a=i*Math.PI/7,ux=Math.cos(a),uy=Math.sin(a);
     const near=r*(.20+.48*t),far=Math.min(r,near+11+(i%3)*4);
     ctx.beginPath();ctx.moveTo(ux*near,uy*near);ctx.lineTo(ux*far,uy*far);ctx.stroke();
    }
   }
  }else{
   ctx.strokeStyle='#dff7ff';ctx.globalAlpha=.78*(1-t);ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(d.end.x,d.end.y,20+32*t,9+15*t,0,0,Math.PI*2);ctx.stroke();
  }
 }
 ctx.restore();
}
function hallChooseAttack(run,e,s,order){
 const q=hallTacticState(run);
 // Preserve each stage/phase's existing toolkit. Every attack gets one
 // turn per cycle, while spacing and movement decide their order.
 const replace=hallUsesDive(run,e);
 const dive=replace&&order.includes('chase')?hallDivePlan(run,e):null;
 const pool=replace&&!dive?order.filter(k=>k!=='chase'):order;
 const usable=pool.filter(k=>k!==q.last);
 let options=usable.filter(k=>!q.used.has(k));
 if(!options.length){q.used.clear();options=usable.length?usable:pool;}
 const d=dist(e,run.hero), close=d<=ROOM12_LIMIT.sweep-12;
 const moving=q.steady>=.24;
 const chain=!replace&&options.includes('chase')?hallChainPlan(run,e,q):null;
 const plan=!replace&&!chain&&HALL_READ_DODGES&&options.includes('chase')?hallCounterPlan(run,e,q):null;
 const circularIndex=run.ar90.casts.length%order.length;
 const score=k=>{
  let n=0;
  if(k==='sweep')n=close?9:-5;
  if(k==='shockwave')n=d<=PULSE.max+PULSE.width?5:-3;
  if(k==='chase')n=dive?17:chain?18:plan?16:moving&&!close?10:(close?-2:3);
  if(k==='returnFeather'||k==='dash')n=close?0:6;
  if(k==='eruption')n=2;
  return n-((order.indexOf(k)-circularIndex+order.length)%order.length)*.1;
 };
 const kind=options.reduce((a,b)=>score(b)>score(a)?b:a);
 q.last=kind;q.used.add(kind);
 return {kind:kind==='chase'&&dive?'harpyDive':kind,counter:kind==='chase'?plan:null,chain:kind==='chase'?chain:null,dive:kind==='chase'?dive:null};
}
function hallChasePoint(run){
 const h=run.hero;
 if(!hallUsesTactics(run))return h;
 const q=hallTacticState(run);
 if(q.steady<.24)return h;
 // Set the lead before the red warning appears; never move an existing circle.
 // If that would aim inside or across a wall, retain the original center.
 const p=room12Point(h.x+q.x*78,h.y+q.y*78,22);
 return !pointBlocked(run,p,22)&&!lineBlocked(run,h,p,16)?p:h;
}
const HALL_RECOIL_TIME=.19,HALL_STAGGER_TIME=.25;
const HALL_RAIN_PREVIOUS=hallImpactParams.get('rain')==='previous';
const hallRainHits=new WeakMap();
function ar98ClearHarpyFx(run,reason){
 if(!HALL_FEATHER_RAIN.modern())return;
 HALL_FEATHER_RAIN.clear(run,reason);
 hallRainHits.delete(run);
}
function hallSlide(run,angle,dist){
 const hero=run.hero,steps=Math.max(1,Math.ceil(dist/1.9)),x0=hero.x,y0=hero.y;
 let blocked=false;
 for(let i=0;i<steps;i++){
  const x=hero.x+Math.cos(angle)*dist/steps,y=hero.y+Math.sin(angle)*dist/steps;
  const q={x:clamp(x,160,800),y:clamp(y,160,800)};
  if(pointBlocked(run,q,16)){blocked=true;break;}
  Object.assign(hero,q);
  if(x!==q.x||y!==q.y){blocked=true;break;}
 }
 return {x0,y0,blocked};
}
function hallShockwavePush(run,p,e){
 const h=run.hero,angle=Math.atan2(h.y-p.y,h.x-p.x);
 const v=HALL_EAGLE_ATLAS.bodyHeight(unitDrawSize(e)*1.5);
 if(HALL_PUSH_V56||HALL_PUSH_V59||HALL_PUSH_V60){
  const m=hallSlide(run,angle,HALL_PUSH_V56?12.6:HALL_PUSH_V59?25.2:v);
  if(!HALL_PUSH_V56&&Math.hypot(h.x-m.x0,h.y-m.y0)>4)
   p.hallKick={x0:m.x0,y0:m.y0,x1:h.x,y1:h.y,angle,elapsed:p.elapsed};
  return;
 }
 hallRecoil.set(run,{stage:run.ar90,used:0,angle,dist:2*v,p,blocked:false});
 h.moving=false;
}
manualHero=function(run,dt){
 const recoil=hallRecoil.get(run);
 if(!recoil||recoil.stage!==run.ar90||run.ar90?.k!=='hall'||run.scene!=='COMBAT'||run.hero.hp<=0||recoil.used>=HALL_STAGGER_TIME-1e-9){
  if(recoil)hallRecoil.delete(run);
  if(!hallUsesTactics(run)||run.scene!=='COMBAT')return nativeManualHero(run,dt);
  const x=run.hero.x,y=run.hero.y,result=nativeManualHero(run,dt);
  hallRecordPlayerMove(run,run.hero.x-x,run.hero.y-y,dt);
  return result;
 }
 const h=run.hero,from=recoil.used;
 if(hallUsesTactics(run))hallRecordPlayerMove(run,0,0,dt);
 recoil.used=Math.min(HALL_STAGGER_TIME,from+dt);
 const progress=t=>1-Math.pow(1-clamp(t/HALL_RECOIL_TIME,0,1),2);
 const delta=recoil.dist*(progress(recoil.used)-progress(from));
 if(delta>1e-8&&!recoil.blocked){
  const m=hallSlide(run,recoil.angle,delta);
  recoil.blocked=m.blocked;
  if(Math.hypot(h.x-m.x0,h.y-m.y0)>2){
   const trail=recoil.p.hallKick;
   recoil.p.hallKick={x0:trail?.x0??m.x0,y0:trail?.y0??m.y0,x1:h.x,y1:h.y,angle:recoil.angle,elapsed:recoil.p.elapsed};
  }
 }
 // Leave the held stick intact; the next unlocked tick resumes movement.
 h.moving=false;
 if(HALL_READ_DODGES&&hallUsesTactics(run)){const q=hallTacticState(run);q.sample=null;q.recent=[];}
 h.attackAnim=Math.max(0,(h.attackAnim||0)-dt);
 run.evadeState=false;
};

const readyForCombat=r=>r.scene==='COMBAT'&&!r.manualPaused&&!r.backgroundPaused&&!r.awaitingResume;
const heading='균열 봉쇄';
const roomNames=['균열 진입로','패턴 연습실','균열 감시자'];
const inSeal=r=>!!r?.ar90;
const route=r=>routes[r?.ar90?.sealed||'summon'];
const combatMode=r=>r.ar90.mode==='gate'?'관문 · '+gateNumber(r.ar90)+'단계':names[r.ar90.k]+' · '+r.ar90.tier+'단계 · '+r.ar90.stage+'/3';
const G=AR91, DB=AR91Store;
const names={hall:'잠식 회랑',nest:'번식 둥지',altar:'균열 제단',gate:'관문'};
const hints={hall:'장판을 피해 안전한 곳으로 이동하세요.',nest:'둥지 가까이 다가가 먼저 부수세요.',altar:'봉인 지점에 머무르며 충전하세요.',gate:'공격 예고를 보고 피하세요.'};
const familyNames=['원거리','원거리 마법','근거리 마법','하이브리드'];
const sealTypes={hall:'summon',nest:'eruption',altar:'impact',gate:'summon'};
const available=()=>AR91_TEST||ar87CanStartChapter2();
const fmt=m=>m.map((v,i)=>v?G.MAT[i]+' '+v+'개':'').filter(Boolean).join(' · ');
const chanceText=t=>G.EXTRA[t]===undefined?'':' · '+G.MAT[G.EXTRA[t]]+' 1개 25%';
const cardText=t=>t<3?'':t<6?' · 일반 5%':t<9?' · 일반 5% · 희귀 3%':' · 일반 5% · 희귀 3% · 전설 1%';
function refreshOwned(){DB.merge(PROFILE_META.collection.owned);}
let screenRun=null,campaignBefore=null,focusFamily=null,focusTier=null;
const selectedTier=[null,null,null,null];
let ar92KeyTimer=0,ar92ScreenDay=null,ar92RefreshInFlight=false,ar92RefreshAgain=false,ar92UnsafeResult=false;
function ar92PendingExit(e){if(ar92UnsafeResult){e.preventDefault();e.returnValue=true;}}
function ar92ProtectResult(unsafe){
 if(ar92UnsafeResult===unsafe)return;
 ar92UnsafeResult=unsafe;
 if(unsafe)window.addEventListener('beforeunload',ar92PendingExit);else window.removeEventListener('beforeunload',ar92PendingExit);
}
function ar92KeyStatus(state,f){
 const peak=Math.max(0,...Object.keys(state.records[f]).map(Number));
 return '열쇠 '+state.keys[f]+'/6 · 05:00 지급 · 최고 '+peak+'단계';
}
function ar92ScheduleKeys(){
 clearTimeout(ar92KeyTimer);
 if(!$('ar92Chamber'))return;
 const now=Date.now(),next=new Date(now);
 next.setHours(5,0,0,0);if(next.getTime()<=now)next.setDate(next.getDate()+1);
 ar92KeyTimer=setTimeout(()=>void ar92RefreshKeys(),Math.max(20,Math.min(30000,next.getTime()-now+30)));
}
async function ar92RefreshKeys(force=false){
 const panel=$('ar92Chamber');
 if(!panel)return;
 if(ar92RefreshInFlight){ar92RefreshAgain||=force;return;}
 ar92RefreshInFlight=true;
 try{
  const now=Date.now(), day=G.dayAt(now);
  if(!force&&ar92ScreenDay===day)return;
  // Re-read under the existing save lock. Same-day requests are no-ops.
  const r=await DB.tx({type:'daily',now});if(r.reason||$('ar92Chamber')!==panel)return;
  ar92ScreenDay=day;
  const state=DB.read();
  for(const el of panel.querySelectorAll('[data-ar92-key]')){
   const value=ar92KeyStatus(state,Number(el.dataset.ar92Key));if(el.textContent!==value)el.textContent=value;
  }
  updateDungeonControls(panel,state);
 }catch{}finally{
  ar92RefreshInFlight=false;ar92ScheduleKeys();
  if(ar92RefreshAgain){ar92RefreshAgain=false;queueMicrotask(()=>void ar92RefreshKeys(true));}
 }
}
window.addEventListener('focus',()=>void ar92RefreshKeys(true));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void ar92RefreshKeys(true);});
window.addEventListener('storage',e=>{if(e.key===DB.key)void ar92RefreshKeys(true);});
const nativeTitle=titleView;
function page(tag,title,html){
 if(typeof AR98_DEATH_OVERLAY!=='undefined')AR98_DEATH_OVERLAY.beforePanel();
 $('screen').innerHTML='<main class="ar90-page"><section class="ar90-card"><div class="pretitle">'+tag+'</div><h1>'+title+'</h1>'+html+'</section></main>';
}
function showLobby(){
 closeDialog();resetMovement();
 if(campaignBefore){RUN=campaignBefore.run;SAVED_RUN=campaignBefore.saved;campaignBefore=null;}
 screenRun=null;focusFamily=null;focusTier=null;renderScene(true);
}
function act(button,fn){
 if(!button)return;button.onclick=async()=>{if(button.disabled)return;button.disabled=true;button.dataset.ar92Busy='1';try{await fn();}catch{flash('균열 기록을 처리하지 못했습니다.');}finally{button.disabled=false;delete button.dataset.ar92Busy;}};
}
function error(result){
 if(!result?.reason)return false;
 flash(result.reason==='save-failed'?'기록을 저장하지 못했어요. 다시 시도해 주세요.':result.reason==='no-key'?'이 던전의 열쇠가 필요해요.':'아직 조건을 충족하지 않았어요.');return true;
}
function receiptText(v){
 if(!v?.win)return '보상 없음 · 열쇠 유지';
 const material=[...v.mats];
 if(v.duplicate)material[[0,1,3][v.grade]]--;
 const card=v.grade===null?'': v.duplicate?' · 중복 '+G.GRADES[v.grade]+' → '+G.MAT[[0,1,3][v.grade]]+' 1개':' · 새 수집품: '+familyNames[v.f]+' · '+G.GRADES[v.grade];
 return familyNames[v.f]+' 재료 '+fmt(material)+card+(v.used?' · 열쇠 1개 사용':' · 첫 클리어 · 열쇠 미사용');
}
async function enterChamber(f=null,t=null){
 if(!available())return;
 if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
 focusFamily=f;focusTier=t;
 const daily=await DB.tx({type:'daily',now:Date.now()});if(error(daily))return;
 const recovered=await DB.reconcile();
 if(recovered.reason){chamber(true,recovered.reason==='journal-unavailable');return;}
 if(recovered.value){refreshOwned();showRecovered(recovered.value);return;}
 chamber();
}
function showRecovered(v){
 page('AR-92 · 결과','지난 원정 정산', '<p id="riftResultStatus">'+receiptText(v)+'</p><button class="accent" id="riftResultAction">균열 로비</button>');
 act($('riftResultAction'),chamber);
}
function stageInfo(s,f,tier){
 const first=!G.has(s,f,tier),unlocked=G.unlocked(s,f,tier,available());
 const retry=!!s.active&&screenRun?.id===s.active.id&&s.active.f===f&&s.active.tier===tier;
 return {unlocked,allowed:unlocked&&(retry||!s.active&&(first||s.keys[f]>0)),
  status:!unlocked?'잠김':first?'첫 클리어 도전':s.keys[f]>0?'다시 도전':'열쇠 없음'};
}
function updateDungeonControls(panel,s){
 for(const sel of panel.querySelectorAll('[data-rift-stage]')){
  const f=Number(sel.dataset.riftStage),unlock=G.unlocked(s,f,1,available());
  const row=sel.closest('.ar96-dungeon');
  const button=row.querySelector('[data-dungeon]'),note=row.querySelector('[data-rift-stage-info]');
  const busy=button.dataset.ar92Busy==='1'||button.getAttribute('aria-busy')==='true';
  for(const opt of sel.options)opt.disabled=!stageInfo(s,f,Number(opt.value)).unlocked;
  if(!busy&&!stageInfo(s,f,Number(sel.value)).unlocked){
   sel.value=[...sel.options].reverse().find(opt=>!opt.disabled)?.value??'1';
  }
  const tier=Number(sel.value)||1,info=stageInfo(s,f,tier),t=s.records[f][tier];
  sel.disabled=!unlock||button.dataset.ar92Busy==='1';button.disabled=!info.allowed||busy;
  const prerequisite=f===1?names.hall+' 1단계 클리어 후 해금':'챕터 1 완료 후 해금';
  note.textContent=!unlock?prerequisite:info.status+' · '+fmt(G.FIXED[tier])+chanceText(tier)+cardText(tier)+(t?' · 최단 '+(t/1000).toFixed(1)+'초':'');
 }
}
function chamber(recoveryBlocked=false,unreadable=false){
 let s;try{s=DB.read();}catch{page('균열 봉쇄','기록을 확인할 수 없어요','<button id="riftBack">로비</button>');act($('riftBack'),showLobby);return;}
 const html=['<p>던전을 클리어해 해당 계열변환을 강화하세요. 처음 깨는 단계는 열쇠를 쓰지 않습니다.</p><button type="button" id="ar96Inventory" class="secondary" aria-haspopup="dialog">계열변환</button>'];
 if(s.active){
  html.push('<p>'+(s.active.pending||recoveryBlocked?'남은 정산을 확인해 주세요.':'끝나지 않은 도전이 있습니다.')+'</p><button class="secondary" id="riftCancel">'+(s.active.pending||recoveryBlocked?'정산 다시 시도':'이전 도전 포기')+'</button>');
  if(unreadable&&!s.active.pending)html.push('<button class="ghost" id="ar92Discard">복구 기록을 확인할 수 없어요 · 도전 포기</button>');
 }
 for(let f=0;f<4;f++){
  const k=G.IDS[f];
  const requested=focusFamily===f?focusTier:selectedTier[f];
  const initial=G.unlocked(s,f,requested,available())?requested:
   Array.from({length:G.TIER},(_,i)=>G.TIER-i).find(t=>G.unlocked(s,f,t,available()))??1;
  const options=Array.from({length:G.TIER},(_,i)=>{
   const tier=i+1;
   return '<option value="'+tier+'" '+(tier===initial?'selected ':'')+(G.unlocked(s,f,tier,available())?'':'disabled')+'>'+tier+'단계</option>';
  }).join('');
  html.push('<section class="ar96-dungeon" id="ar91Family'+f+'"><h2>'+names[k]+' · '+familyNames[f]+'</h2><p>'+hints[k]+'<br><span data-ar92-key="'+f+'">'+ar92KeyStatus(s,f)+'</span> · 보유: '+(fmt(s.materials[f])||'재료 없음')+'</p>'+
   '<div class="ar96-stage-row"><select data-rift-stage="'+f+'" aria-label="'+names[k]+' 단계 선택">'+options+'</select>'+
   '<button type="button" class="secondary" data-dungeon="'+k+'">입장</button></div>'+
   '<p class="ar96-stage-info" data-rift-stage-info></p></section>');
 }
 html.push('<button class="ghost" id="riftBack">로비로</button>');
 page('AR-92','균열 봉쇄','<div id="ar92Chamber">'+html.join('')+'</div>');
 ar92ScreenDay=s.lastDay;ar92ScheduleKeys();
 if(ar92ScreenDay!==G.dayAt(Date.now()))queueMicrotask(()=>void ar92RefreshKeys(true));
 $('ar96Inventory').onclick=()=>{collectionDemo.tab='convert';openCollection();};
 act($('riftBack'),showLobby);
 act($('riftCancel'),async()=>{
  const r=await DB.reconcile(!s.active.pending&&!recoveryBlocked,s.active.id);
  if(r.reason){error(r);chamber(true,r.reason==='journal-unavailable');return;}
  if(r.value){refreshOwned();showRecovered(r.value);return;}
  screenRun=null;chamber();
 });
 act($('ar92Discard'),async()=>{
  page('AR-92','이전 도전을 포기할까요?','<p>복구 기록을 확인할 수 없어 미정산 보상을 못 받을 수 있어요.</p><button id="ar92CancelDiscard" class="secondary">돌아가기</button><button id="ar92ConfirmDiscard" class="danger">포기 확정</button>');
  act($('ar92CancelDiscard'),()=>chamber(true,true));
  act($('ar92ConfirmDiscard'),async()=>{const r=await DB.reconcile(true,s.active.id,true);if(r.reason){error(r);chamber(true,true);return;}if(r.value){refreshOwned();showRecovered(r.value);}else{screenRun=null;chamber();}});
 });
 const panel=$('ar92Chamber');
 updateDungeonControls(panel,s);
 for(const sel of panel.querySelectorAll('[data-rift-stage]')){
  const f=Number(sel.dataset.riftStage),b=sel.parentElement.querySelector('[data-dungeon]');
  sel.onchange=()=>{if(b.getAttribute('aria-busy')==='true'){sel.value=String(selectedTier[f]);return;}selectedTier[f]=Number(sel.value);try{updateDungeonControls(panel,DB.read());}catch{}};
  b.onclick=async()=>{
   if(b.disabled||panel.querySelector('[data-ar92-busy="1"], [data-dungeon][aria-busy="true"]'))return;
   const tier=Number(sel.value);selectedTier[f]=tier;
   b.dataset.ar92Busy='1';b.disabled=true;sel.disabled=true;
   try{await begin(b.dataset.dungeon,tier,b);}
   catch{flash('균열 기록을 처리하지 못했습니다.');}
   finally{delete b.dataset.ar92Busy;if(panel.isConnected)try{updateDungeonControls(panel,DB.read());}catch{}}
  };
 }
 if(focusFamily!==null){
  const target=panel.querySelector('[data-rift-stage="'+focusFamily+'"]');
  target?.scrollIntoView({block:'center'});if(target&&!target.disabled)target.focus({preventScroll:true});
  focusFamily=null;focusTier=null;
 }
}
async function begin(k,tier,b){
 if(!available())return;
 const f=G.familyOf(k),stage=k==='gate'?3:1;
 const daily=await DB.tx({type:'daily',now:Date.now()});if(error(daily))return;
 if(screenRun&&screenRun.k===k&&screenRun.tier===tier&&DB.read().active?.id===screenRun.id){
  loadStage(stage,b,true);return;
 }
 if(!G.unlocked(DB.read(),f,tier,available()))return;
 const reward=G.roll(tier,()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296);
 const r=await DB.start({type:'start',id:crypto.randomUUID(),f,tier,chapter:available(),reward});
 if(error(r))return;
 screenRun={...r.value,k,mode:k==='gate'?'gate':'dungeon',gate:k==='gate'?tier:0};loadStage(stage,b,true);
}
const baseMovementBlocks=movementBlocks;
movementBlocks=function(run){
 if(run?.ar90?.k==='hall'&&run.ar90.stage===2){
  // Width 252; stage-two pool diameter 132 leaves 120, including body clearance.
  const y=run.ar90.tier>=6?90:140;return [{x:64,y,w:290,h:960-2*y},{x:606,y,w:290,h:960-2*y}];
 }
 return baseMovementBlocks(run);
};
function plan(run,stage){
 const waves=stage===1?(run.ar90.k==='nest'?[{at:0,SLIME_R1:3,BAT_R1:3},{at:5,SLIME_R1:2,BAT_R1:2}]:[{at:0,SLIME_R1:3,BAT_R1:2},{at:5,SLIME_R1:2,BAT_R1:1}]):
 stage===2?[{at:0,BAT_R2:2,SKELETON_R2:1},{at:6,SKELETON_R2:2}]:[{at:0,[ROOM12_BOSS]:1}];
 return {ruleVersion:'AR90-P3',room:rooms[stage-1],waves,scheduled:waves.reduce((n,w)=>n+Object.entries(w).reduce((m,[k,v])=>m+(k==='at'?0:v),0),0),timerLimit:stage===3?(gateNumber(run.ar90)>=3?120:95):stage===2&&run.ar90.tier>=10?70:55};
}
function installStage(stage,fresh=false){
 const run=fresh?createRun(crypto.getRandomValues(new Uint32Array(1))[0]):RUN;
 if(fresh){
  run.r12Prototype=true;
  // Keep the equipped card and its enhancement fixed throughout this attempt.
  run.collectionConversion=PROFILE_META.collection.equipped;
  if(run.collectionConversion){
   try{
    const [f,g]=run.collectionConversion.split(':').map(Number);
    run.ar91ConversionLevel=DB.read().levels[f]?.[g]||0;
   }catch{}
  }
  run.ar90={...screenRun,tier:screenRun.mode==='gate'?1:screenRun.tier,sealed:sealTypes[screenRun.k],stage:1};
  run.metaAtRunStart={attack:6,hp:7,defense:6,move:6,cooldown:6};
  run.combatLevel=16;run.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'];
  run.weapons={sword:true,lightning:true,flame:true};
  const b={hp:0};

  run.hero.maxHp=AutoRogueRules.growthStats(run.metaAtRunStart).maxHp+b.hp;run.hero.hp=run.hero.maxHp;
  // AR-100: keep the player's sound choice (RUN is the previous screen's run); only the owner-only visualPreview QA runs stay silent.
  run.settings.sound=run.ar90.visualPreview?false:!!RUN?.settings?.sound;refreshRunStats(run);
 }
 Object.assign(run.ar90,{stage,drillCount:0,casts:[],notice:'',extra:null,extraLog:[],blastQueue:[],blastCount:0,castLog:[],charge:0,shield:0,doneZones:0,zone:null,zoneWave:-1,nextHazard:3.5,nestWaves:null});
 run.result=null;run.finalResult=null;run.room12=null;run.awaitingResume=false;
 run.backgroundPaused=false;run.manualPaused=false;
 startRoom(run,rooms[stage-1]);run.roomPlan=plan(run,stage);run.waveSpawnFlags=run.roomPlan.waves.map(()=>false);
 RUN=run;accumulator=0;lastFrame=0;endSceneTransition=null;renderScene(true);
}
function loadStage(stage,b,fresh=false){b.disabled=false;AR60Assets.enter(b,rooms[stage-1],null,()=>installStage(stage,fresh));}
function launchCampaignBoss(room){
 const run=createRun(1797399377+room);
 run.mode='campaign';run.r12Prototype=true;run.ar97BossReview=room+1;
 run.settings={...run.settings,sound:false};
 const step=Math.floor(room/3);
 run.metaAtRunStart={attack:2+step,hp:4+step,defense:3+step,move:3,cooldown:3};
 run.combatLevel=Math.min(16,5+step*2);
 run.cards=['C01','C02','C03','C04','C05','C06','C07','C08','C09','C10','C11','C12'].slice(0,4+step);
 run.weapons={sword:true,lightning:room>=5,flame:room>=11};
 run.hero.maxHp=AutoRogueRules.growthStats(run.metaAtRunStart).maxHp;
 run.hero.hp=run.hero.maxHp;refreshRunStats(run);
 startRoom(run,room);
 const boss=G37_ROOMS[room]||(room===9&&AR98_DEBUG.enabled&&new URLSearchParams(location.search).has('ar98bossdie')?'RIFT_EXECUTIONER_R10':null);
 if(boss){run.roomPlan={...run.roomPlan,waves:[{at:0,[boss]:1}],scheduled:1};run.waveSpawnFlags=[false];}
 RUN=run;accumulator=0;lastFrame=0;endSceneTransition=null;renderScene(true);
}
let reviewChoice='hall',reviewTier=5;
function bossReviewMenu(wrap,badge){
 const menu=document.createElement('section');menu.className='harpy-review-controls ar97-boss-picker';
 const label=Object.assign(document.createElement('strong'),{textContent:'AR-97 통합 · 보스 10종 통합 검수'});
 const select=document.createElement('select');select.setAttribute('aria-label','검수할 보스');
 for(const [k,s] of Object.entries(AR97_BOSS_PACK.rift))select.append(new Option(names[k]+' · '+s.name,k));
 for(const [r,s] of Object.entries(AR97_BOSS_PACK.campaign))select.append(new Option('챕터 '+(Number(r)+1)+'룸 · '+s.name,'room-'+r));
 const levels=document.createElement('select');levels.setAttribute('aria-label','균열 검수 단계');
 for(let i=1;i<=10;i++)levels.append(new Option(i+'단계',String(i)));
 select.value=reviewChoice;levels.value=String(reviewTier);
 const info=document.createElement('small'),msg=document.createElement('small');msg.setAttribute('role','status');
 const enter=Object.assign(document.createElement('button'),{type:'button',className:'accent',id:'ar97BossStart',textContent:'선택한 보스전 시작'});
 const classic=document.createElement('a'),u=new URL(location.href);
 if(AR97_BOSS_PACK.previous){u.searchParams.delete('bosspack');classic.textContent='신규 보스 시안으로 보기';}
 else{u.searchParams.set('bosspack','previous');classic.textContent='기존 연출·스킬 순서와 비교';}
 classic.href=u.href;
 const selected=()=>select.value.startsWith('room-')?Number(select.value.slice(5)):null;
 function describe(){
  const r=selected();const s=r===null?AR97_BOSS_PACK.rift[select.value]:AR97_BOSS_PACK.campaign[r];
  levels.hidden=r!==null;
  if(r===null)levels.removeAttribute('aria-hidden');else levels.setAttribute('aria-hidden','true');
  info.textContent=s.skills+(s.tip?' · '+s.tip:'');
 }
 select.onchange=()=>{reviewChoice=select.value;describe();};levels.onchange=()=>{reviewTier=Number(levels.value);};
 menu.append(label,select,levels,enter,info,msg,classic);
 wrap.prepend(menu);describe();
 if(badge)badge.textContent='AR-97 통합 보스 통합 검수본';
 document.title='AUTO ROGUE | AR-97 통합 보스 통합 검수본';
 act(enter,async()=>{
  const k=select.value,tier=Number(levels.value),r=selected();
  msg.textContent='보스 그림 불러오는 중';
  try{
   const extra=k==='hall'?(HALL_EAGLE?Promise.all([HALL_EAGLE_ATLAS.prepare(),HALL_DIVE_TEST&&tier>=3?HALL_DIVE_ART.prepare():null]):HALL_PREVIEW_ART==='harpy'?Promise.all([HALL_HARPY_ART.decode(),HALL_HARPY_MOTION.ready()]):null)
    :k==='nest'?AR97_NEST_QUEEN.prepare():AR97_BOSS_PACK.prepare();
   await Promise.all([AR97_TOWER_REVIEW.prepare(),AR97_PLAYER_MOTION.prepareRunway(),extra,r!==null&&typeof AR97_CAMPAIGN_ART!=='undefined'?AR97_CAMPAIGN_ART.prepare():null]);
  }catch{msg.textContent='그림을 불러오지 못했습니다. 새로고침 후 다시 시작하세요.';return;}
  if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
  if(r!==null){enter.disabled=false;AR60Assets.enter(enter,r,null,()=>launchCampaignBoss(r));return;}
  screenRun={id:'ar97-boss-review-'+k,k,mode:k==='gate'?'gate':'dungeon',tier,f:G.familyOf(k),gate:k==='gate'?tier:0,visualPreview:true};
  loadStage(3,enter,true);
 });
}
// Owner-only consolidated review. Bypass progression only by using visualPreview, never DB.start.
let ar97RiftPick='hall',ar97RiftTier=1;
function riftReviewLaunch(k,tier,onlyBoss,button=null){
 if(!G.IDS.includes(k)||!Number.isInteger(tier)||tier<1||tier>G.TIER)return;
 const start=onlyBoss||k==='gate'?3:1;
 if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
 screenRun={id:'ar97-rift-review-'+k,k,mode:k==='gate'?'gate':'dungeon',tier,f:G.familyOf(k),gate:k==='gate'?tier:0,visualPreview:true,unifiedReview:true};
 if(button)loadStage(start,button,true);else installStage(start,true);
}
function riftReviewOptions(){
 const options=G.IDS.map(k=>'<option value="'+k+'"'+(k===ar97RiftPick?' selected':'')+'>'+names[k]+'</option>').join('');
 const tiers=Array.from({length:G.TIER},(_,i)=>i+1).map(n=>'<option value="'+n+'"'+(n===ar97RiftTier?' selected':'')+'>'+n+'단계</option>').join('');
 page('AR-97 통합 · 비공개 검수','균열 봉쇄 검수','<p>네 던전 1~10단계가 열려 있습니다. 검수에서는 열쇠를 쓰거나 보상·클리어 기록을 남기지 않습니다.</p>'+
  '<div class="harpy-review-controls ar97-boss-picker"><label for="ar97RiftPick">검수할 던전</label><select id="ar97RiftPick">'+options+'</select>'+
  '<label for="ar97RiftTier">검수할 단계</label><select id="ar97RiftTier">'+tiers+'</select><small id="ar97RiftHint" role="status"></small>'+
  '<button class="accent" type="button" id="ar97RiftFull">첫 방부터 시작</button><button class="secondary" type="button" id="ar97RiftBoss">보스전만 시작</button>'+
  '<button class="ghost" type="button" id="ar97RiftBack">검수 로비로</button></div>');
 const sel=$('ar97RiftPick'),level=$('ar97RiftTier'),first=$('ar97RiftFull'),boss=$('ar97RiftBoss'),hint=$('ar97RiftHint');
 function sync(){
  ar97RiftPick=sel.value;ar97RiftTier=Number(level.value);
  first.hidden=sel.value==='gate';
  hint.textContent=sel.value==='gate'?'관문은 원래 보스방 하나로 진행됩니다.':'1·2방을 거쳐 보스방으로 가거나 보스전만 확인할 수 있습니다.';
 }
 function busy(){return [first,boss].some(b=>b.getAttribute('aria-busy')==='true'||b.dataset.ar92Busy==='1');}
 sel.onchange=level.onchange=()=>{if(busy()){sel.value=ar97RiftPick;level.value=String(ar97RiftTier);}else sync();};
 act($('ar97RiftBack'),showLobby);
 async function enter(onlyBoss,b){
  const other=onlyBoss?first:boss;
  if(other.getAttribute('aria-busy')==='true'||other.dataset.ar92Busy==='1')return;
  const k=sel.value,tier=Number(level.value),entry=RUN;
  hint.textContent='전투 그림 불러오는 중…';
  try{
   const art=k==='hall'?(HALL_EAGLE?Promise.all([HALL_EAGLE_ATLAS.prepare(),HALL_DIVE_TEST&&tier>=3?HALL_DIVE_ART.prepare():null]):HALL_PREVIEW_ART==='harpy'?Promise.all([HALL_HARPY_ART.decode(),HALL_HARPY_MOTION.ready()]):null)
     :k==='nest'?AR97_NEST_QUEEN.prepare():AR97_BOSS_PACK.prepare();
   await Promise.all([AR97_PLAYER_MOTION.prepareRunway(),art]);
  }catch{hint.textContent='그림을 불러오지 못했어요. 다시 눌러 주세요.';return;}
  if(!b.isConnected||RUN!==entry)return;
  sync();riftReviewLaunch(k,tier,onlyBoss,b);
 }
 act(first,()=>enter(false,first));act(boss,()=>enter(true,boss));
 sync();
}
function campaignBossReviewOptions(){
 const choices=Object.entries(AR97_BOSS_PACK.campaign).map(([r,b])=>'<option value="'+r+'">'+(Number(r)+1)+'룸 · '+b.name+'</option>').join('');
 page('AR-97 통합 · 비공개 검수','챕터 보스 검수','<p>캠페인 보스 6종을 원정 해금 없이 확인할 수 있습니다. 진행이나 보상은 저장하지 않습니다.</p>'+
  '<div class="harpy-review-controls ar97-boss-picker"><label for="ar97CampaignBossPick">검수할 보스</label><select id="ar97CampaignBossPick">'+choices+'</select>'+
  '<button class="accent" id="ar97CampaignBossStart">보스전 시작</button><small id="ar97CampaignBossHint" role="status"></small>'+
  '<button class="ghost" id="ar97CampaignBossBack">검수 로비로</button></div>');
 const b=$('ar97CampaignBossStart'),hint=$('ar97CampaignBossHint');
 const link=document.createElement('a'),oldArt=new URL(location.href);
 if(oldArt.searchParams.get('campaignArt')==='previous'){oldArt.searchParams.delete('campaignArt');link.textContent='8방향 새 그림으로 보기';}
 else{oldArt.searchParams.set('campaignArt','previous');link.textContent='이전 그림과 비교';}
 link.href=oldArt.href;b.parentElement.append(link);
 act($('ar97CampaignBossBack'),showLobby);
 act(b,async()=>{
  const room=Number($('ar97CampaignBossPick').value),current=RUN;
  if(!AR97_BOSS_PACK.campaign[room])return;
  hint.textContent='보스 그림 준비 중…';
  try{await Promise.all([AR97_CAMPAIGN_ART.prepare(),AR97_BOSS_PACK.prepare(),AR97_PLAYER_MOTION.prepareRunway()]);}
  catch{hint.textContent='그림을 불러오지 못했어요. 다시 시도해 주세요.';return;}
  if(!b.isConnected||RUN!==current)return;
  if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
  b.disabled=false;AR60Assets.enter(b,room,null,()=>launchCampaignBoss(room));hint.textContent='';
 });
}
titleView=function(){
 nativeTitle();if($('ar90Start'))return;
 if(ar87LobbyTab!=='main')return;
 if(typeof AR97_TOWER_REVIEW!=='undefined'&&AR97_TOWER_REVIEW.enabled){
  const wrap=$('screen').querySelector('.ar88-primary');
  if(wrap){
   const b=Object.assign(document.createElement('button'),{id:'ar97RiftOpen',type:'button',className:'secondary mainbtn',textContent:'균열 봉쇄 · 바로 입장'});
   wrap.append(b);act(b,riftReviewOptions);
   const cb=Object.assign(document.createElement('button'),{id:'ar97CampaignBossOpen',type:'button',className:'secondary mainbtn',textContent:'챕터 보스 · 바로 입장'});
   wrap.append(cb);act(cb,campaignBossReviewOptions);
  }
  return;
 }
 const wrap=$('screen').querySelector('.ar88-primary')||$('screen').querySelector('.menu')||$('screen').firstElementChild||$('screen');
 const badge=document.querySelector('[aria-label="검수본 버전"]');
 const unified=new URLSearchParams(location.search).has('bosses');
 if(badge)badge.textContent=location.search?'AR-97 검수본':'AR-100 후속 검수본 · RT2';
 const box=document.createElement('div');box.className='harpy-review-controls';
 const mark=document.createElement('strong');mark.textContent=HALL_FEATHER_TEST?(HALL_POLISH_FX?(HALL_DIRECTIONS?(HALL_STEEL_FX?(HALL_ORBIT_FX?'하피 · 깃털 구 충격파':'하피 · 강철 깃털비와 소용돌이'):'하피 · 이전 깃털 연출'):'하피 · 이전 방향 비교본'):'하피 · 이전 연출 비교본'):HALL_PREVIEW_ART==='classic'?'기존 보스 비교본':HALL_PREVIEW_STILL?'하피 정지 그림 비교본':'하피 모션 · 기존 돌진';
 const direct=document.createElement('button');direct.type='button';direct.className='accent';direct.id='harpyBossEntry';direct.textContent='회랑 보스전 바로 시작';
 const compare=document.createElement('a');compare.textContent=HALL_PREVIEW_ART==='harpy'?'기존 보스로 되돌려 보기':'하피 보스로 보기';compare.href=HALL_PREVIEW_ART==='harpy'?'./harpy/?art=classic':'./harpy/';
 const stage=document.createElement('select');stage.setAttribute('aria-label','회랑 검수 단계');
 for(const [value,text] of [[1,'1단계 · 기본 패턴'],[3,'3단계 · 추적 장판 포함']]){
  const choice=document.createElement('option');choice.value=String(value);choice.textContent=text;stage.append(choice);
 }
 if(HALL_CHAIN&&HALL_PREVIEW_ART==='harpy')stage.value='3';
 const still=document.createElement('a');
 still.textContent=HALL_PREVIEW_STILL?'하피 모션으로 보기':'하피 정지 그림과 비교';
 still.href=HALL_PREVIEW_STILL?'./harpy/':'./harpy/?art=still';
 const basePattern=document.createElement('a');
 basePattern.textContent=HALL_FEATHER_TEST?'기존 돌진과 비교':'되돌아오는 깃털 보기';
 basePattern.href=HALL_FEATHER_TEST?'./harpy/?pattern=original':'./harpy/';
 const ar97Label=document.createElement('small');ar97Label.textContent=HALL_EAGLE?'AR-97 · 수리 하피 검수본':HALL_SILVER?'AR-97 · 백은의 하피':HALL_PREVIEW_ART==='harpy'?'AR-97 · 기존 하피 C2':'AR-97 · 비교';
 const change=document.createElement('a');
 change.textContent=HALL_EAGLE?'이전 백은 하피와 비교':HALL_SILVER?'기존 보라색 하피와 비교':'백은의 하피로 보기';
 const skinURL=new URL(location.href);skinURL.searchParams.delete('art');
 if(HALL_EAGLE)skinURL.searchParams.set('skin','silver');else if(HALL_SILVER)skinURL.searchParams.set('skin','c2');else skinURL.searchParams.delete('skin');
 change.href=skinURL.href;
 if(!HALL_EAGLE&&HALL_PREVIEW_ART==='harpy')for(const a of [still,basePattern])a.href+=(a.search?'&':'?')+'skin='+(HALL_SILVER?'silver':'c2');
 if(HALL_SILVER||HALL_EAGLE)mark.textContent=HALL_PREVIEW_STILL?'정지 자세 비교':HALL_FEATHER_TEST?'잠식 회랑 · 깃털 구 충격파':'잠식 회랑 · 기존 돌진';
 box.append(ar97Label,mark,stage,direct,change,basePattern,still,compare);
 const playerToggle=document.createElement('a'),playerURL=new URL(location.href);
 playerToggle.textContent=AR97_PLAYER_MOTION.enabled?'플레이어 동작 · 이전과 비교':'플레이어 동작 · 6A로 보기';
 if(AR97_PLAYER_MOTION.enabled)playerURL.searchParams.set('playerMotion','previous');
 else playerURL.searchParams.delete('playerMotion');
 playerToggle.href=playerURL.href;box.append(playerToggle);
 if(AR97_PLAYER_MOTION.enabled){
  const swordToggle=document.createElement('a'),swordURL=new URL(location.href);
  swordToggle.textContent=AR97_PLAYER_MOTION.swordEnabled?'기본 검 타격 · 이전과 비교':'기본 검 타격 · 6B로 보기';
  if(AR97_PLAYER_MOTION.swordEnabled)swordURL.searchParams.set('swordMotion','previous');
  else swordURL.searchParams.delete('swordMotion');
  swordToggle.href=swordURL.href;box.append(swordToggle);
  const artToggle=document.createElement('a'),artURL=new URL(location.href);
  artToggle.textContent=AR97_PLAYER_MOTION.runwayIdle?'플레이어 그림 · 기존 버전과 비교':'플레이어 그림 · Runway로 보기';
  if(AR97_PLAYER_MOTION.runwayIdle)artURL.searchParams.set('heroArt','previous');
  else artURL.searchParams.delete('heroArt');
  artToggle.href=artURL.href;box.append(artToggle);
 }
 if(HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL){
  const aiToggle=document.createElement('a'), aiURL=new URL(location.href);
  aiToggle.textContent=HALL_ADAPTIVE?'기존 패턴 순서와 비교':'반응형 패턴으로 보기';
  if(HALL_ADAPTIVE)aiURL.searchParams.set('ai','previous');else aiURL.searchParams.delete('ai');
  aiToggle.href=aiURL.href;
  const memoryToggle=document.createElement('a'),memoryURL=new URL(location.href);
  memoryToggle.textContent=HALL_READ_DODGES?'직전 반응형 버전과 비교':'회피 기억형으로 보기';
  if(HALL_READ_DODGES)memoryURL.searchParams.set('ai','reactive');else memoryURL.searchParams.delete('ai');
  memoryToggle.href=memoryURL.href;
  box.append(Object.assign(document.createElement('small'),{textContent:HALL_DIVE_TEST?(HALL_DIVE_COUNTER?'50%부터 급습 → 착지 반격':HALL_DIVE_AMBUSH?'50%부터 급습 → 착지 폭발':'50%부터 급강하 → 착지'):HALL_CHAIN?'50%부터 깃털비 → 날개 휩쓸기':HALL_READ_DODGES?'회피 기억형 패턴 · 3단계':HALL_ADAPTIVE?'반응형 패턴 검수':'기존 패턴 순서 검수'}));
  if(HALL_READ_DODGES){
   const cmp=document.createElement('a'),u=new URL(location.href);
   cmp.textContent=HALL_CHAIN?'연계 없는 버전과 비교':'연계 있는 버전으로 보기';
   if(HALL_CHAIN)u.searchParams.set('combo','previous');else u.searchParams.delete('combo');
   cmp.href=u.href;box.append(cmp);
   if(HALL_CHAIN){
    const diveCmp=document.createElement('a'),v=new URL(location.href);
    diveCmp.textContent=HALL_DIVE_TEST?'이전 깃털비 연계와 비교':'급강하 검수본으로 보기';
    if(HALL_DIVE_TEST)v.searchParams.set('dive','previous');else v.searchParams.delete('dive');
    diveCmp.href=v.href;box.append(diveCmp);
    if(HALL_DIVE_TEST){
     const speedCmp=document.createElement('a'),w=new URL(location.href);
     speedCmp.textContent=HALL_DIVE_AMBUSH?'이전 급강하와 비교':'급습·착지 폭발로 보기';
     if(HALL_DIVE_AMBUSH)w.searchParams.set('dive','gentle');else w.searchParams.delete('dive');
     speedCmp.href=w.href;box.append(speedCmp);
     if(HALL_DIVE_AMBUSH){
      const cc=document.createElement('a'),v=new URL(location.href);
      cc.textContent=HALL_DIVE_COUNTER?'착지 폭발만 있는 버전과 비교':'착지 반격으로 보기';
      if(HALL_DIVE_COUNTER)v.searchParams.set('counter','previous');else v.searchParams.delete('counter');
      cc.href=v.href;box.append(cc);
     }
    }
   }
  }
  if(HALL_DIVE_TEST&&HALL_EAGLE&&!HALL_PREVIEW_STILL){
   const aa=document.createElement('a'),v=new URL(location.href);
   aa.textContent=HALL_DIVE_ART.enabled?'이전 급습 연출과 비교':'전용 급습 연출로 보기';
   if(HALL_DIVE_ART.enabled)v.searchParams.set('diveArt','previous');else v.searchParams.delete('diveArt');
   aa.href=v.href;box.append(aa);
  }
  box.append(memoryToggle,aiToggle);
 }
 if(HALL_EAGLE&&!HALL_PREVIEW_STILL)box.append(Object.assign(document.createElement('small'),{textContent:'실전 기준 · 체력 50%에 2페이즈, 30%에 분노'}));
 wrap.append(box);
 act(direct,async()=>{
  try{await AR97_PLAYER_MOTION.prepareRunway();}catch{mark.textContent='비교 그림을 불러오지 못했습니다. 기존 대기 자세로 다시 열어 주세요.';return;}
  if(HALL_EAGLE){try{await Promise.all([HALL_EAGLE_ATLAS.prepare(),HALL_DIVE_TEST&&Number(stage.value)>=3?HALL_DIVE_ART.prepare():null]);}catch{mark.textContent='수리 하피 그림을 불러오지 못했습니다. 새로고침해 주세요.';return;}}
  else if(HALL_PREVIEW_ART==='harpy'&&HALL_HARPY_ART.src){
   try{await Promise.all([HALL_HARPY_ART.decode(),HALL_HARPY_MOTION.ready()]);}
   catch(err){mark.textContent='그림을 불러오지 못했습니다. 새로고침해 주세요.';return;}
  }
  if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
  screenRun={id:'harpy-visual-only',k:'hall',mode:'dungeon',tier:Number(stage.value),f:0,gate:0,visualPreview:true};
  loadStage(3,direct,true);
 });
 const nestBox=document.createElement('div');nestBox.className='harpy-review-controls';
 const np=new URLSearchParams(location.search);
 const nestLabel=document.createElement('strong');nestLabel.textContent='AR-97 · 번식 둥지 v'+(AR97_NEST_QUEEN.gait82?'82':'81')+' · '+(AR97_NEST_QUEEN.enabled?'딱정벌레 여왕':'기존 보스');
 const nestStage=document.createElement('select');nestStage.setAttribute('aria-label','번식 둥지 검수 단계');
 for(const n of [1,5,10]){
  const option=document.createElement('option');option.value=String(n);option.textContent=n+'단계';nestStage.append(option);
 }
 nestStage.value=['1','5','10'].includes(np.get('nestTier'))?np.get('nestTier'):'5';
 const nestButton=document.createElement('button');nestButton.id='nestBossEntry';nestButton.type='button';nestButton.className='accent';nestButton.textContent='번식 둥지 보스전 바로 시작';
 const nestCompare=document.createElement('a');nestCompare.textContent=AR97_NEST_QUEEN.enabled?'기존 둥지 보스와 비교':'딱정벌레 여왕으로 보기';
 const nestLink=()=>{const url=new URL(location.href);url.searchParams.set('boss','nest');url.searchParams.set('nestTier',nestStage.value);if(AR97_NEST_QUEEN.enabled)url.searchParams.set('nestArt','previous');else url.searchParams.delete('nestArt');nestCompare.href=url.href;};
 nestLink();nestStage.addEventListener('change',nestLink);
 nestBox.append(nestLabel,nestStage,nestButton,nestCompare);
 if(np.get('boss')==='nest'){
  document.title='AUTO ROGUE | AR-97 번식 둥지 v'+(AR97_NEST_QUEEN.gait82?'82':'81')+' 검수본';
  if(badge)badge.textContent='AR-97 번식 둥지 v'+(AR97_NEST_QUEEN.gait82?'82':'81')+' 검수본';
  wrap.insertBefore(nestBox,box);
 }else wrap.append(nestBox);
 act(nestButton,async()=>{
  try{await AR97_NEST_QUEEN.prepare();}
  catch{nestLabel.textContent='그림을 불러오지 못했어요. 다시 누르거나 기존 보스로 비교해 주세요.';nestButton.disabled=false;return;}
  if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
  screenRun={id:'nest-visual-only',k:'nest',mode:'dungeon',tier:Number(nestStage.value),f:1,gate:0,visualPreview:true};
  loadStage(3,nestButton,true);
 });
 const rageBox=document.createElement('div');rageBox.className='harpy-review-controls';
 rageBox.append(Object.assign(document.createElement('strong'),{textContent:'AR-97 · 보스 공통 분노'}));
 rageBox.append(Object.assign(document.createElement('small'),{textContent:'HP 30% 이하 · 공격력 +10% · 공격 간격 -20%'}));
 for(const k of ['altar','gate']){
  const button=Object.assign(document.createElement('button'),{type:'button',className:'secondary',id:'rageBoss-'+k,textContent:names[k]+' 보스전 바로 시작'});
  rageBox.append(button);act(button,()=>{
   if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
   screenRun={id:k+'-rage-review',k,mode:k==='gate'?'gate':'dungeon',tier:5,f:G.familyOf(k),gate:k==='gate'?5:0,visualPreview:true};
   loadStage(3,button,true);
  });
 }
 wrap.append(rageBox);
 if(unified){box.hidden=true;nestBox.hidden=true;rageBox.hidden=true;bossReviewMenu(wrap,badge);}
 else{const all=document.createElement('a');const link=new URL(location.href);link.searchParams.set('bosses','all');link.searchParams.delete('boss');all.href=link.href;all.textContent='보스 10종 통합 검수';wrap.prepend(all);}
 const b=document.createElement('button');b.id='ar90Start';b.className='secondary mainbtn';b.textContent=available()?'균열 봉쇄':'균열 봉쇄 · 챕터 1 완료 후';b.disabled=!available();wrap.append(b);
 act(b,()=>enterChamber());
};

roomConfigForRun=function(run){
 const config=nativeRoomConfig(run);
 if(run.ar90?.visualPreview&&run.ar90.k==='nest'&&run.ar90.stage===3&&AR97_NEST_QUEEN.enabled&&AR97_NEST_QUEEN.ready())return {...config,name:'딱정벌레 여왕',subtitle:hints.nest};
 return inSeal(run)?{...config,name:run.ar90.stage===3?(run.ar90.mode==='gate'?'관문 감시자':(HALL_PREVIEW_ART==='harpy'&&(HALL_EAGLE?HALL_EAGLE_ATLAS.ready():HALL_HARPY_ART.naturalWidth)&&run.ar90.k==='hall'?(HALL_EAGLE?'수리 하피':HALL_SILVER?'백은의 하피':'회랑의 하피'):names[run.ar90.k]+' 감시자')):names[run.ar90.k]+' · '+roomNames[run.ar90.stage-1],subtitle:run.ar90.mode==='gate'?'공격 예고를 보고 피하세요.':hints[run.ar90.k]}:config;
};
ar87ModeLabel=run=>inSeal(run)?combatMode(run):nativeModeLabel(run);
ar87CombatStats=run=>inSeal(run)?'HP '+Math.max(0,Math.ceil(run.hero.hp))+'/'+Math.ceil(run.hero.maxHp):nativeStats(run);
combatView=function(){
 nativeCombat();
 const cosmetics=AR97_BOSS_PACK.ready()?AR97_BOSS_PACK.bossKey(RUN):null;
 if(cosmetics?.cell!=null){
  const label=document.querySelector('.s37-name')?.firstChild;if(label?.nodeType===3)label.nodeValue=cosmetics.name+' ';
 }
 if(!inSeal(RUN))return;
 if((HALL_SILVER||HALL_EAGLE)&&RUN.ar90.k==='hall'&&RUN.ar90.stage===3){
  const label=document.querySelector('.s37-name')?.firstChild;
  if(label?.nodeType===3)label.nodeValue=HALL_EAGLE?'수리 하피 ':'백은의 하피 ';
 }
 if(RUN.ar90.visualPreview&&RUN.ar90.k==='nest'&&AR97_NEST_QUEEN.enabled&&AR97_NEST_QUEEN.ready()){
  const label=document.querySelector('.s37-name')?.firstChild;
  if(label?.nodeType===3)label.nodeValue='딱정벌레 여왕 ';
 }
 const banner=$('roomBanner')?.querySelector('small');
 if(banner)banner.textContent=combatMode(RUN)+(RUN.ar90.mode==='gate'?' · 하이브리드':' · '+route(RUN).remaining+' 공략');
 const n=document.createElement('div');n.id='ar90PatternNotice';n.setAttribute('role','status');n.hidden=true;
 $('arena').append(n);
};
const nativeHud=updateCombatHUD;
updateCombatHUD=function(){
 nativeHud();if(!inSeal(RUN))return;
 const notice=$('ar90PatternNotice');if(!notice)return;
 const r=route(RUN), visible=RUN.roomTimer>=1 || RUN.ar90.stage===3;
 notice.hidden=!visible;
 const s=RUN.room12;
 const text=RUN.ar90.stage===1?(RUN.ar90.k==='nest'?'보라 표식 적은 처치 뒤 박쥐로 분열해요':RUN.ar90.k==='altar'?hints.altar:RUN.hazards.some(h=>h.pattern==='ar90Blast')?'변이 폭발 · 붉은 원 밖으로':'주황 표식 적은 처치 뒤 폭발해요'):
 RUN.ar90.stage===2?(RUN.ar90.notice||r?.help):
 (RUN.ar90.pulse?(RUN.ar90.pulse.push?(RUN.ar90.k==='altar'&&RUN.ar90.pulse.elapsed<PULSE.warn?'밀쳐내기 예고 · 뒤로 밀려납니다':'밀쳐내기'):'충격파 · 바깥 테두리 너머로'):s?.phase==='warn'&&s.kind===r?.kind?'주의: '+r.remaining:(r?.remaining+' 공략'));
 const st=RUN.ar90;const gateHint=st.extra?.kind==='sealTrial'?'봉인 지점 안에서 충전 '+Math.floor(st.extra.charge/2.25*100)+'%':st.mode==='gate'?(st.pulse?'충격파 · 원 바깥으로':st.extra?.kind==='raiseNest'?'둥지부터 파괴':s?.phase==='warn'?({eruption:'장판 예고',dash:'돌진 예고',summon:'소환 예고',sweep:'휩쓸기 예고'}[s.kind]||''):'공격 예고를 보고 피하세요.'):null;const progress=st.k==='altar'&&st.mode==='dungeon'?(st.shield>0?' · 보호막 해제 '+st.shield.toFixed(1)+'초':' · 충전 '+Math.floor(st.charge||0)+'%'):'';
  const featherHint=st.feathers&&({warn:'깃털 예고 · 갈래 사이로',out:'깃털 발사 · 다시 돌아옵니다',turn:'귀환 예고 · 화살표를 보세요',back:'깃털 귀환 · 길을 비우세요',recover:'하피 회복 · 공격 기회'}[HALL_FEATHERS.phase(st.feathers.elapsed)]);
 const wingHint=HALL_POLISH_FX&&HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL&&st.k==='hall'&&s?.kind==='sweep'?(s.phase==='warn'?'날개 휩쓸기 예고 · 부채꼴 밖으로':s.phase==='recover'?(room12EffectProgress(s,.30)!==null?'날개 휩쓸기':'날개 회복'):null):null;
 const radialHint=HALL_STEEL_FX&&HALL_FEATHER_RAIN.isHarpy(RUN)&&st.pulse&&!st.pulse.push?
 (st.pulse.elapsed<PULSE.warn?'충격파 예고 · 원 밖으로':st.pulse.elapsed<PULSE.warn+PULSE.travel?(HALL_ORBIT_FX?'깃털 구 확장':'깃털 소용돌이'):'충격파 종료'):null;
 const cutoffHint=st.extra?.counter&&st.extra.elapsed<CHASE.warn?'깃털 길목 차단 · 반대쪽으로 피하세요':null;
 const chainHint=st.extra?.chain
  ?st.extra.elapsed<CHASE.warn?'깃털비 예고 · 열린 쪽으로':'하피가 날개를 펼칩니다'
  :s?.phase==='ar97-chain-open'||s?.ar97ChainSweep&&s.phase==='recover'&&s.left<.70
  ?'하피 회복 · 공격 기회':s?.ar97ChainSweep&&s.phase==='warn'?'날개 휩쓸기 예고 · 부채꼴 밖으로':null;
  const diveHint=st.dive&&({warn:HALL_DIVE.blast?'급강하 예고 · 착지 원까지 피하세요':'급강하 예고 · 옆으로 피하세요',flight:'급강하',land:HALL_DIVE_COUNTER&&!st.dive.hit&&st.dive.age<=HALL_COUNTER_WINDOW?'하피 착지 · 성급하게 붙지 마세요':'하피 착지 · 공격 기회'}[st.dive.stage]);
 const landingSweepHint=s?.ar97LandingCounter&&s.phase==='warn'?'착지 반격 예고 · 부채꼴 밖으로':null;
 const label=(diveHint??landingSweepHint??chainHint??cutoffHint??featherHint??wingHint??radialHint??gateHint??text)+progress;if(notice.textContent!==label)notice.textContent=label;
};
roomClearView=function(){
 if(typeof AR98_DEATH_OVERLAY!=='undefined')AR98_DEATH_OVERLAY.beforePanel();
 if(!inSeal(RUN))return nativeClearView();
 const next=RUN.ar90.stage+1;
 page('AR-92 · '+RUN.ar90.stage+'/3','방 클리어','<p>'+hints[RUN.ar90.k]+'</p><button class="accent" id="riftNext">'+(next===3?'보스 방 입장':'다음 방')+'</button>');
 act($('riftNext'),()=>loadStage(next,$('riftNext')));
};
resultView=function(){
 if(typeof AR98_DEATH_OVERLAY!=='undefined')AR98_DEATH_OVERLAY.beforePanel();
 if(RUN.ar97BossReview){
  page('챕터 '+RUN.ar97BossReview+'룸 보스 검수',RUN.result?.win?'보스 격파':'검수 전투 종료','<p>이 전투는 원정 기록과 보상을 저장하지 않습니다.</p><button class="accent" id="ar97BossReturn">검수 로비로</button>');
  act($('ar97BossReturn'),showLobby);return;
 }
 if(!inSeal(RUN))return nativeResult();
 if(RUN.ar90.visualPreview){
  page(names[RUN.ar90.k]+(RUN.ar90.unifiedReview?' · 균열 검수':' 보스 검수'),'검수 전투 종료','<p>검수 전투는 보상과 열쇠에 영향을 주지 않습니다.</p><button class="accent" id="harpyReturn">검수 로비로</button>');
  act($('harpyReturn'),showLobby);return;
 }
 const finished=RUN,win=finished.result?.win===true,id=finished.ar90.id,elapsed=Math.min(86400000,Math.max(0,Math.round(finished.playtime*1000)));
 page('AR-92 · 결과','전투 종료','<p id="riftResultStatus">결과 저장 중</p><button class="accent" id="riftResultAction" disabled>균열 로비</button>');
 const b=$('riftResultAction'),p=$('riftResultStatus');
 ar92ProtectResult(win);
 // AR-100: carry a sound choice made in the run's pause menu back to the lobby run; visualPreview QA runs never touch it.
 const back=()=>{if(campaignBefore?.run&&!finished.ar90.visualPreview)campaignBefore.run.settings={...campaignBefore.run.settings,sound:!!finished.settings.sound};RUN=createRun();RUN.settings={...campaignBefore?.run?.settings};LAST_SCENE='TITLE';screenRun=null;chamber();};
 async function commit(){
  b.disabled=true;
  const tier=finished.ar90.mode==='gate'?gateNumber(finished.ar90):finished.ar90.tier;
  const done=await DB.complete({id,f:finished.ar90.f,tier,win,elapsed});
  if($('riftResultAction')!==b)return;
  b.disabled=false;
  ar92ProtectResult(win&&!!done.reason&&!done.recorded);
  if(done.reason){
   p.textContent=done.recorded&&win?'승리 기록을 보관했어요. 이 화면에서 다시 시도하거나 재접속해 정산할 수 있어요.':win?'승리 기록을 아직 저장하지 못했어요. 새로고침하지 말고 이 화면에서 다시 시도해 주세요.':'결과를 저장하지 못했어요. 다시 시도해 주세요.';
   b.textContent='다시 시도';act(b,commit);return;
  }
  refreshOwned();p.textContent=receiptText(done.value);
  $('screen').querySelector('h1').textContent=win?'균열 봉쇄 성공':'도전 종료';
  b.textContent='균열 로비';act(b,back);
 }
 void commit();
};
clearRoom=function(run){
 if(run.ar97BossReview){finish(run,true,'검수 보스 격파');return;}
 if(!inSeal(run))return nativeClear(run);
 if(run.scene!=='COMBAT'||run.ar90.stage===3)return;
 const st=run.ar90;
 if(st.k==='hall'&&(st.blastQueue.length||run.hazards.some(h=>h.pattern==='ar90Blast')))return;
 if(st.k==='hall'&&st.stage===2&&!st.drillCount)return;
 if(st.k==='altar'&&st.doneZones<(st.stage===1?1:st.tier>=4?3:2))return;
 if(st.k==='nest'&&st.stage===2&&(!st.nestWaves||run.enemies.some(e=>!e.dead&&e.ar90Nest)))return;
 run.scene='ROOM_CLEAR';run.controls={x:0,y:0};run.pendingLevelUps=0;
};

room12CheckVictory=function(run){
 if(!inSeal(run))return nativeBossVictory(run);
 if(run.ar90.stage!==3||run.scene!=='COMBAT'||!run.enemies.some(e=>e.type===ROOM12_BOSS&&e.dead))return false;
 finish(run,true,'균열 감시자 격파');return true;
};
// Compared to I2. These hooks never modify the runtime configuration tables.
enemyConfig=function(run,type){
 const c=nativeEnemyConfig(run,type);
 if(!inSeal(run)||!c)return c;
 if(run.ar90.stage===3){
  if(type===ROOM12_BOSS)return {...c,hp:bossHpFor(Math.round(c.hp*BOSS_HP_MULT*tierMult(run)*encounterMult(run.ar90)),run.ar90),damage:c.damage*BOSS_DAMAGE_MULT*tierMult(run)*encounterMult(run.ar90)*bossAttackScale(run.ar90)};
  if(type===ROOM12_ADD)return {...c,hp:c.hp*MOB_HP_MULT,damage:c.damage*BOSS_DAMAGE_MULT*tierMult(run)*encounterMult(run.ar90)};
  if(type==='BAT_R2')return {...c,hp:c.hp*MOB_HP_MULT,damage:c.damage*MOB_DAMAGE_MULT};
  return c;
 }
 return {...c,hp:c.hp*1.5*tierMult(run)*MOB_HP_MULT,damage:c.damage*1.3*tierMult(run)*MOB_DAMAGE_MULT};
};
spawnEnemy=function(run,type,opts){
 const e=nativeSpawn(run,type,opts);
 if(e&&inSeal(run)&&run.ar90.k==='hall'&&run.ar90.stage===2){
  const candidates=[{x:425,y:225},{x:538,y:735},{x:530,y:280},{x:432,y:700}];
  const p=candidates.sort((a,b)=>dist(b,run.hero)-dist(a,run.hero)||a.x-b.x)[0];
  e.x=p.x+(run.enemyUid%3)*12;e.y=p.y+(run.enemyUid%4)*14;
 }
 if(e&&type===ROOM12_BOSS&&HALL_EAGLE&&run.ar90?.visualPreview&&run.ar90.k==='hall'&&run.ar90.stage===3&&
    !new URLSearchParams(location.search).has('hallBoundsPrevious'))e.ar97MeleePad=26;
 if(e&&inSeal(run)){if(type===ROOM12_BOSS)e.radius*=1.5;if(run.ar90.k==='nest'&&run.ar90.stage===1&&[2,5].includes(run.spawned))e.ar90Split=true;if(run.ar90.k==='hall'&&run.ar90.stage===1&&[1,6,...(run.ar90.tier>=4?[3,7]:[])].includes(run.spawned))e.ar90Mutation='blast';}
 return e;
};
hurtEnemy=function(run,e,...args){
 const alive=e&&!e.dead&&e.hp>0;
 const deathQA=AR98_DEBUG.enabled&&run.ar90?.visualPreview&&new URLSearchParams(location.search).get('ar98bossdie')==='1';
 if(!deathQA&&inSeal(run)&&e.type===ROOM12_BOSS&&run.ar90.extra?.kind==='sealTrial')return false;
 if(!deathQA&&inSeal(run)&&e.type===ROOM12_BOSS&&run.ar90.k==='altar'&&run.ar90.mode==='dungeon'&&!(run.ar90.shield>0))return false;
 const result=nativeHurtEnemy(run,e,...args);
 if(alive&&e.dead&&inSeal(run)&&run.ar90.stage===1&&e.ar90Mutation==='blast')
  run.ar90.blastQueue.push({x:e.x,y:e.y});
 if(alive&&e.dead&&inSeal(run)&&e.ar90Split){
  for(const dx of [-26,26]){
   if(baseTargets(run).filter(x=>x.ar90Summon).length>=8)break;
   const q=nativeSpawn(run,'BAT_R2');
   if(q){Object.assign(q,{x:clamp(e.x+dx,84,876),y:clamp(e.y,84,876),hp:q.hp*.55,maxHp:q.maxHp*.55,ar90Summon:true});}
  }
 }
 return result;
};
const bossRageDamage=AR97_BOSS_RAGE.damageFactor;
const room12ScaledDamage=(s,base)=>base*BOSS_DAMAGE_MULT*(s.ar90Mult||1)*(s.ar90AttackScale??1);
room12BossDamage=function(s,kind){
 if(!s.ar90Practice)return nativeBossDamage(s,kind);
 return room12ScaledDamage(s,ROOM12_TIMING[kind].damage)*bossRageDamage(s);
};
const specialPattern={hall:'chase',nest:'raiseNest',altar:'pull'};
function patternOrder(run,s){
 const st=run.ar90,g=gateNumber(st),phase2=s.rageAt!=null;
 const deck=AR97_BOSS_PACK.riftDeck(st,phase2);if(deck)return deck;
 if(g===1)return ['eruption','summon','dash','shockwave'];
 if(g===2)return ['eruption','raiseNest','dash','shockwave'];
 if(g>=3)return phase2?['eruption','shockwave','raiseNest','dash','sealTrial']:['eruption','raiseNest','sealTrial','dash','shockwave'];
 const kind=route(run).kind,extra=st.tier>=3?[specialPattern[st.k]]:[];
 if(st.tier>=7&&phase2)return [kind,st.k==='nest'?'dash':'shockwave','sweep',...extra];
 const dashSlot=HALL_FEATHER_TEST&&st.k==='hall'&&st.visualPreview?'returnFeather':'dash';
 return [kind,dashSlot,'shockwave','sweep',...extra];
}
function pendingKind(run,s){
 const order=patternOrder(run,s), raw=order[run.ar90.casts.length%order.length];
 const st=run.ar90;
 if(raw==='pull'&&st.shield>0)return 'sweep';
 if(raw==='sealTrial'&&st.gateExposedUntil>run.playtime)return 'sweep';
 if(raw==='raiseNest'&&st.nestWaves?.some(w=>w.boss&&!w.e.dead))return 'sweep';
 return raw==='summon'&&(s.used>=2||baseTargets(run).some(x=>x.type===ROOM12_ADD))?'sweep':raw;
}
function waitForNext(run,s){
 const special=pendingKind(run,s)===route(run).kind;
 const base=s.rageAt==null?1:(special ? .80 : .90);
 const g=gateNumber(run.ar90);
 // Only idle gaps get shorter. Telegraphs, active hits and movement recovery do not.
 const idle=g>=7?Math.max(.66,base-(g-6)*.035):base;
 return AR97_BOSS_RAGE.cooldownFor(s,idle);
}
room12BossAI=function(run,e,dt){
 if(!inSeal(run)||run.ar90.stage!==3)return campaignRoom12Boss(run,e,dt);
 const st=run.ar90,s=room12State(run),r=route(run);s.ar90Practice=true;s.ar90Mult=tierMult(run)*encounterMult(st);s.ar90AttackScale=bossAttackScale(st);
 if(s.rageAt==null&&e.hp/e.maxHp<=AR97_BOSS_RAGE.phase2Threshold){
  s.rageAt=run.playtime;
  st.phase2At=run.roomTimer;
  logRun(run,'보스 · 페이즈 2');
 }
 if(AR97_BOSS_RAGE.update(run,e,s))logRun(run,'분노 발동 · 공격력 +10% · 공격 간격 -20%');
 if(st.dive){hallStepDive(run,e,s,st.dive,dt);return;}
 if(st.feathers){
  const before=HALL_FEATHERS.phase(st.feathers.elapsed);
  const done=HALL_FEATHERS.step(st.feathers,run.hero,dt,damage=>hurtHero(run,damage*bossRageDamage(s),ROOM12_BOSS,s.g37Id));
  if(before==='warn'&&HALL_FEATHERS.phase(st.feathers.elapsed)!=='warn')hallEndDodge(run);
  if(done){
   st.feathers=null;s.kind=null;s.phase='wait';s.left=waitForNext(run,s);
  }
  return;
 }
 if(st.extra){
  const x=st.extra;x.elapsed+=dt;
  if(x.chain){
   if(!x.used){
    x.used=true;
    x.hazard={type:'circle',pattern:'ar90Chase',unitId:e.id,x:x.chain.aim.x,y:x.chain.aim.y,radius:CHASE.radius,t:CHASE.warn,warn:CHASE.warn,damage:18*BOSS_DAMAGE_MULT*s.ar90Mult*s.ar90AttackScale};
    run.hazards.push(x.hazard);
    logRun(run,'하피 연계 · 깃털비 예고');
   }else if(x.hazard.t<=0&&x.elapsed>=CHASE.warn){
    // Only close a little after the rain ends; this step does not deal damage.
    const d=dist(e,run.hero);
    if(d>ROOM12_LIMIT.sweep-18&&d<=225){
     const ox=e.x,oy=e.y;
     steer(run,e,run.hero,enemyConfig(run,ROOM12_BOSS).speed*dt,e.radius);
     if(HALL_WALK48)HALL_HARPY_MOTION.recordWalk(run,e,e.x-ox,e.y-oy);
    }
   }
   if(x.elapsed<CHASE.warn+HALL_CHAIN_GAP||run.hazards.includes(x.hazard))return;
   st.extra=null;
   const q=hallTacticState(run);q.last='sweep';q.used.add('sweep');
   st.casts.push('sweep');st.castLog.push({kind:'sweep',phase:2,at:run.roomTimer,chain:true});
   s.ar97ChainSweep=true;s.walking=false;s.walkDistance=0;
   hallStartDodge(run,e);room12Cast(run,e,s,'sweep');s.castClock=1;
   return;
  }
  if(x.kind==='sealTrial'){
   if(dist(run.hero,x)<=48)x.charge+=dt;
   if(x.charge+1e-9>=2.25||x.elapsed>=7){
    if(x.charge+1e-9>=2.25)st.gateExposedUntil=run.playtime+10;
    // This custom pattern has no native recovery animation.
    st.extra=null;s.kind=null;s.phase='wait';s.left=.85;return;
   }
   return;
  }
  if(x.kind==='chase'){
   while(x.count<CHASE.count&&x.elapsed+1e-8>=x.count*CHASE.gap){
    const aim=hallCounterAim(run,x);x.lastAim=aim;
    run.hazards.push({type:'circle',pattern:'ar90Chase',unitId:e.id,x:aim.x,y:aim.y,radius:CHASE.radius,t:CHASE.warn,warn:CHASE.warn,damage:18*BOSS_DAMAGE_MULT*s.ar90Mult*s.ar90AttackScale});
    x.count++;
   }
   if(x.elapsed<(CHASE.count-1)*CHASE.gap+CHASE.warn+CHASE.recover)return;
  }else if(x.kind==='pull'){
   if(!(st.shield>0)&&!x.used&&x.elapsed>=PULL.warn){
    x.used=true;
    if(dist(x,run.hero)<=PULL.radius+11){
     const a=Math.atan2(x.y-run.hero.y,x.x-run.hero.x);
     for(let i=0;i<PULL.steps;i++){
      const q={x:run.hero.x+Math.cos(a)*7,y:run.hero.y+Math.sin(a)*7};
      if(dist(q,e)<=e.radius+16||pointBlocked(run,q,16)||lineBlocked(run,run.hero,q,16))break;
      Object.assign(run.hero,q);
     }
    }
   }
   if(!(st.shield>0)&&x.elapsed<PULL.warn+PULL.recover)return;
  }else{
   if(!x.used&&x.elapsed>=1.2){x.used=true;addNest(run,x.x,x.y,true);}
   if(x.elapsed<1.95)return;
  }
  st.extra=null;s.phase='wait';s.kind=null;s.left=waitForNext(run,s);return;
 }
 s.walking=s.phase==='wait'&&s.walking;
 if(st.pulse){
  const p=st.pulse;const before=p.elapsed;p.elapsed+=dt;
  if(p.elapsed>=PULSE.warn&&before<PULSE.warn)p.hit=false;
  if(p.elapsed>=PULSE.warn&&p.elapsed<PULSE.warn+PULSE.travel){
   const f=t=>clamp((t-PULSE.warn)/PULSE.travel,0,1);
   const rr=t=>PULSE.min+(PULSE.max-PULSE.min)*f(t);
   const d=dist(p,run.hero);
   if(!p.hit&&d>=rr(before)-PULSE.width&&d<=rr(p.elapsed)+PULSE.width){
    p.hit=true;const landed=hurtHero(run,room12ScaledDamage(s,PULSE.damage)*bossRageDamage(s),'ar90Shockwave');
    if(!p.push&&landed&&run.hero.hp>0&&!HALL_PUSH_PREVIOUS&&HALL_EAGLE_RAGE.applies(run,e))hallShockwavePush(run,p,e);
    if(p.push){const angle=Math.atan2(run.hero.y-p.y,run.hero.x-p.x);for(let i=0;i<6;i++){const q={x:clamp(run.hero.x+Math.cos(angle)*7,160,800),y:clamp(run.hero.y+Math.sin(angle)*7,160,800)};if(!pointBlocked(run,q,16))Object.assign(run.hero,q);}}
   }
  }
  if(!p.push&&before<PULSE.warn&&p.elapsed>=PULSE.warn)hallEndDodge(run);
  if(p.elapsed>=PULSE.warn+PULSE.travel+PULSE.recover){
   st.pulse=null;s.kind=null;s.phase='wait';s.left=waitForNext(run,s);
  }
  return;
 }
 if(s.phase==='ar97-chain-open'){
  s.left-=dt;
  if(s.left<=1e-8){s.ar97ChainSweep=false;s.ar97LandingCounter=false;s.kind=null;s.phase='wait';s.left=waitForNext(run,s);}
  return;
 }
 if(!['wait','recover'].includes(s.phase)){
  // Preserve old warning and erupt spacing even at 50%; only inter-pattern gaps shorten.
  const before=s.phase,result=nativeBoss(run,e,(s.rageAt!=null&&s.phase!=='warn'&&s.phase!=='dash')?dt/ROOM12_RAGE_MULTIPLIER:dt);
  if(before==='warn'&&s.phase!=='warn')hallEndDodge(run);
  return result;
 }
 // Feed unscaled time to native movement while neutralizing its rage clock for pauses.
 const physical=(s.rageAt!=null?ROOM12_RAGE_MULTIPLIER:1);
 if(s.phase==='recover'){
  if(s.left>dt+1e-8)return nativeBoss(run,e,dt/physical);
  if(s.ar97ChainSweep){s.left=s.ar97LandingCounter?Math.max(0,HALL_DIVE.land-ROOM12_TIMING.sweep.recover):HALL_CHAIN_OPEN;s.kind=null;s.phase='ar97-chain-open';return;}
  s.phase='wait';s.left=waitForNext(run,s);return;
 }
 if(s.left>dt+1e-8){
  if(AR97_NEST_QUEEN.applies(run,e)){
   const x=e.x,y=e.y,result=nativeBoss(run,e,dt/physical);
   AR97_NEST_QUEEN.trackWalk(run,e,e.x-x,e.y-y,s.walking);
   return result;
  }
  if(!HALL_WALK48||run.ar90.k!=='hall')return nativeBoss(run,e,dt/physical);
  const x=e.x,y=e.y,result=nativeBoss(run,e,dt/physical);
  HALL_HARPY_MOTION.recordWalk(run,e,s.walking?e.x-x:0,s.walking?e.y-y:0);
  return result;
 }
 s.walking=false;s.walkDistance=0;
 const {kind,counter,chain,dive}=hallUsesTactics(run)?hallChooseAttack(run,e,s,patternOrder(run,s)):{kind:pendingKind(run,s)};
 st.casts.push(kind);st.castLog.push({kind,phase:s.rageAt==null?1:2,at:run.roomTimer,wait:waitForNext(run,s)});
 // Summons don't begin or complete strikes during a boss telegraph/attack.
 for(const add of run.enemies)if(add.type===ROOM12_ADD)add.windup=0;
 if(kind==='harpyDive'&&dive){
  st.dive={...dive,stage:'warn',age:0,lift:0,hit:false};
  Object.assign(s,{angle:dive.angle,kind:'dash',phase:'warn',left:HALL_DIVE.warn,walking:false,g37Id:null});
  hallStartDodge(run,e);logRun(run,'급강하 예고');return;
 }
 if(kind==='returnFeather'){
  const block=(x,y)=>pointBlocked(run,{x,y},15);
  const feathers=HALL_FEATHERS.start(e,run.hero,block,room12ScaledDamage(s,ROOM12_TIMING.dash.damage));
  if(!feathers.lanes.length){s.kind=null;s.phase='wait';s.left=waitForNext(run,s);return;}
  hallStartDodge(run,e);st.feathers=feathers;s.kind=null;s.phase='ar90-feathers';return;
 }
 if(kind==='sealTrial'){
  const spot=[{x:480,y:520},{x:380,y:500},{x:575,y:500}].find(p=>!pointBlocked(run,p,24)&&dist(p,e)>90&&dist(p,run.hero)<230);
  if(!spot){s.left=1;return;}
  st.extra={...spot,kind,elapsed:0,charge:0};s.kind=null;s.phase='ar90-extra';return;
 }
 if(['chase','pull','raiseNest'].includes(kind)){
  const x={kind,elapsed:0,count:0,used:false,x:e.x,y:e.y};
  if(counter){x.counter=counter;hallTacticState(run).recent=[];}
  if(chain){x.chain=chain;hallTacticState(run).chainReady=run.playtime+HALL_CHAIN_REUSE;}
  if(kind==='pull'&&st.shield>0){s.left=waitForNext(run,s);return;}
  if(kind==='raiseNest'){
   const spot=[{x:350,y:420},{x:608,y:450},{x:480,y:590}].find(p=>dist(p,run.hero)>84&&dist(p,e)>90&&!pointBlocked(run,p,30));
   if(!spot){s.left=waitForNext(run,s);return;} Object.assign(x,spot);
  }
  st.extraLog.push({kind,at:run.roomTimer,shield:st.shield||0});
  st.extra=x;s.kind=null;s.phase='ar90-extra';return;
 }
 if(kind==='shockwave'||kind==='push'){
  const p=e; // AR-97: push always originates at the boss (was the charge spot at tier>=5)
  if(kind==='shockwave')hallStartDodge(run,e);
  st.pulse={elapsed:0,x:p.x,y:p.y,hit:false,push:kind==='push'};
  s.kind=null;s.phase='ar90-pulse';return;
 }
 if(['sweep','eruption','dash'].includes(kind))hallStartDodge(run,e);
 room12Cast(run,e,s,kind);s.castClock=1;
 if(kind==='eruption'&&st.k==='hall'&&st.tier>=3){
  s.left=st.tier>=8?1.1:1.3;
  if(st.tier>=5){
   st.eruptionCycle=(st.eruptionCycle||0)+1;
   const dest={x:clamp(run.hero.x+(Math.floor((st.eruptionCycle-1)/2)%2===0?148:-148),86,874),y:run.hero.y};
   if(!pointBlocked(run,dest,18)&&!lineBlocked(run,run.hero,dest,18)){
    s.points=s.points.filter((p,i)=>i===0||dist(p,movePoint(run.hero,dest,90))>87&&dist(p,dest)>91);
    st.safeHint={...dest,left:s.left};
   }
  }
 }
};
updateHazards=function(run,dt){
 const harpy=run.ar90?.k==='hall'&&run.ar90.stage===3;
 if(!harpy)return nativeUpdateHazards(run,dt);
 const candidates=run.hazards.filter(h=>h.pattern==='ar90Chase'&&h.t<=dt);
 const factor=bossRageDamage(run.room12);
 const base=factor===1?[]:candidates.map(h=>[h,h.damage]);
 let result;
 try{
  // Read the live rage at impact so a previously placed circle also gets exactly one bonus.
  for(const [h,damage] of base)h.damage=damage*factor;
  const fxBefore=run.effects.length;
  result=nativeUpdateHazards(run,dt);
  // The harpy chase circle has its own white-feather landing; drop the stock burst the engine adds for the same strike.
  if(HALL_PREVIEW_ART==='harpy'&&!HALL_RAIN_PREVIOUS&&HALL_FEATHER_RAIN.isHarpy(run)&&HALL_FEATHER_RAIN.modern()&&run.effects.length>fxBefore)
   run.effects=run.effects.slice(0,fxBefore).concat(run.effects.slice(fxBefore).filter(f=>!(f.type==='burst'&&candidates.some(h=>!run.hazards.includes(h)&&f.x===h.x&&f.y===h.y))));
 }finally{
  for(const [h,damage] of base)h.damage=damage;
 }
 if(HALL_PREVIEW_ART!=='harpy'||HALL_RAIN_PREVIOUS||!HALL_FEATHER_RAIN.isHarpy(run))return result;
 const recent=(hallRainHits.get(run)??[]).filter(h=>run.playtime-h.at<HALL_FEATHER_RAIN.landLife);
 for(const h of candidates){
  if(!run.hazards.includes(h)&&(!h.unitId||run.enemies.some(e=>e.id===h.unitId&&!e.dead)))
   recent.push({x:h.x,y:h.y,r:h.radius,at:run.playtime,ripple:true});
 }
 hallRainHits.set(run,recent);
 return result;
};
drawRoom12Warnings=function(ctx,run){
 const st=run.ar90;
 if(st?.dive)hallDrawDive(ctx,st.dive,run);else nativeWarnings(ctx,run);
 const kick=st?.pulse?.hallKick;
 if(kick&&!run.settings?.lowFx&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)){
  const age=st.pulse.elapsed-kick.elapsed;
  if(age>=0&&age<.16){
   ctx.save();ctx.translate(kick.x1,kick.y1);ctx.rotate(kick.angle);
   const d=Math.min(56,Math.hypot(kick.x1-kick.x0,kick.y1-kick.y0));
   ctx.globalAlpha=.66*(1-age/.16);ctx.fillStyle='#edf6ff';
   for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(-d-9,side*8);ctx.lineTo(-6,side*11);ctx.lineTo(3,side*8);ctx.closePath();ctx.fill();
   }
   ctx.restore();
  }
 }
 if(HALL_FEATHER_RAIN.isHarpy(run)){
  const attack=run.room12;
  if(HALL_FEATHER_RAIN.modern()){
   // Warnings are border-only; feathers land only on the strike tick (bursts / recorded chase hits), then clear within landLife.
   const zones=[],pending=[];
   if(attack?.kind==='eruption'&&['warn','erupt'].includes(attack.phase))
    for(let i=attack.phase==='warn'?0:attack.index||0;i<(attack.points??[]).length;i++){
     const p=attack.points[i];pending.push({x:p.x,y:p.y,r:ROOM12_LIMIT.eruption});
    }
   for(const h of run.hazards??[])if(h.t>0&&h.pattern==='ar90Chase')pending.push({x:h.x,y:h.y,r:h.radius});
   for(const p of attack?.bursts??[])if(run.playtime-p.at<HALL_FEATHER_RAIN.landLife)
    zones.push({...p,r:ROOM12_LIMIT.eruption});
   for(const p of hallRainHits.get(run)??[])zones.push({...p});
   const active=run.scene==='COMBAT'&&run.enemies.some(e=>e.type===ROOM12_BOSS&&!e.dead);
   if(!active||!zones.length)ar98ClearHarpyFx(run,active?'zones-ended':'exit-or-death');
   if(active)HALL_FEATHER_RAIN.rain(ctx,run,zones,pending);
   ctx.save();ctx.globalAlpha=1;ctx.strokeStyle='#ff7085';ctx.lineWidth=2;ctx.setLineDash([]);
   for(const z of pending){ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.stroke();}ctx.restore();
  }else if(HALL_RAIN_PREVIOUS){
  if(attack?.kind==='eruption'&&['warn','erupt'].includes(attack.phase))
   for(const p of (attack.points??[]).slice(attack.phase==='erupt'?(attack.index||0):0))
    HALL_FEATHER_RAIN.paint(ctx,run,{x:p.x,y:p.y,r:ROOM12_LIMIT.eruption});
  for(const p of run.hazards??[])
   if(p.t>0&&['ar90Chase','ar90PracticeEruption'].includes(p.pattern))
    HALL_FEATHER_RAIN.paint(ctx,run,{x:p.x,y:p.y,r:p.radius});
  for(const p of st.poolTrail??[])if(p.left>0)HALL_FEATHER_RAIN.paint(ctx,run,{x:p.x,y:p.y,r:p.radius});
  }else{
   const windup=attack?.kind==='eruption'&&attack.phase==='warn';
   const pending=(run.hazards??[]).filter(h=>h.pattern==='ar90Chase'&&h.t>0).map(h=>({x:h.x,y:h.y,r:h.radius}));
   if(attack?.kind==='eruption'&&['warn','erupt'].includes(attack.phase))
    for(const p of (attack.points??[]).slice(windup?0:attack.index||0))pending.push({...p,r:ROOM12_LIMIT.eruption});
   if(!windup)for(const p of attack?.bursts??[])
    HALL_FEATHER_RAIN.impact(ctx,run,{...p,r:ROOM12_LIMIT.eruption,pending});
   for(const p of hallRainHits.get(run)??[])HALL_FEATHER_RAIN.impact(ctx,run,{...p,pending});
  }
 }
 if(HALL_FEATHER_RAIN.isHarpy(run)&&HALL_FEATHER_RAIN.modern()&&run.room12?.kind==='sweep'&&run.room12.phase==='warn'){
  const e=run.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead),s=run.room12;
  if(e){ctx.save();ctx.globalAlpha=1;ctx.strokeStyle='#ff7085';ctx.lineWidth=2;ctx.setLineDash([]);
   ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,ROOM12_LIMIT.sweep,s.angle-ROOM12_SWEEP_HALF_ANGLE,s.angle+ROOM12_SWEEP_HALF_ANGLE);ctx.closePath();ctx.stroke();ctx.restore();}
 }
 if(st?.feathers)HALL_FEATHERS.draw(ctx,st.feathers,run.settings?.lowFx);if(st?.safeHint?.left>0){const h=st.safeHint;ctx.save();ctx.strokeStyle='#86e9cc';ctx.lineWidth=3;ctx.setLineDash([8,4]);ctx.beginPath();ctx.arc(h.x,h.y,30,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(st?.k==='altar'&&st.mode==='dungeon'&&st.zone&&!st.dualZones){const z=st.zone;ctx.save();ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.strokeText('충전 '+Math.floor(st.charge||0)+'%',z.x,z.y+z.r+20);ctx.fillText('충전 '+Math.floor(st.charge||0)+'%',z.x,z.y+z.r+20);ctx.restore();}
 if(st?.poolTrail?.length){ctx.save();ctx.fillStyle='rgba(255,70,100,.23)';ctx.strokeStyle='#ff7385';for(const h of st.poolTrail){ctx.beginPath();ctx.arc(h.x,h.y,h.radius,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
 if((st?.dualZones||st?.extra?.kind==='sealTrial')){
  const zones=st.dualZones||[{...st.extra,r:48,charge:st.extra.charge/2.25*100}];
  for(const z of zones){ctx.save();ctx.strokeStyle='#77e9df';ctx.lineWidth=4;ctx.beginPath();ctx.arc(z.x,z.y,z.r,0,Math.PI*2);ctx.stroke();ctx.font='16px sans-serif';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.strokeText('충전 '+Math.floor(z.charge)+'%',z.x,z.y+z.r+20);ctx.fillText('충전 '+Math.floor(z.charge)+'%',z.x,z.y+z.r+20);ctx.restore();}
 }
 const extra=st?.extra?.kind==='sealTrial'?null:st?.extra;
 if(extra){
  const rings=extra.kind==='chase'?run.hazards.filter(h=>h.pattern==='ar90Chase'):extra.used?[]:[{...extra,radius:extra.kind==='pull'?PULL.radius:26}];
  const label={chase:'추적 장판',pull:'끌어당기기',raiseNest:'둥지 생성'}[extra.kind];
  for(const q of rings){
   ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,q.radius,0,Math.PI*2);ctx.strokeStyle='#f7b259';ctx.lineWidth=3;ctx.setLineDash([8,5]);ctx.stroke();ctx.fillStyle='#fff';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(label,q.x,q.y-q.radius-6);ctx.restore();
  }
 }
 const p=st?.pulse;if(!p)return;
 if(p.elapsed>=PULSE.warn+PULSE.travel){
  // Only the visible feathers linger a fraction after the real shockwave has ended.
  if(HALL_WEATHER48&&p.elapsed<PULSE.warn+PULSE.travel+.10)
   HALL_FEATHER_RAIN.orbit(ctx,run,p,PULSE.warn,PULSE.travel,PULSE.max);
  return;
 }
 const warn=p.elapsed<PULSE.warn;
 if(!warn&&typeof AR98_RIFT_FX!=='undefined'&&AR98_RIFT_FX.scope(run))return;
 const f=warn?0:clamp((p.elapsed-PULSE.warn)/PULSE.travel,0,1);
 const radius=PULSE.min+(PULSE.max-PULSE.min)*f;
 const orbital=HALL_ORBIT_FX&&HALL_STEEL_FX&&HALL_FEATHER_RAIN.isHarpy(run)&&!p.push;
 if(!warn&&orbital){
  // The faint ground edge still tracks the real hit radius, independent of the sphere above it.
  // The airborne sphere stays decorative; on the floor the real damage band (radius +/- PULSE.width) keeps both edges until the last live tick.
  ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,radius+PULSE.width,0,Math.PI*2);ctx.arc(p.x,p.y,Math.max(0,radius-PULSE.width),0,Math.PI*2,true);
  ctx.globalAlpha=.16;ctx.fillStyle='#d8eaff';ctx.fill('evenodd');
  ctx.globalAlpha=.9;ctx.lineWidth=2;ctx.strokeStyle='#f2f8ff';ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(p.x,p.y,radius+PULSE.width,0,Math.PI*2);ctx.stroke();
  if(radius>PULSE.width){ctx.globalAlpha=.7;ctx.beginPath();ctx.arc(p.x,p.y,radius-PULSE.width,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
  HALL_FEATHER_RAIN.orbit(ctx,run,p,PULSE.warn,PULSE.travel,PULSE.max);
  return;
 }
 if(!warn&&HALL_FEATHER_RAIN.spiral(ctx,run,p,f,radius,PULSE.width))return;
 ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,warn?PULSE.max+PULSE.width:radius,0,Math.PI*2);
 ctx.strokeStyle=warn?'#f7b259':'#ffe3a1';ctx.lineWidth=warn?3:14;ctx.setLineDash(warn?[9,6]:[]);
 if(warn){ctx.fillStyle='#ba65212a';ctx.fill();}
 ctx.stroke();if(p.push&&warn){
  // The altar shows this word once, in the top notice (same slot as 충격파); the other bosses keep the floor label.
  if(run.ar90?.k!=='altar'){ctx.fillStyle='#fff';ctx.font='18px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.strokeText('밀쳐내기',p.x-42,p.y+PULSE.max+PULSE.width+24);ctx.fillText('밀쳐내기',p.x-42,p.y+PULSE.max+PULSE.width+24);}
  const a=Math.atan2(run.hero.y-p.y,run.hero.x-p.x),u=Math.cos(a),v=Math.sin(a),x=p.x+u*136,y=p.y+v*136;
  ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x-u*18,y-v*18);ctx.lineTo(x,y);
  ctx.lineTo(x-u*10-v*6,y-v*10+u*6);ctx.moveTo(x,y);ctx.lineTo(x-u*10+v*6,y-v*10-u*6);ctx.stroke();
 }ctx.restore();
 if(warn&&orbital)HALL_FEATHER_RAIN.orbit(ctx,run,p,PULSE.warn,PULSE.travel,PULSE.max);
};
let riftInEnemyAi=false;
const baseEnemyAI=enemyAI;
const usesNests=r=>inSeal(r)&&((r.ar90.k==='nest'&&r.ar90.mode==='dungeon'&&r.ar90.stage>=2)||gateNumber(r.ar90)>=2);
enemyAI=function(run,dt){
 if(!usesNests(run))return baseEnemyAI(run,dt);
 const dummy=run.enemies.filter(e=>e.ar90Nest&&!e.dead);
 for(const e of dummy)e.dead=true;
 riftInEnemyAi=true;
 try{baseEnemyAI(run,dt);}finally{riftInEnemyAi=false;for(const e of dummy)e.dead=false;}
};
const baseTargets=targetEnemies;
targetEnemies=function(run){
 const living=baseTargets(run);
 if(riftInEnemyAi||!usesNests(run))return living;
 const inRange=living.filter(e=>e.ar90Nest&&dist(e,run.hero)<=swordRadius(run)+(e.radius||0));
 if(inRange.length){const locked=inRange.find(e=>e.id===run.ar90.target)||inRange.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];run.ar90.target=locked.id;return [locked];}
 run.ar90.target=null;return living.filter(e=>!e.ar90Nest||dist(e,run.hero)<=260);
};
function altarTick(run,dt){
 const s=run.ar90,n=s.stage===1||s.stage===3?1:s.tier>=4?3:2;
 if(s.shield>0){s.shield=Math.max(0,s.shield-dt);return;}
 if(s.stage<3&&s.doneZones>=n)return;
 if(s.tier===10&&s.stage>=2){
  s.dualZones??=[{x:440,y:520,r:36,charge:0,age:0},{x:535,y:520,r:36,charge:0,age:0}];
  for(const z of s.dualZones){
   if(dist(z,run.hero)<=z.r){z.age=0;z.charge=Math.min(100,z.charge+25*dt);}
   else {z.age+=dt;if(z.age>5)z.charge=Math.max(0,z.charge-20*dt);}
  }
  s.zone=s.dualZones.reduce((a,b)=>a.charge<=b.charge?a:b);
  s.charge=s.zone.charge;
  if(s.dualZones.every(z=>z.charge>=100)){s.dualZones=null;s.zone=null;s.charge=100;s.doneZones=n;if(s.stage===3)s.shield=10;}
  return;
 }
 if(!s.zone){
  const points=[{x:480,y:520},{x:580,y:500},{x:370,y:520}],p=points[s.doneZones%points.length];
  s.zone={...p,r:s.tier>=8?36:45};s.charge=0;s.zoneMoveAt=run.roomTimer+8;
 }
 if(s.tier===9&&run.roomTimer>=s.zoneMoveAt){
  const next=s.zone.x<490?{x:555,y:520}:{x:425,y:520};
  if(!pointBlocked(run,next,32))Object.assign(s.zone,next);
  s.zoneMoveAt=run.roomTimer+8;
 }
 const on=dist(s.zone,run.hero)<=s.zone.r;
 if(s.tier>=6&&on){for(const e of run.enemies.filter(e=>!e.dead&&e.type==='BAT_R2'))if(dist(e,s.zone)>60){const q=movePoint(e,s.zone,18*dt);if(!pointBlocked(run,q,e.radius))Object.assign(e,q);}}
 if(on&&s.stage===2&&s.zoneWave!==s.doneZones){
   s.zoneWave=s.doneZones;
   for(const dx of [-100,100]){const e=spawnEnemy(run,'BAT_R2');if(e){const q={x:clamp(s.zone.x+dx,100,860),y:clamp(s.zone.y-85,100,860)};if(!pointBlocked(run,q,e.radius)){e.x=q.x;e.y=q.y;}}}
 }
 s.charge=clamp(s.charge+(on?100/(s.tier===1?4:5):s.tier>=3?-10:0)*dt,0,100);
 if(s.charge>=100){s.doneZones++;s.charge=100;s.zone=null;if(s.stage===3)s.shield=10;else if(s.stage===1){run.pendingSpawns=[];run.waveSpawnFlags.fill(true);}}
}
function addNest(run,x,y,boss=false){
 const s=run.ar90,t=run.roomTimer,e=spawnEnemy(run,'SKELETON_R2',{room12Position:{x,y}});
 if(!e)return;
 const hp=(s.tier>=2?120:95)*NEST_HP_MULT;
 Object.assign(e,{x,y,hp,maxHp:hp,ar90Nest:true});
 s.nestWaves??=[];
 if(typeof AR98_RIFT_FX!=='undefined')AR98_RIFT_FX.nest(run,e,boss);
 s.nestWaves.push({e,boss,left:4,next:t+(s.tier>=3?2.5:4)+(s.tier>=6&&!boss&&s.tier<10?s.nestWaves.length*.45:0)});
 return e;
}
function nestTick(run){
 const s=run.ar90,t=run.roomTimer;
 if(!s.nestWaves){
  s.nestWaves=[];
  for(const [x,y] of (s.tier>=6?[[345,395],[610,395],[480,340]]:[[350,470],[600,470],...(s.tier>=4?[[480,360]]:[])])){
   addNest(run,x,y);
  }
 }
 if(s.tier>=9){
  const live=s.nestWaves.filter(w=>!w.e.dead);
  if(s.nestAlive!=null&&live.length<s.nestAlive)for(const w of live)w.next=Math.min(w.next,t+1.4);
  s.nestAlive=live.length;
 }
 for(const w of s.nestWaves){
  if(w.e.dead||w.left<1||w.next>t||run.enemies.filter(e=>e.ar90Summon&&!e.dead).length>=(s.tier>=8?10:8))continue;
  if(w.boss&&(s.extra||run.room12?.phase!=='wait'))continue;
  const e=spawnEnemy(run,'BAT_R2',w.boss?{room12Position:{x:w.e.x+36,y:w.e.y+20}}:{x:w.e.x+36,y:w.e.y+20});if(e){e.ar90Summon=true;if(typeof AR98_RIFT_FX!=='undefined')AR98_RIFT_FX.summon(run,e);}
  if(e&&s.tier>=5&&w.left===3)e.ar90Split=true;w.left--;w.next=t+(s.tier>=9&&s.nestWaves.some(a=>a.e.dead)?3.1:4);
 }
}
tick=function(run,dt=CONFIG.tick){
 if(inSeal(run)&&readyForCombat(run)){
  const st=run.ar90;
  if(st.safeHint)st.safeHint.left-=dt;
  if(st.k==='hall'&&st.mode==='dungeon'&&st.tier>=9){
   st.poolTrail??=[];
   if(st.stage===2){
    for(const h of run.hazards)if(h.pattern==='ar90PracticeEruption'&&h.t<=dt&&!h.trailTaken){
     h.trailTaken=true;
     st.poolTrail.push({x:h.x,y:h.y,radius:Math.min(h.radius,50),left:.75,wait:.14});
    }
   }
   for(const h of st.poolTrail){
    h.left-=dt;h.wait-=dt;
    if(h.wait<=0&&h.left>0&&dist(h,run.hero)<=h.radius)hurtHero(run,9*tierMult(run),'ar90LingeringPool');
   }
   st.poolTrail=st.poolTrail.filter(h=>h.left>0);
  }
  if(st.k==='altar'&&st.mode==='dungeon')altarTick(run,dt);
  if(usesNests(run)&&(st.stage===2||st.nestWaves))nestTick(run);
  if(st.k==='hall'&&st.stage===1&&st.blastQueue.length&&!run.hazards.some(h=>h.pattern==='ar90Blast')){
   const p=st.blastQueue.shift();run.hazards.push({type:'circle',pattern:'ar90Blast',x:p.x,y:p.y,radius:69,t:1.1,warn:1.1,damage:15*tierMult(run)*MOB_DAMAGE_MULT});
  }
  if(st.k==='hall'&&st.stage===2&&st.tier===10&&st.followHazard&&run.roomTimer>=st.followHazard.at){
   const side=run.hero.y<490?105:-105;
   run.hazards.push({type:'circle',pattern:'ar90PracticeEruption',x:run.hero.x,y:run.hero.y+side,radius:66,t:1.1,warn:1.1,damage:12*tierMult(run)});
   st.followHazard=null;
  }
  if(st.k==='hall'&&st.stage===2&&run.roomTimer>=st.nextHazard){
   st.drillCount++;st.nextHazard+=7;if(st.tier===10)st.followHazard={at:run.roomTimer+2.35};st.notice='장판 예고 · 안전한 곳으로 이동';
   const warn=st.tier>=8?1.1:st.tier>=3?1.3:1.5;
   const dir=run.hero.x<=480?-1:1;
   for(const [dx,dy] of st.tier>=2?[[0,0],[42*dir,run.hero.y<480?-84:84]]:[[0,0]])
    run.hazards.push({type:'circle',pattern:'ar90PracticeEruption',x:run.hero.x+dx,y:run.hero.y+dy,radius:66,t:warn,warn,damage:12*tierMult(run)});
  }
 }
 nativeTick(run,dt);
 AR97_BOSS_PACK.observe(run);
};

openDialog=function(which){
 nativeDialog(which);
 if(!inSeal(RUN))return;
 if(which==='quit'){const b=$('dlgConfirmQuit');if(b)b.onclick=()=>{const r=RUN;r.manualPaused=false;r.awaitingResume=false;r.backgroundPaused=false;finish(r,false,'사용자 포기');closeDialog();renderScene(true);};}
 if(which==='pause'||which==='resume'){
  const exit=$('dlgLobbyPause');
  if(exit){exit.textContent='균열 로비로';exit.onclick=()=>openDialog('quit');}
 }
};
const nativeCollection=openCollection;
openCollection=function(...args){
 refreshOwned();AR93Inventory.before();nativeCollection(...args);
 const returnTo=$('ar96Inventory'),close=$('collectionClose');
 if(returnTo&&close){close.textContent='균열 봉쇄로';close.onclick=()=>{closeDialog();returnTo.focus({preventScroll:true});};}
 if(collectionDemo.tab!=='convert')return;
 let state=null;try{state=DB.read();}catch{}
 AR93Inventory.render({state,G,names,available,
  go:async(f,t)=>{
   const s=DB.read();if(!G.unlocked(s,f,t,available()))return;
   closeDialog();await enterChamber(f,t);
  },
  upgrade:async(f,g,l)=>{const result=await DB.tx({type:'upgrade',f,g,from:l});window.AR100_AUDIO?.cue(result.reason?'failure':'upgrade');return error(result);}
 });
};
const nativeChapterSelect91=ar87ChapterSelectView;
ar87ChapterSelectView=function(...args){
 refreshOwned();nativeChapterSelect91(...args);
 const equipped=PROFILE_META.collection.equipped;
 if(!equipped||!$('start'))return;
 try{
  const [f,g]=equipped.split(':').map(Number),l=DB.read().levels[f]?.[g]||0;
  if(l>0){const p=document.createElement('p');p.className='ar90-note';p.textContent='이번 새 원정: '+familyNames[f]+' · '+G.GRADES[g]+' 공격 +'+l*5+'%';$('start').before(p);}
 }catch{}
};
// AR-97-8: only the standalone QA surface can enter a selected rift room.
if(new URLSearchParams(location.search).get('ar978rift')==='1'){
 const q=new URLSearchParams(location.search);
 const [theme,step]=(q.get('ar978riftqa')||'').split(':');
 const stage=Number(step);
 if(['hall','nest','altar'].includes(theme)&&[1,2].includes(stage)){
  const trigger=document.createElement('button');trigger.hidden=true;document.body.append(trigger);
  const begin=()=>AR60Assets.enter(trigger,rooms[stage-1],null,()=>{
   if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
   screenRun={id:'ar978-rift-art-only',k:theme,mode:'dungeon',tier:1,f:G.familyOf(theme),gate:0,visualPreview:true,unifiedReview:true};
   installStage(stage,true);
   const run=RUN, seen=new Map(),errors=[];
   run.weapons={sword:false,lightning:false,flame:false};
   run.combatXp=-1000;
   window.ar978Record=(r)=>{if(Number.isFinite(r.x+r.y))seen.set(r.species,(seen.get(r.species)||0)+1);};
   window.addEventListener('error',e=>errors.push(e.message||e.target?.src),true);
   let placed=false;
   function inspect(){
    if(RUN!==run||run.scene!=='COMBAT')return;
    if(!placed&&run.playtime>.25&&run.enemies.length){
     placed=true;run.hero.x=480;run.hero.y=510;
     run.enemies.forEach((e,i)=>{e.x=480+[-34,37,0,-12,19,-8][i%6];e.y=510+[-7,-9,35,-38,34,-14][i%6];});
    }
    const alive=run.enemies.filter(e=>e.hp>0&&!e.dead), warnings=alive.filter(e=>e.windup>0);
    if(placed&&run.playtime>=.75&&(warnings.length>=2||run.playtime>=2.5)){
     run.manualPaused=true;
     window.parent.postMessage({type:'ar978-rift',result:{theme,stage,alive:alive.map(e=>e.type),warnings:warnings.map(e=>e.type),seen:Object.fromEntries(seen),errors}},location.origin);return;
    }
    requestAnimationFrame(inspect);
   }
   requestAnimationFrame(inspect);
  });
  if(document.readyState==='complete')setTimeout(begin,0);else window.addEventListener('load',begin,{once:true});
 }
}

// Visual lifecycle only: the engine retains exclusive ownership of hazards and damage.
const ar98HarpyTick=tick;
let ar98LastFxRun=null;
tick=function(run,dt=CONFIG.tick){
 if(ar98LastFxRun&&ar98LastFxRun!==run)ar98ClearHarpyFx(ar98LastFxRun,'restart-or-reentry');
 ar98LastFxRun=run;
 const result=ar98HarpyTick(run,dt);
 if(HALL_FEATHER_RAIN.modern()&&run.ar90?.k==='hall'){
  const alive=run.scene==='COMBAT'&&run.enemies.some(e=>e.type===ROOM12_BOSS&&!e.dead);
  if(!alive)ar98ClearHarpyFx(run,'exit-result-or-death');
  else{
   const recent=(hallRainHits.get(run)??[]).filter(h=>run.playtime-h.at<HALL_FEATHER_RAIN.landLife);
   hallRainHits.set(run,recent);
   if(!recent.length&&!run.hazards.some(h=>h.pattern==='ar90Chase'&&h.t>0)&&
      !(run.room12?.kind==='eruption'&&['warn','erupt'].includes(run.room12.phase))&&
      !(run.room12?.bursts??[]).some(b=>run.playtime-b.at<HALL_FEATHER_RAIN.landLife))
    ar98ClearHarpyFx(run,'zone-ended-or-resumed');
  }
 }
 return result;
};

// Query-only entry reuses the existing nonpersistent review paths.
window.ar98OpenScene=function(scene){
 if(!AR98_DEBUG.enabled)return false;
 const c=/^campaign-(3|6|9|10|12|15|18)$/.exec(scene),r=/^rift-(hall|nest|altar|gate)-(1|5|10)$/.exec(scene);
 const t=/^tower-(3|6|9|12)$/.exec(scene);
 if(t){
  if(!AR97_TOWER_REVIEW.enabled)return false;
  if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};
  const floor=Number(t[1])/3*5,seed=1797487213+floor,b=createRun(seed);
  startExpedition(b,0);b.ar97BossReview='tower-'+t[1];
  b.settings={...RUN.settings,sound:false};
  ar87EnterTowerFloor(b,AR87TowerFloor.floorPlan(floor,seed,ar87TowerCatalog));
  RUN=b;accumulator=0;lastFrame=0;endSceneTransition=null;renderScene(true);return true;
 }
 if(c){if(!campaignBefore)campaignBefore={run:RUN,saved:SAVED_RUN};launchCampaignBoss(Number(c[1])-1);return true;}
 if(r){
  riftReviewLaunch(r[1],Number(r[2]),true);
  // Native gate encounters use ar90.gate; only the address preview also
  // exposes that chosen level as tier for inspection.
  if(r[1]==='gate')RUN.ar90.tier=RUN.ar90.gate;
  return true;
 }
 return false;
};
// AR-97 B: groggy drops the boss's own in-progress rift attack (shockwave, dive, returning feathers,
// chase/pull/nest steps) so it neither lands during groggy nor resumes afterwards. sealTrial is a
// player objective, not an attack, and is kept. Already placed nests and fired projectiles are untouched.
window.AR98_RIFT_GROGGY_CANCEL=function(run,e){
 const st=run?.ar90,s=run?.room12;
 if(!st||st.stage!==3||!s||e?.type!==ROOM12_BOSS)return false;
 const extra=st.extra&&st.extra.kind!=='sealTrial';
 if(!st.dive&&!st.feathers&&!st.pulse&&!extra)return false;
 st.dive=null;st.feathers=null;st.pulse=null;if(extra)st.extra=null;
 hallEndDodge(run);
 s.kind=null;s.phase='wait';s.left=waitForNext(run,s);s.walking=false;s.ar97ChainSweep=false;s.ar97LandingCounter=false;
 return true;
};
window.AR98_RIFT_NATIVE=Object.freeze({pulse:Object.freeze({...PULSE}),pull:Object.freeze({...PULL}),deck:run=>patternOrder(run,run.room12||{}).slice()});
void initialize();
})();

// In the private Rift, show the one shared rage state, not the 50% phase change.
const harpyRageBaseStatus=s37Rage;
s37Rage=function(run,e){
 if(AR97_BOSS_RAGE.applies(run,e))return AR97_BOSS_RAGE.age(run,e)>=0?'발동':0;
 return harpyRageBaseStatus(run,e);
};
