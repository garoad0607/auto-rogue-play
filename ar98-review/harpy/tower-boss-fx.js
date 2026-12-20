// Tower-only material recipes. Damage geometry and release timing come from hazards.
const AR98_TOWER_FX = (() => {
 const F=AR98_BOSS_FX, TAU=Math.PI*2;
 const palettes={
  R12:['#FFC486','#95603C','#FFF0CE','#5a4636','#8a7158'],
  R03:['#C486F9','#5b2a8f','#efd9ff','#7fd8ff','#ff9ee8'],
  R06:['#6FCBF9','#244F9D','#DAFAFF','#0b1633','#4286C7'],
  R09:['#ACDF84','#416C39','#E5FF98','#5a3f2a','#8a6a3f']
 };
 const handlers={
  ironTrack:'R12',ironSlam:'R12',ironBell:'R12',ironArc:'R12',
  eyeCross:'R03',eyeRing:'R03',eyeMirror:'R03',eyeMark:'R03',
  voidCleave:'R06',voidLane:'R06',voidRecall:'R06',voidGate:'R06',
  rootSpoke:'R09',rootBloom:'R09',rootWave:'R09',rootTrail:'R09'
 };
 // Default (non-review) tower entry: the boss uses stock hazards, not the review-only ar97Tower_* deck.
 // Only attacks whose stock shape matches a themed recipe are mapped (boss id + stock pattern -> existing recipe);
 // everything else keeps its current display. Visual only: hazards, timing and damage are untouched.
 const stockMap={R03:{bossCharge:'eyeMark'},R06:{voidPierce:'voidLane'}}; // bossMelee keeps its own slash art (no double draw)
 const stockMode=run=>run?.mode==='tower'&&!!run.towerPlan?.boss&&!run.ar90&&!AR97_TOWER_BOSS.info(run);
 const stockKind=(run,h)=>stockMode(run)?stockMap[run.towerPlan.templateId]?.[h.pattern]||null:null;
 const key=h=>(h.pattern||'').replace(/^ar97Tower_/,'').replace(/_\d+$/,'');
 function handles(run,h) { return !!AR97_TOWER_BOSS.info(run)?handlers[key(h)]===run.towerPlan.templateId:!!stockKind(run,h); }
 function impact(run,h) {
  if(!handles(run,h))return false;
  const tpl=run.towerPlan.templateId,kind=AR97_TOWER_BOSS.info(run)?key(h):stockKind(run,h);
  return F.emit(run,tpl,h,kind,palettes[tpl],kind==='ironSlam');
 }
 function ground(c,h,fn) { F.clipped(c,h,fn); }
 function ironTrack(c,f,age,motion) {
  const h=f.h, opened=F.phase(age/.08);
  ground(c,h,()=>{
   F.crack(c,h,opened,['#95603C','#FFC486','#2a1a12']);
   // Embedded metal facets along the two jagged lips.
   const frame=F.lineFrame(h);
   for(let i=0;i<14;i++) {
    const u=i/14;if(u>opened)continue;
    const side=i%2?1:-1,[x,y]=frame.point(u,side*h.width*.38);
    F.crystal(c,x,y,5,7,['#5a4636','#FFC486','#8a7158','#FFF0CE']);
   }
  });
  // Dust rises in successive segments; it is a solid three-tone pixel cluster.
  const frame=F.lineFrame(h);
  for(let i=0;i<10;i++) {
   const local=age-i/10*.08;if(local<0||local>.26)continue;
   const [x,y]=frame.point((i+.5)/10,(i%2?1:-1)*h.width*.36);
   const rise=Math.sin(F.phase(local/.26)*Math.PI);
   F.cloud(c,x,y-rise*17,4+rise*8,['#5a4636','#8a7158','#FFC486']);
  }
 }
 function ironSlam(c,f,age,motion) {
  const h=f.h;
  if(age<.06) {
   F.cloud(c,h.x,h.y-3,10,['#95603C','#FFC486','#FFF0CE']);
   F.rect(c,h.x-1,h.y-5,2,8,'#ffffff');
  }
  ground(c,h,()=>{
   if(age>=.08)F.crack(c,h,F.phase((age-.08)/.12),['#95603C','#FFC486','#2a1a12']);
   if(age>=.2)F.shockwave(c,h,F.phase((age-.2)/.20),['#5a4636','#8a7158','#FFC486']);
  });
 }
 function ironBell(c,f,age,motion) {
  const h=f.h;
  ground(c,h,()=>{
   if(h.type==='fan') {
    // Whole fan is traversed radially; front edge and trailing metal face stay separate.
    const radius=h.radius*(.22+.78*F.phase(age/.2));
    F.crescent(c,h,radius,h.radius*.34,h.angle-h.arc/2,h.arc,['#5a4636','#95603C','#FFC486']);
    F.crescent(c,h,radius,4,h.angle-h.arc/2,h.arc,['#95603C','#FFC486','#FFF0CE']);
   } else {
    const radius=h.inner+(h.radius-h.inner)*(.25+.75*F.phase(age/.18));
    const n=24,size=(h.radius-h.inner)*.25;
    for(let i=0;i<n;i++) {
     const a=i/n*TAU,x=h.x+Math.cos(a)*radius,y=h.y+Math.sin(a)*radius;
     F.cloud(c,x,y,size,['#5a4636','#95603C','#FFC486']);
     // Raised rivet with a one-pixel highlight.
     F.rect(c,x-3,y-3,6,6,'#95603C');F.rect(c,x-2,y-2,4,4,'#FFC486');
     F.rect(c,x-1,y-2,2,1,'#FFF0CE');
    }
   }
  });
 }
 function prism(c,x,y,size,split=0) {
  F.crystal(c,x+split,y,size*.55,size,['#5b2a8f','#C486F9','#ff9ee8','#efd9ff']);
  F.rect(c,x-size*.3+split,y-size*.65,1,Math.max(1,size*.4),'#7fd8ff');
 }
 function mirrorShards(c,h,age,col) {
  const frame=F.lineFrame(h);
   // Rectangular mirror shards with diagonal glints. No pre-release body is inferred.
   for(let i=0;i<3;i++) {
    const [mx,my]=frame.point(.02+i*.025,(i-1)*h.width*.27);
    const d=age>.1?(age-.1)*50:0;
    F.polygon(c,[[mx-6-d,my-16],[mx+5-d,my-13],[mx+6+d,my+6],[mx-5+d,my+3]],col[1]);
    F.polygon(c,[[mx-4-d,my-14],[mx+3-d,my-11],[mx+4+d,my+4],[mx-3+d,my+1]],col[0]);
    F.polygon(c,[[mx-4-d,my-8],[mx+3-d,my-12],[mx+3-d,my-10],[mx-4-d,my-6]],col[2]);
   }
 }
 function opticalBeam(c,f,age,motion) {
  const h=f.h,col=f.colors;
  if(age>=.2)return;
  ground(c,h,()=>F.beam(c,h,age,[col[1],col[0],col[2],col[3],col[4]]));
  // Impact muzzle is at the actual line origin. Cross beams also have an eye-center flare.
  const mid=f.kind==='eyeCross'?.5:0;
  const frame=F.lineFrame(h),[x,y]=frame.point(mid,0);
  if(age<.1) {
   prism(c,x,y+8,18*(1-motion*.5));
   F.rect(c,x-1,y-4,2,8,col[2]);
  }
  const mirror=f.kind==='eyeMirror';
  if(mirror&&/_1$/.test(h.pattern)) {
   mirrorShards(c,h,age,col);
  }
  if(f.kind==='eyeCross') {
   // Body crystals are anchored to the crossing, fragments separate radially over time.
   for(let i=0;i<6;i++) {
    const a=i*TAU/6,d=5+motion*24;
    prism(c,x+Math.cos(a)*d,y+Math.sin(a)*d,8-motion*3);
   }
  }
 }
 function eyeRing(c,f,age,motion) {
  const h=f.h,ring=h.type==='ring',n=ring?14:12;
  const radius=ring?(h.inner+h.radius)/2:h.radius*.65;
  ground(c,h,()=>{
   for(let i=0;i<n;i++) {
    const a=i/n*TAU,explode=F.phase((age-.13)/.15),r=radius+explode*14;
    const x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r;
    const grow=F.phase((age+.025)/.07),height=(14+i%3*3)*grow*(1-explode*.6);
    prism(c,x,y+height*.3,height,explode*(i%2?4:-4));
    if(age>=.055&&age<.15) {
     // Simultaneous short radial light blades inside the actual annulus.
     const beam={type:'line',x,y,x1:x+Math.cos(a)*(h.radius-radius),y1:y+Math.sin(a)*(h.radius-radius),width:7};
     F.beam(c,beam,age-.055,['#5b2a8f','#C486F9','#efd9ff','#7fd8ff','#ff9ee8']);
    }
   }
  });
 }
 function voidCleave(c,f,age,motion) {
  const h=f.h;
  if(age>.28)return;
  ground(c,h,()=>{
   // Layered internal crescents follow the same swing, never an unrelated circle.
   for(let i=2;i>=0;i--) {
    const radius=h.radius*(.65+.35*F.phase(age/.15))-i*15;
    const sweep=F.phase(age/.18),start=h.angle-h.arc/2+sweep*h.arc*.12-i*.08;
    F.crescent(c,h,radius,h.radius*(i?.10:.24),start,h.arc*(.65+.35*sweep),
     i?['#0b1633','#244F9D','#4286C7']:['#244F9D','#6FCBF9','#4286C7']);
    if(i===0)F.crescent(c,h,radius-3,2,start+.08,h.arc*.72,['#244F9D','#6FCBF9','#DAFAFF']);
   }
  });
 }
 function voidLane(c,f,age,motion) {
  const h=f.h,recall=f.kind==='voidRecall';
  const advance=F.phase(age/(recall?.19:.06));
  if(recall) {
   if(age>.24)return;
   // Same 179px / 24% crescent as the first beat; translate outside -> boss.
   // Its rear copies lag toward the outside, opposite the outgoing first beat.
   const frame=F.lineFrame(h),angle=Math.atan2(h.y1-h.y,h.x1-h.x),radius=179;
   for(let i=2;i>=0;i--) {
    const u=Math.max(0,advance-i*.13),[x,y]=frame.point(u,0);
    const center={x:x-Math.cos(angle)*radius,y:y-Math.sin(angle)*radius};
    F.crescent(c,center,radius,radius*(i?.12:.24),angle-Math.PI*.73/2,Math.PI*.73,
     i?['#0b1633','#244F9D','#4286C7']:['#244F9D','#6FCBF9','#4286C7']);
    if(!i)F.crescent(c,center,radius-3,2,angle-Math.PI*.73/2+.08,Math.PI*.73*.85,['#244F9D','#6FCBF9','#DAFAFF']);
   }
   return;
  }
  ground(c,h,()=>{
    F.crack(c,h,advance,['#244F9D','#6FCBF9','#0b1633']);
    // Sharp blue faces separate along the cut, with the dark opening dominant.
    const frame=F.lineFrame(h);
    for(let i=0;i<12;i++) {
     const u=(i+.5)/12;if(u>advance)continue;
     const side=i%2?1:-1,[x,y]=frame.point(u,side*h.width*.35);
     F.polygon(c,[[x-6,y+5],[x+8,y-8-motion*12],[x+3,y+6]],'#244F9D');
     F.polygon(c,[[x-4,y+3],[x+7,y-7-motion*12],[x+1,y+4]],'#6FCBF9');
    }
  });
 }
 function voidGate(c,f,age,motion) {
  ground(c,f.h,()=>{
   const radius=f.h.radius*F.phase((age+.03)/.12);
   for(let i=0;i<8;i++) {
    const a=i*TAU/8,x=f.h.x+Math.cos(a)*radius*.65,y=f.h.y+Math.sin(a)*radius*.65;
    F.crystal(c,x,y,10,30*(1-motion*.6),['#0b1633','#244F9D','#6FCBF9','#DAFAFF']);
   }
  });
 }
 // A root is a filled, knuckled column with brown bark and green ridged flesh.
 // Its foot remains on the damage plane; extrusion is intentionally not ground-clipped.
 function root(c,x,y,width,height,lean,decay) {
  const w=width/2,top=y-height,split=decay*width*.28;
  F.polygon(c,[[x-w,y],[x-w*.9-split,y-height*.35],[x-w*.62+lean,top+height*.27],
   [x+lean,top],[x+w*.66+lean+split,top+height*.3],[x+w,y-height*.25],[x+w,y]],'#5a3f2a');
  F.polygon(c,[[x-w+2,y-1],[x-w*.6-split,y-height*.36],[x+lean,top+3],
   [x+w*.55+lean+split,top+height*.32],[x+w-2,y-2]],'#416C39');
  F.polygon(c,[[x-w*.55,y-2],[x-w*.35-split,y-height*.38],[x+lean,top+5],
   [x+w*.3+lean,top+height*.4],[x+w*.4,y-2]],'#ACDF84');
  F.polygon(c,[[x-w*.2,y-height*.28],[x-w*.1,y-height*.5],[x+lean,top+6],
   [x+lean+2,top+height*.28],[x+2,y-height*.4]],'#E5FF98');
  for(let j=1;j<=2;j++) {
   const yy=y-height*j/3;
   F.rect(c,x-w*.7,yy,width*.68,3,'#8a6a3f');
   F.rect(c,x-w*.5,yy,Math.max(2,width*.3),1,'#E5FF98');
   const side=j%2?1:-1;
   F.polygon(c,[[x+side*w*.5,yy],[x+side*w*1.15,yy-8],[x+side*w*.9,yy+4]],'#416C39');
  }
 }
 function rootLine(c,f,age,motion) {
  const h=f.h,wave=f.kind==='rootWave',frame=F.lineFrame(h);
  // Segments overlap across the full warning width; wall columns are denser.
  const spacing=wave?17:Math.max(17,h.width*.65);
  const n=Math.min(52,Math.ceil(frame.length/spacing));
  for(let i=0;i<n;i++) {
   const u=(i+.5)/n,delay=wave?0:u*.08,local=age-delay;
   if(local<0)continue;
   const rise=F.phase((local+.018)/.07),decay=F.phase((local-(wave?.16:.32))/(wave?.17:.16));
   const height=(wave?40:30)*(1+(i%3)*.13)*rise*(1-decay);
   if(height<1)continue;
   const [x,y]=frame.point(u,0);
   // Ground footprint supplies the width even for a vertical or diagonal root.
   ground(c,h,()=>{
    F.ribbon(c,h,Math.max(0,u-1/n),Math.min(1,u+1/n),h.width/2,'#5a3f2a',true);
    F.ribbon(c,h,Math.max(0,u-1/n),Math.min(1,u+1/n),h.width*.36,'#416C39',true);
    F.ribbon(c,h,Math.max(0,u-1/n),Math.min(1,u+1/n),h.width*.18,'#ACDF84',true);
   });
   root(c,x+(i%2?1:-1)*decay*6,y,h.width,height,(i%3-1)*7,decay);
  }
 }
 function rootBloom(c,f,age,motion) {
  const h=f.h,ring=h.type==='ring',n=ring?10:8,r=ring?(h.inner+h.radius)/2:h.radius*.58;
  ground(c,h,()=>{
   for(let i=0;i<n;i++) {
    const a=i/n*TAU,x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r;
    const swell=F.phase((age+.03)/.12),burst=F.phase((age-.14)/.16);
    const size=(ring?(h.radius-h.inner)*.32:19)*swell;
    if(burst===0) {
     F.cloud(c,x,y-size*.25,size,['#416C39','#ACDF84','#E5FF98']);
     F.rect(c,x-2,y-size*.7,2,2,'#FFF0CE');
     F.polygon(c,[[x-size,y+size*.5],[x,y+size*.2],[x+size,y+size*.5],[x,y+size*.7]],'#5a3f2a');
    } else {
     // The sack splits into four solid lobes, no lingering poison fog.
     for(let j=0;j<4;j++) {
      const b=j*TAU/4,travel=burst*size*.9;
      F.cloud(c,x+Math.cos(b)*travel,y+Math.sin(b)*travel-burst*8,
       Math.max(2,size*.38*(1-burst*.7)),['#416C39','#ACDF84','#E5FF98']);
     }
    }
   }
  });
 }
 function render(c,f,age,motion) {
  if(f.boss==='R12') {
   if(f.kind==='ironTrack')ironTrack(c,f,age,motion);
   else if(f.kind==='ironSlam')ironSlam(c,f,age,motion);
   else ironBell(c,f,age,motion);
  } else if(f.boss==='R03') {
   if(f.h.type==='line')opticalBeam(c,f,age,motion);else eyeRing(c,f,age,motion);
  } else if(f.boss==='R06') {
   if(f.h.type==='fan')voidCleave(c,f,age,motion);
   else if(f.h.type==='line')voidLane(c,f,age,motion);
   else voidGate(c,f,age,motion);
  } else if(f.h.type==='line')rootLine(c,f,age,motion);
  else rootBloom(c,f,age,motion);
 }
 function draw(c,run) {
  if(!AR97_TOWER_BOSS.info(run)&&!stockMode(run))return;
  const charged=new Set();
  for(const h of run.hazards) {
   if(!handles(run,h)||h.t<=0||h.t>h.warn*.3)continue;
   // The second mirror exists only when its actual warning hazard exists.
   if(/^ar97Tower_eyeMirror_1$/.test(h.pattern)&&run.enemies.some(e=>e.id===h.owner&&!e.dead&&e.hp>0))
    mirrorShards(c,h,0,palettes.R03);
   if(charged.has(h.owner))continue;
   const e=run.enemies.find(e=>e.id===h.owner&&!e.dead&&e.hp>0);
   if(e){F.condense(c,run,e,run.towerPlan.templateId,1-h.t/(h.warn*.3),palettes[run.towerPlan.templateId]);charged.add(e.id);}
  }
  F.draw(c,run,render,f=>f.boss.startsWith('R'));
 }
 const stockThemed=(run,pattern)=>!!stockKind(run,{pattern});
 return Object.freeze({handlers,key,handles,impact,draw,render,stockThemed});
})();
