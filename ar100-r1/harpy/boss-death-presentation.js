// Private AR-97 preview. A visual snapshot uses the same art and foot anchor as
// the live actor. No damage, bonus, RNG, hazard or victory rules are replaced.
const AR97_BOSS_DEATH=(()=>{
 const enabled=new URLSearchParams(location.search).get('bossDeath')!=='previous';
 const byRun=new Map(),pending=new WeakMap(), duration=1.12, origin=108/128, center=192, groundY=288;
 const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 function capture(run,e){
  const tower=AR97_TOWER_REVIEW.spec(run,e),camp=AR97_CAMPAIGN_ART.eligible(run)&&G37_ROOMS[run.room]===e.type;
  const ten=run.mode==='campaign'&&!run.ar90&&run.room===9&&e.type==='RIFT_EXECUTIONER_R10';
  const rift=run.ar90?.stage===3&&e.type===ROOM12_BOSS?run.ar90.k:null;
  if(!enabled||(!tower&&!camp&&!rift&&!ten))return null;
  const im=document.createElement('canvas');im.width=im.height=384;
  const ctx=im.getContext('2d');
  const size=unitDrawSize(e)*(rift?1.5:1);
  const oy=ten?ROOM10_VISUAL.pivot(e.type):e.type===ROOM12_BOSS?origin:ROOM06.isBoss(run,e)?235/256:
    (SPRITE_MANIFEST.sheets[e.type==='VOID_LORD'?'voidlord':e.type==='BOSS_WATCHER'?'watcher':'slime']?.origin?.[1]??.86);
  const pose={...e};
  ctx.imageSmoothingEnabled=false;
  ctx.translate(center,groundY);const foot=ctx.getTransform();ctx.translate(-size/2,-size*oy);
  const finishBreath=AR98_BREATH.begin(ctx,run,pose,foot);
  const harpy=rift==='hall'&&HALL_EAGLE&&HALL_EAGLE_ATLAS.ready();
  const row=harpy?HALL_HARPY_MOTION.deathDirection(run,e):null;
  const bodyDrawn=!!(tower&&AR97_TOWER_REVIEW.draw(ctx,pose,size,run,oy))||
    !!(camp&&AR97_CAMPAIGN_ART.draw(ctx,pose,size,run,oy))||
    !!(rift&&((rift==='nest'&&AR97_NEST_QUEEN.draw(ctx,pose,size,run))||(drawRoom12Unit(ctx,pose,size,run),true)))||
    !!(ten&&(AR978BatPreview.draw(ctx,run,pose,size,oy)||(ROOM10_VISUAL.enemy(ctx,pose,run,size),true)));
  finishBreath();
  if(!bodyDrawn)return null;
  const source=ten?AR978BatPreview.executionerDeathSource?.(run,e):null;
  // Measure the captured body's lowest opaque pixel, rather than invent a hover offset.
  const airborne=rift==='hall'||tower?.cell===0;
  let hover=0;
  if(airborne){
   const pixels=ctx.getImageData(0,0,384,384).data;
   if(pixels.length===384*384*4){let bottom=-1;
    for(let y=383;y>=0&&bottom<0;y--)for(let x=0;x<384;x++)if(pixels[(y*384+x)*4+3]>24){bottom=y;break;}
    if(bottom>=0)hover=Math.max(0,groundY-bottom);
   }
  }
  const color=tower?.color??(camp?AR97_BOSS_PACK.campaign[run.room].color:
    ({hall:'#e3e8fb',nest:'#dbc48e',altar:'#6ee6e0',gate:'#ed97f8'}[rift]||'#e6deff'));
  const shadow=document.createElement('canvas');shadow.width=shadow.height=384;
  const g=shadow.getContext('2d');g.translate(center,groundY);
  if(!(tower&&AR97_TOWER_REVIEW.ground(g,e,size,run))&&!(camp&&AR97_CAMPAIGN_ART.ground(g,e,size,run))&&
    !(rift==='nest'&&AR97_NEST_QUEEN.ground(g,e,size,run))&&!(rift&&AR97_BOSS_PACK.ground(g,e,size,run))){
   g.fillStyle='#04071388';g.beginPath();g.ellipse(0,5,size*.4,9,0,0,Math.PI*2);g.fill();
  }
  return {im,shadow,hover,authoredSource:source,deathSource:source?.path,deathSide:source?.side,wide:rift==='nest'||e.type==='MYCO_WEAVER_R9'||tower?.cell===0,x:e.x,y:e.y,kind:tower?'tower':camp?'campaign':rift,
   type:e.type,room:run.room,id:e.id,color,size,lean:Number.isFinite(run.hero?.x)&&run.hero.x!==e.x?(run.hero.x<e.x?1:-1):(Math.cos(e.facing??0)>=0?1:-1)};
 }
 function queenDeath(run,e){
  if(!enabled||run.ar90?.k!=='nest'||run.ar90.stage!==3||e.type!==ROOM12_BOSS)return;
  const data=pending.get(e)||capture(run,{...e,dead:false,hp:Math.max(1,e.hp)});
  if(!data)return;
  // Register at the native spriteDeath event, including callers which retained
  // an earlier hurtEnemy reference. This record is never serialized into FX.
  data.started=performance.now();byRun.set(run.runId,data);
 }
 function mark(run,e,data){if(!data)return;
  // Bake the three poses only on a lethal hit; keep the existing death clock,
  // motion sampler, fade and settlement hold for this one selected atlas.
  if(data.authoredSource){
   const source=data.authoredSource;
   data.authoredDeath=source.spec.rowsByState.death.map(row=>{
    const frame=document.createElement('canvas');frame.width=frame.height=384;
    const c=frame.getContext('2d'),{cell,logical,pivot}=source.spec,unit=data.size/logical;
    c.imageSmoothingEnabled=false;
    c.drawImage(source.image,source.side==='L'?0:cell,row*cell,cell,cell,
     center-pivot[0]*unit,groundY-pivot[1]*unit,cell*unit,cell*unit);
    return frame;
   });
  }
  let fx=null;
  for(let i=run.effects.length-1;i>=0;i--){
   const x=run.effects[i];if(x.type==='spriteDeath'&&x.unitType===e.type&&x.x===e.x&&x.y===e.y){fx=x;break;}
  }
  if(!fx){fx={x:e.x,y:e.y,type:'spriteDeath',unitType:e.type};run.effects.push(fx);}
  fx.t=fx.life=duration;fx.ar97VisualDeath=true;
  if(byRun.size>=8)byRun.delete(byRun.keys().next().value);
  const registered=byRun.get(run.runId);
  if(registered?.id!==e.id||registered.room!==run.room){data.started=performance.now();byRun.set(run.runId,data);}
 }
 function current(run){
  const d=byRun.get(run.runId);
  return d?.room===run.room?d:null;
 }
 function draw(ctx,fx,run){
  const d=current(run);
  if(!fx.ar97VisualDeath||!d||fx.unitType!==d.type||fx.x!==d.x||fx.y!==d.y)return false;
  const age=Math.max(0,duration-fx.t),s=AR98_DEATH_MOTION.sample(age,{wide:d.wide,hover:d.hover,sign:d.lean});
  ctx.save();ctx.filter='none';ctx.globalAlpha=s.alpha;
  ctx.drawImage(d.shadow,Math.round(d.x)-center,Math.round(d.y)-groundY);ctx.restore();
  const frame=Math.min(2,Math.floor(age/duration*3));
  AR98_DEATH_MOTION.body(ctx,d.authoredDeath?.[frame]??d.im,Math.round(d.x),Math.round(d.y),s,{px:center,py:groundY,hover:d.hover});
  if(d.authoredDeath)globalThis.ar978Record?.({state:'death'+frame,atlasRow:6+frame,species:'rift-executioner',id:d.id,t:run.playtime,x:d.x,y:d.y,side:d.deathSide,source:d.deathSource});
  return true;
 }
 const hurt=hurtEnemy;
 hurtEnemy=function(run,e,...args){
  const alive=e&&!e.dead&&e.hp>0;
  const data=alive?capture(run,e):null;
  if(data)pending.set(e,data);
  try{
   const result=hurt(run,e,...args);
   if(alive&&e.dead&&e.hp<=0)mark(run,e,data);
   return result;
  }finally{pending.delete(e);}
 };
 const ending=startEndSceneTransition;
 startEndSceneTransition=function(now,hint){
  const d=current(RUN);
  const fell=d&&RUN.effects.some(fx=>fx.ar97VisualDeath&&fx.t>0&&fx.unitType===d.type);
  // Use the existing after-settlement boss hold. It previously missed Warden/Rift
  // victories because its built-in check knows only three legacy enemy types.
  const held=ending(now,fell?{hp:0,type:d.type,x:d.x,y:d.y}:hint);
  if(held&&fell&&endSceneTransition?.kind==='boss'){
   const remaining=Math.max(0,...RUN.effects.filter(f=>f.ar97VisualDeath).map(f=>f.t));
   const delay=endSceneTransition.reducedMotion?endSceneTransition.hitStopMs:endSceneTransition.slowMs*(1-endSceneTransition.slowRate);
   endSceneTransition.until=Math.max(endSceneTransition.until,now+remaining*1000+delay+34);
   const intro=$('roomBanner');if(intro)intro.hidden=true;
  }
  return held;
 };
 function visual(run,now=performance.now()){
  const d=current(run);return d&&now-d.started<AR98_DEATH_MOTION.holdMs?d:null;
 }
 function paint(ctx,run,now=performance.now()){
  const d=visual(run,now);if(!d)return;
  draw(ctx,{ar97VisualDeath:true,unitType:d.type,x:d.x,y:d.y,t:duration-(now-d.started)/1000},run);
 }
 return {draw,duration,capture,visual,paint,record:current,queenDeath};
})();
