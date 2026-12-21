/* ROOM10 PRODUCTION VISUAL ADAPTER (AR-65 balance decision). No combat authority, hit detection or RNG. */
const ROOM10_VISUAL=(()=>{
const defs={"schema":"AUTO_ROGUE_ROOM10_ANIM_V2","revision":"ROOM10_TRIO_APPROVED_ACTIONS_FINAL_DEV_REVIEW1_20261110","source":"approved concept board cutout posing (not individually hand-drawn)","frameWidth":320,"frameHeight":320,"fpsByClip":{"idle":8,"move":10,"attack":12,"hit":12,"death":10},"pixelFilter":"nearest","monster":{"ABYSS_STALKER_R10":{"name":"심연 추적자","worldDisplaySizePx":72,"clips":{"idle":{"path":"assets/sprites/room10/ABYSS_STALKER_R10_IDLE_6F.png","frames":6,"fps":8,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"move":{"path":"assets/sprites/room10/ABYSS_STALKER_R10_MOVE_8F.png","frames":8,"fps":10,"frameWidth":352,"frameHeight":352,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"attack":{"path":"assets/sprites/room10/ABYSS_STALKER_R10_ATTACK_8F.png","frames":8,"fps":12,"frameWidth":352,"frameHeight":352,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"hit":{"path":"assets/sprites/room10/ABYSS_STALKER_R10_HIT_3F.png","frames":3,"fps":12,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"death":{"path":"assets/sprites/room10/ABYSS_STALKER_R10_DEATH_8F.png","frames":8,"fps":10,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"}},"spritePivotNormalized":{"x":0.5,"y":0.8977272727272727}},"VOID_WATCHER_R10":{"name":"공허 주시자","worldDisplaySizePx":96,"clips":{"idle":{"path":"assets/sprites/room10/VOID_WATCHER_R10_IDLE_8F.png","frames":8,"fps":8,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"move":{"path":"assets/sprites/room10/VOID_WATCHER_R10_MOVE_8F.png","frames":8,"fps":10,"frameWidth":352,"frameHeight":352,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"attack":{"path":"assets/sprites/room10/VOID_WATCHER_R10_ATTACK_8F.png","frames":8,"fps":12,"frameWidth":352,"frameHeight":352,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"hit":{"path":"assets/sprites/room10/VOID_WATCHER_R10_HIT_3F.png","frames":3,"fps":12,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"},"death":{"path":"assets/sprites/room10/VOID_WATCHER_R10_DEATH_8F.png","frames":8,"fps":10,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay engine retains authoritative timing"}},"spritePivotNormalized":{"x":0.5,"y":0.5}},"RIFT_EXECUTIONER_R10":{"name":"균열 집행관","worldDisplaySizePx":126,"clips":{"idle":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_IDLE_8F.png","frames":8,"fps":8,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"move":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_MOVE_8F.png","frames":8,"fps":10,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":true,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"windup":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_WINDUP_8F.png","frames":8,"fps":11.42857,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"dash":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_DASH_8F.png","frames":8,"fps":11.42857,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"recover":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_RECOVER_8F.png","frames":8,"fps":20,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"hit":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_HIT_3F.png","frames":3,"fps":12,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"},"death":{"path":"assets/sprites/room10/RIFT_EXECUTIONER_R10_APPROVED_DEATH_10F.png","frames":10,"fps":10,"frameWidth":320,"frameHeight":320,"orientation":"horizontal","loop":false,"timingAuthority":"visual only; gameplay states drive animation; no AI/hitbox changes"}},"spritePivotNormalized":{"x":0.5,"y":0.89}}},"effects":{"VOID_WATCHER_R10_PROJECTILE":{"path":"assets/vfx/room10/VOID_WATCHER_R10_PROJECTILE_8F.png","frames":8,"fps":12,"frameWidth":64,"frameHeight":64,"orientation":"horizontal","loop":false},"ABYSS_STALKER_R10_SLASH":{"path":"assets/vfx/room10/ABYSS_STALKER_R10_SLASH_8F.png","frames":8,"fps":12,"frameWidth":96,"frameHeight":96,"orientation":"horizontal","loop":false},"VOID_WATCHER_R10_IMPACT":{"path":"assets/vfx/room10/VOID_WATCHER_R10_IMPACT_8F.png","frames":8,"fps":12,"frameWidth":96,"frameHeight":96,"orientation":"horizontal","loop":false},"RIFT_EXECUTIONER_R10_SHOCKWAVE":{"path":"assets/vfx/room10/RIFT_EXECUTIONER_R10_SHOCKWAVE_10F.png","frames":10,"fps":12,"frameWidth":96,"frameHeight":96,"orientation":"horizontal","loop":false},"VOID_WATCHER_R10_LASER_PROJECTILE":{"path":"assets/vfx/room10/VOID_WATCHER_R10_LASER_PROJECTILE_8F.png","frames":16,"fps":24,"frameWidth":256,"frameHeight":128,"orientation":"horizontal","loop":true,"display":"user-approved thicker multi-layer magenta beam; visual-only; projectile tip is hit point; no hitscan"},"VOID_WATCHER_R10_LASER_MUZZLE":{"path":"assets/vfx/room10/VOID_WATCHER_R10_LASER_MUZZLE_8F.png","frames":8,"fps":30,"frameWidth":64,"frameHeight":64,"orientation":"horizontal","loop":false,"display":"shot-start charge ring only; no damage"},"RIFT_EXECUTIONER_R10_APPROVED_IMPACT":{"path":"assets/vfx/room10/RIFT_EXECUTIONER_R10_APPROVED_IMPACT_8F.png","frames":8,"fps":24,"frameWidth":128,"frameHeight":128,"orientation":"horizontal","loop":false,"display":"independent localized rift impact; purely visual, no AoE damage"}},"notes":["All frames are procedurally posed from the exact approved static concept extracts; they are functional cutout-motion assets, not individually hand-painted animation artwork.","Approval of source concept does not imply approval of every newly posed animation; visual signoff recommended before live integration.","Attack visual timestamps must map to authoritative existing combat damage windows.","Room 10 game integration and reward policies are separate approval gates.","REV5 approved visual projectile laser, 170->221 px/s; use new laser keys; archived circular projectile remains only for historical comparison.","VOID_WATCHER_R10 MOVE & ATTACK upgraded to user-approved 352x352x8f; gameplay unchanged; shot event is exactly at windup expiration 0.65 s.","Rift Executioner rebuilt from user approved 2026-11-10 4x8 transparent design. Combat dash remains 0.7s windup, 140px @200px/s, 0.4s recovery. Separate windup,dash,recover clips; no slam/shockwave AOE added."]};
const images={};
for(const [key,info] of Object.entries(defs.monster)){
 images[key]={};for(const [clip,part] of Object.entries(info.clips)){
  const img=new Image();img.decoding='async';AR60Assets.register(img, (window.__EMBED_ASSETS?.['assets/'+part.path]||'./'+part.path));images[key][clip]=img;
 }
}
const vfx={};for(const [key,part] of Object.entries(defs.effects)){const img=new Image();AR60Assets.register(img, (window.__EMBED_ASSETS?.['assets/'+part.path]||'./'+part.path));vfx[key]=img;}

// APPROVED FX: independent visual overlays, no monster/player pixels in sheets.
const fx_fade=new Image();AR60Assets.register(fx_fade, "./assets/png/224569354e9543679e9eaed0686e37f1eb3f8be3a2025ed2d5a4a4d72b7f0400.webp");
const fx_charge=new Image();AR60Assets.register(fx_charge, "./assets/png/4c839a615830eb25c28e338facd73110f59c0aef3f3c7d4e3b8c67af352ea15c.webp");
const fx_bolt=new Image();AR60Assets.register(fx_bolt, "./assets/png/4457bea3609fa7903b77a5374a6bafc7bc9a266e61b382c99cdbf4fa611ec153.webp");
const fx_hit=new Image();AR60Assets.register(fx_hit, "./assets/png/0d78fe830c630ea8aabbf26b9b126fd45f7de5e904bd9cc94cbdcc8a2f5751f3.webp");
const has=(k)=>Object.prototype.hasOwnProperty.call(defs.monster,k);
function pivot(k){return defs.monster[k]?.spritePivotNormalized?.y??.89}
function frame(ctx,img,m,index,x,y,size){if(!img?.complete||!img.naturalWidth)return false; const f=Math.max(0,Math.min(m.frames-1,index|0));ctx.drawImage(img,f*m.frameWidth,0,m.frameWidth,m.frameHeight,x,y,size,size);return true;}
// REV6: visible motion QA fix. Source sprite art stays byte-for-byte identical.
// Frame changes alone were too subtle at 72/96/126 px, especially the 8F WALK strips.
// Derive the state from the authoritative combat fields; never change damage, AI or RNG.
function visualState(e,run){
 const c=CONFIG.foes[e.type];
 if(e.hitFlash>0){return {clip:'hit',progress:Math.max(0,Math.min(1,(.08-e.hitFlash)/.08)),age:.08-e.hitFlash};}
 if(e.type==='RIFT_EXECUTIONER_R10'){
   if(e.r8State==='warn'){const age=Math.max(0,c.windup-e.windup);return {clip:'windup',progress:Math.min(.999999,age/c.windup),age};}
   if(e.r8State==='dash'){const age=Math.max(0,(c.dashDistance-(e.dashRemaining||0))/c.dashSpeed);return {clip:'dash',progress:Math.min(.999999,age/(c.dashDistance/c.dashSpeed)),age};}
   if(e.r8State==='recover'){const age=Math.max(0,c.dashRecover-(e.dashRecover||0));return {clip:'recover',progress:Math.min(.999999,age/c.dashRecover),age};}
 }else{
   const total=c.windup+.38;
   if(e.windup>0){const age=Math.max(0,c.windup-e.windup);return {clip:'attack',progress:Math.min(1,age/total),age};}
   // After damage/projectile emission, finish the latter frames of the attack clip.
   // attackCd falls continuously in the existing engine; this is visual-only inference.
   const since=c.interval-c.windup-e.attackCd;
   if(since>=-0.025 && since<.38){
     const age=c.windup+Math.max(0,since);
     return {clip:'attack',progress:Math.min(1,age/total),age};
   }
 }
 if(e.type==='VOID_WATCHER_R10'){
   const d=dist(e,run.hero);
   if(d>=170&&d<=240)return {clip:'idle',age:run.playtime,progress:0};
 }
 if(e.type==='RIFT_EXECUTIONER_R10' && e.r8State==='recover')return {clip:'idle',age:run.playtime,progress:0};
 return {clip:'move',age:run.playtime,progress:0};
}
function animatedPose(e,run,s,size){
 const t=run.playtime+(e.id||0)*.073,phase=t*2*Math.PI;
 const p=Math.min(1,Math.max(0,s.progress||0));
 let dx=0,dy=0,angle=0,sx=1,sy=1;
 if(s.clip==='idle'){
   // Clearly visible hovering / breathing, without moving the collision volume.
   dy=-(e.type==='VOID_WATCHER_R10'?5.5:2.8)*Math.sin(phase*1.1);
   sx=1+.052*Math.sin(phase*.8);sy=1-.047*Math.sin(phase*.8);
   angle=.035*Math.sin(phase*.5);
 }else if(s.clip==='move'){
   const g=Math.sin(phase*(e.type==='RIFT_EXECUTIONER_R10'?1.2:1.7));
   dy=-Math.abs(g)*(e.type==='VOID_WATCHER_R10'?7:5.6);
   angle=(e.type==='VOID_WATCHER_R10'?.095:.12)*g;
   sx=1+.035*Math.sin(phase*1.7);sy=1-.05*Math.abs(g);
   // A purposeful forward/backward pose, still centered on the existing hitbox.
   if(e.type==='ABYSS_STALKER_R10')dx=2.4*Math.sin(phase*1.7);
 }else if(s.clip==='attack'){
   const burst=Math.sin(Math.PI*p);
   const d=Math.hypot(run.hero.x-e.x,run.hero.y-e.y)||1;
   const ux=(run.hero.x-e.x)/d, uy=(run.hero.y-e.y)/d;
   const push=(e.type==='ABYSS_STALKER_R10'?15:e.type==='VOID_WATCHER_R10'?-8:8)*burst;
   // Heavy elite already dashes in authoritative simulation: restrict cosmetic displacement.
   dx=ux*push;dy=uy*push-3.5*burst;
   angle=(e.type==='VOID_WATCHER_R10'?-1:1)*(.16*burst)*Math.sign(ux||1);
   sx=1+.12*burst;sy=1-.1*burst;
 }else if(s.clip==='hit'){
   const recoil=Math.sin(Math.PI*p);
   const d=Math.hypot(run.hero.x-e.x,run.hero.y-e.y)||1;
   dx=-(run.hero.x-e.x)/d*8*recoil;
   dy=-(run.hero.y-e.y)/d*8*recoil;
   angle=.14*recoil*((e.id||0)%2?1:-1);
   sx=1+.075*recoil;sy=1-.11*recoil;
 }
 // Low-fx mode keeps the real spritesheet frames but removes exaggerated transforms.
 if(run.settings?.lowFx){dx*=.4;dy*=.4;angle*=.4;sx=1+(sx-1)*.35;sy=1+(sy-1)*.35;}
 return {dx,dy,angle,sx,sy};
}
function enemy(ctx,e,run,size){
 const spec=defs.monster[e.type];if(!spec)return false;
 const s=visualState(e,run),m=spec.clips[s.clip],im=images[e.type][s.clip];
 const idx=(s.clip==='hit'||s.clip==='attack'||(e.type==='RIFT_EXECUTIONER_R10'&&['windup','dash','recover'].includes(s.clip)))?
  Math.min(m.frames-1,Math.floor(Math.min(.999999,Math.max(0,s.progress))*m.frames)):
  Math.floor(Math.max(0,s.age)*m.fps+(e.id||0)*.31)%m.frames;
 const p=(e.type==='RIFT_EXECUTIONER_R10'||((e.type==='ABYSS_STALKER_R10'||e.type==='VOID_WATCHER_R10')&&(s.clip==='move'||s.clip==='attack')))?{dx:0,dy:0,angle:0,sx:1,sy:1}:animatedPose(e,run,s,size),cy=size*spec.spritePivotNormalized.y;
 ctx.save();
 // Approved sprite faces RIGHT; horizontal mirror only for leftward motion. Never rotate the upright monster.
 if(e.type==='RIFT_EXECUTIONER_R10'){const vx=['warn','dash','recover'].includes(e.r8State)?(e.dashVector?.x??1):(run.hero.x-e.x);if(vx<-.15){ctx.translate(size,0);ctx.scale(-1,1);}}
 ctx.translate(size/2,cy);ctx.translate(p.dx,p.dy);ctx.rotate(p.angle);ctx.scale(p.sx,p.sy);ctx.translate(-size/2,-cy);
 const ok=frame(ctx,im,m,idx,0,0,size);
 drawMonsterCues(ctx,e,run,size);
 ctx.restore();return ok;
}
function drawMonsterCues(ctx,e,run,size){
 // Overlay charging ring only; original monster body stays in its own animation.
 if(e.type==='VOID_WATCHER_R10' && e.windup>0){
   const chargeProgress=Math.max(0,Math.min(.999,(CONFIG.foes[e.type].windup-e.windup)/CONFIG.foes[e.type].windup));
   const cf=Math.floor(chargeProgress*8), ringSize=size*.48;
   if(fx_charge.complete&&fx_charge.naturalWidth)ctx.drawImage(fx_charge,cf*160,0,160,128,(size-ringSize)/2,size*.42-ringSize/2,ringSize,ringSize);
 }
 AR10_R10_VISUAL.core(ctx,e,run,size);
}
function death(ctx,fx){
 const m=defs.monster[fx.unitType],k=fx.unitType;if(!m)return false;
 const meta=m.clips.death,life=fx.life||.7;
 const age=Math.max(0,life-fx.t),progress=Math.min(1,age/life);
 const sz=m.worldDisplaySizePx,cy=sz*m.spritePivotNormalized.y;
 const p=Math.min(.999999,progress), idx=Math.floor(p*meta.frames);
 // A visibly collapsing monster, instead of an imperceptible cutout frame change.
 const sink=(k==='VOID_WATCHER_R10'?sz*.19:sz*.13)*p;
 const lean=(k==='VOID_WATCHER_R10'?.15:.35)*p;
 ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(1-progress)/.2));
 ctx.translate(fx.x,fx.y+sink);ctx.rotate(lean);ctx.scale(1-.30*p,1-.18*p);
 const ok=frame(ctx,images[k].death,meta,idx,-sz/2,-cy,sz);
 ctx.restore();return ok;
}
// Deterministic visual-state sampler exported for QA of move/attack/hit/death.
function motionProbe(e,run){const s=visualState(e,run);return {clip:s.clip,progress:s.progress,pose:e.type==='RIFT_EXECUTIONER_R10'?{dx:0,dy:0,angle:0,sx:1,sy:1}:animatedPose(e,run,s,defs.monster[e.type].worldDisplaySizePx)};}
function effect(ctx,fx,lowFx=false){
 if(fx.name==='watcherHit'){
  const age=Math.max(0,(fx.life||.42)-fx.t),idx=Math.min(7,Math.floor(age/.42*8)),sz=lowFx?52:86;
  return frame(ctx,fx_hit,{frames:8,frameWidth:160,frameHeight:128},idx,fx.x-sz/2,fx.y-sz/2,sz);
 }
 // Charging is drawn over the monster during windup. Do not replay muzzle on shot.
 if(fx.name==='watcherFade'){
  const age=Math.max(0,(fx.life||.36)-fx.t),idx=Math.min(7,Math.floor(age/.36*8)),sz=lowFx?70:108;
  return frame(ctx,fx_fade,{frames:8,frameWidth:160,frameHeight:96},idx,fx.x-sz/2,fx.y-sz/2,sz);
 }
 if(fx.name==='watcherShot')return true;
 let key=fx.name==='eliteImpact'?'RIFT_EXECUTIONER_R10_APPROVED_IMPACT':'ABYSS_STALKER_R10_SLASH';
 const m=defs.effects[key],im=vfx[key],age=(fx.life||.35)-fx.t,sz=fx.name==='eliteImpact'?(lowFx?75:105):(lowFx?54:72);
 // Complete all 8 approved claw frames within the existing cosmetic lifetime.
 // Damage, AI and effect expiry remain authoritative and unchanged.
 const frameIndex=key==='ABYSS_STALKER_R10_SLASH'?Math.floor(Math.min(.999999,Math.max(0,age/(fx.life||.35)))*m.frames):Math.floor(Math.max(0,age)*m.fps);
 return frame(ctx,im,m,frameIndex,fx.x-sz/2,fx.y-sz/2,sz);
}
function projectile(ctx,p,run){
 if(p.type!=='r10WatcherBolt')return false;
 const age=Math.max(0,(p.life||3.5)-p.t),duration=p.life||3.5;
 const progress=Math.max(0,Math.min(1,age/duration));
 const fading=progress>=.82;
 const im=fading?fx_fade:fx_bolt;
 if(!im.complete||!im.naturalWidth)return false;
 const idx=fading?Math.min(7,Math.floor((progress-.82)/.18*8)):Math.floor(age*21)%16;
 const scale=run?.settings?.lowFx?.7:1;
 // Artwork is RIGHT-facing: bright head on the right, energy tail on the left.
 // Anchor bright head to authoritative projectile hitbox p.x/p.y, not its center.
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.vy,p.vx));
 ctx.drawImage(im,idx*160,0,160,96,-114*scale,-33*scale,122*scale,66*scale);
 ctx.restore();return true;
}
function ready(){return Object.values(images).every(o=>Object.values(o).every(im=>im.complete&&im.naturalWidth>0))&&Object.values(vfx).every(im=>im.complete&&im.naturalWidth>0)&&[fx_charge,fx_bolt,fx_fade,fx_hit].every(im=>im.complete&&im.naturalWidth>0)}
return {drawMonsterCues,has,pivot,enemy,death,effect,projectile,ready,motionProbe,manifest:defs};})();
