// Rift boss materials. Harpy is deliberately excluded from all ownership predicates.
const AR98_RIFT_FX = (() => {
 const F=AR98_BOSS_FX,TAU=Math.PI*2;
 const palettes={nest:['#91B94D','#564333','#E2EF88','#304025'],
  altar:['#6EE6E0','#267D87','#D6FFFA','#143E4B'],
  gate:['#ED97F8','#793A91','#FFE2FC','#281932']};
 const handlers={nest:['summon','dash','dashEnd','shockwave','sweep','raiseNest'],
  altar:['charge','shieldBreak','push','pull','shockwave','dash','dashEnd','sweep'],
  gate:['eruption','summon','raiseNest','sealTrial','sealSuccess','shockwave','dash','dashEnd','sweep'],
  hall:['approved:feathers','approved:return','approved:sweep','approved:rain','approved:dive','approved:landing','approved:shockwave']};
 const scope=r=>r?.room===11&&r.mode!=='tower'&&r.ar90?.stage===3&&!!palettes[r.ar90.k]&&
  (r.ar90.k==='gate'?r.ar90.mode==='gate':r.ar90.mode==='dungeon');
 const boss=r=>scope(r)?r.enemies.find(e=>e.type===ROOM12_BOSS&&!e.dead&&e.hp>0):null;
 // No native stage3 nest/altar/gate attack currently uses a stock hazard. Keep this
 // explicit registry empty instead of claiming hall rain or stage2 practice hazards.
 const hazardHandlers=new Set();
 const handles=(r,h)=>scope(r)&&hazardHandlers.has(h.pattern);
 function emit(r,kind,h,life=.38,decor=true) {
  const e=boss(r);if(!e)return false;
  const ok=F.emit(r,'rift-'+r.ar90.k,{...h,owner:e.id,pattern:kind},kind,palettes[r.ar90.k]);
  if(ok){const f=F.state(r).events.at(-1);f.life=life;if(!decor)f.bits=[];}
  return ok;
 }
 function impact(r,h){if(!handles(r,h))return false;emit(r,h.pattern,h);return true;}
 function nest(r,e,isBossNest) {
  if(scope(r))emit(r,'raiseNest',{type:'circle',x:e.x,y:e.y,radius:e.radius||30,bossNest:!!isBossNest});
 }
 function summon(r,e) {
  if(scope(r))emit(r,'summon',{type:'circle',x:e.x,y:e.y,radius:30});
 }
 // Flat hex/chitin tile with an offset bevel and narrow highlight. No sprite tint.
 function plate(c,x,y,size,col,turn=0,elongate=1) {
  for(let layer=0;layer<3;layer++) {
   const radius=Math.max(1,size-layer*1.6),points=[];
   for(let i=0;i<6;i++){const a=i*TAU/6+turn;points.push([x+Math.cos(a)*radius,y+Math.sin(a)*radius*elongate-layer*.4]);}
   F.polygon(c,points,col[layer]);
  }
  F.rect(c,x-size*.3,y-size*.4,Math.max(1,size*.5),1,col[3]||col[2]);
 }
 function arrow(c,x,y,a,size,col,inward=false) {
  const sign=inward?-1:1,ux=Math.cos(a)*sign,uy=Math.sin(a)*sign;
  const point=(u,v)=>[x+ux*u-uy*v,y+uy*u+ux*v];
  F.polygon(c,[point(size,0),point(-size*.7,-size*.65),point(-size*.3,0),point(-size*.7,size*.65)],col[0]);
  F.polygon(c,[point(size-2,0),point(-size*.4,-size*.3),point(0,0),point(-size*.4,size*.3)],col[1]);
 }
 function runes(c,z,progress,col) {
  const n=12,lit=Math.floor(F.clamp(progress)*n+1e-8),r=z.r+8;
  for(let i=0;i<n;i++) {
   const a=-Math.PI/2+i/n*TAU,x=z.x+Math.cos(a)*r,y=z.y+Math.sin(a)*r;
   plate(c,x,y,5,i<lit?[col[1],col[0],col[0],col[2]]:[col[3],col[1],col[3],col[1]],a);
  }
 }
 function shieldPieces(c,x,y,age,col) {
  const p=F.phase(age/.35);
  for(let i=0;i<8;i++) {
   const a=i*TAU/8,r=29+p*48;
   plate(c,x+Math.cos(a)*r,y-28+Math.sin(a)*r-p*12,9*(1-p*.65),[col[3],col[1],col[0],col[2]],a+p);
  }
 }
 function pulseGeometry(p) {
  const spec=AR98_RIFT_NATIVE.pulse;
  const progress=F.clamp((p.elapsed-spec.warn)/spec.travel),radius=spec.min+(spec.max-spec.min)*progress;
  return {progress,radius,inner:Math.max(0,radius-spec.width),outer:radius+spec.width};
 }
 function livePulse(c,r,e) {
  const p=r.ar90.pulse,spec=AR98_RIFT_NATIVE.pulse;
  if(!p||p.elapsed<spec.warn||p.elapsed>=spec.warn+spec.travel)return;
  const col=palettes[r.ar90.k],g=pulseGeometry(p),h={type:'ring',x:p.x,y:p.y,inner:g.inner,radius:g.outer};
  F.clipped(c,h,()=>{
   for(let i=0;i<32;i++) {
    const a=i/32*TAU,x=p.x+Math.cos(a)*g.radius,y=p.y+Math.sin(a)*g.radius;
    if(r.ar90.k==='nest') {
     plate(c,x,y,spec.width*.95,[col[1],col[3],col[0],col[2]],a,.65);
    } else if(r.ar90.k==='altar') {
     F.cloud(c,x,y,spec.width*.95,[col[3],col[1],col[0]]);
     if(i%4===0)plate(c,x,y,7,[col[1],col[0],col[2]],a);
    } else {
     F.crystal(c,x,y+6,9,18,[col[3],col[1],col[0],col[2]]);
    }
   }
  });
  if(p.push)for(let i=0;i<8;i++) {
   const a=i*TAU/8;
   arrow(c,p.x+Math.cos(a)*g.radius,p.y+Math.sin(a)*g.radius,a,10,[col[1],col[2]]);
  }
 }
 function pull(c,f,age) {
  const h=f.h,col=f.colors,p=F.phase(age/f.life),radius=h.radius*(1-p);
  // Thin radial absorption rails and inward-facing arrows, unlike the thick push ring.
  for(let i=0;i<12;i++) {
   const a=i/12*TAU,start={x:h.x+Math.cos(a)*(radius+10),y:h.y+Math.sin(a)*(radius+10)};
   const end={x:h.x+Math.cos(a)*Math.max(0,radius-24),y:h.y+Math.sin(a)*Math.max(0,radius-24)};
   const rail={type:'line',x:start.x,y:start.y,x1:end.x,y1:end.y,width:3};
   F.ribbon(c,rail,0,1,1.5,col[1]);F.ribbon(c,rail,0,1,.5,col[0]);
   if(i%2===0)arrow(c,h.x+Math.cos(a)*radius,h.y+Math.sin(a)*radius,a,7,[col[1],col[2]],true);
  }
 }
 function dash(c,f,age,p) {
  const h=f.h,col=f.colors,frame=F.lineFrame(h);
  if(f.boss==='rift-nest') {
   for(let i=0;i<3;i++) {
    const [x,y]=frame.point((i+.5)/3,(i%2?1:-1)*h.width*.4);
    F.cloud(c,x,y-8-12*p,6*(1-p*.55),['#564333','#88704B','#B69A68']);
   }
   // A few airborne droplets with height; never a filled ground lane or lingering pool.
   for(let i=0;i<2;i++) {
    const [x,y]=frame.point(i?.7:.3,(i?1:-1)*h.width*.5);
    F.cloud(c,x,y-10-18*p,3*(1-p*.65),[col[1],col[0],col[2]]);
   }
  } else {
   F.crack(c,h,1,[col[1],col[0],col[3]]);
   const [x,y]=frame.point(.5,0);
   if(f.boss==='rift-altar')plate(c,x,y-9,10,[col[3],col[1],col[0],col[2]],p);
   else F.crystal(c,x,y,10,28*(1-p*.5),[col[3],col[1],col[0],col[2]]);
  }
 }
 function sweep(c,f,age,p) {
  const h=f.h,col=f.colors,r=h.radius*(.65+.35*F.phase((age+.02)/.14)),start=h.angle-h.arc/2;
  F.clipped(c,h,()=>{
   if(f.boss==='rift-nest') {
    // Two separate hooked foreleg blades, not an elemental ring recolor.
    for(let i=0;i<2;i++)F.crescent(c,h,r-i*22,h.radius*.18,start+i*.15,h.arc*.82,[col[1],col[0],col[2]]);
   } else if(f.boss==='rift-altar') {
    F.crescent(c,h,r,h.radius*.2,start,h.arc,[col[3],col[1],col[0]]);
    for(let i=0;i<7;i++){const a=start+h.arc*(i+.5)/7;plate(c,h.x+Math.cos(a)*r*.9,h.y+Math.sin(a)*r*.9,9,[col[1],col[0],col[2]],a);}
   } else {
    F.crescent(c,h,r,h.radius*.25,start,h.arc,[col[3],col[1],col[0]]);
    F.crescent(c,h,r-3,2,start+.08,h.arc*.86,[col[1],col[0],col[2]]);
   }
  });
 }
 function spawn(c,f,age,p) {
  const h=f.h,col=f.colors,rise=F.phase((age+.02)/.12),split=F.phase((age-.12)/.22);
  if(f.kind==='raiseNest') {
   // Organic ground rises; the gate's dark nest descends from its magenta portal.
   F.clipped(c,h,()=>F.crack(c,h,rise,[col[1],col[0],col[3]]));
   const y=h.y-(f.boss==='rift-gate'?35*(1-rise):12*rise);
   for(let i=0;i<3;i++)F.cloud(c,h.x+(i-1)*13,y,14,[col[1],col[3],f.boss==='rift-gate'?col[1]:col[0]]);
   if(f.boss==='rift-gate')for(let i=0;i<8;i++){const a=i*TAU/8;F.crystal(c,h.x+Math.cos(a)*25,h.y+Math.sin(a)*14,5,10,[col[3],col[1],col[0],col[2]]);}
  } else if(f.boss==='rift-nest') {
   // Egg halves peel away, chitin plates expose bright broken inner faces.
   for(let i=0;i<2;i++) {
    const sign=i?1:-1;
    plate(c,h.x+sign*(5+split*20),h.y-rise*16+split*10,18*(1-split*.5),[col[1],col[0],col[0],col[2]],sign*split*.8,1.2);
   }
  } else {
   const open=Math.sin(F.phase((age+.02)/f.life)*Math.PI);
   for(let i=0;i<12;i++){const a=i*TAU/12;F.crystal(c,h.x+Math.cos(a)*24*open,h.y+Math.sin(a)*15*open,5,13,[col[3],col[1],col[0],col[2]]);}
  }
 }
 function render(c,f,age,p) {
  if(f.kind==='push'||f.kind==='shockwave')return; // Live actual-radius body is drawn once.
  if(f.kind==='pull'){pull(c,f,age);return;}
  if(f.kind==='shieldBreak'){shieldPieces(c,f.h.x,f.h.y,age,f.colors);return;}
  if(f.kind==='sealSuccess') {
   shieldPieces(c,f.h.shieldX,f.h.shieldY,age,f.colors);
   runes(c,{x:f.h.x,y:f.h.y,r:48},1,f.colors);return;
  }
  if(f.kind==='summon'||f.kind==='raiseNest'){spawn(c,f,age,p);return;}
  if(f.kind==='dash'){dash(c,f,age,p);return;}
  if(f.kind==='sweep'){sweep(c,f,age,p);return;}
  if(f.kind==='dashEnd') {
   F.clipped(c,f.h,()=>F.crack(c,f.h,F.phase((age+.02)/.12),[f.colors[1],f.colors[0],f.colors[3]]));
   return;
  }
  if(f.kind==='eruption') {
   const h=f.h,col=f.colors,rise=F.phase((age+.02)/.10),fall=F.phase((age-.20)/.17);
   F.clipped(c,h,()=>F.crack(c,h,rise,[col[1],col[0],col[3]]));
   for(let i=-1;i<=1;i++)F.crystal(c,h.x+i*13,h.y+3,12,60*rise*(1-fall*.7)*(i?.7:1),[col[3],col[1],col[0],col[2]],fall*i*5);
  }
 }
 const chargeFrames=new WeakMap();
 function observeCharge(r) {
  const e=boss(r);if(!e)return;
  const st=r.ar90,previous=chargeFrames.get(r),next=new Map();
  const zones=st.k==='altar'&&!(st.shield>0)?(st.dualZones?.map(z=>({...z}))||(st.zone?[{...st.zone,charge:st.charge}]:[])):[];
  if(st.extra?.kind==='sealTrial')zones.push({...st.extra,r:48,charge:st.extra.charge/2.25*100,trial:true});
  for(const [index,z] of zones.entries()) {
   const key=[index,z.x,z.y,z.trial].join('|'),step=Math.floor(F.clamp((z.charge||0)/100)*12);
   next.set(key,step);
   if(previous?.encounter!==st||previous.steps.get(key)!==step)
    AR98_BOSSFX_DEBUG.event(r,'rift-'+st.k,z.trial?'sealTrial':'charge','charge',{x:z.x,y:z.y,radius:z.r,progress:F.clamp((z.charge||0)/100)});
  }
  chargeFrames.set(r,{encounter:st,steps:next});
 }
 function draw(c,r,front=false) {
  if(front){if(scope(r))F.draw(c,r,render,f=>f.kind==='dashEnd'&&f.boss==='rift-'+r.ar90.k);return;}
  if(!scope(r))return;
  const e=boss(r);if(!e){F.state(r);return;}
  const st=r.ar90,col=palettes[st.k];
  if(st.k==='altar'&&st.mode==='dungeon'&&!(st.shield>0)) {
   const zones=st.dualZones||(st.zone?[{...st.zone,charge:st.charge}]:[]);
   for(const z of zones)runes(c,z,(z.charge||0)/100,col);
  }
  if(st.extra?.kind==='sealTrial')runes(c,{...st.extra,r:48},st.extra.charge/2.25,col);
  livePulse(c,r,e);
  F.draw(c,r,render,f=>f.kind!=='dashEnd'&&f.boss==='rift-'+st.k);
 }
 // Native summon placement is final when the global spawn function returns.
 const nativeSpawn=spawnEnemy;
 spawnEnemy=function(r,type,opts) {
  const out=nativeSpawn.apply(this,arguments);
  if(out&&type===ROOM12_ADD&&scope(r))summon(r,out);
  return out;
 };
 const nativeErupt=room12Erupt;
 room12Erupt=function(r,e,s) {
  const index=s.index,out=nativeErupt.apply(this,arguments);
  if(scope(r)&&s.index>index){const p=s.bursts.at(-1);emit(r,'eruption',{type:'circle',x:p.x,y:p.y,radius:ROOM12_LIMIT.eruption});}
  return out;
 };
 const nativeAI=room12BossAI;
 room12BossAI=function(r,e,dt) {
  if(!scope(r))return nativeAI.apply(this,arguments);
  const st=r.ar90,s=r.room12,phase=s?.phase,kind=s?.kind,from={x:e.x,y:e.y};
  const extra=st.extra,used=extra?.used,pulse=st.pulse,before=pulse?.elapsed,exposed=st.gateExposedUntil||0;
  const out=nativeAI.apply(this,arguments);
  if(!s||!boss(r))return out;
  if(phase==='dash'&&(from.x!==e.x||from.y!==e.y)) {
   emit(r,'dash',{type:'line',x:from.x,y:from.y,x1:e.x,y1:e.y,width:ROOM12_LIMIT.dashWidth*2},.12,false);
   if(s.phase==='recover')emit(r,'dashEnd',{type:'circle',x:e.x,y:e.y,radius:45});
  }
  if(phase==='warn'&&kind==='sweep'&&s.phase==='recover')emit(r,'sweep',{type:'fan',x:e.x,y:e.y,radius:ROOM12_LIMIT.sweep,angle:s.angle,arc:ROOM12_SWEEP_HALF_ANGLE*2});
  if(extra?.kind==='pull'&&!used&&extra.used)emit(r,'pull',{type:'circle',x:extra.x,y:extra.y,radius:AR98_RIFT_NATIVE.pull.radius});
  const spec=AR98_RIFT_NATIVE.pulse;
  if(pulse&&before<spec.warn&&pulse.elapsed>=spec.warn&&pulse.elapsed<spec.warn+spec.travel) {
   const g=pulseGeometry(pulse);
   emit(r,pulse.push?'push':'shockwave',{type:'ring',x:pulse.x,y:pulse.y,inner:g.inner,radius:g.outer},spec.travel);
  }
  if(extra?.kind==='sealTrial'&&(st.gateExposedUntil||0)>exposed)
   emit(r,'sealSuccess',{type:'circle',x:extra.x,y:extra.y,radius:48,shieldX:e.x,shieldY:e.y});
  observeCharge(r);
  return out;
 };
 const nativeTick=tick;
 tick=function(r,dt=CONFIG.tick) {
  const old=r.ar90?.shield||0,out=nativeTick.apply(this,arguments);
  if(scope(r)&&old<=0&&r.ar90.shield>0){const e=boss(r);if(e)emit(r,'shieldBreak',{type:'circle',x:e.x,y:e.y,radius:65});}
  if(scope(r))observeCharge(r);
  // Also clean non-rendered runs immediately on exit/death, rather than requiring paint.
  F.state(r);
  return out;
 };
 return Object.freeze({scope,handles,handlers,hazardHandlers,impact,nest,summon,draw,render,pulseGeometry,plate,runes,arrow,palettes});
})();
