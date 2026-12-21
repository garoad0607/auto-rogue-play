function targetEnemies(run){return run.enemies.filter(e=>!e.dead&&e.hp>0)}
function swordRadius(run){return 78*(run.cards.includes('C02')?1.25:1)}
function swordDamage(run,upgradeMultiplier=1.4){return 18*(run.cards.includes('C01')?upgradeMultiplier:1)*(run.cards.includes('C13')?1.05:1)}
// REV2: a true forward-facing 100-degree sector. Damage and telegraph use the SAME geometry.
const ENCHANTED_SLASH_WARNING=.18;
const SWORD_ARC_RAD=100*Math.PI/180;
const SWORD_HALF_ARC=SWORD_ARC_RAD/2;
// Player contact only: private previews may define a body pad distinct from boss movement/steering.
function meleeTargetPad(enemy){return enemy.ar97MeleePad??(enemy.radius||0);}
function swordInFront(hero,enemy,reach,angle=hero.facing,halfArc=SWORD_HALF_ARC){
 const dx=enemy.x-hero.x,dy=enemy.y-hero.y;
 const separation=Math.hypot(dx,dy);
 if(separation>reach+meleeTargetPad(enemy)+1e-8)return false;
 if(separation<1e-8)return true;
 const delta=Math.atan2(Math.sin(Math.atan2(dy,dx)-angle),Math.cos(Math.atan2(dy,dx)-angle));
 // A target whose centre is exactly at +/-50 degrees is included.
 return Math.abs(delta)<=halfArc+1e-9;
}
function swordAttack(run,scale=1){
 const living=targetEnemies(run).sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id);
 const target=living[0];if(target)run.hero.facing=Math.atan2(target.y-run.hero.y,target.x-run.hero.x);
 if(!target)return 0;
 const aim=run.hero.facing;
 if(scale===1&&living.some(e=>swordInFront(run.hero,e,swordRadius(run),aim))&&countFinisherCast(run,'C25',FINISHER_STACK_LIMITS.storm)){
  for(let i=0;i<5;i++)run.pendingStrikes.push({type:'finisherStrike',kind:'storm',releaseAt:run.playtime+i*.18,angle:aim,index:i});
  return 1;
 }
 const hits=living.filter(e=>swordInFront(run.hero,e,swordRadius(run),aim)).slice(0,CONFIG.weapons.sword.targets);
 for(const e of hits)hurtEnemy(run,e,swordHitValue(run,e,scale),'sword');
 if(hits.length){
  run.hero.attackAnim=.5;run.hero.attackFacing=aim;
  run.effects.push({x:run.hero.x,y:run.hero.y,t:.3,type:'arc',r7Second:scale===.6,radius:swordRadius(run),angle:aim,arc:SWORD_ARC_RAD});run.effects.push({x:run.hero.x+Math.cos(aim)*36,y:run.hero.y+Math.sin(aim)*36,t:.5,life:.5,type:'vfx',name:'hero_sword_front',angle:aim});
  if(scale===1&&run.cards.includes('C03'))run.pendingStrikes.push({in:.25,type:'double'});
   if(scale===1&&run.cards.includes('C17')){const state=cardState(run);state.galeAttacks++;
    if(state.galeAttacks%3===0){for(const fx of run.effects.slice(-2))if(fx.type==='arc'||fx.name==='hero_sword_front')fx.c17MotionOwned=true;spawnBladeGale(run,aim);}}

 }
 return hits.length;
}
// Preserve the latest target coordinates before dead enemies leave the combat array.
function updateC19VisualAnchors(run){
 for(const fx of run.effects){if(fx.type!=='c19ChargeBurst')continue;
  const e=run.enemies.find(e=>e.id===fx.unitId);if(e){fx.x=e.x;fx.y=e.y;}
 }
}
const LIGHTNING_MARK_DURATION=5;
function consumeLightningMark(run,enemy){
 if(!run.cards.includes('C19')||!(enemy.cardChargeUntil>run.playtime))return false;
 enemy.cardChargeUntil=0;
 run.effects.push({x:enemy.x,y:enemy.y,t:.30,life:.30,type:'c19ChargeBurst',unitId:enemy.id,unitType:enemy.type});
 return true;
}
function lightningAttack(run){let living=targetEnemies(run);if(!living.length)return 0;living.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero));let victim=living[0];if(dist(victim,run.hero)>260)return 0;run.hero.facing=Math.atan2(victim.y-run.hero.y,victim.x-run.hero.x);run.hero.attackAnim=.5;run.hero.attackFacing=run.hero.facing;let count=0;let hit=new Set();let prev={x:run.hero.x,y:run.hero.y};let finalChainDamage=0;let damage=14*(run.cards.includes('C05')?1.35:1)*(run.cards.includes('C14')?1.10:1),chains=2+(run.cards.includes('C06')?2:0);
 const thunder=countFinisherCast(run,'C26',FINISHER_STACK_LIMITS.thunder);
 if(thunder){
  run.hero.offhandSwing={at:run.playtime,direction:rev2FacingIndex(run.hero.attackFacing),finisher:true};
  run.pendingStrikes.push({type:'finisherStrike',kind:'thunder',releaseAt:run.playtime+.16,targetId:victim.id,x:victim.x,y:victim.y,damage:damage*2.7});
 }
 for(let i=0;i<=chains;i++){if(!victim)break;let p={x:victim.x,y:victim.y};const boltDamage=damage*Math.pow(.7,i);finalChainDamage=boltDamage;
  const charged=consumeLightningMark(run,victim);
  
  hurtEnemy(run,victim,boltDamage*(charged?1.2:1),'lightning');
  if(run.cards.includes('C19')&&!victim.dead){victim.cardChargeUntil=run.playtime+LIGHTNING_MARK_DURATION;victim.cardChargeVisualAt=run.playtime+(charged?.22:0);}
  hit.add(victim.id);run.effects.push({x:p.x,y:p.y,x0:prev.x,y0:prev.y,t:.3,type:'bolt'});run.effects.push({x:p.x,y:p.y,t:.5,life:.5,type:'vfx',name:'hero_lightning'});count++;prev=p;
 let next=targetEnemies(run).filter(e=>!hit.has(e.id)&&dist(e,p)<=115*(run.cards.includes('C14')?1.15:1)).sort((a,b)=>dist(a,p)-dist(b,p)||a.id-b.id);victim=next[0];}
  if(count&&run.cards.includes('C20')){
   const extra=targetEnemies(run).filter(e=>!hit.has(e.id)&&Math.hypot(e.x-prev.x,e.y-prev.y)<=CARD_DEV_TUNING.splitRadius)
     .sort((a,b)=>Math.hypot(a.x-prev.x,a.y-prev.y)-Math.hypot(b.x-prev.x,b.y-prev.y)||a.id-b.id)[0];
   if(extra){const charged=consumeLightningMark(run,extra);
    
    hurtEnemy(run,extra,finalChainDamage*0.5*(charged?1.2:1),'splitLightning');
  if(run.cards.includes('C19')&&!extra.dead){extra.cardChargeUntil=run.playtime+LIGHTNING_MARK_DURATION;extra.cardChargeVisualAt=run.playtime+(charged?.22:0);}
    run.effects.push({x:extra.x,y:extra.y,x0:prev.x,y0:prev.y,t:.36,life:.36,type:'c20Split'});count++;}
  }
  return count;}
function flameAttack(run){const special=finisherReady(run,'C27',FINISHER_STACK_LIMITS.fire);const edge=Math.cos(Math.PI/4*(special?1.3:1));const living=targetEnemies(run);if(!living.length)return 0;let best={score:-1,angle:0};for(const e of living){const a=Math.atan2(e.y-run.hero.y,e.x-run.hero.x);let targets=living.filter(x=>dist(run.hero,x)<=110+meleeTargetPad(x)&&Math.cos(Math.atan2(x.y-run.hero.y,x.x-run.hero.x)-a)>=edge);let score=targets.length+(targets.some(x=>x.type==='BOSS_WATCHER')?.2:0);if(score>best.score){best={score,angle:a}}}
 if(best.score<=0)return 0;
 countFinisherCast(run,'C27',FINISHER_STACK_LIMITS.fire);
 const rage=rageActive(run);
 if(special){
  const direction=rev2FacingIndex(best.angle);
  run.hero.offhandSwing={at:run.playtime-RANGED_SWING.windup,direction,finisher:true};
  finisherFx(run,'fire',{...rangedSwingOrigin(run.hero,direction),angle:best.angle,radius:110});
 }
 run.hero.facing=best.angle;run.hero.attackAnim=.5;run.hero.attackFacing=run.hero.facing;let count=0;for(const e of living){const a=Math.atan2(e.y-run.hero.y,e.x-run.hero.x);if(dist(run.hero,e)>110+meleeTargetPad(e)||Math.cos(a-best.angle)<edge)continue;hurtEnemy(run,e,rage?(special?96:80):28*(run.cards.includes('C08')?1.5:1)*(special?1.7:1),rage?'rageFlame':'flame');if(!e.dead){e.dotRemaining=run.cards.includes('C09')?5:3;e.dotTick=0}count++;}if(run.cards.includes('C21'))addFireWall(run,best.angle);if(!special)run.effects.push({x:run.hero.x,y:run.hero.y,t:.45,type:'flameWave',angle:best.angle});run.effects.push({x:run.hero.x+Math.cos(best.angle)*50,y:run.hero.y+Math.sin(best.angle)*50,t:.5,life:.5,type:'vfx',name:'hero_flame',angle:best.angle});return count;}
function weaponCooldownDuration(run,type){
 const basic=type==='sword';
 const base=(basic?conversionDevSpec(run)?.cooldown:null)??CONFIG.weapons[type].cooldown;
 return AutoRogueRules.cooldown(base,activeLevels(run),run.collectionBonuses?.cooldown||0,basic)*(type==='sword'&&run.cards.includes('C13')?.92:1);
}
const CONVERSION_DEV_FAMILIES=[
 {name:'원거리',icon:'➶',reach:170,damage:1.215,cooldown:1.5,color:'#FFD54A'},
 {name:'원거리 마법',icon:'✦',reach:165,damage:.9,color:'#B07AF0'},
 {name:'근거리 마법',icon:'◎',reach:75,damage:1.045,color:'#5FD6E0'},
 {name:'하이브리드',icon:'⚔',damage:1,color:'#B07AF0'}
];
const RANGED_MAGIC_SKILLS=[
 {skillName:'에너지볼',effect:'에너지볼을 포물선으로 던져 착탄 지점 반경 34에 피해를 줍니다.',impactRadius:34,color:'#be9bff'},
 {skillName:'비전 폭발',effect:'범위 피해를 받은 적에게 푸른 비전 폭발이 터집니다. 반경 34 · 일반 대비 피해 +5%.',impactRadius:34,color:'#71ddff'},
 {skillName:'별빛 낙하',effect:'별빛이 착탄하면 범위 피해를 받은 적에게 금빛 섬광이 터집니다. 반경 49 · 일반 대비 피해 +10%.',impactRadius:49,color:'#ffd387'}
];
const CONVERSION_DEV_GRADES=Object.fromEntries(CONVERSION_DEV_FAMILIES.flatMap((family,index)=>
 ['일반','희귀','전설'].map((grade,i)=>[index+':'+i,{...family,...(index===1?RANGED_MAGIC_SKILLS[i]:null),index,grade:i,label:index===1?RANGED_MAGIC_SKILLS[i].skillName:family.name+' · '+grade,damage:family.damage*(index===0?[1,1.15,1.25]:index===2?[1,1.10,1.25]:[1,1.05,1.1])[i]}])));
function conversionDevSpec(run){
 const spec=Object.hasOwn(CONVERSION_DEV_GRADES,run.collectionConversion)?CONVERSION_DEV_GRADES[run.collectionConversion]:null;
 const lvl=(run.ar90||(run.mode==='campaign'&&!run.r12Prototype))?run.ar91ConversionLevel:0;
 return spec&&lvl?{...spec,damage:spec.damage*AR91.power(lvl)}:spec;
}
const RANGED_SWING = {windup:.12, duration:.24, width:80, height:64, hands:[[29, 35], [24, 35], [19, 35], [19, 35], [24, 32], [55, 35], [54, 36], [48, 36]]};
function rangedReach(run,spec){
 return spec.reach*(run.cards.includes('C02')?1.25:1);
}
function rangedTarget(run,spec,preferredId){
 const living=targetEnemies(run).filter(e=>dist(e,run.hero)<=rangedReach(run,spec));
 return living.find(e=>e.id===preferredId)??living.sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];
}
const RANGED_BOLT_SPEED=540;
const RANGED_SPREAD=Math.PI/12;
function advanceRangedBolt(run,bolt,dt){
 const travel=Math.min(bolt.remaining,RANGED_BOLT_SPEED*dt);
 let first=null, firstDistance=Infinity;
 for(const enemy of targetEnemies(run)){
  const dx=enemy.x-bolt.x,dy=enemy.y-bolt.y;
  const along=dx*bolt.vx+dy*bolt.vy;
  const across=dx*bolt.vy-dy*bolt.vx;
  const radius=enemy.radius||8;
  if(Math.abs(across)>radius)continue;
  const half=Math.sqrt(radius*radius-across*across);
  const entry=Math.max(0,along-half);
  if(along+half<0||entry>travel)continue;
  if(entry<firstDistance||(entry===firstDistance&&enemy.id<first.id)){
   first=enemy;firstDistance=entry;
  }
 }
 if(first){
  hurtEnemy(run,first,rangedHitValue(run,first,bolt.damage),'collectionArrowHit');
  r7StampKunaiHit(run,first,bolt,Math.atan2(bolt.vy,bolt.vx));
  return false;
 }
 bolt.x+=bolt.vx*travel;bolt.y+=bolt.vy*travel;bolt.remaining-=travel;
 return bolt.remaining>1e-8;
}
function rangedSwingOrigin(hero,direction){
 const [handX,handY]=RANGED_SWING.hands[direction]??RANGED_SWING.hands[0];
 return {
  x:hero.x+handX-RANGED_SWING.width/2,
  y:hero.y+handY-RANGED_SWING.height*SPRITE_MANIFEST.sheets.hero_run.origin[1]
 };
}
const RANGED_MAGIC_IMPACT_DELAY=.35;
const MAGIC_CENTER_BONUS=.30;
const MELEE_SHIELD_POINTS=8, MELEE_SHIELD_DURATION=2;
const MELEE_MAGIC_SLAM_DELAY=.12, MELEE_MAGIC_WAVE_DURATION=.38;
const MAGIC_CLUSTER_MIN_HITS=3, MAGIC_CLUSTER_RADIUS=1.5, MAGIC_CLUSTER_DAMAGE=.60;
const ENERGY_BALL_FLIGHT=RANGED_MAGIC_IMPACT_DELAY-RANGED_SWING.windup;
function launchRangedArrow(run,p,spec){
 const main=p.kind==='primary';
 const target=main?targetEnemies(run).find(e=>e.id===p.targetId):rangedTarget(run,spec,p.targetId);
 const {x,y}=rangedSwingOrigin(run.hero,p.direction);
 if(target)ar98AddFx(run,{type:'ar98Muzzle',x,y,t:.06,life:.06,color:'#FFD54A'});
 if(target&&spec.grade===2){
  const aim=Math.atan2(target.y-y,target.x-x);
  const offsets=main?[0,-RANGED_SPREAD,RANGED_SPREAD]:[0];
  for(const offset of offsets){
   run.pendingStrikes.push({type:'collectionBolt',kind:p.kind,wing:offset!==0,r7Enhanced:p.kind==='burst',r7Second:p.kind==='double',x,y,
    vx:Math.cos(aim+offset),vy:Math.sin(aim+offset),
    remaining:rangedReach(run,spec)+Math.hypot(x-run.hero.x,y-run.hero.y),
    damage:p.damage*(offset===0?1:.4)});
  }
 }else if(target){
  run.pendingStrikes.push({type:'collectionArrow',kind:p.kind,r7Enhanced:p.kind==='burst',r7Second:p.kind==='double',x,y,
   targetId:target.id,damage:p.damage,in:Math.max(.06,dist(target,{x,y})/RANGED_BOLT_SPEED)});
 }
 if(!main||!target)return;
 if(run.cards.includes('C03')){
  run.pendingStrikes.push({...p,kind:'double',damage:p.damage*.6,releaseAt:run.playtime+.25});
 }
 if(run.cards.includes('C17')){
  const state=cardState(run);
  state.galeAttacks++;
  if(state.galeAttacks%3===0){
   run.pendingStrikes.push({...p,kind:'burst',damage:p.damage*.6,releaseAt:run.playtime+.08});
  }
 }
}
function isOperationalEliteOrBoss(enemy){
 return isEliteBossCardTarget(enemy)||['RIFT_BREAKER_R8','RIFT_RUSHER_R11','RIFT_ARCANIST_R11','RIFT_BULWARK_R11',ROOM12_BOSS].includes(enemy.type);
}
function rangedHitValue(run,enemy,damage){
 return damage*(run.cards.includes('C18')&&isOperationalEliteOrBoss(enemy)?1.2:1);
}
function basicAttack(run){
 const spec=conversionDevSpec(run);
 if(!spec)return swordAttack(run);
 const living=targetEnemies(run);
 const baseReach=spec.index===3?swordRadius(run):spec.reach+(spec.index===2&&spec.grade===2?17:0);
 const reach=baseReach*(spec.index===2&&run.cards.includes('C02')?1.15:1);
 const {x,y}=run.hero;
 const target=spec.index===0?rangedTarget(run,spec):living.filter(enemy=>dist(enemy,run.hero)<=reach+(spec.index===3?meleeTargetPad(enemy)+1e-8:0))
  .sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id)[0];
 if(!target)return 0;
 const aim=Math.atan2(target.y-y,target.x-x);
 run.hero.facing=aim;
 run.hero.attackFacing=aim;
 const damage=swordDamage(run,spec.index===0?1.2:1.4)*spec.damage;
 const direction=rev2FacingIndex(aim);
 if(spec.index!==0)ar98AddFx(run,{type:'ar98Muzzle',...rangedSwingOrigin(run.hero,direction),t:(spec.index===3?ENCHANTED_SLASH_WARNING:RANGED_SWING.windup)+.06,life:.06,color:spec.index===2?(spec.grade?'#F05A1E':'#5FD6E0'):'#B07AF0'});
 if(spec.index!==3&&countFinisherCast(run,'C25',FINISHER_STACK_LIMITS[BASIC_FINISHER_KINDS[spec.index]])){
  run.hero.attackFacing=aim;
  const kind=['pierce','meteor','earth'][spec.index];
  if(spec.index<2)run.hero.offhandSwing={at:run.playtime,direction};
  else run.hero.meleeMagicSlam={at:run.playtime,direction,sword:true};
  const radius=spec.index===1?spec.impactRadius*(run.cards.includes('C02')?1.25:1)*1.6:reach*1.5;
  if(kind==='meteor')finisherFx(run,'meteorFall',{x:target.x,y:target.y,radius});
  run.pendingStrikes.push({type:'finisherStrike',kind,releaseAt:run.playtime+(kind==='meteor'?.42:RANGED_SWING.windup),
   x:target.x,y:target.y,targetId:target.id,direction,angle:aim,damage,radius,reach});
  return 1;
 }
 if(spec.index===0||spec.index===1)run.hero.offhandSwing={at:run.playtime,direction};
 if(spec.index===0){
  run.pendingStrikes.push({type:'collectionWindup',kind:'primary',direction,targetId:target.id,damage,
   releaseAt:run.playtime+RANGED_SWING.windup});
 }else if(spec.index===1){
  const radius=spec.impactRadius*(run.cards.includes('C02')?1.25:1);
  const strike={type:'collectionBurst',in:RANGED_MAGIC_IMPACT_DELAY,x:target.x,y:target.y,radius,damage,targetId:target.id};
  if(spec.grade===0)strike.energyBall={direction,launchAt:run.playtime+RANGED_SWING.windup,impactAt:run.playtime+strike.in};
  run.pendingStrikes.push(strike);
 }else if(spec.index===2){
  run.hero.meleeMagicSlam={at:run.playtime,direction};
  run.pendingStrikes.push({type:'collectionSlam',in:MELEE_MAGIC_SLAM_DELAY,radius:reach,damage});
 }else{
  run.hero.attackAnim=.5;
  const empowered=run.cards.includes('C17')&&++cardState(run).galeAttacks%3===0;
  run.pendingStrikes.push({type:'collectionEnchantedWindup',in:ENCHANTED_SLASH_WARNING,radius:reach,angle:aim,damage,
   halfArc:empowered?75*Math.PI/180:SWORD_HALF_ARC,targets:empowered?5:CONFIG.weapons.sword.targets});
 }
 return 1;
}
function resolveFinisherStrike(run,p){
 const hero=run.hero;
 if(hero.hp<=0)return;
 const {kind}=p;
 const living=targetEnemies(run);
 if(kind==='storm'){
  hero.attackFacing=p.angle;
  const radius=swordRadius(run);
  for(const e of living.filter(e=>swordInFront(hero,e,radius,p.angle,55*Math.PI/180))
   .sort((a,b)=>dist(a,hero)-dist(b,hero)||a.id-b.id).slice(0,CONFIG.weapons.sword.targets)){
   hurtEnemy(run,e,swordHitValue(run,e,.77),'sword',false,1,true);
  }
  finisherFx(run,kind,{x:hero.x,y:hero.y,angle:p.angle,radius,index:p.index});
 }else if(kind==='pierce'){
  const origin=rangedSwingOrigin(hero,p.direction);
  const destination=living.find(e=>e.id===p.targetId)??p;
  const angle=Math.atan2(destination.y-origin.y,destination.x-origin.x);
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const length=p.reach+dist(origin,hero);
  const hits=living.map(e=>{
   const x=e.x-origin.x,y=e.y-origin.y;
   const offset=Math.abs(x*dy-y*dx);
   const reach=e.radius+3;
   const projection=x*dx+y*dy;
   const half=Math.sqrt(Math.max(0,reach*reach-offset*offset));
   return {e,offset,reach,first:projection-half,last:projection+half};
  }).filter(hit=>hit.offset<=hit.reach&&hit.last>=0&&hit.first<=length)
   .sort((a,b)=>a.first-b.first||a.e.id-b.e.id).slice(0,4);
  finisherFx(run,kind,{...origin,angle,radius:length,hits:hits.map(({e})=>({x:e.x,y:e.y}))});
  hits.forEach(({e},i)=>hurtEnemy(run,e,rangedHitValue(run,e,p.damage),'collectionArrowHit',false,i===0?6.16:2.8,true));
 }else if(kind==='meteor'||kind==='earth'){
  const origin=kind==='meteor'?p:hero;
  for(const e of living){
   const distance=dist(e,origin);
   if(distance>p.radius)continue;
   const multiplier=kind==='earth'?3.8:distance<=p.radius*.45?6.38:3.19;
   hurtEnemy(run,e,rangedHitValue(run,e,p.damage),'collectionHit',false,multiplier,true);
   if(kind==='earth'&&!e.dead&&!isOperationalEliteOrBoss(e)){
    const angle=Math.atan2(e.y-hero.y,e.x-hero.x);
    const x=clamp(e.x+Math.cos(angle)*28,e.radius,960-e.radius);
    const y=clamp(e.y+Math.sin(angle)*28,e.radius,960-e.radius);
    if(!pointBlocked(run,{x,y},e.radius)){e.x=x;e.y=y;}
   }
  }
  const contact=kind==='earth'?{x:[1,-1,-1,-1,-1,1,1,1][p.direction]*27,y:3}:null;
  finisherFx(run,kind,{x:origin.x,y:origin.y,radius:p.radius,contact});
 }else if(kind==='thunder'){
  const target=living.find(e=>e.id===p.targetId);
  finisherFx(run,kind,{x:target?.x??p.x,y:target?.y??p.y});
  if(target)hurtEnemy(run,target,p.damage,'lightningFinisher',false,1,true);
 }
}
function fillFinisherShape(ctx,points,color){
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.closePath();
 ctx.fillStyle=color;
 ctx.fill();
}
function drawFinisherFire(ctx,r,age,low){
 const advance=Math.min(1,age*4.2);
 const spread=Math.PI*.325;
 const tongues=low?7:11;
 ctx.save();
 ctx.globalAlpha*=Math.min(1,.35+age*11)*(1-.65*age);
 for(let i=0;i<tongues;i++){
  const interval=i/(tongues-1)*2-1;
  const flicker=Math.sin(i*5.2+age*23);
  const a=interval*spread;
  const end=r*(.81+.14*Math.cos(i*8.754+age*8))*advance;
  const start=end*Math.max(0,(age-.22)*.8);
  const width=(12+9*(1-Math.abs(interval)))*(1-.40*age);
  ctx.save();
  ctx.rotate(a);
  for(const [scale,length,color] of [[1,1,'#832720'],[.83,.97,'#f44816'],[.54,.91,'#ff9b22'],[.25,.75,'#fff3ae']]){
   const tip=end*length,w=width*scale,bend=flicker*w*.6;
   ctx.beginPath();ctx.moveTo(start,0);
   ctx.bezierCurveTo(tip*.36,-w*.38,tip*.52,-w*1.68,tip*.71,-w*.76+bend);
   ctx.quadraticCurveTo(tip*.85,-w*.33+bend,tip,bend-w*.64);
   ctx.bezierCurveTo(tip*.89,w*.12+bend,tip*.83,w*1.1,tip*.61,w*.78);
   ctx.quadraticCurveTo(tip*.46,w*.54,start,0);
   ctx.fillStyle=color;ctx.fill();
  }
  ctx.restore();
 }
 for(let i=0;i<(low?16:42);i++){
  const a=Math.sin(i*15.6)*spread;
  const d=r*(.27+.68*(i%13)/12)*Math.min(1,age*2.8);
  const x=Math.cos(a)*d,y=Math.sin(a)*d;
  ctx.fillStyle=i%3?'#ff7626':'#fff0a1';
  ctx.fillRect(x,y,i%4+2,i%2+2);
 }
 ctx.restore();
}
function drawFinisherEarth(ctx,r,age,contact,low){
 const [x,y]=[contact?.x??0,contact?.y??0];
 const rupture=Math.min(1,.12+age*4.8);
 const density=low?8:14;
 for(let i=0;i<density;i++){
  const angle=i*Math.PI*2/density+.12*Math.sin(i*7);
  const distance=r*(.56+.37*(i%5)/4)*rupture;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  const endX=dx*distance,endY=dy*distance;
  const midX=x+(endX-x)*.54-dy*7,midY=y+(endY-y)*.54+dx*7;
  const crack=[[x,y],[midX-dx*9,midY-dy*9],[midX,midY],[endX,endY],
   [midX+dy*3,midY-dx*3],[x+dy*2,y-dx*2]];
  fillFinisherShape(ctx,crack,'#291d19');
  ctx.strokeStyle=age<.38?'#ffad52':'#bd6b39';
  ctx.lineWidth=age<.22?2:1;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo((x+midX)*.5+dy*4,(y+midY)*.5-dx*4);
  ctx.lineTo(midX,midY);ctx.lineTo((midX+endX)*.5-dy*4,(midY+endY)*.5+dx*4);ctx.lineTo(endX,endY);
  ctx.moveTo(midX,midY);ctx.lineTo(midX+dx*distance*.21-dy*12,midY+dy*distance*.21+dx*12);
  ctx.stroke();
 }
 for(let i=0;i<density;i++){
  const phase=clamp((age-.07-(i%4)*.028)*1.45,0,1);
  if(phase===0)continue;
  const angle=i*Math.PI*2/density+.23;
  const d=r*(.33+.35*(i%7)/6)+phase*12;
  const bx=Math.cos(angle)*d,by=Math.sin(angle)*d;
  const height=(17+i%5*7)*Math.sin(phase*Math.PI);
  const width=7+i%4*2,w=width;
  const pale=i%2?'#ab8c69':'#95816e';
  ctx.save();
  ctx.translate(bx,by);
  ctx.globalAlpha*=1-phase*.7;
  for(let j=0;j<(low?2:4);j++){
   const spread=(phase*20+4)*(j-1.5)/1.5;
   const size=4+(j%3)*3+phase*6;
   fillFinisherShape(ctx,[[spread-size,1],[spread-size*.7,-size*.62],[spread+size*.15,-size],
                         [spread+size,-size*.45],[spread+size*.9,2],[spread,4]],j%2?'#ae8761':'#80654e');
  }
  fillFinisherShape(ctx,[[-w,0],[-w*.65,-height*.7],[w*.2,-height],[w,-height*.53],[w*.6,2]],'#302a29');
  fillFinisherShape(ctx,[[-w,0],[-w*.65,-height*.7],[w*.2,-height],[-w*.03,-height*.26]],pale);
  fillFinisherShape(ctx,[[w*.2,-height],[w,-height*.53],[w*.6,2],[-w*.03,-height*.26]],'#554741');
  ctx.restore();
 }
 const flash=1-Math.min(1,age*5);
 if(flash>0){
  ctx.save();ctx.globalAlpha*=flash;
  for(let i=0;i<8;i++){
   ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/4);
   fillFinisherShape(ctx,[[0,-4],[13+17*age,0],[0,4]],i%2?'#ffd277':'#fff0c7');
   ctx.restore();
  }
  ctx.restore();
 }
}

function drawFinisherStorm(ctx,r,age,index,low){
 const final=index===4;
 const spread=55*Math.PI/180;
 const direction=index%2?-1:1;
 const edge=Math.min(1,.28+age*3.9);
 const stretch=r*(.85+.15*edge);
 const amplitude=final?20:13;
 const ribbons=low?2:3;
 for(let trail=ribbons-1;trail>=0;trail--){
  const sweep=Math.max(.12,edge-trail*.15);
  const radius=stretch*(1-trail*.135);
  const begin=-spread;
  const end=begin+2*spread*sweep;
  for(const [scale,color] of [[1,'#1c5b88'],[.74,'#49dbff'],[.34,'#efffff']]){
   const sides=[[],[]];
   for(let i=0;i<=24;i++){
    const t=i/24,a=(begin+(end-begin)*t)*direction;
    const taper=Math.sin(Math.PI*t)**.8;
    const width=amplitude*(.4+.6*t)*taper*scale/(1+trail*.4);
    const center=radius*(.88+.12*t);
    sides[0].push([Math.cos(a)*(center+width*.26),Math.sin(a)*(center+width*.26)]);
    sides[1].push([Math.cos(a)*(center-width),Math.sin(a)*(center-width)]);
   }
   ctx.save();ctx.globalAlpha*=trail?(.52/trail):1;
   fillFinisherShape(ctx,sides[0].concat(sides[1].reverse()),color);
   ctx.restore();
  }
 }
 for(let i=0;i<(low?6:16);i++){
  const a=(i%11/10*2-1)*spread;
  const distance=stretch*(.84+.12*(i%4))+age*14;
  ctx.fillStyle=i%3?'#69daf2':'#efffff';
  ctx.fillRect(Math.cos(a)*distance,Math.sin(a)*distance,i%3+1,i%2+1);
 }
}
function drawFinisherPierce(ctx,fx,r,age,low){
 const pulse=Math.max(0,1-age*3.2);
 ctx.rotate(fx.angle);
 for(const [width,color] of [[10,'#9d411d'],[5,'#ffac2b'],[2,'#fff7cc']]){
  const w=width*(.22+.78*pulse);
  fillFinisherShape(ctx,[[0,0],[r*.12,-w],[r*.72,-w*.55],[r,0],[r*.72,w*.55],[r*.12,w]],color);
 }
 ctx.rotate(-fx.angle);
 fx.hits.forEach((hit,i)=>{
  const size=(i?19:34)*(1+age*.38);
  const spokes=low?6:i?8:12;
  ctx.save();ctx.translate(hit.x-fx.x,hit.y-fx.y);
  ctx.rotate(fx.angle);
  ctx.globalAlpha*=Math.max(0,1-age*1.7);
  for(let j=0;j<spokes;j++){
   const a=j*Math.PI*2/spokes;
   const length=size*(j%3===0?1:.62)*(1+.16*Math.sin(j*2.4));
   const x=Math.cos(a),y=Math.sin(a);
   const w=j%2?1.2:2.6;
   fillFinisherShape(ctx,[[-y*w,x*w],[x*length,y*length],[y*w,-x*w],[-x*4,-y*4]],'#e58420');
   fillFinisherShape(ctx,[[-y*w*.46,x*w*.46],[x*length*.82,y*length*.82],[y*w*.46,-x*w*.46],[0,0]],'#fff2a4');
  }
  ctx.fillStyle='#fffce7';
  ctx.fillRect(-3,-3,6,6);
  ctx.restore();
 });
}

