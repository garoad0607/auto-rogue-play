// R7a rendering helpers: independent of simulation RNG and clocks.
const FX = {
 original: new URLSearchParams(location.search).get('fx')==='original'||new URLSearchParams(location.search).get('look')==='original',
 easeOutCubic:k=>1-(1-k)**3, easeInQuad:k=>k*k,
 phase(fx,life,peakAt=.25,holdUntil=.30){const p=1-Math.max(0,Math.min(1,fx.t/life));return {p,size:FX.easeOutCubic(Math.min(1,p/peakAt)),alpha:p<holdUntil?1:1-FX.easeInQuad((p-holdUntil)/(1-holdUntil)),flash:p*life<2/60?1:0};},
 rng(seed){let s=(seed*2654435761)>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
};
const GLOW_CACHE=new Map();
function glowSprite(color,r){r=[8,12,16,24,32].find(n=>n>=r)||32;const key=color+':'+r;if(GLOW_CACHE.has(key))return GLOW_CACHE.get(key);const c=document.createElement('canvas');c.width=c.height=r*2;const g=c.getContext('2d'),gr=g.createRadialGradient(r,r,0,r,r,r);gr.addColorStop(0,'#f7fbff');gr.addColorStop(.35,color);gr.addColorStop(1,color+'00');g.fillStyle=gr;g.fillRect(0,0,r*2,r*2);GLOW_CACHE.set(key,c);return c;}
function r7Crescent(ctx,fx,color,life,low){const q=FX.phase(fx,life),half=fx.halfArc||((fx.arc||Math.PI*.8)/2),r=fx.radius;ctx.save();ctx.translate(fx.x,fx.y);ctx.rotate((fx.angle||0)+q.p*Math.PI/18);ctx.globalAlpha*=q.alpha*(low?.5:1)*(fx.r7Second?.6:1);ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,-half,half);ctx.quadraticCurveTo(r*(.70+.25*q.p),0,Math.cos(-half)*r,Math.sin(-half)*r);ctx.fill();ctx.strokeStyle=q.flash?'#ffffff':'#e4f6ff';ctx.lineWidth=q.flash?3:1;ctx.beginPath();ctx.arc(0,0,r,-half,half);ctx.stroke();ctx.restore();}
const ENCHANTED_COLORS=[
 ['#B07AF0','#ffffff'],['#B07AF0','#ffffff'],['#B07AF0','#ffffff']
];
function drawEnchantElement(ctx,x,y,angle,grade,scale){
 const [edge,core]=ENCHANTED_COLORS[grade];
 if(grade!==1){
  drawShockArc(ctx,x,y,angle,scale,edge,core);
  return;
 }
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 for(let i=0;i<3;i++){
  const offset=(i-1)*9;
  ctx.beginPath();
  ctx.moveTo(-10,offset-4);
  ctx.quadraticCurveTo(0,offset-9,13-i*3,offset-2);
  ctx.quadraticCurveTo(6,offset+1,-7,offset+5);
  ctx.closePath();
  ctx.fillStyle=core;ctx.fill();
  ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#B07AF0';ctx.fillRect(15-i*3,offset-2,3,2);
 }
 ctx.restore();
}
function drawEnchantedImpact(ctx,fx,grade){
 const life=clamp(fx.t/.26,0,1);
 const [edge]=ENCHANTED_COLORS[grade];
 const strength=fx.triggered?1.45:1;
 const spread=(8+(1-life)*24)*strength;
 ctx.save();
 ctx.globalAlpha=life;
 ctx.translate(fx.x,fx.y);
 for(let i=0;i<(ctx.ar98LowFx?3:6);i++){
  const angle=fx.angle+i*Math.PI/3;
  const reach=spread*(i%2===0?1:.68);
  drawEnchantElement(ctx,Math.cos(angle)*reach,Math.sin(angle)*reach,angle,grade,(.43*life+.2)*strength);
 }
 ctx.fillStyle=grade===2?edge:'#fff2cc';
 ctx.globalAlpha=life*life;
 ctx.beginPath();ctx.arc(0,0,5*life*strength,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function ar98DrawCollectionAttacks(ctx,run){
 for(const enemy of targetEnemies(run)){
  if(!isRangedParalyzed(run,enemy))continue;
  const radius=(enemy.radius||8)+4;
  ctx.save();ctx.translate(enemy.x,enemy.y+4);
  ctx.scale(radius/12,1);
  const pulse=Math.sin(run.playtime*24);
  ctx.globalAlpha=.83+pulse*.15;
  drawShockArc(ctx,0,-6,pulse*.28,.65);
  drawShockArc(ctx,0,6,Math.PI+pulse*.28,.55);
  ctx.restore();
 }
 const spec=conversionDevSpec(run);
 if(!spec)return;
 if(!FX.original)r7DrawPreparation(ctx,run,spec);
 if(spec.index===3){
  for(const enemy of targetEnemies(run)){
   if(!(enemy.enchantedMarkUntil>run.playtime))continue;
   ctx.save();
   ctx.translate(enemy.x,enemy.y-(enemy.radius||12)-10);
   ctx.rotate(Math.PI/4);
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][0];ctx.lineWidth=2;
   ctx.strokeRect(-4,-4,8,8);
   ctx.restore();
  }
  for(const strike of run.pendingStrikes){
   if(strike.type!=='collectionEnchantedWindup'||!FX.original)continue;
   ctx.save();
   ctx.translate(run.hero.x,run.hero.y);ctx.rotate(strike.angle);
   ctx.beginPath();ctx.moveTo(0,0);
   const halfArc=strike.halfArc??SWORD_HALF_ARC;
   ctx.arc(0,0,strike.radius,-halfArc,halfArc);
   ctx.closePath();
   const [edge,core]=ENCHANTED_COLORS[spec.grade];
   ctx.fillStyle=core+'33'; // Outline only: no persistent filled floor sector.
   ctx.strokeStyle=core;ctx.lineWidth=spec.grade===2?5:2;ctx.stroke();
   if(spec.grade===2){
    ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.stroke();
   }
   ctx.restore();
  }
 }
 const shield=run.hero.meleeShield;
 if(shield?.until>run.playtime&&shield.points>0){
  ctx.save();
  ctx.strokeStyle='#8ce8ff';
  ctx.globalAlpha=.7*Math.min(1,(shield.until-run.playtime)*4);
  ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(run.hero.x,run.hero.y-9,28,0,Math.PI*2);ctx.stroke();
  ctx.restore();
 }
 const rings=[...run.pendingStrikes.filter(p=>p.type==='collectionBurst'&&p.in<=RANGED_MAGIC_IMPACT_DELAY),...run.effects.filter(fx=>fx.type==='collectionPulse')];
 const scale=run.cards.includes('C02')?1.2:1;
 const sparks=run.cards.includes('C01');
 for(const ring of rings){
  drawEnergyBall(ctx,ring,run.playtime,scale,sparks);
  if(!FX.original&&ring.type==='collectionBurst'){ctx.save();ctx.globalAlpha=run.settings.lowFx?.175:.35;ctx.strokeStyle=spec.color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ring.x-6,ring.y);ctx.lineTo(ring.x+6,ring.y);ctx.moveTo(ring.x,ring.y-6);ctx.lineTo(ring.x,ring.y+6);ctx.stroke();ctx.restore();continue;}
  const warning=ring.type==='collectionBurst';
  if(warning&&spec.index===1&&spec.grade===2){
   const height=130*clamp(ring.in/RANGED_MAGIC_IMPACT_DELAY,0,1);
   drawStarlightDrop(ctx,ring.x,ring.y-height,scale);
   if(sparks)drawMagicSparks(ctx,ring.x,ring.y-height-13*scale,15*scale,run.playtime);
  }
  if(warning&&spec.index===1&&spec.grade===1){
   const charge=1-clamp(ring.in/RANGED_MAGIC_IMPACT_DELAY,0,1);
   const radius=(5+8*charge)*scale;
   const glow=ctx.createRadialGradient(ring.x,ring.y,0,ring.x,ring.y,radius);
   glow.addColorStop(0,'#e6fcff');
   glow.addColorStop(.45,spec.color);
   glow.addColorStop(1,'transparent');
   ctx.save();
   ctx.fillStyle=glow;
   ctx.beginPath();ctx.arc(ring.x,ring.y,radius,0,Math.PI*2);ctx.fill();
   ctx.restore();
   if(sparks)drawMagicSparks(ctx,ring.x,ring.y,radius,run.playtime);
  }
  ctx.save();
  ctx.globalAlpha=warning?.55:Math.max(0,ring.t/.26);
  ctx.strokeStyle=spec.color;ctx.lineWidth=spec.grade+2;
  ctx.beginPath();ctx.arc(ring.x,ring.y,ring.radius,0,Math.PI*2);ctx.stroke();
  if(!warning&&spec.grade===2){
   ctx.beginPath();ctx.arc(ring.x,ring.y,ring.radius*.72,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
 }
 for(const fx of run.effects){
  if(fx.t<=0)continue;
  if(fx.type==='collectionEnchantedHit'){
   drawEnchantedImpact(ctx,fx,spec.grade);
   continue;
  }
  if(fx.type==='collectionEnchantedSlash'){
   if(!FX.original){r7Crescent(ctx,fx,spec.color,.26,run.settings.lowFx);if(spec.grade===2||fx.r7Empowered)r7Crescent(ctx,{...fx,radius:fx.radius*.88},spec.color,.26,run.settings.lowFx);r7SlashSpark(ctx,fx,spec,run.settings.lowFx);continue;}
   ctx.save();
   ctx.translate(fx.x,fx.y);
   ctx.rotate(fx.angle);
   ctx.globalAlpha=clamp(fx.t/.26,0,1);
   ctx.lineCap='round';
   ctx.beginPath();
   const slashLife=clamp(fx.t/.26,0,1);
   const halfArc=(fx.halfArc??SWORD_HALF_ARC)*(.3+.7*slashLife);
   ctx.arc(0,0,fx.radius,-halfArc,halfArc);
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][0];
   ctx.lineWidth=2+5*slashLife;
   ctx.stroke();
   ctx.strokeStyle=ENCHANTED_COLORS[spec.grade][1];
   ctx.lineWidth=3;
   ctx.stroke();
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionMeleeWave'){
   drawMeleeMagicWave(ctx,fx);
   continue;
  }
  if(fx.type==='collectionMagicShockwave'){
   const life=clamp(fx.t/.26,0,1);
   ctx.save();
   ctx.globalAlpha=life;
   ctx.strokeStyle=spec.color;
   ctx.lineWidth=2.5;
   const progress=1-life*life;
   for(const shard of fx.fragments??[]){
    const x=shard.x+(shard.toX-shard.x)*progress;
    const y=shard.y+(shard.toY-shard.y)*progress;
    ctx.beginPath();
    ctx.moveTo(x-(shard.toX-shard.x)*.13,y-(shard.toY-shard.y)*.13);
    ctx.lineTo(x,y);
    ctx.stroke();
   }
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionCenterFlash'){
   const life=clamp(fx.t/.20,0,1);
   ctx.save();
   ctx.translate(fx.x,fx.y);
   ctx.globalAlpha=life;
   ctx.fillStyle='#ffffff';
   for(let i=0;i<(ctx.ar98LowFx?4:8);i++){
    ctx.beginPath();
    ctx.moveTo(0,-4);
    ctx.lineTo((i%2===0?31:20)*(1.23-life*.23),0);
    ctx.lineTo(0,4);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Math.PI/4);
   }
   ctx.beginPath();ctx.arc(0,0,8*life,0,Math.PI*2);ctx.fill();
   ctx.restore();
   continue;
  }
  if(fx.type==='collectionMagicImpact'){
   drawMagicImpact(ctx,fx,spec);
   continue;
  }
  if(fx.type!=='collectionRareImpact')continue;
  const progress=1-fx.t/.18;
  ctx.save();ctx.globalAlpha=1-progress;
  for(let i=0;i<(ctx.ar98LowFx?2:4);i++){
   const angle=i*Math.PI/2+progress*.35;
   const radius=6+progress*16;
   drawShockArc(ctx,fx.x+Math.cos(angle)*radius,fx.y+Math.sin(angle)*radius,angle,.55);
  }
  ctx.restore();
 }
 for(const arrow of run.pendingStrikes){
  if(arrow.type==='collectionBolt'){
   if(!FX.original){ctx.save();ctx.translate(arrow.x,arrow.y);ctx.rotate(Math.atan2(arrow.vy,arrow.vx));r7Kunai(ctx,spec.grade,arrow.r7Second?.6:1,arrow.r7Enhanced,run.settings.lowFx);ctx.restore();continue;}
   ctx.save();
   ctx.translate(arrow.x,arrow.y);
   ctx.rotate(Math.atan2(arrow.vy,arrow.vx));
   if(arrow.wing)ctx.scale(.84,.84);
   // Keep the blade tip aligned with the projectile's collision point.
   ctx.strokeStyle='#261d29';
   ctx.lineWidth=1.4;
   ctx.beginPath();
   ctx.moveTo(0,0);
   ctx.lineTo(-10,-5);
   ctx.lineTo(-14,-2);
   ctx.lineTo(-14,2);
   ctx.lineTo(-10,5);
   ctx.closePath();
   ctx.fillStyle='#FFD54A';
   ctx.fill();
   ctx.stroke();
   ctx.fillStyle='#9d562f';
   ctx.fillRect(-19,-1.5,5,3);
   ctx.strokeStyle='#FFD54A';
   ctx.beginPath();
   ctx.arc(-21,0,2.5,0,Math.PI*2);
   ctx.stroke();
   ctx.restore();
   continue;
  }
  if(arrow.type!=='collectionArrow')continue;
  const target=run.enemies.find(enemy=>enemy.id===arrow.targetId&&!enemy.dead&&enemy.hp>0);
  if(!target)continue;
  const dx=target.x-arrow.x,dy=target.y-arrow.y;
  const length=Math.hypot(dx,dy)||1;
  const x=target.x-dx/length*Math.min(length,arrow.in*540);
  const y=target.y-dy/length*Math.min(length,arrow.in*540);
  if(!FX.original){ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));r7Kunai(ctx,spec.grade,arrow.r7Second?.6:1,arrow.r7Enhanced,run.settings.lowFx);ctx.restore();continue;}
  ctx.save();
  ctx.strokeStyle=arrow.kind==='burst'?'#ffd98f':spec.grade===1?'#c5a6ff':spec.color;
  ctx.lineWidth=3+spec.grade+(arrow.kind==='burst'?2:0);
  ctx.strokeStyle='#FFD54A';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x-dx/length*18,y-dy/length*18);ctx.lineTo(x,y);ctx.stroke();
  ctx.restore();
 }
}

// Conservative opacity cap across the whole collection layer also covers every
// pixel within 24px of the feet, including waves whose centers are far away.
function drawCollectionAttacks(ctx,run){
 const cap=run.settings.lowFx?.225:.45;
 const proxy=new Proxy(ctx,{get(o,k){if(k==='ar98LowFx')return !!run.settings.lowFx;const v=o[k];return typeof v==='function'?v.bind(o):v;},set(o,k,v){o[k]=k==='globalAlpha'?Math.min(cap,v):v;return true;}});
 ctx.save();ctx.globalAlpha=cap;try{ar98DrawCollectionAttacks(proxy,run);}finally{ctx.restore();}
}
function ar98DrawCombatFx(ctx,run){
 const low=run.settings.lowFx;
 for(const fx of run.effects){
  if(!['ar98Hit','ar98Dust','ar98Muzzle'].includes(fx.type)||fx.t>fx.life)continue;
  const p=clamp(1-fx.t/fx.life,0,1);
  ctx.save();ctx.translate(fx.x,fx.y);ctx.globalAlpha=(FX.original?1-p:FX.phase(fx,fx.life).alpha)*(low?.5:1);
  if(fx.type==='ar98Muzzle'){ctx.globalAlpha=Math.min(.45,ctx.globalAlpha);ctx.fillStyle=fx.color;ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();}
  else {
   if(!FX.original&&fx.type==='ar98Hit')r7HitShape(ctx,fx,p,low);
   const dust=fx.type==='ar98Dust',n=(dust?6:fx.strong?8:4)/(low?2:1);
   ctx.fillStyle=fx.strong&&p>.33?'#FFD54A':'#ffffff';
   if((FX.original||dust||fx.family!==0)&&(dust||p*fx.life<.12))for(let i=0;i<n;i++){const a=i*Math.PI*2/n+(fx.x+fx.y)*.01,d=(dust?22:14)*p;ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d-(dust?p*10:0),2,2);}
   if(fx.strong){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,18*p,0,Math.PI*2);ctx.stroke();}
  }ctx.restore();
 }
}

{
 const impact=drawMagicImpact,wave=drawMeleeMagicWave,ball=drawEnergyBall;
 drawEnergyBall=function(ctx,s,time,scale,sparks){if(FX.original)return ball(ctx,s,time,scale,sparks);const b=s.energyBall;if(!b?.origin)return;const t=clamp((time-b.launchAt)/ENERGY_BALL_FLIGHT,0,1);ctx.save();for(let i=ctx.ar98LowFx?1:3;i>=0;i--){const u=Math.max(0,t-i*.055),x=b.origin.x+(s.x-b.origin.x)*u,y=b.origin.y+(s.y-b.origin.y)*u-180*u*(1-u),r=(12-i*2)*scale;ctx.globalAlpha=(1-i*.23)*(ctx.ar98LowFx?.5:1);ctx.drawImage(glowSprite('#be9bff',16),x-r,y-r*.55,r*2,r*1.1);}ctx.restore();};
 drawMagicImpact=function(ctx,f,spec){if(FX.original)return impact(ctx,f,spec);const q=FX.phase(f,.26);ctx.save();ctx.globalAlpha=q.alpha*(ctx.ar98LowFx?.5:1);ctx.strokeStyle=q.flash?'#ffffff':spec.color;ctx.lineWidth=1+3*(1-q.p);ctx.beginPath();ctx.arc(f.x,f.y,Math.max(1,f.radius*q.size),0,Math.PI*2);ctx.stroke();if(q.flash)ctx.drawImage(glowSprite(spec.color,12),f.x-12,f.y-12);for(let i=0;i<(ctx.ar98LowFx?3:5);i++){const a=i*Math.PI*2/5,r=8+q.p*24;ctx.fillStyle=spec.color;ctx.fillRect(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,2,2);}ctx.restore();};
 drawMeleeMagicWave=function(ctx,f){if(FX.original)return wave(ctx,f);const q=FX.phase(f,MELEE_MAGIC_WAVE_DURATION);ctx.save();ctx.globalAlpha=q.alpha*(ctx.ar98LowFx?.5:1);ctx.strokeStyle=q.flash?'#ffffff':f.grade?'#ffb65a':'#73e9ed';ctx.lineWidth=1+3*(1-q.p);for(let j=0;j<(f.grade===2?2:1);j++){const k=FX.easeOutCubic(clamp((q.p-j*.06/MELEE_MAGIC_WAVE_DURATION)/.4,0,1));ctx.beginPath();for(let i=0;i<=60;i++){const a=i*Math.PI/30,r=f.radius*k+(f.grade?Math.sin(i*2.7)*3:Math.sin(i*2.4)*2);ctx.lineTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);}ctx.stroke();}ctx.restore();};
}

function r7Kunai(ctx,grade,alpha=1,enhanced=false,low=false){
 ctx.save();ctx.globalAlpha*=alpha*(low?.5:1);if(enhanced)ctx.scale(1.3,1.3);
 ctx.strokeStyle='#FFD54A';ctx.lineWidth=1;
 for(let i=0;i<=(low?Math.floor(grade/2):grade);i++){ctx.beginPath();ctx.moveTo(-18,-i*2);ctx.lineTo(-18-(12+i*4)*(enhanced?1.5:1),-i*2);ctx.stroke();}
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-6,-2.5);ctx.lineTo(-12,0);ctx.lineTo(-6,2.5);ctx.closePath();ctx.fillStyle=enhanced?'#ffffff':'#e5f4ef';ctx.fill();ctx.strokeStyle='#665326';ctx.stroke();ctx.strokeStyle='#FFD54A';ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-17,0);ctx.stroke();ctx.beginPath();ctx.arc(-18.5,0,1.5,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function r7StampKunaiHit(run,target,p,angle){
 if(FX.original)return;const fx=run.effects.find(f=>f.type==='ar98Hit'&&f.unitId===target.id&&target.ar98HitAt===run.playtime);
 if(fx){fx.angle=angle;fx.r7Enhanced=!!p.r7Enhanced;target.ar98HitAngle=angle;}
}
function r7HitShape(ctx,fx,p,low){
 const age=p*fx.life,tag=fx.tag||'';ctx.save();ctx.rotate(fx.angle||0);ctx.strokeStyle=fx.color||'#c8ecff';ctx.lineWidth=1.5;
 if(fx.family===0&&tag==='collectionArrowHit'){
  if(age<.1)r7Kunai(ctx,fx.grade,1,fx.r7Enhanced);
  const count=3+(fx.grade||0),n=low?Math.ceil(count/2):count;
  for(let i=0;i<n;i++){const a=(i/Math.max(1,n-1)-.5)*1.1,d=3+age*110;ctx.beginPath();ctx.moveTo(Math.cos(a)*d,Math.sin(a)*d);ctx.lineTo(Math.cos(a)*(d+5),Math.sin(a)*(d+5));ctx.stroke();}
  if(fx.grade===2&&age<.12){ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();}
 }else if(fx.family===2&&age<.1){
  if(fx.grade===0){for(let i=0;i<(low?2:3);i++){ctx.beginPath();ctx.moveTo(-8,i*4-4);ctx.lineTo(-2,i*4-7);ctx.lineTo(2,i*4-1);ctx.lineTo(9,i*4-4);ctx.stroke();}}
  else {ctx.strokeStyle='#ff9a3c';for(let i=0;i<(low?2:4);i++){const x=(i-1.5)*5;ctx.beginPath();ctx.moveTo(x,4);ctx.quadraticCurveTo(x-4,-2,x+2,-9-age*30);ctx.stroke();}}
 }else if(fx.family===3){ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.moveTo(0,-10);ctx.lineTo(0,10);ctx.stroke();}
 else if(tag==='sword'){for(let i=0;i<2;i++){ctx.beginPath();ctx.moveTo(-8,i*4);ctx.lineTo(8,i*4);ctx.stroke();}}
 else {ctx.beginPath();ctx.arc(0,0,3+9*p,0,Math.PI*2);ctx.stroke();}ctx.restore();
}

{
 const storm=drawFinisherStorm,fire=drawFinisherFire;
 drawFinisherStorm=function(ctx,r,age,index,low){if(FX.original)return storm(ctx,r,age,index,low);r7Crescent(ctx,{x:0,y:0,radius:r,angle:(index||0)*.18,t:(1-age)*.3,arc:110*Math.PI/180},'#c8ecff',.3,low);};
 drawFinisherFire=function(ctx,r,age,low){if(FX.original)return fire(ctx,r,age,low);for(let j=0;j<2;j++){ctx.save();ctx.globalAlpha*=j?.65:1;drawSkillFlameCone(ctx,{x:0,y:0,angle:0,t:(1-clamp(age-j*.08,0,1))*.45},low);ctx.restore();}if(age<2/60){ctx.save();ctx.fillStyle='#fffbd7';ctx.beginPath();ctx.arc(r,0,9,0,Math.PI*2);ctx.fill();ctx.restore();}};
}

function r7Star(ctx,x,y,r,color){
 ctx.save();ctx.translate(x,y);ctx.fillStyle=color;ctx.beginPath();
 for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,k=i%2?r*.25:r;ctx.lineTo(Math.cos(a)*k,Math.sin(a)*k);}ctx.closePath();ctx.fill();ctx.restore();
}
function r7DrawPreparation(ctx,run,spec){
 const low=run.settings.lowFx,hero=run.hero;
 ctx.save();ctx.globalAlpha*=low?.5:1;
 if(spec.index<2){
  const swing=hero.offhandSwing,age=run.playtime-(swing?.at??-10);
  if(age>=0&&age<RANGED_SWING.windup){
   const p=age/RANGED_SWING.windup,{x,y}=rangedSwingOrigin(hero,swing.direction);
   if(spec.index===0){
    ctx.save();ctx.translate(x,y);ctx.rotate(hero.attackFacing);r7Kunai(ctx,spec.grade);
    ctx.strokeStyle='#f7fbff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17+17*p,-2);ctx.lineTo(-13+13*p,0);ctx.stroke();
    if(spec.grade===2&&age>=RANGED_SWING.windup-.06)for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(10*Math.cos(i*RANGED_SPREAD),10*Math.sin(i*RANGED_SPREAD));ctx.stroke();}ctx.restore();
   }else if(spec.grade===2){r7Star(ctx,hero.x,hero.y-60,4+5*Math.sin(p*Math.PI),spec.color);}
   else {const r=12-7*p;ctx.drawImage(glowSprite(spec.color,16),x-r,y-r,r*2,r*2);}
  }
  // Rare and legendary flights use the same existing impact countdown.
  if(spec.index===1&&spec.grade>0)for(const s of run.pendingStrikes){
   if(s.type!=='collectionBurst')continue;
   const age=RANGED_MAGIC_IMPACT_DELAY-s.in;if(age<RANGED_SWING.windup)continue;
   const u=clamp((age-RANGED_SWING.windup)/ENERGY_BALL_FLIGHT,0,1),origin=rangedSwingOrigin(hero,swing?.direction??rev2FacingIndex(hero.attackFacing));
   const x=origin.x+(s.x-origin.x)*u,y=origin.y+(s.y-origin.y)*u-180*u*(1-u);
   if(spec.grade===1){ctx.drawImage(glowSprite(spec.color,12),x-10,y-10,20,20);for(let i=0;i<(low?1:2);i++){const a=run.playtime*14+i*Math.PI;ctx.fillStyle=spec.color;ctx.fillRect(x+Math.cos(a)*13,y+Math.sin(a)*7,2,2);}}
   else {const sy=s.y-130*(1-u);ctx.strokeStyle=spec.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(s.x+15*(1-u),sy-20);ctx.lineTo(s.x,sy);ctx.stroke();r7Star(ctx,s.x,sy,8,spec.color);}
  }
 }else if(spec.index===2){
  const age=run.playtime-(hero.meleeMagicSlam?.at??-10);
  if(age>=0&&age<MELEE_MAGIC_SLAM_DELAY){const p=age/MELEE_MAGIC_SLAM_DELAY;
   if(spec.grade===0)for(let i=0;i<(low?2:3);i++){const a=i*Math.PI*2/3,r=28-14*p,x=hero.x+Math.cos(a)*r,y=hero.y-14+Math.sin(a)*r*.5;ctx.strokeStyle=spec.color;ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x,y-4);ctx.lineTo(x+2,y+3);ctx.lineTo(x+6,y-2);ctx.stroke();}
   else {ctx.fillStyle='#ffd36c';for(let i=0;i<(low?2:4);i++)ctx.fillRect(hero.x+(i-1.5)*9,hero.y-4-18*p,2,3);if(spec.grade===2){ctx.strokeStyle='#ff9a3c';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(hero.x,hero.y-20,19,27,0,0,Math.PI*2);ctx.stroke();}}
  }
 }else for(const s of run.pendingStrikes){
  if(s.type!=='collectionEnchantedWindup')continue;const p=clamp(1-s.in/ENCHANTED_SLASH_WARNING,0,1);
  ctx.save();ctx.translate(hero.x,hero.y-18);ctx.rotate(s.angle);ctx.strokeStyle=spec.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(9+22*p,0);ctx.lineTo(16+22*p,0);ctx.stroke();r7Star(ctx,38,0,2+4*p,'#f7fbff');ctx.restore();
 }
 ctx.restore();
}
function r7SlashSpark(ctx,fx,spec,low){
 if(spec.grade!==1&&!fx.r7Empowered)return;const q=FX.phase(fx,.26);ctx.save();ctx.globalAlpha*=q.alpha*(low?.5:1);
 const a=(fx.angle||0)+(fx.halfArc||SWORD_HALF_ARC)*(.5-q.p);
 if(spec.grade===1||q.flash)r7Star(ctx,fx.x+Math.cos(a)*fx.radius,fx.y+Math.sin(a)*fx.radius,q.flash?6:3,'#f7fbff');ctx.restore();
}
{
 const combat=ar98DrawCombatFx,magic=drawMagicImpact,melee=drawMeleeMagicWave,thunder=drawFinisherThunder;
 ar98DrawCombatFx=function(ctx,run){combat(ctx,run);if(FX.original)return;for(const f of run.effects){if(f.type!=='r7BluePop'||f.t<=0)continue;const q=FX.phase(f,.15);ctx.save();ctx.globalAlpha=q.alpha*(run.settings.lowFx?.5:1);ctx.strokeStyle='#71ddff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(f.x,f.y,3+9*q.size,0,Math.PI*2);ctx.stroke();ctx.restore();}};
 drawMagicImpact=function(ctx,f,spec){magic(ctx,f,spec);if(FX.original||spec.grade!==2)return;const age=.26-f.t,p=clamp(age/.2,0,1);ctx.save();ctx.globalAlpha*=Math.max(0,1-p)*(ctx.ar98LowFx?.5:1);
  for(let i=0;i<(ctx.ar98LowFx?3:5);i++){const a=i*Math.PI*2/5,r=5+age*100;r7Star(ctx,f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,3,spec.color);}
  if(age<.2)for(let i=0;i<(ctx.ar98LowFx?2:3);i++){ctx.fillStyle=spec.color;ctx.fillRect(f.x+(i-1)*9,f.y-10+18*p,2,2);}ctx.restore();};
 drawMeleeMagicWave=function(ctx,f){melee(ctx,f);if(FX.original)return;const q=FX.phase(f,MELEE_MAGIC_WAVE_DURATION),r=f.radius*FX.easeOutCubic(clamp(q.p/.4,0,1));ctx.save();ctx.globalAlpha*=q.alpha*(ctx.ar98LowFx?.5:1);ctx.strokeStyle=f.grade?'#ffd36c':'#73e9ed';ctx.lineWidth=1;
  for(let i=0;i<(ctx.ar98LowFx?2:4);i++){const a=i*Math.PI/2+q.p*5;ctx.save();ctx.translate(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);ctx.rotate(a);ctx.beginPath();ctx.moveTo(-5,-3);ctx.lineTo(-1,2);ctx.lineTo(2,-2);ctx.lineTo(6,3);ctx.stroke();ctx.restore();}ctx.restore();};
 drawFinisherThunder=function(ctx,age,low){thunder(ctx,age,low);if(FX.original)return; // age is normalized to the existing finisher lifetime (.58s).
  const elapsed=age*.58;if(elapsed>=.2)return;ctx.save();ctx.globalAlpha*=Math.max(0,1-elapsed/.2)*(low?.5:1);ctx.strokeStyle='#929ca5';ctx.lineWidth=1.5;for(let i=0;i<3;i++){const a=i*Math.PI*2/3;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*11,Math.sin(a)*7);ctx.lineTo(Math.cos(a+.2)*21,Math.sin(a+.2)*13);ctx.lineTo(Math.cos(a)*32,Math.sin(a)*20);ctx.stroke();}ctx.restore();};
}

function r7DeathFlashReady(fx){
 const type=fx.unitType||'';
 const key=type==='VOID_LORD'?'voidlord':type==='BOSS_WATCHER'?'watcher':type.startsWith('ELITE_OGRE')?'ogre':type.startsWith('SKELETON')?'wraith':type.startsWith('IMP_')||type==='SUMMON_IMP'?'imp':type.startsWith('BAT')?'bat':'slime';
 return !!(ART[key]?.complete&&ART[key].naturalWidth>0);
}

// R9 stat-card decoration. Weak state is neither serialized nor simulation RNG.
const R9_STATE=new WeakMap();
function r9Emit(run,kind,life,data={}){if(!FX.original)ar98AddFx(run,{type:'r9Stat',kind,t:life,life,x:run.hero.x,y:run.hero.y,...data});}
function r9CardAcquire(run,id){if(['C10','C11','C12','C16'].includes(id))r9Emit(run,id,id==='C10'?.5:id==='C12'?.3:.4,{angle:run.hero.moveFacing||0});}
function r9Update(run){
 if(FX.original)return;
 const now=run.playtime,h=run.hero,active=rageActive(run),ready=cardState(run).shieldReadyAt;
 let s=R9_STATE.get(run);if(!s){s={rage:false,nextTrail:now,shield:ready,attack:0};R9_STATE.set(run,s);}
 if(active!==s.rage)r9Emit(run,active?'rageStart':'rageEnd',.3);
 if(run.cards.includes('C24')&&s.shield>0&&s.shield<=now&&s.shield>(s.last||0))r9Emit(run,'shieldReady',.3);
 if(h.moving&&run.cards.includes('C12')&&now>=s.nextTrail){r9Emit(run,'trail',.2,{angle:h.moveFacing||0});s.nextTrail=now+.15;}
 s.attack=h.attackAnim;s.rage=active;s.shield=ready;s.last=now;
}
function r9Hex(ctx,x,y,r){ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.stroke();}
function r9Shield(ctx,run,fx){
 const age=(fx.life|| (fx.radius===32?.25:.45))-fx.t,q=FX.phase({t:Math.max(0,.4-age)},.4),r=fx.radius;
 ctx.save();ctx.globalAlpha=q.alpha*(run.settings.lowFx?.5:1);ctx.strokeStyle='#9fecff';ctx.lineWidth=2;
 if(age<.28){const scale=.7+.3*FX.easeOutCubic(Math.min(1,age/.08));if(age<.08)r9Hex(ctx,fx.x,fx.y,r*scale);else for(let j=0;j<6;j++){const a=j*Math.PI/3,b=a+Math.PI/3,d=(age-.08)/.2*10;ctx.beginPath();ctx.moveTo(fx.x+Math.cos(a)*(r+d),fx.y+Math.sin(a)*(r+d));ctx.lineTo(fx.x+Math.cos(b)*(r+d),fx.y+Math.sin(b)*(r+d));ctx.stroke();}ctx.strokeStyle='#ffffff';for(let i=0;i<3;i++){const dx=(i-1)*r*.3,spread=Math.max(0,age-.08)*30;ctx.beginPath();ctx.moveTo(fx.x+dx,fx.y-r*.5-spread);ctx.lineTo(fx.x+dx+4,fx.y);ctx.lineTo(fx.x+dx-3,fx.y+r*.4+spread);ctx.stroke();}}
 ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.font='bold 12px system-ui';if(age<.4)ctx.fillText('막음',fx.x,fx.y-30-8*q.p);ctx.restore();
}
function r9RegenFlight(ctx,run,fx){
 const p=clamp((fx.life-fx.t)/.25,0,1),n=run.settings.lowFx?2:3;
 ctx.save();ctx.globalAlpha=(run.settings.lowFx?.5:1)*FX.phase({t:1-p},1).alpha;ctx.fillStyle='#6ee7a0';
 for(let i=0;i<n;i++){const x=fx.r9Source.x+(run.hero.x-fx.r9Source.x)*p+Math.sin(p*Math.PI)*(i-1)*14,y=fx.r9Source.y+(run.hero.y-fx.r9Source.y)*p-Math.sin(p*Math.PI)*22;ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();}ctx.restore();
}
function r9Draw(ctx,run){
 if(FX.original)return;
 const h=run.hero,low=run.settings.lowFx,def=run.cards.includes('C16')||run.cards.includes('C11');
 ctx.save();ctx.lineWidth=1;
 if(def&&h.hitFlash>.03){ctx.globalAlpha=(run.cards.includes('C16')?.7:.5)*(low?.5:1);ctx.strokeStyle='#9fecff';r9Hex(ctx,h.x,h.y,20);}
 if(rageActive(run)){ctx.globalAlpha=(.25+.1*Math.sin(run.playtime*Math.PI*2/1.2))*(low?.5:1);ctx.strokeStyle='#ffb347';const g=glowSprite('#ffb347',24);ctx.save();ctx.globalAlpha*=.25;ctx.drawImage(g,h.x-20,h.y-25,40,50);ctx.restore();ctx.beginPath();ctx.ellipse(h.x,h.y,15,23,0,0,Math.PI*2);ctx.stroke();}
 for(const f of run.effects){if(f.type!=='r9Stat')continue;const q=FX.phase(f,f.life),age=f.life-f.t;ctx.save();ctx.globalAlpha=q.alpha*(low?.5:1)*.7;ctx.strokeStyle='#9fecff';ctx.lineWidth=2;
 if(['C11','C16','shieldReady'].includes(f.kind)){if(f.kind!=='C11'||!run.cards.includes('C16')){r9Hex(ctx,h.x,h.y,26);if(f.kind==='C16'){ctx.globalAlpha*=.5;r9Hex(ctx,h.x,h.y,30);}}}
 else if(f.kind==='C10'){ctx.strokeStyle='#6ee7a0';ctx.lineWidth=3-2*q.p;ctx.beginPath();ctx.ellipse(f.x,f.y+14,10+30*FX.easeOutCubic(q.p),(10+30*FX.easeOutCubic(q.p))*.4,0,0,Math.PI*2);ctx.stroke();ctx.font='12px system-ui';ctx.fillStyle='#6ee7a0';for(let i=0;i<(low?2:3);i++)ctx.fillText('+',f.x+(i-1)*10,f.y-15-20*q.p);}
 else if(f.kind==='C12'||f.kind==='trail'){ctx.translate(f.x,f.y+14);ctx.rotate(f.angle);ctx.strokeStyle='#ffffff';if(f.kind==='trail')ctx.globalAlpha*=.5;for(let i=0;i<(f.kind==='trail'?1:low?2:3);i++){ctx.beginPath();ctx.moveTo(-10,-5+i*5);ctx.lineTo(-10-(f.kind==='trail'?8:14)*q.size,-5+i*5);ctx.stroke();}}
 else {const end=f.kind==='rageEnd',ember=f.kind==='ember';ctx.strokeStyle='#ffb347';ctx.fillStyle='#ffd387';if(!ember){ctx.beginPath();ctx.ellipse(f.x,f.y+(end?22*q.p:10),10+45*FX.easeOutCubic(q.p),(10+45*FX.easeOutCubic(q.p))*.5,0,0,Math.PI*2);ctx.stroke();}if(!end)for(let i=0;i<(ember?(low?1:2):(low?3:6));i++){const a=i*2.4;ctx.fillRect(f.x+Math.cos(a)*(8+q.p*20),f.y-8-Math.sin(a)*8-q.p*25,2,3);}}
 ctx.restore();}ctx.restore();
}
