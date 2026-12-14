
/* ROOM09 STAGE5 approved Attack A.  Initial DEV values are NOT final balance approval.
 * Simulation timestamps, collision and cast transaction live here, never in graphics.
 * Existing 1-8 room combat and hazards remain untouched.
 */
const ROOM09_RULES=Object.freeze({warn:1.1,active:.4,slots:5,slotDelta:.06,frameDelta:.06,frames:8,hitFrame:2,bandWidth:64,
 attackADamage:69,attackBDamage:60,attackBWarn:.9,attackBActive:.35,attackCooldown:4.3,linkWidth:48,range:370});
function room09Boss(run){return run.enemies.find(e=>e.type==='MYCO_WEAVER_R9'&&!e.dead&&e.hp>0)}
function room09PointSegmentDistance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,m=dx*dx+dy*dy;
 const t=m?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/m,0,1):0;
 return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));}
function room09SlotSegment(line,slot){const u=slot/5,v=(slot+1)/5;return {x1:line.x1+(line.x2-line.x1)*u,y1:line.y1+(line.y2-line.y1)*u,
 x2:line.x1+(line.x2-line.x1)*v,y2:line.y1+(line.y2-line.y1)*v,width:line.width};}
function room09HeroIntersects(segment,hero){return room09PointSegmentDistance(hero,{x:segment.x1,y:segment.y1},{x:segment.x2,y:segment.y2})<=segment.width/2+15+1e-8;}
function room09State(run){if(!run.room09State)run.room09State={phase:1,seq:0,cast:null,nextAttack:2.2,alternate:0};return run.room09State;}
// ROOM09 Phase2 summons: use existing ROOM07/R08 enemies and sprites only.
// Rewards are tagged per entity. They do not change the original XP of either monster elsewhere.
const ROOM09_MINIONS=Object.freeze({initial:{SPORELING_R7:6,FUNGAL_SENTRY_R8:6},repeat:{SPORELING_R7:3,FUNGAL_SENTRY_R8:3},respawnTicks:60,heroGap:110});
function room09SummonState(run){const s=room09State(run);
 if(!s.summons)s.summons={started:false,wave:0,respawnTick:null};return s.summons;
}
function room09SpawnLocation(run,type,reserved,wave){
 const c=CONFIG.foes[type],hero=run.hero,boss=room09Boss(run);
 // Evenly distributed candidates across 3 safe rings; no new collision geometry.
 // The offsets depend only on the run's seeded RNG and wave count (not display FPS).
 const turn=Math.floor(rand(run)*24);
 for(const radius of [250,325,175,375,285,215])for(let index=0;index<24;index++){
  const a=2*Math.PI*((turn+index)%24)/24 + (wave%7)*.019;
  const point={x:480+Math.cos(a)*radius,y:480+Math.sin(a)*radius};
  if(point.x<64+c.radius||point.x>896-c.radius||point.y<64+c.radius||point.y>896-c.radius)continue;
  if(dist(point,hero)<ROOM09_MINIONS.heroGap+c.radius||pointBlocked(run,point,c.radius))continue;
  if(boss&&dist(point,boss)<boss.radius+c.radius+14)continue;
  if([...run.enemies,...reserved].some(e=>!e.dead&&e.hp>0&&dist(point,e)<
    (type==='FUNGAL_SENTRY_R8'&&e.type==='FUNGAL_SENTRY_R8'?120:c.radius+e.radius+12)))continue;
  return point;
 }
 return null;
}
function room09SpawnWave(run,counts){
 const s=room09SummonState(run),staged=[];
 for(const [type,amount] of Object.entries(counts))for(let i=0;i<amount;i++){
  const point=room09SpawnLocation(run,type,staged,s.wave+1);
  if(!point)return false; // Atomic: a failed placement never spawns a partial wave.
  const c=CONFIG.foes[type];staged.push({type,x:point.x,y:point.y,radius:c.radius,hp:c.hp,dead:false});
 }
 for(const e of staged)spawnEnemy(run,e.type,{room09Minion:true,position:{x:e.x,y:e.y}});
 s.wave++;s.started=true;s.respawnTick=null;
 logRun(run,`9룸 2페이즈 부하 ${staged.length}기 소환 (${s.wave}차)`);
 return true;
}
function room09OnMinionDeath(run,e){
 if(run.room!==8||!e.room09Minion||!room09Boss(run))return;
 const s=room09SummonState(run);
 if(!s.started||s.respawnTick!==null)return;
 if(!run.enemies.some(x=>x.room09Minion&&!x.dead&&x.hp>0)){
  s.respawnTick=Math.round(run.roomTimer/CONFIG.tick)+ROOM09_MINIONS.respawnTicks;
 }
}
function room09UpdateSummons(run){
 if(run.room!==8||run.scene!=='COMBAT'||!room09Boss(run))return;
 const s=room09SummonState(run);
 if(!s.started)return;
 if(run.enemies.some(e=>e.room09Minion&&!e.dead&&e.hp>0)){s.respawnTick=null;return;}
 const tickNumber=Math.round(run.roomTimer/CONFIG.tick);
 if(s.respawnTick===null)s.respawnTick=tickNumber+ROOM09_MINIONS.respawnTicks;
 if(tickNumber>=s.respawnTick)room09SpawnWave(run,ROOM09_MINIONS.repeat);
}
function room09CleanupSummons(run,reason){
 if(run.room!==8)return;
 run.enemies=run.enemies.filter(e=>!e.room09Minion);
 run.projectiles=run.projectiles.filter(p=>!p.room09Minion);
 run.room7Spores=[];
 if(run.room09State?.summons)run.room09State.summons.respawnTick=null;
}

function room09Lines(e,hero,phase){const angle=Math.atan2(hero.y-e.y,hero.x-e.x),offsets=phase===1?[-.36,.36]:[-.58,0,.58];
 return offsets.map(offset=>({x1:e.x,y1:e.y,x2:clamp(e.x+Math.cos(angle+offset)*ROOM09_RULES.range,78,882),
 y2:clamp(e.y+Math.sin(angle+offset)*ROOM09_RULES.range,78,882),width:ROOM09_RULES.bandWidth}));}
function room09StartCast(run,e,type){const s=room09State(run),id=`${run.runId}:room9:${++s.seq}`;
 if(type==='A')s.cast={id,type,phase:s.phase,elapsed:0,lines:room09Lines(e,run.hero,s.phase),processedSlots:[],hitOnce:false};
 else {const h=run.hero,x=clamp(h.x,188,772),y=clamp(h.y,170,785),dx=110;
  s.cast={id,type,phase:s.phase,elapsed:0,lines:[{x1:clamp(x-dx,80,880),y1:y,x2:clamp(x+dx,80,880),y2:y,width:ROOM09_RULES.linkWidth}],processedSlots:[],hitOnce:false};}
 s.cast.g37Id=g37Mark(run,id);return s.cast;
}
function cancelRoom09Cast(run,reason){if(!run.room09State)return;g37End(run,run.room09State.cast?.g37Id);run.room09State.cast=null;run.room09State.cancelReason=reason;}
function room09BossAI(run,e,dt){if(run.room!==8||e.dead||e.hp<=0)return;
 const s=room09State(run),phase=e.hp/e.maxHp<=.5?2:1;
 if(phase!==s.phase){s.phase=phase;cancelRoom09Cast(run,'phase-change');s.nextAttack=.8;logRun(run,'균핵 직조자 2페이즈');
  if(phase===2)room09SpawnWave(run,ROOM09_MINIONS.initial);return;}
 if(phase===2&&!room09SummonState(run).started)room09SpawnWave(run,ROOM09_MINIONS.initial);
 if(s.cast)return;
 s.nextAttack-=dt*(run.mode==='tower'?run.towerPlan.scale.attackSpeed:1);
 if(s.nextAttack<=0){const kind=s.alternate%2===0?'A':'B';room09StartCast(run,e,kind);s.alternate++;s.nextAttack=ROOM09_RULES.attackCooldown;}
}
function updateRoom09Cast(run,dt){if(run.room!==8)return;const s=room09State(run),cast=s.cast,boss=room09Boss(run);
 if(!boss){cancelRoom09Cast(run,'boss-death');return;}
 if(!cast||isRangedParalyzed(run,boss))return;
 const before=cast.elapsed,after=before+dt;cast.elapsed=after;
 if(cast.type==='A'){
  for(let slot=0;slot<5;slot++){
   const hitTime=ROOM09_RULES.warn+(slot+ROOM09_RULES.hitFrame)*ROOM09_RULES.frameDelta;
   if(before<hitTime-1e-9&&after+1e-9>=hitTime&&hitTime<ROOM09_RULES.warn+ROOM09_RULES.active){
    if(cast.processedSlots.includes(slot))continue;
    cast.processedSlots.push(slot);
    if(!cast.hitOnce)for(const line of cast.lines){if(room09HeroIntersects(room09SlotSegment(line,slot),run.hero)){
     if(hurtHero(run,ROOM09_RULES.attackADamage,'room09WeaveA',cast.g37Id)){cast.hitOnce=true;if(run.hero.hp>0)room09ApplyRoot(run,cast.id);}break;
    }}
   }
  }
  // Active damage stops at 1.5s. Last offset slot's 8 frames finish by 1.82s.
  if(after>=ROOM09_RULES.warn+ROOM09_RULES.frameDelta*4+ROOM09_RULES.frames*ROOM09_RULES.frameDelta-1e-8){g37End(run,cast.g37Id);s.cast=null;}
 }else{
  if(after>=ROOM09_RULES.attackBWarn&&!cast.hitOnce&&before<ROOM09_RULES.attackBWarn+ROOM09_RULES.attackBActive){
   if(room09HeroIntersects(cast.lines[0],run.hero)){
    if(hurtHero(run,ROOM09_RULES.attackBDamage,'room09LinkB',cast.g37Id))cast.hitOnce=true;
   }
  }
  if(after>=ROOM09_RULES.attackBWarn+ROOM09_RULES.attackBActive-1e-8){g37End(run,cast.g37Id);s.cast=null;}
 }
}

// ROOM09 REV5: attack-A only, exactly 120 game simulation ticks (=2.0s).
// Cosmetic sprite ages are separate. Neither the FX nor real clock may extend the root.
const ROOM09_ROOT_TICKS=120;
function room09ApplyRoot(run,castId){
 if(run.room!==8||run.scene!=='COMBAT'||run.hero.hp<=0||run.hero.room09RootTicks>0)return false;
 run.hero.room09RootTicks=ROOM09_ROOT_TICKS;
 run.hero.room09RootFx={phase:'start',ageTicks:0};
 run.hero.room09RootCast=castId;
 return true;
}
function room09AdvanceRoot(run){
 if(run.room!==8)return;
 const h=run.hero,fx=h.room09RootFx;
 if(h.room09RootTicks>0){
  h.room09RootTicks--;
  if(h.room09RootTicks===0){h.room09RootFx={phase:'release',ageTicks:0};h.room09RootCast=null;}
  else if(fx?.phase==='start'&&fx.ageTicks>=11)h.room09RootFx={phase:'hold',ageTicks:0};
  else if(fx)fx.ageTicks++;
 }else if(fx?.phase==='release'){
  fx.ageTicks++;
  if(fx.ageTicks>=15)h.room09RootFx=null;
 }
}
function room09CancelRoot(run){
 if(!run?.hero)return;
 run.hero.room09RootTicks=0;run.hero.room09RootFx=null;run.hero.room09RootCast=null;
}

