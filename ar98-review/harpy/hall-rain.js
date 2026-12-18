/* Paint only while an existing Corridor zone or its native burst is visible. */
const HALL_FEATHER_RAIN=(()=>{
 const isHarpy=run=>HALL_POLISH_FX&&HALL_DIRECTIONS&&HALL_PREVIEW_ART==='harpy'&&!HALL_PREVIEW_STILL&&run.ar90?.k==='hall';
 const fract=x=>x-Math.floor(x);
 const orbitSpeed=new URLSearchParams(location.search).get('orbitSpeed')==='previous'?1:1.5;
 function paint(ctx,run,z){
  if(!isHarpy(run)||z.r<1)return;
  const t=run.playtime||0, low=run.settings?.lowFx, count=low?7:15;
  ctx.save();
  const outside=HALL_WEATHER48&&HALL_STEEL_FX;
  if(!outside){ctx.beginPath();ctx.arc(z.x,z.y,z.r-2,0,Math.PI*2);ctx.clip();}
  for(let i=0;i<count;i++){
   const a=i*2.39996+z.x*.013+z.y*.007;
   const d=z.r*(.14+.71*Math.sqrt(fract(i*.618+.38)));
   if(HALL_STEEL_FX){
    const zphase=fract(t*(2.18+(i%4)*.21)+i*.271);
    // Landing spots stay inside the warning ring. The feather and its trail may enter from above it.
    const x=Math.round(z.x+Math.cos(a)*d-(outside?(1-zphase)*12:0));
    const y=Math.round(z.y+Math.sin(a)*d+(outside?-(1-zphase)*96:-38+zphase*65));
    const streak=low?14:26+(i%3)*8,opacity=Math.min(1,zphase*7,(1-zphase)*7);
    if(HALL_FX_ART.ready()){
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/2-(outside?.12:0));
     ctx.globalAlpha=.50*opacity;
     HALL_FX_ART.draw(ctx,'streak',-streak,-3,streak+4,6);
     ctx.globalAlpha=.91*opacity;
     HALL_FX_ART.draw(ctx,'small',-9,-4,18,8);
     ctx.restore();
     if(!low&&i%3===0&&zphase>.79){
      ctx.globalAlpha=.70*(1-zphase)/.21;
      HALL_FX_ART.draw(ctx,'chips',x-5,y+5,10,9);
     }
     continue;
    }
    // Thin silver motion residue, then blade-shaped feather pointing straight down.
    ctx.globalAlpha=.20*opacity;ctx.fillStyle='#aeb8d0';ctx.fillRect(x,y-streak,2,streak-3);
    ctx.globalAlpha=.40*opacity;ctx.fillStyle='#d8e7ef';ctx.fillRect(x,y-Math.floor(streak*.60),2,Math.floor(streak*.60));
    ctx.globalAlpha=.84*opacity;
    ctx.fillStyle='#9babc6';
    ctx.beginPath();ctx.moveTo(x-3,y-10);ctx.lineTo(x+4,y-13);ctx.lineTo(x+4,y-3);ctx.lineTo(x,y+7);ctx.lineTo(x-4,y-4);ctx.closePath();ctx.fill();
    ctx.fillStyle='#fbfdff';
    ctx.beginPath();ctx.moveTo(x-1,y-10);ctx.lineTo(x+2,y-11);ctx.lineTo(x+2,y-2);ctx.lineTo(x,y+7);ctx.lineTo(x-2,y-1);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e0ebf6';ctx.fillRect(x-4,y-7,2,2);ctx.fillRect(x+3,y-9,2,2);
    continue;
   }
   const u=fract(t*(1.21+(i%3)*.14)+i*.271);
   const x=z.x+Math.cos(a)*d+6*(u-.5), y=z.y+Math.sin(a)*d-20+u*34;
   ctx.globalAlpha=.68*Math.min(1,u*5,(1-u)*5);
   ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(.55+(i%3-1)*.45);
   ctx.fillStyle='#8f87ae';ctx.fillRect(-1,-4,3,9);
   ctx.fillStyle='#fff7f0';ctx.fillRect(0,-5,2,8);ctx.fillRect(2,-3,1,3);
   ctx.fillStyle='#fcdaea';ctx.fillRect(-1,3,1,3);
   ctx.restore();
  }
  ctx.restore();
 }
 // The engine's strike timestamp, not the warning timer, starts this short rainfall.
 const impactLife=.13;
 function impact(ctx,run,z){
  const elapsed=run.playtime-z.at;
  if(!isHarpy(run)||elapsed<0||elapsed>=impactLife||z.r<1)return false;
  const low=run.settings?.lowFx,count=low?6:13;
  ctx.save();
  for(let i=0;i<count;i++){
   const start=i<3?-.058:-.010+(i%5)*.008;
   const dur=.065+(i%4)*.011;
   const p=(elapsed-start)/dur;
   if(p<0||p>1.18)continue;
   const a=i*2.39996+z.x*.013+z.y*.007,d=z.r*(.17+.69*Math.sqrt(fract(i*.618+.38)));
   const flight=Math.max(0,1-p),x=Math.round(z.x+Math.cos(a)*d-flight*9),y=Math.round(z.y+Math.sin(a)*d-flight*84);
   // A neighboring red telegraph must not appear to rain before its own strike.
   const landX=z.x+Math.cos(a)*d,landY=z.y+Math.sin(a)*d;
   if((z.pending??[]).some(w=>Math.hypot(x-w.x,y-w.y)<=w.r+8||Math.hypot(landX-w.x,landY-w.y)<=w.r+8))continue;
   const opacity=Math.min(1,Math.max(.20,p*6),Math.max(0,(1.18-p)/.18),Math.max(0,(impactLife-elapsed)/.025));
   if(p>=1){
    if(HALL_FX_ART.ready()&&!low){ctx.globalAlpha=.52*opacity;HALL_FX_ART.draw(ctx,'chips',x-5,y-4,10,8);}
    continue;
   }
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/2-.105);
   if(HALL_FX_ART.ready()){
    ctx.globalAlpha=.50*opacity;HALL_FX_ART.draw(ctx,'streak',-40,-3,37,6);
    ctx.globalAlpha=.90*opacity;HALL_FX_ART.draw(ctx,'small',-9,-4,18,8);
   }else{
    ctx.globalAlpha=.48*opacity;ctx.fillStyle='#edf5ff';ctx.fillRect(-32,-1,26,2);
    ctx.globalAlpha=.92*opacity;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(9,0);ctx.lineTo(-8,4);ctx.closePath();ctx.fill();
   }
   ctx.restore();
  }
  ctx.restore();return true;
 }
 function spiral(ctx,run,p,f,radius,width){
  if(!HALL_STEEL_FX||!isHarpy(run)||p.push)return false;
  const low=run.settings?.lowFx,count=low?10:18,spin=f*Math.PI*1.58,fade=Math.min(1,(1-f)*7);
  ctx.save();
  // A restrained line tracks the active damage radius; decorative streaks stay inside it.
  ctx.strokeStyle='#d8eaff';ctx.lineWidth=2;ctx.globalAlpha=.48*fade;
  ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<count;i++){
   const a=(i/count)*Math.PI*2+spin, length=low?17:22+(i%3)*5, r=Math.max(8,radius-width*.26);
   const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
   if(!low){
    const tail=a-.32,tailR=Math.max(7,radius-23);
    ctx.strokeStyle='#829ad8';ctx.lineWidth=3;ctx.globalAlpha=.60*fade;
    ctx.beginPath();ctx.moveTo(p.x+Math.cos(tail)*tailR,p.y+Math.sin(tail)*tailR);
    const mid=a-.16;
    ctx.quadraticCurveTo(p.x+Math.cos(mid)*Math.max(8,r-10),p.y+Math.sin(mid)*Math.max(8,r-10),x,y);ctx.stroke();
   }
   ctx.save();ctx.translate(x,y);
   ctx.rotate(a+1.16);
   ctx.globalAlpha=.96*fade;ctx.fillStyle='#a8b9de';
   ctx.beginPath();ctx.moveTo(-length*.55,-5);ctx.lineTo(length*.14,-4);ctx.lineTo(length*.52,0);
   ctx.lineTo(length*.08,4);ctx.lineTo(-length*.42,5);ctx.lineTo(-length*.34,1);ctx.closePath();ctx.fill();
   ctx.fillStyle='#f6fbff';
   ctx.beginPath();ctx.moveTo(-length*.42,-2);ctx.lineTo(length*.16,-2);ctx.lineTo(length*.52,0);ctx.lineTo(-length*.26,1);ctx.closePath();ctx.fill();
   ctx.restore();
  }
  ctx.restore();return true;
 }
 function orbit(ctx,run,p,warn,travel,max){
  if(!HALL_ORBIT_FX||!HALL_STEEL_FX||!isHarpy(run)||p.push)return false;
  const low=run.settings?.lowFx, released=p.elapsed>=warn;
  const w=Math.max(0,Math.min(1,p.elapsed/warn));
  const f=Math.max(0,Math.min(1,(p.elapsed-warn)/travel));
  const swell=Math.max(0,(w-.66)/.34);
  const radius=(released?71+(max-71)*f:52+19*swell*swell);
  const centerY=p.y-(61-11*swell)*(1-f*.78);
  const spin=orbitSpeed*(Math.min(p.elapsed,warn)*(HALL_WEATHER48?6.8:3.2)+f*(HALL_WEATHER48?3.7:1.9));
  const opacity=HALL_WEATHER48?
   (released?Math.max(0,1-Math.max(0,p.elapsed-warn-travel)/.10):Math.min(1,.45+w*5)):
   (released?Math.min(1,(1-f)*4):Math.min(1,w*6));
  const alpha=opacity*(low?.87:1);
  const pts=[],count=low?5:9;
  // Fibonacci spacing: sparse points on a sphere, not an evenly spaced flat ring.
  for(let i=0;i<count;i++){
   const h=1-2*(i+.5)/count, ring=Math.sqrt(1-h*h),a=i*2.399963229728653+spin;
   const c=Math.cos(a)*ring,d=Math.sin(a)*ring;
   const y=h*.86-d*.51,z=h*.51+d*.86;
   const dx=-Math.sin(a)*ring,dy=-Math.cos(a)*ring*.51;
   pts.push({x:p.x+c*radius,y:centerY+y*radius*.83,z,a:Math.atan2(dy,dx)});
  }
  ctx.save();
  for(const q of pts.sort((a,b)=>a.z-b.z)){
   ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y));ctx.rotate(q.a);
   const len=(released?22:17)*(1+q.z*.25),wide=2.8+q.z;
   if(HALL_FX_ART.ready()){
    if(released&&!low){
     ctx.globalAlpha=alpha*(.43+q.z*.10);
     HALL_FX_ART.draw(ctx,'streak',-len*1.55,-wide*.55,len*1.36,wide*1.1);
    }
    ctx.globalAlpha=alpha*(HALL_WEATHER48?.87+q.z*.13:.76+q.z*.21);
    const thick=HALL_WEATHER48?wide+1:wide;
    HALL_FX_ART.draw(ctx,'small',-len*.58,-thick,len*1.16,thick*2);
    ctx.restore();
    continue;
   }
   if(released&&!low){
    ctx.globalAlpha=alpha*(.35+q.z*.11);ctx.strokeStyle='#b0cbeb';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-len*1.30,2);ctx.quadraticCurveTo(-len*.85,1,-len*.39,0);ctx.stroke();
   }
   ctx.globalAlpha=alpha*(.72+q.z*.24);ctx.fillStyle=q.z<0?'#8da5c6':'#b9cee6';
   ctx.beginPath();ctx.moveTo(-len*.56,wide*.7);ctx.lineTo(-len*.22,-wide);
   ctx.lineTo(len*.58,0);ctx.lineTo(-len*.17,wide);ctx.closePath();ctx.fill();
   ctx.fillStyle='#f7fcff';ctx.beginPath();ctx.moveTo(-len*.39,0);
   ctx.lineTo(-len*.05,-wide*.52);ctx.lineTo(len*.58,0);ctx.closePath();ctx.fill();
   ctx.restore();
  }
  ctx.restore();return true;
 }
 const query=new URLSearchParams(location.search);
 const modern=()=>!['fx','look','wave','impact','weather'].some(k=>query.get(k)==='original')&&!['rain','orbitSpeed'].some(k=>query.get(k)==='previous');
 const states=new WeakMap();
 function clear(run,reason){
  const state=states.get(run);if(!state)return;
  for(const z of state.zones.values())if(z.end==null)z.end=run.playtime;
  state.reason=reason;
 }
 function feather(ctx,x,y,a,length,width,alpha){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=alpha;
  ctx.fillStyle='#f7fbff';ctx.strokeStyle='#9aa6bf';ctx.lineWidth=.7;
  ctx.beginPath();ctx.moveTo(-length/2,0);ctx.quadraticCurveTo(-length/4,-width,length/2,0);
  ctx.quadraticCurveTo(-length/4,width,-length/2,0);ctx.fill();ctx.stroke();ctx.restore();
 }
 function rain(ctx,run,zones,pending,active=true){
  if(!modern()||!isHarpy(run))return;
  let state=states.get(run);if(!state){state={zones:new Map()};states.set(run,state);}
  const now=run.playtime,low=run.settings?.lowFx,rate=low?7:14,cap=low?35:74;
  const keys=new Set();
  if(active)for(const z of zones){
   const key=z.key;keys.add(key);
   let prev=state.zones.get(key);
   if(!prev||prev.end!=null)prev={...z,start:now};
   state.zones.set(key,{...prev,...z,end:null});
  }
  for(const [key,z] of state.zones){
   if(!keys.has(key)&&z.end==null)z.end=now;
   if(z.end!=null&&now-z.end>=.2)state.zones.delete(key);
  }
  const particles=[];
  for(const z of state.zones.values()){
   const stop=z.end??now,last=Math.floor((stop-z.start)*rate);
   for(let n=Math.max(0,Math.ceil((now-z.start-.47)*rate));n<=last;n++){
    const born=z.start+n/rate,age=now-born;if(age<0||age>=.47)continue;
    const a=n*2.399963+z.x*.013+z.y*.007,d=z.r*1.25*Math.sqrt(fract(n*.618033+z.x*.017+z.y*.031));
    const lx=z.x+Math.cos(a)*d,ly=z.y+Math.sin(a)*d;
    const x=lx+4*Math.sin(age/.35*Math.PI*2+n),y=ly-60*Math.max(0,1-age/.35);
    if(pending.some(w=>w.key!==z.key&&(Math.hypot(lx-w.x,ly-w.y)<=w.r+8||Math.hypot(x-w.x,y-w.y)<=w.r+8)))continue;
    particles.push({born,x,y,age,outer:d>z.r,alpha:(z.warn?.6:1)*(low?.5:1)*(z.end==null?1:Math.max(0,1-(now-z.end)/.2))});
   }
  }
  for(const q of particles.sort((a,b)=>b.born-a.born).slice(0,cap)){
   const alpha=q.alpha*(q.outer?.35:1),scale=q.outer?.7:1;
   if(q.age<.35)feather(ctx,q.x,q.y,Math.PI/2,14*scale,5*scale,alpha);
   else{ctx.save();ctx.globalAlpha=alpha*(1-(q.age-.35)/.12);ctx.fillStyle='#f7fbff';ctx.beginPath();ctx.arc(q.x,q.y,2*scale,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
 }
 return Object.freeze({isHarpy,modern,paint,impact,impactLife,spiral,orbit,rain,clear});
})();
