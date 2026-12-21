// Four-tone pixel blade silhouettes, driven exclusively by native attack observations.
(()=>{
 const F=AR98_HERO_FX,clamp=x=>Math.max(0,Math.min(1,x)),snap=x=>Math.round(x/2)*2;
 function polygon(c,points,color,bounds){
  const source=points.map(([x,y])=>[snap(x),snap(y)]),pixels=[];
  for(let i=0;i<source.length;i++){
   const a=source[i],b=source[(i+1)%source.length],steps=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/2));
   let y=a[1];pixels.push(a);
   for(let j=1;j<=steps;j++){const x=snap(a[0]+(b[0]-a[0])*j/steps),nextY=snap(a[1]+(b[1]-a[1])*j/steps);pixels.push([x,y],[x,nextY]);y=nextY;}
  }
  if(bounds)for(const p of pixels)while(Math.hypot(p[0]-bounds.x,p[1]-bounds.y)>bounds.radius){
   if(Math.abs(p[0]-bounds.x)>Math.abs(p[1]-bounds.y))p[0]-=Math.sign(p[0]-bounds.x)*2;else p[1]-=Math.sign(p[1]-bounds.y)*2;
  }
  F.polygon(c,pixels,color);
 }
 function pose(e,age){
  const p=clamp(age/(e.life||.28)),sign=e.variant==='reverse'?-1:1;
  return {p,sign,start:-e.arc/2,lead:-e.arc/2+e.arc*clamp((p-.07)/.5),outer:14+(e.radius-14)*clamp(p/.24),thin:1-.88*clamp((p-.55)/.45)};
 }
 function point(e,a,r){return [e.x+Math.cos(e.angle+a)*r,e.y+Math.sin(e.angle+a)*r];}
 function glint(c,x,y,color,size=5){
  F.rect(c,snap(x)-1,snap(y)-size,2,size*2,color);F.rect(c,snap(x)-size,snap(y)-1,size*2,2,color);
  F.rect(c,snap(x)-2,snap(y)-2,4,4,'#FFFFFF');
 }
 // Every layer shares the outer contour. Insets remove one pixel of outline,
 // rather than covering a broad dark blade with an even broader bright blade.
 function band(c,e,s,color,inset=0,innerEdge=false){
  const span=s.lead-s.start;if(span<=0)return;
  let outside=[],inside=[];const n=Math.max(3,Math.ceil(span*24));
  const flush=()=>{if(outside.length>1)polygon(c,outside.concat(inside),color,e);outside=[];inside=[];};
  for(let i=0;i<=n;i++){
   const t=i/n;
   if(s.p>.65&&i>0&&i<n&&Math.abs(t*4-Math.round(t*4))<.10){flush();continue;}
   const a=s.sign*(s.start+span*t),taper=Math.pow(Math.sin(Math.PI*t),.45);
   const leading=.74+.26*t,tear=s.p>.58&&i%7<2? .50:1;
   const thickness=s.outer*.61*taper*leading*s.thin*tear;
   const outer=s.outer-inset,inner=Math.max(14,s.outer-thickness+inset);
   const r=innerEdge?Math.min(outer,inner+5):outer,r0=innerEdge?Math.min(r,inner+2):inner;
   outside.push(point(e,a,r));inside.unshift(point(e,a,Math.min(r,r0)));
  }
  flush();
 }
 function streak(c,e,s,offset,palette=F.palettes.sword){
  const span=s.lead-s.start,from=Math.max(s.start,s.lead-.73-offset*.07),to=s.lead-.18-offset*.06;
  if(to<=from||span<.3)return;
  const r=s.outer*(.72-offset*.12),parts=3;
  for(let j=0;j<parts;j++){
   const a=from+(to-from)*j/parts,b=a+(to-from)/parts*.62;
   const points=[point(e,s.sign*a,r),point(e,s.sign*b,r+1),point(e,s.sign*b,r+3),point(e,s.sign*a,r+2)];
   polygon(c,points,palette[offset===0?1:2],e);
  }
 }
 function crescent(c,e,age,custom={}){
  const s=pose(e,age),palette=custom.palette||F.palettes.sword,core=custom.core??(e.variant==='reverse'?'#D8F6FF':palette[0]);
  if(custom.collapse){const q=clamp((s.p-.62)/.38);s.outer-=e.radius*.23*q;s.thin*=1-q;}
  c.save();c.globalAlpha*=1-.85*clamp((s.p-.62)/.38);
  if(s.p<.25){const tip=point(e,s.sign*s.start,14+10*clamp(s.p/.18));glint(c,...tip,core,s.p<.12?5:3);}
  if(s.p>.07){
   band(c,e,s,palette[3]);band(c,e,s,palette[2],1);band(c,e,s,palette[1],4);
   // The advancing front grows out of the physical hand/blade, inside the sector.
   const a=s.sign*s.lead,back=a-s.sign*Math.min(.30,s.lead-s.start),tip=point(e,a,s.outer);
   if(s.p<.65)polygon(c,[point(e,back,12),point(e,back,s.outer*.84),tip,point(e,a,12)],palette[2],e);
   if(s.p<.65)polygon(c,[point(e,a-s.sign*.035,14),point(e,a-s.sign*.035,s.outer*.90),tip,point(e,a,14)],core,e);
   // Narrow white crest follows the leading part of the broad filled blade.
   const edgeStart=Math.max(s.start,s.lead-.34);
   const strip=[],inside=[];
   for(let i=0;i<=12;i++){const b=s.sign*(edgeStart+(s.lead-edgeStart)*i/12);strip.push(point(e,b,s.outer-2));inside.unshift(point(e,b,s.outer-4));}
   if(s.p<.65)polygon(c,strip.concat(inside),core,e);
   if(e.enhanced)band(c,e,s,core,3,true);
   if(s.p<.9)for(let i=0;i<3;i++)streak(c,e,s,i,palette);
  }
  c.restore();
 }
 F.on((r,e)=>{
  if(!e.finisher&&e.kind==='hit'&&['sword','gale'].includes(e.variant)){
   const enhanced=r.cards.includes('C01')||e.hits[0]?.armor;
   F.debris(r,e,enhanced?1:0,'gravity',{count:r.settings?.lowFx?(enhanced?3:2):(enhanced?6:4),reserve:r.settings?.lowFx?1:(enhanced?4:3),shape:e.hits[0]?.armor?'plate':'spark'});
  }
  if(e.kind==='sword')F.debris(r,e,e.enhanced||e.hits.some(h=>h.armor)?1:0,'gravity',{count:r.settings?.lowFx?1:(e.enhanced?4:3),shape:'shard',delay:e.life*.57,life:e.life*.43,radius:e.radius,angle:e.angle,arc:e.arc});
 });
 const nativeWave=drawC17Wave;
 drawC17Wave=function(c,r,p){
  if(!F.enabled||p.type!=='c17ApprovedWave')return nativeWave(c,r,p);
  const a=p.angle,time=p.elapsed;
  const at=(x,y)=>[p.x+Math.cos(a)*x-Math.sin(a)*y,p.y+Math.sin(a)*x+Math.cos(a)*y];
  c.save();c.globalAlpha*=F.dim(r,p.x,p.y,28);
  // A single forward-bowed crescent, with concave rear and razor ends.
  for(let k=3;k>=0;k--){const out=[],inside=[],n=24;
   for(let i=0;i<=n;i++){const t=i/n,y=-27+54*t,bow=Math.sin(t*Math.PI),x=-9+25*bow,w=(3+12*bow)*(k+1)/4;
    out.push(at(x-k*.6,y));inside.unshift(at(x-w-k*.6,y));}
   polygon(c,out.concat(inside),F.palettes.sword[k]);
  }
  // Tangential ribbons orbit the two tips; their phase moves, their silhouette stays curved.
  for(const side of [-1,1]){
   const points=[],inner=[],phase=time*24+side;
   for(let i=0;i<=12;i++){const b=phase+i/12*2.5,x=-9+Math.cos(b)*7,y=side*24+Math.sin(b)*7;points.push(at(x,y));inner.unshift(at(x-2,y-side*2));}
   polygon(c,points.concat(inner),F.palettes.sword[1]);
  }
  for(let i=0;i<(r.settings?.lowFx?2:5);i++){const back=15+i*5,side=Math.sin(time*28+i*2)*8;const [x,y]=at(-back,side);F.rect(c,snap(x),snap(y),4-i*.4,2,F.palettes.sword[2]);}
  c.restore();
 };
 const nativeImpact=drawC17Impact;drawC17Impact=function(c,r,e){if(!F.enabled)return nativeImpact(c,r,e);};
 const nativeDraw=F.draw;
 F.draw=function(c,r){
  nativeDraw(c,r);if(!F.enabled)return;c.save();
  for(const e of F.state(r).events){
   const age=r.playtime-e.t;c.globalAlpha=F.dim(r,e.x,e.y,e.radius||0);
   if(e.kind==='sword'&&age<(e.life||.28))crescent(c,e,age);
   if(!e.finisher&&e.kind==='hit'&&['sword','gale'].includes(e.variant)&&age<.13){
    const a=e.angle+Math.PI/2,len=age<2/60?18:13*(1-age/.13),dx=Math.cos(a),dy=Math.sin(a),width=age<2/60?2:1;
    polygon(c,[[e.x-dx*len-dy*width,e.y-dy*len+dx*width],[e.x+dx*len,e.y+dy*len],[e.x+dx*len+dy*width,e.y+dy*len-dx*width],[e.x-dx*len,e.y-dy*len]],age<2/60?'#FFFFFF':'#C7F1FF');
    if(e.hits[0]?.armor)for(let i=0;i<3;i++){
     const b=e.angle+i*1.5,d=16*(1-age/.13),x=e.x+Math.cos(b)*d,y=e.y+Math.sin(b)*d;
     polygon(c,[[e.x,e.y],[x,y],[x+3,y-5],[x+1,y+1]],'#305B89');
    }
   }
  }
  const m=r.c17Motion;
  if(m&&!m.released){const p=clamp(m.age/.4),a=m.angle,start=-SWORD_ARC_RAD/2,tipAngle=a+start+SWORD_ARC_RAD*p,tx=r.hero.x+Math.cos(tipAngle)*18,ty=r.hero.y+Math.sin(tipAngle)*18;
   for(let i=0;i<(r.settings?.lowFx?3:8);i++){const b=i*Math.PI/4+m.id*.7,d=(1-p)*(26+(i%3)*10),x=tx+Math.cos(b)*d,y=ty+Math.sin(b)*d;F.rect(c,snap(x),snap(y),p>.8?3:2,2,F.palettes.sword[i%4]);}
   glint(c,tx,ty,'#FFFFFF',2+2*p);
  }
  c.restore();
 };
 // Pure geometry entry points for range/sweep and browser capture probes.
 F.swordArt={pose,crescent};
})();
