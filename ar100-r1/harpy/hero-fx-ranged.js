// Collection observation and pixel materials. No simulation metadata is written.
window.AR98_HERO_COLLECTION=(()=>{
 const F=AR98_HERO_FX,metadata=new WeakMap(),listeners=[];
 const names=[['steel-kunai','shock-kunai','triple-flash'],['energy-ball','arcane-crystal','starfall'],['current-wave','flame-wave','blue-black-wave'],['thunder-enchant','crimson-enchant','black-lightning']];
 let capture=null;
 F.on((r,e)=>{if(capture?.run===r&&e.kind==='hit'&&['collectionArrowHit','collectionHit'].includes(e.variant))capture.hits.push(e);});
 function publish(r,e){const out=F.emit(r,e);if(out)for(const fn of listeners)fn(r,out);return out;}
 function spec(r){return conversionDevSpec(r);}
 function live(r){return F.enabled&&r.scene==='COMBAT'&&r.hero.hp>0;}
 function hand(r,d=rev2FacingIndex(r.hero.attackFacing)){return rangedSwingOrigin(r.hero,d);}
 function claim(r,before){for(const f of r.effects)if(!before.has(f)&&['collectionEnchantedHit','collectionEnchantedSlash','collectionMeleeWave','collectionMagicShockwave','collectionCenterFlash','collectionMagicImpact','collectionPulse','collectionRareImpact','ar98Muzzle','ar98Hit','r7BluePop'].includes(f.type))F.claim(f);}
 const attack=basicAttack;
 basicAttack=function(r,...args){
  if(!F.enabled)return attack.call(this,r,...args);
  const before=new Set(r.pendingStrikes),effects=new Set(r.effects),result=attack.call(this,r,...args),s=spec(r);if(!s)return result;let regular=false;
  for(const p of r.pendingStrikes)if(!before.has(p)&&p.type!=='finisherStrike'){regular=true;
   const event=publish(r,{kind:'collectionCast',variant:names[s.index][s.grade],line:s.index,grade:s.grade,x:r.hero.x,y:r.hero.y,origin:hand(r,p.direction),angle:p.angle??r.hero.attackFacing,radius:p.radius,arc:p.halfArc?2*p.halfArc:undefined});
   metadata.set(p,{at:r.playtime,origin:hand(r,p.direction),line:s.index,grade:s.grade,direction:p.direction??rev2FacingIndex(r.hero.attackFacing),attackId:event?.attackId,variant:names[s.index][s.grade]});
  }
  if(regular)claim(r,effects);return result;
 };
 const launch=launchRangedArrow;
 launchRangedArrow=function(r,p,s){
  if(!F.enabled)return launch.call(this,r,p,s);
  const before=new Set(r.pendingStrikes),effects=new Set(r.effects),result=launch.call(this,r,p,s),born=r.pendingStrikes.filter(q=>!before.has(q)&&['collectionBolt','collectionArrow'].includes(q.type));
  if(born.length){const origin=hand(r,p.direction),event=publish(r,{kind:'collectionLaunch',variant:names[0][s.grade],line:0,grade:s.grade,x:origin.x,y:origin.y,origin,bodies:born.map(q=>({wing:!!q.wing,size:q.wing?.72:s.grade===2?1.30:1,angle:q.vx===undefined?Math.atan2((r.enemies.find(e=>e.id===q.targetId)?.y??origin.y)-origin.y,(r.enemies.find(e=>e.id===q.targetId)?.x??origin.x)-origin.x):Math.atan2(q.vy,q.vx)})),shot:p.kind});
   for(const q of born)metadata.set(q,{at:r.playtime,origin,line:0,grade:s.grade,attackId:event?.attackId,variant:names[0][s.grade]});
  }
  claim(r,effects);return result;
 };
 function observe(native,r,p,s,args){
  const before=new Set(r.effects),parent=capture,frame={run:r,hits:[]},marks=new Map(r.enemies.map(e=>[e.id,e.enchantedMarkUntil||0])),shield=r.hero.meleeShield,eligible=new Set(r.enemies.filter(isOperationalEliteOrBoss).map(e=>e.id));
  capture=frame;let result;try{result=native.call(null,r,p,...args);}finally{capture=parent;}
  claim(r,before);const hits=frame.hits.flatMap(h=>h.hits).map(h=>({...h,armor:r.cards.includes('C18')&&eligible.has(h.id)}));
  const meta=metadata.get(p),id=meta?.attackId??frame.hits[0]?.attackId,base={variant:names[s.index][s.grade],line:s.index,grade:s.grade,attackId:id,hits,angle:p.angle??r.hero.attackFacing,enhanced:r.cards.includes('C01')||!!p.r7Enhanced||p.kind==='burst',quick:r.cards.includes('C13')};
  if(p.type==='collectionArrow'||p.type==='collectionBolt'){
   for(const hit of hits)publish(r,{...base,kind:'collectionKunaiHit',x:hit.x,y:hit.y,hits:[hit],unitId:hit.id,angle:p.vx===undefined?Math.atan2(hit.y-p.y,hit.x-p.x):Math.atan2(p.vy,p.vx),wing:!!p.wing,shot:p.kind});
  }else if(p.type==='collectionBurst'){
   publish(r,{...base,kind:'collectionImpact',x:p.x,y:p.y,radius:p.radius,focused:r.cards.includes('C03')?p.targetId:null});
   const cluster=r.effects.find(f=>!before.has(f)&&f.type==='collectionMagicShockwave');
   if(cluster)publish(r,{...base,kind:'collectionCluster',x:p.x,y:p.y,radius:p.radius*MAGIC_CLUSTER_RADIUS,inner:p.radius,sources:hits.filter(h=>Math.hypot(h.x-p.x,h.y-p.y)<=p.radius)});
  }else if(p.type==='collectionSlam'){
   publish(r,{...base,kind:'collectionWave',x:r.hero.x,y:r.hero.y,radius:p.radius,life:s.grade===2?.52:.38});
   if(r.hero.meleeShield!==shield&&hits.length>=3&&r.hero.meleeShield?.points>0)publish(r,{...base,kind:'collectionAbsorb',x:r.hero.x,y:r.hero.y,radius:p.radius});
  }else if(p.type==='collectionEnchantedWindup'){
   publish(r,{...base,kind:'collectionSlash',x:r.hero.x,y:r.hero.y,radius:p.radius,arc:2*(p.halfArc??SWORD_HALF_ARC),empowered:(p.halfArc??SWORD_HALF_ARC)>SWORD_HALF_ARC});
   if(r.cards.includes('C03'))for(const h of hits)if(marks.get(h.id)>r.playtime)publish(r,{...base,kind:'collectionBrandConsume',x:h.x,y:h.y,hits:[h],unitId:h.id});
  }
  return result;
 }
 const resolve=resolveCollectionStrike;resolveCollectionStrike=function(r,p,s){if(!F.enabled)return resolve.call(this,r,p,s);return observe(resolve,r,p,s,[s]);};
 const advance=advanceRangedBolt;advanceRangedBolt=function(r,p,dt){const s=spec(r);if(!F.enabled||!s)return advance.call(this,r,p,dt);return observe(advance,r,p,s,[dt]);};
 const old=drawCollectionAttacks;
 drawCollectionAttacks=function(c,r){
  if(!F.enabled||!spec(r))return old(c,r);
  // Keep C25's existing preparation reachable; its dedicated bodies live in drawFinishers.
  if(!window.AR98_HERO_FINISHER?.enabled&&r.pendingStrikes.some(p=>p.type==='finisherStrike'))return old(c,new Proxy(r,{get(o,k){if(k==='effects'||k==='enemies')return [];if(k==='pendingStrikes')return o[k].filter(p=>p.type==='finisherStrike');if(k==='hero')return {...o.hero,meleeShield:null};return o[k];}}));
 };
 function star(c,x,y,size,angle,palette=F.palettes.starlight,tips=5,profile){for(let k=3;k>=0;k--){const points=[];for(let i=0;i<tips*2;i++){const a=angle+i*Math.PI/tips,d=(i%2?.43:1)*size*(profile?profile[k]:.45+k*.18);points.push([x+Math.cos(a)*d,y+Math.sin(a)*d]);}F.pixelPolygon(c,points,palette[k]);}}
 function crystal(c,x,y,size,angle,palette){for(let k=3;k>=0;k--){const s=size*(.42+k*.19),dx=Math.cos(angle),dy=Math.sin(angle);F.pixelPolygon(c,[[x+dx*s,y+dy*s],[x-dy*s*.5,y+dx*s*.5],[x-dx*s,y-dy*s],[x+dy*s*.35,y-dx*s*.35]],palette[k]);}}
 function zap(c,x,y,x1,y1,seed,palette,scale=.6){if(scale<.05)return;AR98_HERO_LIGHTNING.channel(c,AR98_HERO_LIGHTNING.walk(x,y,x1,y1,seed,3),scale,palette);}
 function register(name,palette,kind){F.registerParticle(name,(c,p,q)=>{
  const x=q.x,y=q.y,size=6*q.k,a=p.rotation+q.age*10,at=(u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,y+Math.sin(a)*u+Math.cos(a)*v];
  if(kind==='star')star(c,x,y,size,a,palette);else if(kind==='goldSpark')star(c,x,y,size,a,palette,4);
  else if(kind==='electric')zap(c,x-3,y-2,x+4,y+3,Math.floor(q.age*60)+p.color,palette);
  else if(kind==='discharge'){for(let i=0;i<3;i++){const b=a+i*2.1;zap(c,x,y,x+Math.cos(b)*size,y+Math.sin(b)*size,i,palette);}}
  else if(kind==='ember')AR98_HERO_FLAME.blob(c,x,y,4*q.k,6*q.k,Math.floor(q.age*30),p.rotation,palette);
  else if(kind==='flameChip')AR98_HERO_FLAME.tongue(c,x,y,-Math.PI/2,11*q.k,4*q.k,Math.floor(q.age*30),p.rotation,.3,palette);
  else if(kind==='ash'){const points=[[-4,-2],[1,-4],[4,0],[2,3],[-3,2]].map(p=>at(...p));F.pixelPolygon(c,points,p.color===1?palette[0]:palette[3]);F.pixelPolygon(c,points.map(([u,v])=>[x+(u-x)*.65,y+(v-y)*.65]),p.color===1?palette[0]:palette[2]);}
  else if(kind==='rift'){const points=kind==='rift'?[[-size,-2],[-1,-size*.6],[size,1],[1,2],[-2,size*.6]]:[[-4,-2],[1,-4],[4,0],[2,3],[-3,2]];
   F.pixelPolygon(c,points.map(p=>at(...p)),palette[1]);F.pixelPolygon(c,points.map(([u,v])=>at(u*.70,v*.70)),palette[3]);if(kind==='rift')F.rect(c,x,y,2,2,palette[0]);}
  else if(kind==='thunder'){zap(c,...at(-size,-2),...at(size,2),Math.floor(q.age*60),palette);F.rect(c,x-1,y-1,2,2,palette[0]);}
  else if(kind==='metal'||kind==='goldChip'||kind==='orbit'){
   const points=kind==='metal'?[[-size,-1],[size,-1],[size*.5,1],[-size,2]]:kind==='goldChip'?[[-size,-3],[size,0],[-size,3],[-size*.4,0]]:[[-size,-size*.5],[size,0],[-2,size*.6]];
   F.pixelPolygon(c,points.map(p=>at(...p)),palette[2]);F.pixelPolygon(c,points.map(([u,v])=>at(u*.7,v*.7)),palette[0]);
  }else crystal(c,x,y,7*q.k,a,palette);
 });}
 function debris(r,e,name,palette,kind='rotating',count=4){F.debris(r,e,e.grade>0||e.enhanced||e.hits.some(h=>h.armor)?1:0,kind,{count:r.settings.lowFx?1:count,shape:name,palette});}
 return {F,names,metadata,spec,live,hand,claim,publish,on:fn=>listeners.push(fn),star,crystal,zap,register,debris};
})();
window.AR98_HERO_RANGED=(()=>{
 const C=AR98_HERO_COLLECTION,F=C.F,palettes=[F.palettes.kunai,F.palettes.shockKunai,F.palettes.legendKunai];
 ['metal','electric','goldSpark'].forEach((kind,i)=>C.register('kunai-'+i,palettes[i],kind));
 function kunai(c,x,y,angle,grade,size=1,enhanced=false){
  const P=grade===1?['#F5FFFF','#63CCFF','#277CC3','#203A6A']:palettes[grade],at=(u,v)=>[x+Math.cos(angle)*u*size-Math.sin(angle)*v*size,y+Math.sin(angle)*u*size+Math.cos(angle)*v*size],poly=(pts,color)=>F.polygon(c,pts.map(p=>at(...p)),color);
  poly([[0,0],[-17,-3.3],[-18,0],[-17,3.3]],P[3]);poly([[-1,0],[-17,-2.5],[-18,2]],P[1]);poly([[-1,0],[-17,-2.5],[-16,0]],P[0]);poly([[-2,1],[-17,2.5],[-18,0]],P[2]);
  poly([[-18,-1.5],[-21,-1.5],[-21,1.5],[-18,1.5]],'#263046');for(let i=0;i<3;i++)poly([[-18.5-i*.8,-1],[-19-i*.8,-1],[-18.5-i*.8,1]],'#708296');
  for(const [u,v,w,h] of [[-22,-1,3,1],[-22,1,3,1],[-22,0,1,1],[-19,0,1,1]]){const p=at(u,v);F.rect(c,p[0],p[1],w*size,h*size,P[2]);}
  if(grade===1)poly([[-17,0],[-12,-1.5],[-9,1],[-4,-1],[-11,2]],'#63CCFF');
  if(grade===2){poly([[-12,-2],[-14,-4],[-15,-1],[-13,0],[-15,1],[-14,4],[-12,2]],P[1]);F.rect(c,...at(-6,0),2,2,P[0]);}
  if(enhanced)poly([[-2,0],[-7,1],[-8,0]],P[0]);
 }
 // R16: a kunai whose target died mid-flight keeps flying to the last seen spot instead of vanishing
 // (target purged before its first render: fly along the hero's facing).
 const arrowAim=new WeakMap();
 function flightBodies(r){const s=C.spec(r);if(s?.index!==0)return [];return r.pendingStrikes.flatMap(p=>{
  if(p.type==='collectionBolt')return [{p,x:p.x,y:p.y,angle:Math.atan2(p.vy,p.vx),size:p.wing?.72:1.30,tail:p.wing?17:42}];
  if(p.type!=='collectionArrow')return [];const live=r.enemies.find(e=>e.id===p.targetId&&!e.dead&&e.hp>0);if(live)arrowAim.set(p,{x:live.x,y:live.y});if(!live&&!arrowAim.has(p)){const f=r.hero.facing||0,d0=p.in*RANGED_BOLT_SPEED;arrowAim.set(p,{x:p.x+Math.cos(f)*d0,y:p.y+Math.sin(f)*d0});}const e=live||arrowAim.get(p);if(!e)return [];const dx=e.x-p.x,dy=e.y-p.y,len=Math.hypot(dx,dy)||1,d=Math.min(len,p.in*RANGED_BOLT_SPEED);return [{p,x:e.x-dx/len*d,y:e.y-dy/len*d,angle:Math.atan2(dy,dx),size:1,tail:12}];
 });}
 C.on((r,e)=>{if(e.kind==='collectionKunaiHit')C.debris(r,e,'kunai-'+e.grade,palettes[e.grade],e.grade===1?'rotating':'gravity',e.grade===2?3:4);});
 const front=F.drawFront;F.drawFront=function(c,r){front(c,r);if(!C.live(r))return;const s=C.spec(r);if(!s)return;
  if(s.index===0){for(const b of flightBodies(r)){c.save();if(s.grade===1){c.save();c.globalAlpha*=.35*F.dim(r,b.x,b.y);kunai(c,b.x-Math.cos(b.angle)*8,b.y-Math.sin(b.angle)*8,b.angle,1,b.size,false);c.restore();}c.globalAlpha*=F.dim(r,b.x,b.y);kunai(c,b.x,b.y,b.angle,s.grade,b.size*(b.p.r7Enhanced?1.2:1),r.cards.includes('C01'));
    const tail=b.tail*Math.min(1,weaponCooldownDuration(r,'sword')/1.5)*(b.p.r7Second?.6:1)*(b.p.r7Enhanced?1.4:1);for(let i=0;i<3;i++){const d=23*b.size+tail*(.5+i*.6),dx=Math.cos(b.angle),dy=Math.sin(b.angle),x=b.x-dx*d,y=b.y-dy*d;F.polygon(c,[[x-dx*2-dy*.5,y-dy*2+dx*.5],[x+dx*2-dy*.5,y+dy*2+dx*.5],[x+dx*2+dy*.5,y+dy*2-dx*.5],[x-dx*2+dy*.5,y-dy*2-dx*.5]],palettes[s.grade][i+1]);}
    if(s.grade===1&&Math.floor(r.playtime*60)%3!==1){const dx=Math.cos(b.angle),dy=Math.sin(b.angle),x=b.x-dx*8,y=b.y-dy*8;C.zap(c,x-dy*6-dx*6,y+dx*6-dy*6,x+dy*6+dx*7,y-dx*6+dy*7,Math.floor(r.playtime*30),palettes[1]);}c.restore();
   }
   for(const e of r.enemies)if(!e.dead&&e.hp>0&&isRangedParalyzed(r,e)&&F.rng(e.id+Math.floor(r.playtime*30)*17)()>.45){c.save();c.globalAlpha*=F.dim(r,e.x,e.y);C.zap(c,e.x-12,e.y-12,e.x+11,e.y-2,e.id+Math.floor(r.playtime*30),palettes[1]);c.restore();}
  }
  for(const e of F.state(r).events){const age=r.playtime-e.t;if(e.line!==0||age<0)continue;c.save();c.globalAlpha*=F.dim(r,e.x,e.y);
   if(e.kind==='collectionLaunch'&&age<.08){for(const b of e.bodies){const d=12+age*20;C.zap(c,e.x,e.y,e.x+Math.cos(b.angle)*d,e.y+Math.sin(b.angle)*d,Math.floor(age*60),palettes[e.grade]);}}
   if(e.kind==='collectionKunaiHit'&&age<.15){const target=r.enemies.find(t=>t.id===e.unitId&&!t.dead&&t.hp>0);if(target)kunai(c,target.x+3,target.y-5,e.angle+.25,e.grade,e.wing?.72:e.grade===2?1.30:1,e.enhanced);
    if(e.grade===2)C.star(c,e.x,e.y,9*(1-age/.17),age*7,palettes[2],4);
    if(e.grade===1)AR98_HERO_LIGHTNING.star(c,e.x,e.y,9*(1-age/.17),Math.floor(age*60),5);
    if(e.hits[0]?.armor){C.crystal(c,e.x,e.y,10*(1-age/.15),e.angle,palettes[e.grade]);F.rect(c,e.x-1,e.y-10,2,16,palettes[e.grade][0]);}
   }c.restore();
  }
 };
 return {kunai,flightBodies,palettes};
})();
