/* ROOM10 production gameplay adapter. AR-65: current room and monster balance approved; behavior and legacy development branch unchanged. */
(function(){
'use strict';
const defs={
 ABYSS_STALKER_R10:{name:'심연 추적자',hp:81,damage:15,speed:93,interval:1.65,windup:.25,radius:17,range:31},
 VOID_WATCHER_R10:{name:'공허 주시자',hp:111,damage:14,speed:40,interval:2.35,windup:.65,radius:21,range:260,projectileSpeed:221},
 RIFT_EXECUTIONER_R10:{name:'균열 집행관',hp:620,damage:24,speed:50,interval:3,windup:.7,radius:25,range:38,dashSpeed:200,dashDistance:140,dashRecover:.4,dashMin:50,dashMax:190}
};
Object.assign(CONFIG.foes,defs);
if(CONFIG.rooms.length===9){
 CONFIG.rooms.push({name:'심연 균열 하층',subtitle:'심연 하층의 첫 관문',chapter:2,timerLimit:90,
  waves:[{at:0,ABYSS_STALKER_R10:7,VOID_WATCHER_R10:2},
         {at:15,ABYSS_STALKER_R10:7,VOID_WATCHER_R10:2},
         {at:30,ABYSS_STALKER_R10:7,VOID_WATCHER_R10:2,RIFT_EXECUTIONER_R10:1}],scheduled:28});
}
const R10TYPE=new Set(Object.keys(defs));
const prevRoom08=isRoom08Enemy;
isRoom08Enemy=function(type){return R10TYPE.has(type)||prevRoom08(type);};
const oldAi=room08EnemyAI;
room08EnemyAI=function(run,e,dt){if(R10TYPE.has(e.type))return room10AI(run,e,dt);return oldAi(run,e,dt);};
// Directly exercise the shipped spawn scheduler (six per tick) and edge safety.
// Both floating and ground monsters must respect c.radius, not render bounds.
// Preserve the shipped projectile damage/collision; append ONLY a cosmetic watcher hit VFX.
const previousProjectiles=updateProjectiles;
updateProjectiles=function(run,dt){
 const before=run.projectiles.filter(p=>p.type==='r10WatcherBolt').map(p=>({p,x:p.x,y:p.y,vx:p.vx,vy:p.vy,radius:p.radius}));
 const hitsBefore=run.heroHits;
 previousProjectiles(run,dt);
 if(run.heroHits>hitsBefore){
  for(const b of before){
   if(run.projectiles.includes(b.p))continue;
   const q={x:b.x+b.vx*dt,y:b.y+b.vy*dt};
   if(dist(run.hero,q)<=b.radius+12+1){fx(run,'watcherHit',q.x,q.y,.42);break;}
  }
 }
 // Draw cosmetic fading particles only when a projectile expires or leaves the field.
 for(const b of before){
  if(run.projectiles.includes(b.p))continue;
  const p=b.p;
  const missed=dist(run.hero,p)>b.radius+15;
  if(missed && (p.t<=0||p.x<64||p.x>896||p.y<64||p.y>896)){
    fx(run,'watcherFade',clamp(p.x,64,896),clamp(p.y,64,896),.36);
  }
 }
};
const oldClear=clearRoom;
clearRoom=function(run){if(run.room===9){
 run.finalResult='ROOM10_DEVELOPMENT_COMPLETE';
 finish(run,true,run.startRoomIndex===9?'10룸 개발 테스트 완료 · 보상 미지급':'10룸 클리어');
 return;
 }return oldClear(run);};
function fx(run,name,x,y,time=.36){if(run.effects.length<64)run.effects.push({type:'room10Vfx',name,x,y,t:time,life:time});}
function room10AI(run,e,dt){
 const c=CONFIG.foes[e.type],h=run.hero;
 if(e.type==='ABYSS_STALKER_R10'){
  e.attackCd-=dt;
  if(e.windup>0){e.windup=Math.max(0,e.windup-dt);
   if(e.windup<=0){
    if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e);
    if(dist(e,h)<=c.range+6){hurtHero(run,c.damage,e.type);fx(run,'claw',h.x,h.y,.28);}
   }return;}
  if(e.attackCd<=0&&dist(e,h)<=c.range){e.windup=c.windup;e.attackCd=c.interval;return;}
  const d=dist(e,h),dx=h.x-e.x,dy=h.y-e.y,l=d||1,side=e.id%2===0?1:-1;
  const p=d>110?{x:clamp(h.x-dy/l*side*65,80,880),y:clamp(h.y+dx/l*side*65,80,880)}:h;
  steer(run,e,p,c.speed*dt,Math.min(c.radius,20));return;
 }
 if(e.type==='VOID_WATCHER_R10'){
  e.attackCd-=dt;
  if(e.windup>0){const ray=AR100Ranged.watcherRay(e);e.windup=Math.max(0,e.windup-dt);
   if(e.windup<=0){const target=e.sentryAim||{x:h.x,y:h.y},dx=target.x-e.x,dy=target.y-e.y,len=Math.hypot(dx,dy)||1;
    run.projectiles.push({x:e.x,y:e.y,vx:c.projectileSpeed*dx/len,vy:c.projectileSpeed*dy/len,radius:9,damage:c.damage,t:3.5,life:3.5,type:'r10WatcherBolt'});
    if(ray)AR100Ranged.bind(run.projectiles.at(-1),ray.length);
    if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(dy,dx));
    fx(run,'watcherShot',e.x,e.y,.26);e.sentryAim=null;
   }return;
  }
  const d=dist(e,h);
  if(e.attackCd<=0&&d<=c.range){e.windup=c.windup;e.attackCd=c.interval;e.sentryAim={x:h.x,y:h.y};return;}
  if(d>240)steer(run,e,h,c.speed*dt,Math.min(c.radius,20));
  else if(d<170){const delta=direction(h,e);steer(run,e,{x:clamp(e.x+delta.x*120,85,875),y:clamp(e.y+delta.y*120,85,875)},c.speed*dt,Math.min(c.radius,20));}
  return;
 }
 if(e.type==='RIFT_EXECUTIONER_R10'){
  e.r8State??='approach';e.dashRemaining??=0;e.dashHit??=false;e.dashRecover??=0;
  if(e.r8State==='recover'){e.dashRecover=Math.max(0,e.dashRecover-dt);if(e.dashRecover<=0){e.r8State='approach';e.attackCd=c.interval;}return;}
  if(e.r8State==='warn'){e.windup=Math.max(0,e.windup-dt);if(e.windup<=0){e.r8State='dash';e.dashRemaining=c.dashDistance;e.dashHit=false;if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(e.dashVector?.y||0,e.dashVector?.x||1));}return;}
  if(e.r8State==='dash'){
   const stepLength=Math.min(c.dashSpeed*dt,e.dashRemaining),dx=e.dashVector?.x||1,dy=e.dashVector?.y||0;
   const dest={x:clamp(e.x+dx*stepLength,64+c.radius,896-c.radius),y:clamp(e.y+dy*stepLength,64+c.radius,896-c.radius)};
   if(pointBlocked(run,dest,c.radius))e.dashRemaining=0;
   else{
    const previous={x:e.x,y:e.y};e.x=dest.x;e.y=dest.y;
    if(!e.dashHit){const vx=e.x-previous.x,vy=e.y-previous.y,d2=vx*vx+vy*vy;
     const t=d2?clamp(((h.x-previous.x)*vx+(h.y-previous.y)*vy)/d2,0,1):0;
     if(Math.hypot(h.x-previous.x-vx*t,h.y-previous.y-vy*t)<=c.radius+15){e.dashHit=true;if(hurtHero(run,c.damage,'RIFT_EXECUTIONER_R10'))fx(run,'eliteImpact',h.x,h.y,.34);}
    }
    e.dashRemaining-=Math.hypot(e.x-previous.x,e.y-previous.y);
   }
   if(e.dashRemaining<=1e-5||dest.x<=64+c.radius||dest.x>=896-c.radius||dest.y<=64+c.radius||dest.y>=896-c.radius){e.r8State='recover';e.dashRecover=c.dashRecover;}
   return;
  }
  e.attackCd-=dt;const d=dist(e,h);
  if(e.attackCd<=0&&d>=c.dashMin&&d<=c.dashMax){e.dashVector=direction(e,h);e.windup=c.windup;e.r8State='warn';e.dashHit=false;return;}
  if(d<c.dashMin){const v=direction(h,e);steer(run,e,{x:clamp(e.x+v.x*85,75,885),y:clamp(e.y+v.y*85,75,885)},c.speed*dt,c.radius);}
  else if(d>c.dashMax)steer(run,e,h,c.speed*dt,c.radius);
 }
}
globalThis.AUTO_ROOM10_ADAPTER={version:'ROOM10_C20_DEV_REVIEW9_20261111',definitions:defs,roomIndex:9,
 manifestPath:'ROOM10_INTEGRATED_VISUAL_MANIFEST.json',
 safeRewardPolicy:'ROOM10_NO_CURRENCY_GRANT',
 enableDirectTest:true};
})();


window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_idle.png"]="./assets/png/88793c5d20fdae7a45847e85ff41d27a76c87b91587535fe90f57a2940e0872e.webp";
window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_walk.png"]="./assets/png/b1ae054de1cee387bd35dff39cff14d7d88c80fc4918b904f98d253b805b4f1b.webp";
window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_attack.png"]="./assets/png/d26f4df834fab38316ca7007a1c487b4a60ac1ee339714a31b65f759427442ac.webp";
window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_dash.png"]="./assets/png/a37b4493c71a7447e028976fbb11210410bbba986b9747d6d182bffef4376c9c.webp";
window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_hit.png"]="./assets/png/3e4dd6ace8349ab9ba0231b85c7f609397de74417773881195b862e031ec53f6.webp";
window.__EMBED_ASSETS["assets/sprites/room11/rift_rusher_death.png"]="./assets/png/ec55695ce9906d4a4827c3a53497ff3a340eeb7f867bed2ee773a02c56ab347d.webp";


/* ROOM11 Rift Rusher gameplay and visual adapter in production. Retains legacy development save behavior. */
(function(){
 const TYPE='RIFT_RUSHER_R11';
 const SPEC=Object.freeze({
  hp:105,damage:17,speed:93,interval:1.40,windup:.20,radius:17,range:31,
  dashWarning:.40,dashDistance:95,dashSpeed:210,dashRecover:.45,
  dashMin:60,dashMax:165,dashDamage:20,dashCooldown:6.5,
  dashGlobalInterval:2.5
 });
 // These figures except basic interval and windup are development-test suggestions.
 CONFIG.foes[TYPE]=Object.freeze({name:'균열 돌격병 · DEV',hp:SPEC.hp,damage:SPEC.damage,speed:SPEC.speed,
 interval:SPEC.interval,windup:SPEC.windup,radius:SPEC.radius,range:SPEC.range,
 dashDistance:SPEC.dashDistance,dashSpeed:SPEC.dashSpeed,dashRecover:SPEC.dashRecover,
 dashMin:SPEC.dashMin,dashMax:SPEC.dashMax});
 if(CONFIG.rooms.length===10)CONFIG.rooms.push({name:'균열 성채 · 돌격병 시험',
 subtitle:'균열을 지키는 파수꾼',chapter:2,
 timerLimit:90,waves:[{at:0,RIFT_RUSHER_R11:8},{at:20,RIFT_RUSHER_R11:8},{at:40,RIFT_RUSHER_R11:8}],scheduled:24});
 const previousIsRoom08Enemy=isRoom08Enemy;
 isRoom08Enemy=function(type){return type===TYPE||previousIsRoom08Enemy(type);};
 const previousRoom08AI=room08EnemyAI;
 room08EnemyAI=function(run,e,dt){if(e.type===TYPE)return room11AI(run,e,dt);return previousRoom08AI(run,e,dt);};
 const previousClear=clearRoom;
 clearRoom=function(run){if(run.room===10){
    if(run.scene!=='COMBAT')return;
    run.lastRoomCrystal=0;
    // AR-65: only legacy saves can supply r11DevMode=true; it suppresses the room 11 clear reward and blocks room 12 entry.
    if(!run.r11DevMode)roomCrystalReward(run);
    run.finalResult=run.r11DevMode?'ROOM11_3MONSTER_DEV_TEST_COMPLETE':'ROOM11_COMPLETE';
    finish(run,true,run.r11DevMode?'11룸 3종 혼합 DEV 테스트 완료 · 보상 없음':'부패한 균열 성채 클리어');return;
 }return previousClear(run);};
 function r11Global(run){return run.r11State||(run.r11State={active:null,lastAt:-999,starts:0});}
 function endDash(run,e){const g=r11Global(run);if(g.active===e.id)g.active=null;
   e.r11State='recover';e.r11Recover=SPEC.dashRecover;e.windup=0;e.attackCd=SPEC.interval;
   e.r11DashReadyAt=Math.max(e.r11DashReadyAt||0,run.roomTimer+SPEC.dashCooldown);}
 function nextDashAllowed(run,e,g,d){return g.active===null&&run.roomTimer-g.lastAt>=SPEC.dashGlobalInterval&&
   run.roomTimer>=(e.r11DashReadyAt||0)&&d>=SPEC.dashMin&&d<=SPEC.dashMax;}
 function room11AI(run,e,dt){const h=run.hero,c=run.mode==='tower'?{...SPEC,...enemyConfig(run,e.type)}:SPEC,g=r11Global(run);
   if(g.active!==null&&!run.enemies.some(x=>x.id===g.active&&!x.dead&&x.hp>0&&['dash_warn','dash'].includes(x.r11State)))g.active=null;
   e.r11State??='approach';e.r11DashReadyAt??=run.roomTimer+2.2+(e.id%6)*.3;
   const d=dist(e,h);
   if(e.r11State==='recover'){
     e.r11Recover=Math.max(0,(e.r11Recover||0)-dt);
     if(e.r11Recover<=0)e.r11State='approach';return;
   }
   if(e.r11State==='basic_warn'){
     e.attackCd-=dt;
     e.windup=Math.max(0,e.windup-dt);
     if(e.windup<=0){if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e);if(dist(e,h)<=c.range+6&&hurtHero(run,c.damage,TYPE))ROOM11_VFX.emit(run,TYPE,h.x,h.y,'impact');
        e.r11State='approach';}return;
   }
   if(e.r11State==='dash_warn'){
     e.windup=Math.max(0,e.windup-dt);
     if(e.windup<=0){e.r11State='dash';e.r11DashRemaining=c.dashDistance;e.r11DashHit=false;if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(e.r11DashVector?.y??0,e.r11DashVector?.x??1));}return;
   }
   if(e.r11State==='dash'){
     const dx=e.r11DashVector?.x??1,dy=e.r11DashVector?.y??0;
     const step=Math.min(c.dashSpeed*dt,e.r11DashRemaining||0);
     const start={x:e.x,y:e.y},to={x:clamp(e.x+dx*step,64+c.radius,896-c.radius),y:clamp(e.y+dy*step,64+c.radius,896-c.radius)};
     if(pointBlocked(run,to,c.radius)||lineBlocked(run,start,to,c.radius)){
       endDash(run,e);return;
     }
     e.x=to.x;e.y=to.y;
     if(!e.r11DashHit){
       const vx=to.x-start.x,vy=to.y-start.y,len2=vx*vx+vy*vy;
       const t=len2?clamp(((h.x-start.x)*vx+(h.y-start.y)*vy)/len2,0,1):0;
       if(Math.hypot(h.x-start.x-vx*t,h.y-start.y-vy*t)<=c.radius+15){
         e.r11DashHit=true;if(hurtHero(run,c.dashDamage,TYPE))ROOM11_VFX.emit(run,TYPE,h.x,h.y,'impact');
       }
     }
     e.r11DashRemaining-=Math.hypot(e.x-start.x,e.y-start.y);
     if(e.r11DashRemaining<=1e-5||to.x<=64+c.radius||to.x>=896-c.radius||to.y<=64+c.radius||to.y>=896-c.radius)endDash(run,e);
     return;
   }
   e.attackCd-=dt;
   if(nextDashAllowed(run,e,g,d)){
     e.r11State='dash_warn';e.windup=c.dashWarning;
     e.r11DashVector=direction(e,h);e.r11DashHit=false;
     g.active=e.id;g.lastAt=run.roomTimer;g.starts++;
     e.attackCd=c.interval;return;
   }
   if(e.attackCd<=0&&d<=c.range){e.r11State='basic_warn';e.windup=c.windup;e.attackCd=c.interval;return;}
   if(d>c.range-1)steer(run,e,h,c.speed*dt,c.radius);
 }
 const frames=Object.freeze({idle:6,walk:8,attack:8,dash:6,hit:4,death:8});
 const previewFps=Object.freeze({idle:8,walk:11,attack:11,dash:12,hit:10,death:8});
 const artImages={};
 Object.keys(frames).forEach(name=>{const path='assets/sprites/room11/rift_rusher_'+name+'.png';
   const img=new Image();AR60Assets.register(img, window.__EMBED_ASSETS[path]||'./'+path);artImages[name]=img;
 });
 function ready(name){const im=artImages[name];return !!im?.complete&&im.naturalHeight===128&&im.naturalWidth===128*frames[name];}
 function clip(e,run){
  if(e.hitFlash>0)return {name:'hit',frame:Math.min(3,Math.floor((.08-e.hitFlash)/.08*4))};
  if(e.r11State==='dash_warn')return {name:'dash',frame:0};
  if(e.r11State==='dash')return {name:'dash',frame:Math.min(5,Math.floor((95-(e.r11DashRemaining||0))/95*6))};
  if(e.r11State==='basic_warn')return {name:'attack',frame:Math.min(7,Math.floor((.2-e.windup)/.2*8))};
  if(e.r11State==='recover')return {name:'idle',frame:0};
  const moving=dist(e,run.hero)>SPEC.range;
  const name=moving?'walk':'idle';return {name,frame:Math.floor(run.roomTimer*previewFps[name]+e.id*.21)%frames[name]};
 }
 function drawCell(ctx,name,index,size){if(!ready(name))return false;
   ctx.imageSmoothingEnabled=false;ctx.drawImage(artImages[name],Math.max(0,Math.min(index,frames[name]-1))*128,0,128,128,0,0,size,size);return true;}
 const r11Visual={has:type=>type===TYPE,ready,frames,
   enemy(ctx,e,run,size){const s=clip(e,run);ctx.save();
     const face=e.r11State==='dash_warn'||e.r11State==='dash'?(e.r11DashVector?.x||1):(run.hero.x-e.x);
     if(face<-.1){ctx.translate(size,0);ctx.scale(-1,1);}
     const ok=drawCell(ctx,s.name,s.frame,size);ctx.restore();return ok;
   },
   death(ctx,fx){const age=Math.max(0,(fx.life||1)-fx.t),idx=Math.min(7,Math.floor(age/Math.max(.001,fx.life||1)*8));
     const size=100;ctx.save();ctx.translate(fx.x-size/2,fx.y-size*.91);
     ctx.globalAlpha=Math.min(1,Math.max(.1,fx.t/.25));drawCell(ctx,'death',idx,size);ctx.restore();return true;
   },
   drawWarnings(ctx,run){if(run.room!==10||run.scene!=='COMBAT')return;
     for(const e of run.enemies){if(e.type!==TYPE||e.dead||e.hp<=0||e.windup<=0)continue;
       const c=SPEC,p=e.r11State==='dash_warn'?Math.min(1,(c.dashWarning-e.windup)/c.dashWarning):Math.min(1,(c.windup-e.windup)/c.windup);
       ctx.save();ctx.globalAlpha=.82;ctx.strokeStyle='#ff4a62';ctx.fillStyle='rgba(240,43,67,.25)';ctx.lineWidth=3;
       if(e.r11State==='dash_warn'){
         const d=e.r11DashVector||{x:1,y:0},x2=e.x+d.x*c.dashDistance,y2=e.y+d.y*c.dashDistance;
         ctx.lineWidth=2*(c.radius+15);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(x2,y2);ctx.stroke();
         ctx.lineWidth=3;ctx.strokeStyle='#ff9a9a';ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(x2,y2);ctx.stroke();
       }else if(e.r11State==='basic_warn'){
         ctx.beginPath();ctx.arc(e.x,e.y,c.range+6,0,Math.PI*2);ctx.fill();ctx.stroke();
       }
       ctx.globalAlpha=.5+p*.5;ctx.restore();
     }
   },
   quality(){return Object.fromEntries(Object.keys(frames).map(k=>[k,{loaded:ready(k),frames:frames[k]}]));}
 };
 globalThis.ROOM11_RUSHER=Object.freeze({TYPE,SPEC,roomIndex:10,visual:r11Visual,r11Global,AI:room11AI,room11Only:true,
 balanceApproval:'PROVISIONAL_EXCEPT_BASIC_1_40_AND_0_20'});
})();


window.__EMBED_ASSETS["assets/room11/rift_rusher_idle.png"]="./assets/png/88793c5d20fdae7a45847e85ff41d27a76c87b91587535fe90f57a2940e0872e.webp";
window.__EMBED_ASSETS["assets/room11/rift_rusher_walk.png"]="./assets/png/b1ae054de1cee387bd35dff39cff14d7d88c80fc4918b904f98d253b805b4f1b.webp";
window.__EMBED_ASSETS["assets/room11/rift_rusher_attack.png"]="./assets/png/d26f4df834fab38316ca7007a1c487b4a60ac1ee339714a31b65f759427442ac.webp";
window.__EMBED_ASSETS["assets/room11/rift_rusher_dash.png"]="./assets/png/a37b4493c71a7447e028976fbb11210410bbba986b9747d6d182bffef4376c9c.webp";
window.__EMBED_ASSETS["assets/room11/rift_rusher_hit.png"]="./assets/png/3e4dd6ace8349ab9ba0231b85c7f609397de74417773881195b862e031ec53f6.webp";
window.__EMBED_ASSETS["assets/room11/rift_rusher_death.png"]="./assets/png/ec55695ce9906d4a4827c3a53497ff3a340eeb7f867bed2ee773a02c56ab347d.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_idle.png"]="./assets/png/4eef1d156fc33cab8882d135ade136904b6bc9715fd51e223b212ea99d4cd3f9.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_walk.png"]="./assets/png/6391a1c431d89599aed2d344f982b433c6dcf4c56516fc6e02b75de9cfd89637.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_cast.png"]="./assets/png/8f2cecbdf2ba41634dd1071393e71e5484ff9b628f6955f2a985eb3d4557e243.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_attack.png"]="./assets/png/c5e7f4828d540db36665cb9dc6c713d9a28c2ae69a6775171b93e3e722bfb9ef.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_hit.png"]="./assets/png/4f2fd7028234b68d8673a11aab7d24382e5673f71eea68268d045fdd1adc1e5e.webp";
window.__EMBED_ASSETS["assets/room11/rift_arcanist_death.png"]="./assets/png/c873a50c2b4493003945b6f9d7df233db24e7ce6dbd71e027c36dc7ea79c0bf8.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_idle.png"]="./assets/png/63fbbaf5ae1e25a74c770bd0b3e0d67d539cc100dc0df969e1766293ad506c60.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_walk.png"]="./assets/png/52bc13189bf3b4534f055e676a31cbeef7979572de0ce7cb9f652b73b539299a.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_attack.png"]="./assets/png/135e9f4ac4feeb027f8931b50cdee155ff4a6588e3a77075a6ac3d30802a3551.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_charge.png"]="./assets/png/fa63be3228225d314010c9c9425df0a428810b0aab0582dff5a73c0d5539ab5b.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_hit.png"]="./assets/png/830a315ae6bbf35d245af3dcc8b31c26ad1e1743ebd4aaddc8ac9a6bd014ac01.webp";
window.__EMBED_ASSETS["assets/room11/rift_bulwark_death.png"]="./assets/png/987c885ce2eedc8a638ed61d2a4bc2f06f0fe9cde871506506e4c85872a54599.webp";
window.__EMBED_ASSETS["assets/room11/rift_citadel_environment_DRAFT_960.png"]="./assets/png/c021b9c9a0bd5a074b85c25ee9d6a02393e29969295fb4c74bed95aa12c6f2e8.webp";


/* ROOM11 production three-monster adapter. AR-65 approves the current balance and legacy three-wave restore. */
(function(){
'use strict';
const R='RIFT_RUSHER_R11',A='RIFT_ARCANIST_R11',B='RIFT_BULWARK_R11';
const TYPES=[R,A,B];
const DEV={
 [A]:{hp:98,damage:10,speed:58,interval:2.25,windup:.68,radius:16,range:285,projectileSpeed:194},
 [B]:{hp:390,damage:18,speed:54,interval:2.60,windup:.50,radius:28,range:51,chargeDistance:110,chargeSpeed:170,chargeCooldown:8.2}
};
CONFIG.foes[A]=Object.freeze({...DEV[A],name:'균열 마법사 · DEV'});
CONFIG.foes[B]=Object.freeze({...DEV[B],name:'균열 수호병 · DEV'});
const previousRoom11 = Object.freeze({
 name:'부패한 균열 성채',subtitle:'균열을 지키는 파수꾼',chapter:2,timerLimit:90,
 waves:[{at:0,[R]:3,[A]:2,[B]:1},{at:19,[R]:3,[A]:2,[B]:1},{at:39,[R]:3,[A]:2,[B]:1}],
 scheduled:18
});
CONFIG.rooms[10]=Object.freeze({...previousRoom11,
 waves:[{at:0,[R]:4,[A]:3},{at:12,[R]:5,[A]:3},{at:26,[R]:4,[A]:4,[B]:1},{at:40,[R]:5,[A]:3,[B]:1}],
 scheduled:33
});
window.room11ConfigForRun = function(run){
 return run.waveSpawnFlags.length===previousRoom11.waves.length ? previousRoom11 : CONFIG.rooms[10];
};
ROOM_BLOCKS[10]=[{"x": 182, "y": 232, "w": 54, "h": 82}, {"x": 718, "y": 267, "w": 60, "h": 86}, {"x": 226, "y": 691, "w": 62, "h": 70}, {"x": 714, "y": 669, "w": 64, "h": 72}];
const previousGuard=isRoom08Enemy;
isRoom08Enemy=function(t){return t===A||t===B||previousGuard(t)};
const previousAI=room08EnemyAI;
room08EnemyAI=function(run,e,dt){if(run.room===10&&e.type===A)return arcanistAI(run,e,dt);if(run.room===10&&e.type===B)return bulwarkAI(run,e,dt);return previousAI(run,e,dt)};
const images={},spec={};
for(const [type,prefix,frameSize,actions,fps] of [
 [A,'rift_arcanist',128,{idle:6,walk:8,cast:8,attack:8,hit:4,death:8},{idle:8,walk:9,cast:12,attack:12,hit:12,death:9}],
 [B,'rift_bulwark',64,{idle:9,walk:9,attack:9,charge:9,hit:9,death:9},{idle:8,walk:9,attack:11,charge:12,hit:12,death:7}]
]){spec[type]={frameSize,actions,fps};images[type]={};for(const st in actions){const img=new Image();AR60Assets.register(img, window.__EMBED_ASSETS['assets/room11/'+prefix+'_'+st+'.png']);images[type][st]=img;}}
const bg=new Image();AR60Assets.register(bg, window.__EMBED_ASSETS['assets/room11/rift_citadel_environment_DRAFT_960.png']);
const ready=(type,st)=>{const im=images[type]?.[st],sp=spec[type];return !!(im&&im.complete&&im.naturalWidth===sp.frameSize*sp.actions[st]&&im.naturalHeight===sp.frameSize)};
function drawCell(ctx,type,st,frame,size){if(!ready(type,st))return false;let s=spec[type],im=images[type][st];ctx.imageSmoothingEnabled=false;ctx.drawImage(im,Math.max(0,Math.min(frame,s.actions[st]-1))*s.frameSize,0,s.frameSize,s.frameSize,0,0,size,size);return true}
function arcanistAI(run,e,dt){const c=run.mode==='tower'?enemyConfig(run,e.type):DEV[A],h=run.hero,d=dist(e,h);e.attackCd-=dt;
 if(e.windup>0){const warning=ROOM11_COMPOSITE.visual.r7bWarnings(run).find(q=>q.key===e);e.windup=Math.max(0,e.windup-dt);if(e.windup===0){const target=e.r11Aim||{x:h.x,y:h.y},vx=target.x-e.x,vy=target.y-e.y,len=Math.hypot(vx,vy)||1;
 run.projectiles.push({x:e.x,y:e.y,vx:vx/len*c.projectileSpeed,vy:vy/len*c.projectileSpeed,radius:8,damage:c.damage,t:3.1,life:3.1,type:'r11ArcaneBolt'});
 if(warning)AR100Ranged.bind(run.projectiles.at(-1),Math.hypot(target.x-e.x,target.y-e.y)+warning.radius);
 if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(vy,vx));
 ROOM11_VFX.emit(run,A,e.x,e.y,'release');e.r11Pulse=0.30;e.r11Aim=null;}return;}
 e.r11Pulse=Math.max(0,(e.r11Pulse||0)-dt);
 if(d<=c.range&&e.attackCd<=0){e.windup=c.windup;e.attackCd=c.interval;e.r11Aim={x:h.x,y:h.y};return;}
 if(d>235)steer(run,e,h,c.speed*dt,c.radius);
 else if(d<130){const dv=direction(h,e);steer(run,e,{x:clamp(e.x+dv.x*100,80,880),y:clamp(e.y+dv.y*100,80,880)},c.speed*dt,c.radius)};
}
function bulwarkAI(run,e,dt){const c=run.mode==='tower'?enemyConfig(run,e.type):DEV[B],h=run.hero,d=dist(e,h);e.r11State??='approach';e.r11ReadyAt??=run.roomTimer+5+(e.id%4)*.4;e.attackCd-=dt;
 if(e.r11State==='recover'){e.r11Recover=Math.max(0,(e.r11Recover||0)-dt);if(e.r11Recover<=0)e.r11State='approach';return;}
 if(e.r11State==='attack_warn'){e.windup=Math.max(0,e.windup-dt);if(e.windup<=0){if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e);ROOM11_VFX.emit(run,B,e.x,e.y,'release');if(dist(e,h)<=c.range+14&&hurtHero(run,c.damage,B))ROOM11_VFX.emit(run,B,h.x,h.y,'impact');e.r11RecoveryClip='attack';e.r11State='recover';e.r11Recover=.50;}return;}
 if(e.r11State==='charge_warn'){e.windup=Math.max(0,e.windup-dt);if(e.windup<=0){e.r11State='charge';e.r11ChargeLeft=c.chargeDistance;e.r11Hit=false;if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(e.r11Direction?.y??0,e.r11Direction?.x??1));}return;}
 if(e.r11State==='charge'){
 const dir=e.r11Direction||{x:1,y:0},s=Math.min(c.chargeSpeed*dt,e.r11ChargeLeft||0);const from={x:e.x,y:e.y},to={x:clamp(e.x+dir.x*s,64+c.radius,896-c.radius),y:clamp(e.y+dir.y*s,64+c.radius,896-c.radius)};
 if(pointBlocked(run,to,c.radius)||lineBlocked(run,from,to,c.radius)){e.r11ChargeLeft=0;}else{e.x=to.x;e.y=to.y;
 if(!e.r11Hit){const vx=to.x-from.x,vy=to.y-from.y,den=vx*vx+vy*vy,t=den?clamp(((h.x-from.x)*vx+(h.y-from.y)*vy)/den,0,1):0;
 if(Math.hypot(h.x-from.x-vx*t,h.y-from.y-vy*t)<=c.radius+13){e.r11Hit=true;if(hurtHero(run,c.damage+5,B))ROOM11_VFX.emit(run,B,h.x,h.y,'impact');}}
 const moved=Math.hypot(to.x-from.x,to.y-from.y);e.r11ChargeLeft=moved<1e-6?0:e.r11ChargeLeft-moved;}
 if(e.r11ChargeLeft<=0){e.r11RecoveryClip='charge';e.r11State='recover';e.r11Recover=.65;}return;}
 if(run.roomTimer>=e.r11ReadyAt&&d>76&&d<155){e.r11State='charge_warn';e.r11Direction=direction(e,h);e.r11Facing=bulwarkFacing(e,h);e.windup=.64;e.r11ReadyAt=run.roomTimer+c.chargeCooldown/(run.mode==='tower'?run.towerPlan.scale.attackSpeed:1);return;}
 if(d<=c.range&&e.attackCd<=0){e.r11State='attack_warn';e.r11Facing=bulwarkFacing(e,h);e.windup=c.windup;e.attackCd=c.interval;return;}
 e.r11Facing=bulwarkFacing(e,h);
 if(d>c.range-3)steer(run,e,h,c.speed*dt,c.radius);
}
function bulwarkFacing(e, target) {
 const dx = target.x - e.x;
 return Math.abs(dx) >= 8 ? Math.sign(dx) : (e.r11Facing ?? 1);
}
function bulwarkClip(e) {
 const frame = (progress, count) => Math.min(count - 1, Math.floor(clamp(progress, 0, 1) * count));
 if (e.r11State === 'attack_warn') {
   return ['attack', frame(1 - e.windup / DEV[B].windup, 5)];
 }
 if (e.r11State === 'charge_warn') {
   return ['charge', frame(1 - e.windup / .64, 4)];
 }
 if (e.r11State === 'charge') {
   return ['charge', 4 + frame(1 - e.r11ChargeLeft / DEV[B].chargeDistance, 3)];
 }
 if (e.r11State === 'recover' && e.r11RecoveryClip === 'attack') {
   return ['attack', 5 + frame(1 - e.r11Recover / .50, 4)];
 }
 if (e.r11State === 'recover' && e.r11RecoveryClip === 'charge') {
   return ['charge', 7 + frame(1 - e.r11Recover / .65, 2)];
 }
 return null;
}
// The attack strip contains extra padding around a smaller sprite.
// Transform the existing pixels around the foot line, leaving the drawn axe arc intact.
const BULWARK_ATTACK_FOOT_Y = [57,57,57,58,58,58,58,58,57];
function drawBulwarkAttack(ctx, frame, size) {
 if (!ready(B, 'attack')) return false;
 const scale = size * 1.46;
 const baseline = size * 63 / 64;
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(images[B].attack, frame * 64, 0, 64, 64,
   (size - scale) / 2, baseline - scale * BULWARK_ATTACK_FOOT_Y[frame] / 64,
   scale, scale);
 return true;
}
function visualClip(e,run){
 const t=e.type,tm=run.playtime,s=spec[t];
 if(t===B){
   const action = bulwarkClip(e);
   if(action) return action; // Combat renderer still applies the masked hit flash.
 }
 if(e.hitFlash>0){
   const progress=clamp(1-e.hitFlash/.08,0,1);
   const frame=t===B ? Math.floor(progress*s.actions.hit) : Math.floor((.08-e.hitFlash)*s.fps.hit);
   return ['hit',Math.max(0,Math.min(s.actions.hit-1,frame))];
 }
 if(t===A){
   if(e.windup>0)return ['cast',Math.min(7,Math.floor((DEV[A].windup-e.windup)/DEV[A].windup*8))];
   if(e.r11Pulse>0)return ['attack',Math.min(7,Math.floor((.30-e.r11Pulse)/.30*8))];
 }
 const range=t===A?235:DEV[B].range;
 const m=(t===A||e.r11State!=='recover')&&dist(e,run.hero)>range?'walk':'idle';
 return [m,Math.floor(tm*s.fps[m]+e.id*.33)%s.actions[m]];
}
const visual={
 has:t=>TYPES.includes(t),
 bg:()=>bg.complete&&bg.naturalWidth===960,
 background(ctx){if(this.bg())ctx.drawImage(bg,0,0,960,960)},
 ready:(t,st)=>t===R?ROOM11_RUSHER.visual.ready(st):ready(t,st),
 enemy(ctx,e,run,size){if(e.type===R)return ROOM11_RUSHER.visual.enemy(ctx,e,run,size);let [st,f]=visualClip(e,run);ctx.save();
 const face=e.type===B ? (e.r11Facing ?? bulwarkFacing(e,run.hero)) : (run.hero.x-e.x);
 if(face<-.1){ctx.translate(size,0);ctx.scale(-1,1)}const result=e.type===B&&st==='attack' ? drawBulwarkAttack(ctx,f,size) : drawCell(ctx,e.type,st,f,size);ctx.restore();return result;},
 death(ctx,fx){if(fx.unitType===R)return ROOM11_RUSHER.visual.death(ctx,fx);let t=fx.unitType,s=spec[t],age=Math.max(0,(fx.life||1)-fx.t),frame=Math.min(s.actions.death-1,Math.floor(age/Math.max(.001,fx.life||1)*s.actions.death));let size=t===B?132:110;ctx.save();ctx.translate(fx.x-size/2,fx.y-size*.91);ctx.globalAlpha=Math.min(1,fx.t/.18);drawCell(ctx,t,'death',frame,size);ctx.restore();return true;},
 drawWarnings(ctx,run){ROOM11_RUSHER.visual.drawWarnings(ctx,run);for(const e of run.enemies){if(e.dead||e.hp<=0)continue;ctx.save();
 if(e.type===A&&e.windup>0){const target=e.r11Aim||run.hero,p=(DEV[A].windup-e.windup)/DEV[A].windup;ctx.lineWidth=2.5;ctx.strokeStyle='#ff829a';ctx.fillStyle='rgba(255,56,87,.14)';ctx.beginPath();ctx.arc(target.x,target.y,17+7*p,0,Math.PI*2);ctx.fill();ctx.stroke();}
 if(e.type===B&&e.windup>0){ctx.strokeStyle='#ff788d';ctx.fillStyle='rgba(240,43,67,.22)';ctx.lineWidth=3;ctx.beginPath();
 if(e.r11State==='charge_warn'){const v=e.r11Direction||{x:1,y:0};ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+v.x*DEV[B].chargeDistance,e.y+v.y*DEV[B].chargeDistance);ctx.lineWidth=DEV[B].radius*2;ctx.stroke();}
 else if(e.r11State==='attack_warn'){ctx.arc(e.x,e.y,DEV[B].range+14,0,Math.PI*2);ctx.fill();ctx.stroke();}}
 ctx.restore();}}
};
window.ROOM11_COMPOSITE={TYPES,DEV,visual,quality(){return Object.fromEntries([A,B].map(t=>[t,Object.fromEntries(Object.keys(spec[t].actions).map(st=>[st,{frames:spec[t].actions[st],loaded:ready(t,st)}]))]))},blocks:ROOM_BLOCKS[10],status:'PRODUCTION_BALANCE_APPROVED_AR65'};
})();
/* ROOM11 production visual effects adapter; source art from review 12. */
(() => {
  'use strict';
  const room = ROOM11_COMPOSITE;
  const [rusher, arcanist, bulwark] = room.TYPES;
  const rush = ROOM11_RUSHER.SPEC;
  const arc = room.DEV[arcanist];
  const guard = room.DEV[bulwark];
  const colors = {
    [rusher]: ['#ff624e', '#ffdd9a'],
    [arcanist]: ['#d49aff', '#f5dfff'],
    [bulwark]: ['#ffab67', '#ffe5ba']
  };
  const angle = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
  function dashEnd(run, enemy, direction, spec, heavy) {
    const maxDistance = heavy ? spec.chargeDistance : spec.dashDistance;
    const speed = heavy ? spec.chargeSpeed : spec.dashSpeed;
    let from = enemy;
    let remaining = maxDistance;
    const lo = 64 + spec.radius, hi = 896 - spec.radius;
    while (remaining > 1e-5) {
      const step = Math.min(speed * CONFIG.tick, remaining);
      const to = {
        x: clamp(from.x + direction.x * step, lo, hi),
        y: clamp(from.y + direction.y * step, lo, hi)
      };
      const moved = dist(from, to);
      if (moved < 1e-6 || pointBlocked(run, to, spec.radius) || lineBlocked(run, from, to, spec.radius)) break;
      from = to;
      remaining -= moved;
      if (!heavy && (to.x === lo || to.x === hi || to.y === lo || to.y === hi)) break;
    }
    return from;
  }

  function circle(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  }

  function ring(ctx, enemy, radius, color, progress, low, fill = true) {
    circle(ctx, enemy.x, enemy.y, radius);
    if (fill) {
      ctx.fillStyle = low ? '#ad294a44' : '#d6395b55';
      ctx.fill();
    }
    ctx.strokeStyle = '#281227';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, radius - 6, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function corridor(ctx, enemy, end, dir, radius, colors, progress, heavy, low) {
    const length = dist(enemy, end);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(length ? angle(enemy, end) : Math.atan2(dir.y, dir.x));
    // Rounded ends show the swept collision radius.
    ctx.beginPath();
    ctx.roundRect(-radius, -radius, length + 2 * radius, 2 * radius, radius);
    ctx.fillStyle = low ? '#a52c4d44' : '#be32585c';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#291323';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = colors[0];
    ctx.stroke();
    ctx.strokeStyle = colors[1];
    for (let x = 18; x < length; x += heavy ? 24 : 31) {
      ctx.beginPath();
      ctx.moveTo(x - 9, -10);
      ctx.lineTo(x, 0);
      ctx.lineTo(x - 9, 10);
      if (heavy) {
        ctx.moveTo(x - 16, -10);
        ctx.lineTo(x - 7, 0);
        ctx.lineTo(x - 16, 10);
      }
      ctx.globalAlpha = x <= length * progress ? 1 : .55;
      ctx.stroke();
    }
    ctx.restore();
  }

  function r7bWarnings(run){
    if(run.room!==10||run.scene!=='COMBAT')return [];
    const out=[];
    for(const e of run.enemies){
      if(e.dead||e.hp<=0||!(e.windup>0)||!colors[e.type])continue;
      let q={key:e,owner:e.id,x:e.x,y:e.y,type:'circle',color:colors[e.type][0]},duration;
      if(e.type===rusher&&e.r11State==='dash_warn'||e.type===bulwark&&e.r11State==='charge_warn'){
        const heavy=e.type===bulwark,c=heavy?guard:rush,dir=(heavy?e.r11Direction:e.r11DashVector)||{x:1,y:0},end=dashEnd(run,e,dir,c,heavy);
        Object.assign(q,{type:'capsule',x1:end.x,y1:end.y,width:2*(c.radius+(heavy?13:15))});duration=heavy?.64:rush.dashWarning;
      }else if(e.type===arcanist&&e.r11Aim){Object.assign(q,{x:e.r11Aim.x,y:e.r11Aim.y,radius:21,tracking:true});duration=arc.windup;}
      else if(e.type===rusher&&e.r11State==='basic_warn'){q.radius=rush.range+6;duration=rush.windup;}
      else if(e.type===bulwark&&e.r11State==='attack_warn'){q.radius=guard.range+14;duration=guard.windup;}
      else continue;
      Object.assign(q,{warn:duration,t:e.windup});out.push(q);
    }return out;
  }
  room.visual.r7bWarnings=r7bWarnings;
  function drawWarnings(ctx, run) {
    if(!FX.original){for(const q of r7bWarnings(run))r7bDraw(ctx,q,run.settings.lowFx);return;}
    if (run.room !== 10 || run.scene !== 'COMBAT') return;
    const low = run.settings.lowFx;
    for (const e of run.enemies) {
      if (e.dead || e.hp <= 0 || !(e.windup > 0) || !colors[e.type]) continue;
      ctx.save();
      const palette = colors[e.type];
      if (e.type === rusher && e.r11State === 'dash_warn') {
        const dir = e.r11DashVector ?? {x: 1, y: 0};
        corridor(ctx, e, dashEnd(run, e, dir, rush, false), dir, rush.radius + 15, palette, 1 - e.windup / rush.dashWarning, false, low);
      } else if (e.type === bulwark && e.r11State === 'charge_warn') {
        const dir = e.r11Direction ?? {x: 1, y: 0};
        corridor(ctx, e, dashEnd(run, e, dir, guard, true), dir, guard.radius + 13, palette, 1 - e.windup / .64, true, low);
      } else if (e.type === arcanist && e.r11Aim) {
        // The crosshair marks locked aim. The dashed ray is not an area attack.
        const aim = e.r11Aim;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(aim.x, aim.y);
        ctx.setLineDash([9, 7]);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#23142d';
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = palette[0];
        ctx.stroke();
        ctx.setLineDash([]);
        ring(ctx, aim, 21, palette[0], 1 - e.windup / arc.windup, low, false);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2;
          const dx = Math.cos(a), dy = Math.sin(a);
          ctx.moveTo(aim.x + dx * 11, aim.y + dy * 11);
          ctx.lineTo(aim.x + dx * 26, aim.y + dy * 26);
        }
        ctx.strokeStyle = palette[1];
        ctx.stroke();
      } else if (e.type === rusher && e.r11State === 'basic_warn') {
        {
          const r=rush.range+6,p=Math.max(0,Math.min(1,1-e.windup/rush.windup));
          circle(ctx,e.x,e.y,r);
          ctx.fillStyle=low?'#ad294a44':'#d6395b55';
          ctx.fill();
          ctx.strokeStyle='#211318';ctx.lineWidth=10;ctx.stroke();
          ctx.strokeStyle='#ffe2bd';ctx.lineWidth=5;ctx.stroke();
          ctx.beginPath();ctx.arc(e.x,e.y,r-7,-Math.PI/2,-Math.PI/2+p*Math.PI*2);
          ctx.lineWidth=2;ctx.strokeStyle=palette[0];ctx.stroke();
        }
      } else if (e.type === bulwark && e.r11State === 'attack_warn') {
        ring(ctx, e, guard.range + 14, palette[0], 1 - e.windup / guard.windup, low);
      }
      ctx.restore();
    }
  }

  function projectile(ctx, p, run) {
    if (run.room !== 10 || p.type !== 'r11ArcaneBolt') return false;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    if (!run.settings.lowFx) {
      ctx.fillStyle = '#b468ff66';
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-3, -9);
      ctx.lineTo(5, 0);
      ctx.lineTo(-3, 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(0, -7);
    ctx.lineTo(-9, 0);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#4d226e';
    ctx.stroke();
    ctx.fillStyle = '#f3d9ff';
    ctx.fill();
    ctx.restore();
    return true;
  }

  function emit(run, enemyType, x, y, kind) {
    const life = kind === 'impact' ? .25 : .22;
    run.effects.push({type: 'room11Vfx', enemyType, x, y, kind, t: life, life});
  }

  function effects(ctx, run) {
    for (const e of run.enemies) {
      const heavy = e.type === bulwark && e.r11State === 'charge';
      const fast = e.type === rusher && e.r11State === 'dash';
      if (e.dead || e.hp <= 0 || !(heavy || fast)) continue;
      const d = (heavy ? e.r11Direction : e.r11DashVector) ?? {x: 1, y: 0};
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(Math.atan2(d.y, d.x));
      ctx.strokeStyle = colors[e.type][0];
      ctx.lineWidth = heavy ? 4 : 3;
      for (const y of (run.settings.lowFx ? [0] : [-12, 0, 12])) {
        ctx.beginPath();
        ctx.moveTo(-19, y);
        ctx.lineTo(heavy ? -48 : -37, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const fx of run.effects) {
      if (fx.type !== 'room11Vfx') continue;
      const p = clamp(1 - fx.t / fx.life, 0, 1);
      const palette = colors[fx.enemyType];
      const radius = (fx.kind === 'impact' ? 8 : 12) + p * (fx.enemyType === bulwark ? 32 : 19);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      circle(ctx, fx.x, fx.y, radius);
      ctx.lineWidth = 3;
      ctx.strokeStyle = palette[0];
      ctx.stroke();
      if (!run.settings.lowFx) {
        circle(ctx, fx.x, fx.y, radius * .65);
        ctx.lineWidth = 2;
        ctx.strokeStyle = palette[1];
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  room.visual.drawWarnings = drawWarnings;
  window.ROOM11_VFX = Object.freeze({projectile, effects, emit});
})();

