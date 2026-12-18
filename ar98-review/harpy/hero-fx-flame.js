// Organic stepped silhouettes. Native timers, victims and circular zones are read-only.
window.AR98_HERO_FLAME=(()=>{
 const F=AR98_HERO_FX,P=F.palettes.flame,clamp=x=>Math.max(0,Math.min(1,x)),states=new WeakMap();
 const tags=['flame','rageFlame','burn','fireWall','burnBurst'];let casting=null,bursting=null;
 F.replaceHits(tags);
 function state(r){let s=states.get(r);if(!s||s.room!==r.room){s={room:r.room,burns:new Map(),ticks:new Map()};states.set(r,s);}if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0){s.burns.clear();s.ticks.clear();}return s;}
 F.on((r,e)=>{
  if(e.kind!=='hit'||!tags.includes(e.variant))return;
  if(casting?.run===r&&['flame','rageFlame'].includes(e.variant))casting.hits.push(e);
  if(bursting?.run===r&&e.variant==='burnBurst')bursting.hits.push(...e.hits);
  if(e.variant==='burn')state(r).ticks.set(e.hits[0].id,e.t);
  if(e.variant!=='burnBurst')F.debris(r,e,r.cards.includes('C08')||r.cards.includes('C15')?1:0,'rising',{count:r.settings.lowFx?1:2,reserve:['flame','rageFlame'].includes(e.variant)?(r.settings.lowFx?1:2):0,palette:P,unitId:e.variant==='burn'?e.hits[0].id:undefined});
 });
 const attack=flameAttack;
 flameAttack=function(r,...args){
  if(!F.enabled)return attack.call(this,r,...args);
  const before=new Set(r.effects),special=finisherReady(r,'C27',FINISHER_STACK_LIMITS.fire),parent=casting,observed={run:r,hits:[]};casting=observed;let result;
  try{result=attack.call(this,r,...args);}finally{casting=parent;}
  if(result&&!special){
   const hand=rangedSwingOrigin(r.hero,rev2FacingIndex(r.hero.attackFacing));
   const event=F.emit(r,{kind:'flameRush',variant:'C07',attackId:observed.hits[0]?.attackId,x:r.hero.x,y:r.hero.y,origin:hand,angle:r.hero.attackFacing,radius:110,arc:Math.PI/2,enhanced:r.cards.includes('C08'),hits:observed.hits.flatMap(e=>e.hits)});
   for(const fx of r.effects)if(!before.has(fx)&&(fx.type==='flameWave'||fx.name==='hero_flame'))F.claim(fx);
   if(event)F.debris(r,event,event.enhanced?1:0,'rising',{count:r.settings.lowFx?1:4,palette:P,delay:.18,life:.18,shape:'emberBlob',scatter:true,radius:event.radius,angle:event.angle,arc:event.arc*.8});
  }
  return result;
 };
 const add=addFireWall;
 addFireWall=function(r,...args){const before=new Set(r.cardSkillZones),result=add.call(this,r,...args);if(F.enabled)for(const z of r.cardSkillZones)if(!before.has(z))F.emit(r,{kind:'flameVent',variant:'C21',attackId:F.attackId,x:z.x,y:z.y,radius:CARD_DEV_TUNING.fireZoneRadius});return result;};
 F.group('updateFireWalls');
 const zones=updateFireWalls;
 updateFireWalls=function(r,...args){const before=(r.cardSkillZones||[]).map(z=>({z,x:z.x,y:z.y})),result=zones.call(this,r,...args);if(F.enabled)for(const z of before)if(!r.cardSkillZones.includes(z.z))F.emit(r,{kind:'flameVentEnd',variant:'ash',x:z.x,y:z.y,radius:CARD_DEV_TUNING.fireZoneRadius});return result;};
 const kill=onCardKill;
 onCardKill=function(r,target,tag,...args){
  if(!F.enabled)return kill.call(this,r,target,tag,...args);
  const before=new Set(r.effects),parent=bursting,observed={run:r,hits:[]};bursting=observed;let result;
  try{result=kill.call(this,r,target,tag,...args);}finally{bursting=parent;}
  for(const fx of r.effects)if(!before.has(fx)&&fx.type==='burnBurstFx'){
   const event=F.emit(r,{kind:'flameBurst',variant:'C22',attackId:F.attackId,x:fx.x,y:fx.y,radius:fx.radius,hits:observed.hits});F.claim(fx);
   if(event){F.debris(r,event,1,'gravity',{count:r.settings.lowFx?2:6,shape:'shell',palette:['#B93324','#782B2A','#3D242D']});F.debris(r,event,1,'rising',{count:r.settings.lowFx?1:2,palette:['#FFD044','#B93324','#51413B']});}
  }
  return result;
 };
 // Four nested noisy contours; flames have lobes, bent necks and torn tips.
 function blob(c,x,y,rx,ry,frame,seed,palette=P){
  for(let k=3;k>=0;k--){const scale=[.30,.57,.82,1][k],points=[];
   const N=Math.max(14,Math.min(40,Math.round((rx+ry)*scale*1.6)));for(let i=0;i<N;i++){const a=i*Math.PI*2/N,wave=1+.15*Math.sin(a*5+frame*.9+seed)+.10*Math.sin(a*9-frame*.7+seed*3)+.06*Math.cos(a*13+frame);
    points.push([x+Math.cos(a)*rx*scale*wave,y+Math.sin(a)*ry*scale*wave-(3-k)*ry*.10]);}
   F.pixelPolygon(c,points,palette[k]);
  }
 }
 function tongue(c,x,y,angle,length,width,frame,seed,core=.42,palette=P){
  const dx=Math.cos(angle),dy=Math.sin(angle),nx=-dy,ny=dx,turn=Math.sin(seed*1.7)>.0?1:-1;
  for(let k=3;k>=0;k--){const left=[],right=[],scale=[.30,.55,.84,1][k],extent=k===0?core:k===1?.70:k===2?.94:1;
   const N=Math.max(10,Math.min(32,Math.round(length*extent*.42)));for(let i=0;i<=N;i++){const t=i/N,u=t*extent,rounded=Math.pow(Math.sin(Math.PI*Math.pow(t,.60)),.68);
    const curl=turn*length*.30*u*u+Math.sin(u*9+frame*.8+seed)*width*.75*u;
    const wave=1+.17*Math.sin(u*18-frame+seed)+.10*Math.cos(u*31+frame*.7),w=width*rounded*wave*scale;
    const along=length*(u-.10*Math.sin(Math.PI*u)),side=curl+Math.sin(u*5+seed)*width*.18*u;
    const notch=u>.72&&Math.sin(u*27+frame+seed)>.45?.48:1;
    left.push([x+dx*along+nx*(side+w*notch),y+dy*along+ny*(side+w*notch)]);right.unshift([x+dx*along+nx*(side-w),y+dy*along+ny*(side-w)]);
   }
   F.pixelPolygon(c,left.concat(right),palette[k]);
  }
 }
 function clipSector(c,e){c.beginPath();c.moveTo(e.x,e.y);c.arc(e.x,e.y,e.radius,e.angle-e.arc/2,e.angle+e.arc/2);c.closePath();c.clip();}
 function rush(c,r,e,age){
  if(age<0||age>.38)return;const p=age/.38,frame=Math.floor(age*30),n=e.enhanced?5:4,reach=e.radius*clamp(.18+age/.15);
  c.save();c.globalAlpha*=F.dim(r,e.x,e.y,e.radius)*.72*(1-.8*clamp((p-.63)/.37));
  const origin=e.origin;
  // The cast begins at the actual hand; endpoints are clipped to the hero-centred native sector.
  blob(c,origin.x,origin.y,age<.05?9:6,age<.05?8:5,frame,7);
  clipSector(c,e);
  for(let i=0;i<n;i++){const a=e.angle+(i/(n-1)-.5)*e.arc*.84,fraction=i===Math.floor(n/2)?1:.62+.30*(.5+.5*Math.sin(i*4.1)),tipX=e.x+Math.cos(a)*reach*fraction,tipY=e.y+Math.sin(a)*reach*fraction;
   const dx=tipX-origin.x,dy=tipY-origin.y,angle=Math.atan2(dy,dx),length=Math.hypot(dx,dy);
   tongue(c,origin.x,origin.y,angle,length,(e.enhanced?12:10)*(1-.45*clamp((p-.6)/.4)),frame,i*1.7,.28);
  }
  if(e.enhanced&&age<.07)for(let i=0;i<3;i++)blob(c,origin.x+Math.cos(e.angle+i*.2)*15,origin.y+Math.sin(e.angle+i*.2)*15,3,4,frame,i);
  c.restore();
 }
 function vent(c,r,z){
  if(!F.enabled)return;const age=CARD_DEV_TUNING.fireZoneDuration-z.left,frame=Math.floor(r.playtime*30),radius=CARD_DEV_TUNING.fireZoneRadius,sink=clamp(z.left/.25);
  c.save();c.globalAlpha*=F.dim(r,z.x,z.y,radius)*clamp(z.left/.30);
  // Cracks live on the true circular floor footprint. Pillars rise above their contact points.
  c.save();c.beginPath();c.arc(z.x,z.y,radius,0,Math.PI*2);c.clip();
  for(const [scale,color] of [[1,'#2C2027'],[.94,'#682E28'],[.82,'#49252A']]){const disc=[];for(let i=0;i<40;i++){const a=i*Math.PI/20,d=radius*scale*(.98+.02*Math.sin(i*2.7));disc.push([z.x+Math.cos(a)*d,z.y+Math.sin(a)*d]);}F.pixelPolygon(c,disc,color);}

  for(let i=0;i<7;i++){const a=i*2.399,points=[[z.x,z.y]],edge=[];
   for(let j=1;j<=6;j++){const d=radius*j/6,b=a+Math.sin(j*4+i)*.15;points.push([z.x+Math.cos(b)*d,z.y+Math.sin(b)*d]);}
   for(const p of points)edge.unshift([p[0]+3,p[1]+2]);F.pixelPolygon(c,points.concat(edge),'#FF792E');F.pixelPolygon(c,points.concat(points.slice().reverse().map(p=>[p[0]+1,p[1]+1])),P[1]);
  }
  c.restore();
  const n=r.settings.lowFx?3:5;
  for(let i=0;i<n;i++){const a=i*2.399,d=radius*(.18+.11*i),x=z.x+Math.cos(a)*d,y=z.y+Math.sin(a)*d;
   const erupt=.45+.55*Math.pow(Math.max(0,Math.sin(age*12+i*2.3)),2),height=(28+i%3*17)*erupt*sink;
   blob(c,x,y,8,5,frame,i,['#FFD044','#FF792E','#B93324','#49252A']);tongue(c,x,y,-Math.PI/2,height,7+i%2*2,frame,i*3);
  }
  c.restore();
 }
 function burst(c,r,e,age){
  if(age<0||age>.39)return;const frame=Math.floor(age*30),p=age/.39,spread=clamp(age/.11),fade=1-.85*clamp((p-.6)/.4);
  c.save();c.globalAlpha*=F.dim(r,e.x,e.y,e.radius)*fade;
  c.beginPath();c.arc(e.x,e.y,e.radius,0,Math.PI*2);c.clip();
  if(age<.035)blob(c,e.x,e.y,12-age*120,10-age*90,frame,13);
  else {
   // Seven displaced lobes form an irregular explosion shell, never a filled disk.
   for(let i=0;i<7;i++){const a=i*Math.PI*2/7,d=e.radius*.48*spread,x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
    blob(c,x,y,e.radius*(.26+.05*Math.sin(i+frame))*(1-p*.35),e.radius*(.25+.04*Math.cos(i*3+frame)),frame,i*3);
   }
   blob(c,e.x,e.y,e.radius*.40*(1-p*.5),e.radius*.34*(1-p*.6),frame,17);
  }
  c.restore();
 }
 function burns(r){
  const s=state(r);if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0)return [];
  const live=new Map(r.enemies.filter(e=>!e.dead&&e.hp>0).map(e=>[e.id,e])),active=[];
  for(const [id,old] of s.burns){const e=live.get(id);if(!e||!(e.dotRemaining>0)){
   s.burns.delete(id);s.ticks.delete(id);
   if(e&&r.playtime-old.t<.2){const event=F.emit(r,{kind:'flameBurnEnd',variant:'ash',x:e.x,y:e.y,unitId:e.id});if(event)F.debris(r,event,0,'rising',{count:r.settings.lowFx?1:2,palette:['#765E58','#B93324','#403536'],unitId:e.id});}
  }}
  for(const e of live.values())if(e.dotRemaining>0){s.burns.set(e.id,{t:r.playtime});active.push(e);}
  return active;
 }
 const oldZone=drawC21FireZone,oldContact=drawC21FireContact,oldBurst=drawC22BurstVfx;
 drawC21FireZone=function(c,r,z){if(!F.enabled)return oldZone(c,r,z);if(r.scene==='COMBAT'&&r.hero.hp>0&&z.left>0)vent(c,r,z);};
 drawC21FireContact=function(c,r,e){if(!F.enabled)return oldContact(c,r,e);};
 drawC22BurstVfx=function(c,r,e){if(!F.handles(e))return oldBurst(c,r,e);};
 const draw=F.draw;
 F.draw=function(c,r){
  draw(c,r);const s=state(r);if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0)return;
  for(const e of F.state(r).events){const age=r.playtime-e.t;
   if(e.kind==='flameRush')rush(c,r,e,age);
   if(e.kind==='flameBurst')burst(c,r,e,age);
   if(e.kind==='flameVentEnd'&&age<.2){c.save();c.globalAlpha*=1-age/.2;blob(c,e.x,e.y,e.radius*.75*(1-age/.3),e.radius*.75*(1-age/.3),Math.floor(age*30),5,['#51413B','#40332F','#30282A','#201D26']);c.restore();}
  }
 };
 const front=F.drawFront;
 F.drawFront=function(c,r){
  front(c,r);const s=state(r);if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0)return;
  for(const e of F.state(r).events){const age=r.playtime-e.t;
   if(e.kind==='hit'&&tags.includes(e.variant)&&age>=0&&age<.12){
    if(e.variant==='burn'&&!r.enemies.some(t=>t.id===e.hits[0].id&&!t.dead&&t.hp>0))continue;
    c.save();c.globalAlpha*=F.dim(r,e.x,e.y)*(Math.hypot(e.x-r.hero.x,e.y-r.hero.y)<36?.45:1);const size=e.variant==='burn'?(r.cards.includes('C15')?10:6):e.variant==='fireWall'?7:12;
    blob(c,e.x,e.y-5,size*(1-age/.16),size*.8*(1-age/.16),Math.floor(age*60),e.hits[0].id);c.restore();
   }
  }
  for(const e of burns(r)){c.save();c.globalAlpha*=.72*F.dim(r,e.x,e.y)*clamp(e.dotRemaining/.2)*(Math.hypot(e.x-r.hero.x,e.y-r.hero.y)<(e.radius>24?60:36)?.45:1);
   const scale=Math.max(1,Math.min(2.3,(e.radius||12)/14)),flare=r.playtime-(s.ticks.get(e.id)??-10)<.08?1.35:1,frame=Math.floor(r.playtime*30);
   for(let i=0;i<3;i++){const x=e.x+(i-1)*9*scale,y=e.y-(i%2?1:5)*scale;tongue(c,x,y,-Math.PI/2,(10+i*3)*scale*flare,4*scale,frame,i*2+e.id);}
   c.restore();
  }
 };
 return {get enabled(){return F.enabled;},state,burns,blob,tongue,rush,vent,burst};
})();
