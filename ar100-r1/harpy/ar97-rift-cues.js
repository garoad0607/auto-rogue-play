// AR-97 rift play feedback: readability cues only.
// No hazard timing, damage, radius, save or AI rule is changed here. The only
// rule-adjacent addition is the charge-spot totem footprint, which joins the
// existing movement collision while the hero or a walking unit steers.
// ?riftCues=previous restores the earlier presentation for comparison.
const AR97_RIFT_CUES=(()=>{
 const previous=new URLSearchParams(location.search).get('riftCues')==='previous';
 const F=AR98_BOSS_FX,TAU=Math.PI*2;
 const BLAST=['#4a1a0c','#e8722a','#ffd59a'];
 const ERUPT=['#3d1430','#a43a6e','#ffb3c6','#1b0a18'];
 const RF=()=>typeof AR98_RIFT_FX!=='undefined'?AR98_RIFT_FX:null;
 const PAL={altar:['#6EE6E0','#267D87','#D6FFFA','#143E4B'],gate:['#ED97F8','#793A91','#FFE2FC','#281932']}; // = AR98_RIFT_FX.palettes
 const plate=(...a)=>RF()?.plate(...a);
 const TOTEM={w:22,h:14}; // footprint only; the zone radius (>=36) leaves room to stand beside it
 const live=r=>!previous&&r?.ar90&&r.mode!=='tower'&&r.scene==='COMBAT';
 const bursts=new WeakMap();
 const list=r=>{let a=bursts.get(r);if(!a){a=[];bursts.set(r,a);}return a;};

 // ---- 3. charge spots (altar stages 1-3, gate seal trial) ----
 function chargeSpots(r){
  if(!live(r))return [];
  const st=r.ar90,out=[];
  if(st.k==='altar'&&st.mode==='dungeon'&&!(st.shield>0)){
   if(st.dualZones)for(const z of st.dualZones)out.push({x:z.x,y:z.y,r:z.r,charge:z.charge/100,k:'altar'});
   else if(st.zone)out.push({x:st.zone.x,y:st.zone.y,r:st.zone.r,charge:(st.charge||0)/100,k:'altar'});
  }
  if(st.extra?.kind==='sealTrial')out.push({x:st.extra.x,y:st.extra.y,r:48,charge:st.extra.charge/2.25,k:'gate'});
  return out;
 }
 const box=z=>({x:z.x-TOTEM.w/2,y:z.y-TOTEM.h/2,w:TOTEM.w,h:TOTEM.h});
 let mover=null;
 const baseBlocks=movementBlocks;
 movementBlocks=function(run){
  const blocks=baseBlocks.apply(this,arguments);
  if(!mover||mover.run!==run)return blocks;
  const extra=[];
  for(const z of chargeSpots(run)){
   const o=box(z),e=mover.e,r=mover.r;
   // A unit already standing on the footprint (spawned or pushed there) may walk out.
   if(e.x+r>o.x&&e.x-r<o.x+o.w&&e.y+r>o.y&&e.y-r<o.y+o.h)continue;
   extra.push(o);
  }
  return extra.length?[...blocks,...extra]:blocks;
 };
 const withMover=(run,e,r,fn)=>{const old=mover;mover={run,e,r};try{return fn();}finally{mover=old;}};
 const baseManual=manualHero;
 manualHero=function(run,dt){return withMover(run,run.hero,15,()=>baseManual.apply(this,arguments));};
 const baseSteer=steer;
 // Boss walking keeps its native path (boss walk unchanged); only hero/mob walking meets the totem.
 const isBoss=(run,e)=>e?.type===ROOM12_BOSS||G37_ROOMS[run?.room]===e?.type;
 steer=function(run,entity,dest,step,r=14){
  if(isBoss(run,entity)){const old=mover;mover=null;try{return baseSteer.apply(this,arguments);}finally{mover=old;}}
  return withMover(run,entity,r,()=>baseSteer.apply(this,arguments));
 };

 const born=new WeakMap();
 function totem(c,r,z,now){
  const key=z.k+':'+Math.round(z.x)+':'+Math.round(z.y);
  let m=born.get(r);if(!m){m=new Map();born.set(r,m);}
  if(!m.has(key))m.set(key,now);
  const rise=F.phase((now-m.get(key))/.25),col=PAL[z.k];
  const x=z.x,y=z.y+TOTEM.h/2-2,hgt=30*rise;
  c.save();c.fillStyle='#04071399';c.beginPath();c.ellipse(x,y,TOTEM.w*.62,6,0,0,TAU);c.fill();c.restore();
  if(z.k==='altar'){
   plate(c,x,y-3,11,[col[3],col[1],col[0],col[2]],0,.55);
   F.polygon(c,[[x-8,y-4],[x-6,y-4-hgt],[x+6,y-4-hgt],[x+8,y-4]],col[3]);
   F.polygon(c,[[x-5,y-6],[x-4,y-2-hgt],[x+4,y-2-hgt],[x+5,y-6]],col[1]);
   if(rise>=1)for(let i=0;i<3;i++)F.rect(c,x-2,y-10-i*8,4,3,z.charge*3>i?col[2]:col[0]);
  }else{
   plate(c,x,y-3,11,[col[3],col[1],col[1],col[2]],Math.PI/6,.55);
   F.crystal(c,x,y-3,9,hgt+4,[col[3],col[1],col[0],col[2]]);
   if(rise>=1)F.rect(c,x-1,y-12-hgt*.5,3,6,z.charge>=.5?col[2]:col[0]);
  }
  for(const k of [...m.keys()])if(!chargeSpots(r).some(s=>s.k+':'+Math.round(s.x)+':'+Math.round(s.y)===k))m.delete(k);
 }

 // ---- impact capture: the frame a stage-1 blast or stage-2 practice eruption resolves ----
 const watched=h=>h.pattern==='ar90Blast'||h.pattern==='ar90PracticeEruption';
 const baseTick=tick;
 tick=function(run,dt=CONFIG.tick){
  const before=live(run)?run.hazards.filter(h=>watched(h)&&h.t>0):[];
  // 5. stage 1-2 pattern spawns (nest split / nest hatch / new nest, altar zone bats) reuse the boss-fight summon look.
  const st=run.ar90,stage12=live(run)&&st.stage<3,ids=stage12?new Set(run.enemies.map(e=>e.id)):null,wave=st?.zoneWave;
  const out=baseTick.apply(this,arguments);
  if(stage12)for(const e of run.enemies)if(!ids.has(e.id)&&(e.ar90Summon||e.ar90Nest||st.k==='altar'&&st.zoneWave!==wave&&e.type==='BAT_R2'))
   list(run).push({kind:'spawn',k:st.k,nest:!!e.ar90Nest,id:e.id,x:e.x,y:e.y,radius:30,at:run.playtime,wall:performance.now()/1000});
  // The last blast can resolve in the same tick that clears the room: still record it.
  if(before.length&&['COMBAT','ROOM_CLEAR'].includes(run.scene))for(const h of before)if(!run.hazards.includes(h)&&h.t<=0)
   list(run).push({kind:h.pattern==='ar90Blast'?'blast':'erupt',x:h.x,y:h.y,radius:h.radius,at:run.playtime,wall:performance.now()/1000});
  const a=list(run),now=performance.now()/1000;while(a.length&&(run.playtime-a[0].at>.5||now-a[0].wall>.6))a.shift(); // wall age too: playtime pauses in ROOM_CLEAR
  return out;
 };
 function blast(c,b,age){
  const p=age/.32;if(p>=1)return;
  const h={type:'circle',x:b.x,y:b.y,radius:b.radius};
  F.clipped(c,h,()=>{
   if(p<.25){c.save();c.globalAlpha=.55*(1-p/.25);c.fillStyle='#ffcf8a';c.beginPath();c.arc(b.x,b.y,b.radius,0,TAU);c.fill();c.restore();}
   F.shockwave(c,{x:b.x,y:b.y,radius:b.radius-4},F.phase(p/.7),BLAST);
   for(let i=0;i<10;i++){
    const a=i*TAU/10+.3*(i%3),d=(b.radius-8)*F.phase(p)*(.55+.45*((i*7)%5)/4),s=5-3*p;
    F.polygon(c,[[b.x+Math.cos(a)*d,b.y+Math.sin(a)*d-s],[b.x+Math.cos(a)*d+s,b.y+Math.sin(a)*d],[b.x+Math.cos(a)*d,b.y+Math.sin(a)*d+s*.6],[b.x+Math.cos(a)*d-s*.8,b.y+Math.sin(a)*d]],i%2?BLAST[1]:BLAST[2]);
   }
  });
 }
 const SPAWN={nest:['#91B94D','#564333','#E2EF88','#304025'],altar:['#6EE6E0','#267D87','#D6FFFA','#143E4B']}; // = AR98_RIFT_FX.palettes
 function spawnFx(c,run,b,age){
  if(age>=.38||!RF())return;
  // Follow the unit for its first frames so the hatch stays on the body it reveals.
  const e=run.enemies.find(x=>x.id===b.id),x=e?e.x:b.x,y=e?e.y:b.y;
  RF().render(c,{kind:b.nest?'raiseNest':'summon',boss:b.k==='nest'?'rift-nest':'rift-altar',h:{type:'circle',x,y,radius:b.radius},colors:SPAWN[b.k]||SPAWN.nest,life:.38},age,F.phase(age/.38));
 }
 function erupt(c,b,age){
  if(age>=.37)return;
  RF()?.render(c,{kind:'eruption',h:{type:'circle',x:b.x,y:b.y,radius:b.radius},colors:ERUPT},age,0);
 }

 // ---- floor layer (before units) ----
 const baseFloor=drawCommonRewardFx;
 drawCommonRewardFx=function(ctx,run){
  const out=baseFloor.apply(this,arguments);
  if(!live(run))return out;
  // 2. high-contrast floor rim for the stage-2 practice eruption warning.
  for(const h of run.hazards)if(h.pattern==='ar90PracticeEruption'&&h.t>0){
   const k=1-h.t/h.warn;
   ctx.save();ctx.setLineDash([]);ctx.beginPath();ctx.arc(h.x,h.y,h.radius-2,0,TAU);
   ctx.lineWidth=7;ctx.strokeStyle='#14060c';ctx.stroke();ctx.lineWidth=3.5;ctx.strokeStyle=k>.7?'#fff0f3':'#ff4f74';ctx.stroke();ctx.restore();
  }
  for(const z of chargeSpots(run))totem(ctx,run,z,run.playtime);
  return out;
 };

 // ---- front layer (after units, world space) ----
 const baseEdges=ar98DrawWarningEdges;
 ar98DrawWarningEdges=function(ctx,run){
  const out=baseEdges.apply(this,arguments);
  // Impact bursts finish even after the room-clear banner (the sim clock stops there, so use wall time).
  if(!previous&&run?.ar90&&run.mode!=='tower'&&run.scene==='ROOM_CLEAR')
   for(const b of list(run)){const age=performance.now()/1000-b.wall;if(b.kind==='blast')blast(ctx,b,age);else if(b.kind==='spawn')spawnFx(ctx,run,b,age);else erupt(ctx,b,age);}
  if(!live(run))return out;
  const st=run.ar90,s=run.room12;
  // 2. gate boss eruption: points still waiting during the erupt phase keep a readable edge over units.
  if(st.stage===3&&st.k==='gate'&&s?.kind==='eruption'&&s.phase==='erupt')
   for(const p of (s.points||[]).slice(s.index||0)){
    ctx.save();ctx.setLineDash([]);ctx.beginPath();ctx.arc(p.x,p.y,ROOM12_LIMIT.eruption,0,TAU);
    ctx.lineWidth=6;ctx.strokeStyle='#29121b';ctx.stroke();ctx.lineWidth=2.5;ctx.strokeStyle='#ffe2bd';ctx.stroke();ctx.restore();
   }
  for(const b of list(run)){const age=run.playtime-b.at;if(performance.now()/1000-b.wall>.6)continue; // stale burst from a cleared stage
   if(b.kind==='blast')blast(ctx,b,age);else if(b.kind==='spawn')spawnFx(ctx,run,b,age);else erupt(ctx,b,age);}
  // 1. small orange badge beside each live blast mutant's HP bar.
  if(st.k==='hall'&&st.stage===1)for(const e of run.enemies)if(!e.dead&&e.hp>0&&e.ar90Mutation==='blast'){
   const size=unitDrawSize(e),scale=typeof AR978BatPreview!=='undefined'?AR978BatPreview.wraithDisplayScale(e):1;
   const x=e.x-Math.min(size,62)/2-8,y=e.y-size*scale*.9-9;
   F.polygon(ctx,[[x,y-8],[x+7,y],[x,y+8],[x-7,y]],'#2a1206');
   F.polygon(ctx,[[x,y-6],[x+5,y],[x,y+6],[x-5,y]],'#ff9a2e');
   F.rect(ctx,x-1,y-4,2,5,'#2a1206');F.rect(ctx,x-1,y+2,2,2,'#2a1206');
  }
  // altar tier 10 dual spots: the '충전 %' label is redrawn above units so a boss standing on a spot cannot hide it.
  if(st.k==='altar'&&st.dualZones)for(const z of st.dualZones){
   const t='충전 '+Math.floor(z.charge)+'%';
   ctx.save();ctx.font='16px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#0b1222';ctx.fillStyle='#fff';
   ctx.strokeText(t,z.x,z.y+z.r+20);ctx.fillText(t,z.x,z.y+z.r+20);ctx.restore();
  }
  // 3. a hero walking behind (north of) a totem is covered by it, as in depth order.
  for(const z of chargeSpots(run)){const h=run.hero;if(h.y<z.y&&z.y-h.y<56&&Math.abs(h.x-z.x)<30)totem(ctx,run,z,run.playtime);}
  return out;
 };

 // 1. orange sprite outline for live blast mutants (hit flashes still replace it).
 const baseBegin=AR98_BREATH.begin;
 AR98_BREATH.begin=function(ctx,run,e){
  const end=baseBegin.apply(this,arguments);
  if(live(run)&&run.ar90.k==='hall'&&run.ar90.stage===1&&e?.ar90Mutation==='blast'&&!e.dead){
   const m=ctx.getTransform(),px=Math.max(1.5,Math.hypot(m.a,m.b)*1.3).toFixed(1),c='#ff9a2e';
   ctx.filter=`drop-shadow(${px}px 0 0 ${c}) drop-shadow(-${px}px 0 0 ${c}) drop-shadow(0 ${px}px 0 ${c}) drop-shadow(0 -${px}px 0 ${c})`;
  }
  return end;
 };

 // ---- 4. off-screen charge spot: edge icon + arrow (screen space) ----
 let avoid=[],avoidAt=-1;
 function avoidRects(canvas,now){
  now=performance.now()/1000; // wall clock: run playtime resets on a new run
  if(now-avoidAt<.5&&now>=avoidAt)return avoid;avoidAt=now;
  const cr=canvas.getBoundingClientRect(),sx=canvas.width/cr.width||1,sy=canvas.height/cr.height||1;
  avoid=[];
  for(const el of document.querySelectorAll('#ar37DragScale, #ar90PatternNotice, .joystick, .mobile-controls, .ar12-common-hit')){
   const r=el.getBoundingClientRect();if(r.width<2||r.height<2||getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).display==='none')continue;
   avoid.push({x:(r.left-cr.left)*sx-14,y:(r.top-cr.top)*sy-14,w:r.width*sx+28,h:r.height*sy+28});
  }
  return avoid;
 }
 const hits=(p,o)=>p.x+18>o.x&&p.x-18<o.x+o.w&&p.y+18>o.y&&p.y-18<o.y+o.h;
 const baseCue=drawAr08Cue;
 drawAr08Cue=function(c,run,camX,camY,w,h,z){
  const out=baseCue.apply(this,arguments);
  if(!live(run))return out;
  const spots=chargeSpots(run);if(!spots.length)return out;
  const m=c.getTransform(),W=w,H=h,placed=[];
  for(const s of spots){
   const sx=(s.x-camX)*z,sy=(s.y-camY)*z,rr=s.r*z;
   if(sx+rr>0&&sx-rr<W&&sy+rr>0&&sy-rr<H)continue; // any part of the spot on screen: no marker
   const ang=Math.atan2(sy-H/2,sx-W/2),dx=Math.cos(ang),dy=Math.sin(ang);
   const inset=38,d=Math.min((W/2-inset)/Math.max(.001,Math.abs(dx)),(H/2-inset)/Math.max(.001,Math.abs(dy)));
   const p={x:clamp(W/2+dx*d,inset,W-inset),y:clamp(H/2+dy*d,inset,H-inset)};
   // two spots in the same direction (altar tier 10): step the later badge along the edge instead of stacking.
   for(const q of placed)if(Math.hypot(p.x-q.x,p.y-q.y)<40){
    if(Math.abs(dy)>=Math.abs(dx))p.x=clamp(q.x+(p.x>=W-inset-1?-40:40),inset,W-inset);else p.y=clamp(q.y+(p.y>=H-inset-1?-40:40),inset,H-inset);
   }
   for(const o of avoidRects(c.canvas,run.playtime).map(o=>({x:(o.x-m.e)/m.a,y:(o.y-m.f)/m.d,w:o.w/m.a,h:o.h/m.d})))if(hits(p,o)){
    if(Math.abs(dy)>=Math.abs(dx))p.x=p.x<o.x+o.w/2?o.x-20:o.x+o.w+20;else p.y=p.y<o.y+o.h/2?o.y-20:o.y+o.h+20;
    p.x=clamp(p.x,inset,W-inset);p.y=clamp(p.y,inset,H-inset);
   }
   // final spacing after HUD avoidance: if still too close to a placed badge, take the free slot on the other side along the same edge.
   if(placed.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<40)){
    const vert=p.x<=inset+1||p.x>=W-inset-1,k=vert?'y':'x',lim=vert?H:W,rects=avoidRects(c.canvas,run.playtime).map(o=>({x:(o.x-m.e)/m.a,y:(o.y-m.f)/m.d,w:o.w/m.a,h:o.h/m.d}));
    const cand=[];for(const q of placed){cand.push(q[k]-40,q[k]+40);}
    for(const o of rects){const a=vert?o.y:o.x,l=vert?o.h:o.w;cand.push(a-20,a+l+20);}
    const ok=v=>{if(v<inset||v>lim-inset)return false;const t={...p,[k]:v};return !rects.some(o=>hits(t,o))&&placed.every(q=>Math.hypot(t.x-q.x,t.y-q.y)>=40);};
    const v=cand.filter(ok).sort((a,b)=>Math.abs(a-p[k])-Math.abs(b-p[k]))[0];
    if(v!==undefined)p[k]=v;
   }
   placed.push(p);
   const ang2=Math.atan2(sy-p.y,sx-p.x),ex=Math.cos(ang2),ey=Math.sin(ang2);
   const col=PAL[s.k];
   c.save();c.globalAlpha=.95;
   c.fillStyle='#0b1222d9';c.strokeStyle=col[0];c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,17,0,TAU);c.fill();c.stroke();
   // miniature totem icon
   F.polygon(c,[[p.x-5,p.y+8],[p.x-4,p.y-8],[p.x+4,p.y-8],[p.x+5,p.y+8]],col[1]);
   F.polygon(c,[[p.x-2,p.y+6],[p.x-2,p.y-6],[p.x+2,p.y-6],[p.x+2,p.y+6]],col[2]);
   // direction arrow just outside the badge, pointing at the spot
   c.translate(p.x+ex*25,p.y+ey*25);c.rotate(ang2);
   c.fillStyle=col[0];c.strokeStyle='#0b1222';c.lineWidth=2;c.beginPath();c.moveTo(8,0);c.lineTo(-5,-7);c.lineTo(-5,7);c.closePath();c.stroke();c.fill();
   c.restore();
  }
  return out;
 };
 return Object.freeze({previous,chargeSpots,bursts:r=>list(r).slice(),totemBox:box,TOTEM});
})();
