// Private AR-97 preview. A visual snapshot uses the same art and foot anchor as
// the live actor. No damage, bonus, RNG, hazard or victory rules are replaced.
const AR97_BOSS_DEATH=(()=>{
 const enabled=new URLSearchParams(location.search).get('bossDeath')!=='previous';
 const byRun=new Map(), duration=1.12, origin=108/128, center=192, groundY=288;
 const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 function capture(run,e){
  const tower=AR97_TOWER_REVIEW.spec(run,e),camp=AR97_CAMPAIGN_ART.eligible(run)&&G37_ROOMS[run.room]===e.type;
  const rift=run.ar90?.stage===3&&e.type===ROOM12_BOSS?run.ar90.k:null;
  if(!enabled||(!tower&&!camp&&!rift))return null;
  const im=document.createElement('canvas');im.width=im.height=384;
  const ctx=im.getContext('2d');
  const size=unitDrawSize(e)*(rift?1.5:1);
  const oy=e.type===ROOM12_BOSS?origin:ROOM06.isBoss(run,e)?235/256:
    (SPRITE_MANIFEST.sheets[e.type==='VOID_LORD'?'voidlord':e.type==='BOSS_WATCHER'?'watcher':'slime']?.origin?.[1]??.86);
  const pose={...e,hitFlash:0};
  ctx.imageSmoothingEnabled=false;
  ctx.translate(center-size/2,groundY-size*oy);
  const harpy=rift==='hall'&&HALL_EAGLE&&HALL_EAGLE_ATLAS.ready();
  const row=harpy?HALL_HARPY_MOTION.deathDirection(run,e):null;
  const bodyDrawn=harpy?HALL_EAGLE_ATLAS.paint(ctx,row,0,size):
    !!(tower&&AR97_TOWER_REVIEW.draw(ctx,pose,size,run,oy))||
    !!(camp&&AR97_CAMPAIGN_ART.draw(ctx,pose,size,run,oy))||
    !!(rift==='nest'&&AR97_NEST_QUEEN.draw(ctx,pose,size,run))||
    !!(rift&&AR97_BOSS_PACK.draw(ctx,pose,size,run,oy));
  if(!bodyDrawn)return null;
  let terminal=null;
  if(harpy){
   terminal=document.createElement('canvas');terminal.width=terminal.height=384;
   const c=terminal.getContext('2d');c.translate(center-size/2,groundY-size*oy);
   HALL_EAGLE_ATLAS.paint(c,row,15,size);
  }
  const color=tower?.color??(camp?AR97_BOSS_PACK.campaign[run.room].color:
    ({hall:'#e3e8fb',nest:'#dbc48e',altar:'#6ee6e0',gate:'#ed97f8'}[rift]||'#e6deff'));
  return {im,terminal,x:e.x,y:e.y,kind:tower?'tower':camp?'campaign':rift,
   type:e.type,room:run.room,id:e.id,color,size,lean:run.hero.x<e.x?1:-1};
 }
 function mark(run,e){
  const data=capture(run,e);if(!data)return;
  let fx=null;
  for(let i=run.effects.length-1;i>=0;i--){
   const x=run.effects[i];if(x.type==='spriteDeath'&&x.unitType===e.type&&x.x===e.x&&x.y===e.y){fx=x;break;}
  }
  if(!fx){fx={x:e.x,y:e.y,type:'spriteDeath',unitType:e.type};run.effects.push(fx);}
  fx.t=fx.life=duration;fx.ar97VisualDeath=true;
  if(byRun.size>=8)byRun.delete(byRun.keys().next().value);
  byRun.set(run.runId,data);
 }
 function current(run){
  const d=byRun.get(run.runId);
  return d?.room===run.room?d:null;
 }
 function draw(ctx,fx,run){
  const d=current(run);
  if(!fx.ar97VisualDeath||!d||fx.unitType!==d.type||fx.x!==d.x||fx.y!==d.y)return false;
  const p=clamp(1-fx.t/duration,0,1),hit=ease(0,.16,p),collapse=ease(.12,.62,p),fade=1-ease(.68,1,p);
  const low=!!run.settings.lowFx||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if(fade<=.008)return true;
  const lean=low?0:d.lean*(hit*(1-collapse)*.055+collapse*(d.kind==='nest'?.09:.17));
  ctx.save();ctx.translate(Math.round(d.x),Math.round(d.y));ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha=fade*.73;ctx.fillStyle='#080710';ctx.beginPath();
  ctx.ellipse(0,2,d.size*(.24+.05*collapse),d.size*.05,0,0,Math.PI*2);ctx.fill();
  if(!low&&p>.18&&p<.75){
   const q=(p-.18)/.57, spread=d.size*(.12+q*.22);
   ctx.fillStyle=d.color;ctx.globalAlpha=.62*(1-q);
   for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    const x=Math.round(Math.cos(a)*spread),y=Math.round(Math.sin(a)*spread*.31-q*14);
    ctx.fillRect(x,y,Math.max(1,3-Math.floor(q*3)),3);
   }
  }
  ctx.transform(1,0,lean,1,0,0);
  const crouch=low?.66:(d.kind==='altar'?.47:d.kind==='nest'?.35:.54);
  ctx.scale(1+.06*collapse,1-collapse*crouch);
  // Harpy has an authored fallen silhouette. Blend to it only after the impact pose.
  const mix=d.terminal?ease(.25,.57,p):0;
  ctx.globalAlpha=fade*(1-mix);
  ctx.drawImage(d.im,-center,-groundY);
  if(mix>0){
   ctx.globalAlpha=fade*mix;
   ctx.drawImage(d.terminal,-center,-groundY);
  }
  ctx.restore();
  return true;
 }
 const hurt=hurtEnemy;
 hurtEnemy=function(run,e,...args){
  const alive=e&&!e.dead&&e.hp>0;
  const result=hurt(run,e,...args);
  if(alive&&e.dead&&e.hp<=0)mark(run,e);
  return result;
 };
 const ending=startEndSceneTransition;
 startEndSceneTransition=function(now,hint){
  const d=current(RUN);
  const fell=d&&RUN.effects.some(fx=>fx.ar97VisualDeath&&fx.t>0&&fx.unitType===d.type);
  // Use the existing after-settlement boss hold. It previously missed Warden/Rift
  // victories because its built-in check knows only three legacy enemy types.
  const held=ending(now,fell?{hp:0,type:d.type,x:d.x,y:d.y}:hint);
  if(held&&fell&&endSceneTransition?.kind==='boss'){
   const intro=$('roomBanner');if(intro)intro.hidden=true;
  }
  return held;
 };
 return {draw,duration};
})();
