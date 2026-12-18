// Native-result observers and presentation-only finishers. Nothing is stored on a run.
window.AR98_HERO_FINISHER=(()=>{
 const F=window.AR98_HERO_FX,C=window.AR98_HERO_COLLECTION,L=window.AR98_HERO_LIGHTNING,B=window.AR98_HERO_FLAME;
 if(!C||!L||!B)return {enabled:false};
 const clamp=x=>Math.max(0,Math.min(1,x)),scheduled=new WeakMap(),seen=new WeakSet();
 const silver=F.palettes.sword,gold=F.palettes.legendKunai,fire=F.palettes.flame;
 const rock=['#FFE2A1','#C48156','#725044','#302B37'],red=['#FFF0BD','#FFD16C','#F05A38','#70263D'];
 let frame=null;
 F.replaceHits(['lightningFinisher']);
 F.on((r,e)=>{if(frame?.r===r&&e.kind==='hit')frame.hits.push(...e.hits);});
 function live(r){return F.enabled&&r.scene==='COMBAT'&&r.hero.hp>0;}
 function emit(r,e){return F.emit(r,{kind:'finisher',finisher:true,life:.58,...e});}
 function remember(r){
  const fresh=r.pendingStrikes.filter(p=>p.type==='finisherStrike'&&!scheduled.has(p));
  if(!fresh.length)return;
  const first=fresh[0],at=r.playtime,origin=C.hand(r,first.direction??rev2FacingIndex(first.angle??r.hero.attackFacing));
  const event=F.emit(r,{kind:'finisherPrepare',variant:first.kind,x:first.x??origin.x,y:first.y??origin.y,origin,angle:first.angle??r.hero.attackFacing,radius:first.radius,life:first.kind==='storm'?.9:first.kind==='meteor'?.42:.16});
  for(const p of fresh)scheduled.set(p,{at,attackId:event.attackId,origin,room:r.room});
  if(first.kind==='meteor')for(let i=0;i<(r.settings.lowFx?1:3);i++){
   const t=.06+i*.10,lift=(1-t/.42)**1.12;
   F.debris(r,{...event,x:first.x+70*lift+13,y:first.y-145*lift-20},2,'rising',{count:1,shape:'meteor-smoke',palette:rock,delay:t,life:.30});
  }
 }
 function finish(r,fx,hits,p,positions){
  F.claim(fx);if(fx.kind==='meteorFall'||fx.kind==='rage')return;
  const kind=fx.kind;
  if(!['storm','pierce','meteor','earth','execute','thunder','fire'].includes(kind))return;
  const actual=kind==='execute'?hits.filter(h=>h.x===fx.x&&h.y===fx.y).slice(0,1):hits;
  // Native thunder draws a fallback flash on a vanished victim. Do not invent an impact.
  if(kind==='thunder'&&!actual.length)return;
  const meta=scheduled.get(p),arc=kind==='storm'?110*Math.PI/180:kind==='fire'?Math.PI/2*1.3:undefined;
  const knocked=kind==='earth'?actual.flatMap(h=>{const a=positions.get(h.id),b=r.enemies.find(e=>e.id===h.id);return a&&b&&!a.elite&&!b.dead&&b.hp>0&&Math.hypot(b.x-a.x,b.y-a.y)>.01?[{id:h.id,x:a.x,y:a.y,toX:b.x,toY:b.y}]:[];}):[];
  const event=emit(r,{variant:kind,x:kind==='fire'?r.hero.x:fx.x,y:kind==='fire'?r.hero.y:fx.y,origin:meta?.origin??C.hand(r),angle:fx.angle??r.hero.attackFacing,
   radius:fx.radius??positions.get(actual[0]?.id)?.radius??16,arc,index:fx.index??0,hits:actual,knocked,contact:fx.contact,grade:C.spec(r)?.grade??0,
   attackId:meta?.attackId??F.attackId,life:kind==='storm'?1.04-(fx.index??0)*.18:.58});
  if(!event)return;
  const palette=kind==='execute'?AR98_HERO_ENCHANT.palettes[event.grade]:kind==='thunder'?F.palettes.lightning:kind==='pierce'?gold:['earth','meteor'].includes(kind)?rock:kind==='fire'?fire:silver;
  // Five storm hits share ONE 28/10 quota; reserve its strongest share for hit five.
  const count=kind==='storm'?(event.index===4?16:3):kind==='earth'?14:kind==='meteor'?18:18;
  if(kind==='earth')for(const h of knocked)F.debris(r,{...event,x:h.x,y:h.y},2,'gravity',{count:r.settings.lowFx?1:2,reserve:r.settings.lowFx?4:10,shape:'finisher-dust',palette:rock,toX:h.toX,toY:h.toY});
  const sites=actual.length?actual:[{x:event.x,y:event.y}];
  const total=r.settings.lowFx?(kind==='storm'?(event.index===4?6:1):10):count;
  for(const [i,h] of sites.entries())F.debris(r,{...event,x:h.x,y:h.y},2,kind==='fire'?'rising':'gravity',{count:Math.floor(total/sites.length)+(i<total%sites.length?1:0),shape:['meteor','earth'].includes(kind)?'finisher-rock':kind==='fire'?'emberBlob':kind==='thunder'?'electric':'finisher-chip',palette});
  if(rageActive(r)&&(kind!=='storm'||event.index===4))F.debris(r,event,2,'rotating',{count:r.settings.lowFx?2:6,shape:'finisher-chip',palette:red,rageOnly:true});
 }
 function wrap(name){const native=window[name];window[name]=function(r,...args){
  if(!live(r))return native.call(this,r,...args);
  const parent=frame,observed={r,hits:[]},before=new Set(r.effects),p=args[0],positions=new Map(r.enemies.map(e=>[e.id,{x:e.x,y:e.y,radius:e.radius,elite:isOperationalEliteOrBoss(e)}]));
  const special=name==='resolveFinisherStrike'||name==='flameAttack'&&finisherReady(r,'C27',FINISHER_STACK_LIMITS.fire);
  const scopeId=scheduled.get(p)?.attackId??(special?F.emit(r,{kind:'finisherScope',variant:p?.kind??'fire',x:r.hero.x,y:r.hero.y,life:.02})?.attackId:null);
  frame=observed;let result;try{result=special?F.finisher(scopeId,()=>native.call(this,r,...args)):native.call(this,r,...args);}finally{frame=parent;}
  if(parent?.r===r)parent.hits.push(...observed.hits);
  remember(r);
  const fx=r.effects.filter(f=>!before.has(f));
  for(const f of fx)if(f.type==='finisherFx'&&!seen.has(f)){seen.add(f);finish(r,f,observed.hits,p,positions);}
  if(fx.some(f=>f.type==='finisherFx'))for(const f of fx)if(f.type==='ar98Muzzle'||f.type==='ar98Hit'||f.name==='hero_flame')F.claim(f);
  return result;
 };}
 for(const name of ['swordAttack','basicAttack','lightningAttack','flameAttack','resolveCollectionStrike','resolveFinisherStrike'])wrap(name);
 const nativeDraw=drawFinishers;drawFinishers=function(c,r){if(!F.enabled)return nativeDraw(c,r);return nativeDraw(c,new Proxy(r,{get:(o,k)=>k==='effects'?o.effects.filter(f=>!F.handles(f)):o[k]}));};
 const nativeAura=drawRageAura;drawRageAura=function(c,...args){if(!F.enabled)return nativeAura(c,...args);};
 const nativeR9=r9Draw;r9Draw=function(c,r){if(!F.enabled)return nativeR9(c,r);return nativeR9(c,new Proxy(r,{get:(o,k)=>k==='cards'?o.cards.filter(id=>id!=='C28'):k==='effects'?o.effects.filter(f=>f.type!=='r9Stat'||!['rageStart','rageEnd','ember'].includes(f.kind)):o[k]}));};
 F.registerParticle('finisher-rock',(c,p,q)=>stone(c,q.x,q.y,6*q.k,p.rotation+q.age*4,p.palette));
 F.registerParticle('finisher-chip',(c,p,q)=>C.crystal(c,q.x,q.y,7*q.k,p.rotation+q.age*8,p.palette));
 F.registerParticle('meteor-smoke',(c,p,q)=>{c.globalAlpha*=.38;B.blob(c,q.x,q.y,7+q.age*18,8+q.age*18,Math.floor(q.age*30),p.rotation,['#ACA0AA','#716773','#443F50','#29283A']);});
 F.registerParticle('finisher-dust',(c,p,q)=>{c.globalAlpha*=.45;const t=clamp(q.age/.15),x=p.x+(p.toX-p.x)*t,y=p.y+(p.toY-p.y)*t;B.blob(c,x,y+3,7+q.age*12,4+q.age*5,Math.floor(q.age*30),p.rotation,rock);});
 function point(e,x,y){const a=e.angle||0;return[e.x+Math.cos(a)*x-Math.sin(a)*y,e.y+Math.sin(a)*x+Math.cos(a)*y];}
 function clip(c,e){c.beginPath();if(e.arc)c.moveTo(e.x,e.y);c.arc(e.x,e.y,e.radius,e.arc?e.angle-e.arc/2:0,e.arc?e.angle+e.arc/2:Math.PI*2);c.closePath();c.clip();}
 function strip(c,points,width,color){
  const left=[],right=[];for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=width*(.25+.75*Math.sin(Math.PI*i/(points.length-1)));left.push([points[i][0]-(b[1]-a[1])/d*w,points[i][1]+(b[0]-a[0])/d*w]);right.unshift([points[i][0]+(b[1]-a[1])/d*w,points[i][1]-(b[0]-a[0])/d*w]);}F.pixelPolygon(c,left.concat(right),color);
 }
 const scarEnds=[[[13,-50],[90,48]],[[13,50],[90,-48]],[[8,2],[103,-3]],[[49,58],[58,-59]]];
 function scar(c,e,index,age,width=1){
  const ends=scarEnds[index%4],a=ends[0],b=ends[1],scale=e.radius/90,pts=[];
  for(let i=0;i<=18;i++){const t=i/18;pts.push(point(e,(a[0]+(b[0]-a[0])*t)*scale,(a[1]+(b[1]-a[1])*t+Math.sin(i*2.4+Math.floor(age*60))*.9)*scale));}
  const P=index===2?['#FFFFFF','#D8F6FF','#75C7ED','#305B89']:silver;
  // R13d2: tapered blade cut (thick middle, razor ends) instead of a uniform line.
  for(let k=3;k>=0;k--)for(let i=0;i<pts.length-1;i++){const t=(i+.5)/(pts.length-1),taper=.25+.75*Math.pow(Math.sin(Math.PI*t),.7);strip(c,[pts[i],pts[i+1]],([2,5.5,8,9.5][k])*width*taper,P[k]);}
 }
 function storm(c,r,e,age){
  c.save();clip(c,e);const last=e.index===4;
  if(last){for(let i=0;i<4;i++)scar(c,e,i,age,(1-clamp(age/.28))*1.6);for(let i=0;i<7;i++){const [x,y]=point(e,e.radius*(.26+i*.10),Math.sin(i*4)*e.radius*.22);C.star(c,x,y,(14+i%3*4)*(1-clamp(age/.28)),i+age*8,silver,4);}}
  else {const liveAge=.13,held=age>liveAge;c.globalAlpha*=held?.46:1;scar(c,e,e.index,age,held?.20:1.15+.25*Math.sin(age/liveAge*Math.PI));}
  c.restore();
 }
 function flash(c,r,e,age){
  const d=e.radius,shrink=clamp((age-.09)/.25),a=d*.5*shrink,b=d*(1-.5*shrink),points=[];
  for(let i=0;i<=18;i++)points.push(point(e,a+(b-a)*i/18,Math.sin(i*2+Math.floor(age*60))*.8));
  for(let k=3;k>=0;k--)strip(c,points,[1.3,3.2,5,6][k]*(1-shrink),gold[k]);
  if(age<.10){const [x,y]=point(e,Math.min(d,35+age*1200),0);AR98_HERO_RANGED.kunai(c,x,y,e.angle,2,1.7,true);}

 }
 function stone(c,x,y,size,angle=0,P=rock){
  const at=(u,v)=>[x+(Math.cos(angle)*u-Math.sin(angle)*v)*size,y+(Math.sin(angle)*u+Math.cos(angle)*v)*size];
  const contour=[[-.96,-.30],[-.71,-.79],[-.18,-1],[.36,-.82],[.82,-.39],[.92,.28],[.43,.76],[-.15,.92],[-.78,.55]];
  F.pixelPolygon(c,contour.map(p=>at(...p)),P[3]);F.pixelPolygon(c,contour.map(([u,v])=>at(u*.86,v*.86)),P[2]);
  F.pixelPolygon(c,[[-.7,-.4],[-.2,-.82],[.45,-.65],[.2,-.1],[-.5,.15]].map(p=>at(...p)),P[1]);
  F.pixelPolygon(c,[[-.6,-.4],[-.15,-.7],[.18,-.58],[-.25,-.25]].map(p=>at(...p)),P[0]);
 }
 function ring(c,e,age,P=fire){const d=e.radius*clamp(.15+age/.19);for(let k=3;k>=0;k--){const a=[],b=[],w=[1,2,4,6][k];for(let i=0;i<=72;i++){const ang=i*Math.PI/36,rr=d+Math.sin(i*1.8+Math.floor(age*60))*1.4;a.push([e.x+Math.cos(ang)*Math.min(e.radius,rr),e.y+Math.sin(ang)*Math.min(e.radius,rr)]);b.unshift([e.x+Math.cos(ang)*Math.max(0,rr-w),e.y+Math.sin(ang)*Math.max(0,rr-w)]);}F.pixelPolygon(c,a.concat(b),P[k]);}}
 function fractures(c,e,age,P){for(let i=0;i<7;i++){const a=i*2.39996,points=[];for(let j=0;j<=7;j++){const d=e.radius*clamp(age/.17)*j/7*.92,b=a+Math.sin(i*7+j*2)*.08;points.push([e.x+Math.cos(b)*d,e.y+Math.sin(b)*d]);}strip(c,points,2,P[3]);strip(c,points,1,P[1]);}}
 // R16: the meteor leaves a dug-out crater with scattered fires burning inside it (2.4 s, visual only).
 const CRATER_LIFE=2.4,craters=new WeakMap(),craterSeen=new WeakSet();
 function crater(r,e){if(craterSeen.has(e))return;craterSeen.add(e);const list=craters.get(r)||[];list.push({x:e.x,y:e.y,radius:Math.min(e.radius*.55,46),t:e.t,room:r.room,seed:list.length*31+Math.round(e.x)});craters.set(r,list.slice(-3));}
 function drawCraters(c,r){const list=craters.get(r);if(!list)return;const fire=typeof AR98_HERO_FLAME!=='undefined'&&AR98_HERO_FLAME.groundFire;
  craters.set(r,list.filter(k=>k.room===r.room&&r.playtime-k.t<CRATER_LIFE&&r.playtime>=k.t));
  for(const k of craters.get(r)){const age=r.playtime-k.t;if(age<.10)continue;c.save();c.globalAlpha*=F.dim(r,k.x,k.y,k.radius)*(1-clamp((age-(CRATER_LIFE-.6))/.6));
   if(fire)fire(c,r,k.x,k.y,k.radius,{crater:true,seed:k.seed,heat:clamp((age-.10)/.15)*(1-.4*clamp((age-1.6)/.8))});c.restore();}}
 function meteor(c,r,e,age){
  crater(r,e);
  c.save();clip(c,e);if(age<.16)ring(c,e,age);
  if(age<.18){const scale=1-clamp(age/.20);B.blob(c,e.x,e.y,e.radius*.62*scale,e.radius*.40*scale,Math.floor(age*60),18,fire);C.star(c,e.x,e.y,24*scale,age,fire,6);}
  c.restore();
 }
 function quake(c,r,e,age){
  c.save();clip(c,e);fractures(c,e,age,rock);
  const rise=Math.sin(Math.PI*clamp(age/.43)),contact=e.contact??{x:0,y:3};
  if(age<.10)C.crystal(c,e.x+contact.x,e.y+contact.y,22*(1-age/.11),0,rock);
  for(let i=0;i<9;i++){const a=i*2.39996,d=e.radius*(.22+i%3*.27)*clamp(age/.10),x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d,h=(24+i%4*11)*rise,w=9+i%3*2;
   const top=y-h;
   // Broken flat cap and two broad faces: a stone column, never a flame spike.
   F.pixelPolygon(c,[[x-w,y],[x-w,top+7],[x-w*.55,top+2],[x-1,top+3],[x+3,top],[x+w-1,top+6],[x+w,y-1]],rock[3]);
   F.pixelPolygon(c,[[x-w+2,y-2],[x-w+2,top+9],[x-1,top+7],[x+1,y-2]],rock[1]);
   F.pixelPolygon(c,[[x+2,y-2],[x,top+8],[x+w-3,top+9],[x+w-2,y-2]],rock[2]);
   F.pixelPolygon(c,[[x-w+2,top+7],[x-w*.5,top+3],[x-1,top+4],[x+3,top+2],[x+w-2,top+7],[x,top+9]],rock[0]);
   if(h>15)strip(c,[[x-3,top+11],[x-2,top+15],[x-5,top+20],[x-4,y-3]],.8,rock[0]);
  }c.restore();
 }
 function execution(c,r,e,age){
  const P=AR98_HERO_ENCHANT.palettes[e.grade],h=e.hits[0];if(!h)return;
  const size=30*(1-clamp(age/.32)),pulse=age<.06?1-age/.07:0;
  AR98_HERO_ENCHANT.brand(c,h.x,h.y-8,e.grade,age,1.8*(1-clamp(age/.25)));
  for(const sign of [-1,1]){const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push([h.x+(t-.5)*58,h.y+sign*(t-.5)*58]);}for(let k=3;k>=0;k--)strip(c,pts,[1.2,3,5,7][k]*(1-clamp(age/.27)),P[k]);}
  if(pulse>0)C.crystal(c,h.x,h.y,size,Math.PI/4,P);
 }
 function thunder(c,r,e,age){
  const frame=Math.floor(age*30),top=Math.min(0,e.y-320),pts=[];
  for(let i=0;i<=16;i++){const t=i/16,x=e.x+(i===16?0:Math.sin(i*2.87+frame*4)*7);pts.push([x,top+(e.y-top)*t]);}
  if(pts.some(([x,y])=>F.dim(r,x,y,12)<1))c.globalAlpha=Math.min(c.globalAlpha,.3);
  for(let k=3;k>=0;k--){const left=pts.map(([x,y])=>[x-[5,8,10,12][k],y]),right=pts.map(([x,y])=>[x+[5,8,10,12][k],y]).reverse();F.pixelPolygon(c,left.concat(right),F.palettes.lightning[k]);}
  c.save();clip(c,e);fractures(c,e,age,F.palettes.lightning);C.star(c,e.x,e.y,e.radius,age*4,F.palettes.lightning,6);c.restore();
 }
 // R16: wedge clip plus a round cap at the hero so the origin plume is not cut into a sharp V.
 function clipFire(c,e){const [sx,sy]=point(e,12,0);c.beginPath();c.arc(sx,sy,30,0,Math.PI*2);c.moveTo(e.x,e.y);c.arc(e.x,e.y,e.radius,e.angle-e.arc/2,e.angle+e.arc/2);c.closePath();c.clip();}
 function eruption(c,r,e,age){
  c.save();if(e.arc)clipFire(c,e);else clip(c,e);const frame=Math.floor(age*60),advance=clamp(.2+age/.13),fade=1-clamp((age-.23)/.30);
  for(let i=0;i<5;i++){const a=e.angle+(i-2)*e.arc*.16,d=(48+i%2*23)*advance,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;B.blob(c,x,y,(27+i%3*6)*fade,(22+i%2*6)*fade,frame,i*5,fire);if(age>.05&&age<.22)B.blob(c,x-Math.cos(a)*9,y-Math.sin(a)*9,18*fade,15*fade,frame+8,i, ['#FFFFFF','#FFF4B0','#FFD044','#FF792E']);}
  const [x,y]=point(e,17,0);B.blob(c,x,y,18*fade,16*fade,frame,3,fire);c.restore();
 }
 function prepare(c,r,p){
  const meta=scheduled.get(p);if(!meta||meta.room!==r.room)return;const age=r.playtime-meta.at,progress=clamp(age/Math.max(.001,p.releaseAt-meta.at)),origin=meta.origin;
  c.save();c.globalAlpha=F.dim(r,p.x??origin.x,p.y??origin.y,p.radius??0);
  if(p.kind==='meteor'){
   const e={x:p.x,y:p.y,radius:p.radius};c.save();clip(c,e);const pts=[];for(let i=0;i<=6;i++){const a=i*Math.PI/3;pts.push([p.x+Math.cos(a)*p.radius*.75,p.y+Math.sin(a)*p.radius*.75]);}strip(c,pts,1.5,fire[2]);for(let i=0;i<6;i++){const a=i*Math.PI/3;C.crystal(c,p.x+Math.cos(a)*p.radius*.75,p.y+Math.sin(a)*p.radius*.75,4,a,fire);}c.restore();
  }else if(p.kind==='thunder'){const target=r.enemies.find(e=>e.id===p.targetId&&!e.dead&&e.hp>0);if(target)for(let i=0;i<4;i++){const a=i*Math.PI/2+age*20,d=16*(1-progress);C.zap(c,target.x+Math.cos(a)*d,target.y-25+Math.sin(a)*d,target.x,target.y-25,Math.floor(age*60)+i,F.palettes.lightning);}}
  else if(p.kind==='pierce'){C.star(c,origin.x,origin.y,8+progress*8,age*12,gold,4);for(let i=0;i<3;i++){const a=i*2.1+age*8,d=22*(1-progress);C.crystal(c,origin.x+Math.cos(a)*d,origin.y+Math.sin(a)*d,4,a,gold);}}
  else if(p.kind==='earth'){const x=r.hero.x+[1,-1,-1,-1,-1,1,1,1][p.direction]*27,y=r.hero.y+3;C.crystal(c,x,y,5+progress*10,progress,rock);}
  c.restore();
 }
 function falling(c,r,p){
  const meta=scheduled.get(p);if(!meta)return;const t=clamp((r.playtime-meta.at)/.42),lift=(1-t)**1.12,x=p.x+90*lift,y=p.y-190*lift,frame=Math.floor(t*24);
  c.save();c.globalAlpha=F.dim(r,p.x,p.y,p.radius);
  // R13d2: giant meteor read (~1.6x rock, wider tail); timing/impact unchanged.
  for(let i=0;i<4;i++)B.tongue(c,x+14+i*4,y-19-i*6,-1.11,112-i*16,22-i*4,frame,i,.32,fire);
  stone(c,x,y,26,t*.7,rock);
  const at=(u,v)=>{u*=1.6;v*=1.6;return[x+Math.cos(t*.7)*u-Math.sin(t*.7)*v,y+Math.sin(t*.7)*u+Math.cos(t*.7)*v]};
  for(const path of [[[-9,-8],[-3,-5],[-5,1],[1,4],[-1,12]],[[-5,1],[4,-1],[9,1]]]){const pts=path.map(p=>at(...p));strip(c,pts,3,'#FF792E');strip(c,pts,1.5,'#FFD044');}
  c.restore();
 }
 function aura(c,r){
  if(!rageActive(r))return;const time=r.playtime;
  c.save();c.globalAlpha=F.dim(r,r.hero.x,r.hero.y,20)*.8;
  for(let i=0;i<3;i++)B.tongue(c,r.hero.x+(i-1)*10,r.hero.y+6,-Math.PI/2,19+4*Math.sin(time*10+i),5,Math.floor(time*30),i,.35,red);
  for(let i=0;i<4;i++){const a=time*4+i*Math.PI/2;C.crystal(c,r.hero.x+Math.cos(a)*22,r.hero.y+Math.sin(a)*8+3,3,a,red);}c.restore();
 }
 F.on((r,e)=>{
  if(e.kind==='rage'&&e.variant==='enter')F.debris(r,e,1,'rising',{count:r.settings.lowFx?3:8,shape:'finisher-chip',palette:red,rageOnly:true});
  if(!e.finisher&&rageActive(r)&&['collectionImpact','lightning'].includes(e.kind))for(const h of e.hits)F.debris(r,{...e,x:h.x,y:h.y},e.grade>0?1:0,'rotating',{count:2,shape:'finisher-chip',palette:red,rageOnly:true});
 });
 function accents(c,r,front){
  if(!rageActive(r))return;c.save();
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(age<0||age>.26)continue;c.globalAlpha=.75*F.dim(r,e.x,e.y,e.radius??0);
   if(!front&&e.kind==='sword')F.swordArt.crescent(c,{...e,radius:e.radius*.88},age+.025,{palette:red});
   if(!front&&e.kind==='collectionSlash')F.swordArt.crescent(c,{...e,variant:'base',radius:e.radius*.48,life:e.quick?.20:.26},age,{palette:red});
   if(!front&&e.kind==='collectionWave'){c.save();clip(c,e);const d=e.radius*clamp(age/.17);for(let i=0;i<5;i++){const a=i*1.257;C.zap(c,e.x+Math.cos(a)*d*.90,e.y+Math.sin(a)*d*.90,e.x+Math.cos(a+.13)*d,e.y+Math.sin(a+.13)*d,i+Math.floor(age*60),red);}c.restore();}
   if(!front&&e.kind==='flameRush'){c.save();clip(c,e);const [x,y]=point(e,20,0);B.blob(c,x,y,16*(1-age/.28),12,Math.floor(age*60),7,red);c.restore();}
   if(front&&e.kind==='lightning')for(const h of e.hits)C.zap(c,h.x-7,h.y+3,h.x+8,h.y-4,Math.floor(age*60)+h.id,red);
   if(front&&e.kind==='finisher'&&(e.variant!=='storm'||e.index===4)&&age<.16)for(const h of e.hits)C.star(c,h.x,h.y,14*(1-age/.17),age*9,red,4);
  }
  if(front)for(const b of AR98_HERO_RANGED.flightBodies(r)){const dx=Math.cos(b.angle),dy=Math.sin(b.angle);strip(c,[[b.x-dx*36,b.y-dy*36],[b.x-dx*24,b.y-dy*24]],2,red[2]);}c.restore();
 }
 const draw=F.draw;F.draw=function(c,r){if(!live(r)){draw(c,r);return;}drawCraters(c,r);accents(c,r,false);draw(c,r);aura(c,r);
  const groups=new Set();for(const p of r.pendingStrikes)if(p.type==='finisherStrike'){const meta=scheduled.get(p);if(meta&&!groups.has(meta.attackId)){prepare(c,r,p);groups.add(meta.attackId);}}
  for(const e of F.state(r).events){if(e.kind!=='finisher')continue;const age=r.playtime-e.t;if(age<0||age>e.life)continue;
   c.save();c.globalAlpha=F.dim(r,e.x,e.y,e.radius)*(1-clamp((age-(e.variant==='storm'?e.life-.14:.28))/.26));
   ({storm,pierce:flash,meteor,earth:quake,fire:eruption}[e.variant])?.(c,r,e,age);c.restore();
  }
 };
 const front=F.drawFront;F.drawFront=function(c,r){if(!live(r)){front(c,r);return;}front(c,r);accents(c,r,true);
  for(const p of r.pendingStrikes){
   if(p.type==='finisherStrike'&&p.kind==='meteor')falling(c,r,p);
   if(p.type==='collectionEnchantedWindup'&&finisherReady(r,'C25',FINISHER_STACK_LIMITS.execute)&&r.cards.includes('C03')){
    const target=targetEnemies(r).filter(e=>e.enchantedMarkUntil>r.playtime&&swordInFront(r.hero,e,p.radius,p.angle,p.halfArc??SWORD_HALF_ARC)).sort((a,b)=>dist(a,r.hero)-dist(b,r.hero)||a.id-b.id)[0];
    if(target){const progress=clamp(1-p.in/ENCHANTED_SLASH_WARNING),P=AR98_HERO_ENCHANT.palettes[C.spec(r)?.grade??0];c.save();c.globalAlpha=F.dim(r,target.x,target.y);AR98_HERO_ENCHANT.brand(c,target.x,target.y-8,C.spec(r)?.grade??0,r.playtime,1+progress);for(let i=0;i<4;i++){const a=i*Math.PI/2+r.playtime*4,d=28*(1-progress);C.crystal(c,target.x+Math.cos(a)*d,target.y+Math.sin(a)*d,5,a,P);}c.restore();}
   }
  }
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(e.kind!=='finisher'||age<0||age>.40)continue;c.save();c.globalAlpha=F.dim(r,e.x,e.y,e.radius)*(1-clamp((age-.16)/.22));if(e.variant==='execute')execution(c,r,e,age);if(e.variant==='thunder')thunder(c,r,e,age);
   if(age<.18)for(const [i,h] of e.hits.entries()){
    const fade=1-age/.19;
    if(e.variant==='storm'){const angle=[Math.PI/4,-Math.PI/4,0,-Math.PI/2,Math.PI/4][e.index]+e.angle,dx=Math.cos(angle)*14*fade,dy=Math.sin(angle)*14*fade;strip(c,[[h.x-dx,h.y-dy],[h.x,h.y],[h.x+dx,h.y+dy]],e.index===4?3:2,silver[0]);}
    if(e.variant==='pierce')C.star(c,h.x,h.y,(i===0?19:12)*fade,e.angle+age*9,gold,4);
    if(e.variant==='meteor')B.blob(c,h.x,h.y,10*fade,8*fade,Math.floor(age*60),h.id,fire);
    if(e.variant==='earth')C.crystal(c,h.x,h.y,9*fade,age*4,rock);
    if(e.variant==='fire')B.blob(c,h.x,h.y,12*fade,13*fade,Math.floor(age*60),h.id,fire);
   }
   c.restore();}
 };
 return {enabled:true,scheduled,storm,flash,stone,meteor,quake,execution,thunder,eruption,prepare,falling,accents,aura};
})();
