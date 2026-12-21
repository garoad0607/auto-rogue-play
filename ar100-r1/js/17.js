
// Room 08 visual integration — ONLY publisher-provided sprite PNGs. No gameplay decisions.
// All artist-supplied images remain bitwise unchanged; sprites never affect collision geometry.
const ROOM08_VISUAL=(()=>{
const SPRITES={"ROOT_HUNTER_R8":{"idle":{"path":"assets/sprites/room08/root_hunter_idle.png","frameWidth":48,"frameHeight":48,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":8},"move":{"path":"assets/sprites/room08/root_hunter_move.png","frameWidth":48,"frameHeight":48,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":9},"attack":{"path":"assets/sprites/room08/root_hunter_attack.png","frameWidth":48,"frameHeight":48,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":10},"hit":{"path":"assets/sprites/room08/root_hunter_hit.png","frameWidth":48,"frameHeight":48,"count":2,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":9},"death":{"path":"assets/sprites/room08/root_hunter_death.png","frameWidth":48,"frameHeight":48,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":9}},"FUNGAL_SENTRY_R8":{"idle":{"path":"assets/sprites/room08/fungal_sentry_idle.png","frameWidth":64,"frameHeight":64,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":8},"attack":{"path":"assets/sprites/room08/fungal_sentry_attack.png","frameWidth":64,"frameHeight":64,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":10},"hit":{"path":"assets/sprites/room08/fungal_sentry_hit.png","frameWidth":64,"frameHeight":64,"count":2,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":9},"death":{"path":"assets/sprites/room08/fungal_sentry_death.png","frameWidth":64,"frameHeight":64,"count":6,"firstFrame":null,"origin":[0.5,0.9],"fpsPreviewOnly":9},"charge":{"path":"assets/sprites/room08/fungal_sentry_attack.png","frameWidth":64,"frameHeight":64,"count":4,"firstFrame":0,"origin":[0.5,0.9],"fpsPreviewOnly":10},"fire":{"path":"assets/sprites/room08/fungal_sentry_attack.png","frameWidth":64,"frameHeight":64,"count":2,"firstFrame":4,"origin":[0.5,0.9],"fpsPreviewOnly":10}},"RIFT_BREAKER_R8":{"idle":{"path":"assets/sprites/room08/rift_breaker_idle.png","frameWidth":96,"frameHeight":96,"count":6,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":8},"move":{"path":"assets/sprites/room08/rift_breaker_move.png","frameWidth":96,"frameHeight":96,"count":6,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":9},"charge":{"path":"assets/sprites/room08/rift_breaker_charge.png","frameWidth":96,"frameHeight":96,"count":6,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":9},"dash":{"path":"assets/sprites/room08/rift_breaker_dash.png","frameWidth":96,"frameHeight":96,"count":6,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":11},"hit":{"path":"assets/sprites/room08/rift_breaker_hit.png","frameWidth":96,"frameHeight":96,"count":2,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":9},"death":{"path":"assets/sprites/room08/rift_breaker_death.png","frameWidth":96,"frameHeight":96,"count":6,"firstFrame":null,"origin":[0.5,0.92],"fpsPreviewOnly":9},"dash_active":{"path":"assets/sprites/room08/rift_breaker_dash.png","frameWidth":96,"frameHeight":96,"count":4,"firstFrame":0,"origin":[0.5,0.92],"fpsPreviewOnly":11},"recover":{"path":"assets/sprites/room08/rift_breaker_dash.png","frameWidth":96,"frameHeight":96,"count":2,"firstFrame":4,"origin":[0.5,0.92],"fpsPreviewOnly":11}}};
const VFX={"vfx_r8_breaker_charge":{"path":"assets/vfx/room08/vfx_r8_breaker_charge.png","frameWidth":128,"frameHeight":96,"count":6},"vfx_r8_breaker_warn":{"path":"assets/vfx/room08/vfx_r8_breaker_warn.png","frameWidth":128,"frameHeight":48,"count":4},"vfx_r8_hunter_slash":{"path":"assets/vfx/room08/vfx_r8_hunter_slash.png","frameWidth":96,"frameHeight":96,"count":5},"vfx_r8_impact":{"path":"assets/vfx/room08/vfx_r8_impact.png","frameWidth":96,"frameHeight":96,"count":6},"vfx_r8_sentry_aim":{"path":"assets/vfx/room08/vfx_r8_sentry_aim.png","frameWidth":128,"frameHeight":24,"count":4},"vfx_r8_sentry_bolt":{"path":"assets/vfx/room08/vfx_r8_sentry_bolt.png","frameWidth":64,"frameHeight":64,"count":6},"vfx_r8_sentry_charge":{"path":"assets/vfx/room08/vfx_r8_sentry_charge.png","frameWidth":96,"frameHeight":96,"count":5}};
const IMAGES={};
const isBrowser=typeof Image!=='undefined';
if(isBrowser){
 for(const spec of [...Object.values(SPRITES).flatMap(o=>Object.values(o)),...Object.values(VFX)]){
  const path=spec.path;if(IMAGES[path])continue;
  const im=new Image();im.decoding='async';AR60Assets.register(im, (window.__EMBED_ASSETS?.[path]||'./'+path));IMAGES[path]=im;
 }
}
function ready(path){const i=IMAGES[path];return !!(i&&i.complete&&i.naturalWidth>0)}
function clip(ctx,spec,frame,x,y,w,h,mirror=false){
 if(!spec||!ready(spec.path))return false;
 const image=IMAGES[spec.path],count=spec.count||1,offset=spec.firstFrame||0;
 const i=Math.min(count-1,Math.max(0,Math.floor(frame)))+offset;
 const sw=spec.frameWidth,sh=spec.frameHeight;
 ctx.save();if(mirror){ctx.translate(x+w,0);ctx.scale(-1,1);x=0;}
 ctx.drawImage(image,i*sw,0,sw,sh,x,y,w,h);ctx.restore();return true;
}
function choose(enemy,run){
 if(enemy.hitFlash>0)return ['hit',Math.min(1,Math.floor((.08-enemy.hitFlash)*20))];
 const t=run.playtime;
 if(enemy.type==='ROOT_HUNTER_R8')return enemy.windup>0?['attack',Math.floor((.25-enemy.windup)/.25*6)]:['move',Math.floor(t*9)%6];
 if(enemy.type==='FUNGAL_SENTRY_R8')return enemy.windup>0?['charge',Math.floor((.65-enemy.windup)/.65*4)]:['idle',Math.floor(t*5)%6];
 if(enemy.type==='RIFT_BREAKER_R8'){
  if(enemy.r8State==='warn')return ['charge',Math.floor((.7-enemy.windup)/.7*6)];
  if(enemy.r8State==='dash')return ['dash_active',Math.floor((140-(enemy.dashRemaining||0))/140*4)];
  if(enemy.r8State==='recover')return ['recover',Math.floor((.4-(enemy.dashRecover||0))/.4*2)];
  return ['move',Math.floor(t*7)%6];
 }
 return ['idle',0];
}
function enemy(ctx,e,run,size){
 const states=SPRITES[e.type];if(!states)return false;
 const [state,index]=choose(e,run),spec=states[state]||states.idle;
 const facing=e.type==='RIFT_BREAKER_R8'&&e.r8State==='dash'?(e.dashVector?.x||1):run.hero.x-e.x;
 return clip(ctx,spec,index,0,0,size,size,facing<0);
}
function vfxDraw(ctx,name,frame,x,y,w,h,angle=0,alpha=1){
 const spec=VFX[name];if(!spec||!ready(spec.path))return false;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha*=alpha;
 const ok=clip(ctx,spec,frame,-w/2,-h/2,w,h);ctx.restore();return ok;
}
function ground(ctx,e,run){
 if(e.type==='FUNGAL_SENTRY_R8'&&e.windup>0){
  const a=e.sentryAim||{x:run.hero.x,y:run.hero.y};const angle=Math.atan2(a.y-e.y,a.x-e.x);
  vfxDraw(ctx,'vfx_r8_sentry_aim',Math.floor((.65-e.windup)/.65*4),e.x+Math.cos(angle)*55,e.y+Math.sin(angle)*55,110,18,angle,run.settings.lowFx?.55:1);
  vfxDraw(ctx,'vfx_r8_sentry_charge',Math.floor((.65-e.windup)/.65*5),e.x,e.y,84,84,0,run.settings.lowFx?.65:1);
 }
 if(e.type==='RIFT_BREAKER_R8'){
  if(e.r8State==='warn'){
   const a=Math.atan2(e.dashVector?.y||0,e.dashVector?.x||1);
   vfxDraw(ctx,'vfx_r8_breaker_warn',Math.floor((.7-e.windup)/.7*4),e.x+Math.cos(a)*70,e.y+Math.sin(a)*70,140,45,a,run.settings.lowFx?.65:1);
  }
  if(e.r8State==='dash'){
   const a=Math.atan2(e.dashVector?.y||0,e.dashVector?.x||1);
   vfxDraw(ctx,'vfx_r8_breaker_charge',Math.floor(run.playtime*12)%6,e.x,e.y,100,73,a,run.settings.lowFx?.5:.95);
  }
 }
}
function bolt(ctx,p,run){if(p.type!=='r8SentryBolt')return false;
 const a=Math.atan2(p.vy,p.vx),frame=Math.floor(((p.life??3.5)-p.t)*12)%6;
 return vfxDraw(ctx,'vfx_r8_sentry_bolt',frame,p.x,p.y,38,38,a,run.settings.lowFx?.75:1);
}
function effect(ctx,fx,run){if(!VFX[fx.name])return false;
 const age=(fx.life||fx.t)-fx.t,count=VFX[fx.name].count;
 const size=fx.name==='vfx_r8_hunter_slash'?82:fx.name==='vfx_r8_sentry_charge'?80:76;
 return vfxDraw(ctx,fx.name,Math.floor((age/Math.max(.01,fx.life||.4))*count),fx.x,fx.y,size,size,0,run.settings.lowFx?.65:1);
}
function death(ctx,fx){const spec=SPRITES[fx.unitType]?.death;if(!spec)return false;
 const sz=fx.unitType==='ROOT_HUNTER_R8'?48:fx.unitType==='FUNGAL_SENTRY_R8'?64:84;
 const age=Math.max(0,(fx.life||.7)-fx.t),frame=Math.floor(age/Math.max(.01,fx.life||.7)*spec.count);
 return clip(ctx,spec,frame,fx.x-sz/2,fx.y-sz*(spec.origin?.[1]||.9),sz,sz);
}
function missing(ctx,size){ctx.save();ctx.fillStyle='#c6baf9';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('PNG?',size/2,size/2);ctx.restore();}
function allReady(){return Object.values(SPRITES).every(states=>Object.values(states).every(s=>ready(s.path))) && Object.values(VFX).every(s=>ready(s.path));}
return {SPRITES,VFX,enemy,ground,bolt,effect,death,missing,allReady,ready};
})();

