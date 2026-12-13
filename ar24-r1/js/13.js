
// ROOM07 runtime integration adapter. No newly authored art: ONLY supplied publisher
// PNG strips can be rendered. Missing art is indicated as a debug marker, NOT a sprite.
const ROOM07_GRAPHICS=(()=>{
 const ROOT='./assets/';
 const spec={
  SPORELING_R7:{file:'sprites/sporeling_r7.png',w:48,h:48,total:14,
    clips:{idle:[0,4,6],attack:[4,4,8],hit:[8,2,9],death:[10,4,8]}},
  FUNGAL_GUARD_R7:{file:'sprites/fungal_guard_r7.png',w:64,h:64,total:17,
    clips:{walk:[0,6,7],attack:[6,5,8],hit:[11,2,9],death:[13,4,8]}},
  SPORE:{file:'vfx/spore_vfx_r7.png',w:128,h:128,total:18,
    clips:{warn:[0,6,6/.65],active:[6,6,6/2.4],fade:[12,6,6/.2]}}
 };
 const images={};
 if(typeof Image!=='undefined')for(const [k,s]of Object.entries(spec)){
  const img=new Image();img.decoding='async';AR60Assets.register(img, (window.__EMBED_ASSETS?.['assets/'+s.file] || ROOT+s.file));images[k]=img;
 }
 function ready(k){const img=images[k],s=spec[k];return !!(img?.complete&&img.naturalWidth===s.w*s.total&&img.naturalHeight===s.h)}
 function drawFrame(ctx,k,clip,elapsed,x,y,size,pivot=[.5,.88]){
  if(!ready(k))return false;
  const s=spec[k],a=s.clips[clip];if(!a)return false;
  const loop=(clip==='walk'||clip==='idle');
  const frame=Math.max(0,Math.floor(elapsed*a[2]));
  const i=loop?frame%a[1]:Math.min(a[1]-1,frame),f=a[0]+i;
  ctx.drawImage(images[k],f*s.w,0,s.w,s.h,x-size*pivot[0],y-size*pivot[1],size,size);
  return true;
 }
 // ctx origin is top-left of entity sprite bounding square, as in main renderer.
 function drawEnemy(ctx,enemy,run,size){
  const k=enemy.type,s=spec[k];if(!s)return false;
  const clip=enemy.hitFlash>0?'hit':enemy.windup>0?'attack':k==='FUNGAL_GUARD_R7'?'walk':'idle';
  // Fit the visual frames to existing engine state windows; never change combat timing.
  const action=spec[k].clips[clip];
  const attackWindow=Math.max(1/60,CONFIG.foes[k].windup||.18);
  const visualWindow=clip==='hit'?.08:clip==='attack'?attackWindow:1;
  const consumed=clip==='hit'?.08-(enemy.hitFlash||0):clip==='attack'?attackWindow-(enemy.windup||0):run.playtime;
  const elapsed=clip==='hit'||clip==='attack'?Math.max(0,consumed/visualWindow)*action[1]/action[2]:Math.max(0,consumed);
  return drawFrame(ctx,k,clip,elapsed,size*.5,size*.88,size);
 }
 function drawDeath(ctx,fx,size){
  return drawFrame(ctx,fx.unitType,'death',Math.max(0,(fx.life||.52)-fx.t),fx.x,fx.y,size);
 }
 function drawSpores(ctx,run){
  if(![6,8].includes(run.room))return;
  for(const s of run.room7Spores||[]){
   const isWarn=s.phase==='warn',isActive=s.phase==='active';
   let elapsed=isWarn?(39-s.ticksLeft)/60:isActive?(144-s.ticksLeft)/60:(12-s.ticksLeft)/60;
   // draw directly in world coordinates at exactly 104px danger diameter
   const shown=drawFrame(ctx,'SPORE',s.phase,Math.max(0,elapsed),s.x,s.y,104,[.5,.5]);
   if(!shown){ // Debug-only geometry, never used for collision decisions.
    ctx.save();ctx.beginPath();ctx.arc(s.x,s.y,52,0,Math.PI*2);
    ctx.strokeStyle=isWarn?'#d879b0':isActive?'#f069b5':'#6a4563';
    ctx.lineWidth=isWarn?3:2;ctx.setLineDash(isWarn?[9,6]:[]);ctx.stroke();
    if(isActive){ctx.fillStyle='rgba(132,40,116,.24)';ctx.fill();}
    ctx.restore();
   }
  }
 }
 function missingEnemy(ctx,size){ // clearly temporary dev marker; no unapproved character art
  ctx.save();ctx.fillStyle='#1a2730';ctx.fillRect(size*.12,size*.22,size*.76,size*.56);
  ctx.strokeStyle='#eab1b5';ctx.lineWidth=2;ctx.strokeRect(size*.12,size*.22,size*.76,size*.56);
  ctx.fillStyle='#ffe9f4';ctx.textAlign='center';ctx.font=`bold ${Math.max(11,Math.floor(size*.4))}px sans-serif`;ctx.fillText('?',size*.5,size*.65);ctx.restore();
 }
 return Object.freeze({spec,ready,drawEnemy,drawDeath,drawSpores,missingEnemy});
})();

