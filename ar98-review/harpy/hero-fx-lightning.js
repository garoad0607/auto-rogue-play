// Native chain endpoints, decorative random walk, and live C19 anchors only.
window.AR98_HERO_LIGHTNING=(()=>{
 const F=AR98_HERO_FX,P=F.palettes.lightning,clamp=x=>Math.max(0,Math.min(1,x));
 let collecting=null;
 F.replaceHits(['lightning','splitLightning']);
 F.on((r,e)=>{if(collecting?.run===r&&e.kind==='hit'&&['lightning','splitLightning'].includes(e.variant))collecting.hits.push(e);});
 const native=lightningAttack;
 lightningAttack=function(r,...args){
  if(!F.enabled)return native.call(this,r,...args);
  const before=new Set(r.effects),parent=collecting,observed={run:r,hits:[]};collecting=observed;let result;
  try{result=native.call(this,r,...args);}finally{collecting=parent;}
  const fresh=r.effects.filter(f=>!before.has(f)),unpaired=observed.hits.slice();let index=0;
  for(const fx of fresh){
   if(!['bolt','c20Split'].includes(fx.type))continue;
   const tag=fx.type==='bolt'?'lightning':'splitLightning',at=unpaired.findIndex(h=>h.variant===tag&&h.x===fx.x&&h.y===fx.y);
   if(at<0)continue;const hit=unpaired.splice(at,1)[0];
   const first=fx.type==='bolt'&&index===0,hand=first?rangedSwingOrigin(r.hero,rev2FacingIndex(r.hero.attackFacing)):null;
   const event=F.emit(r,{kind:'lightning',variant:fx.type==='bolt'?'chain':'split',attackId:hit.attackId,x:fx.x,y:fx.y,x0:hand?.x??fx.x0,y0:hand?.y??fx.y0,angle:r.hero.attackFacing,hits:hit.hits,index,enhanced:r.cards.includes('C05')});
   F.claim(fx);if(event)F.debris(r,event,event.enhanced?1:0,'rotating',{count:r.settings.lowFx?1:event.enhanced?5:3,shape:'electric',palette:P});
   if(fx.type==='bolt')index++;
  }
  for(const fx of fresh)if(fx.name==='hero_lightning')F.claim(fx);
  return result;
 };
 const oldMarks=C19_MARK_VFX.drawMarks,oldBursts=C19_MARK_VFX.drawBursts;
 C19_MARK_VFX.drawMarks=function(c,r){if(!F.enabled)return oldMarks(c,r);};
 C19_MARK_VFX.drawBursts=function(c,r){if(!F.enabled)return oldBursts(c,r);};
 const oldSplit=C20_SPLIT_VFX.draw;
 C20_SPLIT_VFX.draw=function(c,e,...args){if(!F.handles(e))return oldSplit(c,e,...args);};
 function walk(x,y,x1,y1,seed,segments){
  const random=F.rng(seed),dx=x1-x,dy=y1-y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  const n=segments??Math.max(7,Math.ceil(len/(10+random()*3))),weights=Array.from({length:n},()=>.45+random()*1.6),sum=weights.reduce((a,b)=>a+b,0),amplitude=segments?Math.min(4,len*.20):Math.min(14,Math.max(8,len*.13));
  const points=[{x,y,w:2+random()*2}];let distance=0;
  for(let i=1;i<=n;i++){distance+=weights[i-1]/sum;const sign=(i%2?1:-1)*(random()<.22?-1:1),offset=i===n?0:sign*amplitude*(.6+random()*.4);
   points.push({x:i===n?x1:x+dx*distance+nx*offset,y:i===n?y1:y+dy*distance+ny*offset,w:2+random()*2});
  }
  return points;
 }
 // Separate miter-like segment faces preserve sharp corners; no broad smoothed ribbon.
 function channel(c,points,scale=1,palette=P){
  for(let k=3;k>=0;k--)for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/length,ny=(b.x-a.x)/length;
   const body=(a.w+b.w)*.5*scale,width=k===3?body+2:k===2?body+1:k===1?body:Math.min(2,1.2*scale),w=width/2;
   F.pixelPolygon(c,[[a.x+nx*w,a.y+ny*w],[b.x+nx*w,b.y+ny*w],[b.x-nx*w,b.y-ny*w],[a.x-nx*w,a.y-ny*w]],palette[k]);
  }
 }
 function star(c,x,y,size,frame,points=5){
  const radius=Math.min(10,size);
  for(let k=3;k>=0;k--){const vertices=[];for(let i=0;i<points*2;i++){const a=i*Math.PI/points+.13*frame,r=(i%2?.27:1)*radius*(.55+k*.15);vertices.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}F.pixelPolygon(c,vertices,P[k]);}
  F.rect(c,Math.round(x/2)*2-2,Math.round(y/2)*2-2,4,4,P[0]);
 }
 function charge(c,r,angle,origin){const hand=origin??rangedSwingOrigin(r.hero,rev2FacingIndex(angle)),frame=Math.floor(r.playtime*60);star(c,hand.x,hand.y,6,frame,4);
  for(let i=0;i<3;i++){const a=frame*.8+i*2.1;channel(c,walk(hand.x+Math.cos(a)*3,hand.y+Math.sin(a)*3,hand.x+Math.cos(a)*9,hand.y+Math.sin(a)*9,frame+i,2),.28,[P[1],P[2],P[2],P[3]]);}
 }
 function render(c,r,e,age,impacts=true){
  if(age<0||age>.26)return;
  const frame=Math.floor(age*30),seed=Math.round(e.t*1000+e.x*17+e.y*31)+frame*7919;
  const path=walk(e.x0,e.y0,e.x,e.y,seed),random=F.rng(seed+17),split=e.variant==='split';
  c.save();c.globalAlpha*=(path.some(p=>F.dim(r,p.x,p.y,24)<1)?.3:1)*Math.min(1,(.27-age)/.09);
  channel(c,path,split?.46:e.enhanced?1.16:1);
  // Fork density follows distance: long C14 hops get more kinks, not stretched segments.
  const forks=Math.min(4,Math.max(2,Math.floor(path.length/5))),nodes=path.slice(1,-1);
  for(let i=0;i<forks;i++){
   const p=nodes.splice(Math.floor(random()*nodes.length),1)[0];
   if(!p)continue;const a=random()*Math.PI*2,d=6+random()*14;
   channel(c,walk(p.x,p.y,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d,seed+i+1,2+i%2),.36*(1-age/.29),[P[2],P[2],P[2],P[3]]);
  }
  if(e.index===0&&!split&&age<2/60)charge(c,r,e.angle,{x:e.x0,y:e.y0});
  if(split&&impacts)star(c,e.x0,e.y0,age<.05?10:5,frame,4);
  // The target discharge exists from the actual damage tick, with no travel delay.
  if(impacts)star(c,e.x,e.y,(split?10:15)*(1-age/.31),frame,4+(e.hits[0]?.id%3||0));
  c.restore();
 }
 function marks(r){
  if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0||!r.cards.includes('C19'))return [];
  return r.enemies.filter(e=>!e.dead&&e.hp>0&&e.cardChargeUntil>r.playtime&&r.playtime>=(e.cardChargeVisualAt??0));
 }
 function crystals(c,e,time,amount=1,fade=1){
  const centreY=e.y-Math.min(30,(e.radius||12)+5),points=[];
  c.save();c.globalAlpha*=fade;
  for(let i=0;i<3;i++){const a=time*3+i*Math.PI*2/3,d=(17+Math.min(10,e.radius||12)*.3)*amount,x=e.x+Math.cos(a)*d,y=centreY+Math.sin(a)*d*.6;points.push([x,y]);
   for(let k=2;k>=0;k--){const w=(1+k*.5)*Math.max(.35,amount),h=(2+k)*Math.max(.35,amount);F.pixelPolygon(c,[[x,y-h],[x+w,y-1],[x,y+h],[x-w,y+1]],P[k===2?3:k===1?1:0]);}
  }
  if(amount>.6&&F.rng(Math.floor(time*30)*7919+e.id)()>.58)for(let i=0;i<2;i++)channel(c,walk(...points[i],...points[i+1],Math.floor(time*30)+e.id,2),.28,[P[1],P[2],P[2],P[3]]);
  c.restore();
 }
 const draw=F.draw;
 F.draw=function(c,r){
  draw(c,r);if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0)return;
  if(r.weapons.lightning&&r.cooldowns.lightning>0&&r.cooldowns.lightning<=2/60){const target=targetEnemies(r).sort((a,b)=>dist(a,r.hero)-dist(b,r.hero))[0];if(target&&dist(target,r.hero)<=260)charge(c,r,Math.atan2(target.y-r.hero.y,target.x-r.hero.x));}
 };
 const frontDim=(r,x,y)=>F.dim(r,x,y)*(Math.hypot(x-r.hero.x,y-r.hero.y)<36?.45:1);
 const front=F.drawFront;
 F.drawFront=function(c,r){
  front(c,r);if(!F.enabled||r.scene!=='COMBAT'||r.hero.hp<=0)return;
  for(const e of F.state(r).events){const age=r.playtime-e.t;
   if(e.kind==='lightning'&&age>=0&&age<.26){render(c,r,e,age,false);const split=e.variant==='split';c.save();c.globalAlpha*=frontDim(r,e.x,e.y)*Math.min(1,(.27-age)/.09);
    if(split)star(c,e.x0,e.y0,age<.05?10:5,Math.floor(age*30),4);
    star(c,e.x,e.y,(split?10:15)*(1-age/.31),Math.floor(age*30),4+(e.hits[0]?.id%3||0));c.restore();
   }
   if(e.kind==='charge'&&age>=0&&age<.26){const target=r.enemies.find(t=>t.id===e.unitId&&!t.dead&&t.hp>0);if(!target)continue;c.save();c.globalAlpha*=frontDim(r,target.x,target.y);
    if(age<.10)crystals(c,target,r.playtime,1-age/.10);else star(c,target.x,target.y-(target.radius||12),10*(1-(age-.10)/.16),Math.floor(age*60),5);c.restore();
   }
  }
  for(const e of marks(r)){c.save();c.globalAlpha*=frontDim(r,e.x,e.y);crystals(c,e,r.playtime,1,clamp((e.cardChargeUntil-r.playtime)/.25));c.restore();}
 };
 return {get enabled(){return F.enabled;},walk,channel,star,render,marks,crystals,charge};
})();
