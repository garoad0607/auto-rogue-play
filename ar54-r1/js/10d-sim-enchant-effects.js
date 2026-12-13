const ENCHANTED_COLORS=[
 ['#e6a400','#fff6a2'],['#b32330','#ff563b'],['#ab81ed','#100b16']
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
  ctx.fillStyle='#ff9e63';ctx.fillRect(15-i*3,offset-2,3,2);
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
 for(let i=0;i<6;i++){
  const angle=fx.angle+i*Math.PI/3;
  const reach=spread*(i%2===0?1:.68);
  drawEnchantElement(ctx,Math.cos(angle)*reach,Math.sin(angle)*reach,angle,grade,(.43*life+.2)*strength);
 }
 ctx.fillStyle=grade===2?edge:'#fff2cc';
 ctx.globalAlpha=life*life;
 ctx.beginPath();ctx.arc(0,0,5*life*strength,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawCollectionAttacks(ctx,run){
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
   if(strike.type!=='collectionEnchantedWindup')continue;
   ctx.save();
   ctx.translate(run.hero.x,run.hero.y);ctx.rotate(strike.angle);
   ctx.beginPath();ctx.moveTo(0,0);
   const halfArc=strike.halfArc??SWORD_HALF_ARC;
   ctx.arc(0,0,strike.radius,-halfArc,halfArc);
   ctx.closePath();
   const [edge,core]=ENCHANTED_COLORS[spec.grade];
   ctx.fillStyle=core+'33';ctx.fill();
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
   for(let i=0;i<8;i++){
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
  for(let i=0;i<4;i++){
   const angle=i*Math.PI/2+progress*.35;
   const radius=6+progress*16;
   drawShockArc(ctx,fx.x+Math.cos(angle)*radius,fx.y+Math.sin(angle)*radius,angle,.55);
  }
  ctx.restore();
 }
 for(const arrow of run.pendingStrikes){
  if(arrow.type==='collectionBolt'){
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
   ctx.fillStyle=arrow.wing?'#ffb76d':'#ffe7ac';
   ctx.fill();
   ctx.stroke();
   ctx.fillStyle='#9d562f';
   ctx.fillRect(-19,-1.5,5,3);
   ctx.strokeStyle='#ffd38c';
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
  ctx.save();
  ctx.strokeStyle=arrow.kind==='burst'?'#ffd98f':spec.grade===1?'#c5a6ff':spec.color;
  ctx.lineWidth=3+spec.grade+(arrow.kind==='burst'?2:0);
  if(spec.index===0&&spec.grade===1){
   drawShockArc(ctx,x,y,Math.atan2(dy,dx));
  }else if(spec.index===0&&spec.grade===0){
   ctx.translate(x,y);
   ctx.rotate(run.playtime*22);
   ctx.beginPath();
   for(let blade=0;blade<4;blade++){
    ctx.lineTo(0,-12);
    ctx.lineTo(4,-4);
    ctx.lineTo(7,-3);
    ctx.rotate(Math.PI/2);
   }
   ctx.closePath();
   ctx.fillStyle='#c8e4ef';
   ctx.fill();
   ctx.strokeStyle='#26374a';
   ctx.lineWidth=1.5;
   ctx.stroke();
   ctx.beginPath();
   ctx.arc(0,0,2.2,0,Math.PI*2);
   ctx.fillStyle='#344d62';
   ctx.fill();
  }else{
   ctx.beginPath();ctx.moveTo(x-dx/length*11,y-dy/length*11);ctx.lineTo(x,y);ctx.stroke();
  }
  ctx.restore();
 }
}
