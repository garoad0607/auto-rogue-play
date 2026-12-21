
// ROOM08-only fixed-tick combat. Proposal numbers are NOT FINAL balance approval.
// This module owns no assets and never modifies existing ROOM01..07 logic.
function room08Fx(run,name,x,y,life=.38,extra={}){
 if(run.effects.length<65)run.effects.push({type:'room08Vfx',name,x,y,t:life,life,...extra});
}
function room08EnemyAI(run,e,dt){
 const c=run.mode==='tower'?enemyConfig(run,e.type):CONFIG.foes[e.type],h=run.hero;
 if(e.type==='ROOT_HUNTER_R8'){
  e.attackCd-=dt;
  if(e.windup>0){e.windup=Math.max(0,e.windup-dt);
   if(e.windup<=0){
    if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,e.r8AttackAngle);
    if(dist(e,h)<=c.range+6){hurtHero(run,c.damage,e.type);room08Fx(run,'vfx_r8_hunter_slash',h.x,h.y,.28);}
   }
   return;
  }
  if(e.attackCd<=0&&dist(e,h)<=c.range){e.windup=c.windup;e.attackCd=c.interval;e.r8AttackAngle=Math.atan2(h.y-e.y,h.x-e.x);return;}
  // Deterministic offset flank while far away; close in once within striking distance.
  const d=dist(e,h),dx=h.x-e.x,dy=h.y-e.y,l=d||1;
  const side=e.id%2===0?1:-1;
  const target=d>110?{x:clamp(h.x-dy/l*side*65,80,880),y:clamp(h.y+dx/l*side*65,80,880)}:h;
  steer(run,e,target,c.speed*dt,Math.min(c.radius,20));return;
 }
 if(e.type==='FUNGAL_SENTRY_R8'){
  // Never call steer(): fixed-range stationary sentry.
  e.attackCd-=dt;
  if(e.windup>0){const warning=ROOM08_REV3_WARNINGS.warningFor(run,e);e.windup=Math.max(0,e.windup-dt);
   if(e.windup<=0){const a=e.sentryAim||{x:h.x,y:h.y};const dx=a.x-e.x,dy=a.y-e.y,len=Math.hypot(dx,dy)||1;
    run.projectiles.push({x:e.x,y:e.y,vx:c.projectileSpeed*dx/len,vy:c.projectileSpeed*dy/len,radius:9,damage:c.damage,t:3.5,life:3.5,type:'r8SentryBolt',room09Minion:!!e.room09Minion});
    if(warning)AR100Ranged.bind(run.projectiles.at(-1),warning.rangePx);
    if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(dy,dx));
    room08Fx(run,'vfx_r8_sentry_charge',e.x,e.y,.26);e.sentryAim=null;}
   return;
  }
  if(e.attackCd<=0&&dist(e,h)<=c.range){e.windup=c.windup;e.attackCd=c.interval;e.sentryAim={x:h.x,y:h.y};}
  return;
 }
 if(e.type==='RIFT_BREAKER_R8'){
  e.r8State??='approach';e.dashRemaining??=0;e.dashHit??=false;e.dashRecover??=0;
  if(e.r8State==='recover'){
   e.dashRecover=Math.max(0,e.dashRecover-dt);
   if(e.dashRecover<=0){e.r8State='approach';e.attackCd=c.interval;}
   return;
  }
  if(e.r8State==='warn'){
   e.windup=Math.max(0,e.windup-dt);
   if(e.windup<=0){e.r8State='dash';e.dashRemaining=c.dashDistance;e.dashHit=false;
    if(typeof AR978BatPreview!=='undefined')AR978BatPreview.captureStrike(run,e,Math.atan2(e.dashVector?.y||0,e.dashVector?.x||1));
   }
   return;
  }
  if(e.r8State==='dash'){
   const distance=Math.min(c.dashSpeed*dt,e.dashRemaining),dx=e.dashVector?.x||1,dy=e.dashVector?.y||0;
   const step={x:clamp(e.x+dx*distance,64+c.radius,896-c.radius),y:clamp(e.y+dy*distance,64+c.radius,896-c.radius)};
   // Same collision/movement bounds as the existing level. No wall phasing.
   if(pointBlocked(run,step,c.radius)){e.dashRemaining=0;}
   else{
    const before={x:e.x,y:e.y};e.x=step.x;e.y=step.y;
    if(!e.dashHit){ // Segment-to-point collision avoids high-speed tunnelling.
     const vx=e.x-before.x,vy=e.y-before.y,l2=vx*vx+vy*vy;
     const t=l2?clamp(((h.x-before.x)*vx+(h.y-before.y)*vy)/l2,0,1):0;
     if(Math.hypot(h.x-before.x-vx*t,h.y-before.y-vy*t)<=c.radius+15){e.dashHit=true;
      if(hurtHero(run,c.damage,'RIFT_BREAKER_R8'))room08Fx(run,'vfx_r8_impact',h.x,h.y,.34);
     }
    }
    e.dashRemaining-=Math.hypot(e.x-before.x,e.y-before.y);
   }
   if(e.dashRemaining<=.00001||step.x<=64+c.radius||step.x>=896-c.radius||step.y<=64+c.radius||step.y>=896-c.radius){e.r8State='recover';e.dashRecover=c.dashRecover;}
   return;
  }
  e.attackCd-=dt;const d=dist(e,h);
  if(e.attackCd<=0&&d>=c.dashMin&&d<=c.dashMax){const vector=direction(e,h);e.dashVector={x:vector.x,y:vector.y};e.windup=c.windup;e.r8State='warn';e.dashHit=false;return;}
  // Close at walking speed until a dash can be telegraphed; back off if too close.
  if(d<c.dashMin){const v=direction(h,e);steer(run,e,{x:clamp(e.x+v.x*85,75,885),y:clamp(e.y+v.y*85,75,885)},c.speed*dt,c.radius);}
  else if(d>c.dashMax)steer(run,e,h,c.speed*dt,c.radius);
 }
}

