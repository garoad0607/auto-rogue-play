// Render-only state: never serialized and never consumes combat randomness.
const AR98_BREATH=(()=>{
 const q=new URLSearchParams(location.search);
 const original=q.get('fx')==='original'||q.get('look')==='original';
 const states=new WeakMap();
 function airborne(run,e){
  // Tower eye has no feet. Campaign watcher replacements are grounded skeleton/golem.
  if(run.mode==='tower'&&run.towerPlan?.templateId==='R03')return true;
  if(typeof AR978BatPreview!=='undefined'&&AR978BatPreview.watcherHover(run,e))return true;
  return false;
 }
 function idle(run,e,moving){
  if(run.scene!=='COMBAT'||e.dead||e.hp<=0||moving||e.hitFlash>0||run.playtime-(e.ar98HitAt??-10)<.1||e.windup>0||e.charge>0||run.roomTimer<2)return false;
  if(run.hazards?.some(h=>h.owner===e.id&&h.t>0))return false;
  if(run.ar90&&(run.ar90.extra||run.ar90.pulse||run.ar90.feathers||run.ar90.dive))return false;
  if(run.room12&&run.room12.phase!=='wait')return false;
  if(run.room09State?.cast)return false;
  const timing=typeof AR97_CAMPAIGN_BOSS_TIMING==='undefined'?null:AR97_CAMPAIGN_BOSS_TIMING.visual(run,e);
  if(timing&&timing.phase!=='wait')return false;
  if(run.mode==='tower'&&typeof AR97_TOWER_BOSS!=='undefined'&&AR97_TOWER_BOSS.phase(run,e)?.kind!=='wait')return false;
  return true;
 }
 function amount(run,unit){
  let s=states.get(unit);const now=run.playtime;
  if(!s){s={at:now,x:unit.x,y:unit.y,value:0};states.set(unit,s);}
  const dt=Math.max(0,now-s.at),moving=Math.hypot(unit.x-s.x,unit.y-s.y)>.015;
  const waiting=idle(run,unit,moving);
  // Linear approach reaches zero in <= .15 simulated seconds, including repeated paints.
  if(dt>0){s.value=waiting?Math.min(1,s.value+dt/.45):Math.max(0,s.value-dt/.15);s.at=now;s.x=unit.x;s.y=unit.y;}
  let hash=0;for(const c of String(unit.type)+':'+unit.id)hash=(hash*31+c.charCodeAt(0))>>>0;
  return s.value*(1-Math.cos(now*Math.PI*2/2.4+hash%4096/4096*Math.PI*2))/2*(run.settings?.lowFx?.5:1);
 }
 function begin(ctx,run,e,foot){
  if(original||e.type!==G37_ROOMS[run.room]||airborne(run,e))return ()=>{};
  const unit=run.enemies.find(x=>x.id===e.id)??e,a=amount(run,unit);
  if(!a)return ()=>{};
  const draw=ctx.drawImage;
  // Only image pixels change; vector cues, shadows, aura geometry and UI retain their matrices.
  ctx.drawImage=function(...args){
   const m=this.getTransform(),det=m.a*m.d-m.b*m.c;
   if(!det)return draw.apply(this,args);
   const dx=foot.e-m.e,dy=foot.f-m.f;
   const x=(m.d*dx-m.c*dy)/det,y=(-m.b*dx+m.a*dy)/det;
   this.save();
   try{this.translate(x,y);this.scale(1-.016*a,1+.04*a);this.translate(-x,-y);return draw.apply(this,args);}
   finally{this.restore();}
  };
  return ()=>{ctx.drawImage=draw;};
 }
 return {original,airborne,idle,amount,begin};
})();
