// AR-97 campaign-only artwork. Collision, damage and boss controllers are not adapted here.
const AR97_CAMPAIGN_ART=(()=>{
 const params=new URLSearchParams(location.search);
 const enabled=params.get('campaignArt')!=='previous'&&params.get('bosspack')!=='previous';
 const atlas=new Image();if(enabled)atlas.src='./harpy/campaign-boss-89.png';
 const heights={2:91,5:112.921875,8:84.984375,11:107.25,14:91,17:112.921875};
 const rooms=[2,5,8,11,14,17],stance=new WeakMap(),step=Math.PI/4,margin=Math.PI/30;
 const ready=()=>enabled&&atlas.complete&&atlas.naturalWidth===2304&&atlas.naturalHeight===1024;
 const prepare=()=>enabled?atlas.decode():Promise.resolve();
 const eligible=run=>enabled&&run?.mode==='campaign'&&!run.ar90&&rooms.includes(run.room);
 const direct=a=>(Math.round((Math.PI/2-a)/step)+8)%8;
 function deltaAngle(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
 function facing(run,e){
  let p=stance.get(e);
  if(!p){p={x:e.x,y:e.y,dir:direct(Math.atan2(run.hero.y-e.y,run.hero.x-e.x)),dist:0};stance.set(e,p);}
  if(AR98_BREATH.motion&&p.at===run.playtime&&p.x===e.x&&p.y===e.y&&p.state)return p.state;
  const dx=e.x-p.x,dy=e.y-p.y,moved=Math.hypot(dx,dy);
  p.x=e.x;p.y=e.y;
  const timed=typeof AR97_CAMPAIGN_BOSS_TIMING==='undefined'?null:AR97_CAMPAIGN_BOSS_TIMING.visual(run,e);
  const now=run.playtime,strike=Math.max(timed?.strikeAt??-Infinity,timed?.activationAt??-Infinity);
  const contact=Number.isFinite(strike)&&now>=strike-1e-8&&now-strike<.17;
  const locked=Number.isFinite(timed?.angle)&&(contact||['warn','active','recover'].includes(timed.phase));
  if(locked)p.dir=direct(timed.angle);
  else if(moved>.02&&moved<150){
   const a=Math.atan2(dy,dx);
   if(Math.abs(deltaAngle(a,Math.PI/2-p.dir*step))>step/2+(AR98_BREATH.motion?Math.PI/30:margin))p.dir=direct(a);
   p.dist+=moved;
  }
  const moving=moved>.02&&moved<150;
  const idle=!moving&&!contact&&!e.dead&&e.hp>0&&!(e.windup>0)&&!['warn','active','recover'].includes(timed?.phase);
  const locomotion=AR98_BREATH.motion&&!e.dead&&e.hp>0&&!(e.hitFlash>0)&&!(e.windup>0)&&!(e.charge>0);
  const col=contact?2:!locked&&moving?Math.floor(p.dist/9)%2:0;
  p.at=run.playtime;p.state={dir:p.dir,col:AR98_BREATH.motion&&locomotion&&!locked&&moving?[0,1,1,1,1,0][Math.floor(p.dist/8)%6]:col,idle,contact,phase:timed?.phase,walking:locomotion&&!locked&&moving};
  return p.state;
 }
 function ground(ctx,e,size,run){
  if(!eligible(run)||!ready()||G37_ROOMS[run.room]!==e.type)return false;
  ctx.save();ctx.fillStyle='#080713a8';ctx.beginPath();ctx.ellipse(0,4,heights[run.room]*.29,8,0,0,Math.PI*2);ctx.fill();ctx.restore();return true;
 }
 function draw(ctx,e,size,run,originY){
  if(!eligible(run)||!ready()||G37_ROOMS[run.room]!==e.type)return false;
  const i=rooms.indexOf(run.room),unit=run.enemies.find(q=>q.id===e.id&&q.type===e.type)??e;
  const p=facing(run,unit),m=AR97_CAMPAIGN_ART_METRICS[i][p.dir][p.col],width=heights[run.room]*128/m;
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Hit flash is already a rendering filter. Never interchange an attack with a hit pose.
  ctx.translate(size/2,originY*size);
  if(AR98_BREATH.original&&p.idle&&!run.settings?.lowFx){
   const breath=(1-Math.cos(run.playtime*Math.PI*2/2.4))/2;
   ctx.scale(1,1+breath*.02);
  }
  if(p.contact&&!run.settings?.lowFx){ctx.shadowColor=AR97_BOSS_PACK.campaign[run.room].color;ctx.shadowBlur=4;}
  const idleWidth=heights[run.room]*128/AR97_CAMPAIGN_ART_METRICS[i][p.dir][0];
  const shift=AR98_BREATH.motion&&p.walking?AR98_BREATH.shift(atlas,(i*3+p.col)*128,p.dir*128,i*3*128,width,idleWidth):0;
  ctx.drawImage(atlas,(i*3+p.col)*128,p.dir*128,128,128,-width/2+shift,-108*width/128,width,width);
  ctx.restore();return true;
 }
 return {ready,prepare,eligible,draw,ground,facing,heights};
})();
