
/* ROOM08 REV3 integration. Visual-only warnings derived from authoritative combat state.
 * No extra simulation, timers, damage, reward, RNG or save keys are introduced.
 * Existing melee hunter attack has a radial range check, NOT a directional sector.
 * Thus its actual hit region is shown as a full-radius red warning; changing it to
 * a narrow wedge would lie about the threat. See QC for this unresolved spec conflict.
 */
const ROOM08_REV3_WARNINGS = (()=>{
 const isR8 = type => Room08Telegraphs.ENEMIES.includes(type);
 function clippedDashDistance(run,e){
  const c=CONFIG.foes[e.type],v=e.dashVector||{x:1,y:0};
  const dx=v.x,dy=v.y,eps=1e-7,lo=64+c.radius,hi=896-c.radius;
  let length=c.dashDistance;
  if(dx>eps)length=Math.min(length,(hi-e.x)/dx);
  else if(dx < -eps)length=Math.min(length,(lo-e.x)/dx);
  if(dy>eps)length=Math.min(length,(hi-e.y)/dy);
  else if(dy < -eps)length=Math.min(length,(lo-e.y)/dy);
  length=Math.max(0,length);
  // Visual clipping uses the same obstacle predicate as the existing charge,
  // but never changes the engine's collision/movement. No new obstacles.
  let clear=0;
  for(let d=1;d<=length+1e-6;d+=1){
   const step=Math.min(d,length);
   if(pointBlocked(run,{x:e.x+dx*step,y:e.y+dy*step},c.radius))break;
   clear=step;
  }
  return clear;
 }
 function warningFor(run,e){
  if(!run||![7,8].includes(run.room)||run.scene!=='COMBAT'||e.dead||e.hp<=0||!isR8(e.type)||
    (run.room===8&&!(e.room09Minion&&e.type==='FUNGAL_SENTRY_R8')))return null;
  const c=CONFIG.foes[e.type];
  if(!(e.windup>0))return null;
  if(e.type==='RIFT_BREAKER_R8'&&e.r8State!=='warn')return null;
  const aim=e.type==='FUNGAL_SENTRY_R8'?(e.sentryAim||run.hero):run.hero;
  const angle=e.type==='RIFT_BREAKER_R8'?Math.atan2(e.dashVector?.y||0,e.dashVector?.x||1):
   e.type==='ROOT_HUNTER_R8'&&Number.isFinite(e.r8AttackAngle)?e.r8AttackAngle:Math.atan2(aim.y-e.y,aim.x-e.x);
  const base={id:String(e.id),enemyType:e.type,origin:{x:e.x,y:e.y},angle,
    durationSeconds:c.windup,elapsedSeconds:Math.min(c.windup,Math.max(0,c.windup-e.windup))};
  if(e.type==='ROOT_HUNTER_R8'){
   // Enemy currently damages anywhere within distance <= range+6 at release.
   return Room08Telegraphs.makeWarning({...base,rangePx:c.range+6,halfAngleRadians:Math.PI});
  }
  if(e.type==='FUNGAL_SENTRY_R8'){
   // This is a ballistic AIM warning, never a beam or separate collision.
   return Room08Telegraphs.makeWarning({...base,rangePx:c.range});
  }
  const length=clippedDashDistance(run,e);
  // The existing segment-to-hero hit radius is enemy radius + hero radius(15).
  // At zero available path, there is no actual incoming dash corridor.
  if(length<=0)return null;
  return Room08Telegraphs.makeWarning({...base,lengthPx:length,widthPx:2*(c.radius+15)});
 }
 function warnings(run){return [7,8].includes(run.room)&&run.scene==='COMBAT' ?
   run.enemies.map(e=>warningFor(run,e)).filter(Boolean):[];}
 function draw(ctx,run){if([7,8].includes(run.room)&&run.scene==='COMBAT')
   Room08Telegraphs.drawAll(ctx,warnings(run),{lowFx:!!run.settings?.lowFx,original:!r7bEligible(run,{})});}
 return {warnings,warningFor,clippedDashDistance,draw};
})();

