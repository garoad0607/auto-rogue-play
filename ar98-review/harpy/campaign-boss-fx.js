// Campaign-only compositions. Actual release, movement, root and spawn observers below.
const AR98_CAMPAIGN_FX = (() => {
 const F=AR98_BOSS_FX, TAU=Math.PI*2;
 const rooms={2:'C3',14:'C15',17:'C18',5:'C6',8:'C9',11:'C12'};
 const palettes={
  C3:['#F5D098','#A67D52','#FFF3D2','#59402D'],
  C15:['#F3CD74','#BD7B29','#FFF8CD','#65421D'],
  C18:['#D34668','#461834','#FFD1DB','#180E21'],
  C6:['#FF7938','#A52D20','#FFE596','#492019'],
  C9:['#DBA447','#886338','#FFF0A5','#4D3926'],
  C12:['#AD76F4','#60359B','#EDD7FF','#301D50']
 };
 const handlers={
  C3:['bossCharge','bossVolley','bossAOE','summon','dashEnd'],
  C15:['bossCharge','bossVolley','bossAOE','summon','dashEnd'],
  C18:['voidPierce','voidVolley','voidRing','voidContact','summon'],
  C6:['voidPierce','voidVolley','voidRing','voidContact','summon'],
  C9:['room09WeaveA','room09LinkB','rootStart','rootRelease','summon'],
  C12:['sweep','dash','dashEnd','eruption','summon']
 };
 const shots=new WeakMap();
 const scope=r=>r?.mode==='campaign'&&!r.ar90&&!!rooms[r.room];
 const boss=r=>scope(r)?r.enemies.find(e=>e.type===G37_ROOMS[r.room]&&!e.dead&&e.hp>0):null;
 const handles=(r,h)=>scope(r)&&handlers[rooms[r.room]].includes(h.pattern);
 function emit(r,e,pattern,geometry,life,decorFraction=1) {
  if(!scope(r)||!e||e.dead||e.hp<=0)return false;
  const id=rooms[r.room];
  const ok=F.emit(r,id,{...geometry,pattern,owner:e.id},pattern,palettes[id]);
  if(ok) {
   const event=F.state(r).events.at(-1);
   if(life)event.life=life;
   // Trail + end are one attack budget; live dash segments carry no flying debris.
   if(decorFraction<1)event.bits=event.bits.slice(0,Math.floor((r.settings?.lowFx?5:16)*decorFraction));
  }
  return ok;
 }
 function impact(r,h,from) {
  if(!handles(r,h))return false;
  const e=r.enemies.find(e=>e.id===(h.owner??h.unitId));
  if(h.pattern.endsWith('Volley')) {
   // Only the muzzle releases. The warning fan is not a damage body.
   emit(r,e,h.pattern,{type:'circle',x:h.x,y:h.y,radius:20},.2);
  } else if(h.pattern==='bossCharge') {
   // Collision can prevent the relocation. Paint only actual travel, not the aimed endpoint.
   if(from&&e&&(from.x!==e.x||from.y!==e.y)) {
    const angle=Math.atan2(e.y-from.y,e.x-from.x);
    emit(r,e,'bossCharge',{...h,x:from.x,y:from.y,x1:e.x,y1:e.y,angle},.3,.5);
    emit(r,e,'dashEnd',{type:'fan',x:e.x,y:e.y,angle,arc:Math.PI*.9,radius:48},.3,.5);
   }
  } else emit(r,e,h.pattern,h);
  return true;
 }
 function tagProjectile(r,p,h) {
  if(!handles(r,h)||!boss(r))return;
  shots.set(p,{room:r.room,boss:rooms[r.room],at:r.playtime});
 }
 function projectile(c,r,p) {
  const meta=shots.get(p);
  if(!scope(r)||!meta||meta.room!==r.room)return false;
  const col=palettes[meta.boss],angle=Math.atan2(p.vy,p.vx),age=r.playtime-meta.at;
  const x=Math.round(p.x),y=Math.round(p.y),size=p.radius||8;
  c.save();c.imageSmoothingEnabled=false;
  if(meta.boss==='C3') {
   // R16: bone shard sized to the real hit radius (was a 9 screen-pixel splinter, unreadable in play).
   const half=size*1.25,shaft=size*.26,end=size*.55,edge=size*.16;
   for(let i=2;i>=1;i--){const tx=x-Math.cos(angle)*size*1.5*i,ty=y-Math.sin(angle)*size*1.5*i;c.save();c.globalAlpha*=.22*(3-i);F.rect(c,Math.round(tx)-2,Math.round(ty)-1,4,3,col[0]);c.restore();}
   const a=Math.floor(age*16)*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx;
   const point=(u,v)=>[x+dx*u+nx*v,y+dy*u+ny*v];
   F.polygon(c,[point(-half,-end),point(-half*.55,-end),point(-half*.4,-shaft),
    point(half*.45,-shaft),point(half*.55,-end),point(half,-end),point(half,end),
    point(half*.55,end),point(half*.4,shaft),point(-half*.4,shaft),point(-half*.55,end),point(-half,end)],col[3]);
   F.polygon(c,[point(-half+edge,-end+edge),point(-half*.55,-end+edge),point(-half*.4,-shaft+edge*.4),
    point(half-edge,-shaft+edge*.4),point(half-edge,end-edge),point(half*.55,end-edge),point(half*.4,shaft-edge*.4),
    point(-half+edge,shaft-edge*.4)],'#FFF3D2');
   F.polygon(c,[point(-half+edge,-end+edge),point(-half+edge*2,-end+edge),point(-half+edge*2,end-edge),point(-half+edge,end-edge)],'#ffffff');
   F.polygon(c,[point(-half*.3,0),point(half*.4,0),point(half*.4,shaft),point(-half*.3,shaft)],col[1]);
  } else if(meta.boss==='C15') {
   F.crystal(c,x,y+size,size*.7,size*2,[col[3],col[0],col[1],col[2]]);
  } else if(meta.boss==='C6') {
   // Flame lobes trail opposite the actual velocity, no extra projectile/collision.
   for(let i=3;i>=1;i--) {
    const d=i*size*.8,flutter=(Math.floor(age*24)+i)%3-1;
    F.cloud(c,x-Math.cos(angle)*d,y-Math.sin(angle)*d+flutter,size*(.8-i*.13),[col[1],col[0],col[2]]);
   }
   F.cloud(c,x,y,size,[col[3],col[0],col[2]]);
   F.rect(c,x-1,y-2,2,3,col[2]);
  } else {
   // Hollow dark abyss core, four rotating crimson plates; distinct from fire.
   F.cloud(c,x,y,size,[col[1],col[0],col[1]]);
   F.cloud(c,x,y,size*.52,[col[3],col[1],col[3]]);
   for(let i=0;i<4;i++) {
    const a=angle+Math.floor(age*24)*.3+i*TAU/4;
    const X=x+Math.cos(a)*size*.8,Y=y+Math.sin(a)*size*.8;
    F.polygon(c,[[X-3,Y],[X,Y-4],[X+3,Y],[X,Y+2]],col[0]);
    F.rect(c,X,Y-2,1,2,col[2]);
   }
  }
  c.restore();return true;
 }
 function boneSpike(c,x,y,width,height,col,split=0) {
  F.polygon(c,[[x-width/2-split,y],[x-width*.3-split,y-height*.6],[x,y-height],
   [x+width*.35+split,y-height*.65],[x+width/2+split,y]],col[3]);
  F.polygon(c,[[x-width*.33-split,y-1],[x-width*.16-split,y-height*.6],[x,y-height+2],
   [x+width*.25+split,y-2]],col[0]);
  F.polygon(c,[[x-1,y-3],[x-1,y-height*.6],[x,y-height+3],[x+2,y-height*.4]],col[2]);
 }
 function flame(c,x,y,width,height,col,frame) {
  const lean=(frame%3-1)*width*.17;
  F.polygon(c,[[x-width/2,y],[x-width*.6,y-height*.4],[x-width*.25,y-height*.65],
   [x+lean,y-height],[x+width*.2,y-height*.55],[x+width*.5,y-height*.75],[x+width*.6,y-height*.25],[x+width*.5,y]],col[1]);
  F.polygon(c,[[x-width*.36,y-1],[x-width*.3,y-height*.45],[x+lean,y-height+4],
   [x+width*.18,y-height*.4],[x+width*.35,y-2]],col[0]);
  F.polygon(c,[[x-width*.12,y-2],[x,y-height*.5],[x+width*.16,y-2]],col[2]);
 }
 function dash(c,f,age,p) {
  const h=f.h,col=f.colors,frame=F.lineFrame(h),advance=F.phase((age+.03)/.10);
  if(f.boss==='C3') {
   for(let i=0;i<9;i++) {
    if(i/9>advance)continue;
    const [x,y]=frame.point(i/9,(i%2?1:-1)*h.width*.33);
    F.cloud(c,x,y-F.phase(age/.16)*9,7+((i+2)%3),[col[3],col[1],col[0]]);
   }
   const end={x:h.x1,y:h.y1},a=h.angle;
   F.crescent(c,end,h.width*.7,18,a-Math.PI/2,Math.PI,[col[3],col[1],col[0]]);
  } else if(f.boss==='C15') {
   const head=advance,tail=Math.max(0,head-.45);
   F.polygon(c,[frame.point(tail,-h.width*.4),frame.point(head,0),frame.point(tail,h.width*.4)],col[1]);
   F.polygon(c,[frame.point(tail+.03,-h.width*.28),frame.point(head,0),frame.point(tail+.03,h.width*.28)],col[0]);
   F.polygon(c,[frame.point(head-.12,-3),frame.point(head,0),frame.point(head-.12,3)],col[2]);
   for(let i=0;i<3;i++) {
    const u=Math.max(0,head-.14-i*.1),[x,y]=frame.point(u,0);
    F.crystal(c,x,y,7,15,[col[3],col[1],col[0],col[2]]);
   }
  } else {
   // C12 real moved segments: angular tears, no phantom planned endpoint.
   F.crack(c,h,1,[col[1],col[0],col[3]]);
   const [x,y]=frame.point(.5,0);
   F.crystal(c,x,y,h.width*.2,22*(1-p*.6),[col[3],col[1],col[0],col[2]]);
  }
 }
 function eruption(c,f,age,p) {
  const h=f.h,col=f.colors;
  if(f.boss==='C12') {
   // Existing crystal sprite above this ground shock remains the primary body.
   F.clipped(c,h,()=>F.shockwave(c,h,F.phase((age+.02)/.22),[col[3],col[1],col[0]]));return;
  }
  if(f.boss==='C15') {
   const shrink=1-F.phase(Math.max(0,age-.12)/.12);
   if(age<.22){
   F.rect(c,h.x-7*shrink,h.y-h.radius*1.5,14*shrink,h.radius*1.5,col[1]);
   F.rect(c,h.x-4*shrink,h.y-h.radius*1.5,8*shrink,h.radius*1.5,col[0]);
   F.rect(c,h.x-1,h.y-h.radius,2,h.radius,col[2]);
   }
   F.clipped(c,h,()=>{
    for(let i=0;i<8;i++) {
     const a=i*TAU/8,r=h.radius*F.phase((age+.02)/.18);
     F.crystal(c,h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,7,15,[col[3],col[1],col[0],col[2]]);
    }
   });return;
  }
  const rise=F.phase((age+.025)/.10),decay=F.phase((age-.20)/.16);
  F.clipped(c,h,()=>F.crack(c,h,rise,[col[1],col[0],col[3]]));
  F.pixels(c,h,13,(x,y,i)=>boneSpike(c,x,y,12,32*rise*(1-decay*.75),col,decay*3));
 }
 function abyss(c,f,age,p) {
  const h=f.h,col=f.colors;
  F.clipped(c,h,()=>{
   if(h.type==='line') {
    // A2: black laser body with two thin red strands winding around it (back strands under the body, front strands over it).
    const fr=F.lineFrame(h),hw=h.width*.34,fade=Math.min(1,Math.max(0,1-(age-.22)/.16)),k=Math.min(1,.4+age*12);
    const strand=(front,color)=>{const n=Math.ceil(fr.length),sz=front?3:2;for(let s=0;s<2;s++)for(let i=0;i<=n;i++){const u=i/n,ph=u*fr.length/64*TAU-age*12+s*Math.PI,dep=Math.cos(ph);if((dep>=0)!==front)continue;const [x,y]=fr.point(u,Math.sin(ph)*hw*1.12);F.rect(c,x-1,y-1,sz,sz,color);}};
    c.save();c.globalAlpha=fade;
    strand(false,'#8a1230');
    F.polygon(c,[fr.point(0,-hw*k),fr.point(1,-hw*k),fr.point(1,hw*k),fr.point(0,hw*k)],'#05030a');
    for(const side of [-hw*k,hw*k]){const n=Math.ceil(fr.length/3);for(let i=0;i<n;i++){const [x,y]=fr.point((i+.5)/n,side);F.rect(c,x-1,y-1,2,2,'#3b2352');}}
    strand(true,'#ff3b57');
    c.restore();
   } else if(h.type==='ring') {
    // Inward shards converge within the annulus, then separate at the burst.
    for(let i=0;i<24;i++) {
     const a=i/24*TAU,q=age<.13?1-F.phase(age/.13):F.phase((age-.13)/.2);
     const r=h.inner+8+(h.radius-h.inner-16)*q;
     const x=h.x+Math.cos(a)*r,y=h.y+Math.sin(a)*r;
     F.crystal(c,x,y,9,18,[col[3],col[0],col[1],col[2]]);
    }
   } else {
    for(let i=-1;i<=1;i++)F.crescent(c,h,h.radius*(.7+.3*p),18,h.angle+i*.35-.2,.4,[col[3],col[1],col[0]]);
   }
  });
 }
 function fire(c,f,age,p) {
  const h=f.h,col=f.colors;
  F.clipped(c,h,()=>{
   if(h.type==='line') {
    // A1: low scorched ground with embers that linger and fade (replaces the bright jagged beam + tall flames).
    const fr=F.lineFrame(h),hw=h.width*.42,fade=Math.max(0,1-Math.max(0,age-.10)/Math.max(.2,f.life-.10)),hash=n=>{const x=Math.sin(n*127.1+h.x*.013+h.y*.029)*43758.5453;return x-Math.floor(x);};
    c.save();c.globalAlpha=Math.min(1,.2+age*14)*fade*.62;
    F.polygon(c,[fr.point(0,-hw),fr.point(1,-hw),fr.point(1,hw),fr.point(0,hw)],'#1b0b06');
    c.globalAlpha=Math.min(1,.2+age*14)*fade*.9;
    for(const side of [-hw,hw]){const n=Math.ceil(fr.length/4);for(let i=0;i<n;i++){const [x,y]=fr.point((i+.5)/n,side*(.92+.06*Math.sin(i*1.7)));F.rect(c,x-1,y-1,2,2,i%3?'#d9531e':'#ff8a2e');}}
    const count=Math.round(fr.length/6);
    for(let i=0;i<count;i++){
     const u=hash(i*3+1),v=(hash(i*3+2)-.5)*2*hw*.9,flick=.5+.5*Math.sin(age*18+i*2.3),life=hash(i*3+3);
     if(fade<=life*.7)continue;
     const [x,y]=fr.point(u,v);c.globalAlpha=Math.min(1,fade*(.45+.55*flick));
     F.rect(c,x,y,i%4?2:3,i%4?2:3,hash(i)<.35?'#ffd070':hash(i)<.7?'#ff8a2e':'#d9531e');
     if(i%6===0&&age<.55)F.rect(c,x,y-3,2,3,'#ff6a1e'); // tiny low flame tongue
    }
    c.restore();
   } else if(h.type==='ring') {
    for(let i=0;i<20;i++) {
     const a=i/20*TAU,r=(h.radius+h.inner)/2;
     flame(c,h.x+Math.cos(a)*r,h.y+Math.sin(a)*r,22,42*(1-p*.7),col,i+Math.floor(age*24));
    }
   } else {
    F.crescent(c,h,h.radius*(.5+.5*p),h.radius*.4,h.angle-h.arc/2,h.arc,[col[1],col[0],col[2]]);
   }
  });
 }
 function myco(c,f,age,p) {
  const h=f.h,col=f.colors;
  if(f.kind==='rootStart'||f.kind==='rootRelease') {
   // Supplied root start/hold/release sheets remain on the hero; only bark chips added.
   if(f.kind==='rootStart')F.clipped(c,h,()=>F.crack(c,h,.8,[col[3],col[1],col[0]]));
   return;
  }
  // AR-97: campaign chapter-9 weave/link impacts are drawn by ar97-campaign-polish.js (poison lanes / puddle).
  if(typeof AR97_CAMPAIGN_POLISH!=='undefined'&&AR97_CAMPAIGN_POLISH.c9)return;
  const frame=F.lineFrame(h),link=f.kind==='room09LinkB';
  F.clipped(c,h,()=>{
   const reach=link?F.phase((age+.02)/.09):1;
   const lengths=link?[[0,reach*.5],[1-reach*.5,1]]:[[0,1]];
   for(const [a,b] of lengths) {
    F.ribbon(c,h,a,b,h.width/2,col[3],true);
    F.ribbon(c,h,a,b,h.width*.37,col[1],true);
    F.ribbon(c,h,a,b,h.width*.2,col[0],true);
   }
  });
  const n=Math.ceil(frame.length/20),rise=F.phase((age+.02)/.08),decay=F.phase((age-.2)/.15);
  for(let i=0;i<n;i++) {
   const [x,y]=frame.point((i+.5)/n,0);
   boneSpike(c,x,y,link?14:24,(link?16:28)*rise*(1-decay*.7),col);
   F.cloud(c,x,y-10*rise,4,[col[1],col[0],col[2]]);
  }
 }
 function summon(c,f,age,p) {
  const h=f.h,col=f.colors,open=Math.sin(F.phase((age+.015)/.35)*Math.PI);
  if(f.boss==='C3') {
   F.clipped(c,h,()=>F.crack(c,h,open,[col[1],col[0],col[3]]));
   for(let i=0;i<5;i++){const a=i*TAU/5;boneSpike(c,h.x+Math.cos(a)*15,h.y+Math.sin(a)*12,8,17*open,col);}
  } else if(f.boss==='C15') {
   F.polygon(c,[[h.x-25*open,h.y],[h.x,h.y-12*open],[h.x+25*open,h.y],[h.x,h.y+12*open]],col[1]);
   F.polygon(c,[[h.x-20*open,h.y],[h.x,h.y-8*open],[h.x+20*open,h.y],[h.x,h.y+8*open]],col[0]);
   F.crystal(c,h.x,h.y+6,4,12,[col[3],col[1],col[3],col[2]]);
  } else if(f.boss==='C18') {
   F.cloud(c,h.x,h.y,24*open,[col[1],col[0],col[3]]);
   F.cloud(c,h.x,h.y,16*open,[col[3],col[1],col[3]]);
   F.clipped(c,h,()=>F.crack(c,h,open,[col[1],col[0],col[3]]));
  } else if(f.boss==='C6') {
   F.clipped(c,h,()=>F.crack(c,h,open,[col[1],col[0],col[3]]));
   for(let i=0;i<3;i++)flame(c,h.x+(i-1)*14,h.y,15,30*open,col,i+Math.floor(age*24));
  } else if(f.boss==='C9') {
   if(age<.14)F.cloud(c,h.x,h.y,24*F.phase((age+.02)/.14),[col[1],col[0],col[2]]);
   else for(let i=0;i<4;i++){const a=i*TAU/4,d=F.phase((age-.14)/.2)*22;F.cloud(c,h.x+Math.cos(a)*d,h.y+Math.sin(a)*d,8*(1-p*.5),[col[1],col[0],col[2]]);}
  } else {
   // Native portal stays; this smaller inner rim contracts after successful spawn.
   F.clipped(c,h,()=>F.shockwave(c,h,1-F.phase(age/.3),[col[3],col[1],col[0]]));
  }
 }
 function render(c,f,age,p) {
  if(f.kind==='summon'){summon(c,f,age,p);return;}
  if(f.kind.endsWith('Volley')) {
   if(f.boss==='C6')flame(c,f.h.x,f.h.y,22,32*(1-p),f.colors,Math.floor(age*24));
   else if(f.boss==='C18')F.cloud(c,f.h.x,f.h.y,12*(1-p*.6),[f.colors[1],f.colors[0],f.colors[3]]);
   else F.crystal(c,f.h.x,f.h.y,9,18,[f.colors[1],f.colors[0],f.colors[1],f.colors[2]]);
   return;
  }
  if(f.kind==='dashEnd') {
   F.clipped(c,f.h,()=>F.crack(c,f.h,F.phase((age+.02)/.12),[f.colors[1],f.colors[0],f.colors[3]]));
   return;
  }
  if(f.kind==='dash'||f.kind==='bossCharge'){dash(c,f,age,p);return;}
  if(f.boss==='C3'||f.boss==='C15'||f.kind==='eruption'){eruption(c,f,age,p);return;}
  if(f.boss==='C18')abyss(c,f,age,p);
  else if(f.boss==='C6')fire(c,f,age,p);
  else if(f.boss==='C9')myco(c,f,age,p);
  else if(f.kind==='sweep') {
   F.clipped(c,f.h,()=>{
    const h=f.h,r=h.radius*(.65+.35*F.phase((age+.02)/.14));
    F.crescent(c,h,r,h.radius*.24,h.angle-h.arc/2,h.arc,[f.colors[1],f.colors[0],f.colors[1]]);
    F.crescent(c,h,r-3,2,h.angle-h.arc/2+.1,h.arc*.8,[f.colors[1],f.colors[0],f.colors[2]]);
   });
  }
 }
 function draw(c,r,front=false) {
  if(front){if(scope(r))F.draw(c,r,render,f=>f.kind==='dashEnd'&&f.boss.startsWith('C'));return;}
  if(!scope(r))return;
  const e=boss(r),col=palettes[rooms[r.room]];
  if(e) {
   const h=r.hazards.find(h=>h.owner===e.id&&h.t>0&&h.t<=h.warn*.3);
   if(h) {
    const x=e.x,y=e.y-(r.room===14?50:25),p=F.phase(1-h.t/(h.warn*.3));
    for(let i=0;i<4;i++){const a=i*TAU/4,d=15*(1-p);F.rect(c,x+Math.cos(a)*d,y+Math.sin(a)*d,3,3,col[0]);}
    F.cloud(c,x,y,3+p*3,[col[1],col[0],col[2]]);
   }
  }
  F.draw(c,r,render,f=>f.kind!=='dashEnd'&&f.boss.startsWith('C')&&
   (f.kind!=='room09LinkB'||r.room09State?.cast?.id===f.h.castId));
 }
 // Observe actual successful spawns, including deferred phase summons. No queue prediction.
 const nativeSpawn=spawnEnemy;
 spawnEnemy=function(r,type,opts) {
  const e=boss(r),out=nativeSpawn.apply(this,arguments);
  if(out&&e&&(type==='SUMMON_SLIME'||type==='SUMMON_IMP'||opts?.room09Minion||r.room===11&&type===ROOM12_ADD))
   emit(r,e,'summon',{type:'circle',x:out.x,y:out.y,radius:32});
  return out;
 };
 const nativeVoid=voidBossAI;
 voidBossAI=function(r,e,dt) {
  const wind=e.windup,out=nativeVoid.apply(this,arguments);
  if(scope(r)&&[5,17].includes(r.room)&&wind>0&&e.windup<=0)
   emit(r,e,'voidContact',{type:'fan',x:e.x,y:e.y,angle:Math.atan2(r.hero.y-e.y,r.hero.x-e.x),arc:TAU,radius:60});
  return out;
 };
 const nativeCast=updateRoom09Cast;
 updateRoom09Cast=function(r,dt) {
  if(!scope(r)||r.room!==8)return nativeCast.apply(this,arguments);
  const e=boss(r),cast=r.room09State?.cast,before=cast?.elapsed,slots=new Set(cast?.processedSlots);
  const out=nativeCast.apply(this,arguments);
  if(!e||!cast)return out;
  if(cast.type==='A')for(const slot of cast.processedSlots) {
   if(slots.has(slot))continue;
   for(const line of cast.lines) {
    const s=room09SlotSegment(line,slot);
    emit(r,e,'room09WeaveA',{type:'line',x:s.x1,y:s.y1,x1:s.x2,y1:s.y2,width:s.width,slot});
   }
  } else if(before<ROOM09_RULES.attackBWarn&&cast.elapsed>=ROOM09_RULES.attackBWarn) {
   const s=cast.lines[0];
   emit(r,e,'room09LinkB',{type:'line',x:s.x1,y:s.y1,x1:s.x2,y1:s.y2,width:s.width,castId:cast.id},ROOM09_RULES.attackBActive);
  }
  return out;
 };
 const nativeRoot=room09ApplyRoot,nativeAdvance=room09AdvanceRoot;
 room09ApplyRoot=function(r,castId) {
  const ok=nativeRoot.apply(this,arguments);
  if(ok&&scope(r))emit(r,boss(r),'rootStart',{type:'circle',x:r.hero.x,y:r.hero.y,radius:20});
  return ok;
 };
 room09AdvanceRoot=function(r) {
  const old=r.hero.room09RootTicks,out=nativeAdvance.apply(this,arguments);
  if(scope(r)&&r.room===8&&old>0&&r.hero.room09RootTicks===0)
   emit(r,boss(r),'rootRelease',{type:'circle',x:r.hero.x,y:r.hero.y,radius:20});
  return out;
 };
 const nativeErupt=room12Erupt;
 room12Erupt=function(r,e,s) {
  const index=s.index,out=nativeErupt.apply(this,arguments);
  if(scope(r)&&r.room===11&&s.index>index) {
   const p=s.bursts.at(-1);emit(r,e,'eruption',{type:'circle',x:p.x,y:p.y,radius:ROOM12_LIMIT.eruption});
  }
  return out;
 };
 const nativeR12=room12BossAI;
 room12BossAI=function(r,e,dt) {
  const s=r.room12,phase=s?.phase,kind=s?.kind,from={x:e.x,y:e.y},out=nativeR12.apply(this,arguments);
  if(!scope(r)||r.room!==11||!s)return out;
  if(phase==='dash'&&(from.x!==e.x||from.y!==e.y)) {
   emit(r,e,'dash',{type:'line',x:from.x,y:from.y,x1:e.x,y1:e.y,width:ROOM12_LIMIT.dashWidth*2},.12,0);
   if(s.phase==='recover')emit(r,e,'dashEnd',{type:'circle',x:e.x,y:e.y,radius:45});
  }
  if(phase==='warn'&&kind==='sweep'&&s.phase==='recover')
   emit(r,e,'sweep',{type:'fan',x:e.x,y:e.y,radius:ROOM12_LIMIT.sweep,angle:s.angle,arc:ROOM12_SWEEP_HALF_ANGLE*2});
  return out;
 };
 return Object.freeze({scope,handles,handlers,impact,tagProjectile,projectile,draw,render,palettes});
})();
