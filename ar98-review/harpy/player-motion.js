// AR-97 6A/6B: shared player visuals in the private combat preview.
const AR97_PLAYER_MOTION=(()=>{
 const query=new URLSearchParams(location.search);
 const enabled=query.get('playerMotion')!=='previous',swordEnabled=enabled&&query.get('swordMotion')!=='previous';
 const runwayIdle=enabled&&query.get('heroArt')!=='previous', runwayLegacyIdle=query.get('heroArt')==='idle';
 const runwaySheets=new Map(), renderContexts=new WeakMap();
 let swordTrailCanvas=null;
 const specs={idle:['hero-runway-idle8.png',64,512],walk:['hero-runway-walk8.png',512,512],sword:['hero-runway-sword8.png',384,512],cast:['hero-runway-cast8.png',160,512],c17:['hero-runway-c17.png',4272,357]};
 if(runwayIdle)for(const [key,[file,w,h]] of Object.entries(specs)){
  if(runwayLegacyIdle&&key!=='idle')continue;
  const image=new Image();image.decoding='async';image.src='./harpy/'+file+'?v=ar97-runway2';
  runwaySheets.set(key,{image,w,h});
 }
 function ready(key){
  const m=runwaySheets.get(key);
  if(key==='sword'&&swordTrailCanvas)return swordTrailCanvas;
  return m&&m.image.complete&&m.image.naturalWidth===m.w&&m.image.naturalHeight===m.h?m.image:null;
 }
 async function prepareRunway(){
  // The native branches only draw if their source atlases are ready. Some are
  // normally loaded later by the background queue; warm them for direct entry.
  const originals=[
   [ART.heroWalk,window.__EMBED_ASSETS?.['assets/'+ART_FILES.heroWalk]||'./assets/'+ART_FILES.heroWalk],
   [ART.heroAttack,window.__EMBED_ASSETS?.['assets/'+ART_FILES.heroAttack]||'./assets/'+ART_FILES.heroAttack],
   [ART.heroRangedSwing,'./assets/png/31b2ee30f4f826556a13a438587b38dff4b00072d9b868e8abc9a0e5f0727b3f.webp'],
   [C17_HERO_CLEAN,'./assets/png/238ed6f93433243db779f1ee279c3c515d70b929242a18cfeea448b4c599be8d.webp']
  ];
  // A missing optional asset keeps that pose on stock art, never blocks entry.
  const decodes=[...runwaySheets.values()].map(m=>m.image.decode());
  for(const [image,url] of originals){
   if(!image.getAttribute('src'))image.src=url;
   decodes.push(image.decode());
  }
  await Promise.allSettled(decodes);
  const sword=ready('sword');
  if(sword&&!swordTrailCanvas&&query.get('heroTrail')!=='previous'){
   try{swordTrailCanvas=AR97_HERO_TRAIL_TIP.compose(sword);}catch{/* Use the unchanged sword sheet on browsers without readback. */}
  }
 }
 function renderContext(ctx){
  if(renderContexts.has(ctx))return renderContexts.get(ctx);
  const resolved=new Map();
  const proxy=new Proxy(ctx,{
   get(target,key){
    if(key==='drawImage'){
     if(!resolved.has(key))resolved.set(key,(img,...args)=>{
      const role=img===ART.heroWalk?'walk':img===ART.heroAttack?'sword':img===ART.heroRangedSwing?'cast':img===C17_HERO_CLEAN?'c17':null;
      return target.drawImage(role&&ready(role)||img,...args);
     });
     return resolved.get(key);
    }
    const value=Reflect.get(target,key,target);
    if(typeof value!=='function')return value;
    // Instrumentation replaces methods per entity/frame; never retain its closures.
    return value.bind(target);
   },
   set:(target,key,value)=>Reflect.set(target,key,value,target)
  });
  renderContexts.set(ctx,proxy);return proxy;
 }
 const applies=run=>enabled&&run.scene==='COMBAT';
 const views=new WeakMap(),step=Math.PI/4,margin=6*Math.PI/180,epsilon=.01;
 const rowAngle=row=>Math.PI/2+row*step;
 function view(run){
  let v=views.get(run),h=run.hero;
  if(!v||v.hero!==h||v.room!==run.room){
   v={hero:h,room:run.room,row:rev2FacingIndex(Number.isFinite(h.moveFacing)?h.moveFacing:Math.PI/2),moving:false};
   views.set(run,v);
  }
  return v;
 }
 function sample(run,ox,oy){
  const v=view(run),dx=run.hero.x-ox,dy=run.hero.y-oy;
  v.moving=Math.hypot(dx,dy)>epsilon;
  if(v.moving){
   const a=Math.atan2(dy,dx),d=a-rowAngle(v.row);
   if(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>step/2+margin)v.row=rev2FacingIndex(a);
  }
 }
 function usingNativeSpecial(hero,run){
  if(run.c17Motion||window.__arEndPresentation?.kind==='hero')return true;
  const slide=run.playtime-(hero.offhandSwing?.at??-Infinity);
  const slam=run.playtime-(hero.meleeMagicSlam?.at??-Infinity);
  if(slide>=0&&slide<RANGED_SWING.duration||slam>=0&&slam<.32)return true;
  const strike=run.effects.findLast(fx=>fx.type==='finisherFx'&&fx.kind==='storm'&&fx.t>0);
  return !!strike&&Math.max(0,strike.life-strike.t)<(strike.index===4?.15:.18);
 }
 // The native sword resolves collision first. Reuse its actual contact event, not a second timer.
 const nativeSword=swordAttack;
 if(swordEnabled)swordAttack=function(run,...args){
  if(!applies(run)||conversionDevSpec(run))return nativeSword(run,...args);
  const before=run.effects.length;
  const result=nativeSword(run,...args);
  const impact=run.effects.slice(before).find(fx=>fx.type==='arc'&&fx.arc===SWORD_ARC_RAD);
  if(impact){
   const v=view(run);
   v.sword=impact.c17MotionOwned?null:{at:run.playtime,row:rev2FacingIndex(impact.angle),timer:run.hero.attackAnim};
  }
  return result;
 };
 const nativeMove=manualHero,nativeDraw=drawHeroRev2;
 if(enabled){
  manualHero=function(run,dt){
   if(!applies(run))return nativeMove(run,dt);
   const {x,y}=run.hero;
   const out=nativeMove(run,dt);
   sample(run,x,y);
   return out;
  };
  drawHeroRev2=function(ctx,hero,run,size=64){
   if(!applies(run))return nativeDraw(ctx,hero,run,size);
   if(runwayIdle&&!runwayLegacyIdle)ctx=renderContext(ctx);
   if(hero.hp<=0)return nativeDraw(ctx,hero,run,size);
   const v=view(run),direction=SPRITE_MANIFEST.directionOrder[v.row];
   ctx.save();
   ctx.imageSmoothingEnabled=false;
   // Keep the world renderer's white onset; only brighten the later hit frames.
   if(hero.hitFlash>0&&ctx.filter!=='brightness(0) invert(1)')ctx.filter='brightness('+(1+.24*Math.min(1,hero.hitFlash/.08)).toFixed(3)+')';
   try{
    const pose={...hero,moveFacing:rowAngle(v.row),moving:v.moving};
    if(usingNativeSpecial(hero,run))return nativeDraw(ctx,pose,run,size);
    const swing=v.sword,age=run.playtime-(swing?.at??-Infinity);
    // A later cast still gets the native renderer. The initial contact wins on the exact hit tick.
    const sameSwing=!!swing&&age>=0&&age<swing.timer&&Math.abs(hero.attackAnim-(swing.timer-age))<.008;
    if(swing&&age>=0&&age<.21&&(sameSwing||age<.07)){
     const attackDir=SPRITE_MANIFEST.directionOrder[swing.row];
     const col=age<.07?3:age<.14?4:5;
     const frame=SPRITE_MANIFEST.sheets.hero_attack.animations[attackDir].start+col;
     // Draw the whole authored cell, even while moving: no lower-body splice over the sword or cape.
     return sheetDraw(ctx,'heroAttack','hero_attack',frame,0,0,size)||nativeDraw(ctx,pose,run,size);
    }
    if(hero.attackAnim>0&&!sameSwing)return nativeDraw(ctx,pose,run,size);
    if(v.moving){
     const f=spriteAnim(SPRITE_MANIFEST.sheets.hero_run,direction,run.playtime);
     return sheetDraw(ctx,'heroWalk','hero_run',f,0,0,size)||nativeDraw(ctx,pose,run,size);
    }
    // Use the same direction and cell origin as the native idle pose.
    const idle=ready('idle');
    if(idle){
     ctx.drawImage(idle,0,v.row*64,64,64,0,0,size,size);
     return true;
    }
    // Reuse the full original grounded opening pose. No crop, rescale or redraw.
    const f=SPRITE_MANIFEST.sheets.hero_attack.animations[direction].start;
    return sheetDraw(ctx,'heroAttack','hero_attack',f,0,0,size)||nativeDraw(ctx,pose,run,size);
   }finally{ctx.restore();}
  };
 }
 function safeCamera(run,w,h,z,x,y){
  if(!applies(run))return [x,y];
  const hero=run.hero, pad=8;
  // 80px offhand is wider than the normal 64px cell; leave room for view shake too.
  const keep=(center,camera,span,before,after)=>clamp(
   clamp(camera,center+after-(span-pad)/z,center-before-pad/z),0,Math.max(0,960-span/z));
  return [keep(hero.x,x,w,40,40), keep(hero.y,y,h,64*.88,64*.12)];
 }
 const art=key=>runwayIdle&&!runwayLegacyIdle?ready(({heroWalk:'walk',heroAttack:'sword',heroRangedSwing:'cast'})[key]):null;
 return Object.freeze({enabled,swordEnabled,safeCamera,runwayIdle,prepareRunway,art});
})();
