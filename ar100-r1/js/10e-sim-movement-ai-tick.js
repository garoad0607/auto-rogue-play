function updateWeapons(run,dt){for(const [type,fn] of [['sword',basicAttack],['lightning',lightningAttack],['flame',flameAttack]]){if(!run.weapons[type])continue;run.cooldowns[type]-=dt/(rageActive(run)?.9:1);if(run.cooldowns[type]<=0){let hits=fn(run);if(hits)run.cooldowns[type]+=weaponCooldownDuration(run,type);else run.cooldowns[type]=0;}}
  const ready=[];
  run.pendingStrikes=run.pendingStrikes.filter(p=>{
   if(p.type==='collectionBolt')return advanceRangedBolt(run,p,dt);
   if(p.energyBall){
    const ball=p.energyBall;
    if(!ball.origin&&run.playtime+1e-9>=ball.launchAt)ball.origin=rangedSwingOrigin(run.hero,ball.direction);
    p.in=ball.impactAt-run.playtime;
    const due=p.in<=1e-9;
    if(due)ready.push(p);
    return !due;
   }
   const due=(p.type==='collectionWindup'||p.type==='finisherStrike')?run.playtime+1e-9>=p.releaseAt:(p.in-=dt)<=0;
   if(due)ready.push(p);
   return !due;
  });
  updateRageFx(run);
  for(const p of ready){
   if(p.type==='finisherStrike'){resolveFinisherStrike(run,p);continue;}
   if(p.type==='double'&&!conversionDevSpec(run))swordAttack(run,.6);
   const spec=conversionDevSpec(run);
   if(spec)resolveCollectionStrike(run,p,spec);
  }
}
function isInHazard(point,h,r=0){if(h.type==='circle')return dist(point,h)<=h.radius+r; if(h.type==='ring'){const d=dist(point,h);return d>=h.inner-r&&d<=h.radius+r;}
 if(h.type==='line'){let vx=h.x1-h.x,vy=h.y1-h.y;let len2=vx*vx+vy*vy||1;let t=clamp(((point.x-h.x)*vx+(point.y-h.y)*vy)/len2,0,1);return Math.hypot(point.x-(h.x+vx*t),point.y-(h.y+vy*t))<=h.width/2+r}
 if(h.type==='fan'){let a=Math.atan2(point.y-h.y,point.x-h.x);return dist(point,h)<=h.radius+r&&Math.cos(a-h.angle)>=Math.cos(h.arc/2)}return false;}
function findSafePoint(run){let h=run.hero;const imminent=run.hazards.filter(x=>x.t<=.9 && x.t>=0);let candidates=[];
 for(let r of [50,85,130,190])for(let i=0;i<20;i++){let a=i*Math.PI/10;let p={x:clamp(h.x+Math.cos(a)*r,75,885),y:clamp(h.y+Math.sin(a)*r,75,885)};
 let overlap=imminent.reduce((n,x)=>n+(isInHazard(p,x,12)?1:0),0);
 let near=targetEnemies(run).reduce((n,e)=>n+Math.max(0,55-dist(p,e))/55,0);let score=overlap*10000+near*15+dist(h,p)*.12;
 if(!overlap)candidates.push({p,score});}
 candidates.sort((a,b)=>a.score-b.score);return candidates[0]?.p||{x:480,y:480};}
// v0.3: movement is player-controlled. Attacks and skills remain auto-aimed.
// Deterministic per-tick input and collisions; never use requestAnimationFrame speed.
function setMove(run,x,y){
 const len=Math.hypot(x,y);if(!run.controls)run.controls={x:0,y:0};
 run.controls.x=len>1?x/len:x;run.controls.y=len>1?y/len:y;
}
function manualHero(run,dt){
 let h=run.hero,stick=run.controls||{x:0,y:0},n=Math.hypot(stick.x,stick.y);
 const speed=h.speed*(rageActive(run)?1.15:1);
 let dx=n>.0001?stick.x/n*speed*dt*Math.min(1,n):0;
 let dy=n>.0001?stick.y/n*speed*dt*Math.min(1,n):0;
 if([6,8].includes(run.room)&&n>.0001){
  const ux=stick.x/n,uy=stick.y/n;
  const distance=room07MovementLength(run,ux,uy,speed*Math.min(1,n),dt);
  dx=ux*distance;dy=uy*distance;
 }
 if(run.room===8&&h.room09RootTicks>0){dx=0;dy=0;} // REV5: root blocks movement only; weapons keep updating.
 const ox=h.x,oy=h.y,r=15;
 const tryX={x:clamp(h.x+dx,64+r,896-r),y:h.y};
 if(!pointBlocked(run,tryX,r))h.x=tryX.x;
 const tryY={x:h.x,y:clamp(h.y+dy,64+r,896-r)};
 if(!pointBlocked(run,tryY,r))h.y=tryY.y;
 h.moving=Math.hypot(h.x-ox,h.y-oy)>.01;
 if(h.moving)h.moveFacing=Math.atan2(dy,dx);
 h.attackAnim=Math.max(0,(h.attackAnim||0)-dt);
 // Facing follows the nearest enemy in real time even while moving.
 const enemy=targetEnemies(run).sort((a,b)=>dist(a,h)-dist(b,h)||a.id-b.id)[0];
 if(enemy)h.facing=Math.atan2(enemy.y-h.y,enemy.x-h.x);
 else if(h.moving)h.facing=Math.atan2(dy,dx);
 run.evadeState=false; // no automatic dodge: player must leave red telegraphs
}

function createHazard(run,h){if(run.g37?.phase==='ready'&&['bossCharge','voidPierce'].includes(h.pattern)&&run.enemies.some(e=>e.id===h.owner&&e.type===G37_ROOMS[run.room]))h.g37Id=g37Mark(run,'line:'+h.owner);run.hazards.push({...h,damage:isChapter3Room(run.room)?h.damage*CHAPTER3_STATS.damage:h.damage,t:h.warn,age:0});return run.hazards.at(-1)}
function enemyAI(run,dt){for(const e of targetEnemies(run)){const c=enemyConfig(run,e.type);e.hitFlash=Math.max(0,e.hitFlash-dt);
 // DoT ticks are shared on fixed simulation time, never stack.
 if(e.dotRemaining>0){e.dotRemaining=Math.max(0,e.dotRemaining-dt);e.dotTick+=dt;while(e.dotTick>=1 && !e.dead){e.dotTick-=1;hurtEnemy(run,e,4*(run.cards.includes('C15')?1.25:1),'burn')}}if(e.dead||isRangedParalyzed(run,e))continue;
 if(e.type==='BOSS_WATCHER'){bossAI(run,e,dt);continue;} if(e.type==='VOID_LORD'){voidBossAI(run,e,dt);continue;}
 if(e.type===ROOM12_BOSS){room12BossAI(run,e,dt);continue;}
 if(e.type===ROOM12_ADD&&run.playtime<(e.r12Wake||0))continue;
 // AR-90 isolated: adds still walk/pressure the player, but cannot strike during boss signaled attacks.
 if(e.type===ROOM12_ADD&&run.ar90?.stage===3&&run.room12&&run.room12.phase!=='wait'&&run.room12.phase!=='recover'){
  e.windup=0;
  if(dist(e,run.hero)>c.range+16)steer(run,e,run.hero,c.speed*dt*.65,Math.min(c.radius,20));
  continue;
 }
 if(e.type==='MYCO_WEAVER_R9'){room09BossAI(run,e,dt);continue;}
 if(e.type==='ELITE_OGRE'||e.type==='ELITE_OGRE_R5'){ogreAI(run,e,dt);if(e.dead)continue;} if(e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'){impAI(run,e,dt);continue;} if(isRoom08Enemy(e.type)){room08EnemyAI(run,e,dt);continue;}
 e.attackCd-=dt;if(e.windup>0){e.windup-=dt;
 if(e.type===ROOM12_ADD&&e.windup<=1e-9){e.windup=0;e.r12StrikeAt=run.playtime;}
 if(e.windup<=0&&typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e);
 if(e.windup<=0&&dist(e,run.hero)<=c.range+(run.room===11&&e.type===ROOM12_ADD?0:6)){
  const committed=hurtHero(run,c.damage,e.type);
  if(committed){const type=e.type.startsWith('BAT_')?'enemy_bat_claw':e.type.startsWith('SKELETON_')?'enemy_spectral_slash':'enemy_slime_acid';
   run.effects.push({x:run.hero.x,y:run.hero.y,t:.5,life:.5,type:'vfx',name:type});}
 }}
 else if(e.attackCd<=0&&dist(e,run.hero)<=c.range){e.windup=c.windup;e.attackCd=c.interval;
 if(e.type===ROOM12_ADD){e.r12FacingLeft=run.hero.x<e.x;e.r12Moving=false;}
 }
 else if(e.attackCd>0||dist(e,run.hero)>c.range){let target={x:run.hero.x,y:run.hero.y};
 const startX=e.x,startY=e.y;
 steer(run,e,target,c.speed*dt,Math.min(c.radius,20));
 if(e.type===ROOM12_ADD){
  const moved=Math.hypot(e.x-startX,e.y-startY);
  e.r12Moving=moved>1e-6;
  e.r12WalkDistance=(e.r12WalkDistance??0)+moved;
  if(Math.abs(e.x-startX)>1e-6&&run.playtime>=(e.r12StrikeAt??-Infinity)+.22)e.r12FacingLeft=e.x<startX;
 }}
 }
}
function ar87PatternTempo(run){return run.mode==='tower'?run.towerPlan.scale.attackSpeed:(isChapter3Room(run.room)?CHAPTER3_STATS.attackSpeed:1);}
function ogreAI(run,e,dt){for(const k of ['charge','shock'])run.ogrePatterns[k]-=dt*ar87PatternTempo(run); if(e.ogreRest>0){e.ogreRest=Math.max(0,e.ogreRest-dt);return;}
 if(run.hazards.some(h=>h.owner===e.id))return;
 if(run.ogrePatterns.shock<=0){createHazard(run,{type:'circle',owner:e.id,x:e.x,y:e.y,radius:100,damage:10,warn:1,pattern:'ogreShock'});run.ogrePatterns.shock=8;run.effects.push({x:e.x,y:e.y,t:.5,life:.5,type:'vfx',name:'boss_ground_crack'});}
 else if(run.ogrePatterns.charge<=0){const d=direction(e,run.hero);createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:clamp(e.x+d.x*190,64,896),y1:clamp(e.y+d.y*190,64,896),width:62,damage:13,warn:.75,pattern:'ogreCharge',unitId:e.id});run.ogrePatterns.charge=5.5;}
}
function bossAI(run,e,dt){run.bossStartDelay=Math.max(0,run.bossStartDelay-dt);if(run.bossStartDelay>0)return;
 const ratio=e.hp/e.maxHp;const phase=ratio>.7?1:ratio>.35?2:3;
 if(phase!==run.bossPhase){run.bossPhase=phase;logRun(run,`보스 ${phase}페이즈`);}
 if(phase===3&&!run.bossSummoned){run.bossSummoned=true;for(let i=0;i<3;i++)run.pendingSpawns.push('SUMMON_SLIME');}
 if(run.hazards.some(h=>h.owner===e.id&&h.pattern!=='bullet'))return;
 for(const k of ['charge','volley','aoe'])run.bossPatterns[k]-=dt*ar87PatternTempo(run);
 if(phase===3&&run.bossPatterns.aoe<=0){createHazard(run,{type:'circle',owner:e.id,x:run.hero.x,y:run.hero.y,radius:110,damage:15,warn:1.2,pattern:'bossAOE'});run.bossPatterns.aoe=12;return;}
 if(run.bossPatterns.charge<=0){const d=direction(e,run.hero);let end={x:clamp(e.x+d.x*220,64,896),y:clamp(e.y+d.y*220,64,896)};createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:end.x,y1:end.y,width:70,damage:12,warn:.9,pattern:'bossCharge',unitId:e.id});run.bossPatterns.charge=phase===1?7:6;return;}
 if(run.bossPatterns.volley<=0){let angle=Math.atan2(run.hero.y-e.y,run.hero.x-e.x);createHazard(run,{type:'fan',owner:e.id,x:e.x,y:e.y,radius:210,arc:Math.PI*.65,angle,damage:0,warn:.6,pattern:'bossVolley'});run.bossPatterns.volley=phase===1?9:7;return;}
 // Boss walks toward the player, but stops to leave a readable attack range.
 let d=dist(e,run.hero);if(d>120){steer(run,e,run.hero,enemyConfig(run,e.type).speed*dt,27);}
}
function impAI(run,e,dt){
 const c=enemyConfig(run,e.type),d=dist(e,run.hero);
 // Only the first two campaign ranged packs close in before they start casting.
 const earlyCampaign=run.mode==='campaign'&&!run.ar90;
 const castRange=earlyCampaign&&run.room===3&&e.type==='IMP_R4'?190:
  earlyCampaign&&run.room===4&&e.type==='IMP_R5'?210:270;
 const approachRange=Math.min(205,castRange-15);
 e.attackCd-=dt;
 if(e.windup>0){e.windup-=dt;
  if(e.windup<=0){const ray=AR100Ranged.releaseImp(run,e),a=Math.atan2(ray.dy,ray.dx);if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,a);run.projectiles.push({x:ray.x,y:ray.y,vx:c.projectileSpeed*ray.dx,vy:c.projectileSpeed*ray.dy,radius:9,damage:c.damage,t:ray.life,type:'impBolt'});AR100Ranged.bind(run.projectiles.at(-1),ray.length);run.effects.push({x:e.x,y:e.y,t:.18,life:.18,type:'impCastRelease'});}
  return;
 }
 if(e.attackCd<=0&&d<=castRange){AR100Ranged.clearImp(e);e.windup=.7;e.attackCd=c.interval;return;}
 if(d<120){const dir=direction(run.hero,e);steer(run,e,{x:clamp(e.x+dir.x*150,80,880),y:clamp(e.y+dir.y*150,80,880)},c.speed*dt,Math.min(e.radius,16));}
 else if(d>approachRange){steer(run,e,run.hero,c.speed*dt,Math.min(e.radius,16));}
}
function voidBossAI(run,e,dt){
 run.bossStartDelay=Math.max(0,run.bossStartDelay-dt);if(run.bossStartDelay>0)return;
 const phase=e.hp/e.maxHp>.7?1:e.hp/e.maxHp>.35?2:3;
 if(phase!==run.bossPhase){run.bossPhase=phase;logRun(run,`공허 군주 ${phase}페이즈`);}
 for(const [flag,minPhase] of [['p2',2],['p3',3]])if(phase>=minPhase&&!run.voidSummons[flag]){
  run.voidSummons[flag]=true;
  const already=run.enemies.filter(x=>x.type==='SUMMON_IMP'&&!x.dead).length+run.pendingSpawns.filter(x=>x==='SUMMON_IMP').length;
  for(let n=0;n<Math.min(2,4-already);n++)run.pendingSpawns.push('SUMMON_IMP');
 }
 const inTell=run.hazards.some(h=>h.owner===e.id);
 const rate=s37Wait(run,e);
 for(const k of ['charge','volley','aoe'])run.bossPatterns[k]-=dt*ar87PatternTempo(run)*(inTell?1:rate);
 if(inTell)return;
 if(run.voidRest>0){run.voidRest=Math.max(0,run.voidRest-dt*rate);return;}
 if(phase===3&&run.bossPatterns.aoe<=0){createHazard(run,{type:'ring',owner:e.id,x:run.hero.x,y:run.hero.y,radius:150,inner:65,damage:16,warn:1.2,pattern:'voidRing',unitId:e.id});run.bossPatterns.aoe=12;run.voidRest=.35;return;}
 if(run.bossPatterns.charge<=0){const d=direction(e,run.hero);createHazard(run,{type:'line',owner:e.id,x:e.x,y:e.y,x1:clamp(e.x+d.x*280,64,896),y1:clamp(e.y+d.y*280,64,896),width:70,damage:13,warn:.9,pattern:'voidPierce',unitId:e.id});run.bossPatterns.charge=phase===1?7:6;run.voidRest=.35;return;}
 if(run.bossPatterns.volley<=0){createHazard(run,{type:'fan',owner:e.id,x:e.x,y:e.y,radius:240,arc:Math.PI*.65,angle:Math.atan2(run.hero.y-e.y,run.hero.x-e.x),damage:0,warn:.6,pattern:'voidVolley',unitId:e.id});run.bossPatterns.volley=phase===1?9:7;run.voidRest=.35;return;}
 if(dist(e,run.hero)>140)steer(run,e,run.hero,enemyConfig(run,e.type).speed*dt,27);
 else{e.attackCd-=dt*(e.windup>0?1:rate);if(e.windup>0){e.windup-=dt;if(e.windup<=0&&dist(e,run.hero)<=60)hurtHero(run,enemyConfig(run,e.type).damage,'voidContact');}
  else if(e.attackCd<=0&&dist(e,run.hero)<=55){e.windup=.35;e.attackCd=enemyConfig(run,e.type).interval;}}
}
function updateHazards(run,dt){
 const paralyzedOwners=new Set(run.enemies.filter(e=>!e.dead&&isRangedParalyzed(run,e)).map(e=>e.id));
 for(const h of run.hazards)if(!paralyzedOwners.has(h.owner??h.unitId))h.t-=dt;
 const completed=run.hazards.filter(h=>h.t<=0);run.hazards=run.hazards.filter(h=>h.t>0);
 for(const h of completed){const e=run.enemies.find(x=>x.id===h.unitId);if(h.unitId&&(!e||e.dead))continue;
 const campaignFX=typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.handles(run,h);
 const riftFX=typeof AR98_RIFT_FX!=='undefined'&&AR98_RIFT_FX.handles(run,h);
 const fxFrom=e?{x:e.x,y:e.y}:null;
 if(typeof AR978BatPreview!=='undefined'&&(h.pattern==='ogreCharge'||h.pattern==='ogreShock')){
  const actor=e??run.enemies.find(x=>x.id===h.owner);
  if(actor&&!actor.dead)AR978BatPreview.captureStrike(run,actor,h.pattern==='ogreCharge'?Math.atan2(h.y1-h.y,h.x1-h.x):null);
 }
 if(h.pattern==='bossVolley'||h.pattern==='voidVolley'){for(let i=-2;i<=2;i++){let a=h.angle+i*.16;run.projectiles.push({x:h.x,y:h.y,vx:155*Math.cos(a),vy:155*Math.sin(a),radius:8,damage:(h.pattern==='voidVolley'?8:7)*(isChapter3Room(run.room)?CHAPTER3_STATS.damage:1),t:3,type:h.pattern==='voidVolley'?'voidBolt':'bossBolt'});AR100Ranged.bind(run.projectiles.at(-1),h.radius);if(campaignFX)AR98_CAMPAIGN_FX.tagProjectile(run,run.projectiles.at(-1),h);}
 if(campaignFX){AR98_CAMPAIGN_FX.impact(run,h);continue;}run.effects.push({x:h.x,y:h.y,t:.26,type:'darkBurst'});run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:h.pattern==='voidVolley'?'boss_void_orb':'boss_void_bolt'});continue;}
 if((!campaignFX||run.room===5)&&(h.pattern==='voidRing'||h.pattern==='bossAOE'))run.effects.push({x:h.x,y:h.y,t:.5,life:.5,type:'vfx',name:'boss_abyss_aoe'});if(h.pattern==='voidPierce'&&(!campaignFX||run.room===5))run.effects.push(Room06PierceVisual.makeEffect(h));if(isInHazard(run.hero,h,11))hurtHero(run,h.damage,h.pattern,h.g37Id,e?.type??run.enemies.find(x=>x.id===h.owner)?.type??null);
 else if(run.evadeState)run.heroDodges++;
 if(sourceRoomIndex(run.room)===4&&e&&h.owner===e.id&&['ogreCharge','ogreShock'].includes(h.pattern))e.ogreRest=1;
 if((h.pattern==='ogreCharge'||h.pattern==='bossCharge')&&e){if(!lineBlocked(run,e,{x:h.x1,y:h.y1},e.type==='BOSS_WATCHER'?28:22)){e.x=clamp(h.x1,64,896);e.y=clamp(h.y1,64,896)}}
 g37End(run,h.g37Id);if(!(campaignFX?AR98_CAMPAIGN_FX.impact(run,h,fxFrom):riftFX?AR98_RIFT_FX.impact(run,h):typeof AR98_TOWER_FX!=='undefined'&&AR98_TOWER_FX.impact(run,h)))run.effects.push({x:h.x,y:h.y,t:.28,type:'burst',radius:h.radius||60});}
}
// AR-100: reuse the projectile's existing remaining-time/life fields. No save schema,
// RNG, attack timing or hidden distance is introduced. life is the warned flight time.
const AR100Ranged=(()=>{
 const fading=new WeakMap(),impAims=new WeakMap();
 const impLife=3.5; // unchanged native impBolt flight lifetime
 const EPS=1e-7,types=new Set(['r8SentryBolt','r10WatcherBolt','r11ArcaneBolt','bossBolt','voidBolt']);
 const bounded=p=>types.has(p.type)||p.type==='impBolt'&&Number.isFinite(p.life);
 function bind(p,length){
  const speed=Math.hypot(p.vx,p.vy);
  if(Number.isFinite(length)&&length>=0&&speed>0){p.t=Math.min(p.t,length/speed);p.life=p.t;}
  return p;
 }
 function step(p,dt){return bounded(p)?Math.min(dt,Math.max(0,p.t)):dt;}
 function hit(run,p,from,atEnd){
  if(bounded(p)){
   const speed=Math.hypot(p.vx,p.vy),dx=p.vx/speed,dy=p.vy/speed;
   // The hero centre must remain on the warned side of the terminal plane.
   if((run.hero.x-p.x)*dx+(run.hero.y-p.y)*dy>Math.max(0,p.t)*speed+EPS)return false;
   if(p.type==='bossBolt'||p.type==='voidBolt'){
    const age=p.life-Math.max(0,p.t),ox=p.x-p.vx*age,oy=p.y-p.vy*age;
    if(Math.hypot(run.hero.x-ox,run.hero.y-oy)>p.life*speed+EPS)return false;
   }
  }
  if(atEnd){
   const dx=p.x-from.x,dy=p.y-from.y,l=dx*dx+dy*dy;
   const u=l?clamp(((run.hero.x-from.x)*dx+(run.hero.y-from.y)*dy)/l,0,1):0;
   return Math.hypot(run.hero.x-from.x-dx*u,run.hero.y-from.y-dy*u)<=p.radius+12;
  }
  return dist(run.hero,p)<=p.radius+12;
 }
 function fade(run,p){
  const f={x:p.x,y:p.y,t:.22,life:.22,type:'ar98BoltFade',radius:p.radius,vx:p.vx,vy:p.vy,boltType:p.type};
  fading.set(f,p);run.effects.push(f);
 }
 // This is the pre-existing arena exit, not a new obstacle/range rule.
 function arenaLength(x,y,dx,dy,reach){
  return Math.max(0,Math.min(reach,dx>0?(896-x)/dx:dx<0?(64-x)/dx:Infinity,
   dy>0?(896-y)/dy:dy<0?(64-y)/dy:Infinity));
 }
 function impRay(run,e){
  const speed=enemyConfig(run,e.type).projectileSpeed,a=Math.atan2(run.hero.y-e.y,run.hero.x-e.x),dx=Math.cos(a),dy=Math.sin(a);
  const reach=speed*impLife,length=arenaLength(e.x,e.y,dx,dy,reach);
  return {x:e.x,y:e.y,dx,dy,speed,life:impLife,reach,length,ex:e.x+dx*length,ey:e.y+dy*length};
 }
 function clearImp(e){impAims.delete(e);}
 function releaseImp(run,e){
  const shown=impAims.get(e);impAims.delete(e);
  // Track throughout the cast, then release on the last actually drawn ray.
  // A cast loaded/offscreen without a drawn ray keeps the native live aim.
  return shown?.run===run?shown.ray:impRay(run,e);
 }
 function drawImpAim(ctx,run,e){
  if(e.ar40Aim||(typeof AR40!=='undefined'&&AR40.active(run)))return;
  const ray=impRay(run,e);impAims.set(e,{run,ray});
  ctx.save();ctx.strokeStyle='#ff7f9b';ctx.lineWidth=2;ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(ray.x,ray.y);ctx.lineTo(ray.ex,ray.ey);ctx.stroke();
  ctx.setLineDash([]);const back=7,side=4;
  ctx.beginPath();ctx.moveTo(ray.ex-ray.dx*back-ray.dy*side,ray.ey-ray.dy*back+ray.dx*side);
  ctx.lineTo(ray.ex,ray.ey);ctx.lineTo(ray.ex-ray.dx*back+ray.dy*side,ray.ey-ray.dy*back-ray.dx*side);ctx.stroke();ctx.restore();
 }
 function resumeImp(p){
  if(p.type!=='impBolt'||Number.isFinite(p.life))return;
  const speed=Math.hypot(p.vx,p.vy);if(!speed)return;
  const before=p.t,length=arenaLength(p.x,p.y,p.vx/speed,p.vy/speed,speed*Math.max(0,before));
  bind(p,length);p.life=impLife-before+p.t; // retain old animation age, including an old in-flight save
 }
 function watcherRay(e){
  if(!e.sentryAim)return null;
  const dx=e.sentryAim.x-e.x,dy=e.sentryAim.y-e.y,len=Math.hypot(dx,dy);
  if(len<1)return null;
  const ux=dx/len,uy=dy/len;
  const length=Math.max(0,Math.min(ux>0?(895-e.x)/ux:ux<0?(65-e.x)/ux:Infinity,
   uy>0?(895-e.y)/uy:uy<0?(65-e.y)/uy:Infinity,221*3.5));
  return {x:e.x,y:e.y,dx:ux,dy:uy,length};
 }
 function drawFades(ctx,run){
  for(const f of run.effects){
   if(f.type!=='ar98BoltFade'||f.t<=0)continue;
   const p=fading.get(f)??{x:f.x,y:f.y,vx:f.vx,vy:f.vy,radius:f.radius,type:f.boltType,t:1,life:1};
   ctx.save();ctx.globalAlpha*=clamp(f.t/f.life,0,1);
   if(!((typeof AR98_CAMPAIGN_FX!=='undefined'&&AR98_CAMPAIGN_FX.projectile(ctx,run,p))||ROOM11_VFX.projectile(ctx,p,run)||ROOM10_VISUAL.projectile(ctx,p,run)||ROOM06.projectile(ctx,run,p)||IMP_REV2_VISUAL.bolt(ctx,p)||ROOM08_VISUAL.bolt(ctx,p,run))){
    ctx.fillStyle='#f8a6df';ctx.beginPath();ctx.arc(p.x,p.y,p.radius||6,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }
 }
 return {bind,bounded,step,hit,fade,watcherRay,drawFades,impRay,clearImp,releaseImp,drawImpAim,resumeImp};
})();
function updateProjectiles(run,dt){
 for(const p of run.projectiles){
  if(typeof AR40!=="undefined"&&AR40.active(run)&&AR40.stepImp(run,p,dt))continue;
  AR100Ranged.resumeImp(p);
  const from={x:p.x,y:p.y},bounded=AR100Ranged.bounded(p),atEnd=bounded&&dt>=p.t-1e-7,step=AR100Ranged.step(p,dt);
  p.x+=p.vx*step;p.y+=p.vy*step;p.t-=step;
  if(AR100Ranged.hit(run,p,from,atEnd)){
   const landed=hurtHero(run,p.damage,p.type||'bossBolt',null,p.type?null:false);
   if(landed&&run.room===10&&p.type==='r11ArcaneBolt')ROOM11_VFX.emit(run,'RIFT_ARCANIST_R11',p.x,p.y,'impact');
   if(landed&&p.type==='impBolt')run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'impImpact'});
   if(landed&&p.type==='r8SentryBolt')run.effects.push({x:p.x,y:p.y,t:.36,life:.36,type:'room08Vfx',name:'vfx_r8_impact'});
   p.t=0;
  }else if(atEnd){AR100Ranged.fade(run,p);p.t=0;}
 }
 run.projectiles=run.projectiles.filter(p=>p.t>0&&p.x>=64&&p.x<=896&&p.y>=64&&p.y<=896);
}
function finish(run,win,reason){if(run.scene!=='COMBAT')return;if(run.room===8){cancelRoom09Cast(run,'scene-end');room09CleanupSummons(run,'scene-end');if(typeof room09CancelRoot==='function')room09CancelRoot(run);}run.room7Spores=[];run.hero.skillChoiceShieldTicks=0;run.scene='RESULT';run.result={win,reason,room:run.room+1,seconds:Math.round(run.playtime*10)/10,remainingHP:Math.ceil(run.hero.hp),cards:[...run.cards],kills:run.totalKills};run.maxKills=Math.max(run.maxKills||0,run.totalKills);if(!run.history.some(x=>x.runId===run.runId&&(ar87CampaignRules(run)?x.room===run.room+1&&x.win===win:![9,10,11,17].includes(run.room)||x.room===run.room+1)))run.history.push({runId:run.runId,...run.result});logRun(run,win?'원정 승리':'원정 실패');}
function clearRoom(run){
 if(run.rulesetVersion==='REV2'){
  if(run.scene!=='COMBAT')return;
  roomCrystalReward(run);
  if(run.room===17){run.finalResult='CHAPTER3_COMPLETE';finish(run,true,'18룸 공허 군주 격파');return;}
  if(run.room===5){run.room6BossCleared=true;run.finalResult='WIN';finish(run,true,'공허 군주 격파');return;}
  if(run.room===6){run.room7TestComplete=true;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];logRun(run,'7룸 클리어 · 8룸 진행 대기');return;}
  if(run.room===7){run.room8TestComplete=true;run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];logRun(run,'8룸 클리어 · 9룸 진행 대기');return;}
  if(run.room===8){run.room9TestComplete=true;run.finalResult='CH2_PUBLIC_COMPLETE';finish(run,true,'9룸 공개 구간 완료');return;}
  if(run.room===2)run.room3BossCleared=true;
  run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);
  run.scene='ROOM_CLEAR';run.selectionStatus='none';run.cardOffers=[];
  logRun(run,`${run.room+1}번 방 클리어 · 심연 결정 +${run.lastRoomCrystal}`);return;
 }

 if(run.room===5){run.room6BossCleared=true;run.finalResult='WIN';finish(run,true,'공허 군주 격파');return;}
 if(run.room===6){roomCrystalReward(run);run.room7TestComplete=true;run.finalResult='ROOM07_TEST_COMPLETE';finish(run,true,'7룸 테스트 완료');return;}
 if(run.room===7){roomCrystalReward(run);run.room8TestComplete=true;run.finalResult='ROOM08_TEST_COMPLETE';finish(run,true,'8룸 테스트 완료');return;}
 if(run.room===8){roomCrystalReward(run);run.room9TestComplete=true;run.finalResult='CH2_PUBLIC_COMPLETE';finish(run,true,'9룸 공개 구간 완료');return;}
 if(run.room===2)run.room3BossCleared=true;
 run.hero.hp=Math.min(run.hero.maxHp,run.hero.hp+15);
 run.cardOffers=offersForRoom(run);run.scene='CARD';run.selectionLocked=false;
 logRun(run,`${run.room+1}번 방 클리어`);
}
function tick(run,dt=CONFIG.tick){
 if(!run.controls)run.controls={x:0,y:0};
 if(run.scene!=='COMBAT'||run.manualPaused||run.backgroundPaused||run.awaitingResume)return;
 r7bBegin(run,dt);
 run.playtime+=dt;run.roomTimer+=dt;run.hero.invuln=Math.max(0,run.hero.invuln-dt);run.hero.hitFlash=Math.max(0,(run.hero.hitFlash||0)-dt);
 if(run.roomTimer>(roomConfigForRun(run).timerLimit||CONFIG.roomLimit)+1e-9){finish(run,false,'제한시간 초과');return;}
 spawnScheduled(run);if(run.room===8&&typeof room09AdvanceRoot==='function')room09AdvanceRoot(run);manualHero(run,dt);updateRoom07Spores(run);updateWeapons(run,dt);updateBladeGales(run,dt);updateFireWalls(run,dt);if(room12CheckVictory(run))return;
 enemyAI(run,dt);if(run.room===11&&run.room12?.phase==='recover')g37End(run,run.room12.g37Id);if(room12CheckVictory(run))return;
 if(run.room===8)updateRoom09Cast(run,dt);updateHazards(run,dt);updateProjectiles(run,dt);
 r7bEnd(run);
 // Consume after collision resolution: the 60th combat tick is fully protected.
 if(run.hero.skillChoiceShieldTicks>0)run.hero.skillChoiceShieldTicks--;
 updateC19VisualAnchors(run);
 advanceDamageNumbers(run,dt);
 advanceCombatEffects(run,dt);
 run.effects=run.effects.filter(fx=>fx.t>0);
 if(run.effects.length>72){
  let budget=72;
  run.effects=run.effects.reverse().filter(fx=>fx.type==='collectionDrop'||budget-->0).reverse();
 }
 const sourceRoom=sourceRoomIndex(run.room);
 const bossType=sourceRoom===2?'BOSS_WATCHER':sourceRoom===5?'VOID_LORD':run.room===8?'MYCO_WEAVER_R9':null;
 const boss=bossType?run.enemies.find(e=>e.type===bossType):null;
 if(run.rulesetVersion!=='REV2'&&boss&&boss.hp<=0){clearRoom(run);return;}
 // Honour boss victory on the exact same tick as hero death.
 if(run.hero.hp<=0 && !(boss&&boss.hp<=0)){finish(run,false,'HP 소진');return;}
 run.enemies=run.enemies.filter(e=>!e.dead);
 if(run.room===8)room09UpdateSummons(run);
 const won=(boss&&boss.hp<=0)||(allScheduled(run)&&targetEnemies(run).length===0);
 if(run.rulesetVersion==='REV2'){
  processLevelThresholds(run);
  if(run.pendingLevelUps>0&&!AR83V2.legal(run).length)run.pendingLevelUps=0;
  if(run.pendingLevelUps>0){
   run.pendingRoomClear=won;if(won&&(ar87CampaignRules(run)||run.mode==='tower'))run.ar87Settlement={status:'pending',room:run.room+1};run.scene='CARD';run.cardOffers=[];
   run.offeredCardIds=[...run.cardOffers];run.selectionStatus='offered';run.controls={x:0,y:0};return;
  }
 }
 if(won)clearRoom(run);
}
function simulateSeconds(run,seconds){let ticks=Math.round(seconds*60);for(let i=0;i<ticks&&run.scene==='COMBAT';i++)tick(run);return run;}
function stateChecksum(run){return JSON.stringify({scene:run.scene,room:run.room,t:+run.roomTimer.toFixed(3),hp:+run.hero.hp.toFixed(3),enemies:run.enemies.map(e=>[e.type,+e.x.toFixed(2),+e.y.toFixed(2),+e.hp.toFixed(2)]),cooldowns:run.cooldowns,spores:run.room7Spores?.map(s=>[s.id,s.phase,s.ticksLeft,s.activeTick,s.x,s.y]),r8:run.enemies.filter(e=>isRoom08Enemy(e.type)).map(e=>[e.id,e.r8State,e.dashRemaining,e.dashHit,e.sentryAim?.x,e.sentryAim?.y]),r9:run.room09State,cards:run.cards,result:run.result,rng:run.rngState,kills:run.totalKills})}

