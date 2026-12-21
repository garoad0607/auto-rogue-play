// AR-97 campaign boss polish: presentation only. No damage, hitbox, timing, rage rule, reward or save change.
// ?campaignPolish=previous restores the previous visuals for comparison.
const AR97_CAMPAIGN_POLISH=(()=>{
 const previous=new URLSearchParams(location.search).get('campaignPolish')==='previous';
 if(previous)return Object.freeze({previous});
 const campaign=run=>run?.mode==='campaign'&&!run.ar90;
 const mainBoss=(run,e)=>!!e&&campaign(run)&&G37_ROOMS[run.room]===e.type;

 // ---- 6. campaign only: drop the dark smoke aura that follows chapter-3 mobs and bosses ----
 const baseChapter3Aura=drawChapter3Aura;
 drawChapter3Aura=function(ctx,run){if(campaign(run))return;return baseChapter3Aura.apply(this,arguments);};

 // ---- 4. campaign chapter boss rage: red rim that follows the drawn silhouette ----
 // Rage state is read from the existing rules only (s37Rage, and the chapter-12 warden's room12.rageAt).
 function raging(run,e){
  // The renderer hands over a copied pose, so judge by the live unit with the same id: a dead boss never carries the rim.
  if(!e||run.scene!=='COMBAT')return false;
  const live=run.enemies.find(x=>x.id===e.id&&x.type===e.type);
  if(!live||live.dead||!(live.hp>0)||e.dead||!(e.hp>0))return false;
  if(run.mode==='tower')return !!live.ar97TowerPattern?.rage;   // tower: the pattern state that already doubles as the rage rule
  if(run.ar90)return AR97_BOSS_RAGE.applies(run,live)&&AR97_BOSS_RAGE.age(run,live)>=0; // rift: the shared rage state (HP <= 30%)
  if(!mainBoss(run,e))return false;
  if(live.type===ROOM12_BOSS&&run.room12?.rageAt!=null)return true;
  return !!s37Rage(run,live);
 }
 // The art is drawn once into a scratch canvas; a red copy of that exact silhouette is stamped 1-2 px around it,
 // then the art goes on top, so colours and warnings drawn later stay untouched (no CSS filters: they cost ~45 fps on mobile).
 let art=null,ax=null,tint=null,tx=null;
 function rimDraw(baseDraw,self,args,bodyOnly){
  const [ctx,e,size,run]=args,originY=args[4]??108/128,m=ctx.getTransform(),cw=ctx.canvas.width,ch=ctx.canvas.height;
  if(!art){art=document.createElement('canvas');ax=art.getContext('2d');tint=document.createElement('canvas');tx=tint.getContext('2d');}
  if(art.width!==cw||art.height!==ch){art.width=cw;art.height=ch;}
  const oy=originY*size,box=[[-size*1.5,oy-size*3],[size*2.5,oy-size*3],[-size*1.5,oy+size],[size*2.5,oy+size]].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f]);
  const x0=Math.max(0,Math.floor(Math.min(...box.map(q=>q[0])))),y0=Math.max(0,Math.floor(Math.min(...box.map(q=>q[1]))));
  const x1=Math.min(cw,Math.ceil(Math.max(...box.map(q=>q[0])))),y1=Math.min(ch,Math.ceil(Math.max(...box.map(q=>q[1])))),bw=x1-x0,bh=y1-y0;
  if(bw<=0||bh<=0)return baseDraw.apply(self,args);
  ax.setTransform(1,0,0,1,0,0);ax.clearRect(x0,y0,bw,bh);ax.save();ax.beginPath();ax.rect(x0,y0,bw,bh);ax.clip();
  ax.setTransform(m);ax.imageSmoothingEnabled=false;ax.filter=ctx.filter||'none';ax.globalAlpha=ctx.globalAlpha; // keep hit flashes / fades in the art
  let ok;try{ok=baseDraw.apply(self,[ax,...args.slice(1)]);}finally{ax.restore();}
  if(bodyOnly)ok=true;
  if(!ok)return ok;
  if(tint.width<bw||tint.height<bh){tint.width=Math.max(tint.width,bw);tint.height=Math.max(tint.height,bh);}
  tx.setTransform(1,0,0,1,0,0);tx.globalCompositeOperation='source-over';tx.clearRect(0,0,bw,bh);tx.drawImage(art,x0,y0,bw,bh,0,0,bw,bh);
  tx.globalCompositeOperation='source-in';tx.fillStyle='#ff2d2d';tx.fillRect(0,0,bw,bh);tx.globalCompositeOperation='source-over';
  const k=Math.max(2,Math.round(1.5*Math.hypot(m.a,m.b))),low=run.settings?.lowFx;
  const pulse=low?.85:.7+.3*(.5+.5*Math.sin(run.playtime*6.5));
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.filter='none';ctx.imageSmoothingEnabled=false;
  if(!low){ctx.globalAlpha=pulse*.35;for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2],[1.4,1.4],[-1.4,1.4],[1.4,-1.4],[-1.4,-1.4]])ctx.drawImage(tint,0,0,bw,bh,x0+dx*k,y0+dy*k,bw,bh);}
  ctx.globalAlpha=pulse;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])ctx.drawImage(tint,0,0,bw,bh,x0+dx*k,y0+dy*k,bw,bh);
  ctx.restore();
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.filter='none';ctx.globalAlpha=1;ctx.imageSmoothingEnabled=false;ctx.drawImage(art,x0,y0,bw,bh,x0,y0,bw,bh);ctx.restore();
  return ok;
 }
 if(typeof AR97_CAMPAIGN_ART!=='undefined'){
  const baseDraw=AR97_CAMPAIGN_ART.draw;
  AR97_CAMPAIGN_ART.draw=function(ctx,e,size,run){
   // live arena only: the death snapshot (taken just before the killing blow) renders into its own detached canvas
   if(ctx?.canvas!==appEls.canvas||!raging(run,e))return baseDraw.apply(this,arguments);
   return rimDraw(baseDraw,this,[...arguments]);
  };
 }
 // Tower bosses: same rim around the drawn tower art while the tower boss pattern is raging.
 if(typeof AR97_TOWER_REVIEW!=='undefined'){
  const baseTower=AR97_TOWER_REVIEW.draw;
  AR97_TOWER_REVIEW.draw=function(ctx,e,size,run){
   if(ctx?.canvas!==appEls.canvas||run?.mode!=='tower'||!raging(run,e))return baseTower.apply(this,arguments);
   return rimDraw(baseTower,this,[...arguments]);
  };
 }
 // The chapter-12 warden used the round crystal aura; in the campaign the rim replaces it.
 let suppressRound=false;
 const baseBody=drawRoom12UnitBody,baseRound=drawRoom12RageAura;
 drawRoom12UnitBody=function(ctx,e,size,run){
  const was=suppressRound;suppressRound=mainBoss(run,e);
  try{
   // Rift bosses (hall / nest / altar / gate) are drawn by this body routine; their shared glow is drawn outside it,
   // so the stamped silhouette is the boss art itself.
   if(riftRim)return rimDraw(baseBody,this,[...arguments],true);
   return baseBody.apply(this,arguments);
  }finally{suppressRound=was;}
 };
 // Rift bosses: the rim replaces the original rage visuals (the helix/wing aura and the shared glow, front and back).
 // Those are drawn by frozen helpers that read the shared rage clock, so for the duration of this synchronous draw call
 // the clock is hidden from them and restored right after; simulation never runs inside a draw.
 let riftRim=false;
 const baseUnit=drawRoom12Unit;
 drawRoom12Unit=function(ctx,e,size,run){
  const s=run?.room12;
  if(!(run?.ar90&&e?.type===ROOM12_BOSS&&s&&Number.isFinite(s.ar97RageAt)&&AR97_BOSS_RAGE.applies(run,e)))return baseUnit.apply(this,arguments);
  const was=riftRim,clock=s.ar97RageAt;
  riftRim=ctx?.canvas===appEls.canvas&&raging(run,e);
  s.ar97RageAt=undefined;
  try{return baseUnit.apply(this,arguments);}finally{s.ar97RageAt=clock;riftRim=was;}
 };
 drawRoom12RageAura=function(){if(suppressRound)return;return baseRound.apply(this,arguments);};

 // ---- shared helpers (world space) ----
 const TAU=Math.PI*2;
 const hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v);};
 const wall=()=>performance.now()/1000;
 const flares=[];   // {kind,...geometry,at(wall)}
 const baseTick=tick;
 tick=function(run){
  const before=campaign(run)&&run.room===5?run.hazards.filter(h=>h.pattern==='voidRing'&&h.t>0):null;
  const out=baseTick.apply(this,arguments);
  if(before)for(const h of before)if(!(h.t>0))flares.push({kind:'ring',run,x:h.x,y:h.y,radius:h.radius,inner:h.inner,at:wall()});
  for(let i=flares.length-1;i>=0;i--)if(wall()-flares[i].at>.5||flares[i].run!==run)flares.splice(i,1);
  return out;
 };

 // ---- 2. chapter 6 boss donut: ash-and-ember band on the floor inside the hit annulus only ----
 function annulus(c,h){c.beginPath();c.arc(h.x,h.y,h.radius,0,TAU);c.moveTo(h.x+h.inner,h.y);c.arc(h.x,h.y,h.inner,0,TAU,true);}
 function emberBand(c,run,h,k,flash){
  // k: warning progress 0..1, flash: 0..1 burst brightness at the strike.
  const low=run.settings?.lowFx,seed=Math.round(h.x*7+h.y*13+h.radius);
  c.save();annulus(c,h);c.clip('evenodd');
  c.fillStyle=`rgba(34,9,7,${(flash?.45*flash:.42+.25*k).toFixed(2)})`;c.fillRect(h.x-h.radius,h.y-h.radius,h.radius*2,h.radius*2);
  const n=low?60:130,span=h.radius-h.inner;
  for(let i=0;i<n;i++){
   const a=hash(seed,i)*TAU,r=h.inner+span*(.06+.88*hash(i,seed+3)),x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r;
   const lit=hash(seed+i,9)<.35+.55*k,flick=low?1:.65+.35*Math.sin(run.playtime*9+i*1.7);
   const sz=hash(i,seed)<.3?3:2;
   if(i%3===0){c.fillStyle='rgba(70,24,18,.85)';c.fillRect(x-3,y-1,6,3);} // ash flake
   if(!lit&&!flash)continue;
   c.globalAlpha=Math.min(1,(flash?1:(.45+.5*k))*flick);
   c.fillStyle=flash>.5?'#fff1b8':hash(i,7)<.5?'#ff7938':'#ffb04a';c.fillRect(x-sz/2,y-sz/2,sz+flash*2,sz+flash*2);
   c.globalAlpha=1;
  }
  if(flash){c.globalAlpha=flash*.28;c.fillStyle='#ff8a3a';c.fillRect(h.x-h.radius,h.y-h.radius,h.radius*2,h.radius*2);c.globalAlpha=1;}
  c.restore();
  // both boundaries stay readable: dark under-stroke + ember line on the exact inner/outer radius
  if(flash)boundaries(c,h,k,flash); // warning-phase boundaries are drawn once in the top cue layer (c6Edges)
 }
 function boundaries(c,h,k,flash){
  for(const r of [h.inner,h.radius]){
   c.save();c.beginPath();c.arc(h.x,h.y,r,0,TAU);c.lineWidth=4;c.strokeStyle='rgba(20,6,6,.8)';c.stroke();
   c.lineWidth=2;c.strokeStyle=flash?'#ffe9a8':`rgba(255,122,56,${(.55+.45*k).toFixed(2)})`;c.stroke();c.restore();
  }
 }

 // ---- 3. chapter 9 boss: woven poison lanes (attack A) and a pooled puddle that spouts (link B) ----
 const C9=run=>campaign(run)&&run.room===8;
 function laneFrame(c,line,fn){
  const dx=line.x2-line.x1,dy=line.y2-line.y1,len=Math.hypot(dx,dy);if(len<1)return;
  c.save();c.translate(line.x1,line.y1);c.rotate(Math.atan2(dy,dx));fn(len,line.width);c.restore();
 }
 function capsule(c,len,w){c.beginPath();c.moveTo(0,-w/2);c.lineTo(len,-w/2);c.arc(len,0,w/2,-Math.PI/2,Math.PI/2);c.lineTo(0,w/2);c.arc(0,0,w/2,Math.PI/2,Math.PI*1.5);c.closePath();}
 function strands(c,len,w,reach,t,bright,low){
  // two threads woven around the lane centre, plus a third crossing thread at full strength
  const step=low?10:6;
  for(const [ph,col] of [[0,bright?'#e6ff9a':'#a8f25a'],[Math.PI,bright?'#d2ff7a':'#7fd94a']]){
   c.beginPath();
   for(let x=0;x<=len*reach;x+=step){const y=Math.sin(x/16+ph+t*5)*w*.28;x?c.lineTo(x,y):c.moveTo(x,y);}
   c.lineWidth=bright?4:3;c.strokeStyle='#183a10';c.stroke();c.lineWidth=bright?2.2:1.6;c.strokeStyle=col;c.stroke();
  }
 }
 function weaveLane(c,run,line,cast){
  const low=run.settings?.lowFx,t=run.playtime,warn=ROOM09_RULES.warn,el=cast.elapsed;
  laneFrame(c,line,(len,w)=>{
   const r=w/2+15; // same capsule as the existing red warning (segment distance <= width/2 + hero radius)
   c.save();capsule(c,len,2*r);c.clip(); // never past the lane: the gaps between lanes stay clear
   if(el<warn){
    const k=el/warn,reach=Math.min(1,.15+k);
    c.fillStyle=`rgba(58,120,34,${(.18+.22*k).toFixed(2)})`;c.fillRect(-r,-r,len*reach+r,2*r);
    strands(c,len,w,reach,t,false,low);
   }else{
    // slot-by-slot release follows the existing 5-slot timing; each released slot carries the poison bed
    for(let slot=0;slot<5;slot++){
     const age=el-(warn+(slot+ROOM09_RULES.hitFrame)*ROOM09_RULES.frameDelta); // same instant as the slot's hitif(age<0)continue;
     const fade=1-Math.min(1,Math.max(0,(age-.3)/.25)),x0=len*slot/5,x1=len*(slot+1)/5;
     c.globalAlpha=fade;
     c.fillStyle='rgba(84,170,46,.55)';c.fillRect(slot?x0:-r,-r,x1-x0+(slot?0:r)+(slot===4?r:0),2*r);
     for(let i=0;i<(low?3:6);i++){const bx=x0+(x1-x0)*hash(slot,i),by=(hash(i,slot+5)-.5)*w*.7,br=2+3*hash(i+slot,2)*(1+Math.sin(t*8+i));c.fillStyle='#d8ff8a';c.beginPath();c.arc(bx,by,br,0,TAU);c.fill();}
     c.globalAlpha=1;
    }
    strands(c,len,w,1,t,true,low);
   }
   c.restore();
   capsule(c,len,2*r);c.lineWidth=1.5;c.strokeStyle=el<warn?'rgba(160,240,110,.55)':'rgba(220,255,150,.85)';c.stroke();
  });
 }
 // Link B (the separate floor attack): a low poison puddle on exactly the hit capsule. During the warning its surface
 // bubbles and ripples, then swells once; at the strike low, wide poison blobs burst up, shed drops of mixed sizes from
 // their rims and slump back; the drops fall into the puddle as small ripples. Floor layer, so units stay in front.
 const B_TAIL=.3; // after the 0.35 s hit window the last ripples fade (visual only, no damage)
 // the hero stands near the puddle centre at cast time: bursts sit off-centre; all stay lower than the character
 const bez=(a,b,c,t)=>(1-t)*(1-t)*a+2*(1-t)*t*b+t*t*c;
 const BLOBS=[{u:.15,h:25,r:19},{u:.37,h:32,r:23},{u:.82,h:22,r:17}];
 function bubbles(c,len,w,t,k,low){
  const n=low?7:14;
  for(let i=0;i<n;i++){
   if(hash(i,15)>.3+.7*k)continue; // more bubbles as the warning fills
   const x=len*(.05+.9*hash(i,11)),y=(hash(i,12)-.5)*w*.55,per=.55+.45*hash(i,13),ph=((t+hash(i,14)*5)/per)%1;
   if(ph<.75){const r=1+2.6*ph/.75;c.fillStyle='#1a4a14';c.strokeStyle='#0b240a';c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke();
    if(r>1.8){c.fillStyle='#c9ff72';c.fillRect(x-r*.5,y-r*.6,1.2,1.2);}}
   else{const q=(ph-.75)/.25;c.strokeStyle=`rgba(190,250,120,${(.7*(1-q)).toFixed(2)})`;c.lineWidth=1;c.beginPath();c.ellipse(x,y,3+6*q,(3+6*q)*.45,0,0,TAU);c.stroke();}
  }
  for(let i=0;i<(low?2:4);i++){const per=1.3+.4*hash(i,21),ph=((t+hash(i,22)*3)/per)%1,x=len*(.12+.76*hash(i,23)),y=(hash(i,24)-.5)*w*.4,r=4+12*ph;
   c.strokeStyle=`rgba(150,225,95,${(.35*(1-ph)*k).toFixed(2)})`;c.lineWidth=1;c.beginPath();c.ellipse(x,y,r,r*.4,0,0,TAU);c.stroke();}
 }
 // dome outline with a lumpy rim; k (0..1) is the height scale, seed keeps each blob's own wobble
 function dome(c,x,y,rx,hh,seed,t){
  c.beginPath();c.moveTo(x-rx,y);
  for(let i=1;i<16;i++){const a=Math.PI*i/16,n=1+.1*Math.sin(a*5+seed*3+t*22)+.06*Math.sin(a*9+seed);c.lineTo(x-Math.cos(a)*rx*n,y-Math.sin(a)*hh*n);}
  c.lineTo(x+rx,y);c.ellipse(x,y,rx,Math.min(rx*.3,hh*.5+2),0,0,Math.PI);c.closePath();
 }
 function blobAt(b,len,w,hs){
  // -0.22..0: the surface swells once; 0..0.1 bursts up low and wide; 0.1..0.3 slumps back flat
  const x=len*b.u,y=(b.u-.5)*w*.12;
  if(hs<0){const q=1-Math.min(1,-hs/.22);return {x,y,rx:b.r*(.7+.2*q),hh:2+5*q*q,swell:true};}
  const up=1-Math.pow(1-Math.min(1,hs/.1),2),down=Math.min(1,Math.max(0,(hs-.1)/.2));
  return {x,y,rx:b.r*(1+.35*up+.25*down),hh:b.h*up*(1-down),swell:false};
 }
 function blob(c,g,seed,t){
  if(g.hh<1)return;
  dome(c,g.x,g.y,g.rx,g.hh,seed,t);c.fillStyle='#1d5016';c.fill();c.strokeStyle='#0b2609';c.lineWidth=1.6;c.stroke();
  // thick liquid: a darker core low in the body, lime only as a thin lit rim and two specks
  dome(c,g.x+g.rx*.12,g.y,g.rx*.62,g.hh*.62,seed+1,t);c.fillStyle='#123a0f';c.fill();
  c.beginPath();c.ellipse(g.x,g.y,g.rx*.92,g.hh*.92,0,Math.PI*1.12,Math.PI*1.58);c.strokeStyle='#c9ff72';c.lineWidth=1.5;c.stroke();
  if(!g.swell){c.fillStyle='#e6ffb0';c.fillRect(g.x-g.rx*.35,g.y-g.hh*.72,2,2);c.fillRect(g.x-g.rx*.12,g.y-g.hh*.86,1.5,1.5);}
 }
 function drops(c,len,w,hs,blobs,low,clipPuddle){
  // drops of different sizes tear off the rim while the blob is still rising, arc out and fall back into the puddle
  for(const [bi,b] of blobs.entries()){
   for(let k=0;k<(low?3:6);k++){
    const t0=.015+.015*k+.02*hash(bi,k),fl=.2+.1*hash(k,bi+4),s=(hs-t0)/fl;if(s<0)continue;
    const g=blobAt(b,len,w,t0),side=k%2?1:-1,ang=(.18+.5*hash(bi*5+k,9))*Math.PI;
    const ox=g.x+side*Math.cos(ang)*g.rx,oy=g.y-Math.sin(ang)*g.hh;
    const lx=Math.max(w*.3,Math.min(len-w*.3,ox+side*(12+26*hash(k,bi+11)))),ly=(hash(k*3+bi,17)-.5)*w*.55;
    const r=1.4+3.2*hash(bi+k*7,19);
    if(s<1){const cx=(ox+lx)/2,cy=Math.min(oy,ly)-12-14*hash(k,bi+21),x=bez(ox,cx,lx,s),y=bez(oy,cy,ly,s);
     c.fillStyle='#2c7020';c.strokeStyle='#0b2609';c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke();
     c.fillStyle='#c9ff72';c.fillRect(x-r*.5,y-r*.6,Math.max(1,r*.5),Math.max(1,r*.5));}
    else{const q=(hs-t0-fl)/.2;if(q>=1)continue;
     c.save();clipPuddle();c.strokeStyle=`rgba(200,255,130,${(.8*(1-q)).toFixed(2)})`;c.lineWidth=1.1;c.beginPath();c.ellipse(lx,ly,1.5+r+6*q,(1.5+r+6*q)*.4,0,0,TAU);c.stroke();c.restore();}
   }
  }
 }
 function linkPool(c,run,line,el,fade){
  const low=run.settings?.lowFx,t=run.playtime,warn=ROOM09_RULES.attackBWarn,act=ROOM09_RULES.attackBActive,hs=el-warn;
  const blobs=low?[BLOBS[0],BLOBS[2]]:BLOBS;
  laneFrame(c,line,(len,w)=>{
   // the puddle is the full hit footprint from the first frame (capsule = segment distance <= width/2)
   const k=Math.min(1,el/warn),hit=hs>=0?Math.min(1,hs/act):0;
   c.save();c.globalAlpha=fade;capsule(c,len,w);c.clip();
   c.fillStyle=`rgba(34,78,22,${(.35+.2*k+.2*hit).toFixed(2)})`;c.fillRect(-w,-w,len+2*w,2*w);
   bubbles(c,len,w,t,hs>=0?.5:k,low);
   c.restore();
   c.save();c.globalAlpha=fade;capsule(c,len,w);c.lineWidth=hit?2.5:1.6;c.strokeStyle=hit&&hs<act?'#e9ffb0':'rgba(150,235,100,.8)';c.stroke();c.restore();
   if(hs<-.22)return;
   for(const [n,b] of blobs.entries())blob(c,blobAt(b,len,w,hs),n,t);
   if(hs>=0)drops(c,len,w,hs,blobs,low,()=>{capsule(c,len,w);c.clip();});
  });
 }
 let tailB=null;
 function linkB(ctx,run,c){
  const warn=ROOM09_RULES.attackBWarn,act=ROOM09_RULES.attackBActive;
  if(c?.type==='B'){
   if(c.elapsed>=warn)tailB={run,line:c.lines[0],el:c.elapsed,pt:run.playtime};
   linkPool(ctx,run,c.lines[0],c.elapsed,1);return;
  }
  if(!tailB)return;
  const el=tailB.el+(run.playtime-tailB.pt),over=el-(warn+act);
  if(tailB.run!==run||over>=B_TAIL||!room09Boss(run)){tailB=null;return;}
  linkPool(ctx,run,tailB.line,el,1-Math.max(0,over)/B_TAIL);
 }
 if(typeof ROOM09_VISUAL!=='undefined'){
  const baseGround=ROOM09_VISUAL.drawGround,baseWeaves=ROOM09_VISUAL.drawWeaves;
  ROOM09_VISUAL.drawGround=function(ctx,run){
   const out=baseGround.apply(this,arguments);
   const c=run.room09State?.cast;
   if(!C9(run))return out;
   if(c?.type==='A')for(const line of c.lines)weaveLane(ctx,run,line,c);
   linkB(ctx,run,c);
   return out;
  };
  // front layer: the attack-A bloom sheet is replaced in the campaign by the woven lanes (link B is all on the floor)
  ROOM09_VISUAL.drawWeaves=function(ctx,run){if(!C9(run))return baseWeaves.apply(this,arguments);};
 }

 const c6Edges=(ctx,run)=>{if(previous||!campaign(run)||run.room!==5)return;for(const h of run.hazards)if(h.pattern==='voidRing'&&h.t>0&&h.inner>0)boundaries(ctx,h,1-h.t/(h.warn||1),0);};
 const c6Band=(run,h)=>!previous&&campaign(run)&&run.room===5&&h?.pattern==='voidRing'&&h.inner>0;
 // Strike: the ember flash is the only effect. The stock abyss vfx and the campaign fire-pillar ring added by the same strike are dropped (damage code untouched).
 const baseHazards=updateHazards;
 updateHazards=function(run,dt){
  if(previous||!campaign(run)||run.room!==5||!run.hazards.some(h=>h.pattern==='voidRing'&&h.t<=dt))return baseHazards.apply(this,arguments);
  const effects=new Set(run.effects),events=new Set(AR98_BOSS_FX.state(run).events);
  const out=baseHazards.apply(this,arguments);
  run.effects=run.effects.filter(f=>effects.has(f)||f.name!=='boss_abyss_aoe');
  const st=AR98_BOSS_FX.state(run);st.events=st.events.filter(f=>events.has(f)||f.h?.pattern!=='voidRing');
  return out;
 };
 // floor layer for the chapter-6 band (warning) and its strike flare
 const baseFloor=drawCommonRewardFx;
 drawCommonRewardFx=function(ctx,run){
  const out=baseFloor.apply(this,arguments);
  if(campaign(run)&&run.room===5){
   for(const h of run.hazards)if(h.pattern==='voidRing'&&h.t>0&&h.inner>0)emberBand(ctx,run,h,1-h.t/(h.warn||1),0);
   for(const f of flares)if(f.run===run&&f.kind==='ring'){const a=wall()-f.at;if(a<.42)emberBand(ctx,run,f,1,1-a/.42);}
  }
  return out;
 };

 return Object.freeze({previous,raging,c9:true,c6Band,c6Edges});
})();
