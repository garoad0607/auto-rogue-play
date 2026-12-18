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
function artImage(key){
 // Readiness must describe the image actually drawn, including preview sheets.
 const replacement=typeof AR97_PLAYER_MOTION!=='undefined'&&AR97_PLAYER_MOTION.art?.(key);
 return replacement||(ART[key]?.complete&&ART[key].naturalWidth>0?ART[key]:null);
}
function artReady(key){return !!artImage(key)}
function sheetDraw(ctx,artKey,specKey,frame,x,y,size){
 if(!artReady(artKey))return false;
 const sh=SPRITE_MANIFEST.sheets[specKey];if(!sh)return false;
 const n=Math.max(0,Math.min(sh.frames-1,Math.floor(frame)));
 const sx=(n%sh.columns)*sh.frameWidth,sy=Math.floor(n/sh.columns)*sh.frameHeight;
 ctx.drawImage(artImage(artKey),sx,sy,sh.frameWidth,sh.frameHeight,Math.round(x),Math.round(y),size,size);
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
  ctx.drawImage(artImage('heroRangedSwing'),phase*width,swing.direction*height,width,height,
   (size-drawWidth)/2,0,drawWidth,size);
  return true;
 }
 if(drawC17Hero(ctx,hero,run,size))return true;
 if(!artReady('heroWalk')&&!artReady('heroAttack'))return false;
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
 const ok=swinging
  ?sheetDraw(ctx,'heroAttack','hero_attack',attackFrame,0,0,size)||sheetDraw(ctx,'heroWalk','hero_run',walkFrame,0,0,size)
  :sheetDraw(ctx,'heroWalk','hero_run',walkFrame,0,0,size)||sheetDraw(ctx,'heroAttack','hero_attack',attSh.animations[dirNames[walkDir]].start,0,0,size);
 // Independent lower-body walk slice during attacks. Full sheets stay as supplied.
 if(ok&&swinging&&hero.moving&&artReady('heroWalk')){
   const sx=(walkFrame%walkSh.columns)*walkSh.frameWidth;
   const sy=Math.floor(walkFrame/walkSh.columns)*walkSh.frameHeight+42;
   ctx.drawImage(artImage('heroWalk'),sx,sy,64,22,0,size*42/64,size,size*22/64);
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
 if(!FX.original&&fx.r9Source){if(fx.life-fx.t<.25){r9RegenFlight(ctx,run,fx);return;}fx={...fx,life:.70};}
 const life=fx.life||.70,age=Math.max(0,life-fx.t),phase=Math.max(0,Math.min(1,age/life));
 const fade=Math.max(0,Math.min(1,age/.09,fx.t/.22));
 if(fade<=0)return;
 const x=run.hero.x,y=run.hero.y,low=!!run.settings?.lowFx;
 ctx.save();ctx.translate(Math.round(x),Math.round(y+14));ctx.globalAlpha=fade;
 // Elliptical rune on the floor; scale keeps it visually beneath the hero, not over the sprite.
 ctx.save();ctx.scale(1,.34);
 const radius=23+phase*17;
 if(!FX.original&&!low){const g=glowSprite('#6bffb9',32);ctx.drawImage(g,-radius,-radius,radius*2,radius*2);}else if(FX.original&&!low){ctx.shadowColor='#46ffac';ctx.shadowBlur=15;}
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
 if(!FX.original){ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(glowSprite('#ffcf55',radius),x-radius,y-radius,radius*2,radius*2);ctx.restore();return;}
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

// R7a: preserve the pre-R7 renderer for both original query switches.
{
 const flame=drawSkillFlameCone,bolt=drawSkillBoltLink,wall=drawC21FireZone;
 drawSkillFlameCone=function(ctx,fx,low){if(FX.original)return flame(ctx,fx,low);const q=FX.phase(fx,.45);ctx.save();ctx.translate(fx.x,fx.y);ctx.rotate(fx.angle||0);ctx.globalAlpha*=q.alpha;const r=110*q.size;ctx.strokeStyle='#ffd36c';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=24;i++){const a=-Math.PI/4+i*Math.PI/48,rr=r+(i%2?4:-4);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.stroke();for(let i=0;i<(low?3:6);i++){const a=-.65+i*1.3/(low?2:5);ctx.strokeStyle=i%2?'#ff9a3c':'#ffd36c';ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.65,Math.sin(a)*r*.65);ctx.quadraticCurveTo(Math.cos(a)*r,Math.sin(a)*r-9,Math.cos(a)*r*1.02,Math.sin(a)*r*1.02);ctx.stroke();}ctx.restore();};
 drawSkillBoltLink=function(ctx,fx,low){if(FX.original)return bolt(ctx,fx,low);const q=FX.phase(fx,.3),rng=FX.rng(Math.floor((.3-fx.t)/.05)+Math.round(fx.x*17+fx.y*31)),points=[[fx.x0,fx.y0]];for(let i=1;i<7;i++){const u=i/7;points.push([fx.x0+(fx.x-fx.x0)*u+(rng()-.5)*16,fx.y0+(fx.y-fx.y0)*u+(rng()-.5)*16]);}points.push([fx.x,fx.y]);ctx.save();for(const [color,width] of [['#0b2844',11],['#22b9ff',8],['#5cf6f4',4],['#f1ffff',q.flash?3.6:1.8]]){if(low&&width===8)continue;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.stroke();}if(q.p*.3<.1){ctx.strokeStyle='#73e9ed';ctx.lineWidth=1;ctx.beginPath();ctx.arc(fx.x,fx.y,4+12*q.p,0,Math.PI*2);ctx.stroke();}ctx.restore();};
 drawC21FireZone=function(ctx,run,z){if(FX.original)return wall(ctx,run,z);if(z.left<=0)return;const low=run.settings.lowFx,n=low?3:6;ctx.save();ctx.globalAlpha=(low?.5:1)*Math.min(1,z.left/.3);ctx.strokeStyle='#ff9a3c';ctx.lineWidth=4;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,x=z.x+Math.cos(a)*28,y=z.y+Math.sin(a)*14,h=20+6*Math.sin(run.playtime*12+i);ctx.beginPath();ctx.moveTo(x-4,y);ctx.quadraticCurveTo(x-8,y-10,x+2,y-h);ctx.quadraticCurveTo(x+9,y-6,x+4,y);ctx.stroke();}ctx.restore();};
}
