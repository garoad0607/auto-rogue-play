/* C20 SPLIT LIGHTNING — approved, visual-only. Split origin is the final chain hit, not the hero. */
const C20_SPLIT_VFX=(()=>{
 const duration=.36, images={};
 const source={
  origin:'./assets/png/6eb5332cff417fa97b2b4739adfd9f888f8e5558b9a94f213fb69ab31072c18e.webp',
  impact:'./assets/png/2405e10af6e7ea746abf7af446832f19d93513524f09340fd3a47ca25ab3264b.webp'
 };
 if(typeof Image!=='undefined')for(const k of Object.keys(source)){
  const im=new Image();im.decoding='async';AR60Assets.register(im, source[k]);images[k]=im;
 }
 function sprite(ctx,key,frame,x,y,size,alpha){
  const im=images[key];if(!im||!im.complete||!im.naturalWidth)return;
  const f=Math.max(0,Math.min(7,frame));
  ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(1,alpha));ctx.imageSmoothingEnabled=false;
  ctx.drawImage(im,f*96,0,96,96,x-size/2,y-size/2,size,size);ctx.restore();
 }
 function draw(ctx,fx,lowFx){
  if(fx.type!=='c20Split'||fx.t<=0)return;
  const age=Math.max(0,duration-fx.t);
  const x0=fx.x0,y0=fx.y0,x1=fx.x,y1=fx.y,dx=x1-x0,dy=y1-y0;
  const len=Math.hypot(dx,dy);if(!Number.isFinite(len))return;
  const hasLink=len>=1;
  const nx=hasLink?-dy/len:0,ny=hasLink?dx/len:0;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  // Y split originates only at the last chain target; decorative branches deal no damage.
  if(hasLink&&!lowFx){
   const a=Math.min(1,Math.max(0,(.18-age)/.07));
   ctx.globalAlpha*=Math.max(.12,a);
   const arms=[-.62,.62];
   for(const dir of arms){
    const x2=x0+dx/len*13+nx*dir*15,y2=y0+dy/len*13+ny*dir*15;
    ctx.strokeStyle='#168dff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x2,y2);ctx.stroke();
    ctx.strokeStyle='#e2ffff';ctx.lineWidth=1.5;ctx.stroke();
   }
  }
  ctx.restore();
  // One stronger lightning branch connects the last enemy to the new target.
  // Visible almost immediately so that the damage tick never looks unaccompanied.
  if(hasLink&&age<.29){
   const reach=Math.min(1,age/.11),fade=Math.min(1,Math.max(0,(.29-age)/.10));
   const points=[[x0,y0]];
   for(let i=1;i<=6;i++){
    const u=i/6,noise=i===6?0:Math.sin(i*4.7+x0*.09+y0*.07)*Math.min(8,len*.07)*Math.sin(Math.PI*u);
    points.push([x0+dx*u+nx*noise,y0+dy*u+ny*noise]);
   }
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha*=fade;
   const strokes=lowFx?[['#157bb8',5],['#e8ffff',2]]:[['#082d6e',13],['#107fe9',10],['#47dcff',6],['#e7ffff',2.5]];
   for(const [color,width] of strokes){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length;i++){
     const u=i/(points.length-1);if(u>reach){
      const a=points[i-1],b=points[i],prev=(i-1)/(points.length-1),k=Math.max(0,(reach-prev)/(u-prev));
      ctx.lineTo(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k);break;
     }
     ctx.lineTo(...points[i]);
    }
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
   }
   ctx.restore();
  }
  const of=Math.min(7,Math.floor(Math.min(1,age/.19)*8));
  sprite(ctx,'origin',of,x0,y0,lowFx?26:38,Math.min(1,fx.t/.06));
  if(age>=.08){
   const hitAge=age-.08;
   const f=Math.min(7,Math.floor(Math.min(1,hitAge/.28)*8));
   sprite(ctx,'impact',f,x1,y1,lowFx?28:44,Math.min(1,fx.t/.06));
  }
 }
 return {draw,images,duration};
})();
/* C19 Residual Charge: APPROVED VFX, purely visual. No combat RNG/timers. */
const C19_MARK_VFX=(()=>{
 const specs={appear:{frames:5},hold:{frames:8},trigger:{frames:7}};
 const data={"appear": "./assets/png/eea796de1f00d79997018328099b749eeb84156829cb2ff8f9f9cf687fa06376.webp", "hold": "./assets/png/968e494adf21046f9d78339590f1d1b010643bde6936d19b92e3a2178fc66413.webp", "trigger": "./assets/png/f06912ec699780f8ef89f5c005ad31840a4efac6ac2b8e43556a9651053de25f.webp"};
 if(typeof Image!=='undefined')for(const [k,src] of Object.entries(data)){const img=new Image();AR60Assets.register(img, src);specs[k].img=img;}
 const heightFor=e=>e.type==='RIFT_EXECUTIONER_R10'?114:e.type==='VOID_WATCHER_R10'?96:e.type==='ABYSS_STALKER_R10'?72:e.type==='VOID_LORD'?132:e.type==='BOSS_WATCHER'?104:e.type.startsWith('ELITE_OGRE')?70:54;
 const draw=(ctx,kind,frame,x,y,sz=31,alpha=1)=>{
  const sh=specs[kind],img=sh.img;if(!img?.complete||img.naturalWidth!==sh.frames*64||img.naturalHeight!==64)return;
  const f=Math.min(sh.frames-1,Math.max(0,frame|0));ctx.save();ctx.globalAlpha*=alpha;
  ctx.imageSmoothingEnabled=false;ctx.drawImage(img,f*64,0,64,64,x-sz/2,y-sz/2,sz,sz);ctx.restore();
 };
 function drawMarks(ctx,run){
  if(!run.cards.includes('C19'))return;
  for(const e of run.enemies){
   if(e.dead||e.hp<=0||!(e.cardChargeUntil>run.playtime))continue;
   const at=e.cardChargeVisualAt??(e.cardChargeUntil-LIGHTNING_MARK_DURATION);
   if(run.playtime<at)continue;
   const age=Math.max(0,run.playtime-at),left=e.cardChargeUntil-run.playtime;
   const kind=age<.20?'appear':'hold';
   const frame=kind==='appear'?Math.min(4,Math.floor(age/.20*5)):run.settings.lowFx?0:Math.floor((age-.20)*8)%8;
   const size=Math.max(25,Math.min(42,heightFor(e)*.34));
   const y=e.y-heightFor(e)*.70-12;
   const fade=left<.28?Math.max(.15,left/.28):1;
   draw(ctx,kind,frame,e.x,y,size,fade);
  }
 }
 function drawBursts(ctx,run){
  for(const fx of run.effects){
   if(fx.type!=='c19ChargeBurst'||fx.t<=0)continue;
   const target=run.enemies.find(e=>e.id===fx.unitId);
   const x=target?.x??fx.x,y=(target?.y??fx.y)-heightFor(target||{type:fx.unitType||''})*.70-12;
   const life=fx.life||.30,age=Math.max(0,life-fx.t);
   const frame=Math.min(6,Math.floor(age/life*7));
   draw(ctx,'trigger',frame,x,y,run.settings.lowFx?31:39,Math.min(1,fx.t/.08));
  }
 }
 return {drawMarks,drawBursts};
})();


// Pure Canvas renderer. Effects never consume combat RNG.
// v0.3 handcrafted pixel PNG atlases, loaded once. Rendering never consumes RNG.
// Original user-provided REV2 sheets: source frames and JSON are kept untouched.
// Room06 approved visual integration: all branches below are gated to room index 5 + VOID_LORD.
const ART_FILES={heroWalk:'sprites/hero_run.png',heroAttack:'sprites/hero_attack.png',slime:'sprites/slime.png',bat:'sprites/bat.png',wraith:'sprites/skeleton.png',ogre:'sprites/ogre.png',watcher:'sprites/watcher.png',room1:'room_1.png',room2:'room_2.png',room3:'room_3.png',room4:'room_4.png',room5:'room_5.png',room6:'room_6.png',room7:'rooms/room_7.png',room8:'rooms/room_8.png',room9:'rooms/room_9.png',room9Boss:'room09/myco_weaver_idle_REFERENCE.png',room9Idle:'room09/motions/room09_boss_idle_6f.png',room9Phase2Idle:'room09/motions/room09_boss_phase2_idle_6f.png',room9AttackA:'room09/motions/room09_boss_attack_a_6f.png',room9AttackB:'room09/motions/room09_boss_attack_b_6f.png',room9Hit:'room09/motions/room09_boss_hit_4f.png',room9Death:'room09/motions/room09_boss_death_8f.png',room9Weave:'room09/weave_bloom_8f_APPROVED_REFERENCE.png',room9RootStart:'vfx/fx_r09_root_start.png',room9RootHold:'vfx/fx_r09_root_hold.png',room9RootRelease:'vfx/fx_r09_root_release.png',room9RootLowFx:'vfx/fx_r09_root_hold_lowfx.png',imp:'sprites/imp.png',voidlord:'sprites/voidlord.png'};
const ART={};
if(typeof Image!=='undefined')for(const [key,file] of Object.entries(ART_FILES)){
 const im=new Image();im.decoding='async';AR60Assets.register(im, (window.__EMBED_ASSETS?.['assets/'+file] || './assets/'+file));ART[key]=im;
}
const rangedSwingImage=new Image();
AR60Assets.register(rangedSwingImage, './assets/png/31b2ee30f4f826556a13a438587b38dff4b00072d9b868e8abc9a0e5f0727b3f.webp');
ART.heroRangedSwing=rangedSwingImage;
// REV4 handoff sprites. Gameplay never reads FX state and VFX never commits damage.
const FX_META={"hit_enemy_gold":{"frameWidth":96,"frameHeight":96,"fps":12,"count":6},"hit_player_fire":{"frameWidth":96,"frameHeight":96,"fps":12,"count":6},"hit_elite_arcane":{"frameWidth":160,"frameHeight":160,"fps":12,"count":6},"enemy_bat_claw":{"frameWidth":92,"frameHeight":92,"fps":12,"count":6},"enemy_spectral_slash":{"frameWidth":118,"frameHeight":118,"fps":12,"count":6},"enemy_slime_acid":{"frameWidth":88,"frameHeight":88,"fps":12,"count":6},"enemy_wraith_wave":{"frameWidth":132,"frameHeight":132,"fps":12,"count":6},"hero_sword_front":{"frameWidth":134,"frameHeight":134,"fps":12,"count":6},"hero_lightning":{"frameWidth":120,"frameHeight":120,"fps":12,"count":6},"hero_flame":{"frameWidth":134,"frameHeight":134,"fps":12,"count":6},"hero_buff":{"frameWidth":126,"frameHeight":126,"fps":12,"count":6},"boss_ground_crack":{"frameWidth":180,"frameHeight":180,"fps":12,"count":6},"boss_void_bolt":{"frameWidth":150,"frameHeight":150,"fps":12,"count":6},"boss_void_orb":{"frameWidth":180,"frameHeight":180,"fps":12,"count":6},"boss_abyss_aoe":{"frameWidth":180,"frameHeight":180,"fps":12,"count":6}};
const FX_IMAGES={};
if(typeof Image!=='undefined')for(const name of Object.keys(FX_META)){
 const img=new Image();img.decoding='async';AR60Assets.register(img, (window.__EMBED_ASSETS?.['assets/vfx/'+name+'.png'] || './assets/vfx/'+name+'.png'));FX_IMAGES[name]=img;
}
 // REV6 VFX readability pass: visual-only. No gameplay state, target logic or damage changes.
 function drawSkillBoltLink(ctx,fx,lowFx){
  const x0=fx.x0,y0=fx.y0,x1=fx.x,y1=fx.y,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
  if(!Number.isFinite(len)||len<1)return;
  const nx=-dy/len,ny=dx/len,phase=Math.max(0,Math.min(1,fx.t/.3));
  const points=[[x0,y0]],segments=7,seed=(x0*.019+y0*.031+x1*.013+y1*.027);
  for(let i=1;i<segments;i++){
   const u=i/segments,edge=Math.sin(Math.PI*u),jitter=(Math.sin(seed+i*2.41)*.68+Math.sin(seed*.7+i*4.13)*.32)*Math.min(11,len*.10)*edge;
   points.push([x0+dx*u+nx*jitter,y0+dy*u+ny*jitter]);
  }
  points.push([x1,y1]);
  ctx.save();ctx.globalAlpha*=Math.min(1,phase*2.3);
  ctx.lineJoin='round';ctx.lineCap='round';
  const stroke=(color,width)=>{ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
  if(!lowFx){stroke('#0b2844',11);stroke('#22b9ff',8);stroke('#5cf6f4',4);stroke('#f1ffff',1.8);}
  else {stroke('#123956',6);stroke('#bdfcff',2.7);}
  for(const v of [points[0],points[points.length-1]]){
   ctx.beginPath();ctx.arc(v[0],v[1],lowFx?3:5,0,Math.PI*2);ctx.fillStyle='#e4ffff';ctx.fill();
  }
  ctx.restore();
 }
 function drawSkillFlameCone(ctx,fx,lowFx){
  // The attack checks distance <= 110 + enemy.radius and angle <= PI/4.
  // Display the same 110-unit center-point cone; enemy radii are not altered.
  const radius=110,half=Math.PI/4,heading=fx.angle||0,life=.45;
  const remain=Math.max(0,Math.min(1,fx.t/life)),progress=1-remain;
  const a0=heading-half,a1=heading+half,fade=Math.min(1,remain*3.4);
  ctx.save();ctx.translate(fx.x,fx.y);ctx.globalAlpha*=fade;
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,radius,a0,a1);ctx.closePath();
  ctx.fillStyle=lowFx?'rgba(255,137,61,.14)':'rgba(255,115,43,.26)';ctx.fill();
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=lowFx?2.5:3.5;
  ctx.strokeStyle=lowFx?'#ffcb89':'#ffdc85';ctx.stroke();
  if(!lowFx){
   const inner=radius*(.37+.58*Math.min(1,progress*2.5));
   ctx.beginPath();ctx.arc(0,0,inner,a0+.07,a1-.07);ctx.strokeStyle='rgba(255,105,31,.88)';ctx.lineWidth=7;ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,inner,a0+.07,a1-.07);ctx.strokeStyle='#ffd36c';ctx.lineWidth=2;ctx.stroke();
   // Thin radial tongues emphasize heading without changing the hit cone.
   for(let i=-2;i<=2;i++){
    const theta=heading+i*half/3,r=radius*(.48+.12*Math.sin(i*2.3+progress*5));
    ctx.beginPath();ctx.moveTo(Math.cos(theta)*20,Math.sin(theta)*20);ctx.lineTo(Math.cos(theta)*r,Math.sin(theta)*r);
    ctx.strokeStyle='rgba(255,207,86,.32)';ctx.lineWidth=3;ctx.stroke();
   }
  }
  ctx.restore();
 }
function drawRev4FX(ctx,fx,lowFx=false){
 if(fx.c17MotionOwned)return;
 const data=FX_META[fx.name],img=FX_IMAGES[fx.name];
 if(!data||!img?.complete||!img.naturalWidth)return;
 const duration=fx.life||data.count/data.fps;
 const age=Math.max(0,duration-fx.t),frame=Math.min(data.count-1,Math.floor(age*data.fps));
 let size=fx.name==='hit_elite_arcane'?96:fx.name.startsWith('hit_')?64:90;
 if(fx.name==='boss_abyss_aoe')size=220;
 if(lowFx)size*=.74;
 ctx.save();ctx.translate(fx.x,fx.y);if(fx.angle)ctx.rotate(fx.angle);ctx.globalAlpha=lowFx?.72:1;
 ctx.drawImage(img,frame*data.frameWidth,0,data.frameWidth,data.frameHeight,-size/2,-size/2,size,size);ctx.restore();
}
function artReady(key){return ART[key]?.complete&&ART[key].naturalWidth>0}
function sheetDraw(ctx,artKey,specKey,frame,x,y,size){
 if(!artReady(artKey))return false;
 const sh=SPRITE_MANIFEST.sheets[specKey];if(!sh)return false;
 const n=Math.max(0,Math.min(sh.frames-1,Math.floor(frame)));
 const sx=(n%sh.columns)*sh.frameWidth,sy=Math.floor(n/sh.columns)*sh.frameHeight;
 ctx.drawImage(ART[artKey],sx,sy,sh.frameWidth,sh.frameHeight,Math.round(x),Math.round(y),size,size);
 return true;
}
function drawAtlas(ctx,key,frame,face,x,y,size){return sheetDraw(ctx,key,key,frame,x,y,size)}
function spriteAnim(sh,name,elapsed){
 const a=sh.animations[name]||Object.values(sh.animations)[0];
 const n=Math.max(0,Math.floor(elapsed*a.fps));
 return a.start+(a.loop?n%a.count:Math.min(a.count-1,n));
}
function frameForSprite(key,enemy,run){
 const sh=SPRITE_MANIFEST.sheets[key];if(!sh)return 0;
 const h=run.hazards.find(v=>v.owner===enemy.id);
 let state=key==='voidlord'?h?(h.pattern==='voidVolley'?'projectiles':h.pattern==='voidRing'?'aoe':'charge'):'idle':key==='imp'?(enemy.windup>0?'attack':(dist(enemy,run.hero)<120||dist(enemy,run.hero)>205?'move':'idle')):key==='watcher'?h?(h.pattern==='bossVolley'?'projectiles':h.pattern==='bossAOE'?'aoe':'charge'):'idle':
  key==='ogre'?h?(h.pattern==='ogreShock'?'shock':'charge'):'walk':
  key==='wraith'?(enemy.windup>0?'attack':'walk'):key==='bat'?'fly':'idle';
 const impHit=key==='imp'?run.effects.find(fx=>fx.type==='vfx'&&fx.name==='impRev2Hit'&&fx.unitId===enemy.id&&fx.t>0):null;
 if((impHit||enemy.hitFlash>0)&&sh.animations.hit)state='hit';
 const age=key==='imp'&&impHit?Math.max(0,impHit.life-impHit.t):key==='imp'&&state==='hit'?Math.max(0,(.08-enemy.hitFlash)*2.2):key==='imp'&&state==='attack'?Math.max(0,.7-enemy.windup):state==='hit'?.25-enemy.hitFlash: h?(h.warn-h.t):run.playtime;
 return spriteAnim(sh,state,Math.max(0,age));
}
// Sprite direction rows from supplied JSON: S,SW,W,NW,N,NE,E,SE.
function rev2FacingIndex(angle){const theta=(angle-Math.PI/2+Math.PI*2)%(Math.PI*2);return Math.round(theta/(Math.PI/4))%8}
// Blade hilt and tip in each 64px hero_attack frame, in sprite row order.
const HERO_ATTACK_BLADE=[
 [[19,46,8,58],[19,38,11,53],[17,27,8,17],[33,47,31,58],[20,46,6,59],[18,44,15,58]],
 [[20,44,8,55],[20,38,11,50],[16,25,5,17],[21,43,10,53],[21,46,5,57],[19,46,8,57]],
 [[22,44,8,53],[23,42,6,48],[15,36,5,31],[16,43,4,47],[20,44,4,47],[23,43,8,52]],
 [[21,46,10,53],[22,34,8,42],[15,28,5,19],[17,33,4,29],[20,37,3,36],[22,40,8,47]],
 [[42,42,51,55],[42,38,54,24],[42,32,54,20],[45,30,51,14],[47,30,57,11],[43,44,51,56]],
 [[41,42,51,55],[43,37,57,27],[43,30,58,20],[45,32,56,22],[45,29,59,18],[43,45,53,57]],
 [[41,42,52,56],[43,43,58,35],[45,43,61,41],[45,43,59,41],[48,44,62,41],[43,46,55,56]],
 [[41,43,51,54],[44,45,60,46],[43,48,58,54],[43,50,53,59],[43,47,57,54],[43,45,54,57]]
];
function drawBladeEnchantment(ctx,size,direction,frame,grade,time,boosted){
 const [hx,hy,tx,ty]=HERO_ATTACK_BLADE[direction][frame];
 const scale=size/64;
 const angle=Math.atan2(ty-hy,tx-hx);
 const [edge,core]=ENCHANTED_COLORS[grade];
 ctx.save();
 ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(hx*scale,hy*scale);ctx.lineTo(tx*scale,ty*scale);
 ctx.strokeStyle=edge;ctx.globalAlpha=.72;ctx.lineWidth=(boosted?7:5)*scale;ctx.stroke();
 ctx.strokeStyle=core;ctx.globalAlpha=.95;ctx.lineWidth=2.2*scale;ctx.stroke();
 ctx.restore();
 const along=.54+.17*Math.sin(time*45);
 drawEnchantElement(ctx,(hx+(tx-hx)*along)*scale,(hy+(ty-hy)*along)*scale,angle,grade,scale*(boosted?.66:.48));
}
function drawHeroRev2(ctx,hero,run,size=64){
 if(run.scene==='COMBAT'&&hero.hp>0&&artReady('heroAttack')){
  const strike=run.effects.findLast(fx=>fx.type==='finisherFx'&&fx.kind==='storm'&&fx.t>0);
  if(strike){
   const age=Math.max(0,strike.life-strike.t);
   if(age<(strike.index===4?.15:.18)){
    const sheet=SPRITE_MANIFEST.sheets.hero_attack;
    const direction=SPRITE_MANIFEST.directionOrder[rev2FacingIndex(strike.angle)];
    const phase=Math.min(5,Math.floor(age/.03+1e-8));
    // Contact is frame 3. Recover and wind up before the next scheduled hit.
    const pose=strike.index===4?Math.min(5,3+phase):(3+phase)%6;
    return sheetDraw(ctx,'heroAttack','hero_attack',sheet.animations[direction].start+pose,0,0,size);
   }
  }
 }
 const slam=hero.meleeMagicSlam;
 const slamAge=run.playtime-(slam?.at??-Infinity);
 if(slam&&run.scene==='COMBAT'&&conversionDevSpec(run)?.index===2&&slamAge>=0&&slamAge<.32&&artReady('heroWalk')){
  const frame=spriteAnim(SPRITE_MANIFEST.sheets.hero_run,SPRITE_MANIFEST.directionOrder[slam.direction],0);
  const down=slamAge<MELEE_MAGIC_SLAM_DELAY?slamAge/MELEE_MAGIC_SLAM_DELAY:Math.max(0,1-(slamAge-MELEE_MAGIC_SLAM_DELAY)/.16);
  const side=[1,-1,-1,-1,-1,1,1,1][slam.direction];
  ctx.save();
  ctx.translate(size*.5,size*.88);
  ctx.scale(1+down*.10,1-down*.29);
  ctx.translate(-size*.5,-size*.88);
  sheetDraw(ctx,'heroWalk','hero_run',frame,0,0,size);
  ctx.restore();
  const shoulderX=size*(.5+side*.15), shoulderY=size*(.48+down*.14);
  const handX=size*(.5+side*(.3-down*.03)), handY=size*(.22+down*.65);
  ctx.save();
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(shoulderX,shoulderY);
  ctx.lineTo(size*(.5+side*.26),size*(.37+down*.37));
  ctx.lineTo(handX,handY);
  ctx.strokeStyle='#202333';ctx.lineWidth=size*.13;ctx.stroke();
  ctx.strokeStyle='#8596af';ctx.lineWidth=size*.08;ctx.stroke();
  ctx.fillStyle='#c1cede';ctx.beginPath();ctx.arc(handX,handY,size*.045,0,Math.PI*2);ctx.fill();
  if(slam.sword){
   ctx.beginPath();ctx.moveTo(handX,handY);ctx.lineTo(handX+side*size*.16,handY+size*(.08+.18*(1-down)));
   ctx.lineWidth=size*.055;ctx.strokeStyle='#e2efff';ctx.stroke();
  }
  ctx.restore();
  return true;
 }
 const swing=hero.offhandSwing;
 const age=run.playtime-(swing?.at??-Infinity);
 const {width,height,windup,duration}=RANGED_SWING;
 if(swing&&run.scene==='COMBAT'&&(swing.finisher||[0,1].includes(conversionDevSpec(run)?.index))&&
    age>=0&&age<duration&&artReady('heroRangedSwing')){
  const phase=age+1e-9>=windup?1:0;
  const drawWidth=size*width/height;
  ctx.drawImage(ART.heroRangedSwing,phase*width,swing.direction*height,width,height,
   (size-drawWidth)/2,0,drawWidth,size);
  return true;
 }
 if(drawC17Hero(ctx,hero,run,size))return true;
 if(!artReady('heroWalk')||!artReady('heroAttack'))return false;
 const walkDir=rev2FacingIndex(Number.isFinite(hero.moveFacing)?hero.moveFacing:hero.facing);
 const attackDir=rev2FacingIndex(Number.isFinite(hero.attackFacing)?hero.attackFacing:hero.facing);
 const dirNames=SPRITE_MANIFEST.directionOrder;
 const walkSh=SPRITE_MANIFEST.sheets.hero_run,attSh=SPRITE_MANIFEST.sheets.hero_attack;
 const walkFrame=spriteAnim(walkSh,dirNames[walkDir],hero.moving?run.playtime:0);
 // OP-04: only when the result is already settled. Reuse approved walk sprite, no gameplay animation state.
 const endVisual=typeof window!=='undefined'?window.__arEndPresentation:null;
 if(endVisual?.kind==='hero' && Number.isFinite(endVisual.progress)){
   const p=clamp(endVisual.progress,0,1);ctx.save();
   ctx.translate(size*.5,size*.84);ctx.rotate(-1.14*Math.min(1,p*1.3));
   ctx.scale(1,1-.23*p);ctx.translate(-size*.5,-size*.84);
   ctx.globalAlpha*=AR35.deathAlpha(p);
   const shown=sheetDraw(ctx,'heroWalk','hero_run',walkFrame,0,0,size);
   ctx.restore();return shown;
 }
 const swinging=hero.attackAnim>0;
 const attackFrame=spriteAnim(attSh,dirNames[attackDir],Math.max(0,.5-hero.attackAnim));
 const ok=swinging?sheetDraw(ctx,'heroAttack','hero_attack',attackFrame,0,0,size):sheetDraw(ctx,'heroWalk','hero_run',walkFrame,0,0,size);
 // Independent lower-body walk slice during attacks. Full sheets stay as supplied.
 if(ok&&swinging&&hero.moving){
   const sx=(walkFrame%walkSh.columns)*walkSh.frameWidth;
   const sy=Math.floor(walkFrame/walkSh.columns)*walkSh.frameHeight+42;
   ctx.drawImage(ART.heroWalk,sx,sy,64,22,0,size*42/64,size,size*22/64);
 }
 const enchant=conversionDevSpec(run);
 if(ok&&swinging&&enchant?.index===3){
  drawBladeEnchantment(ctx,size,attackDir,attackFrame%attSh.columns,enchant.grade,run.playtime,run.cards.includes('C01'));
 }
 return ok;
}
const PALETTES={hero:['#121b2b','#e6dbbd','#79edcf','#1f4762','#e7ba83','#effafd'],SLIME_R1:['#172a27','#2c785c','#66d7a3','#b8fbe0','#193f3b','#e8fff6'],BAT_R1:['#201c38','#4f3a7e','#a280db','#dabffb','#322451','#ffb5ae'],SKELETON_R2:['#121b2a','#8795a5','#e6e7d7','#b9d5df','#637184','#fa9476'],BAT_R2:['#1c1b39','#544585','#aa92e3','#e0c7ff','#362a62','#ffadb8'],ELITE_OGRE:['#21172c','#66436c','#c17bb6','#f5b3ca','#36223f','#ffe1ab'],BOSS_WATCHER:['#121628','#42305e','#8b67c6','#c5a4fa','#301f46','#f7b9d2'],SUMMON_SLIME:['#251e36','#654780','#b67ada','#e7cafa','#4a3062','#fce5ff']};
// 16x16 authored pixel glyphs; consistent feet anchor. 0 transparent, 1..5 palette index.
const GLYPHS={
 hero:[
 '0000000011000000','0000000111100000','0000001222100000','0000012222210000',
 '0000012545210000','0000012444210000','0000002333200000','0000012333210000',
 '0000123333321000','0001123333321100','0011123333321110','0000112333211000',
 '0000012333210000','0000011001100000','0000110000110000','0000110000110000'],
 slime:[
 '0000000000000000','0000000000000000','0000000000000000','0000000000000000',
 '0000001221000000','0000012222210000','0000122222221000','0001222222222100',
 '0012222552222210','0122222552222221','0122233223322221','0122233223322221',
 '0012222222222210','0001222222222100','0000111111110000','0000000000000000'],
 bat:[
 '0000000000000000','0000000000000000','0000000000000000','1100000000000011',
 '1210000000000121','1221000110001221','1222101221012221','1222212222122221',
 '0122222332222210','0012222522222100','0001222222221000','0000121111210000',
 '0000011001100000','0000000000000000','0000000000000000','0000000000000000'],
 skeleton:[
 '0000000000000000','0000011111100000','0000122222210000','0001222222221000',
 '0001225225221000','0001222222221000','0000122232210000','0000011111100000',
 '0000013333100000','0000123333210000','0000123333210000','0000113333110000',
 '0000013333100000','0000011001100000','0000110000110000','0000110000110000'],
 ogre:[
 '0001100000011000','0001221000122100','0001222111222100','0000122222221000',
 '0001225225221000','0012222222222100','0012222332222100','0122223333222210',
 '1222233333322221','1222233333322221','1222233333322221','0122233333322210',
 '0001223333221000','0000113333110000','0000110000110000','0001110000111000'],
 boss:[
 '0110000000000110','0121000000001210','0012100000012100','0012211111122100',
 '0001222222221000','0012222222222100','0122522442252210','1222222442222221',
 '1222233333322221','0122233333322210','0012233333322100','0001233333321000',
 '0001233333321000','0001133113311000','0011110000111100','0111000000001110']
};
const spriteCache={};
function spritePixels(ctx,glyph,pal,unit,anim=0,hit=false,facing='down'){const rows=GLYPHS[glyph];for(let y=0;y<rows.length;y++)for(let x=0;x<16;x++){const v=+rows[y][x];if(!v)continue;let offX=0,offY=0;
 if(glyph==='hero'&&y>=13){const step=[-1,0,1,0,-2,2];offX=step[(anim+(x<8?0:3))%6];}
 if(glyph==='bat'&&y<9&&Math.abs(x-8)>5)offY=[0,-1,-2,-1][anim%4];
 if(glyph==='boss'&&y<6&&Math.abs(x-8)>4)offY=[0,-1,0,1,0,-1][anim%6];
 let color=pal[v]||pal[1];if(glyph==='hero'&&facing==='up'&&y>=4&&y<=6&&v===5)color=pal[3];
 ctx.fillStyle=hit?'#fcffff':color;ctx.fillRect((x+offX)*unit,(y+offY)*unit,unit,unit)}}
function spriteFor(e,t){if(e.type==='VOID_LORD')return 'boss';if(e.type==='BOSS_WATCHER')return 'boss';if(e.type.startsWith('ELITE_OGRE'))return 'ogre';if(e.type.startsWith('SKELETON'))return 'skeleton';if(e.type.startsWith('BAT'))return 'bat';if(e.type.startsWith('IMP_')||e.type==='SUMMON_IMP')return 'bat';return 'slime'}
function roundRect(ctx,x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function drawMissingImpArt(ctx,size){ctx.save();ctx.strokeStyle='#ff626f';ctx.lineWidth=3;ctx.strokeRect(4,4,size-8,size-8);ctx.fillStyle='#ffe6e9';ctx.textAlign='center';ctx.font='bold 10px sans-serif';ctx.fillText('IMP PNG',size/2,size/2);ctx.restore();}
// REV5 approved room09 root sheets; no hit tests, RNG, or combat values here.
const ROOM09_ROOT_SHEETS={start:{key:'room9RootStart',count:6,fps:30},hold:{key:'room9RootHold',count:8,fps:10},release:{key:'room9RootRelease',count:6,fps:25},lowfx_hold:{key:'room9RootLowFx',count:8,fps:10}};
function drawRoom09Root(ctx,run){
 if(run.room!==8)return false;
 const v=run.hero.room09RootFx;
 if(!v||!['start','hold','release'].includes(v.phase))return false;
 const kind=(v.phase==='hold'&&run.settings.lowFx)?'lowfx_hold':v.phase;
 const spec=ROOM09_ROOT_SHEETS[kind],im=ART[spec.key];
 if(!im?.complete||im.naturalWidth!==spec.count*96||im.naturalHeight!==80)return false;
 const ticks=Math.max(0,Number(v.ageTicks)||0),frame=v.phase==='hold'?Math.floor(ticks*spec.fps/60)%spec.count:Math.min(spec.count-1,Math.floor(ticks*spec.fps/60));
 // Ground-anchored around the hero's feet; engine coordinates not tied to camera size.
 const width=76,height=width*80/96,footY=run.hero.y+7;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha=run.settings.lowFx?.85:1;
 ctx.drawImage(im,frame*96,0,96,80,run.hero.x-width*.5,footY-height*.76,width,height);
 ctx.restore();return true;
}
// SKILL SHIELD V1: visual feedback only, never changes damage state or RNG.
function drawSkillChoiceShield(ctx,run){
 const ticks=Number(run.hero?.skillChoiceShieldTicks)||0;
 if(run.scene!=='COMBAT'||ticks<=0)return false;
 const x=Math.round(run.hero.x),y=Math.round(run.hero.y)-21;
 const age=(60-ticks)/60,pulse=(1+Math.sin(age*Math.PI*8))*.5;
 const low=!!run.settings.lowFx;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=low?.82:.88;
 ctx.strokeStyle='#a6f7eb';ctx.lineWidth=low?2:2.7;
 ctx.beginPath();ctx.ellipse(0,0,29,43,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#f1ffff';ctx.lineWidth=1;
 ctx.beginPath();ctx.ellipse(0,0,32,46,0,-Math.PI/2+age*Math.PI*2,-Math.PI/2+age*Math.PI*2+Math.PI*.72);ctx.stroke();
 if(!low){
  ctx.fillStyle='rgba(100,242,231,'+(.04+.055*pulse).toFixed(3)+')';
  ctx.beginPath();ctx.ellipse(0,0,27,41,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#dafdf9';
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){const px=Math.cos(a)*29,py=Math.sin(a)*43;ctx.fillRect(Math.round(px)-2,Math.round(py)-2,4,4);}
 }
 ctx.restore();return true;
}

// C23_REGEN8_VFX: Deterministic world-space recovery visual; no simulation RNG or damage logic.
function drawCombatRegenFx(ctx,run,fx){
 const life=fx.life||.70,age=Math.max(0,life-fx.t),phase=Math.max(0,Math.min(1,age/life));
 const fade=Math.max(0,Math.min(1,age/.09,fx.t/.22));
 if(fade<=0)return;
 const x=run.hero.x,y=run.hero.y,low=!!run.settings?.lowFx;
 ctx.save();ctx.translate(Math.round(x),Math.round(y+14));ctx.globalAlpha=fade;
 // Elliptical rune on the floor; scale keeps it visually beneath the hero, not over the sprite.
 ctx.save();ctx.scale(1,.34);
 const radius=23+phase*17;
 if(!low){ctx.shadowColor='#46ffac';ctx.shadowBlur=15;}
 ctx.strokeStyle='#6bffb9';ctx.lineWidth=low?3:4;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#d4ffe2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,radius-8,0,Math.PI*2);ctx.stroke();ctx.restore();
 // Rising shards/plus runes follow fixed paths; no random() or extra run state.
 const count=low?4:9;
 for(let i=0;i<count;i++){
  const angle=(i/count)*Math.PI*2+.43;
  const spread=(low?17:22)+i%3*4;
  const bx=Math.cos(angle)*spread,by=Math.sin(angle)*5;
  const lift=phase*(28+(i%4)*8);
  const px=Math.round(bx+Math.sin(phase*6+i*2.3)*3),py=Math.round(by-13-lift);
  const sz=low?3:(i%3===0?5:3);
  ctx.fillStyle=i%3===0?'#d9ffe6':i%2?'#87ffd0':'#43e7a2';
  ctx.fillRect(px,py,sz,sz);
  if(!low&&i%3===0){ctx.fillRect(px+sz+2,py-1,2,2);}
 }
 ctx.restore();
 // Actual restored value, never the theoretical maximum, appears over the hero.
 ctx.save();ctx.globalAlpha=fade;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='900 18px system-ui';ctx.lineWidth=4;ctx.lineJoin='round';
 ctx.strokeStyle='#0d3424';const ty=y-42-phase*19;
 ctx.strokeText(fx.text||'',x,ty);ctx.fillStyle='#8dffc0';ctx.fillText(fx.text||'',x,ty);
 ctx.restore();
}

// C21_FRONT_FIRE_ZONE_APPROVED_VFX_20261110
// C21_DAMAGE10_DEV_20261110: DEV test tuning fireZoneDamage 3 -> 10; VFX unchanged.
// Approved design: cast flame wave, leave a damaging floor area IN FRONT of the hero for exactly 2s.
// Dedicated transparent pixel strips. All frame and particle choices are deterministic render-only.
const C21_FX_SOURCES={"spawn":"./assets/png/1cba3de7216701668230204b05030b6aa965c28d45299dd7fe741219ae120b7d.webp","loop":"./assets/png/3a5abbd67f158aedae1326f9dd4294807a3486f7225cc4574f68deff14cd63b6.webp","contact":"./assets/png/cf2825b75dfa291982beca5d51f7bcf5bd309bf23cd5500a6544633b2ebcec51.webp","fade":"./assets/png/323aae35710e8ef7a6e6ff6ce6d65d21dbda69e6a4e2cfae29e2635cf9902e70.webp"};
const C21_FX_IMAGES={};
if(typeof Image==='function')for(const [key,src] of Object.entries(C21_FX_SOURCES)){
 const img=new Image();AR60Assets.register(img, src);C21_FX_IMAGES[key]=img;
}
function drawC21Sheet(ctx,key,frame,x,y,w,h,low){
 const image=C21_FX_IMAGES[key];const count=key==='contact'?6:key==='fade'?6:8;
 const iw=key==='contact'?64:128,ih=key==='contact'?64:96;
 if(!image?.complete||!image.naturalWidth)return false;
 ctx.save();ctx.globalAlpha*=low?.78:1;
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,Math.min(count-1,Math.max(0,frame))*iw,0,iw,ih,x-w/2,y-h/2,w,h);
 ctx.restore();return true;
}
function drawC21FireZone(ctx,run,z){
 const left=Math.max(0,Math.min(CARD_DEV_TUNING.fireZoneDuration,Number(z.left)||0));
 if(!left||!Number.isFinite(z.x)||!Number.isFinite(z.y))return;
 const age=CARD_DEV_TUNING.fireZoneDuration-left;
 const low=!!run.settings?.lowFx;
 let kind,frame;
 if(age<.25){kind='spawn';frame=Math.min(7,Math.floor(age/.25*8));}
 else if(left<=.30){kind='fade';frame=Math.min(5,Math.floor((.30-left)/.30*6));}
 else{kind='loop';frame=low?0:(Math.floor((age-.25)*10)%8);}
 const ok=drawC21Sheet(ctx,kind,frame,Math.round(z.x),Math.round(z.y)+2,128,96,low);
 // Resilient minimal floor mark while image bytes are decoding, never a player-centered shield.
 if(!ok){ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle='#ff7424';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(z.x,z.y+2,CARD_DEV_TUNING.fireZoneRadius,30,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
}
function drawC21FireContact(ctx,run,fx){
 const life=fx.life||.30,age=Math.max(0,life-fx.t),frame=Math.min(5,Math.floor(age/life*6));
 drawC21Sheet(ctx,'contact',frame,Math.round(fx.x),Math.round(fx.y)-9,64,64,!!run.settings?.lowFx);
}


// C22 APPROVED BURST VFX — independent transparent 8-frame sprites, no gameplay damage changes.
const C22_BURST_IMAGE=typeof Image==='function'?new Image():{complete:false,naturalWidth:0};
AR60Assets.register(C22_BURST_IMAGE, './assets/png/9535d5e19938ded68dafed81b27384842a6f8432e935bea38ce7781756d5818e.webp');
function drawC22BurstVfx(ctx,run,fx){
 const life=fx.life||.4;
 const age=Math.max(0,life-fx.t);
 const idx=Math.max(0,Math.min(7,Math.floor(age/life*8)));
 const active=(run.effects||[]).filter(e=>e.type==='burnBurstFx').length;
 const alpha=(active>3?.65:.95)*(run.settings?.lowFx?.75:1);
 const sz=(fx.radius||68)*2;
 if(C22_BURST_IMAGE.complete&&C22_BURST_IMAGE.naturalWidth){
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;
  ctx.drawImage(C22_BURST_IMAGE,idx*160,0,160,160,
    Math.round(fx.x-sz/2),Math.round(fx.y-sz/2),sz,sz);
  ctx.restore();
 }else{
  ctx.save();ctx.strokeStyle='#ffad43';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius*age/life,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
}
const C17_ATLAS_SOURCE='./assets/png/f74520ac749f12bf15ca6cd89f1a1a8f13392408dab9e1b5aa4ac208e9a2be11.webp';
// Clean C17 motion and projectile sheets. The original atlas supplies impact frames only.
const C17_ATLAS_IMAGE=typeof Image==='function'?new Image():{complete:false,naturalWidth:0};
AR60Assets.register(C17_ATLAS_IMAGE, C17_ATLAS_SOURCE);
function drawC17Cell(ctx,cell,x,y,w,h){
 if(!C17_ATLAS_IMAGE.complete||C17_ATLAS_IMAGE.naturalWidth!==1024||C17_ATLAS_IMAGE.naturalHeight!==1536)return false;
 ctx.imageSmoothingEnabled=false;ctx.drawImage(C17_ATLAS_IMAGE,(cell%4)*256,Math.floor(cell/4)*256,256,256,x,y,w,h);return true;
}
function drawC17Hero(ctx,hero,run,size=64){
 const motion=run.c17Motion;if(!motion||run.scene!=='COMBAT')return false;
 const phase=c17Phase(motion.age),angle=motion.angle;
 const push=phase.name==='prepare'?-3:phase.name==='slash'?8:phase.name==='hold'?6:Math.max(0,6*(C17_RULES.total-motion.age)/.31);
 const dx=Math.cos(angle)*push,dy=Math.sin(angle)*push;
 ctx.save();ctx.translate(dx,dy);
 let ok=false;
 if(Math.abs(Math.cos(angle))>=Math.SQRT1_2){
  if(Math.cos(angle)<0){ctx.translate(size,0);ctx.scale(-1,1);}
  const img=C17_HERO_CLEAN;
  if(img.complete&&img.naturalWidth===4272&&img.naturalHeight===357){
   const scale=size*.55/64;
   ctx.drawImage(img,phase.frame*356,0,356,357,size*.5-125*scale,size*.86-270*scale,356*scale,357*scale);
   ok=true;
  }
 }else if(typeof artReady==='function'&&artReady('heroAttack')){
  // Keep the established upright 8-direction hero artwork for vertical/diagonal views.
  const dir=rev2FacingIndex(angle),name=SPRITE_MANIFEST.directionOrder[dir];
  const animationAge=phase.name==='hold'?.28:Math.min(.49,motion.age/C17_RULES.total*.5);
  const frame=spriteAnim(SPRITE_MANIFEST.sheets.hero_attack,name,animationAge);
  ok=sheetDraw(ctx,'heroAttack','hero_attack',frame,0,0,size);
 }
 ctx.restore();return ok;
}
function drawC17Wave(ctx,run,p){
 const img=C17_GALE_CLEAN;
 if(p.type!=='c17ApprovedWave'||p.distance<=0||!img.complete||img.naturalWidth!==6144||img.naturalHeight!==512)return;
 const frame=Math.min(11,Math.floor(p.distance/p.reach*12));
 const scale=p.distance/C17_GALE_FRAME_RADII[frame];
 ctx.save();
 ctx.translate(p.originX,p.originY);
 ctx.rotate(p.angle);
 ctx.imageSmoothingEnabled=false;
 ctx.globalAlpha*=run.settings?.lowFx?.74:1;
 ctx.drawImage(img,frame*512,0,512,512,-128*scale,-256*scale,512*scale,512*scale);
 ctx.restore();
}
function drawC17Impact(ctx,run,fx){
 const progress=Math.max(0,Math.min(.999999,((fx.life||.24)-fx.t)/(fx.life||.24)));
 const size=run.settings?.lowFx?34:48;ctx.save();ctx.globalAlpha*=run.settings?.lowFx?.75:1;
 drawC17Cell(ctx,20+Math.floor(progress*4),fx.x-size/2,fx.y-size/2,size,size);ctx.restore();
}

const C17_HERO_CLEAN=typeof Image==='function'?new Image():{complete:false};
AR60Assets.register(C17_HERO_CLEAN, './assets/png/238ed6f93433243db779f1ee279c3c515d70b929242a18cfeea448b4c599be8d.webp');

const C17_GALE_CLEAN=typeof Image==='function'?new Image():{complete:false};
AR60Assets.register(C17_GALE_CLEAN, './assets/png/0120b38ef743f1e1b15a30b028f3fa7cd113801adfca841a284f23aec4c7c701.webp');
const C17_GALE_FRAME_RADII=[37.336, 48.166, 76.322, 104.48, 127.393, 149.272, 171.143, 193.041, 214.525, 235.478, 256.383, 275.262];

const commonRewardFx=new WeakMap();
function drawCommonRewardFx(ctx,run){
 const fx=commonRewardFx.get(run);
 if(!fx||run.scene!=='COMBAT'||run.hero.hp<=0)return;
 const now=performance.now();
 fx.started??=now;
 const t=(now-fx.started)/600;
 if(t>=1){commonRewardFx.delete(run);return;}
 const {x,y}=run.hero;
 ctx.save();
 ctx.globalAlpha=(1-t)*.8;
 ctx.strokeStyle='#ffd779';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(x,y+4,15+t*16,7+t*6,0,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#ffe4a0';
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3;
  ctx.fillRect(Math.round(x+Math.cos(angle)*(17+t*8)),Math.round(y-5-(12+i*3)*t+Math.sin(angle)*5),2,2);
 }
 ctx.restore();
}
const HERO_DAMAGE_NUMBER_LIFE=.68;
function drawCollectionDropLight(ctx,x,y,radius,alpha){
 ctx.save();
 ctx.globalAlpha=alpha;
 const light=ctx.createRadialGradient(x,y,0,x,y,radius);
 light.addColorStop(0,'#fffdf1');
 light.addColorStop(.16,'#fff9be');
 light.addColorStop(.32,'#ffcf55');
 light.addColorStop(.48,'#f4a52c85');
 light.addColorStop(1,'#f4a52c00');
 ctx.fillStyle=light;
 ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawCollectionDrops(ctx,run){
 const heroX=run.hero.x,heroY=run.hero.y-22;
 const lowFx=run.settings.lowFx;
 for(const drop of run.effects){
  if(drop.type!=='collectionDrop'||drop.t<=0)continue;
  const elapsed=COLLECTION_DROP_LIFE-drop.t;
  const flightTime=elapsed-COLLECTION_DROP_HOLD;
  if(flightTime>=COLLECTION_DROP_PULL){
   const flash=(flightTime-COLLECTION_DROP_PULL)/COLLECTION_DROP_FLASH;
   const alpha=(1-flash)**2;
   drawCollectionDropLight(ctx,heroX,heroY,20+10*flash,alpha*(lowFx?.65:1));
   ctx.save();
   ctx.globalAlpha=alpha*.8;
   ctx.strokeStyle='#fff3b0';
   ctx.lineWidth=1.5;
   ctx.beginPath();ctx.arc(heroX,heroY,7+13*flash,0,Math.PI*2);ctx.stroke();
   ctx.restore();
   continue;
  }
  // Start at the defeated monster, settle above the floor, then accelerate into the hero.
  const bounce=clamp(elapsed/.24,0,1);
  const groundY=drop.y-10;
  const dropY=drop.y-26+(groundY-drop.y+26)*bounce-(lowFx?0:21*Math.sin(Math.PI*bounce));
  const pull=clamp(flightTime/COLLECTION_DROP_PULL,0,1);
  const eased=pull*pull;
  const x=drop.x+(heroX-drop.x)*eased;
  const y=dropY+(heroY-dropY)*eased-(lowFx?0:18*Math.sin(Math.PI*eased));
  if(pull>0&&!lowFx){
   for(let index=4;index>=1;index--){
    const trail=Math.max(0,pull-index*.048)**2;
    drawCollectionDropLight(ctx,drop.x+(heroX-drop.x)*trail,
     groundY+(heroY-groundY)*trail-18*Math.sin(Math.PI*trail),
     11-index, .54*(1-index/5));
   }
  }
  const pulse=lowFx?0:1.5*Math.sin(elapsed*16);
  const radius=(lowFx?18:23)+pulse-8*eased;
  drawCollectionDropLight(ctx,x,y,radius,1);
  ctx.save();
  ctx.strokeStyle='#ffe999';ctx.lineWidth=1.1;
  ctx.beginPath();ctx.arc(x,y,radius*.29,0,Math.PI*2);ctx.stroke();
  ctx.restore();
 }
}
function drawHeroDamageNumbers(ctx,run,top,badgeOffset){
 const {hero}=run;
 const numbers=run.effects.filter(fx=>fx.type==='heroDamageNumber'&&fx.t>0);
 for(const fx of numbers){
  const y=AR35.damageTop(hero,top,badgeOffset,fx);
  ctx.save();
  ctx.globalAlpha=Math.min(1,fx.t/.2);
  ctx.font='900 21px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=AR12_FLAGS.b?2:4;ctx.lineJoin='round';ctx.strokeStyle='#160b14';
  ctx.strokeText(fx.text,hero.x,y);
  ctx.fillStyle='#ff8398';ctx.fillText(fx.text,hero.x,y);
  ctx.restore();
 }
 return numbers.length>0;
}
const BASIC_FINISHER_KINDS=['pierce','meteor','earth','execute'];
const FINISHER_STACK_LIMITS={storm:9,pierce:11,meteor:9,earth:9,execute:6,thunder:7,fire:7};
const FINISHER_STACK_ICONS={storm:'⚔',pierce:'➶',meteor:'✦',earth:'◎',execute:'◇',thunder:'ϟ',fire:'♨'};

function heroFinisherBadges(run){
 const basic=BASIC_FINISHER_KINDS[conversionDevSpec(run)?.index]??'storm';
 const badges=[];
 for(const [id,kind] of [['C25',basic],['C26','thunder'],['C27','fire']]){
  if(!run.cards.includes(id))continue;
  const limit=FINISHER_STACK_LIMITS[kind];
  const readyAt=limit-1;
  const count=clamp(run.finisherCounts?.[id]??0,0,readyAt);
  const ready=finisherReady(run,id,limit);
  badges.push({text:FINISHER_STACK_ICONS[kind]+' '+count+'/'+readyAt,ready});
 }
 if(rageActive(run))badges.push({text:'분노',ready:true});
 return badges;
}
function drawHeroFinisherBadges(ctx,badges,cx,y,left,right){
 if(!badges.length)return;
 ctx.save();
 ctx.font='bold 11px system-ui';
 ctx.textAlign='center';ctx.textBaseline='middle';
 const widths=badges.map(({text})=>Math.ceil(ctx.measureText(text).width)+10);
 const total=widths.reduce((sum,width)=>sum+width,0)+(widths.length-1)*3;
 let x=clamp(cx-total/2,left,Math.max(left,right-total));
 for(const [i,badge] of badges.entries()){
  const width=widths[i];
  if(AR12_FLAGS.b){
   ar12Rect(ctx,x,y,width,16,badge.ready?'#617886':'#536b7b');
   ar12Rect(ctx,x+1,y+1,width-2,14,'#15212d');ar12Rect(ctx,x+2,y+2,width-4,12,'#253443');
  }else{
   ctx.fillStyle=badge.ready?'#352a15':'#101827';ctx.fillRect(x,y,width,16);
   ctx.strokeStyle=badge.ready?'#ffd66e':'#465977';ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,width-1,15);
  }
  ctx.fillStyle=AR12_FLAGS.b?(badge.ready?'#b7c4c9':'#afc4cf'):(badge.ready?'#ffe9a4':'#e8f1ff');
  if(AR12_FLAGS.b)ar12BadgeText(ctx,badge.text,x,y,width,ctx.fillStyle);else ctx.fillText(badge.text,x+width/2,y+8);
  x+=width+3;
 }
 ctx.restore();
}

function drawHeroGauges(ctx,run,top,left,right,badges){
 const hero=run.hero;
 if(run.scene!=='COMBAT'||hero.hp<=0)return;
 const hpRatio=clamp(hero.hp/hero.maxHp,0,1);
 const xpCap=AutoRogueRules.xpToNext(run.combatLevel)||1;
 const xpRatio=run.rulesetVersion==='REV2'
  ? (run.combatLevel>=16?1:clamp(run.combatXp/xpCap,0,1))
  : 0;
 const x=hero.x-26,y=AR35.gaugeTop(hero,top,badges);
 ctx.save();
 if(AR12_FLAGS.b)ar12Frame(ctx,x-2,y-2,56,22);else{ctx.fillStyle='#080e19';ctx.fillRect(x-2,y-2,56,22);}
 if(AR12_FLAGS.b){ar12Rect(ctx,x,y,52,14,'#253646');ar12Rect(ctx,x,y+14,52,1,'#14212c');ar12Rect(ctx,x,y+15,52,3,'#253646');}else{ctx.fillStyle='#39485f';ctx.fillRect(x,y,52,14);ctx.fillRect(x,y+15,52,3);}
 const healing=run.effects.some(fx=>fx.type==='regenHeal'&&fx.t>0);
 if(AR12_FLAGS.b){ar12Rect(ctx,x,y,52*hpRatio,14,hpRatio<=.30?'#724659':healing?'#416b64':'#385967');ar12Rect(ctx,x,y+15,52*xpRatio,3,'#6f899d');}else{ctx.fillStyle=hpRatio<=.30?'#ff7188':healing?'#a8ffce':'#6ce9cb';ctx.fillRect(x,y,52*hpRatio,14);ctx.fillStyle='#9db4ff';ctx.fillRect(x,y+15,52*xpRatio,3);}
 ctx.font='bold 11px system-ui';
 ctx.textAlign='center';ctx.textBaseline='middle';
 const hp=String(Math.ceil(hero.hp));
 ctx.lineWidth=2;ctx.lineJoin='round';ctx.strokeStyle='#080e19';
 ctx.strokeText(hp,hero.x,y+7);
 ctx.fillStyle=AR12_FLAGS.b?'#b7c4c9':'#fff';ctx.fillText(hp,hero.x,y+7);
 ctx.restore();
 drawHeroFinisherBadges(ctx,badges,hero.x,y+21,left,right);
}
function unitDrawSize(e){
 return e.type===ROOM12_BOSS?156:e.type===ROOM12_ADD?65:e.type==='RIFT_RUSHER_R11'?100:e.type==='RIFT_ARCANIST_R11'?110:e.type==='RIFT_BULWARK_R11'?132:e.type==='ABYSS_STALKER_R10'?72:e.type==='VOID_WATCHER_R10'?96:e.type==='RIFT_EXECUTIONER_R10'?126:e.type==='SPORELING_R7'?44:e.type==='FUNGAL_GUARD_R7'?60:e.type==='ROOT_HUNTER_R8'?48:e.type==='FUNGAL_SENTRY_R8'?64:e.type==='RIFT_BREAKER_R8'?84:e.type==='MYCO_WEAVER_R9'?148:e.type==='VOID_LORD'?132:e.type==='BOSS_WATCHER'?104:e.type.startsWith('ELITE_OGRE')?70:e.type.startsWith('SKELETON')?44:e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'?52:e.type.startsWith('BAT')?36:34;
}
function drawChapter3Aura(ctx,run,enemy,size,originY){
 if(enemy.hero||enemy.hp<=0||!isChapter3Room(run.room))return;
 const boss=enemy.type==='BOSS_WATCHER'||enemy.type==='VOID_LORD';
 const elite=enemy.type.startsWith('ELITE_');
 const reduced=run.settings.lowFx;
 const radius=size*(boss?.86:elite?.88:.91);
 const seed=(enemy.id??0)*.618034;
 const time=reduced?0:run.playtime;
 ctx.save();
 ctx.translate(0,-size*originY*.47);
 ctx.scale(1,.85);

 // Smoke starts near the feet and disperses as it rises along the flanks.
 const wisps=reduced?4:boss?8:elite?7:6;
 const feet=size*originY*.47/.85;
 for(let i=0;i<wisps;i++){
  const side=i%2?-1:1;
  const phase=(time*.57+i*.173+seed)%1;
  const fade=Math.sin(phase*Math.PI)**.7;
  const drift=Math.sin(phase*5.3+seed+i*.82);
  const x=side*radius*(.31+.29*Math.sin(phase*2.3)+.10*drift);
  const y=feet+radius*(.06-phase*(boss?1.54:1.37));
  const width=radius*(.15+.19*phase);
  const height=radius*(.22+.18*phase);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(side*(.21+drift*.24));
  ctx.scale(width,height);
  const smoke=ctx.createRadialGradient(-side*.14,.22,.05,0,0,1);
  smoke.addColorStop(0,'rgba(32,16,48,.84)');
  smoke.addColorStop(.49,'rgba(68,38,91,.73)');
  smoke.addColorStop(.74,'rgba(106,69,135,.42)');
  smoke.addColorStop(1,'rgba(106,69,135,0)');
  ctx.globalAlpha*=fade*(boss?.83:.74);
  ctx.beginPath();
  ctx.moveTo(-.83,.24);
  ctx.bezierCurveTo(-1.03,-.14,-.67,-.5,-.51,-.55);
  ctx.bezierCurveTo(-.52,-.88,.12,-1.06,.33,-.69);
  ctx.bezierCurveTo(.69,-.71,1.04,-.43,.75,-.06);
  ctx.bezierCurveTo(1.09,.16,.71,.78,.30,.72);
  ctx.bezierCurveTo(-.02,1.02,-.67,.76,-.83,.24);
  ctx.fillStyle=smoke;
  ctx.fill();
  ctx.restore();
 }

 if(!reduced){
  const slots=boss?6:elite?4:3;
  for(let i=0;i<slots;i++){
   const cycle=time*(boss?1.96:1.63)+seed+i/slots;
   const phase=((cycle%1)+1)%1;
   if(phase>=.39)continue;
   const beat=Math.floor(cycle);
   const angle=i*Math.PI*2/slots+seed+beat*2.39996;
   const edge=.62+phase*.59;
   const length=radius*(boss?.32:.39);
   const bend=(i%2?1:-1)*length;
   ctx.save();
   ctx.rotate(angle);
   ctx.translate(radius*edge,0);
   ctx.globalAlpha=Math.sin(phase/.39*Math.PI)*.96;
   ctx.lineCap='round';
   ctx.lineJoin='round';
   ctx.beginPath();
   ctx.moveTo(-length*.22,0);
   ctx.lineTo(length*.18,bend*.19);
   ctx.lineTo(length*.35,-bend*.15);
   ctx.lineTo(length*.82,bend*.11);
   ctx.moveTo(length*.35,-bend*.15);
   ctx.lineTo(length*.59,-bend*.4);
   ctx.strokeStyle='#b277ea';
   ctx.lineWidth=Math.max(2.4,size*.051);
   ctx.stroke();
   ctx.strokeStyle='#08040d';
   ctx.lineWidth=Math.max(1.3,size*.031);
   ctx.stroke();

   const shard=Math.max(2,size*.055);
   ctx.translate(length*(.76+phase),bend*.39);
   ctx.rotate(phase*5+i);
   ctx.beginPath();
   ctx.moveTo(-shard,0);
   ctx.lineTo(0,-shard*.47);
   ctx.lineTo(shard,0);
   ctx.lineTo(0,shard*.47);
   ctx.closePath();
   ctx.fillStyle='#10071a';
   ctx.fill();
   ctx.strokeStyle='#9761c7';
   ctx.lineWidth=Math.max(1,size*.013);
   ctx.stroke();
   ctx.restore();
  }
 }
 ctx.restore();
}
const AR14_CRIT_LOOK=Object.freeze({spark:.15,pop:.10,peak:1.35,normalStroke:4,critStroke:6});
function drawAr14CritSpark(ctx,number,run,zoom,age){
 const q=age/AR14_CRIT_LOOK.spark;if(q<0||q>=1)return;
 const reduced=run.settings.lowFx||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dots=reduced?[[.05,-1,11],[-.84,-.48,10]]:[[.05,-1,15],[-.88,-.46,13],[.88,.06,12]];
 ctx.save();
 ctx.translate(number.x,number.y-Math.min(17,number.head*.24));
 ctx.scale(1/zoom,1/zoom);
 ctx.globalAlpha=(1-q)*(reduced?.55:1);
 ctx.lineCap='round';
 for(const [vx,vy,r] of dots){
  const x=vx*(r+q*11),y=vy*(r+q*11),a=(1-q*.65)*(vx===.05?8:5);
  ctx.beginPath();ctx.moveTo(x-a,y);ctx.lineTo(x+a,y);ctx.moveTo(x,y-a);ctx.lineTo(x,y+a);
  ctx.lineWidth=3;ctx.strokeStyle='#ff8f3a';ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-a*.65,y);ctx.lineTo(x+a*.65,y);ctx.moveTo(x,y-a*.65);ctx.lineTo(x,y+a*.65);
  ctx.lineWidth=1.5;ctx.strokeStyle='#fff1a3';ctx.stroke();
 }
 ctx.restore();
}
function drawEnemyDamageNumbers(ctx,run,camX,camY,w,h,zoom){
 const numbers=damageNumbersByRun.get(run);
 if(!numbers?.length)return;
 const living=new Map(run.enemies.filter(enemy=>!enemy.dead&&enemy.hp>0).map(enemy=>[enemy.id,enemy]));
 ctx.save();
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.lineJoin='round';
 ctx.strokeStyle='#101321';
 for(const number of numbers){
  const enemy=living.get(number.id);
  const x=enemy?.x??number.x,y=enemy?.y??number.y;
  if(x<camX-16||x>camX+w/zoom+16||y<camY||y>camY+h/zoom+16)continue;
  const age=1-number.t/DAMAGE_NUMBER_LIFE;
  const elapsed=age*DAMAGE_NUMBER_LIFE;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(number.critical)drawAr14CritSpark(ctx,number,run,zoom,elapsed);
  const pop=number.critical&&!reduced?1+(AR14_CRIT_LOOK.peak-1)*Math.max(0,1-elapsed/AR14_CRIT_LOOK.pop):1;
  const size=number.critical?30*pop:number.centerImpact?28:22;
  const label=number.critical?number.damage+'!':String(number.damage);
  ctx.font='900 '+size/zoom+'px system-ui';
  const margin=ctx.measureText(label).width/2+5/zoom;
  const drawX=clamp(x+number.lane*24/zoom,camX+margin,camX+w/zoom-margin);
  const drawY=Math.max(camY+(size/2+7)/zoom,y-number.head-(age*37+Math.abs(number.lane)*10)/zoom);
  ctx.globalAlpha=Math.min(1,number.t/.22);
  ctx.lineWidth=(number.critical?AR14_CRIT_LOOK.critStroke:AR14_CRIT_LOOK.normalStroke)/zoom;
  ctx.strokeStyle=number.critical?'#0d0806':'#101321';
  ctx.fillStyle=number.critical?'#ffb84d':number.centerImpact?'#ffffff':'#fff4d8';
  ctx.strokeText(label,drawX,drawY);
  ctx.fillText(label,drawX,drawY);
 }
 ctx.restore();
}
/* AR-10 visual-only renderer. Existing windup, frozen aim and cooldown are read-only. */
const AR10_R10_VISUAL=(()=>{
  function aim(ctx,run,z){
    if(run.room!==9)return;
    for(const e of run.enemies){
      if(e.dead||e.hp<=0||e.type!=='VOID_WATCHER_R10'||!e.sentryAim||e.windup<=0||e.windup>.45+1e-8)continue;
      const dx=e.sentryAim.x-e.x,dy=e.sentryAim.y-e.y,len=Math.hypot(dx,dy);
      if(len<1)continue;
      const ux=dx/len,uy=dy/len,limits=[ux>0?(895-e.x)/ux:ux<0?(65-e.x)/ux:Infinity,uy>0?(895-e.y)/uy:uy<0?(65-e.y)/uy:Infinity];
      const n=Math.max(0,Math.min(...limits,221*3.5)),close=e.windup<=.15+1e-8;
      if(n<4)continue;
      ctx.save();ctx.lineCap='round';ctx.setLineDash(close?[]:[4/z,8/z]);ctx.lineWidth=(close?6:3)/z;ctx.strokeStyle=close?'#29112c':'#27172b';
      ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+ux*n,e.y+uy*n);ctx.stroke();
      ctx.lineWidth=(close?3:1.5)/z;ctx.strokeStyle=close?'#ffe096':'#f2bdd59c';ctx.stroke();ctx.restore();
    }
  }
  // AR-09 R10 visual experiment: read authoritative warning + path; never write game state.
  function executioner(ctx,run,z){
    if(run.room!==9||run.scene!=='COMBAT')return;
    const c=CONFIG.foes.RIFT_EXECUTIONER_R10, lateEnabled=false;
    for(const e of run.enemies){
      if(e.type!=='RIFT_EXECUTIONER_R10'||e.dead||e.hp<=0||e.r8State!=='warn'||!(e.windup>0)||!e.dashVector)continue;
      // Match existing movement's step, vector, arena clamp and obstacle predicate.
      const dx=e.dashVector.x||1,dy=e.dashVector.y||0,lo=64+c.radius,hi=896-c.radius;
      let px=e.x,py=e.y, remaining=c.dashDistance;
      for(let i=0;i<128&&remaining>1e-5;i++){
        const step=Math.min(c.dashSpeed*CONFIG.tick,remaining);
        const dest={x:clamp(px+dx*step,lo,hi),y:clamp(py+dy*step,lo,hi)};
        if(pointBlocked(run,dest,c.radius))break;
        remaining-=Math.hypot(dest.x-px,dest.y-py); px=dest.x;py=dest.y;
        if(px===lo||px===hi||py===lo||py===hi)break;
      }
      const len=Math.hypot(px-e.x,py-e.y);
      if(len*z<5)continue;
      const ux=(px-e.x)/len,uy=(py-e.y)/len,late=lateEnabled&&e.windup<=.25+1e-8&&
        !(run.settings?.lowFx||window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const accent=late&&Math.floor((.25-e.windup)/.085)%2===0;
      const from=Math.min(5/z,len*.13),tip=len*.88;
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(uy,ux));
      ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
      ctx.beginPath();ctx.moveTo(from,0);ctx.lineTo(len,0);
      ctx.lineWidth=9/z;ctx.strokeStyle='#150a20';ctx.stroke();
      ctx.lineWidth=6/z;ctx.strokeStyle='#f7445e';ctx.stroke();
      ctx.lineWidth=2/z;ctx.strokeStyle=accent?'#fff2ae':'#ffc1a0';ctx.stroke();
      if(len*z>=22){
        const wing=Math.min(12/z,tip*.33),side=Math.min(9/z,wing*.75);
        ctx.beginPath();ctx.moveTo(tip-wing,-side);ctx.lineTo(tip,0);ctx.lineTo(tip-wing,side);
        ctx.lineWidth=10/z;ctx.strokeStyle='#150a20';ctx.stroke();
        ctx.lineWidth=5/z;ctx.strokeStyle=accent?'#fff4b1':'#ffd56e';ctx.stroke();
      }
      ctx.restore();
    }
  }

  function core(ctx,e,run,size){
    if(run.room!==9||e.type!=='VOID_WATCHER_R10')return;
    const imminent=e.windup>0&&e.windup<=.15+1e-8, c=CONFIG.foes[e.type],after=e.windup<=0&&e.attackCd>0&&e.attackCd<=c.interval-c.windup+.04;
    if(!imminent&&!after)return;
    const x=size/2,y=size*.42;
    ctx.save();ctx.beginPath();ctx.arc(x,y,imminent?7:4.5,0,Math.PI*2);
    ctx.fillStyle=imminent?'#fff1c1':'#334c64';
    ctx.globalAlpha=imminent&&(Math.floor(e.windup/.04)%2===0)?.68:1;
    ctx.fill();
    ctx.strokeStyle=imminent?'#fc8c86':'#9bc1cf';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();
  }
  function bolt(ctx,p,run){
    if(run.room!==9||p.type!=='r10WatcherBolt')return;
    const scale=Math.abs(ctx.getTransform().a)||1;
    ctx.save();ctx.strokeStyle='#fff2aa';ctx.lineWidth=1/scale;ctx.beginPath();
    ctx.arc(p.x,p.y,p.radius+.65,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  return Object.freeze({aim,core,bolt,executioner});
})();

/* AR-08, visual only: a short reminder at the final R8 wave. */
const AR08_CUE_SECONDS=4;
function ar08CueState(run){
 if(run.room!==7||run.scene!=='COMBAT')return null;
 const waves=roomConfigForRun(run).waves,idx=waves.length-1;
 if(idx<0||!run.waveSpawnFlags[idx])return null;
 const age=run.roomTimer-waves[idx].at;
 if(age<0||age>=AR08_CUE_SECONDS)return null;
 const live=run.enemies.filter(e=>e.type==='FUNGAL_SENTRY_R8'&&!e.dead&&e.hp>0);
 if(!live.length)return null;
 return {live,opacity:Math.min(1,(AR08_CUE_SECONDS-age)/.4)};
}
function drawAr08Cue(c,run,camX,camY,w,h,z){
 const state=ar08CueState(run);if(!state||w<160||h<180)return;
 const cx=w/2,cy=h/2,off=new Map(),color='#ffe294';
 c.save();c.globalAlpha=state.opacity;
 c.lineJoin='round';c.lineCap='round';
 for(const e of state.live){
  const x=(e.x-camX)*z,y=(e.y-camY)*z;
  if(x>=27&&x<=w-27&&y>=83&&y<=h-52){
   const r=Math.min(33,Math.max(15,e.radius*z+5));
   c.lineWidth=5;c.strokeStyle='#18131a';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   c.lineWidth=2;c.strokeStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
   c.fillStyle=color;c.beginPath();c.moveTo(x,y-r-1);c.lineTo(x-5,y-r-7);c.lineTo(x+5,y-r-7);c.closePath();c.fill();
  }else{
   const ang=Math.atan2(y-cy,x-cx),sector=(Math.round(ang/(Math.PI/4))+8)%8;
   if(!off.has(sector))off.set(sector,{ang,count:0});
   off.get(sector).count++;
  }
 }
 for(const {ang,count} of off.values()){
  const dx=Math.cos(ang),dy=Math.sin(ang),b=dy<0?cy-88:h-60-cy;
  const t=Math.max(0,Math.min((cx-23)/(Math.abs(dx)||.001),b/(Math.abs(dy)||.001)));
  const x=cx+dx*t,y=cy+dy*t;
  c.save();c.translate(x,y);c.rotate(ang);c.beginPath();c.moveTo(9,0);c.lineTo(-5,-7);c.lineTo(-2,0);c.lineTo(-5,7);c.closePath();c.strokeStyle='#211821';c.lineWidth=4;c.stroke();c.fillStyle=color;c.fill();c.restore();
  if(count>1){c.font='bold 12px system-ui';c.textAlign='center';c.strokeStyle='#211821';c.lineWidth=4;c.strokeText(String(count),x-dx*14,y-dy*14+4);c.fillStyle=color;c.fillText(String(count),x-dx*14,y-dy*14+4);}
 }
 const bw=148,y=46; c.fillStyle='#231c27ed';c.strokeStyle='#9c7849';c.lineWidth=1;c.beginPath();c.roundRect(cx-bw/2,y,bw,28,9);c.fill();c.stroke();
 c.textAlign='center';c.textBaseline='middle';c.font='bold 13px system-ui';c.fillStyle=color;c.fillText('남은 균사 포탑 '+state.live.length+'기',cx,y+14);
 c.restore();
}


const AR23_CHOICE='ar23_AB_choice',AR23_GUIDE='ar23_AB_first_guide',AR23_WARN='ar23_AB_first_evade';
// Read legacy choices without rewriting them. A missing choice was the old default (A).
const AR37_DRAG_GUIDE='ar37_screen_drag_guide_v1';
let ar37InputOrigin='new';
try{
 const legacy=localStorage.getItem(AR23_CHOICE);
 if(legacy==='B')ar37InputOrigin='B';
 else if(legacy==='A'||localStorage.getItem(AR23_GUIDE)==='1'||localStorage.getItem(CONFIG.saveKey)||localStorage.getItem(PROFILE_SAVE_KEY))ar37InputOrigin='A';
}catch(_){}
const ar23Runs=new WeakMap();
let ar23Listeners=null;
function ar23Get(run){let s=ar23Runs.get(run);if(!s){s={guide:false,moved:false,movedAt:null,warnUntil:0,resumedRoom:null,dragRoom:null};ar23Runs.set(run,s);}return s;}
function ar23Seen(k){try{return localStorage.getItem(k)==='1'}catch(_){return false}}
function ar23Set(k){try{localStorage.setItem(k,'1')}catch(_){}}
function ar23GuideOn(run){const s=ar23Get(run);return run.room===0 && s.guide && !s.moved && run.roomTimer<3 && !run.awaitingResume;}
function ar23DrawGuide(ctx,run){const s=ar23Get(run),fade=run.room===0&&s.guide&&s.movedAt!==null&&run.roomTimer<3&&!matchMedia('(prefers-reduced-motion:reduce)').matches?Math.max(0,1-(run.roomTimer-s.movedAt)/.14):0;if(!ar23GuideOn(run)&&fade<=0)return;const h=run.hero,a=h.facing;
 ctx.save();ctx.globalAlpha=fade||1;ctx.fillStyle='rgba(100,255,219,.18)';ctx.strokeStyle='rgba(122,255,225,.58)';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(h.x,h.y);ctx.arc(h.x,h.y,swordRadius(run),a-SWORD_HALF_ARC,a+SWORD_HALF_ARC);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
function ar23Hud(run){const a=$('arena');if(!a)return;const s=ar23Get(run);let guide=a.querySelector('.ar37-drag-guide');
 const active=s.dragRoom===run.room&&!s.moved&&run.roomTimer<3&&!run.awaitingResume&&!currentDialog;
 if(active&&!guide)a.insertAdjacentHTML('beforeend','<div role="status" class="ar37-drag-guide"><span aria-hidden="true">☝</span> 화면을 드래그해 이동</div>');
 if(!active&&guide)guide.remove();
 if(run.room<2&&!ar23Seen(AR23_WARN)&&((run.hazards||[]).length||run.enemies.some(e=>!e.dead&&e.hp>0&&e.windup>0))){
  ar23Set(AR23_WARN);s.warnUntil=run.playtime+1.8;
 }
 let n=a.querySelector('.ar23-evade');const warn=run.room<2&&s.warnUntil>run.playtime;
 if(warn&&!n)a.insertAdjacentHTML('beforeend','<div role="status" class="ar23-evade">붉은 예고선 밖으로 이동해 회피!</div>');
 if(!warn&&n)n.remove();
}
function ar23Synergy(data,run){
 if(run.cardSelectionCount!==0)return '';
 const explicit=data.requiresAll||[];
 const basic={C01:['기본 회전검'],C02:['기본 회전검'],C03:['기본 회전검'],C05:['번개 구체'],C06:['번개 구체'],C08:['화염 파동'],C09:['화염 파동']};
 const labels=explicit.length?explicit.map(id=>AutoRogueRules.CARDS.find(c=>c.id===id)?.name||id):basic[data.id];
 if(!labels)return '';
 return '<span class="ar23-synergy" title="'+esc(labels.join(' · '))+'">시너지 · '+esc(labels.join(' · '))+'</span>';
}
function ar23Stick(){
 const arena=$('arena'),scale=$('ar37DragScale');if(!arena||!scale)return;
 ar23Listeners?.abort();ar23Listeners=new AbortController();const opt={signal:ar23Listeners.signal};
 const state=ar23Get(RUN);
 if(RUN.awaitingResume)state.resumedRoom=RUN.room;
 if(!RUN.awaitingResume&&state.resumedRoom!==RUN.room&&RUN.roomTimer<.15){
  const originalFirst=RUN.room===0&&!ar23Seen(AR23_GUIDE);
  if(originalFirst){state.guide=true;ar23Set(AR23_GUIDE);}
  if(scale.offsetWidth&&((originalFirst&&ar37InputOrigin==='new')||ar37InputOrigin==='A')&&!ar23Seen(AR37_DRAG_GUIDE)){
   state.moved=false;state.dragRoom=RUN.room;ar23Set(AR37_DRAG_GUIDE);
  }
 }
 let cx=0,cy=0;
 const update=e=>{
  const b=scale.getBoundingClientRect(),radius=Math.max(5,Math.min(b.width,b.height)*.34);
  const dx=e.clientX-cx,dy=e.clientY-cy,dist=Math.hypot(dx,dy);
  const mag=dist<=4?0:Math.min(1,(dist-4)/(radius-4));
  joystickState.x=dist?dx/dist*mag:0;joystickState.y=dist?dy/dist*mag:0;
  if(mag>0&&state.dragRoom===RUN.room)state.moved=true;
  syncControls();ar23Hud(RUN);
 };
 arena.addEventListener('pointerdown',e=>{
  if((e.pointerType!=='touch'&&e.pointerType!=='pen'&&(e.pointerType!=='mouse'||e.button!==0||!scale.offsetWidth))||RUN.scene!=='COMBAT'||currentDialog||RUN.awaitingResume||RUN.backgroundPaused||RUN.manualPaused||joystickState.active||!e.isPrimary)return;
  if(e.target.closest('button,a,input,[role="button"]'))return;
  const a=arena.getBoundingClientRect();
  if(e.clientY<a.top||e.clientY>=a.bottom||e.clientX<a.left||e.clientX>=a.right)return;
  if(Array.from(arena.querySelectorAll('.s37-slots .weapon')).some(n=>{const q=n.getBoundingClientRect();return e.clientX>=q.left-6&&e.clientX<=q.right+6&&e.clientY>=q.top-6&&e.clientY<=q.bottom+6;}))return;
  cx=e.clientX;cy=e.clientY;
  e.preventDefault();joystickState.active=true;joystickState.id=e.pointerId;arena.setPointerCapture(e.pointerId);update(e);
 },opt);
 arena.addEventListener('pointermove',e=>{if(joystickState.active&&joystickState.id===e.pointerId){e.preventDefault();update(e)}},opt);
 const release=e=>{if(joystickState.id!==e.pointerId)return;if(e.cancelable)e.preventDefault();joystickState.active=false;joystickState.id=null;joystickState.x=0;joystickState.y=0;syncControls();};
 arena.addEventListener('pointerup',release,opt);arena.addEventListener('pointercancel',release,opt);arena.addEventListener('lostpointercapture',release,opt);
 ar23Hud(RUN);
}


const AR29_ASSET_REVIEW=Object.fromEntries(Object.entries({"floor2":"./assets/png/de36e8e9544bc51de6c4d2b9e2e1af10e7c2676338e26d14f7c0eb2f0995130f.webp","floor5":"./assets/png/1445ad305248989ababd676e169437d8435ce059e9524d9a642bc014e45cf376.webp","floor6":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","floor7":"./assets/png/d9aa68a6aa33ad8574d10eb60e03aff14a1378db2de92aeee50f96e29aa7125c.webp","floor9":"./assets/png/2d57dccb819eab10922262e93864fa51826026d3d6e1cf7805405f2279f015ae.webp","floor12":"./assets/png/9d606eac923535768ea618a0887488918cb3b9b50e356094c013d419a4a03a0b.webp","floor13":"./assets/png/b52e921d5aed1f4a7357864a567748020c82a72c8354f984dcf6a931221a9abb.webp","floor14":"./assets/png/407d5c5eec1015ed3150d6a87ac5dedda84f6bee6889d52201f92fb8dfcc7689.webp","floor17":"./assets/png/31cfc24f7dc7423a635701bdddbfe0645b3f4e417ebe944dad3ef0cb652073f7.webp","floor18":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","floor3":"./assets/png/6bc122e68209ca84aafe38c013cb4c11cc6a82e502532f173c8daa330fbe7be6.webp","floor4":"./assets/png/f7ae8d6f1cd93cc927e57b69bf13afbff19d4270b8450ebc1fe32e1bf842f22d.webp","nw3":"./assets/png/9958b360cf8c0a384489dfb37b311a89413438250c769c80dbc7835c17ca0e53.webp","wall4":"./assets/png/e62b76d35d615e4532b984a465aa2d6d2cf5080a69f49d829c5b95a93300f4ed.webp","chest4l":"./assets/png/f0a73080faa6412fd7a126da46c88e75c41339ad10b9d40fb589804ea68fb679.webp","chest4r":"./assets/png/fd55719752d05edb2e719ae2229d84057a8b4b22b30a3d7d647e88d8c7d87185.webp","left15":"./assets/png/7772a97d68598f21c49b207c08256d54191f94282da112d13ee775a58ee73e91.webp","right15":"./assets/png/d66352f240811fd1ba79db70fb55959489203780d6ebdebf840c4be08a1f5c0f.webp","floor15":"./assets/png/6046f66e8343cd80d3ed722bae7aae358165a394a7ba6d962cc6d9bad2249e2a.webp","floor16":"./assets/png/504b2ba18337bab3368d0419d01099d05577205fdd4390e6ebdf66a26cac8b21.webp","shelf16a":"./assets/png/c908652e54f65b0fee1eea1492f72af22a6cdd1cb8592abf9c1c7fa9eec935fc.webp","shelf16b":"./assets/png/01f84e6dc518ca0e81987751e4b019212011073c88d1616ef66b49ef3c406c57.webp","wall16":"./assets/png/8e4ff4ae3dbf5b8e1acfd7f0b6afefb180ddd196339dae7bb7bb2953f4cb4ea8.webp"}).map(([k,src])=>{const im=new Image();AR60Assets.register(im, src);return [k,im]}));
const AR29_R18_FLOOR=new Image();AR60Assets.register(AR29_R18_FLOOR, "./assets/png/55c17740e6e004769e566d717674dcc36d19ed6d16de6c8a81cb98ab8800d496.png");
const AR29_R03_FLOOR=new Image(),AR29_R03_NW_DECOR=new Image();AR60Assets.register(AR29_R03_FLOOR, "./assets/png/43215e27ef08bf8f163abc64b6b8ba7251bd4148018fb855be31b14e1d331a45.png");AR60Assets.register(AR29_R03_NW_DECOR, "./assets/png/24592035be73f1891ee5afd3b68da5062ae197e02c5dc66de416533bcdc1dcd8.webp");
const AR29_R04_FLOOR=new Image();AR60Assets.register(AR29_R04_FLOOR, "./assets/png/702c43df544b6f9edbfe887197138a9a5fd587661d87fd5a4dc1e5981b34b835.png");
const AR29_R07_FLOOR=new Image();AR60Assets.register(AR29_R07_FLOOR, "./assets/png/c01f4ca50074c260521167e07c22dd76ccc899a2ae6d4132ff128dd0cf414648.png");
const AR29_R01_FLOOR=new Image();AR60Assets.register(AR29_R01_FLOOR, "./assets/png/b61e54c7d56369f648d843d63d0b465e7b5d9a48be0ae67156538fe8df37f6b0.png");
const AR29_R02_FLOOR=new Image();AR60Assets.register(AR29_R02_FLOOR, "./assets/png/87f2cac2c4a5c7d42c9f610467862b8cf06a6020a14d588bce51e5b8f8cb7cb9.webp");
const AR29_R05_FLOOR=new Image();AR60Assets.register(AR29_R05_FLOOR, "./assets/png/fc49d81140a910ed51d390666e55bb3a5c6539dea0002c719348e0938e25d8fb.png");
const AR29_R06_FLOOR=new Image();AR60Assets.register(AR29_R06_FLOOR, "./assets/png/18794bafe2c004b3734c0e105db7407c8a48f1cc3d82599564f667aeb82839ed.webp");
const AR29_R08_FLOOR=new Image();AR60Assets.register(AR29_R08_FLOOR, "./assets/png/659f7909b8c3d1d4c565774ebc628f38873c92049fdf471792d297c0e49ef157.png");
const AR29_R09_FLOOR=new Image();AR60Assets.register(AR29_R09_FLOOR, "./assets/png/e8f4d9c270692ecbba5f07389ec3d289c106db03c5a78d8d2a2df959bee6341f.webp");
const AR29_R10_FLOOR=new Image();AR60Assets.register(AR29_R10_FLOOR, "./assets/png/c038f8c8c7ea3045f83ba4980f906c57747ccbd67fcf766084e3d0ed2b593b45.webp");
const AR29_R12_FLOOR=new Image();AR60Assets.register(AR29_R12_FLOOR, "./assets/png/0c38e136751577c4d2c50b81248e6b893033878ffd782824b3f72504f2f87159.webp");
const AR29_R13_FLOOR=new Image();AR60Assets.register(AR29_R13_FLOOR, "./assets/png/c25c02fa2f45f7d8e1ba83e132c93d74079eb70b6130b06894f7ef161b627dce.webp");
const AR29_R14_FLOOR=new Image();AR60Assets.register(AR29_R14_FLOOR, "./assets/png/35226a0ddf755f5a21c0aa7145d7081ea11445c1e2c20e05b8fadf155ab3d166.webp");
const AR29_R17_FLOOR=new Image();AR60Assets.register(AR29_R17_FLOOR, "./assets/png/1d7f416a4b9d1838766a0575967a24c3e4bce54bb4f88d50cbfa862d895db67e.png");
function ar29PaintReview(ctx,room){
 const n=room+1, a=AR29_ASSET_REVIEW;
 if(!a['floor'+n]) return;
 const draw=(k,x,y,w,h)=>{const im=a[k];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x,y,w,h);};
 const z=1.14;
 ctx.save();
 ctx.beginPath();ctx.rect(64,64,832,832);ctx.clip();
 if(n===15||n===16){
  const tw=360/z,th=640/z,ox=480-tw/2,oy=(n===15?246:480)-th/2;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   ctx.save();ctx.translate(ox+i*tw,oy+j*th);
   if(Math.abs(i)%2){ctx.translate(tw,0);ctx.scale(-1,1);}
   if(Math.abs(j)%2){ctx.translate(0,th);ctx.scale(1,-1);}
   draw('floor'+n,0,0,tw,th);ctx.restore();
  }
 }else if(n===18&&AR29_R18_FLOOR.complete&&AR29_R18_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R18_FLOOR,0,0,960,960);
 else if(n===3&&AR29_R03_FLOOR.complete&&AR29_R03_FLOOR.naturalWidth===960&&AR29_R03_NW_DECOR.complete&&AR29_R03_NW_DECOR.naturalWidth===360)ctx.drawImage(AR29_R03_FLOOR,0,0,960,960);
 else if(n===4&&AR29_R04_FLOOR.complete&&AR29_R04_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R04_FLOOR,0,0,960,960);
 else if(n===7&&AR29_R07_FLOOR.complete&&AR29_R07_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R07_FLOOR,0,0,960,960);
 else if(n===2&&AR29_R02_FLOOR.complete&&AR29_R02_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R02_FLOOR,0,0,960,960);
 else if(n===5&&AR29_R05_FLOOR.complete&&AR29_R05_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R05_FLOOR,0,0,960,960);
 else if(n===6&&AR29_R06_FLOOR.complete&&AR29_R06_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R06_FLOOR,0,0,960,960);
 else if(n===9&&AR29_R09_FLOOR.complete&&AR29_R09_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R09_FLOOR,0,0,960,960);
 else if(n===12&&AR29_R12_FLOOR.complete&&AR29_R12_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R12_FLOOR,0,0,960,960);
 else if(n===13&&AR29_R13_FLOOR.complete&&AR29_R13_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R13_FLOOR,0,0,960,960);
 else if(n===14&&AR29_R14_FLOOR.complete&&AR29_R14_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R14_FLOOR,0,0,960,960);
 else if(n===17&&AR29_R17_FLOOR.complete&&AR29_R17_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R17_FLOOR,0,0,960,960);
 else draw('floor'+n,64,64,832,832);
 if(n===3){
  if(AR29_R03_FLOOR.complete&&AR29_R03_FLOOR.naturalWidth===960&&AR29_R03_NW_DECOR.complete&&AR29_R03_NW_DECOR.naturalWidth===360)ctx.drawImage(AR29_R03_NW_DECOR,144.105,30.649,360/z,491/z);
  else draw('nw3',144.105,30.649,360/z,491/z);
 }
 if(n===4){
  // Replace wall-facing strip, not the interactive collision objects.
  for(const x of [64,380,696])draw('wall4',x,64,316,43/z);
  draw('chest4l',347,103,37/z,26/z);draw('chest4r',581,103,37/z,26/z);
 }
 if(n===15){draw('left15',321,64,54/z,72/z);draw('right15',638-35/z,64,35/z,45/z);}
 function accent(x,y,w,h,kind){
  ctx.save();ctx.translate(x,y);
  const neutral=n===7||n===9?'#303e37':n===5||n===6?'#393349':'#333344';
  ctx.fillStyle=neutral;
  if(kind==='base'||kind==='chest'){ctx.fillRect(0,9,w,h-9);ctx.fillRect(3,4,w-6,5);ctx.fillStyle='#42435a';ctx.fillRect(5,3,w-10,2);if(kind==='chest'){ctx.fillStyle='#56505a';ctx.fillRect(w/2-1,10,3,4);}}
  if(kind==='growth'){for(let i=0;i<4;i++){let q=i*Math.floor(w/4);ctx.fillRect(q,6+(i%2)*4,w/4+1,4);ctx.fillRect(q+3,10+(i%2)*4,2,5);}}
  if(kind==='stone'||kind==='break'){ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(5,5);ctx.lineTo(w*.5,0);ctx.lineTo(w*.7,6);ctx.lineTo(w-2,3);ctx.lineTo(w-4,h);ctx.closePath();ctx.fill();ctx.fillStyle='#454558';ctx.fillRect(6,6,w/3,2);}
  if(kind==='book'){ctx.fillRect(0,0,w,2);ctx.fillRect(0,0,2,h);ctx.fillRect(w-2,0,2,h);ctx.fillRect(0,h-2,w,2);ctx.fillStyle='#444152';ctx.fillRect(5,3,2,h-6);ctx.fillRect(9,3,2,h-6);}
  ctx.restore();
 }
 const motifs={2:[[370,70,22,14,'base'],[571,70,22,14,'base']],5:[[337,68,32,14,'book'],[444,68,32,14,'book'],[551,68,32,14,'book']],6:[[475,68,34,19,'chest']],7:[[363,69,29,18,'growth'],[554,69,32,19,'growth']],9:[[569,70,35,19,'growth']],12:[[528,73,37,19,'break']],13:[[360,68,30,26,'stone']],14:[[587,68,21,23,'break']],17:[[376,68,35,16,'book']],18:[[561,68,33,16,'book']]};
 for(const m of motifs[n]||[])accent(...m);
 if(n===16){draw('wall16',64,240,41/z,350/z);draw('shelf16a',360,333,67/z,54/z);draw('shelf16b',539,521,68/z,55/z);}
 ctx.restore();
}


const AR29_FINISH_IMAGES=Object.fromEntries(Object.entries({"f1":"./assets/png/23f793cead90ff5a22f7326859acd0e9fda86f4a1270b6f83c742e2f7decc9b4.webp","f8":"./assets/png/52a0993c5f27f472227ff73d95c315bbc9a87cad05efe8469328bb3464a33303.webp","f10":"./assets/png/0351e304010c89f66d7558b3e5578ad4d3afeff82ff11052399d565a9764904b.webp","f11":"./assets/png/de87de03e59f3d94e21ad6b1ce1ca0200a0a17a96f16053dad1e4fcf67b51e30.webp","d8":"./assets/png/b18b395c1379fb9d1dbb56f1ee6b87cad22b9b4fd97e17078006558dc4604385.webp","d11":"./assets/png/a95557687a719afc69bcfdfc5154478ed05fb0abfec6855319ca1bf9d73b5048.webp","s18":"./assets/png/fdbfc1b6bf2f65a6d4ad78ed6323a1187d79177d41749139a432a9f616e5b6cc.webp"}).map(([k,src])=>{const im=new Image();AR60Assets.register(im, src);return [k,im]}));
AR29_FINISH_IMAGES.r11Dedicated=new Image();AR60Assets.register(AR29_FINISH_IMAGES.r11Dedicated, "./assets/png/d756caa10e26c826f0bbab9c14bb888b1ec346a2c3fd50bf8a169d344b288104.png");AR29_FINISH_IMAGES.r11Supports=new Image();AR60Assets.register(AR29_FINISH_IMAGES.r11Supports, "./assets/png/bfb7de263de626bc103c39cd58f750cb47f9885b44459f50bcb278144d60a434.webp");
function ar29PaintFinish(ctx,room){
 const n=room+1,a=AR29_FINISH_IMAGES;if(![1,8,10,11,18].includes(n)) return;
 const draw=(k,...f)=>{const im=a[k];if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,...f);};
 ctx.save();ctx.beginPath();ctx.rect(64,64,832,832);ctx.clip();
 if(n===18) {
  // Clear only the old tiny R18 motif by restoring the same room floor under it.
  ctx.save();ctx.beginPath();ctx.rect(555,67,53,25);ctx.clip();const f=AR29_ASSET_REVIEW.floor18;if(AR29_R18_FLOOR.complete&&AR29_R18_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R18_FLOOR,0,0,960,960);else if(f?.complete&&f.naturalWidth)ctx.drawImage(f,64,64,832,832);ctx.restore();
  draw('s18',480-180/1.14+111/1.14,246-(491/2)/1.14+(138-88.59375)/1.14,98/1.14,64/1.14);
 }else{
  if(n===11&&a.r11Dedicated.complete&&a.r11Dedicated.naturalWidth){
   const src=a.r11Dedicated.naturalWidth,w=src===1254?832:src,d=w>=960,at=(960-w)/2;
   draw('r11Dedicated',d?at:64,d?at:64,w,w);
   draw('r11Supports',0,0,960,960);
  }else{
   if(n===1&&AR29_R01_FLOOR.complete&&AR29_R01_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R01_FLOOR,0,0,960,960);
 else if(n===8&&AR29_R08_FLOOR.complete&&AR29_R08_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R08_FLOOR,0,0,960,960);
 else if(n===10&&AR29_R10_FLOOR.complete&&AR29_R10_FLOOR.naturalWidth===960)ctx.drawImage(AR29_R10_FLOOR,0,0,960,960);
   else{draw('f'+n,64,64,832,832);if(n===8||n===11)draw('d'+n,0,0,960,960);}
  }
  if(n===1) {
   const x=380,y=66;
   ctx.fillStyle='#222c39';ctx.fillRect(x-2,y+12,42,8);ctx.fillStyle='#333b4a';ctx.fillRect(x-2,y+8,8,7);
   ctx.fillStyle='#343d4d';ctx.fillRect(x+9,y+8,31,10);
   ctx.fillStyle='#404859';ctx.fillRect(x+11,y+4,27,6);
   ctx.fillStyle='#4b5262';ctx.fillRect(x+13,y+3,24,2);
  }
 }
 ctx.restore();
}

function paintWorld(ctx,run,w,h){const room=run.room,colors=[['#172736','#1c3040','#263b49','#386158'],['#1b1b33','#22263c','#383550','#5e3c6e'],['#20182d','#2a203c','#493353','#7a4c6b'],['#121e32','#1e4057','#386c8b','#64b7d4'],['#261721','#493139','#8b4939','#e09a52'],['#131226','#32244b','#7440a9','#92caea']],pal=room===10?["#191526","#272139","#514268","#9d6fc4"]:colors[room%colors.length];const tile=32, zoomBoss=!!G37_ROOMS[run.room]&&w<=360,z=Math.max(w/960,h/960,w<600?1.14:1.04);
const framingBoss=zoomBoss?run.enemies.find(e=>e.type===G37_ROOMS[run.room]&&!e.dead&&e.hp>0):null;
const top=framingBoss?ctx.canvas.getBoundingClientRect().top:0;
const tx=framingBoss?run.hero.x+(framingBoss.x-run.hero.x)*.3:run.hero.x;
const wantedY=framingBoss?run.hero.y+(framingBoss.y-run.hero.y)*.3:run.hero.y;
const ty=framingBoss?clamp(wantedY,run.hero.y-(380-top-h/2)/z,run.hero.y-(150-top-h/2)/z):wantedY;
const camX=clamp(tx-w/(2*z),0,Math.max(0,960-w/z)),camY=clamp(ty-h/(2*z)-(framingBoss?12/z:0),0,Math.max(0,960-h/z));
 ctx.save();ctx.fillStyle=pal[0];ctx.fillRect(0,0,w,h);if(run.settings.shake&&run.effects.some(fx=>fx.type==='heroHit'&&fx.t>.15)){ctx.translate(Math.sin(run.playtime*135)*3,Math.cos(run.playtime*103)*2)}ctx.imageSmoothingEnabled=false;ctx.scale(z,z);ctx.translate(-camX,-camY);if(run.room===10&&ROOM11_COMPOSITE_DEV.visual.bg())ROOM11_COMPOSITE_DEV.visual.background(ctx);else if(artReady('room'+(sourceRoomIndex(room)+1)))ctx.drawImage(ART['room'+(sourceRoomIndex(room)+1)],0,0,960,960);
 const minX=Math.max(0,Math.floor(camX/tile)-1),maxX=Math.min(30,Math.ceil((camX+w/z)/tile)+1),minY=Math.max(0,Math.floor(camY/tile)-1),maxY=Math.min(30,Math.ceil((camY+h/z)/tile)+1);
 if(!(room===10&&ROOM11_COMPOSITE_DEV.visual.bg())&&!artReady('room'+(sourceRoomIndex(room)+1)))for(let tx=minX;tx<maxX;tx++)for(let ty=minY;ty<maxY;ty++){let x=tx*tile,y=ty*tile,n=((tx*9187+ty*6121+tx*ty*777)>>>0)%13;ctx.fillStyle=n%4===0?pal[1]:pal[0];ctx.fillRect(x,y,32,32);ctx.fillStyle=pal[2];if(n===1||n===5){ctx.fillRect(x+4,y+25,19,2);ctx.fillRect(x+5,y+8,2,15)}if(n===3){ctx.fillRect(x+18,y+7,8,3);ctx.fillRect(x+9,y+16,3,8)}if(n===9){ctx.fillStyle=pal[3];ctx.fillRect(x+5,y+5,3,3);ctx.fillRect(x+11,y+13,2,2);ctx.fillRect(x+19,y+9,3,3)} }
 // The arena walls are purely outer bounds; no invisible colliding columns.
 ctx.fillStyle='#0b1222';ctx.fillRect(0,0,960,64);ctx.fillRect(0,896,960,64);ctx.fillRect(0,0,64,960);ctx.fillRect(896,0,64,960);
 ctx.strokeStyle=pal[3];ctx.lineWidth=5;ctx.strokeRect(64,64,832,832);ar29PaintReview(ctx,room);ar29PaintFinish(ctx,room);
 if(sourceRoomIndex(run.room)===5)for(const e of run.enemies)if(ROOM06.isBoss(run,e)&&e.hp>0)ROOM06.magicCircle(ctx,run,e);
 if([6,8].includes(run.room))ROOM07_GRAPHICS.drawSpores(ctx,run);
 ar23DrawGuide(ctx,run);
 // REV3 red warnings are drawn on the floor before enemy/hero sprites; no hit logic.
 if([7,8].includes(run.room))ROOM08_REV3_WARNINGS.draw(ctx,run);
 if(run.room===11){drawRoom12Warnings(ctx,run);drawRoom12SkillEffects(ctx,run,true);}
 if(run.room===10)ROOM11_COMPOSITE_DEV.visual.drawWarnings(ctx,run);
 if(run.room===8)ROOM09_VISUAL.drawGround(ctx,run);
 if(room===14){for(const h of run.hazards)if(h.pattern==='bossAOE')ar10Ground(ctx,h);for(const h of run.hazards)if(h.pattern==='bossCharge')ar10Line(ctx,h,false);}
 for(const hazard of run.hazards){if((room===14&&['bossAOE','bossCharge'].includes(hazard.pattern))||(room===17&&hazard.pattern==='voidPierce'))continue;ctx.save();const progress=1-hazard.t/hazard.warn;ctx.fillStyle=`rgba(240,107,120,${.16+.17*progress})`;ctx.strokeStyle='#ff7385';ctx.lineWidth=2+progress*2;ctx.setLineDash([10,6]);if(hazard.type==='ring'){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2);ctx.arc(hazard.x,hazard.y,hazard.inner,0,Math.PI*2,true);ctx.fill('evenodd');ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#8be8ff';ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.inner,0,Math.PI*2);ctx.stroke();}if(hazard.type==='circle'){ctx.beginPath();ctx.arc(hazard.x,hazard.y,hazard.radius,0,Math.PI*2);ctx.fill();ctx.stroke()}if(hazard.type==='line'){let a=Math.atan2(hazard.y1-hazard.y,hazard.x1-hazard.x),l=Math.hypot(hazard.x1-hazard.x,hazard.y1-hazard.y);ctx.translate(hazard.x,hazard.y);ctx.rotate(a);ctx.fillRect(0,-hazard.width/2,l,hazard.width);ctx.strokeRect(0,-hazard.width/2,l,hazard.width)}if(hazard.type==='fan'){ctx.beginPath();ctx.moveTo(hazard.x,hazard.y);ctx.arc(hazard.x,hazard.y,hazard.radius,hazard.angle-hazard.arc/2,hazard.angle+hazard.arc/2);ctx.closePath();ctx.fill();ctx.stroke()}ctx.restore()}
 // Same world-space columns as combat collisions.
 for(const o of (run.room===10?[]:(ROOM_BLOCKS[run.room]||[]))){ctx.fillStyle='#090e1e88';ctx.fillRect(o.x+7,o.y+10,o.w,o.h);ctx.fillStyle=room===2?'#35364a':pal[2];ctx.fillRect(o.x,o.y,o.w,o.h);ctx.fillStyle=room===2?'#404257':'#51647b';ctx.fillRect(o.x+5,o.y+5,o.w-10,10);ctx.fillStyle=room===2?'#201e31':pal[0];ctx.fillRect(o.x+8,o.y+17,o.w-16,o.h-24);ctx.strokeStyle=room===2?'#4b4b63':'#7b8193';ctx.lineWidth=2;ctx.strokeRect(o.x+2,o.y+2,o.w-4,o.h-4);}
 if(typeof AR40!=="undefined")AR40.draw(ctx,run);
 for(const imp of run.enemies)if(!imp.dead&&IMP_REV2_VISUAL.impType(imp.type))IMP_REV2_VISUAL.ground(ctx,imp,run);
 if([7,8].includes(run.room))for(const e of run.enemies)if(!e.dead&&isRoom08Enemy(e.type))ROOM08_VISUAL.ground(ctx,e,run);
 // C21: bottom-layer floor scorch visuals, independent of hero sprites and hit cones.
 for(const zone of(run.cardSkillZones||[]))drawC21FireZone(ctx,run,zone);
 drawCommonRewardFx(ctx,run);
 AR10_R10_VISUAL.aim(ctx,run,z);
 AR10_R10_VISUAL.executioner(ctx,run,z);
 // entities painter sort stable by y
 let ordered=[...run.enemies.filter(e=>e.hp>0).map(e=>({...e,hero:false})),{...run.hero,hero:true,radius:15}].sort((a,b)=>a.y-b.y);
 for(const e of ordered){const isHero=e.hero;const glyph=isHero?'hero':spriteFor(e,run.playtime),palE=isHero?PALETTES.hero:PALETTES[e.type];const size=isHero?64:unitDrawSize(e);const unit=size/16;const t=Math.floor(run.playtime*(isHero&&run.hero.moving?6:4));const dir=isHero?(Math.abs(Math.cos(e.facing))>Math.abs(Math.sin(e.facing))?(Math.cos(e.facing)<0?'left':'right'):(Math.sin(e.facing)<0?'up':'down')):'down';ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));if(!isHero&&!ROOM06.isBoss(run,e)&&(['BOSS_WATCHER','VOID_LORD','ELITE_OGRE','ELITE_OGRE_R5'].includes(e.type))){ctx.strokeStyle=e.type==='BOSS_WATCHER'||e.type==='VOID_LORD'?'#b89bff':'#f09abd';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,size*.48,size*.2,0,0,Math.PI*2);ctx.stroke()}
 ctx.fillStyle='#04071388';ctx.beginPath();ctx.ellipse(0,5,size*.4,9,0,0,Math.PI*2);ctx.fill();
 const atlasKey=isHero?'hero':e.type==='VOID_LORD'?'voidlord':e.type==='BOSS_WATCHER'?'watcher':e.type.startsWith('ELITE_OGRE')?'ogre':e.type.startsWith('SKELETON')?'wraith':e.type.startsWith('IMP_')||e.type==='SUMMON_IMP'?'imp':e.type.startsWith('BAT')?'bat':'slime';
 const meta=SPRITE_MANIFEST.sheets[isHero?'hero_run':atlasKey];const originY=e.type===ROOM12_BOSS?108/128:e.type===ROOM12_ADD?62/72:(!isHero&&ROOM11_COMPOSITE_DEV.visual.has(e.type))?.91:(!isHero&&ROOM10_VISUAL.has(e.type))?ROOM10_VISUAL.pivot(e.type):ROOM06.isBoss(run,e)?235/256:(run.room===6&&!isHero?.88:(meta?.origin?.[1]??.86));
 drawChapter3Aura(ctx,run,e,size,originY);
 ctx.translate(-size/2,-size*originY);
 const hit=isHero?run.hero.hitFlash>0:e.hitFlash>0;
 const facingIndex={down:0,right:1,up:2,left:3}[dir]||0;
 const frame=isHero?0:e.windup>0?5+t%3:t%8;
 // Masked flash: brighten only nontransparent sprite pixels, never draw AABB overlays.
 const tint=!isHero&&isChapter3Room(run.room)?'hue-rotate(95deg) saturate(1.35)':'';
 if(hit||tint)ctx.filter=[tint,hit?'brightness(1.85) saturate(1.1)':''].filter(Boolean).join(' ');
 if(run.room===11&&!isHero)drawRoom12Unit(ctx,e,size,run);else if(run.room===10&&!isHero&&ROOM11_COMPOSITE_DEV.visual.has(e.type)){ROOM11_COMPOSITE_DEV.visual.enemy(ctx,e,run,size)}else if(run.room===9&&!isHero&&ROOM10_VISUAL.has(e.type)){ROOM10_VISUAL.enemy(ctx,e,run,size)}else if((run.room===6||(run.room===8&&e.room09Minion))&&!isHero&&(e.type==='SPORELING_R7'||e.type==='FUNGAL_GUARD_R7')){
  if(!ROOM07_GRAPHICS.drawEnemy(ctx,e,run,size))ROOM07_GRAPHICS.missingEnemy(ctx,size);
 }else if([7,8].includes(run.room)&&!isHero&&isRoom08Enemy(e.type)){
  if(!ROOM08_VISUAL.enemy(ctx,e,run,size))ROOM08_VISUAL.missing(ctx,size);
 }else if(run.room===8&&!isHero&&e.type==='MYCO_WEAVER_R9'){
  ROOM09_VISUAL.drawBoss(ctx,e,run,size);
 }else if(!(isHero?drawHeroRev2(ctx,run.hero,run,size):(ROOM06.isBoss(run,e)?ROOM06.bossRect(ctx,run,e,size):drawAtlas(ctx,atlasKey,frameForSprite(atlasKey,e,run),facingIndex,0,0,size))))(IMP_REV2_VISUAL.impType(e.type)?drawMissingImpArt(ctx,size):spritePixels(ctx,glyph,palE||(e.type.startsWith('SKELETON')?PALETTES.SKELETON_R2:e.type.startsWith('BAT')?PALETTES.BAT_R1:e.type.startsWith('ELITE')?PALETTES.ELITE_OGRE:PALETTES.SLIME_R1),unit,t%6,hit,dir));
 ctx.filter='none';
 ctx.restore();if(!isHero){if(e.type!==G37_ROOMS[run.room]){const wid=Math.min(size,62);ctx.fillStyle='#0a0b12';ctx.fillRect(e.x-wid/2,e.y-size*.9-11,wid,5);ctx.fillStyle=e.type.startsWith('ELITE_')?'#ffb2cb':'#f67886';ctx.fillRect(e.x-wid/2,e.y-size*.9-11,wid*(e.hp/e.maxHp),5);}
 if(e.dotRemaining>0){ctx.fillStyle='#ffac67';ctx.fillRect(e.x-3,e.y-size*.9-19,6,5)}if(e.windup>0){ctx.strokeStyle='#f7a4ad';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,20,0,Math.PI*2);ctx.stroke()}}}
 if(run.room===11)drawRoom12SkillEffects(ctx,run);
 C19_MARK_VFX.drawMarks(ctx,run);
 drawSkillChoiceShield(ctx,run); // world-space overlay after hero sprite
 if(run.room===8)drawRoom09Root(ctx,run);
 // Play the supplied death states for mobs removed from the combat array.
 for(const fx of run.effects){if(fx.type!=='spriteDeath')continue;
  const key=fx.unitType==='VOID_LORD'?'voidlord':fx.unitType==='BOSS_WATCHER'?'watcher':fx.unitType.startsWith('ELITE_OGRE')?'ogre':fx.unitType.startsWith('SKELETON')?'wraith':fx.unitType.startsWith('IMP_')||fx.unitType==='SUMMON_IMP'?'imp':fx.unitType.startsWith('BAT')?'bat':'slime';
  // OP-04: draw approved ROOM09 8-frame boss death in its world position, not on the results panel.
  if(run.room===8&&fx.unitType==='MYCO_WEAVER_R9'){
    const im=ART.room9Death,age=Math.max(0,(fx.life||1)-fx.t),fr=Math.min(7,Math.floor(age*8));
    if(im?.complete&&im.naturalWidth===2048&&im.naturalHeight===176){
      const width=148,height=width*176/256;ctx.drawImage(im,fr*256,0,256,176,fx.x-width/2,fx.y-height*.94,width,height);
    }continue;
  }
  if(run.room===10&&ROOM11_COMPOSITE_DEV.visual.has(fx.unitType)){ROOM11_COMPOSITE_DEV.visual.death(ctx,fx);continue;}if(run.room===9&&ROOM10_VISUAL.has(fx.unitType)){ROOM10_VISUAL.death(ctx,fx);continue;}if([7,8].includes(run.room)&&isRoom08Enemy(fx.unitType)){ROOM08_VISUAL.death(ctx,fx);continue;}
  if([6,8].includes(run.room)&&['SPORELING_R7','FUNGAL_GUARD_R7'].includes(fx.unitType)){ROOM07_GRAPHICS.drawDeath(ctx,fx,fx.unitType==='SPORELING_R7'?44:60);continue;}
  if(sourceRoomIndex(run.room)===5 && fx.unitType==='VOID_LORD') {
    const age=Math.max(0,(fx.life||1.25)-fx.t), m=ROOM06.SPEC.boss_room06_death;
    const frame=Math.min(m.frames-1,Math.floor(age/1.25*m.frames));
    ROOM06.frame(ctx,'boss_room06_death',frame,fx.x,fx.y,132,132);
    ROOM06.frame(ctx,'vfx_room06_death_burst',Math.min(7,Math.floor(age/1.25*8)),fx.x,fx.y-38,132,132);
    continue;
  }
  const sh=SPRITE_MANIFEST.sheets[key];if(!sh?.animations?.death)continue;
  const age=Math.max(0,(fx.life||.7)-fx.t),size=fx.unitType==='VOID_LORD'?132:fx.unitType==='BOSS_WATCHER'?104:fx.unitType.startsWith('ELITE_OGRE')?70:fx.unitType.startsWith('SKELETON')?44:fx.unitType.startsWith('IMP_')||fx.unitType==='SUMMON_IMP'?52:fx.unitType.startsWith('BAT')?36:34;
  const frame=spriteAnim(sh,'death',age);
  const oy=sh.origin?.[1]??.86;
  ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,fx.t/.18));
  sheetDraw(ctx,key,key,frame,fx.x-size/2,fx.y-size*oy,size);ctx.restore();
 }
 if(run.room===8)ROOM09_VISUAL.drawWeaves(ctx,run);
 // LV16_CARDS8_DEV: Card effects below are isolated rendering only, no combat RNG.
 C19_MARK_VFX.drawBursts(ctx,run);
 for(const p of(run.cardSkillProjectiles||[]))drawC17Wave(ctx,run,p);
 for(const fx of run.effects)if(fx.type==='c17GaleHitFx')drawC17Impact(ctx,run,fx);
 for(const fx of run.effects){if(!['shieldBlock','burnBurstFx','regenHeal','fireWallContactFx'].includes(fx.type))continue;
  if(fx.type==='regenHeal'){drawCombatRegenFx(ctx,run,fx);continue;}
  if(fx.type==='fireWallContactFx'){drawC21FireContact(ctx,run,fx);continue;}
   if(fx.type==='burnBurstFx'){drawC22BurstVfx(ctx,run,fx);continue;}
  ctx.save();ctx.globalAlpha=Math.min(1,fx.t/.3);
  if(fx.type==='shieldBlock'){ctx.strokeStyle='#9fecff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius,0,Math.PI*2);ctx.stroke();}
  if(fx.type==='burnBurstFx'){ctx.strokeStyle='#ffac57';ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius*(1-fx.t/.6),0,Math.PI*2);ctx.stroke();}
  ctx.restore();}

 if(run.room===10)ROOM11_VFX_DEV.effects(ctx,run);
 for(const p of run.projectiles){if(ar10Bolt(ctx,p,room))continue;if(ROOM11_VFX_DEV.projectile(ctx,p,run)||ROOM10_VISUAL.projectile(ctx,p,run)||ROOM06.projectile(ctx,run,p)||IMP_REV2_VISUAL.bolt(ctx,p)||ROOM08_VISUAL.bolt(ctx,p,run))continue;ctx.fillStyle='#f8a6df';ctx.beginPath();ctx.arc(p.x,p.y,p.radius||6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff0ff';ctx.beginPath();ctx.arc(p.x,p.y,2,0,Math.PI*2);ctx.fill()}
 for(const p of run.projectiles)AR10_R10_VISUAL.bolt(ctx,p,run);
 for(const fx of run.effects)if(fx.type==='c20Split')C20_SPLIT_VFX.draw(ctx,fx,run.settings.lowFx);
 for(const fx of run.effects){if(fx.type==='vfx'&&!ROOM06.effect(ctx,run,fx))drawRev4FX(ctx,fx,run.settings.lowFx);else if(fx.type==='impImpact')IMP_REV2_VISUAL.impact(ctx,fx,run);else if(fx.type==='impCastRelease')IMP_REV2_VISUAL.release(ctx,fx,run);else if(fx.type==='room08Vfx')ROOM08_VISUAL.effect(ctx,fx,run);else if(fx.type==='room10Vfx')ROOM10_VISUAL.effect(ctx,fx,run.settings.lowFx);}
 for(const fx of run.effects){if(fx.type==='c20Split'||fx.type==='c19ChargeBurst'||fx.c17MotionOwned||fx.type==='c17GaleHitFx'||fx.type==='vfx'||fx.type==='spriteDeath'||fx.type==='impImpact'||fx.type==='impCastRelease'||fx.type==='room08Vfx'||fx.type==='room10Vfx'||fx.type==='shieldBlock'||fx.type==='burnBurstFx'||fx.type==='regenHeal'||fx.type==='fireWallContactFx')continue;if(fx.text&&run.room===5)ROOM06.effect(ctx,run,fx);let alpha=clamp(fx.t/.4,0,1);ctx.save();ctx.globalAlpha=alpha;if(fx.type==='arc'){ctx.save();ctx.translate(fx.x,fx.y);ctx.strokeStyle=run.settings.lowFx?'#d5f2ff':'#c8ecff7a';ctx.lineWidth=run.settings.lowFx?2:3;ctx.beginPath();ctx.rotate(fx.angle||0);const half=(fx.arc||SWORD_ARC_RAD)/2;ctx.moveTo(0,0);ctx.arc(0,0,fx.radius,-half,half);ctx.closePath();if(!run.settings.lowFx){ctx.fillStyle='#c8ecff21';ctx.fill();}ctx.stroke();ctx.strokeStyle='#f7fbff';ctx.lineWidth=run.settings.lowFx?3:8;ctx.beginPath();ctx.arc(0,0,fx.radius,-half,half);ctx.stroke();ctx.restore();}else if(fx.type==='bolt'){drawSkillBoltLink(ctx,fx,run.settings.lowFx)}else if(fx.type==='flameWave'){drawSkillFlameCone(ctx,fx,run.settings.lowFx)}else if(!run.settings.lowFx&&fx.type==='burst'){ctx.strokeStyle='#ffd0ab';ctx.lineWidth=4;ctx.beginPath();ctx.arc(fx.x,fx.y,fx.radius*.7,0,Math.PI*2);ctx.stroke()}
 if(fx.text&&!fx.targetUnitType&&fx.type!=='heroHit'&&fx.type!=='heroDamageNumber'){ctx.font='bold '+(fx.centerImpact?Math.round(24+6*Math.max(0,(fx.t-.29)/.13)):17)+'px system-ui';ctx.fillStyle=fx.centerImpact?'#ffffff':fx.type==='heroHit'?'#f799a4':fx.type==='lightning'?'#77f8e9':'#fff3d0';ctx.textAlign='center';ctx.fillText(fx.text,fx.x,fx.y-32-(.42-fx.t)*33)}ctx.restore()}
 if(run.evadeState){ctx.strokeStyle='#9fffd0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(run.hero.x,run.hero.y,25,0,Math.PI*2);ctx.stroke()}
 drawCollectionAttacks(ctx,run);
 drawFinishers(ctx,run);
 drawCollectionDrops(ctx,run);
 const finisherBadges=heroFinisherBadges(run);
 AR35.draw(ctx,run,{w,h,z,camX,camY,badges:finisherBadges});
 const guardFX=run.effects.find(f=>f.type==='g37Block'&&f.t>0);
 if(guardFX){ctx.save();ctx.fillStyle=G37_DARK;ctx.font='bold 12px system-ui';ctx.textAlign='center';
 const x=Math.round(run.hero.x), y=Math.round(run.hero.y);
 for(const [dx,dy] of [[-21,-23],[19,-23],[-17,-8],[15,-8]])ctx.fillRect(x+dx,y+dy,3,2);
 ctx.fillText('막음',x,y-36);ctx.restore();}
 const showHeroDamage=drawHeroDamageNumbers(ctx,run,camY+6/z,finisherBadges.length?19:0);
 drawHeroGauges(ctx,run,camY+6/z+(showHeroDamage?25:0),camX+4/z,camX+(w-4)/z,finisherBadges);
 if(room===17)for(const h of run.hazards)if(h.pattern==='voidPierce')ar10Line(ctx,h,true);
 if(run.room===10){
   for(const e of run.enemies)if(e.type==='RIFT_RUSHER_R11'&&e.r11State==='basic_warn'&&!e.dead&&e.hp>0&&e.windup>0){
     const r=ROOM11_RUSHER_DEV.SPEC.range+6;
     ctx.save();ctx.globalAlpha=.95;ctx.beginPath();ctx.arc(e.x,e.y,r,0,Math.PI*2);
     ctx.lineWidth=7;ctx.strokeStyle='#251217';ctx.stroke();ctx.lineWidth=3.5;ctx.strokeStyle='#ffe2bd';ctx.stroke();ctx.restore();
   }
 }
 drawEnemyDamageNumbers(ctx,run,camX,camY,w,h,z);
 ctx.restore();
 if(run.room===6&&(!artReady('room7')||!ROOM07_GRAPHICS.ready('SPORELING_R7')||!ROOM07_GRAPHICS.ready('FUNGAL_GUARD_R7')||!ROOM07_GRAPHICS.ready('SPORE'))){
  ctx.save();ctx.fillStyle='#3d1b2ddd';ctx.fillRect(8,h-38,Math.min(w-16,280),28);
  ctx.font='11px sans-serif';ctx.fillStyle='#ffe1e6';ctx.textAlign='left';ctx.fillText('DEV: ROOM07 정식 퍼블 PNG 미연결',17,h-19);ctx.restore();
 }
 // Off-screen enemy radar. Draw grouped direction signals, not one marker per mob.
 const groups=new Map();
 for(const enemy of run.enemies){if(enemy.dead||enemy.hp<=0)continue;
  const sx=(enemy.x-camX)*z,sy=(enemy.y-camY)*z;
  if(sx>=20&&sx<=w-20&&sy>=25&&sy<=h-20)continue;
  let angle=Math.atan2(sy-h/2,sx-w/2),sector=(Math.round(angle/(Math.PI/4))+8)%8;
  const g=groups.get(sector)||{count:0,angle,elite:false,boss:false};g.count++;g.elite||=enemy.type.startsWith('ELITE_OGRE');g.boss||=['BOSS_WATCHER','VOID_LORD'].includes(enemy.type);groups.set(sector,g);
 }
 for(const g of groups.values()){
  const dx=Math.cos(g.angle),dy=Math.sin(g.angle),r=Math.min((w/2-24)/Math.max(.001,Math.abs(dx)),(h/2-24)/Math.max(.001,Math.abs(dy)));
  const x=clamp(w/2+dx*r,22,w-22),y=clamp(h/2+dy*r,25,h-24);
  ctx.save();ctx.translate(x,y);ctx.rotate(g.angle+Math.PI/2);ctx.fillStyle=g.boss?'#c59bf8':g.elite?'#ed9bdd':'#80c9b7';ctx.globalAlpha=.93;
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,6);ctx.lineTo(-7,6);ctx.closePath();ctx.fill();ctx.restore();
  if(g.count>1){ctx.fillStyle='#e2f6ec';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(g.count,x,y+18)}
 }
 drawAr08Cue(ctx,run,camX,camY,w,h,z);

}

