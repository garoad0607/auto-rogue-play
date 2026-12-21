function drawMeteorDescent(ctx,r,age,low){
 ctx.save();
 ctx.globalAlpha=.85;
 for(const [radius,color,width] of [[r,'#d77a48',1.5],[r*.45,'#ffbf7a',1]]){
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 const lift=(1-age)**1.35;
 ctx.translate(92*lift,-185*lift);
 ctx.rotate(-1.03);
 const tail=(low?63:92)*(1-.3*age);
 for(const [w,reach,color] of [[19,1,'#852820'],[13,.96,'#fc5021'],[7,.87,'#ffa431'],[3,.65,'#ffffa7']]){
  const length=tail*reach;
  fillFinisherShape(ctx,[[-9,-w*.42],[15,-w],[length*.62,-w*.65],[length,-w*.45],
   [length*.76,0],[length*.9,w*.36],[length*.49,w*.53],[9,w],[-10,w*.48]],color);
 }
 fillFinisherShape(ctx,[[-17,2],[-12,-10],[-2,-15],[11,-9],[17,0],[11,10],[-5,13]],'#fff1a0');
 fillFinisherShape(ctx,[[-14,1],[-8,-9],[0,-12],[9,-6],[13,1],[6,9],[-5,10]],'#713127');
 fillFinisherShape(ctx,[[-12,1],[-7,-8],[2,-10],[5,-1],[-4,6]],'#c5522a');
 const count=low?6:15;
 for(let i=0;i<count;i++){
  const x=12+(i%8)*9,y=Math.sin(i*4.9+age*11)*(9+i%4*4);
  ctx.fillStyle=i%3?'#ff5927':'#ffe89d';
  ctx.fillRect(x,y,i%3+2,2);
 }
 ctx.restore();
}
function drawMeteorImpact(ctx,r,age,low){
 const shock=r*(.22+.78*Math.min(1,age*2.3));
 ctx.save();
 ctx.scale(1,.71);
 for(const [radius,color,width] of [[shock,'#f5682d',5],[shock*.92,'#ffe292',2]]){
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 ctx.restore();
 const flare=Math.max(0,1-age*3.3);
 if(flare>0){
  ctx.save();ctx.globalAlpha*=flare;
  for(let i=0;i<9;i++){
   const x=(i-4)*4.8,b=(i-4)*r*.155;
   const tip=-r*(1.35-Math.abs(i-4)*.18)*(1+age);
   fillFinisherShape(ctx,[[x-8,4],[b-3,tip*.55],[b,tip],[b+4,tip*.49],[x+8,5]],'#ff7328');
   fillFinisherShape(ctx,[[x-3,5],[b,tip*.75],[x+3,5]],'#fff3bc');
  }
  ctx.restore();
 }
 for(let i=0;i<(low?9:20);i++){
  const a=i*2.39996,d=r*(.18+(i%7)*.085)*(1+age*.8);
  const x=Math.cos(a)*d,y=Math.sin(a)*d*.78-(8+i%7*4)*Math.sin(Math.PI*age);
  const w=3+i%5;
  fillFinisherShape(ctx,[[x-w,y],[x-w*.6,y-w],[x+w*.45,y-w*.65],[x+w,y+1],[x,y+w*.38]],'#673f34');
  fillFinisherShape(ctx,[[x-w,y],[x-w*.6,y-w],[x+w*.45,y-w*.65],[x,y-1]],i%2?'#f88b46':'#ffce77');
 }
}
function drawExecutionSeal(ctx,angle,age,low){
 const crack=Math.max(0,(age-.11)*1.35);
 const rings=low?6:9;
 ctx.save();ctx.translate(0,-14);
 for(let i=0;i<rings;i++){
  const a=i*Math.PI*2/rings;
  ctx.save();ctx.rotate(a+crack*.22*(i%2?1:-1));
  ctx.translate(0,-(21+i%3*2+crack*(22+i%4*4)));
  ctx.rotate(crack*(i%2?1:-1));
  const w=i%2?5:7;
  fillFinisherShape(ctx,[[-w,2],[-w-2,-1],[-w*.3,-4],[w,-3],[w+1,0],[w*.6,3]],'#632c8b');
  ctx.strokeStyle='#f5b8ff';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-1,-2);ctx.lineTo(2,1);ctx.lineTo(w,-1);
  ctx.moveTo(-2,0);ctx.lineTo(-1,4);ctx.lineTo(3,3);ctx.stroke();
  ctx.restore();
 }
 ctx.rotate(angle-.58);
 const width=13*Math.max(.08,1-age*2.2),length=57+age*30;
 for(const [scale,color] of [[1,'#6f279d'],[.55,'#dd75ff'],[.18,'#fff0ff']]){
  const w=width*scale;
  fillFinisherShape(ctx,[[-length,3],[-length*.45,w*.65],[length*.32,w],
                         [length,0],[length*.39,-w*.47],[-length*.48,-w*.25]],color);
 }
 ctx.restore();
}

function drawFinisherThunder(ctx,age,low){
 const flash=Math.max(0,1-age*2.35);
 ctx.save();
 ctx.globalAlpha*=flash;
 const bolt=[[35,-255],[11,-209],[29,-180],[-8,-140],[8,-112],[-21,-79],
             [-7,-52],[-16,-30],[0,0]];
 function arc(points,width,color){
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(const point of points.slice(1))ctx.lineTo(...point);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 arc(bolt,27,'#222c91');arc(bolt,16,'#2f83ff');arc(bolt,9,'#89e5ff');arc(bolt,4,'#f2ffff');
 const forks=[
  [[11,-209],[-21,-191],[-39,-165],[-63,-155],[-78,-127]],
  [[29,-180],[62,-169],[50,-151],[82,-131]],
  [[-8,-140],[-43,-123],[-33,-102],[-63,-92],[-73,-65]],
  [[8,-112],[44,-101],[39,-86],[59,-68],[75,-64]],
  [[-7,-52],[25,-44],[43,-53],[65,-39]]
 ];
 for(const points of forks.slice(0,low?3:5)){
  arc(points,5,'#306afb');arc(points,1.7,'#bdeeff');
 }
 for(let i=0;i<(low?6:12);i++){
  const a=i*2.39,dx=Math.cos(a),dy=Math.sin(a);
  const reach=(31+i%5*9)*(1+age*.9);
  const b=reach*.57;
  arc([[0,0],[dx*b-dy*5,dy*b*.62+dx*4],[dx*reach,dy*reach*.62]],i%2?1:2,'#72bbff');
  fillFinisherShape(ctx,[[0,-4],[dx*reach*.63,dy*reach*.63],[3,2]],i%3?'#64cfff':'#e8fbff');
 }
 ctx.restore();
}
function drawRageAura(ctx,hero,time,low){
 ctx.save();
 ctx.translate(hero.x,hero.y);
 ctx.globalAlpha=.56;
 ctx.strokeStyle='#F05A1E';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(0,3,26,10,0,0,Math.PI*2);ctx.stroke();
 const columns=low?4:7;
 for(let i=0;i<columns;i++){
  const x=(i/(columns-1)*2-1)*24;
  const height=30+12*(i%3)+7*Math.sin(time*9+i*2);
  const drift=9*Math.sin(time*7+i*3.4);
  const width=3+i%3;
  ctx.beginPath();ctx.moveTo(x-width,3);
  ctx.bezierCurveTo(x+drift-width,-height*.35,x-drift-width,-height*.61,x+drift*.6,-height);
  ctx.bezierCurveTo(x-drift+width,-height*.62,x+drift+width,-height*.35,x+width,3);
  ctx.fillStyle=i%2?'#F05A1E':'#F05A1E';ctx.fill();
 }
 ctx.fillStyle='#ff9760';
 for(let i=0;i<(low?5:12);i++){
  const rise=(time*1.7+i*.37)%1;
  const x=Math.sin(i*5.2)*26+Math.sin(time*5+i)*5;
  ctx.fillRect(x,3-rise*(42+i%4*5),i%3?2:3,2);
 }
 ctx.restore();
}
function drawRageBurst(ctx,age,low){
 const wave=15+age*58;
 ctx.save();
 ctx.globalAlpha*=1-age;
 ctx.strokeStyle='#F05A1E';ctx.lineWidth=4-age*2;
 ctx.beginPath();ctx.ellipse(0,3,wave,wave*.38,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ffac67';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.ellipse(0,3,wave*.94,wave*.36,0,0,Math.PI*2);ctx.stroke();
 for(let i=0;i<(low?7:13);i++){
  const a=i*2.39996,dx=Math.cos(a),dy=Math.sin(a);
  const edge=wave*(.88+(i%5)*.065);
  fillFinisherShape(ctx,[[dx*6,dy*4+3],[dx*edge*.58+dy*3,dy*edge*.22-dx],
                       [dx*edge,dy*edge*.44],[dx*edge*.60-dy*2,dy*edge*.24+dx]],i%3?'#F05A1E':'#ffb975');
 }
 ctx.restore();
}

function drawFinishers(ctx,run){
 const low=run.settings.lowFx;
 if(rageActive(run))drawRageAura(ctx,run.hero,run.playtime,low);
 for(const fx of run.effects){
  if(fx.type!=='finisherFx'||fx.t<=0)continue;
  const {kind,x,y}=fx,age=clamp(1-fx.t/fx.life,0,1),r=fx.radius||65;
  ctx.save();ctx.translate(x,y);ctx.lineJoin='round';ctx.globalAlpha=1-age*.9;
  if(kind==='storm'){
   ctx.rotate(fx.angle);
   drawFinisherStorm(ctx,r,age,fx.index,low);
  }else if(kind==='pierce'){
   drawFinisherPierce(ctx,fx,r,age,low);
  }else if(kind==='meteorFall'){
   drawMeteorDescent(ctx,r,age,low);
  }else if(kind==='earth'){
   drawFinisherEarth(ctx,r,age,fx.contact,low);
  }else if(kind==='meteor'){
   drawMeteorImpact(ctx,r,age,low);
  }else if(kind==='execute'){
   drawExecutionSeal(ctx,fx.angle??0,age,low);
  }else if(kind==='thunder'){
   drawFinisherThunder(ctx,age,low);
  }else if(kind==='fire'){
   ctx.rotate(fx.angle);
   drawFinisherFire(ctx,r,age,low);
  }else if(kind==='rage'){
   drawRageBurst(ctx,age,low);
  }
  if(FINISHER_NAMES[kind]&&(kind!=='storm'||fx.index===0)){
   ctx.restore();ctx.save();ctx.globalAlpha=1-age;
   ctx.font='800 14px system-ui';ctx.textAlign='center';ctx.lineWidth=3;
   ctx.strokeStyle='#13101e';ctx.strokeText(FINISHER_NAMES[kind],x,y-25-age*10);
   ctx.fillStyle='#fff8db';ctx.fillText(FINISHER_NAMES[kind],x,y-25-age*10);
  }
  ctx.restore();
 }
}

function resolveCollectionStrike(run,p,spec){
 if(p.type==='collectionWindup'){
  launchRangedArrow(run,p.kind?p:{...p,kind:'primary'},spec);
 }else if(p.type==='collectionEnchantedWindup'&&spec.index===3){
  const {x,y}=run.hero;
  let executionUsed=false;
  run.hero.attackAnim=.25;
  run.hero.attackFacing=p.angle;
  const marks=run.cards.includes('C03');
  const halfArc=p.halfArc??SWORD_HALF_ARC;
  for(const enemy of targetEnemies(run).filter(e=>swordInFront(run.hero,e,p.radius,p.angle,halfArc))
    .sort((a,b)=>dist(a,run.hero)-dist(b,run.hero)||a.id-b.id).slice(0,p.targets??CONFIG.weapons.sword.targets)){
   const triggered=marks&&enemy.enchantedMarkUntil>run.playtime;
   const damage=rangedHitValue(run,enemy,p.damage)*(triggered?1.10:1);
   const progress=run.finisherCounts??={};
   const execute=!executionUsed&&triggered&&run.cards.includes('C25')&&(progress.C25??0)>=FINISHER_STACK_LIMITS.execute-1;
   if(hurtEnemy(run,enemy,execute?rangedHitValue(run,enemy,p.damage)*2.8:damage,'collectionHit',false,1,execute)){
    if(triggered&&run.cards.includes('C25'))progress.C25=execute?0:Math.min(FINISHER_STACK_LIMITS.execute-1,(progress.C25??0)+1);
    if(execute){executionUsed=true;finisherFx(run,'execute',{x:enemy.x,y:enemy.y,angle:p.angle});}
    if(marks)enemy.enchantedMarkUntil=triggered?0:run.playtime+4;
    run.effects.push({type:'collectionEnchantedHit',x:enemy.x,y:enemy.y-(enemy.radius||12)*.5,angle:p.angle,triggered,t:.26});
   }
  }
  run.effects.push({type:'collectionEnchantedSlash',x,y,radius:p.radius,angle:p.angle,halfArc,r7Empowered:halfArc>SWORD_HALF_ARC,t:.26});
 }else if(p.type==='collectionSlam'){
  const {x,y}=run.hero;
  let hits=0;
  for(const enemy of targetEnemies(run)){
   const distance=dist(enemy,run.hero);
   if(distance>p.radius)continue;
   const focused=run.cards.includes('C03')&&distance<=40;
   const damage=rangedHitValue(run,enemy,p.damage)*(focused?1.25:1);
   if(!hurtEnemy(run,enemy,damage,'collectionHit',focused))continue;
   hits++;
   if(focused)run.effects.push({type:'collectionCenterFlash',x:enemy.x,y:enemy.y-(enemy.radius||14),t:.15});
  }
  if(hits>=3&&run.cards.includes('C17')){
   run.hero.meleeShield={points:MELEE_SHIELD_POINTS,until:run.playtime+MELEE_SHIELD_DURATION};
  }
  run.effects.push({type:'collectionMeleeWave',x,y,radius:p.radius,grade:spec.grade,t:MELEE_MAGIC_WAVE_DURATION});
 }else if(p.type==='collectionBurst'){
  const magic=spec.index===1;
  const showHitEffect=magic&&spec.grade>0;
  const center=magic&&run.cards.includes('C03');
  const cluster=magic&&run.cards.includes('C17');
  const enemies=targetEnemies(run);
  const primaryHits=[];
  const hit=(enemy,damage,focused=false)=>{
   const applied=hurtEnemy(run,enemy,magic?rangedHitValue(run,enemy,damage):damage,'collectionHit',focused);
   if(applied&&focused)run.effects.push({type:'collectionCenterFlash',x:enemy.x,y:enemy.y-(enemy.radius||14),t:.20});
   if(applied&&magic&&spec.grade===1&&!FX.original)ar98AddFx(run,{type:'r7BluePop',x:enemy.x,y:enemy.y,t:.15,life:.15});
   if(applied&&showHitEffect){
    run.effects.push({type:'collectionMagicImpact',x:enemy.x,y:enemy.y,radius:p.radius,t:.26});
   }
   return applied;
  };
  for(const enemy of enemies){
   const distance=dist(enemy,p);
   if(distance>p.radius)continue;
   const focused=center&&enemy.id===p.targetId;
   if(hit(enemy,p.damage*(focused?1+MAGIC_CENTER_BONUS:1),focused))primaryHits.push(enemy);
  }
  if(cluster&&primaryHits.length>=MAGIC_CLUSTER_MIN_HITS){
   const outerRadius=p.radius*MAGIC_CLUSTER_RADIUS;
   for(const enemy of enemies){
    const distance=dist(enemy,p);
    if(distance>p.radius&&distance<=outerRadius)hit(enemy,p.damage*MAGIC_CLUSTER_DAMAGE);
   }
   const fragments=primaryHits.slice(0,12).flatMap((enemy,i)=>[0,1,2].map(j=>{
    const angle=(i*2.4)+j*Math.PI*2/3;
    return {x:enemy.x,y:enemy.y,toX:p.x+Math.cos(angle)*outerRadius*.92,toY:p.y+Math.sin(angle)*outerRadius*.92};
   }));
   run.effects.push({type:'collectionMagicShockwave',fragments,t:.26});
  }
  if(!showHitEffect)run.effects.push({type:'collectionPulse',x:p.x,y:p.y,radius:p.radius,t:.26});
 }else if(p.type==='collectionArrow'&&spec.index!==3){
  const target=targetEnemies(run).find(enemy=>enemy.id===p.targetId);
  if(!target)return;
  const shock=spec.index===0&&spec.grade===1;
  const charged=shock&&consumeLightningMark(run,target);
  const damage=spec.index===0?rangedHitValue(run,target,p.damage):p.damage;
  const hit=hurtEnemy(run,target,damage*(charged?1.2:1),'collectionArrowHit');
  if(hit)r7StampKunaiHit(run,target,p,Math.atan2(target.y-p.y,target.x-p.x));
  if(hit&&shock){
   if(!target.dead)target.rangedParalyzedUntil=run.playtime+RANGED_PARALYSIS_DURATION;
   run.effects.push({type:'collectionRareImpact',x:target.x,y:target.y,t:.18});
  }

 }
}
function drawShockArc(ctx,x,y,angle,scale=1,edge='#6945d1',core='#fff4a6'){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-28,4);ctx.lineTo(-17,-5);ctx.lineTo(-12,3);
 ctx.lineTo(-3,-7);ctx.lineTo(1,2);ctx.lineTo(9,0);
 ctx.strokeStyle=edge;ctx.lineWidth=8;ctx.stroke();
 ctx.strokeStyle=core;ctx.lineWidth=3;ctx.stroke();
 ctx.restore();
}
function drawMagicSparks(ctx,x,y,size,time){
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(time*13);
 ctx.strokeStyle='#fff6cd';
 ctx.lineWidth=1.7;
 for(let i=0;i<(ctx.ar98LowFx?2:4);i++){
  ctx.beginPath();
  ctx.moveTo(size*.8,-2);
  ctx.lineTo(size*1.14,0);
  ctx.lineTo(size*.96,2);
  ctx.lineTo(size*1.42,4);
  ctx.stroke();
  ctx.rotate(Math.PI/2);
 }
 ctx.restore();
}
function drawEnergyBall(ctx,strike,time,scale=1,sparks=false){
 const ball=strike.energyBall;
 if(!ball?.origin)return;
 const t=clamp((time-ball.launchAt)/ENERGY_BALL_FLIGHT,0,1);
 const point=progress=>({
  x:ball.origin.x+(strike.x-ball.origin.x)*progress,
  y:ball.origin.y+(strike.y-ball.origin.y)*progress-180*progress*(1-progress)
 });
 ctx.save();
 for(let i=3;i>=0;i-=ctx.ar98LowFx?2:1){
  const {x,y}=point(Math.max(0,t-i*.055));
  const radius=(12-i*2)*scale;
  ctx.globalAlpha=1-i*.23;
  const glow=ctx.createRadialGradient(x,y,1,x,y,radius);
  glow.addColorStop(0,'#fff7ff');
  glow.addColorStop(.42,'#c994ff');
  glow.addColorStop(.72,'#9465ff');
  glow.addColorStop(1,'rgba(148,101,255,0)');
  ctx.fillStyle=glow;
  ctx.beginPath();ctx.ellipse(x,y,radius,radius*.55,Math.atan2(strike.y-ball.origin.y-180*(1-2*t),strike.x-ball.origin.x),0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 if(sparks){const head=point(t);drawMagicSparks(ctx,head.x,head.y,12*scale,time);}
}
function drawMagicImpact(ctx,ring,spec){
 const life=clamp(ring.t/.26,0,1);
 const size=ring.radius*1.5;
 const stellar=spec.grade===2;
 ctx.save();
 ctx.translate(ring.x,ring.y);
 ctx.globalAlpha=life;
 ctx.rotate(stellar?0:(1-life)*.9);
 const glow=ctx.createRadialGradient(0,0,0,0,0,size);
 glow.addColorStop(0,'#ffffff');
 glow.addColorStop(.28,stellar?'#fff0ac':'#5b93ff');
 glow.addColorStop(1,'transparent');
 ctx.fillStyle=glow;
 ctx.fillRect(-size,-size,size*2,size*2);
 ctx.fillStyle=stellar?'#fff2ba':spec.color;
 for(let i=0;i<8;i++){
  const length=size*(i%2===0?.92:.65);
  ctx.beginPath();
  ctx.moveTo(size*.14,-size*.06);
  if(!stellar)ctx.lineTo(length*.56,-size*.14);
  ctx.lineTo(length,0);
  ctx.lineTo(stellar?size*.14:length*.5,size*.09);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(Math.PI/4);
 }
 ctx.restore();
}
function drawStarlightDrop(ctx,x,y,scale=1){
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale,scale);
 const gold=ctx.createLinearGradient(-14,-16,13,0);
 gold.addColorStop(0,'#f2a12f');
 gold.addColorStop(.43,'#fff6be');
 gold.addColorStop(.67,'#ffd963');
 gold.addColorStop(1,'#dc851c');
 ctx.fillStyle=gold;
 ctx.strokeStyle='#ffdc80';
 ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.moveTo(0,-34);
 ctx.bezierCurveTo(3,-22,14,-18,14,-12);
 ctx.bezierCurveTo(14,4,-14,4,-14,-12);
 ctx.bezierCurveTo(-14,-18,-3,-22,0,-34);
 ctx.closePath();
 ctx.fill();
 ctx.stroke();
 ctx.strokeStyle='#fff9da';
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.moveTo(-4,-22);
 ctx.quadraticCurveTo(-12,-15,-9,-9);
 ctx.stroke();
 ctx.restore();
}
function drawMeleeMagicWave(ctx,fx){
 const progress=clamp(1-fx.t/MELEE_MAGIC_WAVE_DURATION,0,1);
 const legendary=fx.grade===2;
 const dark=legendary&&progress>=.5;
 const stage=legendary?(dark?2*progress-1:2*progress):progress;
 const start=dark?.58:.16;
 const end=legendary&&!dark?.58:1;
 const radius=fx.radius*(start+(end-start)*stage);
 ctx.save();
 ctx.translate(fx.x,fx.y);
 ctx.globalAlpha=1-progress*.66;
 if(fx.grade===0)drawElectricWave(ctx,radius,progress);
 else drawFlameWave(ctx,radius,progress,dark,legendary);
 ctx.restore();
}
function drawElectricWave(ctx,radius,progress){
 ctx.lineJoin='round';
 ctx.beginPath();
 for(let i=0;i<72;i++){
  const angle=i*Math.PI/36;
  const r=radius+Math.sin(i*2.71+progress*34)*5;
  ctx.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
 }
 ctx.closePath();
 ctx.strokeStyle='#5FD6E0';
 ctx.lineWidth=7;
 ctx.stroke();
 ctx.strokeStyle='#d5fcff';
 ctx.lineWidth=2;
 ctx.stroke();
 for(let i=0;i<(ctx.ar98LowFx?7:14);i++){
  ctx.save();
  ctx.rotate(i*Math.PI/7+progress*.7);
  ctx.translate(radius,0);
  drawShockArc(ctx,8,0,i%2===0?.58:-.52,.58,'#5FD6E0','#d5fcff');
  ctx.restore();
 }
}
function drawFlameWave(ctx,radius,progress,dark,blue){
 const edge='#F05A1E';
 const core='#ffe48b';
 ctx.strokeStyle=edge;
 ctx.lineWidth=5;
 ctx.beginPath();
 ctx.arc(0,0,radius,0,Math.PI*2);
 ctx.stroke();
 const count=Math.max(14,Math.round(radius*.44))/(ctx.ar98LowFx?2:1);
 for(let i=0;i<count;i++){
  ctx.save();
  ctx.rotate(i*Math.PI*2/count+progress*.45);
  ctx.translate(radius,0);
  const length=11+7*Math.sin(i*2.41+progress*26)**2;
  const gradient=ctx.createLinearGradient(-5,0,length,0);
  gradient.addColorStop(0,edge);
  gradient.addColorStop(.34,core);
  gradient.addColorStop(1,core);
  ctx.fillStyle=gradient;
  ctx.beginPath();
  ctx.moveTo(-4,-5);
  ctx.quadraticCurveTo(2,-8,length,-3);
  ctx.quadraticCurveTo(length*.62,0,length*.73,3);
  ctx.quadraticCurveTo(1,8,-4,5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle=edge;
  ctx.lineWidth=1.15;
  ctx.stroke();
  if(i%3===0){
   ctx.fillStyle=edge;
   ctx.fillRect(length+4+progress*6,2,2.5,2.5);
  }
  ctx.restore();
 }
}
