// Render-only state: never serialized and never consumes combat randomness.
const AR98_BREATH=(()=>{
 const q=new URLSearchParams(location.search);
 const original=q.get('fx')==='original'||q.get('look')==='original';
 const states=new WeakMap(), poses=new WeakMap();
 function mark(e,basic){poses.set(e,!!basic);}
 function airborne(run,e){
  // Tower eye has no feet. Campaign watcher replacements are grounded skeleton/golem.
  if(run.mode==='tower'&&run.towerPlan?.templateId==='R03')return true;
  if(typeof AR978BatPreview!=='undefined'&&AR978BatPreview.watcherHover(run,e))return true;
  return false;
 }
 function idle(run,e,moving){
  if(run.scene!=='COMBAT'||e.dead||e.hp<=0||moving||e.hitFlash>0||run.playtime-(e.ar98HitAt??-10)<.1||airborne(run,e)||!poses.get(e))return false;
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
  const unit=run.enemies.find(x=>x.id===e.id)??e;
  mark(unit,false);mark(e,false);
  let a;
  const draw=ctx.drawImage;
  // Only image pixels change; vector cues, shadows, aura geometry and UI retain their matrices.
  ctx.drawImage=function(...args){
   if(!poses.get(e))return draw.apply(this,args);
   if(a===undefined){mark(unit,poses.get(e));a=amount(run,unit);}
   if(!poses.get(e)||!a)return draw.apply(this,args);
   const m=this.getTransform(),det=m.a*m.d-m.b*m.c;
   if(!det)return draw.apply(this,args);
   const dx=foot.e-m.e,dy=foot.f-m.f;
   const x=(m.d*dx-m.c*dy)/det,y=(-m.b*dx+m.a*dy)/det;
   this.save();
   try{this.translate(x,y);this.scale(1-.016*a,1+.04*a);this.translate(-x,-y);return draw.apply(this,args);}
   finally{this.restore();}
  };
  return ()=>{if(a===undefined){mark(unit,false);amount(run,unit);}ctx.drawImage=draw;};
 }
 const motion=!original&&q.get('harpyMotion')!=='previous';
 const centres=new WeakMap();
 // Cache opaque-pixel horizontal means once per atlas, like R8b walkShift.
 function centre(atlas,x,y){
  let cache=centres.get(atlas);
  if(!cache){cache=new Map();centres.set(atlas,cache);}
  const key=x+':'+y;if(cache.has(key))return cache.get(key);
  let value=64;
  try{const c=document.createElement('canvas');c.width=c.height=128;
   const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(atlas,x,y,128,128,0,0,128,128);
   const d=g.getImageData(0,0,128,128).data;let n=0,sum=0;
   for(let i=0;i<128*128;i++)if(d[i*4+3]){sum+=i%128;n++;}
   if(n)value=sum/n;
  }catch(_){}
  cache.set(key,value);return value;
 }
 function shift(atlas,x,y,idleX,width,idleWidth=width){
  return (centre(atlas,idleX,y)-64)*idleWidth/128-(centre(atlas,x,y)-64)*width/128;
 }
 // Set a table entry false when a four-frame replacement becomes available.
 const bounceFlags={campaign:true,R06:true,R09:true}, steps=new WeakMap();
 function bounce(ctx,run,e,walking,distance,height,dir,key){
  if(!motion||!bounceFlags[key])return;
  let s=steps.get(e);if(!s){s={at:run.playtime,y:0,angle:0};steps.set(e,s);}
  const dt=Math.max(0,run.playtime-s.at),k=Math.max(0,1-dt/.15);
  if(walking){s.y=-2*height/128*Math.abs(Math.sin(distance/24*Math.PI));s.angle=-Math.sin(dir*Math.PI/4)*Math.PI/90;}
  else {s.y*=k;s.angle*=k;}
  s.at=run.playtime;ctx.translate(0,s.y);ctx.rotate(s.angle);
 }
 // Rift R12: eight half-steps over 20 scaled pixels, paired into four cells.
 const walkFrame=(distance,width)=>Math.floor(distance/(20*width/128)*4)%4;
 return {walkFrame,mark,bounce,bounceFlags,original,airborne,idle,amount,begin,motion,shift};
})();
