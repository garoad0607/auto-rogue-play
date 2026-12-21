// AR-98 R15: boss close-range melee (telegraphed, dodgeable) + groggy after accumulated damage.
// Main bosses only (campaign/tower boss rooms via G37_ROOMS, rift stage-3 warden). No rand(run) use.
// Groggy keeps its own timer (bmgGroggyUntil); it never overwrites rangedParalyzedUntil.
const AR98_BOSS_MELEE_GROGGY=(()=>{
 const off=new URLSearchParams(location.search).get('bossMelee')==='off';
 const R={reach:46,radius:70,arc:Math.PI*100/180,warn:.85,damage:10,cooldown:2.6,firstDelay:1.5,
  gauge:.15,groggy:3,lockout:8};
 let inAI=false,inPaint=false;
 const isMain=(run,e)=>!!e&&!e.dead&&e.hp>0&&(G37_ROOMS[run.room]===e.type||(run.ar90?.stage===3&&e.type===ROOM12_BOSS));
 const groggy=(run,e)=>(e?.bmgGroggyUntil??0)-run.playtime>1e-9;
 const winding=(run,e)=>(e?.bmgMeleeUntil??0)-run.playtime>1e-9;
 // Bosses that keep their attack in their own state (not run.hazards): drop it so nothing resumes unannounced.
 function cancelOwnCast(run,e){
  if(run.room===8&&e.type==='MYCO_WEAVER_R9'&&run.room09State?.cast&&typeof cancelRoom09Cast==='function')cancelRoom09Cast(run,'bmgGroggy');
  if(typeof AR97_TOWER_BOSS==='object')AR97_TOWER_BOSS.cancel(run,e);
  if(typeof AR98_RIFT_GROGGY_CANCEL==='function')AR98_RIFT_GROGGY_CANCEL(run,e);
  const s=run.room12;
  if(e.type===ROOM12_BOSS&&s&&s.kind&&s.kind!=='summon'&&['warn','dash','erupt'].includes(s.phase)&&typeof room12Recover==='function'){
   if(s.g37Id&&typeof g37End==='function')g37End(run,s.g37Id);
   room12Recover(s);s.cancelled=true; // cancelled during warn/dash/erupt: no impact visuals in recover
  }
 }
 // Busy = boss already committed to one of its own attacks.
 function busy(run,e,owned){
  if(owned.has(e.id))return true;
  // Weaver casts back-to-back; only its telegraph (warn) part blocks the melee.
  const c=run.room===8&&typeof room09State==='function'?room09State(run).cast:null;
  if(c&&c.elapsed<(typeof ROOM09_RULES==='object'?ROOM09_RULES.warn:1))return true;
  if(e.type===ROOM12_BOSS&&run.room12&&!['wait','recover',undefined].includes(run.room12.phase))return true;
  // bossStartDelay only counts down for bosses whose AI uses it; a frozen value means unused.
  const sd=run.bossStartDelay??0,prev=e.bmgLastSd;e.bmgLastSd=sd;
  if(sd>0&&(prev===undefined||sd<prev))return true;
  return false;
 }
 if(!off){
  // Behaviour stop only inside the AI tick (groggy, or committed to a melee windup).
  // Rendering and card logic keep seeing the native paralysis state.
  const nativePara=isRangedParalyzed;
  isRangedParalyzed=function(run,e){
   if(nativePara(run,e))return true;
   if(inPaint||!run||!e)return false;
   if(groggy(run,e))return true;
   return inAI&&winding(run,e);
  };
  const nativeAI=enemyAI;
  enemyAI=function(run,dt){
   inAI=true;
   const voidLords=run.enemies.filter(e=>e.type==='VOID_LORD'&&isMain(run,e));
   try{nativeAI.call(this,run,dt);}finally{inAI=false;}
   // The new telegraphed melee replaces Void Lord's hidden 0.35 s contact windup.
   for(const e of voidLords)e.windup=0;
   const owned=new Set();for(const h of run.hazards)owned.add(h.owner??h.unitId),owned.add(h.unitId);
   for(const e of run.enemies){
    if(!isMain(run,e))continue;
    e.bmgSeenAt??=run.playtime;
    if(groggy(run,e)||nativePara(run,e)||winding(run,e))continue;
    if(run.playtime<Math.max(e.bmgSeenAt+R.firstDelay,e.bmgMeleeAt??0))continue;
    const reach=(e.radius||20)+R.reach;
    if(dist(e,run.hero)>reach||busy(run,e,owned))continue;
    const angle=Math.atan2(run.hero.y-e.y,run.hero.x-e.x);
    createHazard(run,{type:'fan',owner:e.id,unitId:e.id,x:e.x,y:e.y,radius:(e.radius||20)+R.radius,arc:R.arc,angle,damage:R.damage,warn:R.warn,pattern:'bossMelee'});
    e.bmgMeleeUntil=run.playtime+R.warn;e.bmgMeleeAt=run.playtime+R.warn+R.cooldown;e.bmgMeleeAngle=angle;
    owned.add(e.id);
   }
  };
  const nativeHurt=hurtEnemy;
  hurtEnemy=function(run,e,...args){
   const main=isMain(run,e),before=e?.hp;
   const result=nativeHurt.call(this,run,e,...args);
   if(main&&result&&!e.dead&&e.hp>0&&before>e.hp&&!groggy(run,e)&&run.playtime>=(e.bmgLockUntil??0)){
    e.bmgGauge=(e.bmgGauge||0)+(before-e.hp);
    if(e.bmgGauge>=e.maxHp*R.gauge){
     e.bmgGauge=0;e.bmgGroggyAt=run.playtime;e.bmgGroggyUntil=run.playtime+R.groggy;e.bmgLockUntil=run.playtime+R.groggy+R.lockout;
     // Cancel this boss's pending telegraphs so the window is free and nothing fires right after it.
     run.hazards=run.hazards.filter(h=>h.owner!==e.id&&h.unitId!==e.id);
     cancelOwnCast(run,e);
     e.bmgMeleeUntil=0;e.bmgMeleeAt=Math.max(e.bmgMeleeAt??0,e.bmgGroggyUntil+1);
    }
   }
   return result;
  };
  const nativePaint=paintWorld;
  paintWorld=function(ctx,run,...args){
   inPaint=true;let out;
   try{out=nativePaint.call(this,ctx,run,...args);}finally{inPaint=false;}
   return out;
  };
  // World-space hook (camera already applied): draw groggy markers after combat FX.
  const nativeFx=ar98DrawCombatFx;
  ar98DrawCombatFx=function(ctx,run,...args){const out=nativeFx.call(this,ctx,run,...args);drawSwipes(ctx,run);drawGroggy(ctx,run);return out;};
  // R16: the melee resolves with a visible swipe even when it misses (telegraph -> real attack read).
  const nativeHaz=updateHazards;
  updateHazards=function(run,...args){
   const before=run.hazards.filter(h=>h.pattern==='bossMelee');
   const out=nativeHaz.call(this,run,...args);
   for(const h of before)if(!run.hazards.includes(h)&&(h.t??1)<=1e-9&&run.enemies.some(e=>e.id===h.owner&&!e.dead&&e.hp>0)){const l=swipes.get(run)||[];l.push({owner:h.owner,x:h.x,y:h.y,angle:h.angle,arc:h.arc,radius:h.radius,t:run.playtime,room:run.room,side:(l.length%2)?1:-1});swipes.set(run,l.slice(-4));}
   return out;
  };
 }
 // Drawn in the same world transform paintWorld leaves (camera applied by callers that restore).
 const swipes=new WeakMap(),SWIPE=.30;
 const SWIPE_BULGE=Math.PI/5;let swipeImg=null;
 function swipeArt(){if(typeof Image==='undefined')return null;if(!swipeImg){swipeImg=new Image();swipeImg.src='./harpy/boss-swipe-r16e.png?v=ar98-r16e';}return swipeImg.complete&&swipeImg.naturalWidth?swipeImg:null;}
 swipeArt(); // preload so the first swipe already uses the sprite
 function drawSwipes(ctx,run){
  const l=swipes.get(run);if(!l)return;const live=l.filter(w=>w.room===run.room&&run.playtime-w.t<SWIPE&&run.playtime>=w.t);swipes.set(run,live);
  const low=!!run.settings?.lowFx,C=['#FFF8E6','#FFC36E','#D9503C','#5A1E2A'];
  const im=swipeArt();
  for(const w of live){const age=run.playtime-w.t,sweep=Math.min(1,age/.14),fade=1-Math.max(0,(age-.12)/(SWIPE-.12));
   if(im){ // R16e: authored 4-frame slash sprite (bulge of the crescent faces the attack direction).
    const f=age<.04?0:1,size=w.radius*1.4*(1+Math.min(1,age/.12)*.08),d=w.radius*.55; // R16g: crescent only (no wide burst frames)
    ctx.save();ctx.globalAlpha*=f===0?1:Math.min(1,fade*1.15);ctx.translate(w.x+Math.cos(w.angle)*d,w.y+Math.sin(w.angle)*d);ctx.rotate(w.angle);ctx.scale(.55,w.side);ctx.rotate(-SWIPE_BULGE);
    const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,f*128,0,128,128,-size/2,-size/2,size,size);ctx.imageSmoothingEnabled=sm;ctx.restore();continue;}
   ctx.save();ctx.globalAlpha*=fade;
   const rows=low?2:3;
   for(let k=0;k<rows;k++){const R=w.radius*(.55+k*.2),a0=w.angle-w.side*w.arc/2,a1=a0+w.side*w.arc*sweep,n=Math.max(6,Math.round(R*w.arc*sweep/4));
    for(let i=0;i<=n;i++){const u=i/n,a=a0+(a1-a0)*u,tip=u>.82,sz=tip?4:3,col=tip?C[0]:k===1?C[1]:C[2];
     const x=Math.round(w.x+Math.cos(a)*R),y=Math.round(w.y+Math.sin(a)*R);
     ctx.fillStyle=C[3];ctx.fillRect(x-sz/2-1,y-sz/2+1,sz,sz);ctx.fillStyle=col;ctx.fillRect(x-sz/2,y-sz/2,sz,sz);}}
   ctx.restore();}
 }
 function drawGroggy(ctx,run){
  if(!run?.enemies||run.scene!=='COMBAT')return;
  const low=!!run.settings?.lowFx;
  for(const e of run.enemies){
   if(!isMain(run,e)||!groggy(run,e))continue;
   const left=e.bmgGroggyUntil-run.playtime,top=e.y-(e.radius||20)*2.2-18;
   ctx.save();
   const n=low?2:3;
   for(let i=0;i<n;i++){
    const a=run.playtime*4+i*Math.PI*2/n,x=e.x+Math.cos(a)*18,y=top+10+Math.sin(a)*5;
    ctx.fillStyle='#ffe37a';ctx.beginPath();
    for(let k=0;k<10;k++){const rr=k%2?2.2:5,b=k*Math.PI/5-Math.PI/2;ctx.lineTo(x+Math.cos(b)*rr,y+Math.sin(b)*rr);}
    ctx.closePath();ctx.fill();
   }
   ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#1a1020';ctx.fillStyle='#ffe37a';
   const label='그로기 '+left.toFixed(1);ctx.strokeText(label,e.x,top-4);ctx.fillText(label,e.x,top-4);
   ctx.restore();
  }
 }
 // R16f: render-only attack pose for boss art (windup during the telegraph, impact/recover after it resolves).
 function pose(run,e){
  if(off||!run||!e)return null;
  const h=run.hazards?.find(h=>h.pattern==='bossMelee'&&h.owner===e.id&&h.t>0);if(h)return {phase:'windup',angle:h.angle};
  const w=(swipes.get(run)||[]).find(w=>w.owner===e.id&&w.room===run.room);if(!w)return null;const age=run.playtime-w.t;
  return age<0||age>=SWIPE?null:{phase:age<.12?'impact':'recover',angle:w.angle};
 }
 return {rules:R,isMain,groggy,pose,enabled:!off};
})();
